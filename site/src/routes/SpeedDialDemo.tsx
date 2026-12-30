import { useState } from 'react'
import { MdAdd, MdArrowDownward, MdRestartAlt } from 'react-icons/md'
import { useAction } from 'use-kbd'
import type { SpeedDialAction, SpeedDialOpenReason } from 'use-kbd'
import { FloatingControls } from '../components/FloatingControls'

/**
 * The speed dial's events (`onOpenChange`, `onAction`), closing once an action
 * runs (`closeOnAction`, `keepOpen`), and an app holding its `open` state.
 */
export function SpeedDialDemo() {
  const [events, setEvents] = useState<string[]>([])
  const [count, setCount] = useState(0)
  const [closeOnAction, setCloseOnAction] = useState(true)
  const [controlled, setControlled] = useState(false)
  const [grant, setGrant] = useState(true)
  const [open, setOpen] = useState(false)

  // "Count" is a registered action (in the omnibar, bound to `=`); the dial's button runs it by id
  useAction('demo:count', {
    label: 'Count',
    group: 'Speed dial demo',
    defaultBindings: ['='],
    handler: () => setCount(c => c + 1),
  })

  const log = (event: string) => setEvents(es => [...es, event])
  const onOpenChange = (next: boolean, reason: SpeedDialOpenReason) => {
    log(`${next ? 'open' : 'close'} (${reason})`)
    if (controlled && grant) setOpen(next)
  }

  const actions: SpeedDialAction[] = [
    { key: 'count', actionId: 'demo:count', icon: <MdAdd />, keepOpen: true },
    { key: 'reset', label: 'Reset the count', icon: <MdRestartAlt />, onClick: () => setCount(0) },
    { key: 'bottom', label: 'Jump to the bottom', icon: <MdArrowDownward />, href: '#bottom', external: false },
  ]

  return (
    <div style={{ padding: 24, maxWidth: 760 }}>
      <h1>Speed dial events</h1>
      <p>
        The speed dial (bottom right) reports each time it opens or closes, and why (<code>onOpenChange</code>), and each action run in it (<code>onAction</code>):
      </p>
      <ul>
        <li>Hovering opens it until the mouse leaves; its chevron, or a long-press of its search button on a phone, opens it until it's closed. Escape (with focus in it) or a click elsewhere closes it.</li>
        <li>Running an action closes it (<code>closeOnAction</code>), except “Count” and the theme cycler, which are used several times in a row (<code>keepOpen</code>).</li>
        <li>“Count” and the theme cycler run registered actions (<code>actionId</code>), as their hotkeys (<kbd>=</kbd>, <kbd>⇧T</kbd>) do, and they work on phones too, where hotkeys are off.</li>
        <li>Held by the app (<code>open</code>), it only asks to open or close; here the app grants those requests, or ignores them.</li>
      </ul>
      <p>
        <label style={{ marginRight: 12 }}><input type="checkbox" checked={closeOnAction} onChange={e => setCloseOnAction(e.target.checked)} /> <code>closeOnAction</code></label>
        <label style={{ marginRight: 12 }}><input type="checkbox" checked={controlled} onChange={e => setControlled(e.target.checked)} /> The app holds <code>open</code></label>
        {controlled && <>
          <label style={{ marginRight: 12 }}><input type="checkbox" checked={grant} onChange={e => setGrant(e.target.checked)} /> and grants its requests</label>
          <button onClick={() => setOpen(o => !o)}>{open ? 'Close' : 'Open'} it</button>
        </>}
      </p>
      <p>Count: <span data-testid="count">{count}</span></p>
      <h2>Events <button onClick={() => setEvents([])}>Clear</button></h2>
      <ol data-testid="events">
        {events.map((event, i) => <li key={i}>{event}</li>)}
      </ol>
      <p id="bottom" style={{ marginTop: '150vh' }}>The bottom of the page.</p>
      <FloatingControls
        actions={actions}
        closeOnAction={closeOnAction}
        onOpenChange={onOpenChange}
        onAction={key => log(`action: ${key}`)}
        {...controlled && { open }}
      />
    </div>
  )
}
