# Built-in "URL parameters" action: explain the page's URL, in every app

From the hbt session (`~/c/hccs/hbt`), 2026-12-20. Needs use-prms' [`reflection-handle.md`][prms spec] (a global handle on its param registry, value labels, the section param registered).

## Why

The user, typing "params" into hbt's omnibar on `/nyc?p=f` and getting "No matching commands": they wanted to know what `p=f` meant. use-prms already knows every param a mounted component reads (its reflection registry), but nothing surfaces it. The user wants use-kbd to surface it by default, in every app that uses both, with no per-app wiring.

## Behavior

1. **A built-in action, "URL parameters"** (group: the built-in group; keywords `url`, `params`, `query`, `link`; no default binding), registered by `HotkeysProvider` when the use-prms handle exists (`globalThis[Symbol.for('use-prms.reflection')]`, `version: 1`). There's no import of use-prms, and nothing appears in apps without it. A provider prop turns it off (`urlParams={false}`).
2. **It opens a modal**, styled like `ShortcutsModal`, listing:
   - **Each registered param:** its label (or key), key, current value with its value label (`f` · NYC-wide CBD flows), and description. Absent params show their default, muted. Stale rows show their canonical form.
   - **Keys nothing registered** (`reflectUnknown`), in a group of their own.
   It re-renders on `onReflectionChange`. Copying a row's `key=value` is a nice-to-have.
3. **Omnibar search** finds params too: typing `p`, `section` or `flows` lists matching params as results. Picking one opens the modal at that row. Use the existing omnibar-endpoint mechanism if it fits.

## Check

- Tests: with no handle, no action is registered; with a fake handle, the action is listed, its modal shows the rows, and a handle change re-renders them.
- In hbt, once both specs land and hbt has added `describe` text (its follow-up): the omnibar on `/nyc?p=f` finds "URL parameters", and the modal names the section `p=f` points at.

[prms spec]: ../../use-prms/specs/reflection-handle.md
