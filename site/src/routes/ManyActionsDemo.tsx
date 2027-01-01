/**
 * Test-only demo page with many registered actions for testing infinite scroll.
 * Not linked from navigation — accessed directly via /many-actions.
 *
 * Also used by an e2e that verifies registering an action doesn't re-render
 * unrelated action registrants: each DummyAction records its commit count under
 * `window.__renders[id]`, and the "Register extra action" button mounts one more
 * registrant (a registry version bump). Existing registrants must not re-render.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { KbdOmnibar, ShortcutsModal, useAction, useActionPair, useActionTriplet, useArrowGroup, useHotkeysContext, useOmnibarEndpoint, useRowSelection } from 'use-kbd'

declare global {
  interface Window {
    __renders?: Record<string, number>
  }
}

function recordRender(id: string) {
  const renders = window.__renders ?? (window.__renders = {})
  renders[id] = (renders[id] ?? 0) + 1
}

function DummyAction({ id, label, group }: { id: string; label: string; group: string }) {
  useAction(id, {
    label,
    group,
    handler: () => {},
  })
  // Count commits per action id (runs after every render that commits).
  useEffect(() => { recordRender(id) })
  return null
}

/**
 * Consumes the full hotkeys context, so it re-renders on every registry version
 * bump. The e2e uses its commit count as a deterministic "the version-bump
 * re-render has flushed" signal before asserting the pure registrants above did
 * NOT re-render.
 */
function DisplayProbe() {
  const ctx = useHotkeysContext()
  useEffect(() => { recordRender('__display') })
  return <span data-testid="action-count" hidden>{ctx.registry.actions.size}</span>
}

/** Button that mounts/unmounts an extra registrant, exercising register churn. */
function RegisterExtraToggle() {
  const [mounted, setMounted] = useState(false)
  return (
    <>
      <button id="register-extra" onClick={() => setMounted(m => !m)}>
        {mounted ? 'Unregister extra action' : 'Register extra action'}
      </button>
      {mounted && <DummyAction id="extra-action" label="Extra" group="Tools" />}
    </>
  )
}

/**
 * An arrow group plus a regular action that collides with its Up (`arrowup`),
 * so the arrow-group binding chip is flagged as conflicting. Used by the e2e
 * that checks the conflict-detail tooltip works on the arrow-group render path.
 * Gated behind `?arrowConflict` so it doesn't perturb the other /many-actions tests.
 */
function ArrowGroupConflictProbe() {
  useArrowGroup('probe:pan', {
    label: 'Pan',
    group: 'Probe',
    defaultModifiers: [],
    handlers: { left: () => {}, right: () => {}, up: () => {}, down: () => {} },
  })
  useAction('probe:clash-up', {
    label: 'Clashing up',
    group: 'Probe',
    defaultBindings: ['arrowup'],
    handler: () => {},
  })
  return null
}

/**
 * A single action bound to `y`, for the e2e that checks a matched keystroke
 * doesn't fan out a re-render to display consumers (the DisplayProbe above).
 * Gated behind `?keyProbe`.
 */
function KeystrokeProbe() {
  useAction('probe:key', {
    label: 'Probe key',
    group: 'Probe',
    defaultBindings: ['y'],
    handler: () => {},
  })
  // Two-key sequence: pressing `g` enters sequence mode (pendingKeys changes),
  // exercising the sequence-state-context split.
  useAction('probe:seq', {
    label: 'Probe sequence',
    group: 'Probe',
    defaultBindings: ['g y'],
    handler: () => {},
  })
  return null
}

/**
 * An action registered disabled whose `enabled` then flips via re-render (no
 * re-registration) — like jc-taxes' "Previous year" before the URL year
 * resolves. The omnibar must reflect the live state. Gated behind `?enabledProbe`.
 */
function EnabledFlipProbe() {
  const [on, setOn] = useState(false)
  useAction('probe:flip', {
    label: 'Flippable probe',
    group: 'Probe',
    enabled: on,
    handler: () => {},
  })
  return (
    <button data-testid="enabled-flip" onClick={() => setOn(v => !v)}>
      Flippable probe: {on ? 'enabled' : 'disabled'}
    </button>
  )
}

