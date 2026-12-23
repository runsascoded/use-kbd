import { useMemo, useState } from 'react'
import { Omnibar, ResultPreview, useHotkeysContext, useOmnibarEndpoint } from 'use-kbd'
import { createSearchIndex, markdownSections, pageTextEndpoint } from 'use-kbd/search'
import readme from '../../../README.md?raw'

export const README_URL = 'https://github.com/runsascoded/use-kbd'

/**
 * Site search with `use-kbd/search`: the README's sections (`createSearchIndex` over `markdownSections`, linking to
 * its headings on GitHub), and this page's own text (`pageTextEndpoint`), in a modal palette with a preview pane.
 */
export function SiteSearchDemo() {
  const ctx = useHotkeysContext()
  // The element, in state (a callback ref), so the endpoint can be built during render
  const [main, setMain] = useState<HTMLDivElement | null>(null)

  useOmnibarEndpoint('readme', useMemo(() => createSearchIndex(markdownSections(readme, { url: README_URL }), { group: 'README' }), []))
  useOmnibarEndpoint('page', useMemo(() => pageTextEndpoint({ root: main, priority: 10 }), [main]))

  return (
    <div className="palette-demo site-search-demo" ref={setMain}>
      <h1>Site search</h1>
      <p>
        Press <kbd>⌘K</kbd> (or <button type="button" onClick={ctx.openOmnibar}>search</button>) and type a few words. Results come from three places: this site's actions, every section of use-kbd's README, and the text of this page. Arrow keys move the preview pane beside the results.
      </p>

      <h2>Searching the README</h2>
      <p>
        The README is split into sections at its headings with <code>markdownSections</code>, and indexed in the browser with <code>createSearchIndex</code>. A section matches when each word you type starts a word in its title or text, so “arrow gro” finds “Arrow Groups”. Rarer words weigh more, and a word in the title more than one in the text. Each result shows its best passage, and the preview pane shows a few more.
      </p>
      <p>
        Picking a section opens it on GitHub, at its heading. Try “preview pane”, “url param”, or “escape vimium”.
      </p>

      <h2>Searching this page</h2>
      <p>
        <code>pageTextEndpoint</code> reads the page's rendered text when you type, so there's no index to build or keep current. Each paragraph, list item or heading containing your words is a result, under the heading above it. Picking one scrolls to it and highlights the words until your next click or key press.
      </p>
      <ul>
        <li>Try “glacier”: it appears only on this page, in the list below.</li>
        <li>Try “rendered text”: a phrase from the paragraph above.</li>
      </ul>

      <h2>Field notes</h2>
      <ul className="site-search-demo-notes">
        <li>A glacier moves a few centimeters a day, and faster in summer.</li>
        <li>Lichens on the moraine grow about a millimeter a year, which dates the rocks they cover.</li>
        <li>Meltwater under the glacier carries ground stone, which turns the lake below a milky turquoise.</li>
      </ul>

      <Omnibar
        placeholder="Search actions, the README, and this page…"
        renderPreview={(selected, { query }) => <ResultPreview selected={selected} query={query} />}
      />
    </div>
  )
}
