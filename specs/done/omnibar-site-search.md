# Omnibar as site search: snippets, search-engine recipes, current-page text

Status: done (all four phases; see Phasing for what was built).

## Goal

Let an app's ⌘K box (modal or `<Omnibar inline>`) find text anywhere on the site, not just actions, and show each hit with surrounding context (a snippet with the match highlighted), so users can judge relevance before choosing.

## Today

- Endpoints can already query anything: `useOmnibarEndpoint` with async `fetch(query, signal, pagination)` can call Pagefind, Algolia, a server's full-text search, or a vector search. `sort: 'none'` keeps the engine's relevance order, and `minQueryLength`, `pageSize` and `pagination: 'scroll'` are supported.
- Endpoint rows show `label` plus a dimmed `description`, with no highlighting. Local actions already have `matches`, `snippet()` and `<Highlight>` (see `omnibar-match-context`).
- `renderRemoteResult` lets an app draw its own rows, but every app would rewrite the same snippet row.

## Proposal

### 1. Result details: data, ref impls, and hooks at each level

Each row has a **details** area under its label: the context that helps a user judge a hit. Customization comes in layers, from no code to the whole palette:

| Level | What the app writes | Covers |
|---|---|---|
| Data | `snippet` / `description` on entries | Default details, no rendering code |
| Details | `renderDetails` / `renderRemoteDetails` on `<Omnibar>`: `(result, state) => …` | Just the details area, of local / endpoint rows. The label, group, bindings, link arrow and selection stay built in |
| Preview pane | `renderPreview={(selected) => …}` | A side pane for the selected result (larger context, several hits, metadata), like Raycast's or Alfred's. Off by default; stacks under the list at narrow widths |
| Row | `renderResult` / `renderRemoteResult` (exist) | The whole row |
| Palette | `children` render prop / `useOmnibar` (exist) | Everything, e.g. the cmdk example |

- **Data:** add `OmnibarEntryBase.snippet?: string | { text: string; ranges?: [number, number][] }`. The default details show `description` and then the snippet (dimmed, `<Highlight>`ed, clamped to 2 lines). Local actions get the same details from their best non-label `matches` (what the slide-search demo does by hand today).
- **Reference implementations**, exported and used as the defaults, so a custom `renderDetails` can compose them:
  - `<ResultSnippet>`: one highlighted window around the best hit (the default details).
  - `<ResultContext>`: several hits with their headings, e.g. Pagefind's `sub_results` or a local result's `matches` across fields.
  - `<ResultPreview>`: a pane with the title, URL, and the best few snippets, for `renderPreview`.
- `state` passed to `renderDetails`: `{ selected, query }`, as for `renderResult`; `renderPreview` gets the selected result and `{ query }`.

### 2. Helpers that turn engine output into `{ text, ranges }`

- `markedSnippet(html, { tag = 'mark' })`: parses `<mark>`-delimited excerpts (Pagefind's `excerpt`, Algolia's `_snippetResult` with its highlight tags), decodes entities, and returns plain text plus ranges. It never touches `innerHTML`.
- `termRanges(text, query)`: ranges for the query's words, for engines that return no highlights (vector search).

### 3. An optional client-side index: `use-kbd/search`

Ship one, but as a separate, dependency-free subpath export (its own tsup entry), so apps that don't import it don't download it. `check:dist` covers the new entry. Reasons to ship it rather than only a recipe:

- Ranking and highlights match the actions', since it reuses the existing matching and `snippet()`.
- The current-page search (below) needs the same text scanning, tokenizing and snippet code.
- With no dependencies, it costs nothing to apps that don't use it.

Scope: small-to-medium corpora, such as a docs site's sections or a few thousand short documents (a few MB of text). `createSearchIndex(docs: { id, title, url, text, group? }[])` returns an endpoint config for `useOmnibarEndpoint`. It tokenizes into words with prefix matching, not fuzzy subsequences: fuzzy alignment over long text is slow and noisy, and titles keep fuzzy matching. A small build script (or Vite plugin) extracts sections from Markdown or prerendered routes into JSON.

