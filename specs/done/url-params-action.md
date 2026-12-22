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

[prms spec]: ../../../use-prms/specs/done/reflection-handle.md

## Implementation

- `src/UrlParams.tsx`:
  - `getReflectionHandle()` reads `globalThis[Symbol.for('use-prms.reflection')]` and accepts only `version: 1`. The handle is typed structurally (`ReflectedParam`, `UnknownParam`), with no use-prms import.
  - `UrlParamsBuiltin`, rendered by `HotkeysProvider` unless `config.urlParams === false`. The provider takes its options through `config`, so it's `config.urlParams`, not a `urlParams` prop. It re-checks for the handle when the omnibar or the shortcuts modal opens, for a lazily loaded use-prms. With a handle, it registers:
    - **the action** `ACTION_URL_PARAMS` (`'__hotkeys:url-params'`, exported): "URL parameters", built-in group, keywords `url params parameters query querystring link address`, `sortOrder: 3` (after Key lookup), no binding;
    - **a sync omnibar endpoint** (group "URL parameters", `minQueryLength: 1`, so the spec's `p` works). Each query word must begin some word of the param's key, label, raw value, description or value labels. An entry's label is `Label: key=value (value label)`, its description the param's description, its keywords the key and value labels (shown as a snippet when they match best). Unknown keys are `key=value` · "Unrecognized". Picking one opens the modal at that row;
    - **`UrlParamsModal`** (`.kbd-modal.kbd-url-params`, reusing ShortcutsModal's classes).
- **Modal rows** (`.kbd-url-param`, `data-key`, `data-state`, `data-focused`):
  - Each shows the label (or key), `key=value` (a multi param repeats its key: `t=red&t=green`), the value label (multi: one per value, the code where none), a stale or malformed value's canonical form (`→ n=20`, or `→ default`), the description (a string or ReactNode), and a Copy button for `key=value`.
  - Absent params come last in their group, muted, with their decoded default (`default: 10`, `none`, `not set`).
  - Groups: "Parameters" (query), "Hash parameters", "Unrecognized" (hash keys as `#foo=1`).
  - Both strategies are read explicitly, as use-prms advises. Hash rows and unknown hash keys appear only when some param is registered under the hash strategy, so a plain `#section` fragment isn't listed.
  - Rows re-read on `onReflectionChange`. Escape and a backdrop click close it.
- **Also fixed:** `contextMatch` (the omnibar's snippet line) now follows its documented rule, explaining a row's best match when that isn't the label. Before, any label match suppressed the snippet, so "area" against "Chart: v=l (Line chart)" highlighted scattered label letters instead of the "Area chart" keyword.
- **Site:** use-prms bumped to the reflection-handle dist (`2b758393`); the theme param gets `describe`. The `/url-params` demo has three query params (a code param with value labels, an int, a multi), one hash param (`use-prms/hash`), and a "Show URL parameters" button.
- **Tests:** `site/e2e/url-params.spec.ts`:
  - "params" finds the action, and its modal's groups and rows are asserted exactly (canonical, stale, multi with a partial label, absent, hash, unknown query and hash keys);
  - rows follow a URL change while open (malformed, absent multi);
  - copy;
  - omnibar entries for key, label, current and non-current value labels, and `key=value`; picking one focuses its row;
  - an incompatible handle (`version: 2`) registers nothing. A mutation check confirmed this test fails with the real handle.

  `hotkeys.spec.ts`'s built-in order test now lists "URL parameters" last.
- **Not done:** listing a param's other possible values (`values`) in the modal. Use the omnibar to search them for now.

