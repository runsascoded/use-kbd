# Load the modals' bodies on demand

Status: done (see "As built" at the end).

## Problem

`dist/index.js` is one file (`tsup.config.ts`: `splitting: false`). Apps render `<ShortcutsModal>`, `<Omnibar>`, `<LookupModal>` and `<SequenceModal>` at their root, so all of the modals' code lands in the app's entry chunk, though none of it is needed until a modal opens.

Measured in a consumer app (Vite, pinned at a 0.13 dist): use-kbd is 126 KB of its 826 KB entry chunk (minified), the largest dependency after react-dom and the app's plotting library. By source file, in use-kbd's own `dist/index.js` (unminified, ~290 KB):

| Source | KB | Needed before a modal opens? |
|---|---|---|
| `ShortcutsModal.tsx` | 68 | no |
| `Omnibar.tsx` + `OmnibarResultRow.tsx` + `OmnibarResultContent.tsx` | 20 | no (unless `inline`) |
| `useOmnibar.ts` | 15 | no: search runs while the omnibar is open |
| `LookupModal.tsx` | 11 | no |
| `useRecordHotkey.ts` | 9 | no: editing bindings in the shortcuts modal |
| `KeybindingEditor.tsx` | 7 | no |
| `utils.ts`, `useHotkeys.ts`, `ActionsRegistry.ts`, `HotkeysProvider.tsx`, … | the rest | yes |

So roughly 40% of the file (~50 KB minified, ~15–20 KB gzipped) could leave consumers' first load.

## Approach

Keep the public API as it is: apps keep rendering `<ShortcutsModal>`, `<Omnibar>` and `<LookupModal>` at the root with the same props, and get the saving from a pin bump alone.

1. **Shells and bodies.** Each exported modal becomes a small shell: it reads its open state from `HotkeysContext` (`isModalOpen`, `isOmnibarOpen`, `isLookupOpen`) and renders its body, `lazy(() => import('./ShortcutsModalBody'))` etc., only once the modal is open (and keeps it mounted after). Closed, it renders `null`, as the bodies already do (`if (!isOpen) return null`).
2. **Code splitting in the build.** `splitting: true` for the ESM build, so each `import()` becomes its own dist chunk, which consumers' bundlers keep as a lazy chunk. For CJS, a single file with the import inlined is fine; CJS consumers just don't get the saving.
3. **Everything a closed modal does moves to its shell.** The bodies currently run effects while closed. These include each modal's own hotkey registration (`LookupModal`'s `defaultBinding`, the shortcuts modal's open key, the omnibar's) and the effects in `ShortcutsModal.tsx` around its lines 2164 and 2180. Whatever must work before the first open stays in the shell, or in `HotkeysProvider`.
4. **States where the body is needed at once:**
   - `<Omnibar inline>` renders while closed, so the shell loads its body immediately.
   - `isModalOpen` is restored from `sessionStorage`, so the shortcuts modal can be open on page load; the shell then loads the body immediately.
5. **The first open shouldn't wait on the network.** Preload the bodies off the critical path: after first paint on idle (`requestIdleCallback`, with a `setTimeout` fallback), and on intent (SpeedDial hover/focus, the open hotkey's first key). A `preload?: 'idle' | 'intent' | 'none'` prop on `HotkeysProvider` lets an app pick; `'idle'` is a reasonable default. If a body hasn't loaded when its modal opens, the Suspense fallback is `null`, or a bare backdrop. Keep the omnibar's query state in the shell or context, not the body, so keys typed between opening and the body mounting reach the input.
6. **Types stay where they are.** `ShortcutsModalProps`, `OmnibarProps` and the rest are exported from the main entry as now; types cost nothing at runtime.

The alternative is subpath entries (`use-kbd/shortcuts-modal`, …) that each app wraps in `lazy()` itself. That's simpler here but pushes the wiring (and the preload) onto every consumer, so it's worse.

## Acceptance

- A consumer that renders all four modals at its root, after a pin bump and no code changes: its entry chunk no longer contains the `ShortcutsModal` / `Omnibar` / `LookupModal` bodies, and each body loads as its own chunk. Report the entry chunk's size before and after (minified and gzipped) and each new chunk's size.
- Each modal opens on its hotkey and from the SpeedDial on the first try, with preloading on and with `preload: 'none'`. The omnibar keeps keys typed right after it opens. `<Omnibar inline>` and a restored-open shortcuts modal render without a flash.
- `pnpm check:dist`, lint and the site's tests pass. Add a site e2e test: the modal bodies' chunks aren't requested at page load with `preload: 'none'`, and are after opening.

## As built

**Shells and bodies.** `src/lazyModals.tsx` holds the three exported shells (`ShortcutsModal`, `Omnibar`, `LookupModal`). Each registers its trigger action, tracks whether it's open, and renders its body once it first opens, keeping it mounted after. The bodies keep their files, so their history stays intact: `ShortcutsModalBody`, `OmnibarBody` and `LookupModalBody`. Props, their types and the trigger actions are unchanged for apps. Loading is a small module-level loader (`lazyBody`), not `React.lazy`: once a body has loaded, opening its modal renders it in the same commit, with no Suspense fallback frame. A failed import is logged and retried on the next open.

