/**
 * `use-kbd/search`: client-side site search for the omnibar, with no dependencies. It's a separate entry point, so
 * apps that don't import it don't download it.
 *
 * - `createSearchIndex(docs)`: an endpoint over documents (e.g. a docs site's sections), matching words by prefix.
 * - `markdownSections(md, { url })`: a Markdown file's sections, as documents for `createSearchIndex`.
 * - `pageTextEndpoint({ root })`: an endpoint over the current page's rendered text; picking a hit scrolls to it and
 *   highlights it.
 *
 * Each returns an endpoint config (or documents for one); register it with `useOmnibarEndpoint` from `use-kbd`.
 */
import type { EndpointResponse, OmnibarEndpointConfigBase, OmnibarEndpointSyncConfig, OmnibarEntry } from './types'
import { termRanges } from './utils'

const { log } = Math

const WORD = /[\p{L}\p{N}]+/gu
const isWordChar = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c)

/** A text's words, lowercased */
const words = (text: string) => text.toLowerCase().match(WORD) ?? []

/** A query's distinct words, lowercased */
const queryTerms = (query: string) => [...new Set(words(query))]

/** How many of `terms` start a word in `text` */
function termsIn(text: string, terms: string[]): number {
  const lower = text.toLowerCase()
  return terms.filter(t => {
    for (let i = lower.indexOf(t); i >= 0; i = lower.indexOf(t, i + 1)) {
      if (!isWordChar(lower[i - 1])) return true
    }
    return false
  }).length
}

/** A passage of text and where the query's words hit it */
export interface SearchPassage {
  text: string
  ranges: Array<[number, number]>
}

/** Rank passages by how many of the query's words they contain, then document order */
function rankPassages(passages: string[], terms: string[], max: number): SearchPassage[] {
  const query = terms.join(' ')
  return passages
    .map((text, i) => ({ text, i, n: termsIn(text, terms) }))
    .filter(p => p.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, max)
    .map(({ text }) => ({ text, ranges: termRanges(text, query) }))
}

/**
 * How `query` (spaces ignored) abbreviates `title`: split into prefixes of successive title words, skipping words
 * ("rak" → Rotating API keys, "rotapi" → Rotating API), as the number of pieces (fewer is better); `undefined` if it
 * doesn't.
 */
function abbreviates(query: string, title: string): number | undefined {
  const q = query.replace(/\s+/g, '').toLowerCase()
  const ws = words(title)
  if (!q) return undefined
  const memo = new Map<string, number | undefined>()
  const from = (qi: number, wi: number): number | undefined => {
    if (qi === q.length) return 0
    const key = `${qi},${wi}`
    if (memo.has(key)) return memo.get(key)
    let best: number | undefined
    for (let w = wi; w < ws.length; w++) {
      for (let k = 1; qi + k <= q.length && k <= ws[w].length && q[qi + k - 1] === ws[w][k - 1]; k++) {
        const rest = from(qi + k, w + 1)
        if (rest !== undefined && (best === undefined || rest + 1 < best)) best = rest + 1
      }
    }
    memo.set(key, best)
    return best
  }
  return from(0, 0)
}

/** Smallest index whose element is ≥ `s` */
function lowerBound(sorted: string[], s: string): number {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] < s) lo = mid + 1
    else hi = mid
  }
  return lo
}

// ============================================================================
// createSearchIndex
// ============================================================================

/** A searchable document, e.g. one section of a docs page */
export interface SearchDoc {
  id: string
  title: string
  /** Where picking the result goes (the entry's `href`), e.g. the page's URL with the section's anchor */
  url: string
  /** The searchable text. Blank lines separate passages: a result shows the passages its words are in. */
  text: string
  /** Shown right of the title, e.g. the section's parent headings */
  description?: string
  /** The result's group (default: the endpoint's) */
  group?: string
}

export interface SearchHit {
  doc: SearchDoc
  score: number
  /** Passages containing the query's words, most words first (the first passage when only the title matched) */
  passages: SearchPassage[]
}

