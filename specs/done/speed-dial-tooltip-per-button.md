# `SpeedDial`: a fresh `TooltipRenderer` for each button

From the path session (`~/c/hccs/path`), 2026-12-21.

## Bug

With a `TooltipRenderer`, moving the pointer from one `SpeedDial` button straight into the next changes the tooltip's text but leaves it beside the first button hovered.

- On path it was seen by hand, and fixed there in `621345b`.
- On the live [hbt.hccs.dev][hbt]: hover the search button, then Shortcuts, then "Cycle theme". "Cycle theme"'s tooltip stays level with the search button.
- njt and ctbk build their renderers the same way.

## Cause

- `SpeedDial` renders one `<TooltipRenderer title={…} anchor={…} />` with no `key` (`src/SpeedDial.tsx:293`).
  - Leaving one button and entering the next fires `mouseleave`, then `mouseenter`, in one dispatch. React batches `setTooltip(null)` with the following `setTooltip({ … })`.
  - So the renderer never unmounts. It re-renders with a new `anchor`.
- The consumers' renderers hand `anchor` to `useFloating({ elements: { reference: anchor } })`.
  - `@floating-ui/react` 0.27's `useFloatingRootContext` keeps the first `elements.reference` in state (`useState(elementsProp.reference)`).
  - It positions against that first element from then on.
- In badge mode the dial has `gap: 0`, so neighboring circles touch on their center line.
  - A pointer moving straight up or down goes from one button directly into the next.
  - One crossing beside the circles' rounded edges passes over the container first. That closes the tooltip, so the next one opens fresh in the right place.
  - That's probably why it shows only now and then by hand. This is inferred from border-radius hit testing, not measured.

## Change

Key the renderer per button, so each button mounts a fresh one:

- Keep a key in the tooltip state: the action's `key`, plus fixed keys for the primary and chevron buttons.
- Render `<TooltipRenderer key={tooltip.key} … />`.

Every consumer's renderer is then fixed with no change on its side. Say in `TooltipRenderer`'s doc comment that it mounts once per hovered button.

## Test

Hover the primary button, then each action in turn. Each Playwright `hover()` moves straight to its target, which reproduces the bug every time. Each tooltip's vertical center should equal its button's.

path's `www/e2e/speed-dial.spec.ts` (`621345b`) does this against path's renderer. Before path's fix it failed: every tooltip after the first sat 54–177px low, level with the search button.

## Consumers

- **path** (`^0.12.0`, npm): its `AnchorTooltip` (`www/src/Tooltip.tsx`) already sets the reference per anchor, which works with or without this.
- **hbt** (`^0.13.0`), **njt** (`^0.12.0`) and **ctbk** (GitHub `e8de795`): bumping fixes them.
- **tk's planned `tk-tooltip`** is to include "the renderer use-kbd's `SpeedDial` takes" (`~/c/hccs/tk/specs/initial.md`).

[hbt]: https://hbt.hccs.dev

## Implementation

- `src/SpeedDial.tsx`: the tooltip state carries a `key` (`'primary'`, `'chevron'`, `action:<key>`), and the renderer is `<TooltipRenderer key={tooltip.key} … />`. `TooltipRenderer`'s doc comment says it mounts once per hovered button.
- **The demo site now uses a `TooltipRenderer`.** `site/src/components/SpeedDialTooltip.tsx` is a `@floating-ui/react` 0.27 tooltip (`placement: 'left'`, `offset` / `flip` / `shift`, `autoUpdate`, in a `FloatingPortal`). The site gains a `@floating-ui/react` dependency. The floating element is held in state and passed as `elements.floating`, since `ref={refs.setFloating}` trips the `react-hooks/refs` lint rule.
- **Test:** `site/e2e/speed-dial-tooltip.spec.ts` hovers the primary button, the chevron, then each action, bottom to top. Each tooltip must show its button's label, with its vertical center on the button's (within 1px). Before the fix it failed at the chevron, 52px low (level with the primary button); with the fix it passes.
- README: the `<SpeedDial>` section documents `TooltipRenderer` and links the site's renderer.

