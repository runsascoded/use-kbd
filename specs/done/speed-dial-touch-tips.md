# SpeedDial: a tap doesn't leave a button's tip open

## Problem

With a `TooltipRenderer`, `SpeedDial` mounts a button's tip on `onMouseEnter` and unmounts it on `onMouseLeave` (`tipProps` in `src/SpeedDial.tsx`). On a touch screen a tap fires the compatibility `mouseenter` but no `mouseleave` until something else is touched, so the tapped button's tip stays open over the page:

- the chevron: tapped to expand, it shows "Expand actions", which then stays (and is stale, since the dial is expanded);
- the edge tab (phase 1 of `speed-dial-rethink.md`): tapped, "Search and actions" stays next to the opened menu;
- each action button likewise.

The container's own hover (`onPointerEnter`/`onPointerLeave`) already counts only `pointerType === 'mouse'`; the per-button tips don't.

Repro (Playwright, `devices['Pixel 7']`, any app passing `TooltipRenderer`): tap `.kbd-speed-dial-chevron`, wait 1.5s: the tip is still mounted, and `document.activeElement` is the chevron with `:focus-visible` false.

## Fix

Open a button's tip on a mouse's pointer only, as the container does:

```tsx
const tipProps = (key: string, tip: Tip) => TooltipRenderer ? {
  onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse') setTooltip({ key, ...tip, anchor: e.currentTarget }) },
  onPointerLeave: () => setTooltip(null),
} : { title: tipText(tip) }
```

Keyboard focus (`:focus-visible`) showing the tip is a separate question; if it's wanted, add it as focus/blur handlers gated on `:focus-visible`, so a tap's focus still shows nothing.

## Tests

- Touch (Pixel 7 emulation): tapping the chevron, an action and the edge tab mounts no tip; after 1s, still none.
- Mouse: hovering each still shows its tip, and leaving hides it (as now).

## As built

In `SpeedDialCore`'s `tipProps` (the dial's mechanics moved to `src/SpeedDialCore.tsx` at the same time): `onPointerEnter` mounts the tip only for `pointerType === 'mouse'`, and `onPointerLeave` unmounts it. Native `title`s (no `TooltipRenderer`) are unchanged. Keyboard-focus tips weren't added.

Tests: `site/e2e/speed-dial-menu.spec.ts`, "a tap leaves no tooltip open: on the chevron, an action, or the tab" (Pixel 7; failed before the fix, at the chevron), and the mouse tests there and in `speed-dial-tooltip.spec.ts` still show each tip.

