import { CmdkPalette } from '../components/CmdkPalette'
import { PaletteDemoState } from '../components/PaletteDemoState'
import { usePaletteDemo } from './paletteDemo'

/** A cmdk palette on use-kbd: see `CmdkPalette`. */
export function CmdkDemo() {
  const state = usePaletteDemo()
  return (
    <div className="palette-demo">
      <h1>cmdk palette</h1>
      <p>
        Press <kbd>⌘K</kbd>. The palette is rendered by <a href="https://github.com/dip/cmdk">cmdk</a> through <code>&lt;Omnibar&gt;</code>'s render function: use-kbd ranks the actions and endpoint results and runs the one you pick, and cmdk draws the list. Source: <a href="https://github.com/runsascoded/use-kbd/blob/main/site/src/components/CmdkPalette.tsx"><code>CmdkPalette.tsx</code></a>.
      </p>
      <PaletteDemoState {...state} />
      <CmdkPalette />
    </div>
  )
}