For larger or static sites, the README recommends Pagefind (a chunked, lazily loaded index). For semantic hits, it recommends a vector endpoint. Both are recipes, below.

### 4. Current-page text: `usePageTextEndpoint`

`usePageTextEndpoint({ root, group: 'On this page' })` (in `use-kbd/search`) searches the rendered page's text, with a `TreeWalker` over text nodes under `root`. Its entries' handlers scroll to the hit and highlight it, using the CSS Custom Highlight API with a transient `<mark>` as a fallback. This covers "any text on this page" without an index; other pages still need an index or an engine.

### 5. README recipes ("Site search" section)

- **Pagefind:** one entry per `sub_results` heading, with `href` set to its anchor URL and `snippet` from `markedSnippet(excerpt)`, plus `renderPreview` with `<ResultContext>` for the page's other hits. The index is built from the static output (`pagefind --site dist`), so it is missing under `vite dev`.
- **Algolia / server full-text search:** the same shape.
- **Vector search:** the server returns chunk text, a URL and a score. Use `minQueryLength: 3`, `sort: 'none'`, and `termRanges` for highlights. Debouncing comes from the existing endpoint debounce.

### 6. Demo and e2e

Add a `/site-search` route: a `createSearchIndex` over the README's sections (JSON built at build time), "On this page", and a `renderPreview` pane. The e2e tests assert:

- the exact details text and `mark` ranges for a known query, in the default row and in a custom `renderDetails`;
- that the preview pane follows the selection;
- that selecting a hit navigates or scrolls to it.

## Phasing

