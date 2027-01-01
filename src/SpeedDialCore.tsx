/**
 * The speed dial's mechanics, free of use-kbd's hotkey context: a primary
 * button, a chevron, a menu of actions, clearance variables, tucking into an
 * edge tab, and moving to a clear corner. use-kbd's `SpeedDial` fills in
 * search, Shortcuts and `actionId`.
 */
import { type ComponentType, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { SPEED_DIAL_CORNERS, type SpeedDialAvoid, type SpeedDialCorner, type ViewportBox, useSpeedDialPlacement } from './speedDialAvoid'

export interface SpeedDialTooltipProps {
  /** Tooltip text: `label`, then `binding` in parentheses if there is one */
  title: string
  /** What the button does */
  label: string
  /** The hotkey of the action it runs, for display (e.g. "⇧T"), if bound */
  binding?: string
  /** The anchor element to position relative to */
  anchor: HTMLElement
}

/** Why the dial opened or closed (`SpeedDialProps.onOpenChange`) */
export type SpeedDialOpenReason =
  /** The chevron (or badge) was clicked */
  | 'chevron'
  /** The primary button was long-pressed */
  | 'long-press'
  /** A mouse entered or left the dial */
  | 'hover'
  /** An action ran (`closeOnAction`) */
  | 'action'
  /** A pointer went down outside the dial */
  | 'outside'
  /** Escape, with focus in the dial */
  | 'escape'
  /** The tab (its tucked form) was clicked */
  | 'tab'
  /** An arrow key moved focus past the chevron (or the tab) into the menu */
  | 'keyboard'

/** What the tucked dial's tab shows at the screen edge (its tap target is larger) */
export type SpeedDialTabHandle = 'pill' | 'caret' | 'dots'

/** A button in the dial's menu */
export interface SpeedDialCoreAction {
  /** Unique key: for React, and `onAction` */
  key: string
  /** Accessible label, and its tooltip */
  label: string
  /** Icon element */
  icon: ReactNode
  /** Click handler */
  onClick?: () => void
  /** Link href (renders as <a> instead of <button>) */
  href?: string
  /** Open the link in a new tab (default: whether `href` is on another origin) */
  external?: boolean
  /** Stay open after this action runs, whatever `closeOnAction` says: for an
   *  action used several times in a row, like a theme cycler */
  keepOpen?: boolean
  /** Its hotkey, for display in its tooltip (e.g. "⇧T") */
  binding?: string
}

/** The primary button: what the dial is for. Tucked, it leads the menu. */
export interface SpeedDialPrimary {
  /** Its key in the tucked menu, for `onAction` (default '_primary') */
  key?: string
  /** Accessible label, and its tooltip */
  label: string
  /** Icon element */
  icon: ReactNode
  /** Click handler */
  onClick: () => void
  /** Its hotkey, for display in its tooltip */
  binding?: string
}

export interface SpeedDialCoreProps {
  /** The primary button */
  primary: SpeedDialPrimary
  /** The menu's buttons, nearest the FAB first */
  actions?: SpeedDialCoreAction[]
  /** Its corner (`top` or `bottom`, `left` or `right`; default bottom right)
   *  and offsets from those edges (default 20). Moved to another corner (an
   *  element to avoid with the `'move'` policy), it keeps the same offsets. */
  position?: { top?: number; bottom?: number; left?: number; right?: number }
  /** Duration in ms for long-press to toggle sticky (default: 400) */
  longPressDuration?: number
  /** Custom CSS class for the container */
  className?: string
  /**
   * How to display the expand/collapse chevron:
   * - 'separate' (default): standalone button above the primary button
   * - 'badge': small overlapping badge on the primary button's top edge
   * - 'none': no chevron; expand via hover/long-press only
   */
  chevronMode?: 'separate' | 'badge' | 'none'
  /** A tooltip renderer for the dial's buttons, in place of its built-in
   *  tooltip (which sits beside the button, toward the middle of the screen).
   *  Renders a positioned overlay anchored to the hovered button.
   *  Recommended placement: opposite the SD's viewport edge (typically 'left').
   *  The dial manages hover detection. It mounts once per hovered button:
   *  moving straight from one button into the next mounts a fresh renderer
   *  with the new `anchor`, so a renderer may keep its first one (as
   *  `@floating-ui/react`'s `useFloating({ elements: { reference } })` does). */
  TooltipRenderer?: ComponentType<SpeedDialTooltipProps>
  /** Whether the dial is expanded. Set it to control the dial; leave it unset
   *  (and use `defaultOpen`) to let it keep its own state. Controlled, the
   *  dial only asks to change, via `onOpenChange`; an `open` it didn't ask for
   *  stays until closed, as if pinned with the chevron. */
  open?: boolean
  /** Uncontrolled: whether it starts expanded (default false) */
  defaultOpen?: boolean
  /** Called whenever the dial would open or close, with why. Uncontrolled, it
   *  has already changed; controlled, it's the app's to change. */
  onOpenChange?: (open: boolean, reason: SpeedDialOpenReason) => void
  /** Collapse once an action runs (default true). An action's own `keepOpen`
   *  overrides it. */
  closeOnAction?: boolean
  /** Called when any action in the menu runs, after its own handler and
   *  before the dial collapses */
  onAction?: (key: string, event: ReactMouseEvent<HTMLElement>) => void
  /** Selectors for elements to keep clear of, e.g. third-party widgets
   *  (`['.maplibregl-ctrl-bottom-right']`): while one overlaps the dial, it
   *  tucks into a tab at its screen edge. `{ selector, policy: 'move' }`
   *  moves it to the nearest clear corner instead. See also
   *  `useSpeedDialAvoid`, `data-speed-dial-avoid` and `useSpeedDialHidden`. */
  avoid?: readonly SpeedDialAvoid[]
  /** What the tucked dial's tab shows (default 'pill') */
  tabHandle?: SpeedDialTabHandle
  /** The tucked dial's tab's accessible label (default 'Actions') */
  tabLabel?: string
  /** Called as a pointer enters or presses the dial, or it takes focus: to
   *  start loading what its buttons open */
  onWarm?: () => void
  /** Whether the reader can move it (default true): drag it, or press
   *  Shift+arrow keys on it, to another corner, and hide it into its tab
   *  ("Hide button", last in its menu; "Show button" in the tab's menu, or
   *  dragging the tab, brings it back) */
  movable?: boolean
  /** The label of the menu item (key `_hide`) that hides it (default 'Hide button') */
  hideLabel?: string
  /** The label of the tab's menu item (key `_show`) that shows it again (default 'Show button') */
  showLabel?: string
  /** Where the reader's corner and hidden state persist, in `localStorage`
   *  (default 'use-kbd-speed-dial'); `null` keeps them for the page's life */
  storageKey?: string | null
  /** Its resting form (default 'fab'). 'tab' rests as its tab, mid-edge on
   *  `position`'s side, for full-screen apps (maps, canvases) where a corner
   *  FAB always covers something: tapping the tab opens the menu toward the
   *  middle of the screen, and the reader can drag the tab along its edge or
   *  to the other one (`movable`). With no FAB, there's nothing to hide,
   *  avoid, or clear (no clearance variables). */
  rest?: 'fab' | 'tab'
  /** Resting as a tab, its center's default height down its edge, as a
   *  fraction of the screen's (default 0.5) */
  tabAt?: number
}

/** Space past the FAB that the clearance variables include */
const CLEARANCE_GAP = 8
/** How long moving to another corner takes */
const MOVE_MS = 300
/** How far a pointer moves before a press on the dial becomes a drag */
const DRAG_THRESHOLD = 8
/** Resting as a tab: how far its center stays from the screen's top and
 *  bottom (past the safe areas), keeping its 44px target on screen */
const TAB_MARGIN = 30
/** Resting as a tab: how far a Shift+arrow key moves it along its edge, as a fraction of the screen's height */
const TAB_STEP = 0.1
/** Resting as a tab: let go this near the app's height (a fraction of the screen's), it snaps there */
const TAB_DETENT = 0.04
/** Resting as a tab: how far its open menu stays from the screen's top and bottom (past the safe areas) */
const MENU_MARGIN = 8

type Edge = 'left' | 'right'

/** What the reader chose: a corner other than the app's, and whether it's
 *  hidden; resting as a tab, an edge and a height other than the app's */
interface ReaderState {
  corner?: SpeedDialCorner
  hidden?: boolean
  edge?: Edge
  /** Its center's height down the edge, as a fraction of the screen's */
  at?: number
}

/** `state` without its unset fields, in a fixed order */
const readerState = ({ corner, hidden, edge, at }: ReaderState): ReaderState => ({
  ...corner && { corner },
  ...hidden && { hidden: true },
  ...edge && { edge },
  ...at !== undefined && { at },
})

function loadReader(key: string | null): ReaderState {
  if (!key || typeof window === 'undefined') return {}
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null') as ReaderState | null
    return readerState({
      corner: SPEED_DIAL_CORNERS.includes(v?.corner as SpeedDialCorner) ? v!.corner : undefined,
      hidden: v?.hidden === true,
      edge: v?.edge === 'left' || v?.edge === 'right' ? v.edge : undefined,
      at: typeof v?.at === 'number' && v.at >= 0 && v.at <= 1 ? v.at : undefined,
    })
  } catch {
    return {}
  }
}