export interface SearchIndexOptions extends Omit<OmnibarEndpointConfigBase, 'sort'> {
  /** Most passages per result (default 3): the row shows the first, a preview pane more */
  maxPassages?: number
}

/** An endpoint config (pass it to `useOmnibarEndpoint`), plus the index's `search` */
export interface SearchIndex extends OmnibarEndpointSyncConfig {
  /** Every document matching `query`, best first */
  search: (query: string) => SearchHit[]
}

interface Posting {
  doc: number
  /** Occurrences in the text */
  tf: number
  inTitle: boolean
}

/**
 * An in-memory search index over `docs`, as an omnibar endpoint. A document matches when every word of the query
 * starts a word of its title or text ("rot key" finds "Rotating API keys"), or when the query abbreviates its title
 * ("rak", "rotapi"). Results rank by how rare the matched words are across `docs` (title hits count
 * more), keep that order (`sort: 'none'`), and carry their best passages as snippets, highlighted.
 *
 * Meant for small-to-medium corpora (a docs site's sections, a few thousand short documents). For larger or static
 * sites, use an engine with a chunked index (e.g. Pagefind) from an async endpoint.
 *
 * @example
 * ```tsx
 * const docs = useMemo(() => createSearchIndex(markdownSections(readme, { url: '/docs' }), { group: 'Docs' }), [])
 * useOmnibarEndpoint('docs', docs)
 * ```
 */
export function createSearchIndex(docs: SearchDoc[], { maxPassages = 3, ...config }: SearchIndexOptions = {}): SearchIndex {
  const postings = new Map<string, Posting[]>()
  docs.forEach((d, doc) => {
    const counts = new Map<string, number>()
    for (const w of words(d.text)) counts.set(w, (counts.get(w) ?? 0) + 1)
    const title = new Set(words(d.title))
    for (const w of new Set([...counts.keys(), ...title])) {
      let list = postings.get(w)
      if (!list) postings.set(w, list = [])
      list.push({ doc, tf: counts.get(w) ?? 0, inTitle: title.has(w) })
    }
  })
  // Sorted, so the words a term prefixes are one contiguous run
  const vocab = [...postings.keys()].sort()
  const passages = docs.map(d => d.text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean))

  /** Per document: occurrences of words starting with `term`, and whether one is in its title */
  const lookup = (term: string) => {
    const found = new Map<number, { tf: number, inTitle: boolean }>()
    for (let i = lowerBound(vocab, term); i < vocab.length && vocab[i].startsWith(term); i++) {
      for (const p of postings.get(vocab[i])!) {
        const f = found.get(p.doc)
        if (f) {
          f.tf += p.tf
          f.inTitle ||= p.inTitle
        } else {
          found.set(p.doc, { tf: p.tf, inTitle: p.inTitle })
        }
      }
    }
    return found
  }

  const search = (query: string): SearchHit[] => {
    const terms = queryTerms(query)
    if (!terms.length) return []
    const perTerm = terms.map(lookup)
    const phrase = terms.length > 1 ? query.trim().toLowerCase() : null
    const scored: Array<{ i: number, tier: number, score: number }> = []
    docs.forEach((d, i) => {
      if (perTerm.every(f => f.has(i))) {
        let score = 0
        for (const f of perTerm) {
          const { tf, inTitle } = f.get(i)!
          score += log(1 + docs.length / f.size) * ((inTitle ? 2 : 0) + tf / (tf + 1))
        }
        if (phrase && `${d.title}\n${d.text}`.toLowerCase().includes(phrase)) score *= 1.5
        scored.push({ i, tier: 1, score })
        return
      }
      // Titles also match abbreviated (initials, word prefixes), after the word matches; fewer pieces first
      const pieces = abbreviates(query, d.title)
      if (pieces !== undefined) scored.push({ i, tier: 0, score: 1 / pieces })
    })
    scored.sort((a, b) => b.tier - a.tier || b.score - a.score || a.i - b.i)
    return scored.map(({ i, score }) => {
      const ps = rankPassages(passages[i], terms, maxPassages)
      return { doc: docs[i], score, passages: ps.length || !passages[i].length ? ps : [{ text: passages[i][0], ranges: [] }] }
    })
  }

  let last: { query: string, hits: SearchHit[] } | undefined
  const filter = (query: string, { offset, limit }: { offset: number, limit: number }): EndpointResponse => {
    if (last?.query !== query) last = { query, hits: search(query) }
    const { hits } = last
    return {
      entries: hits.slice(offset, offset + limit).map(({ doc, passages }): OmnibarEntry => ({
        id: doc.id,
        label: doc.title,
        href: doc.url,
        ...doc.description !== undefined && { description: doc.description },
        ...doc.group !== undefined && { group: doc.group },
        snippet: passages,
      })),
      total: hits.length,
      hasMore: offset + limit < hits.length,
    }
  }

  return { pagination: 'scroll', ...config, sort: 'none', filter, search }
}

