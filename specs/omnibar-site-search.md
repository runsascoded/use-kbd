# Omnibar as site search: snippets, search-engine recipes, current-page text

## Goal

Let an app's ⌘K box (modal or `<Omnibar inline>`) find text anywhere on the site, not just actions, and show each hit with surrounding context (a snippet with the match highlighted), so users can judge relevance before choosing.

## Today

- Endpoints can already query anything: `useOmnibarEndpoint` with async `fetch(query, signal, pagination)` can call Pagefind, Algolia, a server's full-text search, or a vector search. `sort: 'none'` keeps the engine's relevance order, and `minQueryLength`, `pageSize` and `pagination: 'scroll'` are supported.
- Endpoint rows show `label` plus a dimmed `description`, with no highlighting. Local actions already have `matches`, `snippet()` and `<Highlight>` (see `omnibar-match-context`).
- `renderRemoteResult` lets an app draw its own rows, but every app would rewrite the same snippet row.

## Proposal

1. **`snippet` on endpoint entries.** Add `OmnibarEntryBase.snippet?: string | { text: string; ranges?: [number, number][] }`.
   - The default remote row renders it under the label with `<Highlight>`: dimmed, clamped to 2 lines, in place of `description` when both are set (open question below).
2. **Helpers to turn engine output into `{ text, ranges }`:**
   - `markedSnippet(html, { tag = 'mark' })`: parses `<mark>`-delimited excerpts (Pagefind's `excerpt`, Algolia's `_snippetResult` with its highlight tags), decodes entities, and returns plain text plus ranges. It never touches `innerHTML`.
   - `termRanges(text, query)`: ranges for the query's words, for engines that return no highlights (vector search).
3. **README recipes** (in "Search box and custom palettes", or a new "Site search" section):
   - **Pagefind:** one entry per `sub_results` heading, with `href` set to its anchor URL and `snippet` from `markedSnippet(excerpt)`. Note that the index is built from the static output (`pagefind --site dist`), so it is missing under `vite dev`.
   - **Algolia / server FTS:** the same shape.
   - **Vector search:** the server returns chunk text, a URL and a score. Use `minQueryLength: 3`, `sort: 'none'`, and `termRanges` for highlights. Debouncing comes from the existing endpoint debounce.
4. **Current-page text (optional, separate commit):** a `usePageTextEndpoint({ root, group: 'On this page' })` that searches the rendered page's text (a `TreeWalker` over text nodes under `root`). It returns entries whose handler scrolls to the hit and highlights it (the CSS Custom Highlight API, falling back to a transient `<mark>`). This covers "any text on this page" without an index. Cross-page text still needs an index.
5. **Demo and e2e:** add a `/site-search` route with a small build-time JSON index of the README's sections, searched client-side and returning snippet entries, plus "On this page". The e2e test asserts the exact snippet text and `mark` ranges for a known query, and that selecting a hit navigates or scrolls to it.

## Open questions

- With both `snippet` and `description` set, show both (description first, snippet below) or only the snippet? Leaning toward both, since a description is usually a short page title and a snippet is the context.
- Should a client-side documents index (MiniSearch-style) ship in use-kbd, or only as a recipe? Leaning toward recipe-only, to keep the library dependency-free (`check:dist` enforces this).
