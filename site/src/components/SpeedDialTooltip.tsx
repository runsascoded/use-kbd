import { autoUpdate, flip, FloatingPortal, offset, shift, useFloating } from '@floating-ui/react'
import { useState } from 'react'
import type { SpeedDialTooltipProps } from 'use-kbd'

/**
 * A custom `TooltipRenderer` for `SpeedDial`, in place of its built-in
 * tooltip: a floating-ui tooltip left of the hovered button, with the hotkey
 * of the action it runs. `useFloating` keeps the first `elements.reference`
 * it gets, so this relies on `SpeedDial` mounting a fresh renderer for each
 * button. `/speed-dial` offers it.
 */
export function SpeedDialTooltip({ label, binding, anchor }: SpeedDialTooltipProps) {
  const [floating, setFloating] = useState<HTMLElement | null>(null)
  const { floatingStyles } = useFloating({
    elements: { reference: anchor, floating },
    placement: 'left',
    middleware: [offset(8), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  })
  return (
    <FloatingPortal>
      <div ref={setFloating} style={floatingStyles} className="speed-dial-tooltip" role="tooltip">
        <span className="speed-dial-tooltip-label">{label}</span>
        {binding && <kbd className="speed-dial-tooltip-kbd">{binding}</kbd>}
      </div>
    </FloatingPortal>
  )
}
