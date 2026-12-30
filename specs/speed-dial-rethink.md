# SpeedDial: a rethink, and ways for it to stay out of the way

From path (a consumer app), 2026-12-30, after the maintainer's review. This spec has two parts:

- **Part 1** is research and a recommendation. use-kbd leads it, and the maintainer decides.
- **Part 2** is the mechanics the maintainer has already approved. It lands wherever Part 1 decides the component lives.

## Background

About 15 apps use the SpeedDial ("SD") in similar ways:

- **Primary button:** use-kbd's search (the omnibar).
- **Drawer:** a theme cycler, a GitHub link, the ShortcutsModal button, and sometimes app links or toggles.

So use-kbd owns most of what's in it, but not all, and a site could want the dial without use-kbd at all.

It covers things. Two cases:

- A map's controls (zoom, attribution) sit in the same corner, so the dial covers them.
- On a phone, path's year-colors editor (a panel inside a plot) reaches the corner, and the dial covers the right end of its Hue slider.

## Part 1: rethink (use-kbd leads)

Research, then write a short recommendation (`docs/speed-dial-rethink.md`, or a section in this spec) for the maintainer to decide on. Questions:

1. **Where it lives.** Options:
   - stays in `use-kbd`;
   - a subpath export (`use-kbd/speed-dial`);
   - its own package in this repo, with use-kbd hooked in as an optional adapter (the search action, the shortcuts modal, hotkey hints in tooltips, `actionId`);
   - its own repo.

   If we were starting from scratch, which would it be? What would moving cost consumers: an import change, CSS class names, the `TooltipRenderer` and `actionId` coupling?
2. **UI kits.** What do existing kits offer for a FAB, a speed dial, or an edge handle? Candidates:
   - MUI `SpeedDial`;
   - PrimeReact `SpeedDial` (linear, circle, semicircle and quarter-circle layouts);
   - Ant Design `FloatButton` / `FloatButton.Group`;
   - Mantine `Affix` + `Menu`;
   - headless menu primitives (Radix, React Aria, Ark UI);
   - noVNC's / KasmVNC's control bar: a handle on the left edge that can be dragged along it, opening a side panel.

   Does any of them handle overlap, reader dragging, or a tucked form? Should we integrate with one, offer "skins" over one, or use a headless primitive only for the menu's accessibility (focus, roving keys, Escape) and keep our own small component?
