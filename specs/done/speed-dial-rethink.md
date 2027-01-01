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

## Part 1: findings and recommendation (for the maintainer)

Researched 2026-12-30: the dial's code, the kits' docs and source (MUI, PrimeReact, Ant Design, Mantine, Radix, React Aria, Ark UI, noVNC and Kasm's fork), and every app under `~/c` that uses the dial.

### Recommendations

1. **Where it lives: keep it in `use-kbd` for now, but keep its core free of use-kbd.** From scratch, I'd make it its own package in this repo, with use-kbd as an adapter. The mechanics (clearance, tucking, dragging, the tab) are general, and a site without hotkeys could want them. But all 20 consumers use use-kbd and keep its search as the primary button, so a second package would cost packaging, publishing and dist branches for no consumer yet.
   - Inside use-kbd, the dial's own parts already stand alone: `speedDialAvoid.ts` has no use-kbd imports, and every source file is its own ESM entry, so apps that don't render the dial don't load it.
   - What ties it to use-kbd: the primary button (`openOmnibar`), the Shortcuts button (`openModal`), `actionId` (`executeAction`, plus the registry for labels) and `preloadModals`.
   - Next step: split `SpeedDial` into a core that takes a `primary` action, plus use-kbd's `SpeedDial`, which fills in those four. Moving the core out later then costs consumers nothing, as long as use-kbd keeps exporting `SpeedDial` and the `.kbd-speed-dial*` classes stay. Five apps' e2e tests select on those classes, so they're public API.
2. **UI kits: build on none, and copy MUI's accessibility model.** No kit handles overlap, reader dragging or an edge form. Those only appear in tools: noVNC, the Next.js DevTools badge, the Vercel Toolbar, AssistiveTouch.
   - Wrapping a kit would add our first runtime dependency. Mantine 9 needs React ^19.2, and PrimeReact 11 needs React 19 under a non-MIT license; both would narrow the React ≥18 peer range. MUI brings Emotion, antd CSS-in-JS and about 48 dependencies. Each kit also owns positioning and styling.
   - A headless primitive just for the menu isn't worth it either. Radix's menu opens on pointerdown and is modal, which fights hover-to-open. React Aria's dependency graph is large. `@floating-ui/react`, the interactions package, is no longer maintained.
   - What to take from MUI: `aria-haspopup`, `aria-expanded` and `aria-controls` on the trigger (the chevron and the tab); a `menu` role with `aria-orientation`; arrow keys moving between actions; Escape returning focus (we have this). This is a small follow-up.
   - What to take from noVNC for phase 3: a drag threshold (10px × devicePixelRatio), snapping by zone with faint hints at the other edges, and a hit area larger than the handle on coarse pointers. Unlike noVNC, the handle should be a real button that arrow keys can move, as React Aria's `useMove` does.
3. **Follow-ups the inventory suggests, by how many apps they'd help:**
   - **Corner conflicts (12 of 20).** This is Part 2, and apps it fixes are waiting:
     - njt's `useClearOfSpeedDial` is a hand-built version of tucking. It hides the dial while it overlaps a watched element, using scroll, resize and ResizeObserver.
     - ctbk lifts the dial's `position` by a panel's reported height.
     - disky, crashes, path and 380nwk moved their own UI to the lower left.
     - Nothing handles img-voronoi's control panel, discord-agent's search panel, disky's help card on phones, or elvis's `ModeIndicator`.
     - **use-kbd's own `ModeIndicator` defaults to the dial's exact spot,** so it should keep clear of the dial by default.
   - **A built-in tooltip (13 of 20 use native `title`; 7 bring a renderer, always placed left).** The dial sits fixed in a corner, so a tooltip beside it needs no positioning library. `TooltipRenderer` stays as the override.
   - **Showing an `actionId` action's binding in its tooltip.** Seven apps type their hotkeys into labels ("Cycle theme (Shift+T)").
   - **`closeOnAction` in the 0.15 release notes, prominently.** 16 of 20 apps put a theme cycler in the dial, so each needs `keepOpen` when it upgrades. None is on 0.14 yet.
   - **`external` defaulting by origin.** It now defaults to true for any `href`. jc-taxes' internal "Browse the data" and "Back to the map" links open new tabs because its own action type has no `external`. A cross-origin test would fix that.
   - **Default contrast.** hbt and njt make the badge chevron bigger and more opaque with an identical override. path overrides `--kbd-bg` because the primary button "reads as invisible" on its dark page. No app uses the `--kbd-speed-dial-*` variables.
   - **Ordering the built-in Shortcuts button.** jc-taxes and mortgage-viz turn it off and re-add it, to change its order and icon.
   - **Pages contributing actions.** Nine apps wrap the dial (AppSpeedDial, MapSpeedDial, SiteKbd, …), mainly to pass in theme state and per-page actions. A `useSpeedDialActions(actions)` registry would replace most of those wrappers.
   - **Hiding for captures (7 apps, `?clean` / og).** Conditional rendering already does this. Only path uses CSS (`display: none !important`). Nothing is needed here.

### Inventory (main checkouts)

| App | use-kbd | In the dial, besides search and Shortcuts | Overrides, workarounds |
|---|---|---|---|
| 380nwk | dist 0.13 | theme (emoji), audience cycler, GitHub ("GH") | badge; moved `ModeIndicator` to the lower left on `/cams` |
| awair | 0.12 | GitHub, sign-in, theme | tk tooltip; phone content padding "to scroll above the FAB" |
| cdf | 0.12 | GitHub, theme | badge; own floating-ui tooltip; `ariaLabel` says what search covers; hidden with `?clean` |
| disky | dist 0.13 | GitHub, per-page toggles, URL params, theme | tk tooltip; mounted per page with `extra` actions; 3 panels moved to the lower left; help card under the dial on phones |
| crashes | 0.12 | GitHub, theme | its theme toggle folded in after colliding; map links moved to the lower left |
| ctbk | dist 0.12 | GitHub, theme; on `/stations`: Home, map tiles | own floating-ui tooltip; `position` lifted by panel + dock height; hidden on 2 routes and in captures; e2e asserts no overlap |
| electeds | 0.12 | GitHub, theme | badge; a second search button in the header |
| hbt | dist 0.13 (0.14 in `wt/deck-map`) | GitHub, theme (synthetic Shift+T), button text toggle | badge enlarged by CSS; tk tooltip; `?clean` |
| ht | 0.13 | theme, HCCS, GitHub | badge; `?clean`; footer repeats the links |
| njt | 0.12 | GitHub, theme (synthetic Shift+T) | badge enlarged (same CSS as hbt); tk tooltip; `useClearOfSpeedDial` hides it over the replay's controls |
| path | dist 0.13 | theme, button text toggle, `/live`, HCCS, GitHub | badge; tk tooltip with an arrow; four CSS overrides (visibility on dark, SVG shrink, link color, `?clean`); attribution moved to the lower left |
| jc-taxes | dist 0.13 | own Shortcuts button, theme, page links, Bluesky, GitHub | rendered inline in the map's bottom bar (`position: relative !important`); internal links open new tabs |
| geo-sankey | 0.12 | GitHub, theme | |
| discord-agent | dist 0.12 | (none) | search panel runs under it |
| elvis | dist 0.10 | GitHub | `ModeIndicator` in the same spot |
| MarinMat | 0.12 | theme, GitHub | `position` 16/16; theme toggle folded in |
| qr | 0.13 | GitHub | |
| img-voronoi | 0.12 | GitHub | hidden with `#embed`; control panel runs under it |
| mortgage-viz | 0.12 | theme, own Shortcuts button, GitHub | |
| watchy | 0.12 | theme, GitHub | badge |

Related: tk-tooltip's `AnchorTooltip` exists mainly as a dial `TooltipRenderer`, and its README's "keeps one mounted" note predates the per-button remount. file-tree's help FAB and apvd's own FAB sit elsewhere because "lower-right is where a SpeedDial goes".

## Status

**Part 2, phase 1 (done):** clearance variables, the tab form, and tucking.
- `useSpeedDialAvoid(ref)`, `data-speed-dial-avoid` (`SPEED_DIAL_AVOID_ATTR`) and the `avoid` prop tuck it while an element overlaps its FAB footprint; `useSpeedDialHidden(active)` tucks it outright. Overlap comes from an `IntersectionObserver` whose root margin is the footprint; registered and marked elements are found again (at most once a frame) by a `MutationObserver`.
- The tab: a `<button>` (`aria-label` "Search and actions", `aria-expanded`) at the screen edge, 44px square, with a `tabHandle` of `'pill'` (default), `'caret'` or `'dots'`. Clicking it opens the menu (reason `'tab'`) with search first. Hovering it doesn't open the menu. Focus on the FAB as it tucks moves to the tab; the tucked FAB is `tabindex=-1` and `aria-hidden`.
- `:root` gets `--speed-dial-clear-{bottom,right}` (or `top` / `left`, for its corner) and `data-speed-dial-form`.
- Reduced motion: no slide.
- Demo: `/speed-dial`, "Staying out of the way". e2e: `site/e2e/speed-dial-avoid.spec.ts`.

**Part 1: accepted** by the maintainer, 2026-12-30, as recommended: the dial stays in use-kbd, with a core free of use-kbd (taking a `primary` action) split from use-kbd's `SpeedDial`; the `.kbd-speed-dial*` classes are public API; no UI kit (MUI's a11y model, noVNC's drag mechanics). Taken up first, from the follow-ups: `external` defaulting by origin, an `actionId` action's binding in its tooltip, and `ModeIndicator` keeping clear of the dial.

**Follow-ups (done):**
- `external` defaults to whether `href` is an http(s) URL on another origin; relative, same-origin and `mailto:`/`tel:` links open in place.
- Tooltips show the hotkey of the action a button runs: an `actionId`'s, the omnibar's on the primary button (and on the tucked menu's search), the shortcuts modal's on Shortcuts, e.g. "Count (=)". `TooltipRenderer` gets `label` and `binding` besides `title` (`label (binding)`).
- `:root` gets `data-speed-dial-corner` (e.g. `bottom-right`); a `ModeIndicator` in that corner sits beside the dial, at `--speed-dial-clear-{right,left}`. The site's canvas and 3D demos now leave it at its default corner.
- The `/speed-dial` demo renders a `ShortcutsModal`, so its dial's Shortcuts button opens one.
- e2e: `speed-dial-menu.spec.ts` (tooltips, links), `speed-dial-avoid.spec.ts` (`ModeIndicator`), `speed-dial-tooltip.spec.ts` (hotkeys in the renderer).

**Core split (done):** `src/SpeedDialCore.tsx` (`SpeedDialCore`, exported) holds the mechanics and imports nothing of use-kbd's but `speedDialAvoid.ts`: open state and its reasons, hover/pin/long-press, measuring, clearance, tucking, the tab, tooltips. It takes `primary` (`{ key?, label, icon, onClick, binding? }`, which leads the tucked menu), `actions` with `label` and `binding` resolved, `tabLabel` (default 'Actions') and `onWarm` (pointer enter/down, focus). `SpeedDial` (`src/SpeedDial.tsx`) is the adapter: the omnibar as `primary` (key `_kbd_search`), the Shortcuts button, `actionId` (label, hotkey, `executeAction`), the tab's label "Search and actions", and `preloadModals` as `onWarm`. Same props, classes and events as before.
- With it, `speed-dial-touch-tips.md` (from path; in `done/`): a button's tooltip mounts on a mouse pointer only.
- From path's adoption (Pixel 7): the menu opened from the tab started at the container's bottom, overlapping the tab's square, so tapping the tab again could hit the menu's search button; and the tucked container's empty box, where the FAB was, still took taps. Now the tucked container takes no pointer events (only the tab and the menu do), and its menu starts a gap above the tab's square.
- From path's adoption of 3e921d2: an open tooltip kept the text it had when hovered, so a click that changed the button's label (a theme cycler's; the chevron's, even on the hover that opened the dial) left it stale. The dial now keeps only the hovered button's key and element, and looks up its tooltip as it renders.
- path's adoption note: an app-wide `button` background rule that excludes the dial's other buttons paints the tab's 44px square too. Documented (`button:not(.kbd-speed-dial *)`) rather than forced with `!important`.

**Part 2, phase 2 (done):** the `move` policy, and top corners.
- `useSpeedDialAvoid(ref, 'move')`, `data-speed-dial-avoid="move"`, and `avoid` entries `{ selector, policy: 'move' }` (`SpeedDialAvoid`, `SpeedDialAvoidPolicy`). An element's hook policy wins over its attribute's, which wins over a selector's.
- Overlap is checked against the FAB's footprint at all four corners, one `IntersectionObserver` each. `placeSpeedDial` (pure): home while nothing overlaps it there; tucked at home while anything with `'tuck'` does; otherwise the nearest corner clear of every element it avoids (by distance between footprints, staying on the same top or bottom edge on a tie), or tucked at home if none is. It doesn't depend on where the dial is, so it can't oscillate.
- Moved, it keeps the `position` offsets, mirrored (`bottom: 20` → `top: 20`). The footprints include each edge's safe-area inset, measured from a probe outside `<body>`.
- It slides between corners (300ms, the Web Animations API on `translate`), not when tucked before or after, and not under reduced motion.
- A resize rebuilds the observers; until their first reports arrive (every corner's, in one task), the last placement holds. Before, the rebuild counted every element as overlapping nothing for a frame, which untucked a tucked dial and would have slid a moved one home and back.
- The clearance variables and `data-speed-dial-corner` follow it.
- Top corners didn't work before (the container is `column-reverse`, so opening pushed the primary button down). Now `.kbd-speed-dial-top` opens downward: the chevron points down (up once open), the badge overlaps the primary's bottom edge, and the tucked tab's menu opens below the tab.
- Not done: a prop to limit which corners it may move to. Apps register what it mustn't cover (e.g. a header's links) instead; the README says so.
- No consumer uses `move` yet. path keeps `tuck` for the year-colors panel: with the panel open on a phone, the nearest clear corner is the top right, over the plot whose colors the reader is editing, while the edge tab covers nothing.
- Demo: `/speed-dial` takes the dial's corner, the panel's policy, and a corner widget that moves it. e2e: `site/e2e/speed-dial-move.spec.ts`. 8 of its 9 tests failed before the change: in a top corner, opening pushed the primary button 48px down, and the tucked tab sat at y 356 instead of 22.

**Menu semantics (done), from Part 1:** MUI's model. The chevron (or, tucked, the tab) has `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`; the actions are in a `div.kbd-speed-dial-menu` with `role="menu"` and `aria-orientation="vertical"` (`aria-label` "Actions", or `tabLabel` tucked), hidden while closed, whose items are `menuitem`s with `tabindex=-1`. Its CSS inherits the container's direction and gap, so the layout is unchanged.

- Enter or Space on the chevron or tab opens it and focuses the first item. Arrow keys move along the dial: toward the end it opens to goes outward (past the chevron it opens the menu, reason `'keyboard'`), the other way back to the chevron and primary button; they stop at the ends. Home and End go to the menu's ends; Space runs a link item; Tab leaves the menu; Escape closes it and focuses the chevron (as before). Moving into a hover-opened menu pins it.
- With a `TooltipRenderer`, keyboard focus (`:focus-visible`) shows a button's tooltip.
- Tests that found actions as `button`s or `link`s find them as `menuitem`s (hbt's now use `getByLabel`).
- e2e: `speed-dial-keys.spec.ts`.

**Default contrast (done), from Part 1:** `--kbd-speed-dial-border` outlines the dial's buttons (and the tab's handle): #d1d5db, and in dark mode #6b7280, about 3.1:1 against path's #1a1a2e page at the primary button's resting opacity (now 0.9, was 0.85); `--kbd-border` (#4b5563) was about 2.2:1. The separate chevron is filled like the primary button (it was see-through, at 0.7). The badge chevron is filled like the primary button too, 26px (was 20px, see-through, at 0.5), as hbt and njt made theirs; their overrides (`color: #fff`) would now draw a white chevron on a white badge in light mode, so they should drop them. `/speed-dial` has a chevron select (separate, badge, none). e2e: `speed-dial-contrast.spec.ts`.

**Part 2, phase 3 (done):** the reader drags, hides and persists it. `movable` (default true) and `storageKey` (default `'use-kbd-speed-dial'`; `null` doesn't persist).
- **Drag.** A press on the primary button, chevron or tab becomes a drag past 8px (not after a long press has opened the menu). The pointer is captured on press, so its moves follow it off the button. While dragging, the dial follows the pointer (`translate`), its tooltip closes, a hover-opened menu closes, and each corner's footprint shows as a faint dashed outline, the one it would land in marked. Let go, it snaps to the corner of the screen's quarter under the pointer and slides there from where it was dropped (back home, if that's the same corner). The release's click is swallowed, and hovering doesn't reopen it while it slides in under the pointer. `touch-action: none` on the draggable buttons, and `user-select: none` on the dial.
- **Keys.** Shift+arrow keys, with focus on the primary button, chevron or tab, move it to the adjacent corner; focus stays.
- **Hide.** "Hide button" (key `_hide`) is the menu's last item; it tucks the dial at its corner. The tab's menu then ends with "Show button" (`_show`), and dragging the tab out also shows it.
- **Persist.** `{ corner?, hidden? }` in `localStorage`, validated on load. The corner is stored only when it isn't the app's, and the key is removed when neither is set, so putting the dial back in the app's corner and showing it are the reset. A blocked or full storage keeps the choice for the page's life.
- The reader's corner is the dial's home for phases 1 and 2: things that tuck it tuck it there, and `'move'` moves it from and back to there.
- Not done: the spec's tab snapping to "an edge and an offset along it". The tab stays at its corner; an offset along the edge belongs with phase 4, where the tab is a resting form. A saved position that no longer fits can't happen, as it's only ever a corner.
- Demo: `/speed-dial` has a `movable` checkbox. e2e: `speed-dial-reader.spec.ts`, mouse, keys and Pixel 7 touch (CDP touch events). 6 of its 9 tests failed before; the other 3 check that a short press is still a click, a long press doesn't drag, and `movable={false}` doesn't move.
- Every consumer's menu gains "Hide button" by default; `movable={false}` removes it.
- From path's adoption of ea1957f:
  - A dark theme set by the app (`[data-theme="dark"]`, `.dark`) on a light-mode OS drew the light outline: the dial's `:root` default for `--kbd-speed-dial-border` came after the dark preset, at the same specificity. It's now with the other light defaults, at the top. (With the OS dark, the media-query preset outranks it, so the earlier tests, all on a dark OS, missed it.)
  - The pill handle was an outline on a fill matching a dark page, and it's the only way back to a dial the reader hid. It's now filled with `--kbd-speed-dial-grip` (default `--kbd-text-secondary`: #6b7280, or #9ca3af in dark mode) at full opacity, like a bottom sheet's grabber.
  - App-wide themed `button` rules (path's `:root[data-theme="dark"] button`) repaint the dial's buttons. The dial keeps its one-class rules, so apps can restyle it, and the README now says to leave the dial out of such rules (`button:not(.kbd-speed-dial *)`), for all its buttons, not only the tab.
  - e2e: `speed-dial-contrast.spec.ts` (an app theme against the OS's, both ways; the pill on white and on path's page).
  - path's own menu item "Show button text" (an icons/text toggle) sat beside "Show button", and readers (and Playwright's default, substring name matching) could mix them up. `hideLabel` and `showLabel` rename the two items; the defaults stay, as the clash is the app's to see. The demo has an input for each; e2e in `speed-dial-reader.spec.ts`.

**Built-in tooltip (done), from Part 1:** without a `TooltipRenderer`, each button's tooltip is the dial's own `div.kbd-speed-dial-tooltip`: its label, then its hotkey in a `kbd`. It sits 10px from the button's layout box (past its 8% hover scale), toward the middle of the screen, centered on it; the tab's sits beside its handle. The dial places it in its own box from offsets, not rects, so a hover `transform` or a slide doesn't skew it, and no positioning library is needed. A mouse's hover or keyboard focus shows it, as with a renderer, with a 100ms fade (none with reduced motion). `--kbd-speed-dial-tooltip-bg` and `-color` (default `--kbd-bg`, `--kbd-text`).
- A `ResizeObserver` on its button (or handle) re-places it while it shows: the pill handle widens from 8px to 12px on hover, which had left the tab's tooltip 6px from it, not 10. Found by phase 4's full run, where the tooltip test measured before that transition only by luck; it now waits for it.
- No native `title`s. The tooltip is `aria-hidden`, and a hotkey is its button's `aria-describedby` (a hidden span), as the native `title` had been for screen readers; with a renderer too.
- The site dropped its floating-ui renderer for it; `/speed-dial` has a select to use that renderer as `TooltipRenderer`. e2e: `speed-dial-tooltip.spec.ts` (both sides, the tab, descriptions, no `title`s, a renderer replacing it); 4 of its 6 tests failed before. The specs that read the site's tooltip read `.kbd-speed-dial-tooltip` now.
- Consumers: the 13 apps without a renderer get it when they upgrade; apps with one keep theirs, or can drop it. No app's e2e asserts a dial button's `title`.

**`useSpeedDialActions` (done), from Part 1:** `useSpeedDialActions(actions)` adds a component's actions (`SpeedDialAction`s, so `actionId` works) to the app's dial while it's mounted. A module-level store, like `useSpeedDialAvoid`'s: each call's actions by `useId`, in the order first added, read by `SpeedDial` with `useSyncExternalStore`. They go after Shortcuts and before the dial's `actions` prop, so the app's own (GitHub, theme) stay put as pages come and go, and a page's sit in the same place whether it was loaded directly or navigated to. Each render re-registers, so labels and handlers stay current. Of actions sharing a key, the first in the menu stays. `SpeedDialCore` is unchanged; apps using it directly pass their actions.
- The site's `/canvas` adds Undo, Redo (both `keepOpen`) and Clear canvas, by `actionId`. e2e: `speed-dial-actions.spec.ts` (joining and leaving on navigation, the same place on a direct load, running them, their hotkeys as descriptions); both tests failed before.

**Part 2, phase 4 (done):** `rest="tab"` (default `'fab'`), and `tabAt` (its default height down the edge, a fraction of the screen's, default 0.5); the edge is `position`'s side.
- It's always tucked. Its menu (search at the top) is a drawer beside the tab, toward the middle of the screen, 8px clear of its 44px target, centered on it, and shifted to stay 8px (past the safe areas) from the screen's top and bottom. Its items slide out from the edge (`kbd-speed-dial-drawer-in`), in place of popping in. At first it opened above or below the tab, toward the middle, like a corner's: but 7 items need about 360px, more than half a 700px laptop screen, so from mid-edge its top item ran off. The container sits at `clamp(30px + safe area, at%, 100% - 30px - safe area)` less half the FAB's size, so the tab's center is `at` of the way down and its 44px target stays on screen.
- **Drag.** The tab follows the pointer; let go, it lands on the nearer edge at the pointer's height, marked while dragging by one dashed outline the handle's size. Within 4% of the app's height it snaps there, so putting it back forgets the reader's spot. It slides from where it was let go, or from its last spot after a key move.
- **Keys.** Shift+Up and Down move it a tenth of the screen along its edge; Shift+Left and Right move it between edges.
- **Persist.** `{ edge?, at? }` beside `{ corner?, hidden? }` under `storageKey`, each stored only when it isn't the app's.
- No FAB, so no Hide/Show items, no clearance variables, and avoiding and `useSpeedDialHidden` don't apply. `:root` gets `data-speed-dial-edge` (and `data-speed-dial-form="tab"`), not `data-speed-dial-corner`.
- Only the left and right edges: a tab on the top or bottom edge would need a horizontal menu. The spec's "offset along an edge" for a tucked FAB's tab (phase 3's gap) stays undone; the tab form that needs one is this.
- Demo: `/speed-dial` has a select (a FAB, or a tab at mid-edge). e2e: `speed-dial-rest-tab.spec.ts` (resting mid-edge, the menu's place, dragging and its marker, persisting, the detent, keys, the menu kept on screen at the top, `movable` off, Pixel 7 touch and its 44px target); all of its tests failed before.

**Ordering the Shortcuts button (done), from Part 1:** an action in `actions` (or a page's, through `useSpeedDialActions`) keyed `_kbd_shortcuts` places the built-in Shortcuts button there, and its `label` and `icon` (and `keepOpen`, and an `onClick` that runs after) replace the built-in's. It still opens the modal and shows the modal's hotkey, which jc-taxes' and mortgage-viz's own buttons (`showShortcuts={false}`, then an `onClick: openModal` action) don't. `showShortcuts={false}` still removes it. Demo: a `/speed-dial` checkbox; e2e in `speed-dial-menu.spec.ts` (failed before: the app's entry was dropped as a duplicate key).
- jc-taxes: `{ key: '_kbd_shortcuts', label: 'Keyboard shortcuts', icon: <MdKeyboard /> }` first in its `actions`, in place of its `shortcuts` action and `showShortcuts={false}`. mortgage-viz: the same, after its theme action.

Part 2 is done, and so are Part 1's follow-ups. Left for later, none asked for: a tab on the top or bottom edge (a horizontal menu), and a tucked FAB's tab at an offset along its edge.
