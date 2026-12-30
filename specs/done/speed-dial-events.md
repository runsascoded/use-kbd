# SpeedDial: open state and events

Status: done (see "As built" at the end).

From hbt (hudson-transit), whose speed dial gained a "Sources & credits" action that scrolls the page to its footer.

## Why

`SpeedDial`'s open state is internal (`isSticky || isHovered`), with no prop to set it and no callback when it changes. So an app can't:

- **close it after an action.** hbt's "Sources & credits" scrolls to the footer, but on a phone the dial stays open: its column of buttons now sits over the credits it just scrolled to, until a tap elsewhere.
- **open it**, e.g. from a hotkey or an onboarding hint.
- **know** it opened or closed, or which action ran (analytics, or moving its own UI out of the way).

The general rule, which this spec applies to `SpeedDial`: a reusable widget exposes what happens in it as events, and its state as optionally controlled props, so that an app composes behavior rather than asking the library for one more flag.

## API

```ts
export type SpeedDialOpenReason =
  | 'chevron'     // the chevron (or badge) was clicked
  | 'long-press'  // the primary button was long-pressed
  | 'hover'       // a mouse entered or left the dial
  | 'action'      // an action ran (`closeOnAction`)
  | 'outside'     // a pointer went down outside the dial
  | 'escape'      // Escape, with focus in the dial
  | 'prop'        // `open` was changed by the app (never passed to `onOpenChange`; listed for completeness)

export interface SpeedDialProps {
  // …existing props…

  /** Whether the dial is expanded. Set it to control the dial; leave it unset (and use `defaultOpen`) to let it keep
   *  its own state. Controlled, the dial only asks to change via `onOpenChange`. */
  open?: boolean
  /** Uncontrolled: whether it starts expanded (default false) */
  defaultOpen?: boolean
  /** Called whenever the dial would open or close, with why */
  onOpenChange?: (open: boolean, reason: SpeedDialOpenReason) => void

  /** Collapse once an action runs (default true). An action's own `keepOpen` overrides it. */
  closeOnAction?: boolean
  /** Called when any action runs (the built-in Shortcuts one included, key `_kbd_shortcuts`), before the dial
   *  collapses */
  onAction?: (key: string, event: React.MouseEvent<HTMLElement>) => void
}

export interface SpeedDialAction {
  // …existing fields…

  /** Stay open after this action runs, whatever `closeOnAction` says: for an action tapped several times in a row,
   *  like a theme cycler */
  keepOpen?: boolean
}
```

## Behavior

1. **One open state.** Today hover and sticky are two booleans. Keep the distinction internally (a hover-opened dial closes when the mouse leaves; a chevron- or long-press-opened one stays until closed), but report one `open` and its reason. A controlled `open={true}` behaves as sticky.
2. **Close on action** (default on). After an action's `onClick` runs, or its link is followed, the dial collapses, reason `'action'`.
   - Opened by hover, with the mouse still over the dial: it collapses and stays collapsed until the mouse leaves and comes back. It must not reopen at once because the pointer is still inside.
   - `keepOpen` actions, and `closeOnAction={false}`, leave it as it is.
3. **Escape** collapses an open dial while focus is inside it (reason `'escape'`) and returns focus to the chevron, or to the primary button in `chevronMode="none"`. Escape elsewhere is left to the page.
4. **Outside pointer-down** collapses it, as today, now reporting reason `'outside'`.
5. **Controlled**: the dial never changes `open` itself. Each would-be change calls `onOpenChange(next, reason)`, and the app decides. Uncontrolled: it changes its own state, then calls `onOpenChange`.
6. `aria-expanded` on the chevron follows the open state, whichever way it is held.

## Compatibility

`closeOnAction` defaulting to true is a behavior change: an app whose actions are meant to be tapped repeatedly (theme cyclers) will see the dial close after each tap until it marks them `keepOpen`. Note it in the changelog and README. In hbt, `theme` and `controls` get `keepOpen`; `credits` and the GitHub link close it.

## Room for later (not in this spec)

hbt is weighing a phone-only "tucked" state: the dial slides into a narrow tab in the page's right gutter while the page scrolls, so it doesn't cover controls near the viewport's bottom right, such as a map panel's buttons. If that comes, it should be a separate piece of state with its own event (e.g. `tucked` / `onTuckedChange`), not a third value of `open`, so that `open` stays a boolean.

## Tests (site e2e)

Exact assertions on the state after each step, in the style of the existing `site/e2e/*.spec.ts`:

- Click the chevron: open, reason `chevron`. Click an action: its handler ran, then closed, reason `action`. `onAction` got the action's key.
- A `keepOpen` action: its handler ran, still open.
- Hover-open, then click an action: closed while the mouse is still over the dial. Leave and re-enter: open again.
- Controlled, with an `onOpenChange` that ignores the request: clicking the chevron leaves it closed, and the callback got `(true, 'chevron')`.
- Escape with focus on an action: closed, focus on the chevron.
- Touch (Playwright phone emulation): long-press opens it (`long-press`), and tapping an action closes it.

## hbt, once it lands

Bump hbt's `use-kbd` pin, and mark `theme` and `controls` `keepOpen`. "Sources & credits" then closes the dial as it scrolls, with no app code.

## As built

**API** as above, except that `SpeedDialOpenReason` has no `'prop'`: a reason the dial never passes would only add a dead case to an app's `switch`. Exported from `use-kbd`. An action's link (`href`) now also gets `onClick`; it calls the action's own `onClick` (if any), then `onAction`, then closes the dial, and the link is still followed.

**The chevron of a hover-opened dial pins it** (as before this change), rather than closing it; clicking a pinned dial's chevron closes it. A mouse user who reaches for the chevron finds the dial already open on hover: toggling it closed would undo what they meant. Pinning doesn't change `open`, so it reports nothing. The chevron's label says what a click will do: "Expand actions" closed, "Keep actions open" hover-opened, "Collapse actions" pinned. So the "click the chevron: open, reason `chevron`" test presses Enter on the focused chevron, and the touch test taps it.

**State.** The dial keeps four facts: pinned, hovered, hover-blocked (closed with the mouse still over it), and, controlled, why it last asked to open. Uncontrolled, `open` is pinned, or hovered and not blocked. Controlled, `open` is the prop. An `open` the app grants to a hover request closes when the mouse leaves. Any other `open` (asked for by the chevron or a long-press, or set by the app on its own) is pinned. A close with the mouse over the dial blocks hovering until the mouse leaves.

Two details came out of the e2e tests:
- **Handlers read the facts from a ref,** written as each event happens, not from the last render. A click that lands before React renders the hover before it (`pointerenter` isn't a discrete event) otherwise saw the dial still closed and reported a second `open`.
  - Controlled, the dial can't know whether the app has granted a request it hasn't rendered yet. So such a click asks again (`open (hover)`, then `open (chevron)`), and the dial ends up pinned, which is what the click meant.
- **A `pointerenter` is a fresh entry: it clears the block.** When an action under the mouse unmounts, Chrome sends the dial no `pointerleave`, but it sends a `pointerenter` when the mouse comes back. Without this, the block stayed on and hovering never reopened the dial.

**Beyond the spec:**
- An action run from the keyboard (`click` with `detail` 0) that closes the dial hands focus to the chevron (the primary button in `chevronMode="none"`), since the focused action unmounts. Mouse and touch clicks don't move focus.
- An action's tooltip (`TooltipRenderer`) is cleared when the dial closes, since its button unmounts without a `mouseleave`.
- Outside presses are detected with `pointerdown` (one event for mouse and touch) instead of `mousedown` + `touchstart`.

**Site:** a new `/speed-dial` demo has an event log, `closeOnAction` and controlled toggles, and "grants its requests" (off: the app ignores them). Its actions are "Count" (`keepOpen`), "Reset the count", and a link to `#bottom`. `FloatingControls` takes `SpeedDialProps`, with a page's actions placed below the site's. The site's theme cycler is `keepOpen`, so the GitHub link closes the dial.

**Tests:**
- `site/e2e/speed-dial-events.spec.ts`, 11 tests: 9 with a mouse and keyboard, 2 on a Pixel 7. The Pixel 7 tests cover a long-press (sent with CDP `Input.dispatchTouchEvent`), tapping an action, tapping the chevron, and tapping outside. Each asserts the full event log.
- Reintroducing each bug fails its test: handlers reading the last render's state, no fresh-entry unblock, and no block on close.
- `speed-dial-tooltip.spec.ts` now expects the hover-opened chevron's label "Keep actions open".

**Compatibility:** `closeOnAction` defaults to true, so this goes in the next release's notes: actions now close the dial, so mark repeat-use actions `keepOpen`. The README documents it. The hbt follow-up (pin bump; `keepOpen` on `theme` and `controls`) is hbt's.

