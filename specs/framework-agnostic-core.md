# Framework-agnostic core (`use-kbd/core`) + thin React / Vue adapters

**Status**: parked (2026-12-21) until a Vue consumer exists that a React island can't serve. The deck that motivated it (`~/c/oa/disky-deep-dive`) mounts its ⌘K search through `ReactIsland.vue`, and already ships React for four other islands (`BranchDag`, `LocChart`, `TreemapCompare`, `TreemapDemo`), so a Vue adapter wouldn't remove React from it. Phases 1–3 move ~4k lines and re-risk effect-ordering and stale-closure bugs fixed before. Phase 1 (extracting the matcher) alone would buy framework-free unit tests, but the e2e suite already covers that behavior.

Originally proposed: motivated by wanting a use-kbd ⌘K omnibar (slide titles + content search) inside a Slidev (Vue) deck. Short-term, that deck can mount the existing React `<HotkeysProvider>` + `<Omnibar>` via its `ReactIsland.vue` (manual `createRoot`), so this spec is not blocking; it's the medium-term cleanup that makes use-kbd usable from Vue (and easier to unit-test) without shipping React into Vue apps.

## Current state (what's coupled to React)

Of ~13k lines of TS/TSX in `src/` (excluding `styles.css`):

- **Already pure** (~1.8k): `utils.ts` (parsing, formatting, `findConflicts`, `getSequenceCompletions`, `fuzzyMatch`, `searchActions`), `types.ts`, `constants.ts`, `debug.ts`. Also the module-level sequence-matching functions at the top of `useHotkeys.ts` (`eventToCombination`, `advanceMatchState`, `finalizeDigits`, `extractMatchCaptures`, …, lines ~74–380).
- **Stateful logic written as React hooks** (~4k): `ActionsRegistry.ts`, `ModesRegistry.ts`, `OmnibarEndpointsRegistry.ts` (registries are `useState`/`useRef`/`useCallback` bundles, not objects), the `useHotkeys` keydown state machine (pending keys, sequence timeout, digit capture — lives in `useEffect` + `useState`), `useOmnibar` (query, selection, endpoint fetching/pagination, ranking, ParamEntry), and `HotkeysProvider.tsx` (enabled/modal/omnibar/lookup open state, recents persisted to `localStorage`, popstate handling, user-mode registration).
- **React UI** (~5.5k): `ShortcutsModal` (2.6k), `Omnibar`, `OmnibarCmdk`, `LookupModal`, `SpeedDial`, `KeybindingEditor`, `SequenceModal`, `Kbd`/`KeyIcons`/`ModifierIcons`, `MobileFAB`, etc. `styles.css` is already framework-neutral.

## Pattern to copy

TanStack Virtual / Query and Zag.js, not "rewrite per framework":

- **[TanStack Virtual]**: a vanilla `Virtualizer` class owns state + DOM side effects (`_didMount()` / `_willUpdate()` return disposers), takes `onChange`, and adapters are ~100 lines that wire it to the framework's reactivity. Closest analogue to use-kbd's keydown engine (attaches listeners to a target element).
- **[TanStack Query]**: `QueryClient` + `QueryObserver` in `query-core`; adapters subscribe via `useSyncExternalStore` (React) / `shallowRef` + `onScopeDispose` (Vue). Analogue for the registries + recents/overrides persistence.
- **[Zag.js]**: headless UI as a machine + `connect(state, send, normalizeProps)` returning prop-getters (`getInputProps()`, `getItemProps({ item })`); per-framework `normalizeProps` handles `onKeyDown` vs `onKeydown`, `className` vs `class`. Analogue for the omnibar / lookup / shortcuts list, so Vue gets keyboard nav + a11y without porting markup.
- **[nanostores]** (optional): tiny `atom`/`map` stores with `@nanostores/{react,vue}` bindings — an alternative to hand-rolling subscribe/getSnapshot, but adds a dependency; a ~30-line internal `createStore` is probably enough.

Rule of thumb from these: **share state, matching, ranking, persistence, and side-effect lifecycles; don't share rendering**. Each adapter = context/provide-inject + a `useStore(selector)` primitive + lifecycle wiring.

## Proposed layout

Single package, subpath exports (no monorepo split until a second framework is real):

