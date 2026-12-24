'use strict';

// src/utils.ts
var { max} = Math;
function mergeRanges(ranges) {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [a, b] of sorted) {
    const last = merged[merged.length - 1];
    if (last && a <= last[1]) last[1] = max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}
function termRanges(text, query) {
  const lower = text.toLowerCase();
  const ranges = [];
  for (const term of new Set(query.toLowerCase().split(/\s+/).filter(Boolean))) {
    for (let i = lower.indexOf(term); i >= 0; i = lower.indexOf(term, i + 1)) {
      if (i === 0 || !/[\p{L}\p{N}]/u.test(lower[i - 1])) ranges.push([i, i + term.length]);
    }
  }
  return mergeRanges(ranges);
}

// src/search.ts
var { log } = Math;
var WORD = /[\p{L}\p{N}]+/gu;
var isWordChar = (c) => c !== void 0 && /[\p{L}\p{N}]/u.test(c);
var words = (text) => text.toLowerCase().match(WORD) ?? [];
var queryTerms = (query) => [...new Set(words(query))];
function termsIn(text, terms) {
  const lower = text.toLowerCase();
  return terms.filter((t) => {
    for (let i = lower.indexOf(t); i >= 0; i = lower.indexOf(t, i + 1)) {
      if (!isWordChar(lower[i - 1])) return true;
    }
    return false;
  }).length;
}
function rankPassages(passages, terms, max2) {
  const query = terms.join(" ");
  return passages.map((text, i) => ({ text, i, n: termsIn(text, terms) })).filter((p) => p.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, max2).map(({ text }) => ({ text, ranges: termRanges(text, query) }));
}
function abbreviates(query, title) {
  const q = query.replace(/\s+/g, "").toLowerCase();
  const ws = words(title);
  if (!q) return void 0;
  const memo = /* @__PURE__ */ new Map();
  const from = (qi, wi) => {
    if (qi === q.length) return 0;
    const key = `${qi},${wi}`;
    if (memo.has(key)) return memo.get(key);
    let best;
    for (let w = wi; w < ws.length; w++) {
      for (let k = 1; qi + k <= q.length && k <= ws[w].length && q[qi + k - 1] === ws[w][k - 1]; k++) {
        const rest = from(qi + k, w + 1);
        if (rest !== void 0 && (best === void 0 || rest + 1 < best)) best = rest + 1;
      }
    }
    memo.set(key, best);
    return best;
  };
  return from(0, 0);
}
function lowerBound(sorted, s) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = lo + hi >> 1;
    if (sorted[mid] < s) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
