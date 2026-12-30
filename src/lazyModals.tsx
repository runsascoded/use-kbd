import { type ComponentType, type ReactNode, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { ACTION_LOOKUP, ACTION_MODAL, ACTION_OMNIBAR, DEFAULT_BUILTIN_GROUP } from './constants'
import { type ModalPreload, useHotkeysContext, useMaybeHotkeysContext } from './HotkeysProvider'
import type { LookupModalProps } from './LookupModal'
import type { OmnibarBodyProps, OmnibarProps } from './Omnibar'
import type { ShortcutsModalBodyProps, ShortcutsModalProps } from './ShortcutsModal'
import type { HotkeyMap } from './useHotkeys'
import { useAction } from './useAction'
import { useCloseOnFocusLoss } from './useCloseOnFocusLoss'
import { useOmnibarCloseKeys } from './useOmnibarCloseKeys'
import { isShiftedSymbol, parseHotkeyString } from './utils'

/**
 * The modals' bodies load on demand: each exported modal is a shell that
 * registers its trigger action and tracks whether it's open, and imports its
 * body (`import()`, a separate file of the ESM build) once it first opens, or
 * earlier, when the provider's `preload` says to.
 */
interface LazyBody<P> {
  load: () => Promise<ComponentType<P>>
  get: () => ComponentType<P> | undefined
}

function lazyBody<P>(importer: () => Promise<ComponentType<P>>): LazyBody<P> {
  let component: ComponentType<P> | undefined
  let pending: Promise<ComponentType<P>> | undefined
  return {
    load: () => pending ??= importer().then(
      c => (component = c),
      err => {
        pending = undefined // the next open retries
        throw err
      },
    ),
    get: () => component,
  }
}

const shortcutsModalBody = lazyBody<ShortcutsModalBodyProps>(() => import('./ShortcutsModal').then(m => m.ShortcutsModalBody))
const omnibarBody = lazyBody<OmnibarBodyProps>(() => import('./Omnibar').then(m => m.OmnibarBody))
const lookupModalBody = lazyBody<LookupModalProps>(() => import('./LookupModal').then(m => m.LookupModalBody))

const EMPTY_KEYMAP: HotkeyMap = {}

const preloaders = new Set<() => void>()

/** Load the bodies of mounted modals whose provider preloads (`preload` isn't `'none'`); for "intent" signals, e.g. hovering the SpeedDial. */
export function preloadModals() {
  for (const load of preloaders) load()
}

const MODIFIER_KEYS: Record<'meta' | 'ctrl' | 'alt' | 'shift', string[]> = {
  meta: ['Meta', 'Control'],
  ctrl: ['Control'],
  alt: ['Alt'],
  shift: ['Shift'],
}

/** Keys whose keydown signals that one of `actionId`'s bindings may be coming: its first key's modifiers, or the first key of a multi-key sequence. */
function intentKeys(keymap: HotkeyMap, actionId: string): Set<string> {
  const keys = new Set<string>()
  for (const [binding, actions] of Object.entries(keymap)) {
    if (![actions].flat().includes(actionId)) continue
    const [first, ...rest] = parseHotkeyString(binding)
    if (!first) continue
    for (const [mod, names] of Object.entries(MODIFIER_KEYS)) {
      if (first.modifiers[mod as keyof typeof MODIFIER_KEYS]) names.forEach(k => keys.add(k))
    }
    if (isShiftedSymbol(first.key)) keys.add('Shift')
    if (rest.length) keys.add(first.key)
  }
  return keys
}

/**
 * The body component once loaded. Loads it when `needed`, and before that
 * per `preload`: `'idle'` after first paint, when the browser is idle, and on
 * intent; `'intent'` only on intent (SpeedDial hover/focus, the first key of
 * the modal's binding); `'none'` only when needed.
 */
function useLazyBody<P>(
  lazy: LazyBody<P>,
  needed: boolean,
  preload: ModalPreload,
  keymap: HotkeyMap | undefined,
  actionId: string,
): ComponentType<P> | undefined {
  const [, loaded] = useReducer((n: number) => n + 1, 0)
  const Body = lazy.get()

  useEffect(() => {
    if (!needed || Body) return
    let live = true
    lazy.load().then(
      () => { if (live) loaded() },
      err => console.error('use-kbd: failed to load a modal', err),
    )
    return () => { live = false }
  }, [lazy, needed, Body])

  useEffect(() => {
    if (Body || preload === 'none') return
    const load = () => { lazy.load().catch(() => {}) }
    preloaders.add(load)
    let cancelIdle: (() => void) | undefined
    if (preload === 'idle') {
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(load, { timeout: 5000 })
        cancelIdle = () => cancelIdleCallback(id)
      } else {
        const id = setTimeout(load, 2000)
        cancelIdle = () => clearTimeout(id)
      }
    }
    return () => {
      preloaders.delete(load)
      cancelIdle?.()
    }
  }, [lazy, preload, Body])

  const keys = useMemo(() => keymap ? intentKeys(keymap, actionId) : new Set<string>(), [keymap, actionId])
  useEffect(() => {
    if (Body || preload === 'none' || !keys.size) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (keys.has(e.key) || keys.has(e.key.toLowerCase())) lazy.load().catch(() => {})
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [lazy, preload, Body, keys])

  return Body
}

/** True from the first render where `on` is true; the body stays mounted after its modal first opens. */
function useSticky(on: boolean): boolean {
  const [sticky, setSticky] = useState(on)
  if (on && !sticky) setSticky(true)
  return sticky || on
}

/**
 * Modal for displaying and editing keyboard shortcuts. Opens with `?` (its
 * `defaultBinding`) or `openModal()` from `useHotkeysContext()`.
 *
 * Its body (the list, the binding editor) loads on demand; see `HotkeysConfig.preload`.
 */
export function ShortcutsModal(props: ShortcutsModalProps) {
  const { isOpen: isOpenProp, onClose: onCloseProp, defaultBinding = '?', backdropClassName = 'kbd-backdrop' } = props
  const ctx = useMaybeHotkeysContext()
  const [internalIsOpen, setInternalIsOpen] = useState(false)
  const isOpen = isOpenProp ?? ctx?.isModalOpen ?? internalIsOpen

  useAction(ACTION_MODAL, {
    label: 'Show shortcuts',
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    sortOrder: 0,
    protected: true, // Prevent users from removing the only way to edit shortcuts
    handler: useCallback(() => {
      if (ctx) {
        ctx.toggleModal()
      } else {
        setInternalIsOpen(prev => !prev)
      }
    }, [ctx]),
  })

  const onClose = useCallback(() => {
    setInternalIsOpen(false)
    if (onCloseProp) {
      onCloseProp()
    } else {
      ctx?.closeModal()
    }
  }, [onCloseProp, ctx])

  const mounted = useSticky(isOpen)
  const Body = useLazyBody(shortcutsModalBody, mounted, ctx?.preload ?? 'idle', ctx?.registry.keymap, ACTION_MODAL)
  if (Body && mounted) return <Body {...props} isOpen={isOpen} onClose={onClose} />
  // Opened before the body loaded: the backdrop, until it does
  return isOpen ? <div className={backdropClassName} onClick={e => { if (e.target === e.currentTarget) onClose() }} /> : null
}

/**
 * Command palette for searching and executing actions by name.
 *
 * Opens by default with `⌘K` (macOS) or `Ctrl+K` (Windows/Linux). Type to search
 * across all registered actions by label, then press Enter to execute.
 *
 * Features:
 * - **Fuzzy search**: Matches action labels (e.g., "nav tab" finds "Navigate to Table")
 * - **Keyboard navigation**: Arrow keys to select, Enter to execute, Escape to close
 * - **Binding display**: Shows keyboard shortcuts next to each result
 * - **Sequence support**: Can also match and execute key sequences
 *
 * Unlike ShortcutsModal (shows all shortcuts organized by group) or LookupModal
 * (type keys to filter by binding), Omnibar is search-first by action name/label.
 *
 * Styled via CSS custom properties: --kbd-bg, --kbd-text, --kbd-accent, etc.
 * Its body (search, results) loads on demand; see `HotkeysConfig.preload`.
 *
 * @example
 * ```tsx
 * // Basic usage with HotkeysProvider (recommended)
 * <HotkeysProvider>
 *   <App />
 *   <Omnibar />
 * </HotkeysProvider>
 *
 * // Standalone with explicit props
 * <Omnibar
 *   actions={ACTIONS}
 *   handlers={HANDLERS}
 *   keymap={KEYMAP}
 *   onExecute={(id) => console.log('Executed:', id)}
 * />
 * ```
 */
export function Omnibar(props: OmnibarProps) {
  const { isOpen: isOpenProp, defaultBinding = 'meta+k', inline = false, onClose: onCloseProp, children } = props
  const ctx = useMaybeHotkeysContext()

  // Register the omnibar trigger action (only works within HotkeysProvider)
  useAction(ACTION_OMNIBAR, {
    label: 'Command palette',
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    sortOrder: 1,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: useCallback(() => ctx?.toggleOmnibar(), [ctx?.toggleOmnibar]),
  })

  const isOpen = isOpenProp ?? ctx?.isOmnibarOpen ?? false
  const mounted = useSticky(isOpen || inline)
  const Body = useLazyBody(omnibarBody, mounted, ctx?.preload ?? 'idle', ctx?.registry.keymap, ACTION_OMNIBAR)

  // Typed into the placeholder input before the body loaded; the body starts from it
  const [draft, setDraft] = useState<OmnibarDraft>(EMPTY_DRAFT)
  const close = useCallback(() => {
    setDraft(EMPTY_DRAFT)
    if (onCloseProp) onCloseProp()
    else ctx?.closeOmnibar()
  }, [onCloseProp, ctx])

  if (Body && mounted) return <Body {...props} initialQuery={draft.query} initialFocus={draft.focused} initialSubmit={draft.submit ?? undefined} />
  if (!(isOpen || inline) || children) return null
  return (
    <OmnibarPlaceholder
      {...props}
      isOpen={isOpen}
      keymap={props.keymap ?? ctx?.registry.keymap ?? EMPTY_KEYMAP}
      query={draft.query}
      setDraft={setDraft}
      close={close}
    />
  )
}

/** What was typed into the omnibar's placeholder input, for its body to start from */
interface OmnibarDraft {
  query: string
  focused: boolean
  /** An Enter pressed there (with its modifiers), for the body to run once it mounts; dropped if more was typed after it */
  submit: KeyboardEvent | null
}

const EMPTY_DRAFT: OmnibarDraft = { query: '', focused: false, submit: null }

/** The default omnibar's input, without the search: shown until the body loads, so the first keys typed aren't lost. */
function OmnibarPlaceholder({
  isOpen,
  keymap,
  inline = false,
  placeholder = 'Type a command...',
  backdropClassName = 'kbd-omnibar-backdrop',
  omnibarClassName = 'kbd-omnibar',
  query,
  setDraft,
  close,
}: OmnibarProps & {
  isOpen: boolean
  keymap: HotkeyMap
  query: string
  setDraft: (update: (draft: OmnibarDraft) => OmnibarDraft) => void
  close: () => void
}) {
  // Closes as the body would: on Escape or ⌘K anywhere, or when an extension swallows Escape and blurs the input
  const containerRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  useOmnibarCloseKeys(isOpen, keymap, close)
  useCloseOnFocusLoss(isOpen && !inline, containerRef, close, inputRef)

  const header: ReactNode = (
    <div className="kbd-omnibar-header">
      <input
        ref={inputRef}
        type="text"
        className="kbd-omnibar-input"
        value={query}
        onChange={e => { const { value } = e.target; setDraft(d => ({ ...d, query: value, submit: null })) }}
        onKeyDown={e => {
          if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
          e.preventDefault()
          const { nativeEvent } = e
          setDraft(d => ({ ...d, submit: nativeEvent }))
        }}
        onFocus={() => setDraft(d => ({ ...d, focused: true }))}
        onBlur={() => setDraft(d => ({ ...d, focused: false }))}
        placeholder={placeholder}
        aria-label={inline ? placeholder : undefined}
        autoFocus={!inline}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
      />
    </div>
  )
  if (inline) {
    return <div ref={containerRef} className={`${omnibarClassName} kbd-omnibar-inline`} role="search">{header}</div>
  }
  return (
    <div className={backdropClassName} onClick={e => { if (e.target === e.currentTarget) close() }}>
      <div ref={containerRef} className={omnibarClassName} role="dialog" aria-modal="true" aria-label="Command palette">{header}</div>
    </div>
  )
}

/**
 * Modal for browsing and looking up keyboard shortcuts by typing key sequences.
 *
 * Unlike SequenceModal (which auto-executes when a complete sequence is entered),
 * LookupModal lets you browse all available shortcuts and select one to execute.
 *
 * - Press keys to filter to matching sequences
 * - Use arrow keys to navigate results
 * - Press Enter to execute selected action
 * - Press Escape to close or clear filter
 * - Press Backspace to remove last key from filter
 *
 * Its body loads on demand; see `HotkeysConfig.preload`.
 */
export function LookupModal({ defaultBinding = 'meta+shift+k' }: LookupModalProps = {}) {
  const { builtinGroup, isLookupOpen, toggleLookup, preload, registry } = useHotkeysContext()

  // Register the lookup modal trigger action
  useAction(ACTION_LOOKUP, {
    label: 'Key lookup',
    group: builtinGroup,
    sortOrder: 2,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: useCallback(() => toggleLookup(), [toggleLookup]),
  })

  const mounted = useSticky(isLookupOpen)
  const Body = useLazyBody(lookupModalBody, mounted, preload, registry.keymap, ACTION_LOOKUP)
  return Body && mounted ? <Body /> : null
}