// ============================================================================
// markdownSections
// ============================================================================

export interface MarkdownSectionsOptions {
  /** The page's URL: a section's is this plus `#` and its anchor */
  url: string
  /** Every section's group (default: the endpoint's) */
  group?: string
}

/** GitHub's heading anchor: lowercased, punctuation dropped, each space a `-` */
const githubSlug = (text: string) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-')

/** Inline Markdown and HTML → text, leaving code spans' contents as written */
function plainInline(s: string): string {
  return s.split(/(`+)(.+?)\1/).map((part, i) => {
    // `split` with 2 groups: [text, ticks, code, text, ticks, code, …]
    if (i % 3 === 1) return ''
    if (i % 3 === 2) return part
    return part
      .replace(/!\[[^\]]*\](\([^)]*\)|\[[^\]]*\])/g, '')
      .replace(/\[([^\]]*)\](\([^)]*\)|\[[^\]]*\])/g, '$1')
      .replace(/\[([^\]]+)\]/g, '$1')
      .replace(/<\/?[A-Za-z][^>]*>/g, '')
      .replace(/\*\*|__|\*/g, '')
      .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[e]!)
  }).join('')
}

/**
 * A Markdown document's sections, one per heading, as documents for `createSearchIndex`. A section's text is its
 * content up to the next heading, as plain text: links' text, code spans' and blocks' contents, no HTML tags or
 * link definitions. Its URL ends with the heading's anchor: an explicit `<a id="…">` in the heading, else GitHub's
 * (so a README's sections link to its headings on GitHub). Its description is its parent headings below the title
 * (`#`), e.g. "Components › `<Omnibar>`".
 *
 * Text before the first heading is dropped. Run this at build time (writing JSON) for large documents, or at
 * runtime on a `?raw` import for small ones.
 */
export function markdownSections(md: string, { url, group }: MarkdownSectionsOptions): SearchDoc[] {
  const docs: SearchDoc[] = []
  const slugCounts = new Map<string, number>()
  const parents: Array<{ level: number, title: string }> = []
  let current: { doc: SearchDoc, lines: string[] } | undefined
  let fence: { char: string, len: number } | undefined

  const finish = () => {
    if (!current) return
    current.doc.text = current.lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
    docs.push(current.doc)
  }

  for (const line of md.split('\n')) {
    const f = line.match(/^\s{0,3}(`{3,}|~{3,})/)
    if (fence) {
      if (f && f[1][0] === fence.char && f[1].length >= fence.len && !line.slice(f[0].length).trim()) fence = undefined
      else current?.lines.push(line)
      continue
    }
    if (f) {
      fence = { char: f[1][0], len: f[1].length }
      continue
    }
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
    if (h) {
      finish()
      const level = h[1].length
      const title = plainInline(h[2]).trim()
      // GitHub numbers repeated anchors (`-1`, `-2`), counting every heading's
      const base = githubSlug(title)
      const n = slugCounts.get(base) ?? 0
      slugCounts.set(base, n + 1)
      const anchor = h[2].match(/<a\s+(?:id|name)="([^"]+)"/)?.[1] ?? (n ? `${base}-${n}` : base)
      while (parents.length && parents[parents.length - 1].level >= level) parents.pop()
      const path = parents.filter(p => p.level > 1).map(p => p.title)
      parents.push({ level, title })
      current = {
        doc: {
          id: `${url}#${anchor}`,
          title,
          url: `${url}#${anchor}`,
          text: '',
          ...path.length && { description: path.join(' › ') },
          ...group !== undefined && { group },
        },
        lines: [],
      }
      continue
    }
    if (!current) continue
    if (/^\s*\[[^\]]+\]:\s+\S/.test(line)) continue // link definition
    if (/^\s*(\|?\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)) continue // table separator, or a rule
    current.lines.push(plainInline(line
      .replace(/^\s*>\s?/, '')
      .replace(/^\s*([-*+]|\d+[.)])\s+/, '')
      .replace(/\s*\|\s*/g, ' ')).trim())
  }
  finish()
  return docs
}

