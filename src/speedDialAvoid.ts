import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react'

const { hypot } = Math

/** A box in viewport (CSS px) coordinates */
export interface ViewportBox {
  top: number
  right: number
  bottom: number
  left: number
}

/** A screen corner the dial can sit in */
export type SpeedDialCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
export const SPEED_DIAL_CORNERS: readonly SpeedDialCorner[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left']

/**
 * What the dial does while an element overlaps it:
 * - `'tuck'`: slide into a tab at its screen edge.
 * - `'move'`: go to the nearest corner clear of every element it avoids (or
 *   tuck, if none is).
 */
export type SpeedDialAvoidPolicy = 'tuck' | 'move'

/** A selector for elements to avoid (they tuck it), or one with its policy */
export type SpeedDialAvoid = string | { selector: string; policy?: SpeedDialAvoidPolicy }

/** Elements registered with `useSpeedDialAvoid`, and their policies */
const registered = new Map<Element, SpeedDialAvoidPolicy>()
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

/** The attribute that marks DOM the app doesn't render through React; `="move"` for that policy */
export const SPEED_DIAL_AVOID_ATTR = 'data-speed-dial-avoid'

/**
 * Keep the speed dial clear of `ref`'s element. While it overlaps the dial,
 * the dial tucks into a small tab at its screen edge (`policy` `'tuck'`, the
 * default), or goes to the nearest clear corner (`'move'`), and comes back
 * when nothing overlaps it. For DOM not rendered through React, set the
 * `data-speed-dial-avoid` attribute instead (`="move"` to move), or pass
 * selectors to `<SpeedDial avoid>`.
 */
export function useSpeedDialAvoid(ref: RefObject<Element | null>, policy: SpeedDialAvoidPolicy = 'tuck'): void {
  const current = useRef<Element | null>(null)
  // The element can mount after the hook (rendered conditionally); follow it
  useEffect(() => {
    const el = ref.current
    if (el === current.current && (!el || registered.get(el) === policy)) return
    if (current.current && current.current !== el) registered.delete(current.current)
    current.current = el
    if (el) registered.set(el, policy)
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

/** For each corner, whether an element to avoid overlaps the dial's footprint there, by policy */
export type SpeedDialOverlaps = Record<SpeedDialCorner, Record<SpeedDialAvoidPolicy, boolean>>

export interface SpeedDialPlacement {
  corner: SpeedDialCorner
  tucked: boolean
}

const split = (c: SpeedDialCorner) => c.split('-') as ['top' | 'bottom', 'left' | 'right']

/**
 * Where the dial goes, given what overlaps its footprint at each corner
 * (`boxes`): home while nothing overlaps it there; tucked at home while
 * something to tuck for does; otherwise (only things to move for) the nearest
 * corner clear of everything, staying on the same top or bottom edge on a tie,
 * or tucked at home if no corner is clear.
 */
export function placeSpeedDial(
  home: SpeedDialCorner,
  overlaps: SpeedDialOverlaps,
  boxes: Record<SpeedDialCorner, ViewportBox>,
): SpeedDialPlacement {
  const { tuck, move } = overlaps[home]
  if (!tuck && !move) return { corner: home, tucked: false }
  if (tuck) return { corner: home, tucked: true }
  const center = ({ top, right, bottom, left }: ViewportBox) => [(left + right) / 2, (top + bottom) / 2]
  const [x0, y0] = center(boxes[home])
  const distance = (c: SpeedDialCorner) => {
    const [x, y] = center(boxes[c])
    return hypot(x - x0, y - y0)
  }
  const sameEdge = (c: SpeedDialCorner) => split(c)[0] === split(home)[0] ? 0 : 1
  const clear = SPEED_DIAL_CORNERS
    .filter(c => c !== home && !overlaps[c].tuck && !overlaps[c].move)
    .sort((a, b) => distance(a) - distance(b) || sameEdge(a) - sameEdge(b))
  return clear.length ? { corner: clear[0], tucked: false } : { corner: home, tucked: true }
}

const noOverlaps = (): SpeedDialOverlaps => ({
  'bottom-right': { tuck: false, move: false },
  'bottom-left': { tuck: false, move: false },
  'top-right': { tuck: false, move: false },
  'top-left': { tuck: false, move: false },
})
const sameOverlaps = (a: SpeedDialOverlaps, b: SpeedDialOverlaps) =>
  SPEED_DIAL_CORNERS.every(c => a[c].tuck === b[c].tuck && a[c].move === b[c].move)

/**
 * Where the dial goes (see `placeSpeedDial`): some `useSpeedDialHidden` being
 * active tucks it at home; otherwise it goes by which elements to avoid
 * (registered, marked with the attribute, or matching `avoid`) overlap its
 * footprint at each corner (`boxes`).
 *
 * Overlap comes from an `IntersectionObserver` per corner, whose root margin
 * shrinks the viewport to that corner's footprint, so elements that move
 * (scrolling, animations, layout) are followed without scroll listeners.
 */
export function useSpeedDialPlacement(
  boxes: Record<SpeedDialCorner, ViewportBox> | null,
  home: SpeedDialCorner,
  avoid: readonly SpeedDialAvoid[] | undefined,
): SpeedDialPlacement {
  useSyncExternalStore(subscribe, () => version, () => 0)
  const [overlaps, setOverlaps] = useState(noOverlaps)
  const selectors: [string, SpeedDialAvoidPolicy][] = (avoid ?? []).map(a =>
    typeof a === 'string' ? [a, 'tuck'] : [a.selector, a.policy ?? 'tuck'])
  const selectorKey = JSON.stringify(selectors)
  const boxesKey = boxes && JSON.stringify(SPEED_DIAL_CORNERS.map(c => boxes[c]))

  useEffect(() => {
    if (!boxes) return
    const selectors = JSON.parse(selectorKey) as [string, SpeedDialAvoidPolicy][]
    const root = document.documentElement
    const vw = root.clientWidth
    const vh = root.clientHeight
    const policies = new Map<Element, SpeedDialAvoidPolicy>()
    /** The corners whose footprint each element overlaps */
    const hits = new Map<Element, Set<SpeedDialCorner>>()
    const recompute = () => {
      const next = noOverlaps()
      for (const [el, corners] of hits) {
        const policy = policies.get(el)!
        for (const c of corners) next[c][policy] = true
      }
      setOverlaps(prev => sameOverlaps(prev, next) ? prev : next)
    }
    const observers = SPEED_DIAL_CORNERS.map(corner => {
      const box = boxes[corner]
      return new IntersectionObserver(entries => {
        for (const e of entries) {
          const corners = hits.get(e.target)
          if (!corners) continue
          if (e.isIntersecting) corners.add(corner)
          else corners.delete(corner)
        }
        recompute()
      }, {
        rootMargin: `${-box.top}px ${-(vw - box.right)}px ${-(vh - box.bottom)}px ${-box.left}px`,
      })
    })
    let first = true
    const sync = () => {
      // A registered element's policy wins over its attribute's, which wins over a selector's
      const els = new Map<Element, SpeedDialAvoidPolicy>(registered)
      document.querySelectorAll(`[${SPEED_DIAL_AVOID_ATTR}]`).forEach(el => {
        if (!els.has(el)) els.set(el, el.getAttribute(SPEED_DIAL_AVOID_ATTR) === 'move' ? 'move' : 'tuck')
      })
      for (const [selector, policy] of selectors) {
        document.querySelectorAll(selector).forEach(el => { if (!els.has(el)) els.set(el, policy) })
      }
      let changed = first
      let added = false
      first = false
      for (const el of hits.keys()) {
        if (els.has(el)) continue
        observers.forEach(io => io.unobserve(el))
        hits.delete(el)
        policies.delete(el)
        changed = true
      }
      for (const [el, policy] of els) {
        if (policies.get(el) !== policy) changed = true
        policies.set(el, policy)
        if (hits.has(el)) continue
        hits.set(el, new Set())
        observers.forEach(io => io.observe(el))
        added = true
      }
      // A newly observed element's first reports (every corner's, in one
      // task) recompute; until then, keep the last placement rather than
      // count it as overlapping nothing (which would send the dial home and
      // back, e.g. as a resize rebuilds the observers)
      if (changed && !added) recompute()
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
      attributeFilter: selectors.length ? [SPEED_DIAL_AVOID_ATTR, 'class', 'id'] : [SPEED_DIAL_AVOID_ATTR],
    })
    return () => {
      observers.forEach(io => io.disconnect())
      mo.disconnect()
      unsubscribe()
      cancelAnimationFrame(frame)
    }
  }, [boxesKey, selectorKey]) // eslint-disable-line react-hooks/exhaustive-deps

  if (hiddenCount > 0) return { corner: home, tucked: true }
  return boxes ? placeSpeedDial(home, overlaps, boxes) : { corner: home, tucked: false }
}