/**
 * Pairs / triplets whose members have their own labels: ShortcutsModal shows
 * one collapsed row with the group label; the omnibar shows each member's own
 * label (not "Previous / Next year b"). Gated behind `?pairProbe`.
 */
function PairLabelsProbe() {
  useActionPair('probe:year', {
    label: 'Previous / Next year',
    group: 'Probe',
    actions: [
      { label: 'Previous year', defaultBindings: ['['], handler: () => {} },
      { label: 'Next year', defaultBindings: [']'], handler: () => {} },
    ],
  })
  useActionTriplet('probe:quality', {
    label: 'Low / Mid / High quality',
    group: 'Probe',
    actions: [
      { label: 'Low quality', defaultBindings: ['alt+1'], handler: () => {} },
      { label: 'Mid quality', defaultBindings: ['alt+2'], handler: () => {} },
      { label: 'High quality', defaultBindings: ['alt+3'], handler: () => {} },
    ],
  })
  // Manual registration of a pair, passing the group label via `actionPair`
  useAction('probe:size-a', {
    label: 'Shrink',
    group: 'Probe',
    defaultBindings: ['alt+-'],
    handler: () => {},
    actionPair: { pairId: 'probe:size', index: 0, label: 'Shrink / Grow' },
  })
  useAction('probe:size-b', {
    label: 'Grow',
    group: 'Probe',
    defaultBindings: ['alt+='],
    handler: () => {},
    actionPair: { pairId: 'probe:size', index: 1, label: 'Shrink / Grow' },
  })
  return null
}

/**
 * Endpoints for the `sort` option, modelled on nj-crashes' road search: the
 * server ranks "ROUTE 501" (alias "Kennedy Blvd", many crashes) above "Kennedy
 * St", but the fuzzy score prefers the label match. Gated behind `?sortProbe`.
 */
const RANKED_ROADS = [
  { id: 'r501', label: 'ROUTE 501', keywords: ['Kennedy Blvd'] },
  { id: 'kst', label: 'Kennedy St' },
]
function EndpointSortProbe() {
  const [picked, setPicked] = useState<string | null>(null)
  const entries = useCallback((group: string) => RANKED_ROADS.map(r => ({
    ...r,
    group,
    handler: () => setPicked(`${group}: ${r.label}`),
  })), [])
  useOmnibarEndpoint('probe-ranked', useMemo(() => ({
    group: 'Ranked',
    sort: 'none' as const,
    minQueryLength: 1,
    filter: () => ({ entries: entries('Ranked') }),
  }), [entries]))
  useOmnibarEndpoint('probe-scored', useMemo(() => ({
    group: 'Scored',
    minQueryLength: 1,
    filter: () => ({ entries: entries('Scored') }),
  }), [entries]))
  useOmnibarEndpoint('probe-top', useMemo(() => ({
    group: 'Top',
    priority: 10,
    minQueryLength: 1,
    filter: () => ({ entries: [{ id: 'top', label: 'Kennedy (top)', group: 'Top', handler: () => setPicked('Top: Kennedy (top)') }] }),
  }), []))
  return <p>Picked: <span data-testid="picked">{picked ?? '—'}</span></p>
}

/**
 * An endpoint answering after another, and ranking above it, as in jc-taxes'
 * address search: "Addresses" (fetched, priority 110) lands above "Parcels"
 * (filtered in the page, priority 100), which answered first. Gated behind
 * `?lateProbe`.
 */