function createSearchIndex(docs, { maxPassages = 3, ...config } = {}) {
  const postings = /* @__PURE__ */ new Map();
  docs.forEach((d, doc) => {
    const counts = /* @__PURE__ */ new Map();
    for (const w of words(d.text)) counts.set(w, (counts.get(w) ?? 0) + 1);
    const title = new Set(words(d.title));
    for (const w of /* @__PURE__ */ new Set([...counts.keys(), ...title])) {
      let list = postings.get(w);
      if (!list) postings.set(w, list = []);
      list.push({ doc, tf: counts.get(w) ?? 0, inTitle: title.has(w) });
    }
  });
  const vocab = [...postings.keys()].sort();
  const passages = docs.map((d) => d.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean));
  const lookup = (term) => {
    const found = /* @__PURE__ */ new Map();
    for (let i = lowerBound(vocab, term); i < vocab.length && vocab[i].startsWith(term); i++) {
      for (const p of postings.get(vocab[i])) {
        const f = found.get(p.doc);
        if (f) {
          f.tf += p.tf;
          f.inTitle || (f.inTitle = p.inTitle);
        } else {
          found.set(p.doc, { tf: p.tf, inTitle: p.inTitle });
        }
      }
    }
    return found;
  };
  const search = (query) => {
    const terms = queryTerms(query);
    if (!terms.length) return [];
    const perTerm = terms.map(lookup);
    const phrase = terms.length > 1 ? query.trim().toLowerCase() : null;
    const scored = [];
    docs.forEach((d, i) => {
      if (perTerm.every((f) => f.has(i))) {
        let score = 0;
        for (const f of perTerm) {
          const { tf, inTitle } = f.get(i);
          score += log(1 + docs.length / f.size) * ((inTitle ? 2 : 0) + tf / (tf + 1));
        }
        if (phrase && `${d.title}
${d.text}`.toLowerCase().includes(phrase)) score *= 1.5;
        scored.push({ i, tier: 1, score });
        return;
      }
      const pieces = abbreviates(query, d.title);
      if (pieces !== void 0) scored.push({ i, tier: 0, score: 1 / pieces });
    });
    scored.sort((a, b) => b.tier - a.tier || b.score - a.score || a.i - b.i);
    return scored.map(({ i, score }) => {
      const ps = rankPassages(passages[i], terms, maxPassages);
      return { doc: docs[i], score, passages: ps.length || !passages[i].length ? ps : [{ text: passages[i][0], ranges: [] }] };
    });
  };
  let last;
  const filter = (query, { offset, limit }) => {
    if (last?.query !== query) last = { query, hits: search(query) };
    const { hits } = last;
    return {
      entries: hits.slice(offset, offset + limit).map(({ doc, passages: passages2 }) => ({
        id: doc.id,
        label: doc.title,
        href: doc.url,
        ...doc.description !== void 0 && { description: doc.description },
        ...doc.group !== void 0 && { group: doc.group },
        snippet: passages2
      })),
      total: hits.length,
      hasMore: offset + limit < hits.length
    };
  };
  return { pagination: "scroll", ...config, sort: "none", filter, search };
}
var githubSlug = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").replace(/\s/g, "-");
function plainInline(s) {
  return s.split(/(`+)(.+?)\1/).map((part, i) => {
    if (i % 3 === 1) return "";
    if (i % 3 === 2) return part;
    return part.replace(/!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])/g, "").replace(/\[([^\]]*)\](\([^)]*\)|\[[^\]]*\])/g, "$1").replace(/\[([^\]]+)\]/g, "$1").replace(/<\/?[A-Za-z][^>]*>/g, "").replace(/\*\*|__|\*/g, "").replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " })[e]);
  }).join("");
}
function markdownSections(md, { url, group }) {
  const docs = [];
  const slugCounts = /* @__PURE__ */ new Map();
  const parents = [];
  let current;
  let fence;
  const finish = () => {
    if (!current) return;
    current.doc.text = current.lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    docs.push(current.doc);
  };
  for (const line of md.split("\n")) {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (f && f[1][0] === fence.char && f[1].length >= fence.len && !line.slice(f[0].length).trim()) fence = void 0;
      else current?.lines.push(line);
      continue;
    }
    if (f) {
      fence = { char: f[1][0], len: f[1].length };
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h) {
      finish();
      const level = h[1].length;
      const title = plainInline(h[2]).trim();
      const base = githubSlug(title);
      const n = slugCounts.get(base) ?? 0;
      slugCounts.set(base, n + 1);
      const anchor = h[2].match(/<a\s+(?:id|name)="([^"]+)"/)?.[1] ?? (n ? `${base}-${n}` : base);
      while (parents.length && parents[parents.length - 1].level >= level) parents.pop();
      const path = parents.filter((p) => p.level > 1).map((p) => p.title);
      parents.push({ level, title });
      current = {
        doc: {
          id: `${url}#${anchor}`,
          title,
          url: `${url}#${anchor}`,
          text: "",
          ...path.length && { description: path.join(" \u203A ") },
          ...group !== void 0 && { group }
        },
        lines: []
      };
      continue;
    }
    if (!current) continue;
    if (/^\s*\[[^\]]+\]:\s+\S/.test(line)) continue;
    if (/^\s*(\|?\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)) continue;
    current.lines.push(plainInline(line.replace(/^\s*>\s?/, "").replace(/^\s*([-*+]|\d+[.)])\s+/, "").replace(/\s*\|\s*/g, " ")).trim());
  }
  finish();
  return docs;
}
var DEFAULT_IGNORE = ".kbd-omnibar, .kbd-omnibar-backdrop, script, style, noscript, template, [data-kbd-search-ignore]";
var HEADINGS = /* @__PURE__ */ new Set(["H1", "H2", "H3", "H4", "H5", "H6"]);
var BLOCKS = /* @__PURE__ */ new Set([
  ...HEADINGS,
  "P",
  "LI",
  "DT",
  "DD",
  "TD",
  "TH",
  "CAPTION",
  "BLOCKQUOTE",
  "PRE",
  "FIGCAPTION",
  "SUMMARY",
  "LEGEND",
  "DIV",
  "SECTION",
  "ARTICLE",
  "MAIN",
  "HEADER",
  "FOOTER",
  "ASIDE",
  "NAV",
  "BODY",
  "UL",
  "OL",
  "DL",
  "TABLE",
  "FORM",
  "FIGURE",
  "DETAILS",
  "FIELDSET"
]);
function resolveRoot(root) {
  if (root === void 0) return document.body;
  if (typeof root === "function") return root();
  if (typeof root === "string") return document.querySelector(root);
  return root;
}
var isVisible = (el) => el.checkVisibility?.({ visibilityProperty: true }) ?? el.getClientRects().length > 0;
function pagePassages(root, ignore) {
  const passages = /* @__PURE__ */ new Map();
  let heading;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => !n.nodeValue?.trim() || n.parentElement?.closest(ignore) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    let block = node.parentElement;
    while (block && block !== root && !BLOCKS.has(block.tagName)) block = block.parentElement;
    if (!block) continue;
    if (HEADINGS.has(block.tagName)) heading = block;
    let p = passages.get(block);
    if (!p) passages.set(block, p = { block, heading, nodes: [], text: "" });
    p.nodes.push({ node, start: p.text.length });
    p.text += node.nodeValue;
  }
  return [...passages.values()].filter((p) => isVisible(p.block));
}
function domRange(p, [a, b]) {
  const at = (offset, end2) => {
    let n = p.nodes[0];
    for (const m of p.nodes) if (end2 ? m.start < offset : m.start <= offset) n = m;
    return n.node.isConnected ? { node: n.node, offset: offset - n.start } : void 0;
  };
  const start = at(a, false);
  const end = at(b, true);
  if (!start || !end) return void 0;
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return range;
}
var HIGHLIGHT = "kbd-search-hit";
var clearHighlight;
function highlight(ranges) {
  clearHighlight?.();
  const registry = typeof CSS !== "undefined" ? CSS.highlights : void 0;
  if (registry && typeof Highlight === "function") {
    registry.set(HIGHLIGHT, new Highlight(...ranges));
  } else {
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(ranges[0]);
  }
  const clear = () => {
    registry?.delete(HIGHLIGHT);
    document.removeEventListener("pointerdown", clear, true);
    document.removeEventListener("keydown", clear, true);
    if (clearHighlight === clear) clearHighlight = void 0;
  };
  clearHighlight = clear;
  setTimeout(() => {
    if (clearHighlight !== clear) return;
    document.addEventListener("pointerdown", clear, true);
    document.addEventListener("keydown", clear, true);
  });
}
function reveal(p, ranges) {
  const dom = ranges.map((r) => domRange(p, r)).filter((r) => !!r);
  const target = dom[0]?.startContainer.parentElement ?? (p.block.isConnected ? p.block : void 0);
  target?.scrollIntoView({ block: "center" });
  if (dom.length) highlight(dom);
}
function pageTextEndpoint({ root, ignore = DEFAULT_IGNORE, ...config } = {}) {
  let last;
  const search = (query) => {
    const el = resolveRoot(root);
    const terms = queryTerms(query);
    if (!el || !terms.length) return [];
    const q = terms.join(" ");
    const fallbackLabel = document.title || "This page";
    return pagePassages(el, ignore).filter((p) => termsIn(p.text, terms) === terms.length).map((p, i) => {
      const ranges = termRanges(p.text, q);
      const isHeading = p.heading === p.block;
      return {
        id: `page-text-${i}`,
        label: p.heading?.textContent?.trim() || fallbackLabel,
        ...!isHeading && { snippet: { text: p.text, ranges } },
        handler: () => reveal(p, ranges)
      };
    });
  };
  const filter = (query, { offset, limit }) => {
    if (offset === 0 || last?.query !== query) last = { query, entries: search(query) };
    const { entries } = last;
    return { entries: entries.slice(offset, offset + limit), total: entries.length, hasMore: offset + limit < entries.length };
  };
  return { group: "On this page", pagination: "scroll", ...config, sort: "none", filter };
}

exports.createSearchIndex = createSearchIndex;
exports.markdownSections = markdownSections;
exports.pageTextEndpoint = pageTextEndpoint;
//# sourceMappingURL=search.cjs.map
//# sourceMappingURL=search.cjs.map