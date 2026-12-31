import { type ComponentType, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ACTION_MODAL, ACTION_OMNIBAR } from './constants'
import { useMaybeHotkeysContext } from './HotkeysProvider'
import { preloadModals } from './lazyModals'
import { SearchIcon } from './SearchTrigger'
import { type ViewportBox, useSpeedDialTuck } from './speedDialAvoid'
import { formatBinding } from './utils'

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

/** What the tucked dial's tab shows at the screen edge (its tap target is larger) */
export type SpeedDialTabHandle = 'pill' | 'caret' | 'dots'

export interface SpeedDialAction {
  /** Unique key for React rendering */
  key: string
  /** Accessible label (default: the label of `actionId`'s action) */
  label?: string
  /** Icon element */
  icon: React.ReactNode
  /** Run this registered action (`useAction`) when clicked, through
   *  `executeAction`, as its hotkey would. Unlike dispatching its key, this
   *  works where hotkeys are off, e.g. on touch screens (without
   *  `enableOnTouch`). `onClick`, if also given, runs after it. */
  actionId?: string
  /** Click handler (for button actions) */
  onClick?: () => void
  /** Link href (renders as <a> instead of <button>) */
  href?: string
  /** Open the link in a new tab (default: whether `href` is on another origin) */
  external?: boolean
  /** Stay open after this action runs, whatever `closeOnAction` says: for an
   *  action used several times in a row, like a theme cycler */
  keepOpen?: boolean
}

export interface SpeedDialProps {
  /** Extra actions rendered above the built-in shortcuts action */
  actions?: SpeedDialAction[]
  /** Whether to show the built-in "Shortcuts" action that opens the omnibar (default: true) */
  showShortcuts?: boolean
  /** Position offset from viewport edges */
  position?: { top?: number; bottom?: number; left?: number; right?: number }
  /** Duration in ms for long-press to toggle sticky (default: 400) */
  longPressDuration?: number
  /** Custom icon for the primary button (defaults to SearchIcon) */
  primaryIcon?: React.ReactNode
  /** Accessible label for the primary button */
  ariaLabel?: string
  /** Custom CSS class for the container */
  className?: string
  /**
   * How to display the expand/collapse chevron:
   * - 'separate' (default): standalone button above the primary button
   * - 'badge': small overlapping badge on the primary button's top edge
   * - 'none': no chevron; expand via hover/long-press only
   */
  chevronMode?: 'separate' | 'badge' | 'none'
  /** Custom tooltip renderer for action buttons.
   *  Renders a positioned overlay anchored to the hovered button.
   *  Recommended placement: opposite the SD's viewport edge (typically 'left').
   *  use-kbd manages hover detection internally. It mounts once per hovered
   *  button: moving straight from one button into the next mounts a fresh
   *  renderer with the new `anchor`, so a renderer may keep its first one
   *  (as `@floating-ui/react`'s `useFloating({ elements: { reference } })`
   *  does). */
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
  /** Called when any action runs (the built-in Shortcuts one included, key
   *  `_kbd_shortcuts`), after its own handler and before the dial collapses */
  onAction?: (key: string, event: ReactMouseEvent<HTMLElement>) => void
  /** Selectors for elements to keep clear of, e.g. third-party widgets
   *  (`['.maplibregl-ctrl-bottom-right']`): while one overlaps the dial, it
   *  tucks into a tab at its screen edge. See also `useSpeedDialAvoid`,
   *  `data-speed-dial-avoid` and `useSpeedDialHidden`. */
  avoid?: string[]
  /** What the tucked dial's tab shows (default 'pill') */
  tabHandle?: SpeedDialTabHandle
}

/** Space past the FAB that the clearance variables include */
const CLEARANCE_GAP = 8

/** The registered actions the built-in dial buttons run, for their tooltips' hotkeys */
const BUILTIN_ACTION_IDS: Record<string, string> = {
  _kbd_shortcuts: ACTION_MODAL,
  _kbd_search: ACTION_OMNIBAR,
}

/** A tooltip: what a button does, and its hotkey */
interface Tip {
  label: string
  binding?: string
}

const tipText = ({ label, binding }: Tip) => binding ? `${label} (${binding})` : label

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

function KeyboardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: '1em', height: '1em' }}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8" />
    </svg>
  )
}

