import { w as OmnibarEndpointConfigBase, x as OmnibarEndpointSyncConfig } from './types-BE5lREm6.cjs';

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

/** A passage of text and where the query's words hit it */
interface SearchPassage {
    text: string;
    ranges: Array<[number, number]>;
}
/** A searchable document, e.g. one section of a docs page */
interface SearchDoc {
    id: string;
    title: string;
    /** Where picking the result goes (the entry's `href`), e.g. the page's URL with the section's anchor */
    url: string;
    /** The searchable text. Blank lines separate passages: a result shows the passages its words are in. */
    text: string;
    /** Shown right of the title, e.g. the section's parent headings */
    description?: string;
    /** The result's group (default: the endpoint's) */
    group?: string;
}
interface SearchHit {
    doc: SearchDoc;
    score: number;
    /** Passages containing the query's words, most words first (the first passage when only the title matched) */
    passages: SearchPassage[];
}
interface SearchIndexOptions extends Omit<OmnibarEndpointConfigBase, 'sort'> {
    /** Most passages per result (default 3): the row shows the first, a preview pane more */
    maxPassages?: number;
}
/** An endpoint config (pass it to `useOmnibarEndpoint`), plus the index's `search` */
interface SearchIndex extends OmnibarEndpointSyncConfig {
    /** Every document matching `query`, best first */
    search: (query: string) => SearchHit[];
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
declare function createSearchIndex(docs: SearchDoc[], { maxPassages, ...config }?: SearchIndexOptions): SearchIndex;
interface MarkdownSectionsOptions {
    /** The page's URL: a section's is this plus `#` and its anchor */
    url: string;
    /** Every section's group (default: the endpoint's) */
    group?: string;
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
declare function markdownSections(md: string, { url, group }: MarkdownSectionsOptions): SearchDoc[];
interface PageTextOptions extends Omit<OmnibarEndpointConfigBase, 'sort'> {
    /**
     * What to search (default: `document.body`): an element (e.g. held in state by a callback ref, so the endpoint can
     * be built during render), a CSS selector, or a function returning one; `null` (not mounted yet) finds nothing
     */
    root?: Element | string | null | (() => Element | null);
    /** Text inside elements matching this is skipped (default: the omnibar, scripts and styles, `[data-kbd-search-ignore]`) */
    ignore?: string;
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
declare function pageTextEndpoint({ root, ignore, ...config }?: PageTextOptions): OmnibarEndpointSyncConfig;

export { type MarkdownSectionsOptions, type PageTextOptions, type SearchDoc, type SearchHit, type SearchIndex, type SearchIndexOptions, type SearchPassage, createSearchIndex, markdownSections, pageTextEndpoint };
