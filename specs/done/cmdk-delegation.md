# Delegate omnibar internals to `cmdk` (speculative)

**Status**: removed in 0.14 (2026-12-22). `<OmnibarCmdk />` shipped side-by-side on `main` as an opt-in, in GitHub dist builds only: npm 0.13.0 predates it by a day. No consumer adopted it, so it was deleted rather than delegated to. See [the removal](#decision-remove-in-014-2026-12-22) at the end.

## Motivation

use-kbd's omnibar has grown into three overlapping responsibilities:

1. **Palette UI/UX primitives** — input, results list, item rendering, keyboard nav, filter/rank.
2. **Action-registry bridge** — turning registered actions + endpoint results into palette entries; rendering keybinding hints; kicking off `ParamEntry` flows.
3. **Batteries-included default** — the mounted `<Omnibar />` that ships with the library.

(1) is what [`cmdk`](https://github.com/pacocoursey/cmdk) does, and does well — it's the same primitive set (`<Command.Root|Input|List|Item|Group|Empty>`), mature (~16k stars), a11y-conscious, and powers Vercel/Linear/Raycast-web. Rebuilding it ourselves is partial NIH and ongoing maintenance weight that doesn't differentiate use-kbd.

(2) and (3) are the actual differentiators: the tight coupling to the action registry, hotkey-hint rendering inside items, mode-aware filtering, endpoint registration, and ParamEntry are what make use-kbd's omnibar useful **beyond** a generic palette.

Downstream pressure is pushing toward a more flexible API — consumers want custom omnibars (e.g. inline/persistent pickers, map-brushing on item hover, richer item rendering with icons/previews, multi-instance omnibars bound to different key sequences). Building those on a hand-rolled internal renderer means re-implementing every cmdk primitive we need. Building them on cmdk means consumers get a well-understood, documented foundation.

## Proposal (speculative)

### Keep public API stable for existing users

Outward-facing exports stay the same:
- `<Omnibar />`, `OmnibarProps`, `OmnibarRenderProps`
- `useOmnibar`, `useOmnibarEndpoint`
- `OmnibarEndpointsRegistry`, endpoint types, entry types

Existing consumers (e.g. awair, ctbk, apvd) should see no behavior change beyond the caveats below.

### Internally, `<Omnibar />` becomes a cmdk wrapper

The built-in palette's hand-rolled input/list/keyboard-nav code gets replaced with cmdk primitives. The action-registry + endpoint bridge stays — it just feeds cmdk instead of an internal renderer.

### Net-new headless exports (opt-in)

Expose compound primitives for consumers who want custom palettes:

```tsx
import { Omnibar, useOmnibarState } from 'use-kbd'

const state = useOmnibarState({
  id: 'stations',
  endpoints: ['stations'],
  openOn: '/',
  onHighlight: entry => mapRef.current?.brush(entry.lat, entry.lng),
  onSelect: entry => navigate(`/s/${entry.id}`),
})

<Omnibar.Root state={state}>
  <Omnibar.Input placeholder="Search stations..." />
  <Omnibar.List>
    {state.results.map((e, i) => (
      <Omnibar.Item key={e.id} entry={e} index={i}>
        <StationIcon lat={e.lat} />
        <span>{e.name}</span>
        <Kbd binding={e.hotkey} />
      </Omnibar.Item>
    ))}
  </Omnibar.List>
</Omnibar.Root>
```

`<Omnibar.*>` are cmdk primitives + pre-wired use-kbd hooks:
- Action-registry integration (`<Omnibar.Item>` can auto-derive `onSelect` from an action ID).
- Hotkey hint rendering (`<Kbd>` lookups the action's current binding).
- Endpoint subscription (item results flow from registered endpoints, filtered by `endpoints` prop).
- `onHighlight` callback fires on keyboard-nav or mouse hover — enables map brushing, live previews, rich secondary panes.
- Multi-instance: each `useOmnibarState({ id })` registers independently, with its own open state and keybinding.

### What this is NOT

- Not a rewrite of use-kbd's action registry, keybinding management, sequences, modes, SpeedDial, KbdModal, or ShortcutsModal. Those remain hand-rolled — they're genuinely use-kbd-unique.
- Not a deprecation of `<Omnibar />`. It stays, just reimplemented internally.

## Caveats (to investigate on the branch)

1. **DOM structure changes** — anyone styling into the omnibar's internal DOM (selectors like `.kbd-omnibar-list > div`) will break. Mitigations: keep equivalent class names on the cmdk primitives via `className` props, or ship as a major version bump.

2. **Filter/rank semantics may differ** — cmdk's default scoring is fuzzy-ish; use-kbd's current ranking prioritizes starts-with matches. Fix: pass a custom `filter` prop to cmdk preserving existing behavior. Needs a parity-test suite.

3. **Keyboard-nav edge cases** — wrap-around, empty list, escape handling, `⌘K` toggle while open, focus restoration on close. All need parity tests before merging.

4. **New peer dep: `cmdk`** — small (~8 KB gzipped, MIT, React ≥16.8). Adds a transitive dep boundary.

5. **Accessibility** — likely an improvement (cmdk has solid aria hygiene). Verify with axe-core.

6. **cmdk's `<Command.Item>` selection model** — uses string-keyed `value` internally. Endpoint entries need stable string IDs; verify our entry types already have those.

7. **Provider interaction** — cmdk's `<Command.Root>` provides its own context. use-kbd's `HotkeysProvider` is separate; `<Omnibar.Root>` should nest them correctly.

8. **ParamEntry flow** — when an action needs a captured arg, use-kbd currently transitions the omnibar into param-entry mode. Verify this flow can be preserved with cmdk, or factor it out as a layer above.

## Suggested branch plan

1. Branch: `cmdk-delegation`.
2. Add `cmdk` as a dep. Leave existing `<Omnibar />` in place.
3. Build a *parallel* implementation: `<OmnibarCmdk />` (or similar internal name) that mounts cmdk primitives wired to the same action-registry + endpoints as `<Omnibar />`.
4. Write parity tests (keyboard-nav, filter/rank, ParamEntry, endpoint switching).
5. Dogfood in a consumer repo (`apvd` or `ctbk`) by swapping `<Omnibar />` for `<OmnibarCmdk />` locally.
6. Compare feel, bundle size, a11y, CSS migration cost.
7. Decide: merge (replacing `<Omnibar />`'s internals), ship side-by-side, or drop.
8. If merging, decide: same major version (if DOM-compat adapters work) or bump to `1.0`.

## Related: custom omnibars (independent of cmdk decision)

Even without adopting cmdk, the downstream need for `onHighlight` + multi-instance + custom item rendering is real. If the cmdk branch doesn't pan out, those features still need to land somewhere — likely as new props/hooks on the existing `<Omnibar />` (less leverage, more maintenance).

The cmdk approach makes those features come mostly-free via cmdk's primitives; the hand-rolled approach requires building each ourselves.

## Open questions

- Does cmdk support registering multiple independent palette instances cleanly? (Likely yes via `<Command.Root>` scoping, but needs verification.)
- Can cmdk's filter prop accept a full async/ranked result set (e.g. debounced server search), or only synchronous filter-over-children? (Endpoints with async sources matter for use-kbd.)
- How does cmdk handle "loading" / "error" states per endpoint? use-kbd's endpoints can be async.
- What's the story for nested groups (e.g. "Actions" > "Navigation" > items)?
- How mobile-friendly is cmdk's default nav compared to SpeedDial + omnibar today?

## See also

- `cmdk`: https://github.com/pacocoursey/cmdk — canonical headless command palette
- `downshift`: https://github.com/downshift-js/downshift — older combobox primitives (more general, less palette-specific)
- `ariakit` composite widgets: https://ariakit.org/components/composite — a11y primitives that overlap with cmdk

## Spike results (cmdk-delegation branch)

Implemented steps 1-3 of the branch plan as a working proof:

- **`cmdk@1.1.1`** added (external in the tsup build; `from 'cmdk'`, ~8 KB gz, not bundled — lib CJS +6 KB from `OmnibarCmdk` source only).
- **`src/OmnibarCmdk.tsx`** — a parallel palette on cmdk primitives (`Command` / `Command.Input` / `Command.List` / `Command.Group` / `Command.Item` / `Command.Empty`) fed by the **same `useOmnibar`** bridge (action registry + endpoints) and `ctx.executeAction`. `shouldFilter={false}` so use-kbd's ranking + async endpoints drive results; cmdk owns input, list, keyboard-nav, and a11y (`role="combobox"`, `[cmdk-item]`, `[cmdk-group-heading]`).
- **`site/src/routes/CmdkDemo.tsx`** (`/cmdk`) — Counter actions + an async Fruits endpoint.

**CIC (RACx, http://localhost:3752/cmdk)** — ⌘K opens it; it lists the full action registry (Navigation/Counter/builtins, with binding chips) and the async **Fruits** group; typing `grape` narrows to the one endpoint result (refetch + rank through cmdk); selecting it fires the entry `handler` (`Picked: Grape`) and closes. Confirmed working end-to-end.

**Verdict: promising — cmdk cleanly backs the palette UI while the registry/endpoint bridge is untouched.** The hard part (feeding cmdk from async, ranked, registry-driven results) works with `shouldFilter={false}`.

### Parity pass (steps 4-6, now wired + CIC-verified)

`<OmnibarCmdk />` now covers the functional surface of `<Omnibar />`:

- **ParamEntry** — selecting an action with a placeholder binding and no captured number (e.g. "Set counter to N", `s \d+`) swaps the cmdk input for the numeric param input (`useParamEntry`); Enter submits → `submitParam` → executes with the capture. CIC: entered 42 → counter set to 42, palette closed.
- **Recents** — when the query is empty, recently-executed actions render in their own "Recent" group ahead of "Actions".
- **Endpoint pagination** — scroll-mode endpoints load the next page via an `onScroll` near-bottom check on the (bounded, `overflow:auto`) cmdk list, calling `loadMore` per endpoint with `hasMore`. CIC: Fruits grew 8 → 24 across scroll. (An IntersectionObserver-sentinel approach was tried first but was fragile against cmdk's re-renders; the scroll handler is simpler and robust.)
- Actions + async endpoints, ranked filtering, binding chips, execute/close — all working (CIC: `grape` → 1 result → handler fires).

### Parity e2e (done)

`site/e2e/hotkeys.spec.ts` › "cmdk Omnibar (spike)" — 6 specs on `/cmdk`: lists
registry actions + async endpoint results; filtering narrows via refetch+rank;
arrow keys move the highlight and the active row is visually styled (accent
left-border, others transparent); ParamEntry prompts then executes; scroll-mode
pagination (8→16→24); recents render in their own group when the query is empty.
Full Playwright suite green on the branch (126 tests).

### CSS parity (done)

`src/styles.css` now maps cmdk's DOM onto the hand-rolled look: `[cmdk-list]`
(via `.kbd-omnibar-list`) gets the scroll container (`--kbd-omnibar-max-height`,
`overflow:auto`); `[cmdk-group-heading]` gets the group-label styling;
`[cmdk-item][aria-selected="true"]` gets the accent left-border + `--kbd-bg-secondary`
(cmdk marks the active row with `aria-selected`, not a `.selected` class); and
`[cmdk-empty]` gets the empty/loading text. The inline `max-height/overflow` on
the list was removed in favor of the class. CIC-verified in Chrome: the highlight
follows arrow selection and the palette matches `<Omnibar />`'s aesthetic.

### Still not wired (deferred)

- **Sequence-completions view** (the SequenceModal-style "what can come next" panel inside the palette) — lower value; SequenceModal covers sequences separately.
- **Mode-scoped filtering nuances** — `useOmnibar.results` already applies the registry's mode filtering, so this is mostly inherited; needs a mode-heavy consumer to confirm parity.
- **DOM-compat adapter** — the styling reuses the `kbd-omnibar*` class names, but the internal DOM shape differs from `<Omnibar />` (cmdk's `[cmdk-*]` structure). Consumers styling *into* the internal DOM would need adapters, or a major-version bump — the merge-path decision from Caveat 1.

**Recommendation**: functional + visual parity is there, with automated e2e. `<OmnibarCmdk />` is shippable **side-by-side** as an opt-in export today. The remaining decision (replace `<Omnibar />`'s internals vs keep side-by-side vs drop) is best made after a **dogfood swap in a consumer** (apvd/ctbk) — its own session.

## Decision: (A) ship side-by-side on `main` (2026-09-16)

Chosen path: ship `<OmnibarCmdk />` as an **opt-in export** alongside the hand-rolled `<Omnibar />` (which stays the default). Rationale — the honest version: the spike is functional + visual *parity*, so this is **optionality/de-risking, not a feature win**. It buys a low-commitment way to dogfood cmdk in a real consumer before committing to replace `<Omnibar />`'s internals. Treated as a **bet with a decision date**, not a permanent second UI: the failure mode to avoid is two palette implementations maintained forever.

### Packaging (the real work of shipping opt-in)

`cmdk` must not be forced on consumers who only use `<Omnibar />`:
- **`external: ['react', 'cmdk']`** in `tsup.config.ts` — cmdk is no longer bundled into `dist` (it was, ~inlined; the earlier spike notes were wrong to call it external). `dist/index.js` now emits a bare `import { Command } from 'cmdk'`.
- **`cmdk` is an optional peer dep** (`peerDependencies` + `peerDependenciesMeta.cmdk.optional`), plus a `devDependency` for the lib's own build/tests. Consumers who use `<OmnibarCmdk />` add `cmdk` themselves; others don't pay for it.
- **`"sideEffects": false`** on the package so a consumer's bundler tree-shakes the unused `OmnibarCmdk` export (and thus the cmdk import) when it isn't used. Safe here — no `src` module imports CSS; `styles.css` is a separate consumer-side import.
- The demo site (`site/`) is the reference consumer and now depends on `cmdk` explicitly.

### Inline / stationary form factor (net-new capability)

`<OmnibarCmdk inline>` renders the same palette **always-visible, non-modal** (no backdrop, dialog, open-gating, or ⌘K toggle) — an in-flow search box. This is the concrete thing cmdk makes cheap that the hand-rolled **modal** `<Omnibar />` does not: `<Command>` is not inherently a dialog, so inline is "just don't wrap it." Details:
- The ⌘K toggle registration was split into an `<OmnibarToggleAction>` child that only the modal mounts — the registry is last-write-wins (not ref-counted), so an inline instance mounting the same `ACTION_OMNIBAR` would clobber the modal's binding. e2e covers modal+inline coexistence.
- `/cmdk` demos both form factors from the same registry + endpoint; e2e has 9 specs (6 modal-scoped, 3 inline).

### Explicit goal: delegate fully, eventually (gated)

The intended end-state **is** full delegation (→ replace `<Omnibar />`'s internals with cmdk and delete the hand-rolled input/list/keyboard-nav/item-rendering). What gets removed is a *widget renderer*, not a system — the registry, endpoints, ParamEntry, hotkey engine, and all modals stay. This is **gated on a consumer dogfood**, not committed now, because of Caveat 1 (consumers styling into `.kbd-omnibar` internals break; needs adapter coverage or a major bump).

## Decision: remove in 0.14 (2026-12-22)

**It was also breaking consumers.** `dist/index.js` imported `cmdk` at top level, via the `OmnibarCmdk` export, but `cmdk` was declared only as a peer, optional since 2026-09-16. pnpm doesn't install optional peers, so an app without `cmdk` got a blank page under Vite dev (`Could not resolve "cmdk" imported by "use-kbd"`) and a failed production build. hbt hit this on dist `86e9ec4f`. disky and 380nwk had pinned older dists, where `cmdk` was a required peer, so pnpm auto-installed it and they bundled it. A subpath export (`use-kbd/cmdk`) would have fixed the import, but given the rest of this section, removal was simpler.

The side-by-side bet reached its decision without the dogfood it was waiting for:
- **No consumer adopted it.** Three months after shipping, nothing under `~/c` imports `OmnibarCmdk`, and its inline form factor has no users either.
- **The failure mode happened anyway.** Modifier-Enter new-tab gestures, link rows, and match context each had to be built and tested twice, once per renderer.
- **Full delegation still buys no features.** It's parity at best, and it would break consumers whose CSS targets `<Omnibar />`'s internal DOM (Caveat 1).

Removed:
- `src/OmnibarCmdk.tsx` and its export.
- The optional `cmdk` peer and dev dependency, and the `cmdk` external in `tsup.config.ts`.
- The `[cmdk-*]` / `.kbd-omnibar-list` styles.
- The `/cmdk` demo and the `?renderer=cmdk` variants of `/slide-search` and `/omnibar-links`.
- The `cmdk Omnibar (spike)` e2e block. The renderer-parametrized suites (`match-context`, `omnibar-links`, `omnibar-dispositions`) now run once, against `<Omnibar />`.

`OmnibarResultRow` stays, since `<Omnibar />` uses it. The headless `useOmnibar` hook and `renderResult` / `renderRemoteResult` remain the way to build a custom or inline palette.

No npm release ever exported `OmnibarCmdk` (0.13.0 predates it by a day), so removing it breaks only code importing it from a GitHub dist build, and none does. Verified with a minimal Vite app that doesn't install `cmdk`: dist `86e9ec4f` fails `vite build` and renders a blank page under `vite`; this build passes both.