**`preload` is `HotkeysConfig.preload`** (`<HotkeysProvider config={{ preload }}>`), not a prop on the provider, next to the provider's other options. It defaults to `'idle'`: `requestIdleCallback` with a 5 s timeout, or a 2 s `setTimeout` where it's missing (Safari). Intent means `<SpeedDial>` pointer-enter, pointer-down or focus, or a keydown of the first key of the modal's current binding. That's a modifier of its first combo (`meta` counts as `Meta` or `Control`), `Shift` for a shifted symbol like `?`, or the first key of a multi-key sequence. Each shell preloads only its own body, so an app that doesn't render `<LookupModal>` never fetches it. `preloadModals()` (what the SpeedDial calls) is internal for now.

**Before a body loads:**
- Shortcuts modal: its bare backdrop. Neither backdrop has an entry animation, so the swap doesn't flicker.
- Omnibar: a placeholder with the default palette's markup and classes (backdrop, header, `kbd-omnibar-input`). Its text and focus pass to the body (`initialQuery`, `initialFocus`). The body starts `useOmnibar` from that query (a new `UseOmnibarOptions.initialQuery`) and takes over the focus in a layout effect, in the same commit, so no keystroke falls between the two inputs. An earlier version focused in `requestAnimationFrame`, and under load it dropped a key typed in that frame. The placeholder closes the way the body does: on Escape or ⌘K anywhere (`useOmnibarCloseKeys`, now shared with the body), and when an extension swallows Escape and blurs the input (`useCloseOnFocusLoss`). With a custom `children` render, there's no placeholder.
  - Enter pressed in the placeholder is kept, with its modifiers (`initialSubmit`), and the body runs it on mount, as its own Enter would: the selected result of the query typed so far. Typing more drops it, since it was pressed for the shorter query. Added after the first release of this work, once `omnibar-links` tests that type and press Enter at once flaked: the placeholder had dropped the Enter. Those tests now wait for results (the body) before typing, since they're about links, not loading.
- `<Omnibar inline>`: the same placeholder input, inline, while its body loads at once.
- Lookup modal: nothing. Its backdrop fades in, so a placeholder backdrop would flicker when the real one replaces it.

**Build: every source file is an ESM entry**, not just `splitting: true`. Splitting alone worked until a file was imported by both the shell and the omnibar body (`useOmnibarCloseKeys`). esbuild puts files reached from the same set of entries into one chunk, so that hook landed in a chunk with `useOmnibar` and the result-content helpers. Apps' bundlers can't split a module, so all of it went back into the app's entry chunk (+11 KB minified in the fixture below). With every file an entry, each source file is its own module in `dist/`, apart from import cycles (`HotkeysProvider` and `UrlParams`): 86 JS files. Apps' bundlers place each one where it's used. CJS is still `index.cjs` and `search.cjs`, one file each. The two builds run in parallel, so neither cleans `dist/`; `pnpm build` does (`rm -rf dist && tsup`). Types are still only `index.d.ts` and `search.d.ts` (plus `.d.cts`).

**Measured** in a minimal Vite app (in place of the consumer the spec measured): `HotkeysProvider`, all four modals and `<SpeedDial>` at the root, one action.

| Chunk | minified | gzipped |
|---|---|---|
| entry, before (0.14.0's dist) | 326.8 KB | 99.3 KB |
| entry, after | 267.8 KB | 83.2 KB |
| `ShortcutsModal` body (lazy) | 37.4 KB | 11.2 KB |
| `Omnibar` body (lazy) | 20.0 KB | 6.9 KB |
| `LookupModal` body (lazy) | 5.4 KB | 2.2 KB |
| shared by the omnibar and lookup bodies (`useParamEntry`) | 0.7 KB | 0.4 KB |

That's 59 KB minified and 16 KB gzipped off the first load. In this repo's demo site, which also imports `useOmnibar` and the result-content helpers directly, the omnibar's lazy chunk is 10.5 KB.

**Tests and checks:**
- `site/e2e/lazy-modals.spec.ts` (13 tests). With `preload: 'none'`: no body loads with the page, and each loads when its modal opens (hotkeys, and the SpeedDial on the first click). With `'idle'`: all load without opening. With `'intent'`: hovering the SpeedDial loads them, and `Meta` loads the omnibar's and lookup's bodies but not the shortcuts modal's (`?`). The omnibar keeps what was typed before and while its body loaded (the body's chunk is held with `page.route`). The placeholder closes on ⌘K, on Escape, and on a swallowed Escape. Enter, and ⌘Enter (a new tab), pressed in the placeholder run once the body loads. The inline omnibar's placeholder keeps its text and focus. A shortcuts modal restored open from `sessionStorage` opens. The site picks `preload` from `?preload=`.
- `pnpm check:dist` now also runs `scripts/check-lazy-bodies.mjs`. It fails if a body's source (found through the sourcemaps) is statically reachable from `dist/index.js`, e.g. after `export { X } from './Omnibar'`; I checked that it does. `check-dist-imports.mjs` now follows chunk imports.