// ============================================================================
// pageTextEndpoint
// ============================================================================

export interface PageTextOptions extends Omit<OmnibarEndpointConfigBase, 'sort'> {
  /**
   * What to search (default: `document.body`): an element (e.g. held in state by a callback ref, so the endpoint can
   * be built during render), a CSS selector, or a function returning one; `null` (not mounted yet) finds nothing
   */
  root?: Element | string | null | (() => Element | null)
  /** Text inside elements matching this is skipped (default: the omnibar, scripts and styles, `[data-kbd-search-ignore]`) */
  ignore?: string
}

const DEFAULT_IGNORE = '.kbd-omnibar, .kbd-omnibar-backdrop, script, style, noscript, template, [data-kbd-search-ignore]'
const HEADINGS = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6'])
const BLOCKS = new Set([
  ...HEADINGS, 'P', 'LI', 'DT', 'DD', 'TD', 'TH', 'CAPTION', 'BLOCKQUOTE', 'PRE', 'FIGCAPTION', 'SUMMARY', 'LEGEND',
  'DIV', 'SECTION', 'ARTICLE', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'NAV', 'BODY', 'UL', 'OL', 'DL', 'TABLE', 'FORM',
  'FIGURE', 'DETAILS', 'FIELDSET',
])

/** A block's text, and the text nodes it's made of (each at its offset in `text`) */
interface PagePassage {
  block: Element
  heading: Element | undefined
  nodes: Array<{ node: Text, start: number }>
  text: string
}

function resolveRoot(root: PageTextOptions['root']): Element | null {
  if (root === undefined) return document.body
  if (typeof root === 'function') return root()
  if (typeof root === 'string') return document.querySelector(root)
  return root
}

const isVisible = (el: Element) => el.checkVisibility?.({ visibilityProperty: true }) ?? el.getClientRects().length > 0

/** `root`'s rendered text, as passages: each block element's own text (not its child blocks'), in document order */
function pagePassages(root: Element, ignore: string): PagePassage[] {
  const passages = new Map<Element, PagePassage>()
  let heading: Element | undefined
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => !n.nodeValue?.trim() || n.parentElement?.closest(ignore) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  })
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    let block: Element | null = node.parentElement
    while (block && block !== root && !BLOCKS.has(block.tagName)) block = block.parentElement
    if (!block) continue
    if (HEADINGS.has(block.tagName)) heading = block
    let p = passages.get(block)
    if (!p) passages.set(block, p = { block, heading, nodes: [], text: '' })
    p.nodes.push({ node, start: p.text.length })
    p.text += node.nodeValue
  }
  return [...passages.values()].filter(p => isVisible(p.block))
}

/** A DOM `Range` over `[a, b)` of a passage's text, if its nodes are still in the page */
function domRange(p: PagePassage, [a, b]: [number, number]): Range | undefined {
  // The last node starting at (or, for an end, before) `offset`
  const at = (offset: number, end: boolean) => {
    let n = p.nodes[0]
    for (const m of p.nodes) if (end ? m.start < offset : m.start <= offset) n = m
    return n.node.isConnected ? { node: n.node, offset: offset - n.start } : undefined
  }
  const start = at(a, false)
  const end = at(b, true)
  if (!start || !end) return undefined
  const range = document.createRange()
  range.setStart(start.node, start.offset)
  range.setEnd(end.node, end.offset)
  return range
}

