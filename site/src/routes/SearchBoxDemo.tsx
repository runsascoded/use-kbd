import { Omnibar } from 'use-kbd'
import { PaletteDemoState } from '../components/PaletteDemoState'
import { usePaletteDemo } from './paletteDemo'

/**
 * `<Omnibar inline>`: the command palette as a search box in a top nav. ⌘K
 * (or the SpeedDial's search button) focuses it; results drop down below it.
 */
export function SearchBoxDemo() {
  const state = usePaletteDemo()
  return (
    <div className="palette-demo">
      <header className="search-box-demo-nav">
        <strong>Acme Docs</strong>
        <span className="search-box-demo-links">Guides · API · Blog</span>
        <div className="search-box-demo-search">
          <Omnibar inline placeholder="Search…" />
        </div>
      </header>
      <h1>Search box</h1>
      <p>
        <code>&lt;Omnibar inline /&gt;</code> renders the command palette in the page instead of as a modal: here, a search box in a site's top nav. Click it, or press <kbd>⌘K</kbd> to focus it; results drop down below it, and Escape or a click elsewhere hands the keyboard back to the page. Try “inc”, or “fruit” for an async endpoint.
      </p>
      <PaletteDemoState {...state} />
    </div>
  )
}