const LATE_PARCELS = ['LIBERTY AVE 638-678', 'LIBERTY AVE 680-700']
function LateEndpointProbe() {
  const [picked, setPicked] = useState<string | null>(null)
  useOmnibarEndpoint('probe-parcels', useMemo(() => ({
    group: 'Parcels',
    priority: 100,
    sort: 'none' as const,
    minQueryLength: 1,
    filter: () => ({
      entries: LATE_PARCELS.map(label => ({ id: `parcel-${label}`, label, group: 'Parcels', handler: () => setPicked(`Parcels: ${label}`) })),
    }),
  }), []))
  useOmnibarEndpoint('probe-addresses', useMemo(() => ({
    group: 'Addresses',
    priority: 110,
    minQueryLength: 1,
    fetch: async () => {
      await new Promise(r => setTimeout(r, 400))
      return { entries: [{ id: 'address-638', label: '638 LIBERTY AVE.', group: 'Addresses', handler: () => setPicked('Addresses: 638 LIBERTY AVE.') }] }
    },
  }), []))
  return <p>Picked: <span data-testid="late-picked">{picked ?? '—'}</span></p>
}

/**
 * `useRowSelection.setKeys`: select / deselect keys whether or not they're in
 * `rows`. Buttons drive each scenario; the resolved selection is shown sorted.
 * Gated behind `?selProbe`.
 */
const SEL_ROWS = ['a', 'b', 'c', 'd']
function RowSelectionSetKeysProbe() {
  const [withX, setWithX] = useState(false)
  const rows = useMemo(() => (withX ? ['x', ...SEL_ROWS] : SEL_ROWS), [withX])
  const sel = useRowSelection(rows, r => r)
  const btn = (testid: string, label: string, onClick: () => void) =>
    <button data-testid={testid} onClick={onClick}>{label}</button>
  return (
    <div data-testid="sel-probe">
      {btn('sel-range-ac', 'Range a..c', () => { sel.select(rows.indexOf('a')); sel.extendTo(rows.indexOf('c')) })}
      {btn('sel-add-xy', 'setKeys([x, y], true)', () => sel.setKeys(['x', 'y'], true))}
      {btn('sel-add-z', 'setKeys([z], true)', () => sel.setKeys(['z'], true))}
      {btn('sel-del-bz', 'setKeys([b, z], false)', () => sel.setKeys(['b', 'z'], false))}
      {btn('sel-add-none', 'setKeys([], true)', () => sel.setKeys([], true))}
      {btn('sel-show-x', 'Include x in rows', () => setWithX(true))}
      <p>
        Selected: <span data-testid="sel">{[...sel.selected].sort().join(',')}</span>
        {' · '}count <span data-testid="sel-count">{sel.count}</span>
        {' · '}cursor <span data-testid="sel-cursor">{sel.cursor}</span>
      </p>
      <ul>
        {rows.map((r, i) => <li key={r} data-testid={`sel-row-${r}`} {...sel.rowProps(i)}>{r}</li>)}
      </ul>
    </div>
  )
}

const GROUPS = ['Navigation', 'Editing', 'View', 'Tools']

export function ManyActionsDemo() {
  const params = new URLSearchParams(window.location.search)
  const count = Number(params.get('n') || '50')
  const showArrowConflict = params.has('arrowConflict')
  const showKeyProbe = params.has('keyProbe')
  const showEnabledProbe = params.has('enabledProbe')
  const showPairProbe = params.has('pairProbe')
  const showSortProbe = params.has('sortProbe')
  const showSelProbe = params.has('selProbe')
  const showLateProbe = params.has('lateProbe')
  const actions = Array.from({ length: count }, (_, i) => ({
    id: `test-action-${i}`,
    label: `Action ${i + 1}`,
    group: GROUPS[i % GROUPS.length],
  }))

  return (
    <div id="demo">
      <h1>Many Actions Demo ({count})</h1>
      <p>Press <kbd>?</kbd> for shortcuts, <kbd>⌘K</kbd> for omnibar.</p>
      <RegisterExtraToggle />
      <DisplayProbe />
      {showArrowConflict && <ArrowGroupConflictProbe />}
      {showKeyProbe && <KeystrokeProbe />}
      {showEnabledProbe && <EnabledFlipProbe />}
      {showPairProbe && <PairLabelsProbe />}
      {showSortProbe && <EndpointSortProbe />}
      {showLateProbe && <LateEndpointProbe />}
      {showSelProbe && <RowSelectionSetKeysProbe />}
      {actions.map(a => <DummyAction key={a.id} {...a} />)}
      <ShortcutsModal />
      <KbdOmnibar />
    </div>
  )
}
