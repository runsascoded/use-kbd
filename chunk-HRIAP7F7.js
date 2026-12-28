import { ModifierIcon } from './chunk-XK3M6E6R.js';
import { resolveHref } from './chunk-BXJO5I2N.js';
import { snippet, termRanges, parseKeySeq, formatKeyForDisplay } from './chunk-QYUWLIQT.js';
import { Fragment as Fragment$1 } from 'react';
import { jsx, Fragment, jsxs } from 'react/jsx-runtime';

function Highlight({ text, ranges, className = "kbd-omnibar-match" }) {
  if (!ranges?.length) return /* @__PURE__ */ jsx(Fragment, { children: text });
  const parts = [];
  let pos = 0;
  for (const [start, end] of ranges) {
    if (start > pos) parts.push(text.slice(pos, start));
    parts.push(/* @__PURE__ */ jsx("mark", { className, children: text.slice(start, end) }, start));
    pos = end;
  }
  if (pos < text.length) parts.push(text.slice(pos));
  return /* @__PURE__ */ jsx(Fragment, { children: parts.map((p, i) => /* @__PURE__ */ jsx(Fragment$1, { children: p }, i)) });
}
var SNIPPET_FIELDS = ["searchText", "description", "keyword"];
function contextMatch(matches, fields = SNIPPET_FIELDS) {
  if (!matches.length || matches[0].field === "label" && !matches[0].partial) return void 0;
  const candidates = matches.filter((m) => fields.includes(m.field));
  return candidates.find((m) => !m.partial) ?? candidates[0];
}
function ResultSnippet({ matches, fields, radius }) {
  const match = contextMatch(matches, fields);
  if (!match) return null;
  const s = snippet(match.text, match.ranges, { radius });
  return /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-snippet", "data-field": match.field, children: /* @__PURE__ */ jsx(Highlight, { text: s.text, ranges: s.ranges }) });
}
function entrySnippets(s, query) {
  if (s === void 0) return [];
  const list = typeof s === "string" ? [{ text: s }] : Array.isArray(s) ? s : [s];
  return list.map((h) => ({ ...h, ranges: h.ranges ?? termRanges(h.text, query) }));
}
function EntrySnippet({ snippet: s, query, radius = 80 }) {
  const [first] = entrySnippets(s, query);
  if (!first) return null;
  const w = snippet(first.text, first.ranges, { radius });
  return /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-snippet", "data-field": "snippet", children: /* @__PURE__ */ jsx(Highlight, { text: w.text, ranges: w.ranges }) });
}
function ResultContext({ hits, max = 3, radius = 60 }) {
  if (!hits.length) return null;
  return /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-context", children: hits.slice(0, max).map((h, i) => {
    const w = snippet(h.text, h.ranges ?? [], { radius });
    return /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-result-context-hit", children: [
      h.heading && /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-context-heading", children: h.heading }),
      /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-context-text", children: /* @__PURE__ */ jsx(Highlight, { text: w.text, ranges: w.ranges }) })
    ] }, i);
  }) });
}
function ResultMain({ label, labelMatches, matches, fields, details }) {
  return /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-result-main", children: [
    /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-label", children: /* @__PURE__ */ jsx(Highlight, { text: label, ranges: labelMatches }) }),
    details === void 0 ? /* @__PURE__ */ jsx(ResultSnippet, { matches, fields }) : details
  ] });
}
function SeqElemBadge({ elem }) {
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsx("span", { className: "kbd-placeholder", title: "Any single digit (0-9)", children: "#" });
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsx("span", { className: "kbd-placeholder", title: "One or more digits (0-9)", children: "##" });
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsx("span", { className: "kbd-placeholder", title: "A number (integer or decimal)", children: "#.#" });
  }
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    elem.modifiers.meta && /* @__PURE__ */ jsx(ModifierIcon, { modifier: "meta", className: "kbd-modifier-icon" }),
    elem.modifiers.ctrl && /* @__PURE__ */ jsx(ModifierIcon, { modifier: "ctrl", className: "kbd-modifier-icon" }),
    elem.modifiers.alt && /* @__PURE__ */ jsx(ModifierIcon, { modifier: "alt", className: "kbd-modifier-icon" }),
    elem.modifiers.shift && /* @__PURE__ */ jsx(ModifierIcon, { modifier: "shift", className: "kbd-modifier-icon" }),
    /* @__PURE__ */ jsx("span", { children: formatKeyForDisplay(elem.key) })
  ] });
}
function BindingBadge({ binding }) {
  const keySeq = parseKeySeq(binding);
  return /* @__PURE__ */ jsx("kbd", { className: "kbd-kbd", children: keySeq.map((elem, i) => /* @__PURE__ */ jsxs(Fragment$1, { children: [
    i > 0 && /* @__PURE__ */ jsx("span", { className: "kbd-sequence-sep", children: " " }),
    /* @__PURE__ */ jsx(SeqElemBadge, { elem })
  ] }, i)) });
}
var previewFieldHits = (matches) => matches.filter((m) => m.field === "searchText" || m.field === "keyword").map((m) => ({ text: m.text, ranges: m.ranges, heading: m.field === "keyword" ? "Keyword" : void 0 }));
function ResultPreview({ selected, query, max = 5, radius = 160 }) {
  const { result } = selected;
  const item = selected.type === "local" ? selected.result.action : selected.result.entry;
  const href = resolveHref(item.href);
  const descriptionMatch = result.matches.find((m) => m.field === "description");
  const bindings = selected.type === "local" ? selected.result.bindings : [];
  const hits = [
    ...selected.type === "remote" ? entrySnippets(selected.result.entry.snippet, query) : [],
    ...previewFieldHits(result.matches)
  ];
  return /* @__PURE__ */ jsxs("div", { className: "kbd-omnibar-preview-content", "data-type": selected.type, children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-omnibar-preview-header", children: [
      /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-preview-title", children: /* @__PURE__ */ jsx(Highlight, { text: item.label, ranges: result.labelMatches }) }),
      item.group && /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-preview-group", children: item.group })
    ] }),
    href && /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-preview-url", children: href }),
    item.description && /* @__PURE__ */ jsx("p", { className: "kbd-omnibar-preview-description", children: /* @__PURE__ */ jsx(Highlight, { text: item.description, ranges: descriptionMatch?.ranges }) }),
    bindings.length > 0 && /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-preview-bindings", children: bindings.map((b) => /* @__PURE__ */ jsx(BindingBadge, { binding: b }, b)) }),
    /* @__PURE__ */ jsx(ResultContext, { hits, max, radius })
  ] });
}

export { BindingBadge, EntrySnippet, Highlight, ResultContext, ResultMain, ResultPreview, ResultSnippet, SNIPPET_FIELDS, contextMatch, entrySnippets };
//# sourceMappingURL=chunk-HRIAP7F7.js.map
//# sourceMappingURL=chunk-HRIAP7F7.js.map