function saveReader(key: string | null, state: ReaderState) {
  if (!key) return
  try {
    if (Object.keys(state).length) localStorage.setItem(key, JSON.stringify(state))
    else localStorage.removeItem(key)
  } catch {
    // Storage full or blocked: it keeps the choice for the page's life
  }
}

/** The safe-area insets at the top and bottom of the screen (notches, home indicators) */
function safeAreaInsets() {
  // Outside `<body>`, so `useSpeedDialPlacement`'s `MutationObserver` doesn't see it
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'
  document.documentElement.append(probe)
  const cs = getComputedStyle(probe)
  const insets = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 }
  probe.remove()
  return insets
}

const sameBoxes = (a: Record<SpeedDialCorner, ViewportBox> | null, b: Record<SpeedDialCorner, ViewportBox>) =>
  !!a && SPEED_DIAL_CORNERS.every(c => a[c].top === b[c].top && a[c].left === b[c].left && a[c].bottom === b[c].bottom && a[c].right === b[c].right)

/** A tooltip: what a button does, and its hotkey */
interface Tip {
  label: string
  binding?: string
}

const tipText = ({ label, binding }: Tip) => binding ? `${label} (${binding})` : label

/** The built-in tooltip's gap from its button's layout box (which the
 *  button's hover `transform` scales past, by a couple of px) */
const TIP_GAP = 10

/** `el`'s layout box (no `transform`s) in `root`'s padding box, `root` being
 *  one of its offset parents */
function layoutBox(el: HTMLElement, root: HTMLElement) {
  let top = 0, left = 0
  for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) {
    top += e.offsetTop
    left += e.offsetLeft
  }
  return { top, left, width: el.offsetWidth, height: el.offsetHeight }
}

/** What the built-in tooltip sits beside: its button, or the tab's handle */
const tipTarget = (anchor: HTMLElement) => anchor.querySelector<HTMLElement>('.kbd-speed-dial-tab-handle') ?? anchor

/** Place the built-in tooltip `tip` beside `anchor`'s layout box, toward the
 *  middle of the screen (away from the dial's edge), in the dial `root` */
function placeTooltip(tip: HTMLElement, root: HTMLElement, anchor: HTMLElement) {
  const box = layoutBox(tipTarget(anchor), root)
  tip.style.top = `${box.top + box.height / 2}px`
  if (root.classList.contains('kbd-speed-dial-left')) {
    tip.style.left = `${box.left + box.width + TIP_GAP}px`
    tip.style.right = ''
  } else {
    tip.style.right = `${root.clientWidth - box.left + TIP_GAP}px`
    tip.style.left = ''
  }
}

