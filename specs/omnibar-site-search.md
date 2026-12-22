# Omnibar as site search: snippets, search-engine recipes, current-page text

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
| Details | `renderDetails={(result, state) => …}` on `<Omnibar>` | Just the details area, for local and remote rows. The label, group, bindings, link arrow and selection stay built in |
| Preview pane | `renderPreview={(selected) => …}` | A side pane for the selected result (larger context, several hits, metadata), like Raycast's or Alfred's. Off by default; stacks under the list at narrow widths |
| Row | `renderResult` / `renderRemoteResult` (exist) | The whole row |
| Palette | `children` render prop / `useOmnibar` (exist) | Everything, e.g. the cmdk example |

- **Data:** add `OmnibarEntryBase.snippet?: string | { text: string; ranges?: [number, number][] }`. The default details show `description` and then the snippet (dimmed, `<Highlight>`ed, clamped to 2 lines). Local actions get the same details from their best non-label `matches` (what the slide-search demo does by hand today).
- **Reference implementations**, exported and used as the defaults, so a custom `renderDetails` can compose them:
  - `<ResultSnippet>`: one highlighted window around the best hit (the default details).
  - `<ResultContext>`: several hits with their headings, e.g. Pagefind's `sub_results` or a local result's `matches` across fields.
  - `<ResultPreview>`: a pane with the title, URL, and the best few snippets, for `renderPreview`.
- `state` passed to `renderDetails` / `renderPreview`: `{ selected, query }`, as for `renderResult`.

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

1. Details levels (data, `renderDetails`, `<ResultSnippet>` / `<ResultContext>`) and the helpers (`markedSnippet`, `termRanges`).
2. `renderPreview` and `<ResultPreview>`.
3. `use-kbd/search`: `createSearchIndex` and `usePageTextEndpoint`, with the demo.
4. README recipes (Pagefind, Algolia, vector).

## Decided

- Show both `description` and `snippet` when an entry has both (description first). Apps choose otherwise via `renderDetails`.
- The client-side index ships as the optional, dependency-free `use-kbd/search` subpath (see 3).
