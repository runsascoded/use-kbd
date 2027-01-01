import { useRef, useState } from 'react'
import { MdAdd, MdArrowDownward, MdKeyboard, MdRestartAlt } from 'react-icons/md'
import { ShortcutsModal, SPEED_DIAL_AVOID_ATTR, useAction, useSpeedDialAvoid, useSpeedDialHidden } from 'use-kbd'
import type { SpeedDialAction, SpeedDialAvoidPolicy, SpeedDialCorner, SpeedDialOpenReason, SpeedDialProps, SpeedDialTabHandle } from 'use-kbd'

type CornerWidget = 'none' | 'lifted' | 'avoided' | 'moved'

const POSITIONS: Record<SpeedDialCorner, SpeedDialProps['position']> = {
  'bottom-right': undefined,
  'bottom-left': { bottom: 20, left: 20 },
  'top-right': { top: 20, right: 20 },
  'top-left': { top: 20, left: 20 },
}

/** A panel across the bottom of the screen, like a plot's color editor on a phone; it keeps the dial clear */
function BottomPanel({ policy, onClose }: { policy: SpeedDialAvoidPolicy; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useSpeedDialAvoid(ref, policy)
  const [hue, setHue] = useState(200)
  return (
    <div ref={ref} className="demo-bottom-panel" data-testid="panel">
      <label>
        Hue <input type="range" min={0} max={360} value={hue} onChange={e => setHue(+e.target.value)} data-testid="hue" />
      </label>
      <span className="demo-swatch" style={{ background: `hsl(${hue} 70% 50%)` }} />
      <button onClick={onClose}>Close the panel</button>
    </div>
  )
}

/** Plain DOM (not React's) that marks itself with `data-speed-dial-avoid` */
function addBanner() {
  const el = document.createElement('div')
  el.className = 'demo-banner'
  el.setAttribute(SPEED_DIAL_AVOID_ATTR, '')
  el.textContent = 'A banner added without React (data-speed-dial-avoid). Click to remove it.'
  el.addEventListener('click', () => el.remove())
  document.body.append(el)
}
import { FloatingControls } from '../components/FloatingControls'
import { SpeedDialTooltip } from '../components/SpeedDialTooltip'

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
  const [panel, setPanel] = useState(false)
  const [panelPolicy, setPanelPolicy] = useState<SpeedDialAvoidPolicy>('tuck')
  const [home, setHome] = useState<SpeedDialCorner>('bottom-right')
  const [hidden, setHidden] = useState(false)
  const [widget, setWidget] = useState<CornerWidget>('none')
  const [tabHandle, setTabHandle] = useState<SpeedDialTabHandle>('pill')
  const [chevronMode, setChevronMode] = useState<NonNullable<SpeedDialProps['chevronMode']>>('separate')
  const [movable, setMovable] = useState(true)
  const [hideLabel, setHideLabel] = useState('')
  const [showLabel, setShowLabel] = useState('')
  const [tooltips, setTooltips] = useState<'built-in' | 'custom'>('built-in')
  const [rest, setRest] = useState<'fab' | 'tab'>('fab')
  const [ownShortcuts, setOwnShortcuts] = useState(false)
  useSpeedDialHidden(hidden)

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
    { key: 'bottom', label: 'Jump to the bottom', icon: <MdArrowDownward />, href: '#bottom' },
    // The built-in Shortcuts button, placed here, with its own label and icon
    ...ownShortcuts ? [{ key: '_kbd_shortcuts', label: 'Keyboard shortcuts', icon: <MdKeyboard data-testid="own-shortcuts-icon" /> }] : [],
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
        <label style={{ marginRight: 12 }}><input type="checkbox" checked={ownShortcuts} onChange={e => setOwnShortcuts(e.target.checked)} /> The Shortcuts button goes after the page's actions, as “Keyboard shortcuts” with its own icon (<code>_kbd_shortcuts</code>)</label>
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
      <h2>Staying out of the way</h2>
      <p>
        While something it should keep clear of overlaps it, the dial tucks into a tab at the screen edge; tapping the tab opens its menu, search first. Or, for things registered to move it (<code>'move'</code>), it goes to the nearest corner clear of everything it avoids, and tucks only if none is. It comes back when nothing overlaps it.
      </p>
      <p>
        <button onClick={() => setPanel(p => !p)}>{panel ? 'Close' : 'Open'} the panel</button> (<code>useSpeedDialAvoid</code>), which{' '}
        <select value={panelPolicy} onChange={e => setPanelPolicy(e.target.value as SpeedDialAvoidPolicy)} data-testid="panel-policy">
          <option value="tuck">tucks it</option>
          <option value="move">moves it</option>
        </select>{' '}
        <button onClick={addBanner}>Add a banner</button> (plain DOM, <code>data-speed-dial-avoid</code>){' '}
        <label><input type="checkbox" checked={hidden} onChange={e => setHidden(e.target.checked)} /> Hide it (<code>useSpeedDialHidden</code>)</label>
      </p>
      <p>
        <label style={{ marginRight: 12 }}>A corner widget:{' '}
          <select value={widget} onChange={e => setWidget(e.target.value as CornerWidget)} data-testid="widget">
            <option value="none">none</option>
            <option value="lifted">lifted by the clearance variables</option>
            <option value="avoided">in the corner; the dial tucks (avoid)</option>
            <option value="moved">in the corner; the dial moves (avoid, move)</option>
          </select>
        </label>
        <label style={{ marginRight: 12 }}>It rests as:{' '}
          <select value={rest} onChange={e => setRest(e.target.value as typeof rest)} data-testid="rest">
            <option value="fab">a FAB in its corner</option>
            <option value="tab">a tab at mid-edge (rest="tab")</option>
          </select>
        </label>
        <label style={{ marginRight: 12 }}>The dial's corner:{' '}
          <select value={home} onChange={e => setHome(e.target.value as SpeedDialCorner)} data-testid="home">
            <option value="bottom-right">bottom right</option>
            <option value="bottom-left">bottom left</option>
            <option value="top-right">top right</option>
            <option value="top-left">top left</option>
          </select>
        </label>
        <label style={{ marginRight: 12 }}>The tab's handle:{' '}
          <select value={tabHandle} onChange={e => setTabHandle(e.target.value as SpeedDialTabHandle)} data-testid="tab-handle">
            <option value="pill">pill</option>
            <option value="caret">caret</option>
            <option value="dots">dots</option>
          </select>
        </label>
        <label style={{ marginRight: 12 }}>The chevron:{' '}
          <select value={chevronMode} onChange={e => setChevronMode(e.target.value as typeof chevronMode)} data-testid="chevron-mode">
            <option value="separate">separate</option>
            <option value="badge">badge</option>
            <option value="none">none</option>
          </select>
        </label>
        <label><input type="checkbox" checked={movable} onChange={e => setMovable(e.target.checked)} /> The reader can drag it to another corner (<code>movable</code>)</label>
      </p>
      <p>
        <label style={{ marginRight: 12 }}>Its Hide item (<code>hideLabel</code>):{' '}
          <input value={hideLabel} placeholder="Hide button" onChange={e => setHideLabel(e.target.value)} />
        </label>
        <label style={{ marginRight: 12 }}>Its Show item (<code>showLabel</code>):{' '}
          <input value={showLabel} placeholder="Show button" onChange={e => setShowLabel(e.target.value)} />
        </label>
        <label>Its tooltips:{' '}
          <select value={tooltips} onChange={e => setTooltips(e.target.value as typeof tooltips)} data-testid="tooltips">
            <option value="built-in">built-in</option>
            <option value="custom">custom (TooltipRenderer, floating-ui)</option>
          </select>
        </label>
      </p>
      <p id="bottom" style={{ marginTop: '150vh' }}>The bottom of the page.</p>
      {panel && <BottomPanel policy={panelPolicy} onClose={() => setPanel(false)} />}
      {widget !== 'none' && <div className={`demo-corner-widget demo-corner-widget-${widget === 'moved' ? 'avoided' : widget}`} data-testid="corner-widget">Corner widget</div>}
      <FloatingControls
        actions={actions}
        closeOnAction={closeOnAction}
        onOpenChange={onOpenChange}
        onAction={key => log(`action: ${key}`)}
        avoid={widget === 'avoided' ? ['.demo-corner-widget'] : widget === 'moved' ? [{ selector: '.demo-corner-widget', policy: 'move' }] : undefined}
        position={POSITIONS[home]}
        tabHandle={tabHandle}
        chevronMode={chevronMode}
        movable={movable}
        hideLabel={hideLabel || undefined}
        showLabel={showLabel || undefined}
        TooltipRenderer={tooltips === 'custom' ? SpeedDialTooltip : undefined}
        rest={rest}
        {...controlled && { open }}
      />
      <ShortcutsModal />
    </div>
  )
}