const HIGHLIGHT = 'kbd-search-hit'
let clearHighlight: (() => void) | undefined

/**
 * Highlight `ranges` (the CSS Custom Highlight API's `::highlight(kbd-search-hit)`, else by selecting the first) until
 * the next click or key press.
 */
function highlight(ranges: Range[]) {
  clearHighlight?.()
  const registry = typeof CSS !== 'undefined' ? CSS.highlights : undefined
  if (registry && typeof Highlight === 'function') {
    registry.set(HIGHLIGHT, new Highlight(...ranges))
  } else {
    const selection = getSelection()
    selection?.removeAllRanges()
    selection?.addRange(ranges[0])
  }
  const clear = () => {
    registry?.delete(HIGHLIGHT)
    document.removeEventListener('pointerdown', clear, true)
    document.removeEventListener('keydown', clear, true)
    if (clearHighlight === clear) clearHighlight = undefined
  }
  clearHighlight = clear
  // Not on the click or key press that picked the result, which may still be propagating
  setTimeout(() => {
    if (clearHighlight !== clear) return
    document.addEventListener('pointerdown', clear, true)
    document.addEventListener('keydown', clear, true)
  })
}

/** Scroll a passage's first hit into view, and highlight its hits */
function reveal(p: PagePassage, ranges: Array<[number, number]>) {
  const dom = ranges.map(r => domRange(p, r)).filter((r): r is Range => !!r)
  const target = dom[0]?.startContainer.parentElement ?? (p.block.isConnected ? p.block : undefined)
  target?.scrollIntoView({ block: 'center' })
  if (dom.length) highlight(dom)
}

/**
 * An omnibar endpoint over the current page's rendered text ("On this page"), searched at query time: no index, so
 * it follows whatever the page shows. Each block (paragraph, list item, cell, heading, …) whose text contains every
 * word of the query, as word prefixes, is a result: labeled by the heading above it, with the block's text as its
 * snippet, in page order. Picking one scrolls to it and highlights the hits (`::highlight(kbd-search-hit)`, styled in
 * `use-kbd/styles.css`), until the next click or key press.
 *
 * @example
 * ```tsx
 * const [main, setMain] = useState<HTMLElement | null>(null) // <main ref={setMain}>
 * useOmnibarEndpoint('page', useMemo(() => pageTextEndpoint({ root: main }), [main]))
 * ```
 */
export function pageTextEndpoint({ root, ignore = DEFAULT_IGNORE, ...config }: PageTextOptions = {}): OmnibarEndpointSyncConfig {
  let last: { query: string, entries: OmnibarEntry[] } | undefined
  const search = (query: string): OmnibarEntry[] => {
    const el = resolveRoot(root)
    const terms = queryTerms(query)
    if (!el || !terms.length) return []
    const q = terms.join(' ')
    const fallbackLabel = document.title || 'This page'
    return pagePassages(el, ignore)
      .filter(p => termsIn(p.text, terms) === terms.length)
      .map((p, i): OmnibarEntry => {
        const ranges = termRanges(p.text, q)
        const isHeading = p.heading === p.block
        return {
          id: `page-text-${i}`,
          label: p.heading?.textContent?.trim() || fallbackLabel,
          ...!isHeading && { snippet: { text: p.text, ranges } },
          handler: () => reveal(p, ranges),
        }
      })
  }
  const filter = (query: string, { offset, limit }: { offset: number, limit: number }): EndpointResponse => {
    // A new search (offset 0) re-reads the page; later pages reuse its passages
    if (offset === 0 || last?.query !== query) last = { query, entries: search(query) }
    const { entries } = last
    return { entries: entries.slice(offset, offset + limit), total: entries.length, hasMore: offset + limit < entries.length }
  }
  return { group: 'On this page', pagination: 'scroll', ...config, sort: 'none', filter }
}
