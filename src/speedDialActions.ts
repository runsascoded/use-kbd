import { useId, useLayoutEffect, useSyncExternalStore } from 'react'
import type { SpeedDialAction } from './SpeedDial'

/** Each mounted `useSpeedDialActions` call's actions, in the order they were
 *  first added */
const contributed = new Map<string, readonly SpeedDialAction[]>()
const NONE: readonly SpeedDialAction[] = []
let snapshot = NONE
const listeners = new Set<() => void>()
const publish = () => {
  snapshot = [...contributed.values()].flat()
  for (const listener of listeners) listener()
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/**
 * Add `actions` to the app's `SpeedDial` while the calling component is
 * mounted, e.g. a page's own actions, without wrapping the dial to pass them
 * in. They go after the Shortcuts button and before the dial's `actions`,
 * in the order their components first added them. Of actions sharing a
 * `key`, the dial keeps the first.
 *
 * Each render passes the current actions (their labels, icons, handlers), so
 * the dial re-renders with the calling component. One dial per app: every
 * mounted `SpeedDial` shows them.
 */
export function useSpeedDialActions(actions: readonly SpeedDialAction[]): void {
  const id = useId()
  useLayoutEffect(() => {
    contributed.set(id, actions)
    publish()
  })
  useLayoutEffect(() => () => {
    contributed.delete(id)
    publish()
  }, [id])
}

/** The actions `useSpeedDialActions` calls have added, for `SpeedDial` */
export function useContributedSpeedDialActions(): readonly SpeedDialAction[] {
  return useSyncExternalStore(subscribe, () => snapshot, () => NONE)
}
