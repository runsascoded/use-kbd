import { Link, useSearchParams } from 'react-router-dom'
import { entrySnippets, formatBinding, Omnibar, ResultContext } from 'use-kbd'
import { PaletteDemoState } from '../components/PaletteDemoState'
import { usePaletteDemo } from './paletteDemo'

/**
 * `<Omnibar inline>`: the command palette as a search box in a top nav. ⌘K
 * (or the SpeedDial's search button) focuses it; results drop down below it.
 * `?details=context` customizes the rows' details lines.
 */
export function SearchBoxDemo() {
  const state = usePaletteDemo()
  const [params] = useSearchParams()
  const context = params.get('details') === 'context'
  return (
    <div className="palette-demo">
      <header className="search-box-demo-nav">
        <strong>Acme Docs</strong>
        <span className="search-box-demo-links">Guides · API · Blog</span>
        <div className="search-box-demo-search">
          {context
            ? <Omnibar
              inline
              placeholder="Search…"
              // Every matching section of a docs page, under its heading
              renderRemoteDetails={(r, { query }) => <ResultContext hits={entrySnippets(r.entry.snippet, query)} />}
              // Actions: their shortcut, spelled out (none: no details line)
              renderDetails={r => r.bindings.length ? `Shortcut: ${r.bindings.map(formatBinding).join(', ')}` : null}
            />
            : <Omnibar inline placeholder="Search…" />}
        </div>
      </header>
      <h1>Search box</h1>
      <p>
        <code>&lt;Omnibar inline /&gt;</code> renders the command palette in the page instead of as a modal: here, a search box in a site's top nav. Click it, or press <kbd>⌘K</kbd> to focus it; results drop down below it, and Escape or a click elsewhere hands the keyboard back to the page. Try “inc”, “fruit” for an async endpoint, or “api keys” for a full-text docs search, whose results show where the words hit.
      </p>
      <p>
        {context
          ? <>Details: every matching section (<code>renderRemoteDetails</code>), and actions' shortcuts (<code>renderDetails</code>). <Link to="/search-box">Default details</Link></>
          : <>Details: the default, each result's best snippet. <Link to="/search-box?details=context">Every matching section</Link></>}
      </p>
      <PaletteDemoState {...state} />
    </div>
  )
}