export function SpeedDial({
  actions,
  showShortcuts = true,
  position,
  longPressDuration = 400,
  primaryIcon,
  ariaLabel = 'Open command palette',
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
}: SpeedDialProps) {
  const ctx = useMaybeHotkeysContext()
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
  // `key`: one renderer per button (see `TooltipRenderer`)
  const [tooltip, setTooltip] = useState<Tip & { key: string; anchor: HTMLElement } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const primaryBtnRef = useRef<HTMLButtonElement>(null)
  const chevronRef = useRef<HTMLButtonElement>(null)
  const tabRef = useRef<HTMLButtonElement>(null)

  const verticalProp = position?.top != null ? 'top' : 'bottom'
  const verticalVal = position?.top ?? position?.bottom ?? 20
  const horizontalProp = position?.left != null ? 'left' : 'right'
  const horizontalVal = position?.left ?? position?.right ?? 20

  // The FAB's footprint (primary button and chevron, collapsed), in the
  // viewport: what elements to avoid are checked against, and what the
  // clearance variables publish. Tucking doesn't change it.
  const [box, setBox] = useState<ViewportBox | null>(null)
  useLayoutEffect(() => {
    const container = containerRef.current
    const primary = primaryBtnRef.current
    if (!container || !primary) return
    const measure = () => {
      const root = document.documentElement
      const vw = root.clientWidth
      const vh = root.clientHeight
      const cs = getComputedStyle(container)
      const chevron = chevronRef.current
      const w = Math.max(primary.offsetWidth, chevron?.offsetWidth ?? 0)
      const h = primary.offsetHeight + (chevron
        ? (parseFloat(cs.rowGap) || 0) + chevron.offsetHeight + parseFloat(getComputedStyle(chevron).marginBottom)
        : 0)
      const v = parseFloat(cs[verticalProp])
      const hz = parseFloat(cs[horizontalProp])
      const top = verticalProp === 'bottom' ? vh - v - h : v
      const left = horizontalProp === 'right' ? vw - hz - w : hz
      const next = { top, left, bottom: top + h, right: left + w }
      setBox(prev => prev && prev.top === next.top && prev.left === next.left && prev.bottom === next.bottom && prev.right === next.right ? prev : next)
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
  }, [verticalProp, verticalVal, horizontalProp, horizontalVal, chevronMode, ctx])

  const tucked = useSpeedDialTuck(box, avoid)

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
    if (!ctx) return
    const root = document.documentElement
    root.dataset.speedDialForm = tucked ? 'tab' : 'fab'
    return () => { delete root.dataset.speedDialForm }
  }, [tucked, ctx])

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

  const handlePrimaryClick = () => ctx?.openOmnibar()

  const handleChevronClick = () => {
    // Opened by hovering: keep it open after the mouse leaves
    if (currentOpen() && !factsRef.current.pinned) update({ pinned: true })
    else change(!currentOpen(), 'chevron')
  }

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape' || !currentOpen()) return
    e.preventDefault()
    e.stopPropagation()
    focusHome()
    change(false, 'escape')
  }

  const runAction = (action: SpeedDialAction, e: ReactMouseEvent<HTMLElement>) => {
    if (action.actionId) ctx?.executeAction(action.actionId)
    action.onClick?.()
    onAction?.(action.key, e)
    if (!closeOnAction || action.keepOpen) return
    // Activated by keyboard (`detail` 0): keep focus in the dial as the action unmounts
    if (e.detail === 0 && containerRef.current?.contains(document.activeElement)) focusHome()
    change(false, 'action')
  }

  if (!ctx) return null

  const containerClasses = ['kbd-speed-dial']
  if (isExpanded) containerClasses.push('kbd-speed-dial-expanded')
  if (tucked) containerClasses.push('kbd-speed-dial-tucked')
  if (horizontalProp === 'left') containerClasses.push('kbd-speed-dial-left')
  if (chevronMode === 'badge') containerClasses.push('kbd-speed-dial-badge-mode')
  if (className) containerClasses.push(className)

  const chevronClasses = ['kbd-speed-dial-chevron']
  if (isExpanded && facts.pinned) chevronClasses.push('kbd-speed-dial-sticky')
  if (chevronMode === 'badge') chevronClasses.push('kbd-speed-dial-badge')

  // Built-in shortcuts action
  const builtinActions: SpeedDialAction[] = []
  if (showShortcuts) {
    builtinActions.push({
      key: '_kbd_shortcuts',
      label: 'Shortcuts',
      icon: <KeyboardIcon />,
      onClick: () => ctx.openModal(),
    })
  }

  // Tucked, the menu leads with what the primary button does
  const searchAction: SpeedDialAction[] = tucked ? [{
    key: '_kbd_search',
    label: ariaLabel,
    icon: primaryIcon ?? <SearchIcon className="kbd-speed-dial-icon" />,
    onClick: handlePrimaryClick,
  }] : []
  const allSecondaryActions = [...searchAction, ...builtinActions, ...(actions ?? [])]
  // Tucked, the FAB is off-screen: out of the focus order and the accessibility tree
  const fabHidden = tucked ? { tabIndex: -1, 'aria-hidden': true } : {}
  const tabTitle = 'Search and actions'

  /** The display form of `actionId`'s first hotkey, if it has one */
  const bindingOf = (actionId: string | undefined) => {
    const binding = actionId && ctx.registry.getFirstBindingForAction(actionId)
    return binding ? formatBinding(binding) : undefined
  }
  /** A native `title`, or hover handlers for `TooltipRenderer` */
  const tipProps = (key: string, tip: Tip) => TooltipRenderer ? {
    onMouseEnter: (e: ReactMouseEvent<HTMLElement>) => setTooltip({ key, ...tip, anchor: e.currentTarget }),
    onMouseLeave: () => setTooltip(null),
  } : { title: tipText(tip) }

  return (
    <div
      ref={containerRef}
      className={containerClasses.join(' ')}
      style={{
        position: 'fixed',
        [verticalProp]: `calc(${verticalVal}px + env(safe-area-inset-${verticalProp}, 0px))`,
        [horizontalProp]: `${horizontalVal}px`,
        '--kbd-speed-dial-offset': `${horizontalVal}px`,
      } as React.CSSProperties}
      onPointerEnter={(e) => {
        preloadModals()
        // Tucked, it opens only from its tab, not on a mouse passing the screen edge
        if (e.pointerType === 'mouse' && !tucked) handlePointerEnter()
      }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') handlePointerLeave() }}
      onPointerDown={preloadModals}
      onFocus={preloadModals}
      onKeyDown={handleKeyDown}
    >
      {/* DOM order = visual bottom-to-top via column-reverse */}

      {/* Tucked: a tab at the screen edge, in the FAB's place */}
      {tucked && (
        <button
          ref={tabRef}
          type="button"
          className="kbd-speed-dial-tab"
          onClick={() => change(!currentOpen(), 'tab')}
          aria-label={tabTitle}
          aria-expanded={isExpanded}
          {...tipProps('tab', { label: tabTitle })}
        >
          <TabHandle kind={tabHandle} side={horizontalProp} />
        </button>
      )}

      {/* Primary button (bottom) */}
      <button
        ref={primaryBtnRef}
        type="button"
        {...fabHidden}
        className="kbd-speed-dial-primary"
        onClick={handlePrimaryClick}
        aria-label={ariaLabel}
        {...tipProps('primary', { label: ariaLabel, binding: bindingOf(ACTION_OMNIBAR) })}
      >
        {primaryIcon ?? <SearchIcon className="kbd-speed-dial-icon" />}
      </button>

      {/* Chevron toggle (above primary) */}
      {chevronMode !== 'none' && (() => {
        const chevronTitle = !isExpanded ? 'Expand actions' : facts.pinned ? 'Collapse actions' : 'Keep actions open'
        return (
          <button
            ref={chevronRef}
            type="button"
            {...fabHidden}
            className={chevronClasses.join(' ')}
            onClick={handleChevronClick}
            aria-label={chevronTitle}
            aria-expanded={isExpanded}
            {...tipProps('chevron', { label: chevronTitle })}
          >
            <ChevronIcon direction={isExpanded ? 'down' : 'up'} />
          </button>
        )
      })()}

      {/* Secondary actions (above chevron, visible when expanded) */}
      {isExpanded && allSecondaryActions.map(action => {
        const cls = 'kbd-speed-dial-action'
        const label = action.label
          ?? (action.actionId && ctx.registry.actions.get(action.actionId)?.config.label)
          ?? action.key
        const tip = tipProps(`action:${action.key}`, { label, binding: bindingOf(action.actionId ?? BUILTIN_ACTION_IDS[action.key]) })
        if (action.href) {
          const external = action.external ?? isCrossOrigin(action.href)
          return (
            <a
              key={action.key}
              className={cls}
              href={action.href}
              onClick={e => runAction(action, e)}
              aria-label={label}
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
            {...tip}
          >
            {action.icon}
          </button>
        )
      })}

      {/* Custom tooltip renderer (positioned overlay) */}
      {TooltipRenderer && tooltip && (
        <TooltipRenderer key={tooltip.key} title={tipText(tooltip)} label={tooltip.label} binding={tooltip.binding} anchor={tooltip.anchor} />
      )}
    </div>
  )
}
