# Load the modals' bodies on demand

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