1. **Done:** the details levels and helpers. As built:
   - `OmnibarEntryBase.snippet?: string | OmnibarSnippet | OmnibarSnippet[]`, where `OmnibarSnippet` is `{ text, ranges?, heading? }`. A list is for several matching sections; the default row shows the first one.
   - Two props, `renderDetails` (local) and `renderRemoteDetails` (endpoint), mirroring `renderResult` / `renderRemoteResult` rather than one prop over a union of result types. Returning `null` leaves no line.
   - `<EntrySnippet>` (an entry's first snippet, windowed, 2 lines) joins the existing `<ResultSnippet>` (a local field match). `<ResultContext hits>` shows several hits under headings, and `entrySnippets(snippet, query)` normalizes an entry's snippets for it.
   - `markedSnippet(html, { tag })` and `termRanges(text, query)`.
   - Demo: `/search-box` searches a stand-in full-text docs index whose `<mark>` excerpts go through `markedSnippet`, and `?details=context` uses both hooks. `site/e2e/result-details.spec.ts` covers it.
2. **Done:** `renderPreview` and `<ResultPreview>`. As built:
   - One prop, `renderPreview(selected, { query })`, over a union `OmnibarSelection = { type: 'local' | 'remote', result }`: unlike a row's details, the pane shows whichever result is selected. `useOmnibar` and `<Omnibar>`'s render props also return `selected`, for custom palettes.
   - The pane is shown while there are results, and stays (empty) when `renderPreview` returns `null`, so the list keeps its width as the selection moves. A modal palette with a preview widens to 860px (`--kbd-omnibar-preview-max-width`); a container query stacks the pane under the results below 560px of palette width (covering a narrow `inline` dropdown too); it's hidden on touch-only devices. An `inline` dropdown is as wide as its box, so apps widen `.kbd-omnibar-dropdown` for a side-by-side pane (the demo positions it against its nav).
   - `<ResultPreview selected query max=5 radius=160>`: title, group, URL (`href`, resolved), description (highlighted where it matched), an action's bindings (`<BindingBadge>`, now exported), and hits: an entry's `snippet`s, then `searchText` / keyword matches.
   - Fix found on the way: `useOmnibar` reset the selection whenever results changed, so an endpoint answering (even with nothing) after the user arrowed down jumped it back to the top. Now a new query selects the first result, and results changing for the same query keep the selected one, by id.
   - Demo: `/search-box?preview`. e2e: `site/e2e/result-preview.spec.ts` (pane contents following the selection, layout at two widths, touch, `<ResultPreview>` markup, the selection fix).
3. **Done:** `use-kbd/search`, with the demo. As built:
   - A second tsup entry (`src/search.ts` → `dist/search.{js,cjs,d.ts}`, `exports["./search"]`), covered by `check:dist`. It imports nothing at runtime; it bundles only the helpers it uses from `utils` (`termRanges`).
   - `pageTextEndpoint(options)`, a plain function returning an endpoint config, instead of a `usePageTextEndpoint` hook. A hook would call `useOmnibarEndpoint`, and tsup bundles each entry separately (no code splitting, and none at all for CJS), so the search entry would carry its own copy of the endpoints context and register into a registry nobody reads. As configs, both helpers go through the app's own `useOmnibarEndpoint`.
   - `createSearchIndex(docs, options)` returns the endpoint config plus `search(query)`. A sorted vocabulary makes prefix lookups a binary search. Every query word must start a word of the title or text; scores are Σ idf × (2 for a title hit + tf/(tf+1)), ×1.5 when the query appears as a phrase. Instead of fuzzy subsequences on titles, which were noisy ("rak" aligned its "a" inside "Rotating"), a title also matches when the query abbreviates it, as prefixes of successive words ("rak", "rotapi"), ranked after word matches. Results keep this order (`sort: 'none'`), scroll-paginated, with up to 3 passages (blank-line-separated) as `snippet`s.
   - `markdownSections(md, { url, group })`: one document per heading, as plain text (link text, code kept, tags and link definitions dropped, table pipes as spaces), anchored by an explicit `<a id>` or GitHub's slug (numbered when repeated), with parent headings (below `#`) as `description`. The demo imports the README with `?raw` and splits it at runtime rather than building JSON; for that, the site's MDX plugin now handles only `.mdx` and Vite's dev server may serve `../README.md`.
   - `pageTextEndpoint({ root, ignore, … })`: walks text nodes under `root` at query time, grouping them by nearest block element (paragraph, list item, cell, heading, …), skipping the omnibar, scripts and `[data-kbd-search-ignore]`, and blocks that aren't rendered. Each block with every query word is an entry, labeled by the heading above it, in page order. Picking one scrolls its first hit to the center and highlights the hits with `CSS.highlights` (`::highlight(kbd-search-hit)`, `--kbd-search-hit-bg`), or selects the first where that API is missing, until the next click or key press. No DOM mutation, so React-owned text nodes are untouched.
   - Demo: `/site-search`, a modal palette with a preview pane over the README (hits link to GitHub anchors) and the page itself. e2e: `site/e2e/site-search.spec.ts` (exact `markdownSections` and `createSearchIndex` output on fixtures; the demo's README rows match the index's hits for the real README; picking a page hit scrolls and highlights it; the palette's own text isn't searched).
4. **Done:** README recipes, "Search engines: Pagefind, Algolia, vector search". As built:
   - Pagefind: one entry per page (`data().meta.title`, `url`), its `sub_results` as snippets under their headings via `markedSnippet`, scroll-paginated over `search().results`; per-section entries (`flatMap`, `href: s.url`) as a one-line variant. The bundle exists only after `npx pagefind --site dist`, so under a dev server the import fails and the endpoint has no results (a failing endpoint contributes nothing).
   - Algolia: `liteClient` from `algoliasearch/lite`, `search({ requests: [{ indexName, query, hitsPerPage, page, attributesToSnippet }] })`, snippets from `_snippetResult.content.value` (`<em>`), more pages while `page + 1 < nbPages`.
   - Vector: a server returning chunks' text and URLs; rows highlight the query's words (`termRanges`); `minQueryLength: 3`.
   - API details checked against Pagefind's and Algolia's docs; the three snippets typecheck (`--strict`) against use-kbd's types, with Algolia's client stubbed.

## Decided

- Show both `description` and `snippet` when an entry has both. The description stays where endpoint rows already show it, a short tag right of the label; the snippet is the details line under it. Apps choose otherwise via `renderRemoteDetails`.
- The client-side index ships as the optional, dependency-free `use-kbd/search` subpath (see 3).
