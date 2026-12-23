# Libraries' actions inside apps: ids, default bindings, conflicts

From the file-tree session (`~/c/js/file-tree`), 2026-12-22. The same question as use-prms' `specs/library-params.md` (libraries' URL params inside apps), for actions and key sequences. Mostly asks for an inspection: what already works, and what's missing.

## Context

file-tree registers no actions today (it supplies an omnibar endpoint, `treePathEndpoint`). Natural ones: list / treemap / split view, expand or collapse a row's preview, next/previous page, the column picker. disk-tree's treemap is similar. Any of these would mount inside an app's `HotkeysProvider`, next to the app's own actions and bindings.

## Questions

1. **Ids.** Can a library register `file-tree:next-page` without risk of colliding with an app's ids? Is a prefix convention enough, or should actions carry an `owner`?
2. **Changing a library's defaults.** Can an app change or remove a library action's default binding in code, at the provider (`config.bindings: { 'file-tree:next-page': ['n'] }`, or `false`), as opposed to users' saved overrides?
3. **Conflicts across owners.** Conflicts are detected now (`findConflicts`; `disableConflicts` turns off every action on a contested key). When a library's default collides with the app's, should the app's win by default, so a library can't disable an app's shortcut? The ShortcutsModal and conflict messages could name the owner.
4. **No provider.** A library component calling `useAction` in an app with no `HotkeysProvider`: does it no-op quietly? It should, so the library doesn't force use-kbd on apps.
5. **Grouping.** Library actions under the library's name in the ShortcutsModal and omnibar.

## Small things seen in the "URL parameters" view

From file-tree's demo with dist `33f79f4` and use-prms `2b75839`:

- A string param whose default is `''` shows "default:" with nothing after it (file-tree's `q`). "not set", as other absent rows show, or "(empty)" would read better.
- Once use-prms reports an `owner`, grouping rows by it would separate an app's params from a library's.

## Answers (as built)

Before this, a library could prefix its ids, nothing else: `useAction` threw without a provider; on a shared key the first-registered action ran (a library component inside the app's tree registers before the app's own actions, its child effects running first), so a library's default could shadow the app's; `disableConflicts` turned off both; and two mounts of one component registering an id overwrote each other, with the first unmount deleting the id while the other was still mounted.

1. **Ids, `owner`.** `ActionConfig.owner?: string` (absent: the app), as use-prms' `owner`; also on `useActionPair` / `useActionTriplet` / `useArrowGroup` configs, and on `ActionDefinition`. Ids stay a prefix convention. One id registered by two owners logs `[use-kbd] action "x" is registered by demo-lib and the app; give one of them another id`, once per id. Registrations of one id now stack (a component mounted twice): the latest is listed, the latest *enabled* one runs, and `unregister(id, config)` / `setActionEnabled(id, enabled, config)` take the registered object to act on just that one (`useAction`, `useActions` pass it; without it, the latest).
2. **App-level defaults.** `HotkeysProvider` `config.actions: Record<id, ActionPatch | false>`. An `ActionPatch` replaces `label`, `description`, `group`, `defaultBindings`, `keywords`, `priority`, `hideFromModal`, `sortOrder`, `mode`, `protected`; `defaultBindings` replaces the defaults, so users' saved changes apply on top and reset returns to them. `false` drops the action (no bindings, not listed or searchable). Compared by value, re-applied when they change. Keyed by id, not owner: no per-owner patch yet.
3. **Conflicts across owners.** A library's default binding is dropped when it collides (`bindingsCollide`: same key, overlapping digit patterns, or a prefix either way) with an app action's binding or any user-set binding in the same mode scope. It shows unbound in the ShortcutsModal, and the user can bind it elsewhere. Library-vs-library and app-vs-app collisions stay conflicts as before. Conflict tooltips name the owner ("Next item · demo-lib"). The yield ignores `enabled`: an app action disabled on some pages still holds its key (the app can patch the library's binding instead).
4. **No provider.** Owned actions no-op (`useAction`, `useActions` when every action is owned); unowned ones still throw, to catch a missing provider in apps. `useMode` and `useOmnibarEndpoint` still throw (no `owner` on them yet).
5. **Grouping.** `group` falls back to `owner` (then, in the ShortcutsModal, the id's prefix), in the modal, the omnibar's category tag and search.

URL parameters view: an empty default (`stringParam('')`) reads "not set"; rows group by use-prms' `owner` ("demo-lib parameters"), and `conflicts` show under the row ("?q= is read by the app and demo-lib, which share its value"). The site uses use-prms 0.6.0 from npm.

Demo: `/library-actions` (a stand-in library, `owner: 'demo-lib'`, with the app's patches in `App.tsx`). e2e: `library-actions.spec.ts`.

Not done: `owner` on `useMode` / `useOmnibarEndpoint`; patches by owner; showing a yielded default in the modal (e.g. a struck-through `N`).
