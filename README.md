# use-kbd

[![npm version](https://img.shields.io/npm/v/use-kbd.svg)](https://www.npmjs.com/package/use-kbd)

Keyboard-navigation and -control for the web: omnibars, editable hotkeys, search, modes/sequences.

Documentation & Demos: [kbd.rbw.sh]

<!-- `toc` -->
- [Quick Start](#quick-start)
    - [Basic steps](#basic-steps)
- [Motivation / Examples](#motivation)
    - [Usage in the wild](#usage)
    - [Comparison](#comparison)
    - [Inspiration](#inspiration)
- [Core Concepts](#concepts)
- [Components](#components)
- [Styling](#styling)
- [Mobile Support](#mobile)
- [Patterns](#patterns)
- [Low-Level Hooks](#hooks)
- [Debugging](#debugging)
- [License](#license)

## Quick Start <a id="quick-start"></a>

```bash
npm install use-kbd  # or: pnpm add use-kbd
```

or install latest GitHub [`dist` branch] commit width [`pds`]:

```bash
pds init -H runsascoded/use-kbd
```

[`dist` branch]: ./tree/dist
[`pds`]: https://github.com/runsascoded/pnpm-dep-source

```tsx
import { HotkeysProvider, ShortcutsModal, Omnibar, LookupModal, SequenceModal, useAction } from 'use-kbd'
import 'use-kbd/styles.css'

function App() {
  return (
    <HotkeysProvider>
      <Dashboard />
      <ShortcutsModal />  {/* "?" modal: view/edit key-bindings */}
      <Omnibar />         {/* "⌘K" omnibar: search and select actions */}
      <LookupModal />     {/* "⌘⇧K": look up actions by key-binding */}
      <SequenceModal />   {/* Inline display for key-sequences in progress */}
    </HotkeysProvider>
  )
}

function Dashboard() {
  const { save } = useDocument()  // Function to expose via hotkeys / omnibar

  // Wrap function as "action", with keybinding(s) and omnibar keywords
  useAction('doc:save', {
    label: 'Save document',
    group: 'Document',
    defaultBindings: ['mod+s'],  // ⌘S on a Mac, Ctrl+S elsewhere
    handler: save,
  })

  return <Editor />
}
```

### Basic steps <a id="basic-steps"></a>

1. **Drop-in UI components**:
   - `ShortcutsModal`: view/edit key-bindings
   - `Omnibar`: search and select actions
   - `LookupModal`: look up actions by key-binding
   - `SequenceModal`: autocomplete multi-key sequences
2. **Register functions as "actions"** with `useAction`
3. **Easy theming** with CSS variables

## Motivation / Examples <a id="motivation"></a>

### Usage in the wild <a id="usage"></a>

<table>
<tr>
<td width="280" valign="top">
<a href="https://runsascoded.com/apvd">
<img src="https://runsascoded.com/apvd/img/screenshots/3-circles.png" alt="Area-Proportional Venn Diagrams" width="280">
<br><b>Area-Proportional Venn Diagrams</b>
</a>
</td>
<td width="280" valign="top">
<a href="https://air.rbw.sh">
<img src="https://380nwk.s3.amazonaws.com/awair/og-image.jpg" alt="Awair Dashboard" width="280">
<br><b>Awair Dashboard</b>
<br><sub>Real-time air quality monitoring dashboard with temperature, CO₂, humidity, PM2.5, and VOC data visualization</sub>
</a>
</td>
<td width="280" valign="top">
<a href="https://github.com/HackJerseyCity/jc-taxes">
<img src="https://repository-images.githubusercontent.com/1153088407/26ae854c-725b-4ca3-819e-cad30586484a" alt="jc-taxes" width="280">
<br><b>jc-taxes</b>
<br><sub>3D map of Jersey City property tax payments</sub>
</a>
</td>
</tr>
<tr>
<td width="280" valign="top">
<a href="https://voro.rbw.sh">
<img src="https://voro.rbw.sh/og-image.png" alt="Image Voronoi" width="280">
<br><b>Image Voronoi</b>
<br><sub>Interactive Voronoi mosaic from any image</sub>
</a>
</td>
<td width="280" valign="top">
<a href="https://ctbk.dev">
<img src="https://ctbk.dev/screenshots/ctbk-og-mosaic.png" alt="ctbk.dev" width="280">
<br><b>ctbk.dev - Citi Bike Dashboard</b>
<br><sub>NYC Citi Bike trip data: rides per month, station maps, and more.</sub>
</a>
</td>
</tr>
</table>

- [ctbk.dev] ([GitHub][ctbk-gh] · [usage][ctbk-usage] · [diff][ctbk-diff]) — Citi Bike trip data explorer
- [air.rbw.sh] ([GitHub][awair-gh] · [usage][awair-usage] · [diff][awair-diff]) — Awair air quality dashboard
- [jct.rbw.sh] ([GitHub][jct-gh] · [usage][jct-usage] · [diff][jct-diff]) — Jersey City 3D tax map
- [voro.rbw.sh] ([GitHub][voro-gh] · [usage][voro-usage]) — Image Voronoi generator
- [runsascoded.com/apvd] ([GitHub][apvd-gh] · [usage][apvd-usage]) — Area-Proportional Venn Diagrams

[kbd.rbw.sh]: https://kbd.rbw.sh
[slide search demo]: https://kbd.rbw.sh/slide-search
[host toggle demo]: https://kbd.rbw.sh/host-toggle
[URL params demo]: https://kbd.rbw.sh/url-params
[library actions demo]: https://kbd.rbw.sh/library-actions
[search box demo]: https://kbd.rbw.sh/search-box
[speed dial demo]: https://kbd.rbw.sh/speed-dial
[details demo]: https://kbd.rbw.sh/search-box?details=context
[preview demo]: https://kbd.rbw.sh/search-box?preview
[site search demo]: https://kbd.rbw.sh/site-search
[cmdk demo]: https://kbd.rbw.sh/cmdk
[`CmdkPalette.tsx`]: site/src/components/CmdkPalette.tsx
[kbar]: https://github.com/timc1/kbar
[cmdk]: https://github.com/dip/cmdk
[Algolia]: https://www.algolia.com
[shadcn-command]: https://ui.shadcn.com/docs/components/radix/command
[react-hotkeys-hook]: https://github.com/JohannesKlauss/react-hotkeys-hook
[tinykeys]: https://github.com/jamiebuilds/tinykeys
[hotkeys-js]: https://github.com/jaywcjlove/hotkeys-js
[ninja-keys]: https://github.com/ssleptsov/ninja-keys
[Pagefind]: https://pagefind.app
[`SpeedDialTooltip`]: site/src/components/SpeedDialTooltip.tsx
[use-prms]: https://github.com/runsascoded/use-prms
[ctbk.dev]: https://ctbk.dev
[ctbk-gh]: https://github.com/hudcostreets/ctbk.dev
[ctbk-diff]: https://github.com/hudcostreets/ctbk.dev/compare/pre-use-kbd...use-kbd-demo
[ctbk-usage]: https://github.com/search?q=repo%3Ahudcostreets%2Fctbk.dev+use-kbd&type=code
[air.rbw.sh]: https://air.rbw.sh
[awair-gh]: https://github.com/runsascoded/awair
[awair-diff]: https://github.com/runsascoded/awair/compare/pre-use-kbd...use-kbd-demo
[awair-usage]: https://github.com/search?q=repo%3Arunsascoded%2Fawair+use-kbd&type=code
[jct.rbw.sh]: https://jct.rbw.sh
[jct-gh]: https://github.com/HackJerseyCity/jc-taxes
[jct-diff]: https://github.com/HackJerseyCity/jc-taxes/compare/pre-use-kbd...use-kbd-demo
[jct-usage]: https://github.com/search?q=repo%3AHackJerseyCity%2Fjc-taxes+use-kbd&type=code
[voro.rbw.sh]: https://voro.rbw.sh
[voro-gh]: https://github.com/runsascoded/ImageVoronoi
[voro-usage]: https://github.com/search?q=repo%3Arunsascoded%2FImageVoronoi+use-kbd&type=code
[runsascoded.com/apvd]: https://runsascoded.com/apvd
[apvd-gh]: https://github.com/runsascoded/apvd
[apvd-usage]: https://github.com/search?q=repo%3Arunsascoded%2Fapvd+use-kbd&type=code

### Comparison <a id="comparison"></a>

Most web apps ship a static, read-only shortcuts list (at most). use-kbd provides a full keyboard UX layer:

<table>
<tr>
<td><a href="img/gmail-kbd.png"><img src="img/gmail-kbd.png" width="280" alt="Gmail keyboard shortcuts" /></a></td>
<td><a href="img/github-kbd.png"><img src="img/github-kbd.png" width="280" alt="GitHub keyboard shortcuts" /></a></td>
<td><a href="img/drive-kbd.png"><img src="img/drive-kbd.png" width="280" alt="Google Drive keyboard shortcuts" /></a></td>
</tr>
</table>

| Feature | <img src="img/gmail-favicon.png" width="16" height="16" /> Gmail | <img src="img/github-favicon.png" width="16" height="16" /> GitHub | <img src="img/drive-favicon.png" width="16" height="16" /> Drive | <img src="img/use-kbd-favicon.svg" width="16" height="16" /> use-kbd |
|---|---|---|---|---|
| View shortcuts | 📄 flat | 📊 grouped | 📊 grouped | ✅ grouped, collapsible |
| Edit bindings | ❌ | ❌ | ❌ | ✅ click-to-edit |
| Search / filter | ❌ | ❌ | 🔍 filter only | ✅ fuzzy omnibar |
| Command palette | ❌ | ⚡ separate | ❌ | ✅ integrated |
| Sequences | ✅ `g i` | ✅ `G` `C` | ❌ | ✅ + live preview |
| Conflict detection | ❌ | ❌ | ❌ | ✅ real-time |
| Import / Export | ❌ | ❌ | ❌ | ✅ JSON |
| Modes | ❌ | ❌ | ❌ | ✅ editable groups |
| Arrow groups | ❌ | ❌ | ❌ | ✅ compact rows |
| Action pairs / triplets | ❌ | ❌ | ❌ | ✅ collapsed with `/` |
| Digit placeholders | ❌ | ❌ | ❌ | ✅ `\d` `\d+` `\f` |
| Multiple bindings | ➖ some | ➖ "or" | ➖ some | ✅ click `+` to add |

GitHub's command palette (`⌘K`) is conceptually similar to use-kbd's omnibar, but disconnected from the shortcuts modal. Drive has a search bar (rare!), but it's filter-only and read-only. Gmail requires a Settings toggle before shortcuts work at all.

### Similar libraries <a id="similar"></a>

use-kbd is a keyboard system: actions, their bindings (which users can edit), and several views of them. The command palette (omnibar) is one of those views; the shortcuts modal, key lookup, and sequence hints are others. Most libraries cover one layer:

| Library | Command palette | Global hotkeys | Sequences | Users can rebind | Framework |
|---|---|---|---|---|---|
| **use-kbd** | ✅ actions + async endpoints | ✅ | ✅ `g t` | ✅ shortcuts modal, saved | React |
| [kbar] | ✅ | ✅ per action | ✅ | ❌ | React |
| [cmdk] | ✅ unstyled components | ❌ | ❌ | ❌ | React |
| [shadcn/ui `Command`][shadcn-command] | ✅ styled (cmdk-based) | ❌ | ❌ | ❌ | React |
| [react-hotkeys-hook] | ❌ | ✅ + scopes | ✅ `g>h` | ➖ a key-recording hook | React |
| [tinykeys] | ❌ | ✅ | ✅ | ❌ | any |
| [hotkeys-js] | ❌ | ✅ + scopes | ❌ | ❌ | any |
| [ninja-keys] | ✅ web component | ✅ per action | ? | ❌ | any |

[kbar] is the closest: an action registry, a ⌘K palette, and per-action shortcuts, including sequences. Its docs don't cover user rebinding, a shortcuts modal, or conflict detection. [cmdk] and shadcn's `Command` render a palette's list but don't bind keys; use-kbd can drive them (see [custom palettes](#custom-palettes)). For full-text search over a site's pages, a search index such as [Pagefind] can be queried from an omnibar endpoint.

### Inspiration <a id="inspiration"></a>

- macOS and GDrive menu search
- [Superhuman] omnibar
- [Vimium] keyboard-driven browsing
- Android searchable settings

## Core Concepts <a id="concepts"></a>

### Actions

Register any function with `useAction`:

```tsx
useAction('view:toggle-sidebar', {
  label: 'Toggle sidebar',
  description: 'Show or hide the sidebar panel',  // Tooltip in ShortcutsModal
  group: 'View',
  defaultBindings: ['mod+b', 'mod+\\'],
  keywords: ['panel', 'navigation'],
  handler: () => setSidebarOpen(prev => !prev),
})
```

In a binding, `mod` is the platform's main modifier: ⌘ on a Mac, Ctrl elsewhere. `meta` is ⌘ on a Mac but the Windows or Super key elsewhere, whose combinations the OS or desktop mostly takes (Win+K opens Windows' Cast panel), so defaults should use `mod`, as use-kbd's own do: the omnibar's is `mod+k`, the lookup modal's `mod+shift+k`. A default's `mod` is resolved as it registers (`resolveModifiers`), so a user's binding for the same key conflicts with it as expected.

Actions automatically unregister when the component unmounts—no cleanup needed.

Conditionally disable actions with `enabled`:

```tsx
useAction('doc:save', {
  label: 'Save',
  defaultBindings: ['mod+s'],
  enabled: hasUnsavedChanges,  // Action hidden when false
  handler: save,
})
```

Protect essential bindings from removal with `protected`:

```tsx
useAction('app:shortcuts', {
  label: 'Show shortcuts',
  defaultBindings: ['?'],
  protected: true,  // Users can add bindings, but can't remove this one
  handler: () => openShortcutsModal(),
})
```

Control display order within a group with `sortOrder` (lower values appear first; default `0`, ties broken by registration order):

```tsx
useAction('app:shortcuts', {
  label: 'Show shortcuts',
  sortOrder: 0,   // Appears first
  // ...
})
useAction('app:omnibar', {
  label: 'Command palette',
  sortOrder: 1,   // Appears second
  // ...
})
```

### Action Pairs

Collapse two inverse actions into a single compact row in `ShortcutsModal` with `useActionPair`:

```tsx
import { useActionPair } from 'use-kbd'

useActionPair('view:zoom', {
  label: 'Zoom in / out',
  group: 'View',
  actions: [
    { defaultBindings: ['='], handler: () => zoomIn() },
    { defaultBindings: ['-'], handler: () => zoomOut() },
  ],
})
```

Creates `view:zoom-a` and `view:zoom-b` actions, displayed as one row: `Zoom in / out    [=] / [-]`

### Action Triplets

Same pattern for three related actions with `useActionTriplet`:

```tsx
import { useActionTriplet } from 'use-kbd'

useActionTriplet('view:slice', {
  label: 'Slice along X / Y / Z',
  group: 'View',
  actions: [
    { defaultBindings: ['x'], handler: () => sliceX() },
    { defaultBindings: ['y'], handler: () => sliceY() },
    { defaultBindings: ['z'], handler: () => sliceZ() },
  ],
})
```

Creates `view:slice-a`, `-b`, `-c` actions, displayed as: `Slice along X / Y / Z    [X] / [Y] / [Z]`

### Sequences

Multi-key sequences like Vim's `g g` (go to top) are supported:

```tsx
useAction('nav:top', {
  label: 'Go to top',
  defaultBindings: ['g g'],  // Press g, then g again
  handler: () => scrollToTop(),
})
```

The `SequenceModal` shows available completions while typing a sequence.

### Digit Placeholders

Bindings can include digit placeholders for numeric arguments. Use `\d+` for one or more digits:

```tsx
useAction('nav:down-n', {
  label: 'Down N rows',
  defaultBindings: ['\\d+ j'],  // e.g., "5 j" moves down 5 rows
  handler: (e, captures) => {
    const n = captures?.[0] ?? 1
    moveDown(n)
  },
})
```

Use `\f` for float placeholders (integers or decimals):

```tsx
useAction('transform:scale', {
  label: 'Scale values by N',
  defaultBindings: ['o \\f'],  // e.g., "o 1.5" scales by 1.5
  handler: (e, captures) => {
    const factor = captures?.[0] ?? 1
    scaleBy(factor)
  },
})
```

When a user selects a placeholder action from the Omnibar or LookupModal without providing a number, a parameter entry prompt appears to collect the value.

### Modes

Modes are sticky shortcut scopes—enter a mode via a key sequence, then use short single-key bindings that only exist while the mode is active. Escape exits the mode.

```tsx
import { useMode, useAction, ModeIndicator } from 'use-kbd'

function Viewport() {
  const mode = useMode('viewport', {
    label: 'Pan & Zoom',
    color: '#4fc3f7',
    defaultBindings: ['g v'],
  })

  useAction('viewport:pan-left', {
    label: 'Pan left',
    mode: 'viewport',                // Only active when mode is active
    defaultBindings: ['h', 'left'],
    handler: () => panLeft(),
  })

  useAction('viewport:zoom-in', {
    label: 'Zoom in',
    mode: 'viewport',
    defaultBindings: ['='],
    handler: () => zoomIn(),
  })

  return <ModeIndicator position="bottom-left" />
}
```

**Key behaviors:**

- **Global passthrough** – Keys not bound in the mode pass through to global bindings (default: `passthrough: true`)
- **Mode shadows global** – If a mode action and a global action share a key, the mode action wins while active
- **Toggle** – The activation sequence also deactivates the mode (default: `toggle: true`)
- **Escape exits** – Pressing Escape deactivates the mode (default: `escapeExits: true`)
- **Omnibar integration** – Mode-scoped actions appear in the Omnibar with a mode badge; executing one auto-activates the mode
- **ShortcutsModal** – Mode actions appear in their own group with a colored left border

### Arrow Groups

Register four directional arrow-key actions as a compact group with `useArrowGroup`. They display as a single row in `ShortcutsModal`, and the modifier prefix can be edited as a unit (hold modifiers + press Enter or an arrow key to confirm):

```tsx
import { useArrowGroup } from 'use-kbd'

useArrowGroup('camera:pan', {
  label: 'Pan',
  group: 'Camera',
  mode: 'viewport',
  defaultModifiers: ['shift'],
  handlers: {
    left:  () => pan(-1, 0),
    right: () => pan(1, 0),
    up:    () => pan(0, -1),
    down:  () => pan(0, 1),
  },
  extraBindings: {                  // Optional non-arrow aliases
    left: ['h'], right: ['l'],
    up: ['k'], down: ['j'],
  },
})
```

This creates four actions (`camera:pan-left`, …, `camera:pan-down`), each bound to `shift+arrow{dir}` plus any extras. In `ShortcutsModal` they collapse into one row showing `⇧ + ← → ↑ ↓`.

### Key Aliases

For convenience, common key names have shorter aliases:

| Alias | Key |
|-------|-----|
| `left`, `right`, `up`, `down` | Arrow keys |
| `esc` | `escape` |
| `del` | `delete` |
| `return` | `enter` |
| `pgup`, `pgdn` | `pageup`, `pagedown` |

```tsx
useAction('nav:prev', {
  label: 'Previous item',
  defaultBindings: ['left', 'h'],  // 'left' = 'arrowleft'
  handler: () => selectPrev(),
})
```

### User Customization

Users can edit bindings in the `ShortcutsModal`. Changes persist to localStorage using the `storageKey` you provide.

#### Export/Import Bindings

Users can export their customized bindings as JSON and import them in another browser or device:

```tsx
<ShortcutsModal editable />  // Shows Export/Import buttons
```

The exported JSON contains:
- `version` – Library version for compatibility
- `overrides` – Custom key→action bindings
- `removedDefaults` – Default bindings the user removed

Programmatic access via the registry:

```tsx
const { registry } = useHotkeysContext()

// Export current customizations
const data = registry.exportBindings()

// Import (replaces current customizations)
registry.importBindings(data)
```

Customize the footer with `footerContent`:

```tsx
<ShortcutsModal
  editable
  footerContent={({ exportBindings, importBindings, resetBindings }) => (
    <div className="my-custom-footer">
      <button onClick={exportBindings}>Download</button>
      <button onClick={importBindings}>Upload</button>
    </div>
  )}
/>
```

Pass `footerContent={null}` to hide the footer entirely.

## Components <a id="components"></a>

### `<HotkeysProvider>`

Wrap your app to enable the hotkeys system:

```tsx
<HotkeysProvider config={{
  storageKey: 'use-kbd',      // localStorage key for user overrides (default)
  sequenceTimeout: Infinity,  // ms before sequence times out (default: no timeout)
  disableConflicts: false,    // Disable keys with multiple actions (default: false)
  enableOnTouch: false,       // Enable hotkeys on touch devices (default: false)
  builtinGroup: 'Meta',       // Group name for built-in actions (default: 'Meta')
  preload: 'idle',            // When the modals' code loads: 'idle' (default), 'intent' or 'none'; see below
  actions: {                  // Change or drop actions registered elsewhere, e.g. by libraries
    'file-tree:next-page': { defaultBindings: ['n'], group: 'Tree' },
    'file-tree:debug': false,
  },
}}>
  {children}
</HotkeysProvider>
```

Note: Modal/omnibar trigger bindings are configured via component props (`defaultBinding`), not provider config.

#### Modals load on demand <a id="lazy-modals"></a>

`<ShortcutsModal>`, `<Omnibar>` and `<LookupModal>` render a small shell where you put them, which registers the modal's hotkey and knows whether it's open. The rest of each modal (the list and binding editor, the search and results, the lookup) is a separate file of the ESM build, so your bundler keeps it out of your app's first chunk: about 60 KB minified (16 KB gzipped) for an app that renders all three. Each loads when its modal first opens, or earlier, per `preload`:

- `'idle'` (default): after the page's first paint, when the browser is idle, or earlier on intent.
- `'intent'`: when the user hovers or focuses the `<SpeedDial>`, or presses the first key of a modal's binding (e.g. ⌘, for ⌘K).
- `'none'`: when the modal first opens; it may take a moment to appear.

A modal opened before its code arrives shows its backdrop (the omnibar: its input, so the first keys typed aren't lost) until it does. `<Omnibar inline>` and a shortcuts modal left open (restored on reload) load at once. The CommonJS build (`require`) is still one file.

### `<ShortcutsModal>`

Displays all registered actions grouped by category. Users can click bindings to edit them on desktop.

```tsx
<ShortcutsModal
  editable                    // Enable editing, Export/Import buttons
  groups={{ nav: 'Navigation', edit: 'Editing' }}
  hint="Click any shortcut to customize"
/>
```

While it's open, the keys that scroll it (arrows, Page Up/Down, Home/End, Space) and Escape (which closes it) are its own: page hotkeys bound to them, like arrows that move a table's selection or an Escape that clears it, wait until it closes. Other hotkeys still run, so a user can press one they see listed.

### `<Omnibar>`

Command palette for searching and executing actions:

```tsx
<Omnibar
  placeholder="Type a command..."
  maxResults={10}
/>
```

⌘K (its binding; Ctrl+K off a Mac) opens and closes it, and Escape closes it. If a browser extension takes Escape first, as Vimium does in text fields, it blurs the input; the omnibar and `<LookupModal>` treat losing focus that way as Escape.

Give an action an `href` to enable ⌘Enter on macOS, Ctrl+Enter elsewhere, ⌘/Ctrl-click, and middle-click to open it in a new tab. Plain Enter or click runs its `handler`, or navigates to `href` when no handler is supplied. The selected link shows a new-tab hint. This includes remote endpoint links.

| Gesture (macOS) | Link action |
| --- | --- |
| Enter / click | Run the handler, or navigate in the current tab |
| ⌘Enter / ⌘click / middle-click | Open a background tab |
| ⌘⇧Enter / ⌘⇧click / ⇧middle-click | Open a tab and switch to it |
| ⇧Enter / ⇧click | Open a new browser window |

Use Ctrl instead of ⌘ on Windows/Linux. Modified clicks retain native browser behavior; keyboard execution requests the corresponding link gesture using an anchor with `rel="noopener"`. Browser preferences can override tab focus or window placement. These gestures don't invoke the action handler. The selected-link footer shows the keyboard variants; without an `href`, modified Enter still invokes the handler with its modifiers.

```tsx
useAction('page:peer', {
  label: 'This page on the other site',
  href: () => peerHref(location.href), // resolved again at execution time
  handler: () => navigate(peerHref(location.href)), // optional, e.g. client-side routing
})
```

Direct hotkeys keep running the handler; modifier-based new-tab navigation applies to palette execution. Without an `href`, modified Enter still runs the handler and preserves its native `KeyboardEvent`. Clicks are converted to a keyboard event carrying the click's modifiers. Custom palettes can pass native events to the headless `useOmnibar` API with `execute(actionId?, captures?, event?)`; omit the first two arguments to execute the selected row.

Link results use the same text color as commands, with a muted ↗ icon at the right edge. They stay neutral on hover, without an underline. Customize them with CSS:

```css
.kbd-omnibar {
  --kbd-omnibar-link-color: inherit; /* set to var(--kbd-link) for colored rows */
  --kbd-omnibar-link-indicator-color: var(--kbd-text-secondary);
}

/* Optional: hide the arrow while keeping link behavior and the footer hint. */
.kbd-omnibar-link-indicator { display: none; }
```

The general `--kbd-link` / `--kbd-link-hover` variables style prose links inside keyboard components; action rows use the separate controls above. Browser coverage in `site/e2e/omnibar-links.spec.ts` includes modifier and middle-click execution, actual new tabs, plain Enter navigation, event forwarding, and default and customized row styling. `site/e2e/omnibar-dispositions.spec.ts` covers the full gesture table, remote links, and URL-free actions. Run it with `pnpm -C site exec playwright test e2e/omnibar-dispositions.spec.ts --headed --workers 1` to additionally verify actual tab focus and distinct browser windows; headless runs check navigation and opener isolation.

#### Search, match context, and ranking

Queries match each action's `label`, `description`, `keywords`, `group`, and id. Results rank first by how they matched (`result.tier`), then by score:

1. **The label's words**: every query word starts a word of the label, in any order ("timber mass" finds "Mass Timber Bridge"). Word prefixes count, so a half-typed "mass tim" stays here.
2. **Words anywhere**: every query word starts a word of some field (label, `description`, `searchText`, keywords, group), e.g. "mass bridge" with "Bridge" in the label and "mass" in the text.
3. **Substrings**: every query word occurs in some field, some inside a word ("imber" in "Timber").
4. **Word initials**: the query spells the starts of a field's words, in order ("mtb" or "matib" finds "Mass Timber Bridge"). The id counts here and below.
5. **Scattered letters**: the query is a subsequence of a field ("mtbr"), so other abbreviations and typos still match. Each field is scored by its best alignment, so a contiguous "credits" later in a field beats a scattered c…r…e…d…i…t…s near its start.

Within a tier, whole words score above prefixes, a phrase ("mass timber" as written) above the same words in query order, which score above words out of order, and the label weighs most. Matches are highlighted (`mark.kbd-omnibar-match`) by the tier's kind of match: the words, the substrings, the initials, or the matched letters. Endpoint entries rank the same way, unless the endpoint keeps its own order (`sort: 'none'`).

For long body text (a slide's or page's content), use `searchText`. It's searched but never displayed as-is, and matched strictly: every query term must occur as a substring, never as a scattered subsequence. When a result's label doesn't explain its match (its best match is elsewhere, or the label holds only some of the words), the default row adds a dimmed second line with a highlighted snippet of the matching `searchText`, `description`, or keyword:

```tsx
useAction(`slide:${slide.id}`, {
  label: `${i + 1}. ${slide.title}`,
  searchText: slide.text,          // "…the bill net of credits was $41k…"
  handler: () => goTo(i),
})
useAction('control:net-of-credits', {
  label: 'GCS bill: net of credits',
  priority: 1,                     // rank controls above slide jumps
  handler: showNetOfCredits,
})
```

`priority` (default 0) is added to the match score, within its tier: a boosted action never outranks a better kind of match (scattered letters stay below words). Match scores run from about 10 to a few hundred (more for longer queries, and for words matching in several fields), so 1–5 breaks ties between similar matches, while 1000 ranks an action above every unboosted match in its tier.

Each result's `matches` lists every matched field (`{ field, text, ranges, score }`, best first). `snippet(text, ranges, { radius, ellipsis })` cuts a window around the best range and re-bases the ranges onto it, and `<Highlight text ranges />` renders them. To customize a row while keeping the default input, list, and keyboard handling, pass `renderResult` (and `renderRemoteResult` for endpoint results) to `<Omnibar>`:

```tsx
<Omnibar
  renderResult={(result, { selected, query }) => {
    const best = result.matches[0]
    return <>
      <Highlight text={result.action.label} ranges={result.labelMatches} />
      {best?.field === 'searchText' && <small>{snippet(best.text, best.ranges).text}</small>}
    </>
  }}
/>
```

The [slide search demo] (`site/src/routes/SlideSearchDemo.tsx`) shows `searchText`, `priority` and `renderResult`; `site/e2e/match-context.spec.ts` covers matching, `matches`, `snippet`, `priority`, and both the default and `renderResult` rows; `site/e2e/literal-first.spec.ts` covers the tiers. For a fully custom palette, use the headless `useOmnibar` hook (example in its doc comment), which returns `results` (with `matches`), the selection, and `execute` / `close`.

#### Result details: snippets <a id="result-details"></a>

Each row's second line shows where the query hit. For a local action, that's a snippet of the field that matched (above). Endpoint entries can carry a `snippet` from whatever searched them: a full-text index, a server, a vector search. Then the endpoint can return pages whose titles don't contain the query, and users see why they matched:

```tsx
useOmnibarEndpoint('docs', {
  fetch: async (query, signal) => ({
    entries: (await searchDocs(query, signal)).map(page => ({
      id: page.url,
      label: page.title,
      href: page.url,
      // An engine's `<mark>`ed excerpts → text + highlight ranges, one per matching section
      snippet: page.sections.map(s => ({ heading: s.heading, ...markedSnippet(s.excerpt) })),
    })),
  }),
  sort: 'none', // keep the engine's ranking
})
```

- `snippet` is a string, `{ text, ranges?, heading? }`, or a list of them. Without `ranges`, the query's words are highlighted (`termRanges(text, query)`), e.g. for vector-search hits.
- `markedSnippet(html, { tag })` turns an engine's excerpt into `{ text, ranges }`: Pagefind's `excerpt` (`<mark>`), Algolia's `_snippetResult` (`tag: 'em'`). It decodes entities and drops other tags, without parsing HTML.
- By default a row shows its entry's first snippet, cut to a window around the match, up to 2 lines.
- `renderDetails` (local actions) and `renderRemoteDetails` (endpoint entries) replace just that line, keeping the rest of the row. Compose `<EntrySnippet>`, `<ResultSnippet>` (a local match) or `<ResultContext>` (several hits under headings), or return `null` for no line:

```tsx
<Omnibar
  renderRemoteDetails={(r, { query }) => <ResultContext hits={entrySnippets(r.entry.snippet, query)} />}
  renderDetails={r => r.bindings.length ? `Shortcut: ${r.bindings.map(formatBinding).join(', ')}` : null}
/>
```

The [search box demo] searches a stand-in docs index ("api keys"); [`?details=context`][details demo] shows the two hooks above. `site/e2e/result-details.spec.ts` covers both, plus `markedSnippet`, `termRanges` and `entrySnippets`.

#### Preview pane <a id="preview-pane"></a>

`renderPreview` adds a pane beside the results showing the selected one, with more context than a row has room for, like Raycast's or Alfred's. It's called with the selection, local or endpoint (`{ type: 'local' | 'remote', result }`), and the query. `<ResultPreview>` is a reference implementation: the title, group, URL, description, an action's bindings, and up to 5 hits with wider context (an entry's `snippet`s under their headings, or an action's matching text and keywords):

```tsx
<Omnibar renderPreview={(selected, { query }) => <ResultPreview selected={selected} query={query} />} />

// Or your own, e.g. ResultPreview plus a page's metadata
<Omnibar renderPreview={(selected, { query }) => <>
  <ResultPreview selected={selected} query={query} max={3} />
  {selected.type === 'remote' && <PageMeta url={selected.result.entry.href} />}
</>} />
```

- The pane is shown while there are results; when `renderPreview` returns `null` it stays, empty, so the list doesn't change width as the selection moves.
- A modal palette with a preview widens to 860px (`--kbd-omnibar-preview-max-width`). Below 560px of palette width, the pane stacks under the results (a container query, so it applies to a narrow `inline` dropdown too). It's hidden on touch-only devices, where nothing moves the selection.
- An `inline` palette's dropdown is as wide as its input (at least 320px). For room beside the results, widen `.kbd-omnibar-dropdown`, e.g. position it against your nav instead of the box: `nav { position: relative } nav .kbd-omnibar-with-preview { position: static }`.
- Custom palettes get the same selection as `selected` (from `useOmnibar`, or `<Omnibar>`'s render props).

A new query selects its first result, whichever endpoint answers first: until the user moves the selection, results arriving for the same query (an endpoint answering, another page loading) select the first result again. Once they've arrowed to a result, later results keep the selection on it. [`?preview`][preview demo] adds the pane to the search box demo; `site/e2e/result-preview.spec.ts` covers it.

#### Site search: `use-kbd/search` <a id="site-search"></a>

An optional entry point, `use-kbd/search`, searches a site's text in the browser. It has no dependencies, and apps that don't import it don't download it. Each function returns an endpoint config for `useOmnibarEndpoint` (or documents for one):

```tsx
import { createSearchIndex, markdownSections, pageTextEndpoint } from 'use-kbd/search'
import guide from './guide.md?raw'

// Every section of a Markdown doc, linking to its heading
useOmnibarEndpoint('guide', useMemo(() => createSearchIndex(markdownSections(guide, { url: '/guide' }), { group: 'Guide' }), []))

// The current page's text: picking a hit scrolls to it and highlights it. `root` (default: `document.body`) is an
// element, held in state by a callback ref (`<main ref={setMain}>`), or a selector.
const [main, setMain] = useState<HTMLElement | null>(null)
useOmnibarEndpoint('page', useMemo(() => pageTextEndpoint({ root: main }), [main]))
```

- **`createSearchIndex(docs, options?)`** indexes `{ id, title, url, text, description?, group? }` documents. A document matches when every word of the query starts a word of its title or text ("arrow gro" finds "Arrow Groups"), or when the query abbreviates its title ("ag"). Rarer words weigh more, and title hits more than text hits; the endpoint keeps that order (`sort: 'none'`). Results carry their best passages (blank-line-separated) as `snippet`s, so rows and `<ResultPreview>` show where the words hit. `index.search(query)` returns the ranked hits directly. It suits a docs site's sections, or a few thousand short documents; for more, or for static sites, use an engine with a chunked index (e.g. Pagefind) from an async endpoint.
- **`markdownSections(md, { url, group? })`** splits Markdown into one document per heading, as plain text, with `url#anchor` URLs: an explicit `<a id>` in the heading, else GitHub's anchor (so a README's sections link to its headings on GitHub). Each one's `description` is its parent headings. Run it on a `?raw` import, or at build time (writing JSON) for large docs.
- **`pageTextEndpoint({ root?, ignore?, … })`** searches the page's rendered text at query time (no index to keep current): each paragraph, list item, cell or heading containing the query's words is a result, labeled by the heading above it, in page order (group "On this page"). Picking one scrolls to it and highlights the words (the CSS Custom Highlight API's `::highlight(kbd-search-hit)`, colored by `--kbd-search-hit-bg`) until the next click or key press. The omnibar's own text is skipped, as is anything under `[data-kbd-search-ignore]`.

The [site search demo] searches use-kbd's README this way, plus its own page, with a preview pane. `site/e2e/site-search.spec.ts` covers it.

#### Search engines: Pagefind, Algolia, vector search <a id="search-engines"></a>

For larger sites, an async endpoint calls a search engine and maps its results to entries; the rows and preview pane work the same. Keep the engine's ranking with `sort: 'none'`; queries are already debounced.

**[Pagefind]** indexes a static site's built HTML into a bundle loaded in chunks, on demand. Run it after your build (`npx pagefind --site dist`, which writes `dist/pagefind/`); there's no bundle under a dev server, so the endpoint finds nothing there (`vite build && npx pagefind --site dist && vite preview` to try it). One entry per page, with its matching sections (split at headings with `id`s) as snippets:

```tsx
const PAGEFIND = '/pagefind/pagefind.js'
interface Pagefind {
  search(query: string): Promise<{ results: Array<{ data(): Promise<PagefindPage> }> }>
}
interface PagefindPage {
  url: string
  meta: { title: string }
  sub_results: Array<{ title: string; url: string; excerpt: string }>
}

useOmnibarEndpoint('pagefind', useMemo(() => ({
  fetch: async (query, _signal, { offset, limit }) => {
    const pagefind: Pagefind = await import(/* @vite-ignore */ PAGEFIND)
    const { results } = await pagefind.search(query)
    const pages = await Promise.all(results.slice(offset, offset + limit).map(r => r.data()))
    return {
      entries: pages.map(page => ({
        id: page.url,
        label: page.meta.title,
        href: page.url,
        snippet: page.sub_results.map(s => ({ heading: s.title, ...markedSnippet(s.excerpt) })),
      })),
      total: results.length,
    }
  },
  group: 'Docs',
  sort: 'none',
  pagination: 'scroll',
  pageSize: 8,
}), []))
```

For one entry per section instead, linking to its anchor, `flatMap` the `sub_results` (`href: s.url`).

**[Algolia]**, with its search-only client; its snippets mark hits with `<em>`:

```tsx
import { liteClient } from 'algoliasearch/lite'

const algolia = liteClient(APP_ID, SEARCH_ONLY_API_KEY)
interface Hit { objectID: string; title: string; url: string; _snippetResult?: { content?: { value: string } } }

useOmnibarEndpoint('algolia', useMemo(() => ({
  fetch: async (query, _signal, { offset, limit }) => {
    const { results } = await algolia.search({
      requests: [{ indexName: 'docs', query, hitsPerPage: limit, page: offset / limit, attributesToSnippet: ['content:30'] }],
    })
    const { hits, page, nbPages } = results[0] as { hits: Hit[]; page: number; nbPages: number }
    return {
      entries: hits.map(h => ({
        id: h.objectID,
        label: h.title,
        href: h.url,
        snippet: h._snippetResult?.content && markedSnippet(h._snippetResult.content.value, { tag: 'em' }),
      })),
      hasMore: page + 1 < nbPages,
    }
  },
  group: 'Docs',
  sort: 'none',
  pagination: 'scroll',
}), []))
```

**Vector (semantic) search**, from your server: it returns the matching chunks' text, with no highlights, so rows highlight the query's words (`termRanges`). Wait for a few characters, since short queries embed poorly:

```tsx
useOmnibarEndpoint('semantic', useMemo(() => ({
  fetch: async (query, signal) => {
    const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal })
    const chunks: Array<{ title: string; url: string; text: string }> = await res.json()
    return { entries: chunks.map((c, i) => ({ id: `${c.url}#${i}`, label: c.title, href: c.url, snippet: c.text })) }
  },
  group: 'Related',
  minQueryLength: 3,
  sort: 'none',
}), []))
```

#### Search box and custom palettes <a id="custom-palettes"></a>

**A search box in the page.** `<Omnibar inline />` renders the palette in the page flow, e.g. in a top nav, instead of as a modal ([search box demo]). The input is always visible, and results drop down below it while it's active. ⌘K, `SpeedDial` and `SearchTrigger` focus it, and ⌘K again, Escape, running a result, or clicking elsewhere hands the keyboard back to the page. Mount it instead of the modal `<Omnibar>`, not alongside it.

```tsx
<nav>
  <Logo />
  <Omnibar inline placeholder="Search…" />
</nav>
```

**Your own palette UI, e.g. [cmdk] or shadcn's `Command`.** Pass `<Omnibar>` a render function. It keeps the use-kbd side (⌘K, ranking, endpoints, recents, running the chosen action, Escape) and hands you `query` / `setQuery`, `results`, `remoteResults`, `selected`, `execute`, `close` and `inputRef`. Turn off cmdk's own filtering, since use-kbd has already ranked the results ([cmdk demo], source: [`CmdkPalette.tsx`]):

```tsx
<Omnibar>
  {({ query, setQuery, results, execute, close, inputRef }) => (
    <div className="backdrop" onClick={e => e.target === e.currentTarget && close()}>
      <Command shouldFilter={false} loop>
        <Command.Input ref={inputRef} value={query} onValueChange={setQuery} />
        <Command.List>
          {results.map(r => (
            <Command.Item key={r.id} value={r.id} onSelect={() => execute(r.id)}>
              {r.action.label}
            </Command.Item>
          ))}
        </Command.List>
      </Command>
    </div>
  )}
</Omnibar>
```

The render function is called only while the palette is open, unless `inline` is set; then check `isOpen`. `site/e2e/search-box.spec.ts` and `site/e2e/cmdk.spec.ts` cover both.

### `<LookupModal>`

Browse and filter shortcuts by typing key sequences. Press `⌘⇧K` (default) to open. Supports parameter entry for actions with [digit placeholders](#digit-placeholders)—type digits before selecting an action to use them as the value.

```tsx
<LookupModal defaultBinding="mod+shift+k" />
```

Open programmatically with pre-filled keys via context:

```tsx
const { openLookup } = useHotkeysContext()

// Open with "g" already typed (shows all "g ..." sequences)
openLookup([{ key: 'g', modifiers: { ctrl: false, alt: false, shift: false, meta: false } }])
```

### `<SequenceModal>`

Shows pending keys and available completions during sequence input. No props needed—it reads from context.

```tsx
<SequenceModal />
```

### `<ModeIndicator>`

Fixed-position pill showing the active mode. Automatically hides when no mode is active.

```tsx
<ModeIndicator position="bottom-right" />  {/* or: bottom-left, top-right, top-left */}
```

In the same corner as a [`<SpeedDial>`](#speeddial), it sits beside the dial instead of under it (see [Staying out of the way](#staying-out-of-the-way)).

### `<SpeedDial>`

Floating action button (FAB) with expandable secondary actions. Opens the omnibar by default, with optional extra actions.

```tsx
<SpeedDial
  actions={[
    { key: 'github', label: 'GitHub', icon: <GitHubIcon />, href: 'https://github.com/...' },
    { key: 'theme', actionId: 'global:theme', icon: <ThemeIcon />, keepOpen: true },
  ]}
/>
```

An action runs its `onClick`, follows its `href`, or runs a registered action by id (`actionId`, through `executeAction`), taking that action's label unless it has its own. Prefer `actionId` to dispatching an action's key: hotkeys are off on touch screens (without `enableOnTouch`), so a synthetic keydown there does nothing. An `href` on another origin opens in a new tab; a relative or same-origin one opens in place (`external` overrides either).

A built-in Shortcuts button, which opens the shortcuts modal, comes first (`showShortcuts={false}` removes it). To put it elsewhere, or give it its own label or icon, add an action with its key, `_kbd_shortcuts`, where it should go: `{ key: '_kbd_shortcuts', label: 'Keyboard shortcuts', icon: <KeyboardIcon /> }`. It still opens the modal and shows the modal's hotkey.

Tooltips show the hotkey of the action a button runs: an `actionId`'s, the omnibar's on the primary button, the shortcuts modal's on Shortcuts, e.g. "Count (=)". So labels needn't spell out their keys.

Render one dial for the app, and let pages add their own actions while they're mounted with `useSpeedDialActions(actions)`, rather than wrapping the dial to pass them in:

```tsx
function CanvasPage() {
  useSpeedDialActions([
    { key: 'undo', actionId: 'canvas:undo', icon: <UndoIcon />, keepOpen: true },
    { key: 'clear', actionId: 'canvas:clear', icon: <ClearIcon /> },
  ])
  // …
}
```

They go after the Shortcuts button and before the dial's own `actions`, in the order their components first added them, and leave with the component. Each render passes the current actions (labels, icons, handlers), so the dial re-renders with the component. Of actions sharing a `key`, the dial keeps the first. Every mounted `SpeedDial` shows them.

A mouse over the dial opens it until the mouse leaves. Its chevron, or a long-press of its primary button on a touch screen, opens it until it's closed (clicking the chevron of a hover-opened dial pins it open). Escape, with focus in the dial, or a pointer down outside it closes it.

For a keyboard and a screen reader it's a menu button, as MUI's speed dial is. The chevron (or, tucked, the tab) has `aria-haspopup="menu"`, `aria-expanded` and `aria-controls`, and the actions are a vertical `role="menu"` of `menuitem`s, which are out of the Tab order (find them in tests with `getByRole('menuitem', { name })`). Enter or Space on the chevron opens it and focuses the first item. Arrow keys move along the dial: toward the end it opens to (up from a bottom corner, down from a top one) goes outward, and past the chevron opens the menu; the other way comes back. Home and End go to the menu's ends, Escape closes it and focuses the chevron, and Tab leaves it. Keyboard focus shows a button's tooltip, as a mouse's hover does. Running an action closes it too (`closeOnAction`, default true), except an action marked `keepOpen`, for one used several times in a row like a theme cycler. A dial closed with the mouse still over it stays closed until the mouse leaves.

It sits in the bottom right by default; `position` picks another corner and its offsets from those edges (default 20), e.g. `position={{ top: 20, left: 20 }}`. In a top corner it opens downward.

The reader can move it out of their way (`movable`, default true). Dragged by its primary button, chevron or tab, past 8px (a long press on a touch screen opens the menu instead), it snaps to the corner of the screen's quarter it's let go in, keeping its offsets; the release doesn't click. Shift+arrow keys on those buttons move it a corner at a time. "Hide button", last in its menu, tucks it into its tab; "Show button" in the tab's menu, or dragging the tab, brings it back. `onAction` reports them as `_hide` and `_show`, and `hideLabel` and `showLabel` rename them, e.g. when the app has its own item that reads alike ("Show button text"). The reader's corner becomes the dial's home, which [staying out of the way](#staying-out-of-the-way) moves it from and back to. Both choices persist in `localStorage` under `storageKey` (default `'use-kbd-speed-dial'`; `null` keeps them for the page's life), and putting it back in the app's corner forgets that one. Give each app on an origin its own `storageKey` if they place the dial differently.

It reports what happens in it, and can let the app hold its state ([speed dial demo]):
- `onOpenChange(open, reason)`: each time it would open or close, with why: `'chevron'`, `'long-press'`, `'hover'`, `'action'`, `'outside'`, `'escape'`, `'tab'` (its tucked form's tab) or `'keyboard'` (an arrow key past the chevron).
- `onAction(key, event)`: each action run, the built-in Shortcuts one (`_kbd_shortcuts`) included.
- `open`: set it to hold the dial's state in the app. The dial then only asks to change, via `onOpenChange`. An `open` it didn't ask for stays until it's closed, as if pinned. `defaultOpen` sets the initial state when the dial holds its own.

#### Staying out of the way

The dial keeps clear of what shares its corner ([speed dial demo]):
- **Clearance variables.** It publishes its footprint on `:root` as `--speed-dial-clear-bottom` and `--speed-dial-clear-right` (or `-top` / `-left`, for its corner): its offset, size and safe-area inset, plus 8px. Lift what shares the corner with them, e.g. `.maplibregl-ctrl-bottom-right { margin-bottom: var(--speed-dial-clear-bottom, 0px) }`. They describe the full button even while it's tucked, so layout built on them never makes it tuck.
- **Tucking.** While an element to avoid overlaps it, it slides off its screen edge and leaves a tab: a small handle (`tabHandle`: `'pill'`, `'caret'` or `'dots'`) with a 44px tap target. Clicking the tab opens the menu, search first. It comes back when nothing overlaps it. Register elements with `useSpeedDialAvoid(ref)`, the `data-speed-dial-avoid` attribute (for DOM not rendered through React), or `avoid` selectors (for third-party widgets: `avoid={['.maplibregl-ctrl-bottom-right']}`). `useSpeedDialHidden(active)` tucks it for other reasons (a drawing mode, fullscreen). `:root`'s `data-speed-dial-form` is `fab` or `tab`, and its `data-speed-dial-corner` is e.g. `bottom-right`. The tab is a transparent 44px `button.kbd-speed-dial-tab`.
- **Moving.** An element registered with the `'move'` policy sends the dial to the nearest corner clear of everything it avoids, instead of tucking it: `useSpeedDialAvoid(ref, 'move')`, `data-speed-dial-avoid="move"`, or `avoid={[{ selector, policy: 'move' }]}`. It slides there (without sliding, under reduced motion), keeps its offsets, and comes back when nothing overlaps it at home. If no corner is clear, it tucks at home, as it does while anything that tucks it overlaps it there. A corner holding something it should never cover (a header's links, say) is clear unless that thing is registered too: register it, and the dial won't go there. The clearance variables and `data-speed-dial-corner` follow it to its new corner.
- **`<ModeIndicator>`.** In the dial's corner, it sits beside the dial, using these variables.
- **Resting as a tab.** For full-screen apps (maps, canvases), where a corner FAB always covers something, `rest="tab"` makes the tab its resting form: mid-edge on `position`'s side (`tabAt` sets its default height, a fraction of the screen's, default 0.5). Tapping it opens the menu, search first, as a drawer beside it: toward the middle of the screen, clear of its tap target, centered on it and kept on screen, its items sliding out from the edge. The reader drags it along its edge or to the other one, where it lands at the pointer's height (letting go within 4% of the app's height snaps there), or moves it with Shift+arrow keys (up and down a tenth of the screen, left and right between edges). The spot persists under `storageKey`, and putting it back at the app's forgets it. With no FAB, there's no "Hide button", no clearance variables, and nothing to avoid; `:root`'s `data-speed-dial-edge` is `left` or `right`, in place of `data-speed-dial-corner`.

```tsx
function ColorPanel() {
  const ref = useRef<HTMLDivElement>(null)
  useSpeedDialAvoid(ref)  // on a phone, where it reaches the corner, the dial tucks while it's open
  return <div ref={ref} className="color-panel">…</div>
}
```

Each button has a tooltip: its label, and the hotkey of the action it runs (`div.kbd-speed-dial-tooltip`, with `.kbd-speed-dial-tooltip-label` and `kbd.kbd-speed-dial-tooltip-kbd`). It sits beside the button, toward the middle of the screen (left of a dial in a right corner), so it needs no positioning library. A mouse's hover or keyboard focus shows it; a tap shows none. `--kbd-speed-dial-tooltip-bg` and `--kbd-speed-dial-tooltip-color` color it. It's visual only: a button's label is its accessible name, and its hotkey its accessible description. No button has a native `title`.

Pass `TooltipRenderer` (`{ title, label, binding, anchor }`; `title` is `label` with `binding` in parentheses) to replace the built-in tooltip with your own, e.g. a `@floating-ui/react` tooltip placed `'left'` of `anchor` (the site's [`SpeedDialTooltip`], which `/speed-dial` offers). It mounts once per hovered (or keyboard-focused) button, so a renderer may keep the first `anchor` it gets, as `useFloating({ elements: { reference } })` does. Its props follow the button: a click that changes its label (a theme cycler's, the chevron's) changes the open tooltip too.

The dial's mechanics are `SpeedDialCore`'s, which doesn't need a `HotkeysProvider`: it takes a `primary` action (`{ label, icon, onClick, binding? }`) and `actions` with their labels and hotkeys (`binding`) resolved. `SpeedDial` is `SpeedDialCore` with use-kbd filled in: the omnibar as `primary`, the Shortcuts button, `actionId`, and the modals' preloading. The `.kbd-speed-dial*` classes are the same for both.

## Styling <a id="styling"></a>

Import the default styles:

```tsx
import 'use-kbd/styles.css'
```

Customize with CSS variables:

```css
.kbd-modal,
.kbd-omnibar,
.kbd-sequence {
  --kbd-bg: #1f2937;
  --kbd-text: #f3f4f6;
  --kbd-border: #4b5563;
  --kbd-accent: #3b82f6;
  --kbd-kbd-bg: #374151;
}
```

Dark mode is automatically applied via `[data-theme="dark"]` or `.dark` selectors.

The speed dial has its own: `--kbd-speed-dial-size` (and `-size-sm`, for the chevron and actions), `--kbd-speed-dial-gap`, `--kbd-speed-dial-primary-bg` and `-primary-color` (its primary button's, the badge chevron's and the tab's fill and icon; default `--kbd-bg` and `--kbd-text`), `--kbd-speed-dial-border`, its buttons' outline (#d1d5db; in dark mode #6b7280, 3:1 or more against a dark page, which the fill may match), `--kbd-speed-dial-grip`, the fill of the tab's pill handle (default `--kbd-text-secondary`), which is the only way back to a dial the reader hid, and `--kbd-speed-dial-tooltip-bg` and `-tooltip-color`, the built-in tooltip's (default `--kbd-bg` and `--kbd-text`).

The dial's rules are one class each (`.kbd-speed-dial-primary`, `-chevron`, `-action`, `-tab`), so an app can restyle them simply, but app-wide `button` rules outrank them too: a themed `:root[data-theme="dark"] button { background: … }` repaints the dial's fills and the tab's transparent 44px square, and makes its button items differ from its link items. Leave the dial out of such rules: `button:not(.kbd-speed-dial *)`.

## Mobile Support <a id="mobile"></a>

While keyboard shortcuts are primarily a desktop feature, use-kbd provides solid mobile UX out of the box. **[Try the demos on your phone →][kbd.rbw.sh]**

**What works on mobile:**

- **Omnibar search** – Tap the search icon or `⌘K` badge to open, then search and execute actions
- **LookupModal** – Browse shortcuts by typing on the virtual keyboard
- **ShortcutsModal** – View all available shortcuts (editing disabled since there's no physical keyboard)
- **Back button/swipe** – Native gesture closes modals
- **Responsive layouts** – All components adapt to small screens

**Demo-specific features:**

- [Table demo][table-demo] – Tap search icon in the floating controls to open omnibar
- [Canvas demo][canvas-demo] – Touch-to-draw support alongside keyboard shortcuts

[table-demo]: https://kbd.rbw.sh/table
[canvas-demo]: https://kbd.rbw.sh/canvas

For apps that want keyboard shortcuts on desktop but still need the omnibar/search on mobile, this covers the common case without extra configuration.

## Patterns <a id="patterns"></a>

### ActionLink

Make navigation links discoverable in the omnibar by registering them as actions. Here's a reference implementation for react-router:

```tsx
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMaybeHotkeysContext } from 'use-kbd'

interface ActionLinkProps {
  to: string
  label?: string
  group?: string
  keywords?: string[]
  defaultBinding?: string
  children: React.ReactNode
}

export function ActionLink({
  to,
  label,
  group = 'Navigation',
  keywords,
  defaultBinding,
  children,
}: ActionLinkProps) {
  const ctx = useMaybeHotkeysContext()
  const navigate = useNavigate()
  const location = useLocation()

  const isActive = location.pathname === to
  const effectiveLabel = label ?? (typeof children === 'string' ? children : to)
  const actionId = `nav:${to}`

  // Use ref to avoid re-registration on navigate change
  const navigateRef = useRef(navigate)
  navigateRef.current = navigate

  useEffect(() => {
    if (!ctx?.registry) return

    ctx.registry.register(actionId, {
      label: effectiveLabel,
      group,
      keywords,
      defaultBindings: defaultBinding ? [defaultBinding] : [],
      handler: () => navigateRef.current(to),
      enabled: !isActive,  // Hide from omnibar when on current page
    })

    return () => ctx.registry.unregister(actionId)
  }, [ctx?.registry, actionId, effectiveLabel, group, keywords, defaultBinding, isActive, to])

  return <Link to={to}>{children}</Link>
}
```

Usage:
```tsx
<ActionLink to="/docs" keywords={['help', 'guide']}>Documentation</ActionLink>
<ActionLink to="/settings" defaultBinding="g s">Settings</ActionLink>
```

Adapt for Next.js, TanStack Router, or other routers by swapping the router hooks.

### Host toggle (`g d`)

Apps with prod and dev deployments can register "this page on the other host" with one hook ([host toggle demo]):

```tsx
import { useHostToggle } from 'use-kbd'

useHostToggle({ prod: 'example.com', dev: 'dev.example.com' })
// or, with options:
useHostToggle(hosts, { group: 'Environment', labels: { prod: 'production', dev: 'development' } })
// or as a component: <HostToggle hosts={hosts} group="Environment" />
```

- **Target**: from `dev` or a local server, prod; from anywhere else, dev. Path, query and hash carry over (`otherHostUrl`), over `https:`, without the port. Local servers are hostnames without a dot (`localhost`, a tailnet machine like `m3`), `*.localhost`, and loopback or private IPs (`isLocalHost`); pass `local` in `hosts` to change that (`local: []` sends them to dev).
- **Label**: `This page on prod: example.com/scans?d=…`, following the URL, including `history.replaceState` writes no router sees (`useLocationHref`).
- **Binding** `g d`; it has an `href`, so ⌘↵ in the omnibar opens it in a new tab.
- **Search**: "domain", "host", "env", "deployment", "staging", "prod", "dev", … (`HOST_TOGGLE_KEYWORDS`) and both hostnames.
- `hosts` null or undefined registers nothing, e.g. when the dev host comes from an unset env var.

`useLocationHref()` and `urlLabel(href, max)` are exported for related actions (e.g. "this page on a sibling deployment").

### URL parameters (with use-prms)

In apps that use [use-prms], `HotkeysProvider` registers a built-in "URL parameters" action (in the built-in group, no default binding), with no wiring and no dependency: it reads use-prms' reflection handle (`globalThis[Symbol.for('use-prms.reflection')]`) when one is loaded, and registers nothing otherwise ([URL params demo]).

- **The modal** lists each param the page reads: its label, `key=value`, what the value means (use-prms' `describe.values` labels), and its description. Absent params show their default, muted; a stale or malformed value shows what it normalizes to. Keys nothing reads are listed under "Unrecognized", and each row can copy its `key=value`. It follows the URL while open.
- **The omnibar** finds params by key, label, value or value label ("rows", "v=l", "line chart"); picking one opens the modal at its row.
- Query and hash params are both listed (hash ones only when some param uses the hash).
- A library's params (use-prms ≥ 0.6, `owner: 'file-tree'`) list in their own group ("file-tree parameters"), and a key read by two owners says so under its row.
- Turn it off with `<HotkeysProvider config={{ urlParams: false }}>`, or open it from your own UI with `executeAction(ACTION_URL_PARAMS)`.

Describe params in use-prms to make the rows useful:

```tsx
useUrlState('p', codeParam('flows', { flows: 'f', hourly: 'h' }), {
  describe: { label: 'Plot', description: 'Which plot the page shows', values: { f: 'NYC-wide CBD flows', h: 'Persons entering by hour' } },
})
```

### Actions from libraries <a id="library-actions"></a>

A library's components can register actions too (a file tree's "next page", a treemap's "zoom out"), inside whatever app mounts them. Pass `owner` ([library actions demo]):

```tsx
useAction('file-tree:next-page', {
  owner: 'file-tree',
  label: 'Next page',
  defaultBindings: ['n'],
  handler: nextPage,
})
```

- **Its defaults give way to the app's.** A default binding of an owned action is dropped when it collides (same key, or one a prefix of the other) with an app action's binding, or any binding a user set, in the same mode scope. A library can't take, or disable, a key the app uses. Two libraries colliding is a conflict, as two app actions are.
- **The app can change them** with `HotkeysProvider`'s `config.actions`, by id: `defaultBindings`, `label`, `group` and other display fields replace the library's (users' own changes still apply on top), and `false` drops an action.
- **No provider needed.** Without a `HotkeysProvider`, owned actions register nothing, so a library doesn't force use-kbd on apps. The app's own `useAction` still throws there, to catch a missing provider.
- **Grouping.** Without a `group`, owned actions list under their owner in the shortcuts modal and omnibar. Conflict tooltips name the owner ("Next page · file-tree").
- **Ids.** Prefix them with the library's name. One id registered by two owners logs a warning; a component mounted twice may register the same ids, and the latest enabled registration runs (set `enabled` to pick which), while unmounting one leaves the other's.

## Low-Level Hooks <a id="hooks"></a>

For advanced use cases, the underlying hooks are also exported:

### `useHotkeys(keymap, handlers, options?)`

Register shortcuts directly without the provider:

```tsx
useHotkeys(
  { 't': 'setTemp', 'mod+s': 'save' },
  { setTemp: () => setMetric('temp'), save: handleSave }
)
```

### `useRecordHotkey(options?)`

Capture key combinations from user input:

```tsx
const { isRecording, startRecording, display } = useRecordHotkey({
  onCapture: (sequence, display) => saveBinding(display.id),
})
```

### `useParamEntry(options)`

Manage parameter entry state for actions with [digit placeholders](#digit-placeholders). Used internally by `Omnibar` and `LookupModal`; useful for custom UIs:

```tsx
const paramEntry = useParamEntry({
  onSubmit: (actionId, captures) => executeAction(actionId, captures),
  onCancel: () => inputRef.current?.focus(),
})

// Start entry when user selects an action with placeholders
paramEntry.startParamEntry({ id: 'nav:down-n', label: 'Down N rows' })

// Render: paramEntry.isEnteringParam, paramEntry.paramInputRef,
//         paramEntry.paramValue, paramEntry.handleParamKeyDown
```

### `useMode(id, config)`

Register a keyboard mode. See [Modes](#modes) for details.

```tsx
const mode = useMode('edit', {
  label: 'Edit Mode',
  color: '#ff9800',
  defaultBindings: ['g e'],
})
// mode.active, mode.activate(), mode.deactivate(), mode.toggle()
```

### `useArrowGroup(id, config)`

Register four directional arrow actions as a group. See [Arrow Groups](#arrow-groups) for details.

```tsx
useArrowGroup('nav:scroll', {
  label: 'Scroll',
  defaultModifiers: [],
  handlers: {
    left:  () => scrollLeft(),
    right: () => scrollRight(),
    up:    () => scrollUp(),
    down:  () => scrollDown(),
  },
})
```

### `useOmnibarEndpoint(id, config)`

Add custom result sources to the Omnibar (e.g., search APIs, in-memory data):

```tsx
useOmnibarEndpoint('search', {
  group: 'Search Results',
  priority: 50,
  minQueryLength: 2,
  fetch: async (query, signal) => {
    const results = await searchAPI(query, { signal })
    return { entries: results.map(r => ({ id: r.id, label: r.title, handler: () => navigate(r.url) })) }
  },
})
```

Sync endpoints skip debouncing for instant results:

```tsx
useOmnibarEndpoint('filters', {
  group: 'Quick Filters',
  filter: (query) => ({
    entries: allFilters
      .filter(f => f.label.toLowerCase().includes(query.toLowerCase()))
      .map(f => ({ id: f.id, label: f.label, handler: f.apply })),
  }),
})
```

### `useActionPair(id, config)`

Register two inverse actions as a compact pair. See [Action Pairs](#action-pairs).

### `useActionTriplet(id, config)`

Register three related actions as a compact triplet. See [Action Triplets](#action-triplets).

### `useEditableHotkeys(defaults, handlers, options?)`

Wraps `useHotkeys` with localStorage persistence and conflict detection.

## Debugging <a id="debugging"></a>

use-kbd uses the [`debug`] package for internal logging, controlled via `localStorage.debug`. Zero output by default—no config needed in downstream apps.

**Enable in browser devtools:**

```js
localStorage.debug = 'use-kbd:*'  // All namespaces
location.reload()
```

**Available namespaces:**

| Namespace | What it logs |
|-----------|-------------|
| `use-kbd:hotkeys` | Key matching, execution, sequence state |
| `use-kbd:recording` | Recording start/cancel/submit, hash cycling |
| `use-kbd:registry` | Action register/unregister, binding changes, keymap recomputation |
| `use-kbd:modes` | Mode activate/deactivate, effective keymap |

Filter to a single namespace for focused debugging:

```js
localStorage.debug = 'use-kbd:hotkeys'  // Only key handling
```

[`debug`]: https://www.npmjs.com/package/debug

[Superhuman]: https://superhuman.com
[Vimium]: https://github.com/philc/vimium

## License <a id="license"></a>

MIT
