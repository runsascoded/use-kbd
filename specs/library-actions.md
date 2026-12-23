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
