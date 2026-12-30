import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react'

/** A box in viewport (CSS px) coordinates */
export interface ViewportBox {
  top: number
  right: number
  bottom: number
  left: number
}

/** Elements registered with `useSpeedDialAvoid` */
const registered = new Set<Element>()
/** `useSpeedDialHidden` calls currently active */
let hiddenCount = 0
let version = 0
const listeners = new Set<() => void>()
const notify = () => {
  version++
  listeners.forEach(l => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

/** The attribute that marks DOM the app doesn't render through React */
export const SPEED_DIAL_AVOID_ATTR = 'data-speed-dial-avoid'

/**
 * Keep the speed dial clear of `ref`'s element: while it overlaps the dial,
 * the dial tucks into a small tab at its screen edge, and comes back when
 * nothing overlaps it. For DOM not rendered through React, set the
 * `data-speed-dial-avoid` attribute instead, or pass selectors to
 * `<SpeedDial avoid>`.
 */
export function useSpeedDialAvoid(ref: RefObject<Element | null>): void {
  const current = useRef<Element | null>(null)
  // The element can mount after the hook (rendered conditionally); follow it
  useEffect(() => {
    const el = ref.current
    if (el === current.current) return
    if (current.current) registered.delete(current.current)
    current.current = el
    if (el) registered.add(el)
    notify()
  })
  useEffect(() => () => {
    if (!current.current) return
    registered.delete(current.current)
    current.current = null
    notify()
  }, [])
}

/**
 * Tuck the speed dial while `active` (default true), for reasons that aren't
 * about where things are: a drawing mode, fullscreen, a video playing. Calls
 * are counted: the dial stays tucked while any is active.
 */
export function useSpeedDialHidden(active: boolean = true): void {
  useEffect(() => {
    if (!active) return
    hiddenCount++
    notify()
    return () => {
      hiddenCount--
      notify()
    }
  }, [active])
}

/**
 * Whether the dial should tuck: some `useSpeedDialHidden` is active, or an
 * element to avoid (registered, marked with the attribute, or matching
 * `selectors`) overlaps `box`, the dial's FAB footprint.
 *
 * Overlap comes from an `IntersectionObserver` whose root margin shrinks the
 * viewport to `box`, so elements that move (scrolling, animations, layout)
 * are followed without scroll listeners.
 */
export function useSpeedDialTuck(box: ViewportBox | null, selectors: readonly string[] | undefined): boolean {
  useSyncExternalStore(subscribe, () => version, () => 0)
  const [overlapping, setOverlapping] = useState(false)
  const selectorKey = selectors?.join(',') ?? ''

  useEffect(() => {
    if (!box) return
    const root = document.documentElement
    const vw = root.clientWidth
    const vh = root.clientHeight
    const intersecting = new Map<Element, boolean>()
    const recompute = () => setOverlapping([...intersecting.values()].some(Boolean))
    const io = new IntersectionObserver(entries => {
      for (const e of entries) intersecting.set(e.target, e.isIntersecting)
      recompute()
    }, {
      rootMargin: `${-box.top}px ${-(vw - box.right)}px ${-(vh - box.bottom)}px ${-box.left}px`,
    })
    const query = [`[${SPEED_DIAL_AVOID_ATTR}]`, ...(selectorKey ? [selectorKey] : [])].join(',')
    const sync = () => {
      const els = new Set<Element>(registered)
      document.querySelectorAll(query).forEach(el => els.add(el))
      for (const el of intersecting.keys()) {
        if (els.has(el)) continue
        io.unobserve(el)
        intersecting.delete(el)
      }
      for (const el of els) {
        if (intersecting.has(el)) continue
        // Not intersecting until the observer says otherwise
        intersecting.set(el, false)
        io.observe(el)
      }
      recompute()
    }
    sync()
    const unsubscribe = subscribe(sync)
    // Marked or matching elements come and go with the DOM; look again at most once a frame
    let frame = 0
    const mo = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; sync() })
    })
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: selectorKey ? [SPEED_DIAL_AVOID_ATTR, 'class', 'id'] : [SPEED_DIAL_AVOID_ATTR],
    })
    return () => {
      io.disconnect()
      mo.disconnect()
      unsubscribe()
      cancelAnimationFrame(frame)
    }
  }, [box?.top, box?.right, box?.bottom, box?.left, selectorKey]) // eslint-disable-line react-hooks/exhaustive-deps

  return hiddenCount > 0 || overlapping
}
