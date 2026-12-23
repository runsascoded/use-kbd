import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ACTION_URL_PARAMS, ShortcutsModal, useAction, useActions, useHotkeysContext } from 'use-kbd'
import { intParam, stringParam, useUrlState } from 'use-prms'

/** The stand-in library's name: its actions' and params' `owner`. */
const OWNER = 'demo-lib'

interface PagerProps {
  name: string
  /** URL key of its position */
  urlKey: string
  /** Whether its actions are enabled */
  active?: boolean
  /** Whether it also reads `?q=` */
  readsQ?: boolean
}

/**
 * A stand-in for a library component (file-tree's pager, say): it registers
 * its actions with `owner`, keeps its position in the URL, and works the same
 * with or without a `HotkeysProvider` above it.
 */
export function Pager({ name, urlKey, active = true, readsQ = false }: PagerProps) {
  const [i, setI] = useUrlState(urlKey, intParam(0), { owner: OWNER, describe: { label: `Pager ${name} item` } })
  useActions({
    'demo-lib:next': { owner: OWNER, label: 'Next item', defaultBindings: ['n'], enabled: active, handler: () => setI(i + 1) },
    'demo-lib:prev': { owner: OWNER, label: 'Previous item', defaultBindings: ['p'], enabled: active, handler: () => setI(Math.max(0, i - 1)) },
    'demo-lib:reset': { owner: OWNER, label: 'Reset', defaultBindings: ['r'], enabled: active, handler: () => setI(0) },
    'demo-lib:debug': { owner: OWNER, label: 'Log pager state', handler: () => console.log(name, i) },
  })
  return (
    <div className="pager" data-pager={name} data-active={active || undefined} style={{ border: '1px solid var(--border-color, #8884)', padding: 8, margin: '8px 0', opacity: active ? 1 : 0.6 }}>
      Pager <b>{name}</b>: item <span data-testid={`item-${name}`}>{i}</span>
      {readsQ && <LibraryFilter />}
    </div>
  )
}

/** The library also reading `?q=`, which the app reads too: a conflict use-prms reports. */
function LibraryFilter() {
  const [q] = useUrlState('q', stringParam(''), { owner: OWNER, describe: { label: 'Pager filter' } })
  return <> · filter <code>{q || '(none)'}</code></>
}

/** A pager rendered into its own React root: no `HotkeysProvider` above it. */
function ProviderlessPager() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // A fresh container per mount: StrictMode mounts twice, and the first root
    // unmounts later (not during React's render)
    const container = ref.current!.appendChild(document.createElement('div'))
    const root = createRoot(container)
    root.render(<Pager name="island" urlKey="k" />)
    return () => { setTimeout(() => { root.unmount(); container.remove() }) }
  }, [])
  return <div ref={ref} data-testid="island" />
}

/**
 * Libraries' actions inside an app: `owner`, defaults that yield to the app's,
 * app-level patches (`HotkeysProvider`'s `config.actions`, set in `App.tsx`),
 * a component mounted twice, and no provider.
 */
export function LibraryActionsDemo() {
  const ctx = useHotkeysContext()
  const [notes, setNotes] = useState(0)
  const [second, setSecond] = useState(false)
  const [activePager, setActivePager] = useState<'A' | 'B'>('B')
  const [readsQ, setReadsQ] = useState(false)
  const [island, setIsland] = useState(false)
  const [collide, setCollide] = useState(false)
  const [q, setQ] = useUrlState('q', stringParam(''), { describe: { label: 'Search' } })

  useAction('app:new-note', { label: 'New note', group: 'Notes', defaultBindings: ['n'], handler: () => setNotes(n => n + 1) })

  return (
    <div style={{ padding: 24, maxWidth: 760 }}>
      <h1>Libraries' actions</h1>
      <p>
        The pagers below stand in for a library's component. Their actions pass <code>owner: '{OWNER}'</code>, so:
      </p>
      <ul>
        <li>Its <kbd>n</kbd> (“Next item”) gives way to the app's <kbd>n</kbd> (“New note”): a library's default never takes a key the app uses. <kbd>p</kbd> is free, so it works.</li>
        <li>The app changed its “Reset” to <kbd>⇧R</kbd> and dropped “Log pager state” (<code>config.actions</code> in <code>App.tsx</code>).</li>
        <li>Ungrouped, its actions list under “{OWNER}” in the shortcuts modal (<kbd>?</kbd>), and its params under “{OWNER} parameters” in <button onClick={() => ctx.executeAction(ACTION_URL_PARAMS)}>URL parameters</button>.</li>
        <li>Mounted twice, the latest enabled pager runs; unmounting one leaves the other's actions in place.</li>
        <li>Without a <code>HotkeysProvider</code>, it renders and registers nothing, where an app's <code>useAction</code> throws.</li>
      </ul>
      <p>Notes: <span data-testid="notes">{notes}</span></p>
      <p>
        <label style={{ marginRight: 12 }}><input type="checkbox" checked={second} onChange={e => setSecond(e.target.checked)} /> Mount a second pager</label>
        {second && (['A', 'B'] as const).map(p => (
          <label key={p} style={{ marginRight: 8 }}><input type="radio" name="active" checked={activePager === p} onChange={() => setActivePager(p)} /> {p} active</label>
        ))}
      </p>
      <Pager name="A" urlKey="i" active={!second || activePager === 'A'} readsQ={readsQ} />
      {second && <Pager name="B" urlKey="j" active={activePager === 'B'} />}
      <p>
        <label style={{ marginRight: 12 }}><input type="checkbox" checked={readsQ} onChange={e => setReadsQ(e.target.checked)} /> The library also reads <code>?q=</code></label>
        App search (<code>?q=</code>): <input value={q} onChange={e => setQ(e.target.value)} style={{ width: 100 }} />
      </p>
      <p>
        <label style={{ marginRight: 12 }}><input type="checkbox" checked={island} onChange={e => setIsland(e.target.checked)} /> Render a pager with no provider</label>
        <label><input type="checkbox" checked={collide} onChange={e => setCollide(e.target.checked)} /> The app also registers <code>demo-lib:prev</code> (logs a warning)</label>
      </p>
      {island && <ProviderlessPager />}
      {collide && <AppPrev />}
      <ShortcutsModal editable />
    </div>
  )
}

/** An app action reusing the library's id: the registry warns about it. */
function AppPrev() {
  useAction('demo-lib:prev', { label: 'App: previous', handler: () => {} })
  return null
}