/** Resting as a tab: the container's offset from the screen's top or bottom
 *  (`from`) that puts the tab's center `at` of the way down the screen, kept
 *  `TAB_MARGIN` and the safe areas from its ends */
function tabOffset(from: 'top' | 'bottom', at: number) {
  const to = from === 'top' ? 'bottom' : 'top'
  const pct = Math.round((from === 'top' ? at : 1 - at) * 10000) / 100
  return `calc(clamp(calc(${TAB_MARGIN}px + env(safe-area-inset-${from}, 0px)), ${pct}%, calc(100% - ${TAB_MARGIN}px - env(safe-area-inset-${to}, 0px))) - var(--kbd-speed-dial-size) / 2)`
}

/** Whether `href` leaves the site: an http(s) URL on another origin. Relative
 *  links, same-origin ones, and other schemes (`mailto:`, `tel:`) aren't. */
function isCrossOrigin(href: string): boolean {
  if (typeof window === 'undefined') return /^https?:\/\//i.test(href)
  const url = new URL(href, window.location.href)
  return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== window.location.origin
}

/** How the dial is open, beyond `open` itself */
interface DialFacts {
  /** Open until closed: by the chevron, a long-press, `defaultOpen`, or an `open` the app set on its own */
  pinned: boolean
  /** A mouse is over it (which holds it open, unless `hoverBlocked`) */
  hovered: boolean
  /** Closed with the mouse still over it: hovering doesn't reopen it until the mouse leaves */
  hoverBlocked: boolean
  /** Controlled: why it last asked to open, so that an `open` granted to a hover still closes when the mouse leaves */
  openRequest: SpeedDialOpenReason | null
}

function ChevronIcon({ direction }: { direction: 'up' | 'down' }) {
  const d = direction === 'up' ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: '1em', height: '1em' }}
    >
      <path d={d} />
    </svg>
  )
}

function EyeIcon({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '1em', height: '1em' }} aria-hidden>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M3 3l18 18" />}
    </svg>
  )
}