- `use-kbd/core`: no React import anywhere (enforce with an ESLint `no-restricted-imports` rule on `src/core/**`).
  - `createKbd(options)` → `Kbd` instance: `actions` / `modes` / `endpoints` registries (`register` returns an unregister fn), computed `keymap`, overrides + user modes + recents (pluggable `storage`, default `localStorage`), `execute(id, captures)`.
  - `kbd.attach(target = window)` → disposer: the keydown/sequence state machine (lifted from `useHotkeys`), exposing `sequenceState` (pending keys, timeout start, completions).
  - `createOmnibar(kbd, opts)` → controller: `setQuery`, `move(±1)`, `select()`, endpoint fetch/debounce/pagination, ranking (`searchActions` + endpoint `sort`), ParamEntry; plus Zag-style `getInputProps` / `getListProps` / `getItemProps` with a `normalizeProps` param.
  - All stateful objects implement `subscribe(listener) → unsubscribe` + `getSnapshot()` (immutable snapshots, version-bumped only on real changes — preserves the existing "toggling `enabled` doesn't re-render" property from `setActionEnabled`).
- `use-kbd` (React, current entry): `HotkeysProvider` creates/holds a `Kbd`, hooks become `useSyncExternalStore(kbd.subscribe, …)` selectors; `useAction` = `useEffect(() => kbd.actions.register(id, cfgRef), …)`. Existing components keep their public props. Public API unchanged.
- `use-kbd/vue` (later): `provideKbd()` / `useKbd()` via provide/inject, `useAction()` registering in `onMounted`/`onScopeDispose`, `useKbdState(selector)` → `shallowRef` updated from `subscribe`. Ship only headless pieces + a minimal `<KbdOmnibar>` built on the core's prop-getters; **no** Vue port of `ShortcutsModal` / `KeybindingEditor` initially.

## Phases

1. **Extract matcher** (`useHotkeys` → `core/matcher.ts` + `attach()`), keep `useHotkeys` as a wrapper. Add vitest unit tests for sequences/digits/timeouts without a DOM framework. Lowest risk, highest test value.
2. **Registries → vanilla stores** (`ActionsRegistry`, `ModesRegistry`, `OmnibarEndpointsRegistry`, recents/overrides persistence from `HotkeysProvider`). React hooks become selectors. Watch for render-perf regressions (see `specs/done/registry-render-perf.md`).
3. **Omnibar controller** (`useOmnibar` → `createOmnibar`) + prop-getters. Reconcile with `specs/cmdk-delegation.md`: cmdk is React-only, so if that lands, the core still owns ranking/endpoint results and cmdk becomes a React *renderer* (cmdk's `shouldFilter={false}`), not the source of truth.
4. **`use-kbd/vue`** adapter + a Slidev ⌘K demo (slide titles + content endpoint) as the acceptance test.

Rough size: phases 1–3 ≈ moving/rewrapping ~4k lines (mostly mechanical, the risk is effect-ordering and stale-closure subtleties already fixed once, e.g. `fix-action-pair-triplet-stale-handlers`); phase 4 ≈ 300–600 new lines plus a minimal omnibar component.

## Tests and demo (requirements, added 2026-10-17)

- **One behavior suite, both bindings**: the core's unit tests cover matching, sequences, digit capture, ranking, overrides and recents. Then a single Playwright e2e suite runs against two demo pages, one React and one Vue, that mount the same actions. Assert identical behavior:
  - hotkeys and sequences fire the same handlers;
  - ⌘K ranks the same results for the same query;
  - an edited binding persists and reloads;
  - modes and the ShortcutsModal list match.
- **Public demo**: the existing demo site gains a Vue page beside the React one, with a toggle between them on the same page.
- **Downstream check**: the disky deep-dive deck (`~/c/oa/disky-deep-dive`) mounts use-kbd's React omnibar in a `ReactIsland.vue` (`global-top.vue` + `react/SlideSearch.tsx`) for ⌘K slide search and a `q` QR toggle. Once `use-kbd/vue` exists:
  - drop the island and React from that deck;
  - mount `<KbdOmnibar>` / `useActions` directly in `global-top.vue`;
  - the Slidev fork's toolbar tooltips can then read hotkeys from the same registry (`~/c/slidev/specs/toolbar-tooltips.md`).

## Non-goals

- Separate npm packages (`@use-kbd/core`, `@use-kbd/vue`) — revisit if/when a Vue consumer exists beyond the Slidev deck.
- Porting the full React UI kit to Vue, Svelte, or web components.

[TanStack Virtual]: https://github.com/TanStack/virtual
[TanStack Query]: https://github.com/TanStack/query
[Zag.js]: https://github.com/chakra-ui/zag
[nanostores]: https://github.com/nanostores/nanostores
