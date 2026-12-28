import { useEffect, useMemo } from 'react'
import { ACTION_OMNIBAR } from './constants'
import { combinationsMatch, eventToCombination, type HotkeyMap } from './useHotkeys'
import { getActionBindings, isSequence, parseHotkeyString } from './utils'

/**
 * While the omnibar is open, Escape and its own modifier bindings (⌘K) close
 * it, wherever the focus is. Provider hotkeys are paused while it's open, so
 * the toggle action can't. Plain-key bindings are left alone: they're typed
 * into the query.
 */
export function useOmnibarCloseKeys(isOpen: boolean, keymap: HotkeyMap, close: () => void) {
  const closeCombos = useMemo(() => (getActionBindings(keymap).get(ACTION_OMNIBAR) ?? [])
    .filter(b => !isSequence(b))
    .map(b => parseHotkeyString(b)[0])
    .filter(c => c.modifiers.ctrl || c.modifiers.meta), [keymap])

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || closeCombos.some(c => combinationsMatch(eventToCombination(e), c))) {
        e.preventDefault()
        e.stopPropagation()
        close()
      }
    }
    // Capture phase: before other handlers
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [isOpen, close, closeCombos])
}
