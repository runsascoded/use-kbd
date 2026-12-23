import { type RefObject, useEffect } from 'react'

/**
 * Close a modal when focus leaves it for nothing: not to another element, not from a click, and with the window
 * still focused. That's what an extension that takes Escape before the page sees it leaves behind: Vimium blurs
 * the focused field and swallows the key, so a modal that only listens for Escape would stay open.
 *
 * Focus moving to another element (e.g. a param input), a click (backdrop clicks close modals themselves), and
 * switching windows or tabs (the browser restores focus) don't close it.
 */
export function useCloseOnFocusLoss(
  isOpen: boolean,
  containerRef: RefObject<HTMLElement | null>,
  close: () => void,
  inputRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!isOpen) return
    let active = true
    let lastPointer = -Infinity // not 0: `performance.now()` counts from page load
    const onPointer = () => { lastPointer = performance.now() }
    const onFocusOut = (e: FocusEvent) => {
      if (e.relatedTarget || performance.now() - lastPointer < 500) return
      const from = e.target as Node
      if (from !== inputRef?.current && !containerRef.current?.contains(from)) return
      setTimeout(() => {
        const focused = document.activeElement
        if (!active || !document.hasFocus() || (focused && focused !== document.body)) return
        close()
      })
    }
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('pointerup', onPointer, true)
    document.addEventListener('focusout', onFocusOut, true)
    return () => {
      active = false
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('pointerup', onPointer, true)
      document.removeEventListener('focusout', onFocusOut, true)
    }
  }, [isOpen, containerRef, close, inputRef])
}