3. **Inventory.** Survey the consumer apps (`rg -l SpeedDial` across the maintainer's checkouts):
   - what each puts in the dial;
   - its position and icon overrides;
   - any CSS fighting the component's styles;
   - local workarounds, e.g. a custom `TooltipRenderer` for tooltip placement, or `keepOpen` actions.

   The overrides and workarounds show what the component is missing.

Part 2's mechanics don't depend much on the answer. Starting them in place is fine if Part 1 takes a while, as long as nothing that wouldn't survive a move becomes public API.

## Part 2: staying out of the way

Apps can combine these mechanics.

### Forms

The dial has two forms:

- **The FAB** (today's: the primary button plus the chevron).
- **The tab**: a small handle on a screen edge, such as a caret, a short pill, or three stacked dots (a skin prop). The visible handle is small, but its tap target is at least 44×44 CSS px, extending past the visible part.
  - Tapping the tab opens the dial's menu beside it, with search as the first item. The menu works the same as the chevron's.
  - Dragging the tab inward brings the FAB back.
  - The search hotkey and the other hotkeys keep working in either form.

A `rest` prop picks the resting form:

- **`rest="fab"`** (default): the FAB, which tucks into a tab at its edge when one of the triggers below says so.
- **`rest="tab"`**: the noVNC style. A handle sits on an edge, mid-left or mid-right by default, and can be dragged along that edge or to another one. Tapping it opens the menu as a drawer. It suits full-screen apps (maps, canvases), where a corner FAB always covers something.

### 1. Clearance variables

The dial publishes its FAB footprint as CSS variables on `:root`:

- `--speed-dial-clear-bottom`, `--speed-dial-clear-right` (and `-top` / `-left` for other corners): its offset from the edge, plus its size, plus a gap, plus safe-area insets.
- These describe the FAB form even while it's tucked, so layout that uses them never feeds back into tucking.
- `:root` also gets `data-speed-dial-form="fab|tab"`, for apps that want to reclaim the space while it's tucked.

Apps lift whatever shares the corner, e.g. `.maplibregl-ctrl-bottom-right { margin-bottom: var(--speed-dial-clear-bottom, 0px) }`. No JS in the app and nothing moves. Best for permanent conflicts.

### 2. Elements that keep it clear

- `useSpeedDialAvoid(ref, policy?)` registers an element.
- `data-speed-dial-avoid[="tuck|move"]` does the same for DOM the app doesn't render through React. The dial finds these with a `MutationObserver`.
- An `avoid` prop of selectors covers third-party widgets, e.g. `avoid={['.maplibregl-ctrl-bottom-right']}`.

While any registered element overlaps the FAB's box, the dial follows that element's policy:

- **`tuck`** (default): the FAB slides into its tab and comes back when nothing overlaps.
- **`move`**: the FAB hops to the nearest corner that's clear of every registered element. If no corner is clear, it tucks.

Detect overlap with an `IntersectionObserver` whose `rootMargin` shrinks the viewport to the FAB's box, recomputed when the FAB moves or resizes. No scroll or resize listeners.

`useSpeedDialHidden(active)` (reference-counted) tucks it for reasons that aren't about position: a map's drawing mode, fullscreen, a video playing.

### 3. The reader moves or hides it

- **Drag.** Press and drag the FAB or the tab, then let go: a FAB snaps to the nearest corner, a tab to an edge and an offset along it. Drag starts once the pointer moves more than about 8px, before the long press (`longPressDuration`) fires. A long press that doesn't move works as now.
- **Hide.** "Hide button" in the menu tucks it until the reader drags the tab back out or picks "Show button" from the tab's menu.
- **Persist** the position and the hidden state in `localStorage`, so each origin keeps its own. Provide a way to reset both, e.g. a row in the menu or the ShortcutsModal.
- The app's `position` prop is the default when nothing is saved. A saved position that no longer fits (a smaller viewport) falls back to the default.

### Common to all

- The tab is a real `<button>` with `aria-label` and `aria-expanded`. Tucking doesn't change the focus order.
- Respect `prefers-reduced-motion`: tuck, hop and snap without sliding.
- Phone checks use Playwright's `devices['Pixel 7']`. Test the tap target size, a drag that snaps, a long press that doesn't drag, and an overlap that tucks and comes back.

## Consumer side

- **path:** registers the year-colors panel with `useSpeedDialAvoid` (or the attribute). On a phone, opening it tucks the dial; closing it brings the dial back.
- **Map apps:** use the clearance variables for map controls in the dial's corner, or `rest="tab"` for full-screen maps.

## Status

**Part 2, phase 1 (done):** clearance variables, the tab form, and tucking.
- `useSpeedDialAvoid(ref)`, `data-speed-dial-avoid` (`SPEED_DIAL_AVOID_ATTR`) and the `avoid` prop tuck it while an element overlaps its FAB footprint; `useSpeedDialHidden(active)` tucks it outright. Overlap comes from an `IntersectionObserver` whose root margin is the footprint; registered and marked elements are found again (at most once a frame) by a `MutationObserver`.
- The tab: a `<button>` (`aria-label` "Search and actions", `aria-expanded`) at the screen edge, 44px square, with a `tabHandle` of `'pill'` (default), `'caret'` or `'dots'`. Clicking it opens the menu (reason `'tab'`) with search first. Hovering it doesn't open the menu. Focus on the FAB as it tucks moves to the tab; the tucked FAB is `tabindex=-1` and `aria-hidden`.
- `:root` gets `--speed-dial-clear-{bottom,right}` (or `top` / `left`, for its corner) and `data-speed-dial-form`.
- Reduced motion: no slide.
- Demo: `/speed-dial`, "Staying out of the way". e2e: `site/e2e/speed-dial-avoid.spec.ts`.
- `useSpeedDialAvoid` takes no policy yet; `'move'` comes with phase 2.

**Next:** phase 2, the `move` policy; phase 3, dragging, hiding and persisting; phase 4, `rest="tab"`. Part 1's research is in progress.