function TabHandle({ kind, side }: { kind: SpeedDialTabHandle; side: 'left' | 'right' }) {
  return (
    <span className={`kbd-speed-dial-tab-handle kbd-speed-dial-tab-${kind}`} aria-hidden>
      {kind === 'caret' && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={side === 'right' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
      </svg>}
      {kind === 'dots' && <svg viewBox="0 0 8 24" fill="currentColor">
        <circle cx="4" cy="5" r="2" /><circle cx="4" cy="12" r="2" /><circle cx="4" cy="19" r="2" />
      </svg>}
    </span>
  )
}

export function SpeedDialCore({
  primary,
  actions,
  position,
  longPressDuration = 400,
  className,
  chevronMode = 'separate',
  TooltipRenderer,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeOnAction = true,
  onAction,
  avoid,
  tabHandle = 'pill',
  tabLabel = 'Actions',
  onWarm,
  movable = true,
  hideLabel = 'Hide button',
  showLabel = 'Show button',
  storageKey = 'use-kbd-speed-dial',
  rest = 'fab',
  tabAt = 0.5,
}: SpeedDialCoreProps) {
  const controlled = openProp !== undefined
  const [facts, setFacts] = useState<DialFacts>(() => ({
    pinned: openProp ?? defaultOpen,
    hovered: false,
    hoverBlocked: false,
    openRequest: null,
  }))
  // Handlers read and write the latest facts here: events can arrive before
  // React renders the previous one's (e.g. a click right after the hover).
  const factsRef = useRef(facts)
  const update = useCallback((patch: Partial<DialFacts>) => {
    factsRef.current = { ...factsRef.current, ...patch }
    setFacts(factsRef.current)
  }, [])
  // The hovered button: its key (one renderer per button, see `TooltipRenderer`)
  // and element. Its text is looked up as rendered, so a click that changes
  // the button's label (a theme cycler, the chevron) changes the tip too.
  const [tooltip, setTooltip] = useState<{ key: string; anchor: HTMLElement } | null>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const primaryBtnRef = useRef<HTMLButtonElement>(null)
  const chevronRef = useRef<HTMLButtonElement>(null)
  const tabRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  /** Opened from the keyboard: focus its first item once it renders */
  const focusFirstOnOpen = useRef(false)

  /** The app's corner, from `position` */
  const appHome: SpeedDialCorner = `${position?.top != null ? 'top' : 'bottom'}-${position?.left != null ? 'left' : 'right'}`
  // The reader's choices, kept in `localStorage`
  const [reader, setReader] = useState<ReaderState>(() => movable ? loadReader(storageKey) : {})
  useEffect(() => { if (movable) saveReader(storageKey, reader) }, [movable, storageKey, reader])
  const restTab = rest === 'tab'
  const home = movable && reader.corner || appHome
  const readerHidden = !restTab && movable && !!reader.hidden
  /** Move home to `next` (at the app's corner, forgetting the reader's); from the tab, it shows too */
  const moveTo = (next: SpeedDialCorner, show: boolean) => setReader(r => readerState({
    ...r,
    corner: next !== appHome ? next : undefined,
    hidden: !show && r.hidden,
  }))
  const setHidden = (hidden: boolean) => setReader(r => readerState({ ...r, hidden }))
  // Resting as a tab: its edge, and its center's height down it
  const appEdge = appHome.split('-')[1] as Edge
  const tabEdge = movable && reader.edge || appEdge
  const restAt = movable && reader.at !== undefined ? reader.at : tabAt
  /** Where a tab let go at `at` lands: near the app's height, there */
  const landAt = (at: number) => Math.abs(at - tabAt) < TAB_DETENT ? tabAt : Math.round(Math.min(1, Math.max(0, at)) * 1000) / 1000
  /** Resting as a tab, put it on `edge` at `at` (the app's spot forgets the reader's) */
  const placeTab = (edge: Edge, at: number) => {
    const landed = landAt(at)
    setReader(r => readerState({
      ...r,
      edge: edge !== appEdge ? edge : undefined,
      at: landed !== tabAt ? landed : undefined,
    }))
  }
  const verticalVal = position?.top ?? position?.bottom ?? 20
  const horizontalVal = position?.left ?? position?.right ?? 20

  // The FAB's footprint (primary button and chevron, collapsed) at each
  // corner, in the viewport: what elements to avoid are checked against, and
  // (at its corner) what the clearance variables publish. Tucking doesn't
  // change it.
  const [boxes, setBoxes] = useState<Record<SpeedDialCorner, ViewportBox> | null>(null)
  useLayoutEffect(() => {
    const container = containerRef.current
    const primary = primaryBtnRef.current
    if (!container || !primary) return
    const measure = () => {
      const root = document.documentElement
      const vw = root.clientWidth
      const vh = root.clientHeight
      const chevron = chevronRef.current
      const w = Math.max(primary.offsetWidth, chevron?.offsetWidth ?? 0)
      let h = primary.offsetHeight
      if (chevron) {
        const ccs = getComputedStyle(chevron)
        h += (parseFloat(getComputedStyle(container).rowGap) || 0) + chevron.offsetHeight + parseFloat(ccs.marginTop) + parseFloat(ccs.marginBottom)
      }
      const insets = safeAreaInsets()
      const next = Object.fromEntries(SPEED_DIAL_CORNERS.map(corner => {
        const [v, hz] = corner.split('-')
        const top = v === 'top' ? verticalVal + insets.top : vh - verticalVal - insets.bottom - h
        const left = hz === 'left' ? horizontalVal : vw - horizontalVal - w
        return [corner, { top, left, bottom: top + h, right: left + w }]
      })) as Record<SpeedDialCorner, ViewportBox>
      setBoxes(prev => sameBoxes(prev, next) ? prev : next)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(primary)
    if (chevronRef.current) ro.observe(chevronRef.current)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [verticalVal, horizontalVal, chevronMode])

  const placement = useSpeedDialPlacement(boxes, home, avoid)
  // Resting as a tab, its menu is a drawer beside it (search at the top);
  // hidden by the reader, it's tucked at home
  const corner: SpeedDialCorner = restTab ? `top-${tabEdge}` : readerHidden ? home : placement.corner
  const tucked = restTab || readerHidden || placement.tucked
  const [verticalProp, horizontalProp] = corner.split('-') as ['top' | 'bottom', 'left' | 'right']
  // The built-in tooltip, beside its button (or the tab's handle): every
  // render, as buttons and the tab come and go, and as it resizes (the
  // handle widens on hover)
  useLayoutEffect(() => {
    const tip = tipRef.current, root = containerRef.current
    if (tip && root && tooltip) placeTooltip(tip, root, tooltip.anchor)
  })
  useEffect(() => {
    const tip = tipRef.current, root = containerRef.current
    if (!tip || !root || !tooltip) return
    const ro = new ResizeObserver(() => placeTooltip(tip, root, tooltip.anchor))
    ro.observe(tipTarget(tooltip.anchor))
    return () => ro.disconnect()
  }, [tooltip])
  // Resting as a tab, there's no FAB to clear
  const box = restTab ? null : boxes?.[corner] ?? null

  // Moving to another corner, it slides there, and dropped from a drag, it
  // slides from where it was let go (unless tucked after, or before a move
  // between corners, or the reader prefers reduced motion)
  // Resting as a tab, it slides from its last spot, or from where it was let go
  const spot = restTab ? `${tabEdge} ${restAt}` : null
  const placed = useRef<{ corner: SpeedDialCorner; tucked: boolean; spot: string | null; tab: DOMRect | null }>({ corner, tucked, spot, tab: null })
  /** Where the dragged button (the primary, or the tab) was let go */
  const droppedAt = useRef<DOMRect | null>(null)
  /** From a drop until its slide ends: it starts under the pointer, which mustn't open it */
  const dropping = useRef(false)
  useLayoutEffect(() => {
    const prev = placed.current
    const tabNow = restTab ? tabRef.current?.getBoundingClientRect() ?? null : null
    placed.current = { corner, tucked, spot, tab: tabNow }
    const dropped = droppedAt.current
    droppedAt.current = null
    if (dropped) dropping.current = false
    const container = containerRef.current
    const primaryBtn = primaryBtnRef.current
    if (!container || !primaryBtn) return
    if (!restTab && (tucked || !boxes)) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    /** From `from`'s center to `now`'s */
    const delta = (from: DOMRect, now: DOMRect) => [
      Math.round(from.left + from.width / 2 - (now.left + now.width / 2)),
      Math.round(from.top + from.height / 2 - (now.top + now.height / 2)),
    ]
    let dx: number
    let dy: number
    if (restTab) {
      const from = dropped ?? (prev.spot !== null && prev.spot !== spot ? prev.tab : null)
      if (!from || !tabNow) return
      ;[dx, dy] = delta(from, tabNow)
    } else if (dropped) {
      // Centers, as the primary button scales while focused or hovered
      ;[dx, dy] = delta(dropped, primaryBtn.getBoundingClientRect())
    } else {
      if (prev.corner === corner || prev.tucked) return
      dx = boxes![prev.corner].left - boxes![corner].left
      dy = boxes![prev.corner].top - boxes![corner].top
    }
    if (!dx && !dy) return
    const slide = container.animate(
      [{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }],
      { duration: MOVE_MS, easing: 'ease-in-out' },
    )
    if (dropped) {
      dropping.current = true
      const done = () => { dropping.current = false }
      slide.finished.then(done, done)
    }
  })

  // Clearance variables, for apps to lift what shares the corner
  useEffect(() => {
    if (!box) return
    const root = document.documentElement
    const vw = root.clientWidth
    const vh = root.clientHeight
    const vars: [string, number][] = [
      [`--speed-dial-clear-${verticalProp}`, verticalProp === 'bottom' ? vh - box.top : box.bottom],
      [`--speed-dial-clear-${horizontalProp}`, horizontalProp === 'right' ? vw - box.left : box.right],
    ]
    for (const [name, px] of vars) root.style.setProperty(name, `${px + CLEARANCE_GAP}px`)
    root.dataset.speedDialCorner = `${verticalProp}-${horizontalProp}`
    return () => {
      for (const [name] of vars) root.style.removeProperty(name)
      delete root.dataset.speedDialCorner
    }
  }, [box, verticalProp, horizontalProp])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.speedDialForm = tucked ? 'tab' : 'fab'
    return () => { delete root.dataset.speedDialForm }
  }, [tucked])

  // Resting as a tab: its edge, in place of a corner
  useEffect(() => {
    if (!restTab) return
    const root = document.documentElement
    root.dataset.speedDialEdge = tabEdge
    return () => { delete root.dataset.speedDialEdge }
  }, [restTab, tabEdge])

  // Focus on the FAB as it tucks moves to the tab, which takes its place
  useEffect(() => {
    if (!tucked) return
    const active = document.activeElement
    if (active && (active === primaryBtnRef.current || active === chevronRef.current)) tabRef.current?.focus()
  }, [tucked])

  const openOf = ({ pinned, hovered, hoverBlocked }: DialFacts) => openProp ?? (pinned || (hovered && !hoverBlocked))
  const isExpanded = openOf(facts)
  /** Whether it's open, as of the latest events */
  const currentOpen = () => openOf(factsRef.current)

  const [prevExpanded, setPrevExpanded] = useState(isExpanded)
  if (isExpanded !== prevExpanded) {
    setPrevExpanded(isExpanded)
    // Its actions unmount without a mouseleave
    if (!isExpanded && tooltip?.key.startsWith('action:')) setTooltip(null)
  }

  const menuItems = () => [...menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []]

  // Resting as a tab, its open menu, centered on the tab, stays on screen
  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!restTab || !isExpanded || !menu) return
    menu.style.removeProperty('translate')
    const { top, bottom } = menu.getBoundingClientRect()
    const insets = safeAreaInsets()
    const min = MENU_MARGIN + insets.top
    const max = document.documentElement.clientHeight - MENU_MARGIN - insets.bottom
    const shift = top < min ? min - top : bottom > max ? max - bottom : 0
    if (shift) menu.style.translate = `0 ${Math.round(shift)}px`
  })

  // Opened from the keyboard: focus goes to its first item
  useLayoutEffect(() => {
    const focusFirst = focusFirstOnOpen.current
    focusFirstOnOpen.current = false
    if (isExpanded && focusFirst) menuItems()[0]?.focus()
  }, [isExpanded])

  // Controlled: an `open` it asked for on hover closes when the mouse leaves;
  // any other is pinned. A close with the mouse over it blocks hovering.
  const prevOpenProp = useRef(openProp)
  useLayoutEffect(() => {
    if (openProp === prevOpenProp.current) return
    prevOpenProp.current = openProp
    if (openProp === undefined) return
    const { openRequest, hovered } = factsRef.current
    update(openProp ? { pinned: openRequest !== 'hover' } : { pinned: false, hoverBlocked: hovered })
  }, [openProp, update])

  /** Open or close it, for `reason` (not hovering): uncontrolled, change the state; controlled, only ask */
  const change = (next: boolean, reason: SpeedDialOpenReason) => {
    if (next === currentOpen()) return
    if (controlled) update({ openRequest: next ? reason : null })
    // A mouse still over it mustn't reopen it at once
    else update(next ? { pinned: true } : { pinned: false, hoverBlocked: factsRef.current.hovered })
    onOpenChange?.(next, reason)
  }

  const handlePointerEnter = () => {
    if (dropping.current) return
    const was = currentOpen()
    // A fresh entry, even if the last leave was missed (it is, when the action
    // under the mouse unmounts)
    update({ hovered: true, hoverBlocked: false })
    if (was) return
    if (controlled) update({ openRequest: 'hover' })
    onOpenChange?.(true, 'hover')
  }

  const handlePointerLeave = () => {
    const was = currentOpen()
    const { pinned } = factsRef.current
    update({ hovered: false, hoverBlocked: false, openRequest: null })
    if (was && !pinned) onOpenChange?.(false, 'hover')
  }

  // For listeners outside React's events
  const latest = useRef({ currentOpen, change })
  useEffect(() => { latest.current = { currentOpen, change } })

  /** Where focus goes when the dial closes around it */
  const focusHome = () => (tabRef.current ?? chevronRef.current ?? primaryBtnRef.current)?.focus()

  // A pointer down outside closes it
  useEffect(() => {
    if (!isExpanded) return
    const handler = (e: PointerEvent) => {
      const target = e.target as Node
      if (!document.contains(target)) return
      if (containerRef.current && !containerRef.current.contains(target)) {
        latest.current.change(false, 'outside')
      }
    }
    document.addEventListener('pointerdown', handler)
    return () => document.removeEventListener('pointerdown', handler)
  }, [isExpanded])

  // Long-press on primary button (non-passive touch)
  useEffect(() => {
    const btn = primaryBtnRef.current
    if (!btn) return

    let timer: ReturnType<typeof setTimeout> | null = null
    let longPressFired = false

    const onTouchStart = (_e: TouchEvent) => {
      longPressFired = false
      timer = setTimeout(() => {
        longPressFired = true
        longPressed.current = true
        const { currentOpen, change } = latest.current
        change(!currentOpen(), 'long-press')
      }, longPressDuration)
    }
    const onTouchEnd = (e: TouchEvent) => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      if (longPressFired) {
        e.preventDefault()
      }
    }
    const onTouchMove = () => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
    }

    btn.addEventListener('touchstart', onTouchStart, { passive: false })
    btn.addEventListener('touchend', onTouchEnd, { passive: false })
    btn.addEventListener('touchmove', onTouchMove, { passive: true })
    return () => {
      btn.removeEventListener('touchstart', onTouchStart)
      btn.removeEventListener('touchend', onTouchEnd)
      btn.removeEventListener('touchmove', onTouchMove)
      if (timer) clearTimeout(timer)
    }
  }, [longPressDuration])

  // Dragging the FAB (its primary button or chevron) or the tab: past
  // `DRAG_THRESHOLD`, it follows the pointer, faint footprints mark the
  // corners, and let go, it snaps to the corner of the screen's quarter the
  // pointer is in. From the tab, it shows too.
  const drag = useRef<{ id: number; x: number; y: number; from: 'fab' | 'tab'; dragging: boolean } | null>(null)
  /** While dragging: the corner it would snap to */
  const [dragZone, setDragZone] = useState<SpeedDialCorner | null>(null)
  /** While dragging it, resting as a tab: the edge, and the height in px, it would land at */
  const [tabDrop, setTabDrop] = useState<{ edge: Edge; y: number } | null>(null)
  const [, setDrops] = useState(0)
  /** The click a drag's release fires isn't one */
  const suppressClick = useRef(false)
  /** A long press opened the menu: moving on doesn't drag */
  const longPressed = useRef(false)

  const zoneAt = (x: number, y: number): SpeedDialCorner => {
    const root = document.documentElement
    return `${y < root.clientHeight / 2 ? 'top' : 'bottom'}-${x < root.clientWidth / 2 ? 'left' : 'right'}`
  }
  /** Resting as a tab, where a pointer at (x, y) would put it: the nearer
   *  edge, and its height down it (as a fraction, and in px on screen) */
  const tabSpotAt = (x: number, y: number) => {
    const { clientWidth: vw, clientHeight: vh } = document.documentElement
    const at = y / vh
    const px = Math.min(vh - TAB_MARGIN, Math.max(TAB_MARGIN, landAt(at) * vh))
    return { edge: (x < vw / 2 ? 'left' : 'right') as Edge, at, y: Math.round(px) }
  }

  const endDrag = (e: ReactPointerEvent<HTMLElement>, drop: boolean) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.dragging) return
    setDragZone(null)
    setTabDrop(null)
    if (drop) {
      suppressClick.current = true
      setTimeout(() => { suppressClick.current = false })
      droppedAt.current = (d.from === 'tab' ? tabRef : primaryBtnRef).current?.getBoundingClientRect() ?? null
      dropping.current = true
      if (restTab) {
        const { edge, at } = tabSpotAt(e.clientX, e.clientY)
        placeTab(edge, at)
      } else moveTo(zoneAt(e.clientX, e.clientY), d.from === 'tab')
    }
    containerRef.current?.style.removeProperty('translate')
    // Render, so a drop in the same corner slides back too
    setDrops(n => n + 1)
  }

  const dragProps = (from: 'fab' | 'tab') => movable ? {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !e.isPrimary) return
      longPressed.current = false
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from, dragging: false }
      // Its moves come here even once off the button (as a touch's do anyway)
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const d = drag.current
      const container = containerRef.current
      if (!d || d.id !== e.pointerId || !container) return
      const dx = e.clientX - d.x
      const dy = e.clientY - d.y
      if (!d.dragging) {
        if (longPressed.current || Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        d.dragging = true
        setTooltip(null)
        // Moving it, not using it: a hover-opened menu closes, and hovering
        // doesn't reopen it until the mouse leaves (a pinned one stays open)
        const was = currentOpen()
        update({ hoverBlocked: true, ...controlled && !factsRef.current.pinned && { openRequest: null } })
        if (was && !factsRef.current.pinned) onOpenChange?.(false, 'hover')
      }
      container.style.translate = `${dx}px ${dy}px`
      if (restTab) {
        const { edge, y } = tabSpotAt(e.clientX, e.clientY)
        setTabDrop(t => t?.edge === edge && t.y === y ? t : { edge, y })
        return
      }
      const zone = zoneAt(e.clientX, e.clientY)
      setDragZone(z => z === zone ? z : zone)
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => endDrag(e, true),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => endDrag(e, false),
  } : {}

  /** Open or close it from a trigger (the chevron or the tab); opened by
   *  keyboard (`detail` 0: Enter or Space), focus goes to its first item */
  const toggleFrom = (reason: SpeedDialOpenReason, e: ReactMouseEvent<HTMLElement>) => {
    if (!currentOpen() && e.detail === 0) focusFirstOnOpen.current = true
    change(!currentOpen(), reason)
  }

  const handleChevronClick = (e: ReactMouseEvent<HTMLElement>) => {
    // Opened by hovering: keep it open after the mouse leaves
    if (currentOpen() && !factsRef.current.pinned) update({ pinned: true })
    else toggleFrom('chevron', e)
  }

  /** Escape closes it. Arrow keys move focus along it: toward the end it
   *  opens to (up from a bottom corner, down from a top one) goes outward,
   *  past the last trigger into the menu (opening it); the other way comes
   *  back. Home and End go to the menu's first and last items. */
  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const claim = () => {
      e.preventDefault()
      e.stopPropagation()
    }
    if (e.key === 'Escape') {
      if (!currentOpen()) return
      claim()
      focusHome()
      change(false, 'escape')
      return
    }
    // Resting as a tab, Shift+arrow keys on it move it along its edge, or to the other
    if (restTab && movable && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && document.activeElement === tabRef.current) {
      const to = ({
        ArrowUp: [tabEdge, restAt - TAB_STEP],
        ArrowDown: [tabEdge, restAt + TAB_STEP],
        ArrowLeft: ['left', restAt],
        ArrowRight: ['right', restAt],
      } as Record<string, [Edge, number]>)[e.key]
      if (to) {
        claim()
        placeTab(...to)
        return
      }
    }
    // Shift+arrow keys on the FAB or the tab move it to the next corner that way
    if (!restTab && movable && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const [v, h] = home.split('-') as ['top' | 'bottom', 'left' | 'right']
      const next = ({ ArrowUp: `top-${h}`, ArrowDown: `bottom-${h}`, ArrowLeft: `${v}-left`, ArrowRight: `${v}-right` } as Record<string, SpeedDialCorner>)[e.key]
      const focused = document.activeElement
      if (next && focused && [primaryBtnRef.current, chevronRef.current, tabRef.current].includes(focused as HTMLButtonElement)) {
        claim()
        if (next !== home) moveTo(next, false)
        return
      }
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const active = document.activeElement as HTMLElement | null
    const items = menuItems()
    const inMenu = !!active && items.includes(active)
    // Space activates a link item too, as it does a button
    if (e.key === ' ' && inMenu && active instanceof HTMLAnchorElement) {
      claim()
      active.click()
      return
    }
    if (e.key === 'Home' || e.key === 'End') {
      if (!inMenu) return
      claim()
      ;(e.key === 'Home' ? items[0] : items[items.length - 1]).focus()
      return
    }
    const outward = verticalProp === 'top' ? 'ArrowDown' : 'ArrowUp'
    const inward = verticalProp === 'top' ? 'ArrowUp' : 'ArrowDown'
    const step = e.key === outward ? 1 : e.key === inward ? -1 : 0
    if (!step || !active) return
    const triggers = (tucked ? [tabRef.current] : [primaryBtnRef.current, chevronRef.current]).filter((el): el is HTMLButtonElement => !!el)
    const seq: HTMLElement[] = [...triggers, ...items]
    const i = seq.indexOf(active)
    if (i < 0) return
    const next = seq[i + step]
    if (next) {
      claim()
      // Into a hover-opened menu: keep it open, as the chevron's click does
      if (items.includes(next) && !factsRef.current.pinned) update({ pinned: true })
      next.focus()
    } else if (step > 0 && !currentOpen()) {
      claim()
      focusFirstOnOpen.current = true
      change(true, 'keyboard')
    } else if (inMenu) {
      // At the menu's end: the key stays in the menu, not scrolling the page
      claim()
    }
  }

  const runAction = (action: SpeedDialCoreAction, e: ReactMouseEvent<HTMLElement>) => {
    action.onClick?.()
    onAction?.(action.key, e)
    if (!closeOnAction || action.keepOpen) return
    // Activated by keyboard (`detail` 0): keep focus in the dial as the action unmounts
    if (e.detail === 0 && containerRef.current?.contains(document.activeElement)) focusHome()
    change(false, 'action')
  }

  const containerClasses = ['kbd-speed-dial']
  if (isExpanded) containerClasses.push('kbd-speed-dial-expanded')
  if (tucked) containerClasses.push('kbd-speed-dial-tucked')
  if (verticalProp === 'top') containerClasses.push('kbd-speed-dial-top')
  if (horizontalProp === 'left') containerClasses.push('kbd-speed-dial-left')
  if (chevronMode === 'badge') containerClasses.push('kbd-speed-dial-badge-mode')
  if (movable) containerClasses.push('kbd-speed-dial-movable')
  if (restTab) containerClasses.push('kbd-speed-dial-rest-tab')
  if (dragZone) containerClasses.push('kbd-speed-dial-dragging')
  if (className) containerClasses.push(className)

  const chevronClasses = ['kbd-speed-dial-chevron']
  if (isExpanded && facts.pinned) chevronClasses.push('kbd-speed-dial-sticky')
  if (chevronMode === 'badge') chevronClasses.push('kbd-speed-dial-badge')

  // Tucked, the menu leads with what the primary button does. Movable, it
  // ends with hiding it (or, hidden, showing it), unless it rests as a tab.
  const menu: SpeedDialCoreAction[] = [
    ...tucked ? [{ ...primary, key: primary.key ?? '_primary' }] : [],
    ...actions ?? [],
    ...!movable || restTab ? [] : readerHidden
      ? [{ key: '_show', label: showLabel, icon: <EyeIcon />, onClick: () => setHidden(false) }]
      : [{ key: '_hide', label: hideLabel, icon: <EyeIcon off />, onClick: () => setHidden(true) }],
  ]
  // Tucked, the FAB is off-screen: out of the focus order and the accessibility tree
  const fabHidden = tucked ? { tabIndex: -1, 'aria-hidden': true } : {}
  const chevronTitle = !isExpanded ? 'Expand actions' : facts.pinned ? 'Collapse actions' : 'Keep actions open'
  /** Each rendered button's tooltip, by key */
  const tips = new Map<string, Tip>([
    ...tucked ? [['tab', { label: tabLabel }] as const] : [],
    ['primary', primary],
    ...chevronMode !== 'none' ? [['chevron', { label: chevronTitle }] as const] : [],
    ...isExpanded ? menu.map(action => [`action:${action.key}`, action] as const) : [],
  ])
  const shownTip = tooltip && tips.get(tooltip.key)
  /** Each hotkey's element, which describes its button to screen readers */
  const bindingIds = new Map([...tips].filter(([, tip]) => tip.binding).map(([key], i) => [key, `${menuId}-kbd-${i}`]))
  /** Handlers for its tooltip, which a mouse's hover (not a tap's, which
   *  fires a compatibility mouseenter and no mouseleave) or keyboard focus
   *  (`:focus-visible`) shows, and its hotkey as its description */
  const tipProps = (key: string) => ({
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse') setTooltip({ key, anchor: e.currentTarget }) },
    onPointerLeave: () => setTooltip(null),
    onFocus: (e: ReactFocusEvent<HTMLElement>) => { if (e.currentTarget.matches(':focus-visible')) setTooltip({ key, anchor: e.currentTarget }) },
    onBlur: () => setTooltip(t => t?.key === key ? null : t),
    'aria-describedby': bindingIds.get(key),
  })
  /** The chevron's and the tab's: what they open */
  const triggerProps = { 'aria-haspopup': 'menu', 'aria-controls': menuId, 'aria-expanded': isExpanded } as const

  return (
    <>
      {/* Dragging: where it can go, the corner it would snap to marked */}
      {dragZone && boxes && SPEED_DIAL_CORNERS.map(c => {
        const b = boxes[c]
        return (
          <div
            key={c}
            className={`kbd-speed-dial-drop${c === dragZone ? ' kbd-speed-dial-drop-target' : ''}`}
            data-corner={c}
            style={{ top: b.top, left: b.left, width: b.right - b.left, height: b.bottom - b.top }}
            aria-hidden
          />
        )
      })}
      {/* Dragging it, resting as a tab: where its handle would land */}
      {tabDrop && (
        <div
          className="kbd-speed-dial-drop kbd-speed-dial-drop-target"
          data-edge={tabDrop.edge}
          style={{ top: tabDrop.y - 18, height: 36, width: 20, [tabDrop.edge]: 0 }}
          aria-hidden
        />
      )}
      <div
        ref={containerRef}
        className={containerClasses.join(' ')}
        style={{
          position: 'fixed',
          [verticalProp]: restTab ? tabOffset(verticalProp, restAt) : `calc(${verticalVal}px + env(safe-area-inset-${verticalProp}, 0px))`,
          [horizontalProp]: `${horizontalVal}px`,
          '--kbd-speed-dial-offset': `${horizontalVal}px`,
        } as React.CSSProperties}
        onPointerEnter={(e) => {
          onWarm?.()
          // Tucked, it opens only from its tab, not on a mouse passing the screen edge
          if (e.pointerType === 'mouse' && !tucked) handlePointerEnter()
        }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') handlePointerLeave() }}
        onPointerDown={onWarm}
        onFocus={onWarm}
        onKeyDown={handleKeyDown}
        onClickCapture={e => {
          if (!suppressClick.current) return
          suppressClick.current = false
          e.preventDefault()
          e.stopPropagation()
        }}
      >
        {/* DOM order = outward from the corner: bottom-to-top via column-reverse, or top-to-bottom in a top corner */}

        {/* Tucked: a tab at the screen edge, in the FAB's place */}
        {tucked && (
          <button
            ref={tabRef}
            type="button"
            className="kbd-speed-dial-tab"
            onClick={e => toggleFrom('tab', e)}
            aria-label={tabLabel}
            {...triggerProps}
            {...tipProps('tab')}
            {...dragProps('tab')}
          >
            <TabHandle kind={tabHandle} side={horizontalProp} />
          </button>
        )}

        {/* Primary button (nearest the corner) */}
        <button
          ref={primaryBtnRef}
          type="button"
          {...fabHidden}
          className="kbd-speed-dial-primary"
          onClick={primary.onClick}
          aria-label={primary.label}
          {...tipProps('primary')}
          {...dragProps('fab')}
        >
          {primary.icon}
        </button>

        {/* Chevron toggle (past the primary button) */}
        {chevronMode !== 'none' && (
          <button
            ref={chevronRef}
            type="button"
            {...fabHidden}
            className={chevronClasses.join(' ')}
            onClick={handleChevronClick}
            aria-label={chevronTitle}
            {...triggerProps}
            {...tipProps('chevron')}
            {...dragProps('fab')}
          >
            {/* Toward where the menu opens; back toward the corner once open */}
            <ChevronIcon direction={isExpanded === (verticalProp === 'top') ? 'up' : 'down'} />
          </button>
        )}

        {/* Secondary actions (past the chevron, visible when expanded): a menu,
          whose items arrow keys move between (out of the Tab order) */}
        <div
          ref={menuRef}
          id={menuId}
          className="kbd-speed-dial-menu"
          role="menu"
          aria-orientation="vertical"
          aria-label={tucked ? tabLabel : 'Actions'}
          hidden={!isExpanded}
        >
          {isExpanded && menu.map(action => {
            const cls = 'kbd-speed-dial-action'
            const { label } = action
            const tip = tipProps(`action:${action.key}`)
            const item = { role: 'menuitem', tabIndex: -1 } as const
            if (action.href) {
              const external = action.external ?? isCrossOrigin(action.href)
              return (
                <a
                  key={action.key}
                  className={cls}
                  href={action.href}
                  onClick={e => runAction(action, e)}
                  aria-label={label}
                  {...item}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  {...tip}
                >
                  {action.icon}
                </a>
              )
            }
            return (
              <button
                key={action.key}
                type="button"
                className={cls}
                onClick={e => runAction(action, e)}
                aria-label={label}
                {...item}
                {...tip}
              >
                {action.icon}
              </button>
            )
          })}
        </div>

        {/* The hovered button's tooltip: the app's renderer, or the built-in
          one (visual only, as each button's label and hotkey are its
          accessible name and description) */}
        {tooltip && shownTip && (TooltipRenderer
          ? <TooltipRenderer key={tooltip.key} title={tipText(shownTip)} label={shownTip.label} binding={shownTip.binding} anchor={tooltip.anchor} />
          : (
            <div ref={tipRef} key={tooltip.key} className="kbd-speed-dial-tooltip" aria-hidden="true">
              <span className="kbd-speed-dial-tooltip-label">{shownTip.label}</span>
              {shownTip.binding && <kbd className="kbd-speed-dial-tooltip-kbd">{shownTip.binding}</kbd>}
            </div>
          )
        )}
        {bindingIds.size > 0 && (
          <div hidden>
            {[...bindingIds].map(([key, id]) => <span key={key} id={id}>{tips.get(key)!.binding}</span>)}
          </div>
        )}
      </div>
    </>
  )
}
