import { Link, useSearchParams } from 'react-router-dom'
import { entrySnippets, formatBinding, Omnibar, ResultContext, ResultPreview } from 'use-kbd'
import type { OmnibarProps } from 'use-kbd'
import { PaletteDemoState } from '../components/PaletteDemoState'
import { usePaletteDemo } from './paletteDemo'

const contextDetails: Partial<OmnibarProps> = {
  // Every matching section of a docs page, under its heading
  renderRemoteDetails: (r, { query }) => <ResultContext hits={entrySnippets(r.entry.snippet, query)} />,
  // Actions: their shortcut, spelled out (none: no details line)
  renderDetails: r => r.bindings.length ? `Shortcut: ${r.bindings.map(formatBinding).join(', ')}` : null,
}

const renderPreview: OmnibarProps['renderPreview'] = (selected, { query }) => <ResultPreview selected={selected} query={query} />

/**
 * `<Omnibar inline>`: the command palette as a search box in a top nav. ⌘K
 * (or the SpeedDial's search button) focuses it; results drop down below it.
 * `?details=context` customizes the rows' details lines, and `?preview` adds a
 * preview pane for the selected result.
 */
export function SearchBoxDemo() {
  const state = usePaletteDemo()
  const [params] = useSearchParams()
  const context = params.get('details') === 'context'
  const preview = params.has('preview')
  /** This page's URL with `key` set (or removed, for `null`) */
  const toggled = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value === null) next.delete(key)
    else next.set(key, value)
    const search = next.toString().replace(/=(?=&|$)/g, '')
    return `/search-box${search ? `?${search}` : ''}`
  }
  return (
    <div className="palette-demo">
      <header className="search-box-demo-nav">
        <strong>Acme Docs</strong>
        <span className="search-box-demo-links">Guides · API · Blog</span>
        <div className="search-box-demo-search">
          <Omnibar
            inline
            placeholder="Search…"
            {...context ? contextDetails : {}}
            renderPreview={preview ? renderPreview : undefined}
          />
        </div>
      </header>
      <h1>Search box</h1>
      <p>
        <code>&lt;Omnibar inline /&gt;</code> renders the command palette in the page instead of as a modal: here, a search box in a site's top nav. Click it, or press <kbd>⌘K</kbd> to focus it; results drop down below it, and Escape or a click elsewhere hands the keyboard back to the page. Try “inc”, “fruit” for an async endpoint, or “api keys” for a full-text docs search, whose results show where the words hit.
      </p>
      <ul>
        <li>
          {context
            ? <>Details: every matching section (<code>renderRemoteDetails</code>), and actions' shortcuts (<code>renderDetails</code>). <Link to={toggled('details', null)}>Default details</Link></>
            : <>Details: the default, each result's best snippet. <Link to={toggled('details', 'context')}>Every matching section</Link></>}
        </li>
        <li>
          {preview
            ? <>Preview: <code>renderPreview</code> with <code>&lt;ResultPreview&gt;</code>, beside the results; arrow keys move it. <Link to={toggled('preview', null)}>No preview</Link></>
            : <>Preview: none. <Link to={toggled('preview', '')}>Preview pane</Link></>}
        </li>
      </ul>
      <PaletteDemoState {...state} />
    </div>
  )
}
