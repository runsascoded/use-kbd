import { useSyncExternalStore } from 'react'

/** Fired after `history.pushState` / `replaceState`, in browsers without the Navigation API. */
const HISTORY_CHANGE = 'kbd:historychange'
const WINDOW_EVENTS = ['popstate', 'hashchange', HISTORY_CHANGE]

let historyPatched = false

/** No event reports `pushState` / `replaceState`, so wrap them (once, app-wide) to fire `HISTORY_CHANGE`. */
function patchHistory() {
  if (historyPatched) return
  historyPatched = true
  for (const method of ['pushState', 'replaceState'] as const) {
    const original = history[method]
    history[method] = function (this: History, ...args: Parameters<History['pushState']>) {
      original.apply(this, args)
      window.dispatchEvent(new Event(HISTORY_CHANGE))
    }
  }
}

/**
 * Subscribe to every change of `location.href`: navigations, back/forward,
 * hash changes, and `history.pushState` / `replaceState` writes that no router
 * sees (e.g. use-prms' query writes). Uses the Navigation API's
 * `currententrychange` where available; elsewhere it wraps `pushState` /
 * `replaceState` (once, app-wide) and listens for `popstate` and `hashchange`.
 * Returns an unsubscribe function.
 */
export function subscribeLocation(onChange: () => void): () => void {
  // Notify after the write's caller returns, in case it writes during a render.
  const notify = () => queueMicrotask(onChange)
  const navigation = (globalThis as { navigation?: EventTarget }).navigation
  if (navigation) {
    navigation.addEventListener('currententrychange', notify)
    return () => navigation.removeEventListener('currententrychange', notify)
  }
  patchHistory()
  for (const type of WINDOW_EVENTS) window.addEventListener(type, notify)
  return () => { for (const type of WINDOW_EVENTS) window.removeEventListener(type, notify) }
}

const getHref = () => location.href
const getServerHref = () => ''

/**
 * The current `location.href`, re-rendering when it changes (see
 * `subscribeLocation`). Pass `subscribe` to use the app's own change signal
 * instead (e.g. a query-param store's); it must be stable across renders.
 * Returns `''` during server rendering.
 */
export function useLocationHref(subscribe: (onChange: () => void) => () => void = subscribeLocation): string {
  return useSyncExternalStore(subscribe, getHref, getServerHref)
}
