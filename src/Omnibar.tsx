import { Fragment, KeyboardEvent, MouseEvent, ReactNode, RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ACTION_MODE_PREFIX, ACTION_OMNIBAR, DEFAULT_BUILTIN_GROUP } from './constants'
import { useMaybeHotkeysContext } from './HotkeysProvider'
import { ModifierIcon } from './ModifierIcons'
import { useAction } from './useAction'
import { useCloseOnFocusLoss } from './useCloseOnFocusLoss'
import { useOmnibar, RemoteOmnibarResult, EndpointPaginationInfo } from './useOmnibar'
import { useParamEntry } from './useParamEntry'
import { formatKeyForDisplay, getActionBindings, isSequence, parseHotkeyString, parseKeySeq } from './utils'
import type { SeqElem, OmnibarEntry } from './types'
import type { ActionRegistry, ActionSearchResult, HotkeySequence, SequenceCompletion } from './types'
import { combinationsMatch, eventToCombination, type HandlerMap, type HotkeyMap } from './useHotkeys'
import { resolveHref, type OmnibarExecutionEvent } from './omnibarNavigation'
import { EntrySnippet, ResultMain } from './OmnibarResultContent'
import { OmnibarNewTabHint, OmnibarResultRow } from './OmnibarResultRow'

const EMPTY_KEYMAP: HotkeyMap = {}

/** A `renderDetails` result in its line (none for `null`/`false`) */
const customDetails = (node: ReactNode) =>
  node === null || node === undefined || node === false ? null : <span className="kbd-omnibar-result-details">{node}</span>

export interface OmnibarProps {
  /**
   * Registry of available actions.
   * If not provided, uses actions from HotkeysContext.
   */
  actions?: ActionRegistry
  /**
   * Handlers for actions.
   * If not provided, uses handlers from HotkeysContext, falling back to executeAction.
   */
  handlers?: HandlerMap
  /**
   * Current keymap (to show bindings in results).
   * If not provided, uses keymap from HotkeysContext.
   */
  keymap?: HotkeyMap
  /**
   * Default keybinding to open omnibar (default: 'meta+k').
   * Users can override this in the shortcuts modal.
   * Set to empty string to disable.
   */
  defaultBinding?: string
  /**
   * Control visibility externally.
   * If not provided, uses isOmnibarOpen from HotkeysContext.
   */
  isOpen?: boolean
  /** Called when omnibar opens */
  onOpen?: () => void
  /**
   * Called when omnibar closes.
   * If not provided, uses closeOmnibar from HotkeysContext.
   */
  onClose?: () => void
  /**
   * Called when a local action is executed.
   * If not provided, uses executeAction from HotkeysContext.
   */
  onExecute?: (actionId: string, captures?: number[], event?: globalThis.KeyboardEvent) => void
  /**
   * Called when a remote omnibar entry is executed.
   * Use this to handle navigation for entries with `href`.
   */
  onExecuteRemote?: (entry: OmnibarEntry, event?: OmnibarExecutionEvent) => void
  /** Hard cap on results. Omit for infinite scroll (default, renders 25 at a time). */
  maxResults?: number
  /** Placeholder text for input (default: 'Type a command...') */
  placeholder?: string
  /**
   * Replace a local action result's row content, keeping the default chrome
   * (input, list, keyboard handling, row click / link behavior). Default: the
   * highlighted label, a snippet line when the match isn't in the label (see
   * `ActionSearchResult.matches`), the group, and bindings.
   */
  renderResult?: (result: ActionSearchResult, state: OmnibarResultRenderState) => ReactNode
  /** Like `renderResult`, for endpoint (remote) results. */
  renderRemoteResult?: (result: RemoteOmnibarResult, state: OmnibarResultRenderState) => ReactNode
  /**
   * Replace only a local result's details line (under its label), keeping the rest of the default row. Default: a
   * snippet of the field that matched, when it wasn't the label (`<ResultSnippet>`). Return `null` for no line.
   */
  renderDetails?: (result: ActionSearchResult, state: OmnibarResultRenderState) => ReactNode
  /**
   * Like `renderDetails`, for endpoint results. Default: the entry's first `snippet` (`<EntrySnippet>`), else a
   * snippet of a matching keyword. E.g. `<ResultContext hits={entrySnippets(r.entry.snippet, query)} />` for every
   * matching section.
   */
  renderRemoteDetails?: (result: RemoteOmnibarResult, state: OmnibarResultRenderState) => ReactNode
  /** Custom render function, replacing the whole UI (see `useOmnibar` for a fully headless API) */
  children?: (props: OmnibarRenderProps) => ReactNode
  /** CSS class for the backdrop */
  backdropClassName?: string
  /** CSS class for the omnibar container */
  omnibarClassName?: string
  /**
   * Render in the page flow (e.g. a search box in a top nav) instead of as a
   * modal: the input is always visible, and results drop down below it while
   * it's active. It shares the provider's open state, so ⌘K, `SpeedDial` and
   * `SearchTrigger` focus it. Mount it instead of the modal `<Omnibar>`, not
   * alongside it. With `children`, the render function is called even while
   * closed (check `isOpen`).
   */
  inline?: boolean
}

export interface OmnibarResultRenderState {
  /** Whether this row is the keyboard selection */
  selected: boolean
  query: string
}

export interface OmnibarRenderProps {
  /** Whether the palette is open. Always true unless `inline`: a modal palette renders only while open. */
  isOpen: boolean
  /** Open the palette */
  open: () => void
  query: string
  setQuery: (query: string) => void
  /** Local action search results */
  results: ActionSearchResult[]
  /** Remote endpoint results */
  remoteResults: RemoteOmnibarResult[]
  /** Whether remote endpoints are being queried */
  isLoadingRemote: boolean
  /** Pagination info per endpoint */
  endpointPagination: Map<string, EndpointPaginationInfo>
  /** Load more results for a specific endpoint */
  loadMore: (endpointId: string) => void
  /** Currently selected index (across local + remote) */
  selectedIndex: number
  /** Total number of results (local + remote) */
  totalResults: number
  selectNext: () => void
  selectPrev: () => void
  execute: (actionId?: string, captures?: number[], event?: OmnibarExecutionEvent) => void
  close: () => void
  completions: SequenceCompletion[]
  pendingKeys: HotkeySequence
  isAwaitingSequence: boolean
  inputRef: RefObject<HTMLInputElement | null>
  /** Action ID pending parameter entry */
  pendingParamAction: string | null
  /** Submit parameter value */
  submitParam: (value: number) => void
  /** Cancel parameter entry */
  cancelParam: () => void
}

/**
 * Render a single sequence element
 */
function SeqElemBadge({ elem }: { elem: SeqElem }) {
  if (elem.type === 'digit') {
    return <span className="kbd-placeholder" title="Any single digit (0-9)">#</span>
  }
  if (elem.type === 'digits') {
    return <span className="kbd-placeholder" title="One or more digits (0-9)">##</span>
  }
  if (elem.type === 'float') {
    return <span className="kbd-placeholder" title="A number (integer or decimal)">#.#</span>
  }
  // Regular key with modifiers
  return (
    <>
      {elem.modifiers.meta && <ModifierIcon modifier="meta" className="kbd-modifier-icon" />}
      {elem.modifiers.ctrl && <ModifierIcon modifier="ctrl" className="kbd-modifier-icon" />}
      {elem.modifiers.alt && <ModifierIcon modifier="alt" className="kbd-modifier-icon" />}
      {elem.modifiers.shift && <ModifierIcon modifier="shift" className="kbd-modifier-icon" />}
      <span>{formatKeyForDisplay(elem.key)}</span>
    </>
  )
}

/**
 * Render a key binding with modifier icons and digit placeholders
 */
function BindingBadge({ binding }: { binding: string }) {
  const keySeq = parseKeySeq(binding)

  return (
    <kbd className="kbd-kbd">
      {keySeq.map((elem, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="kbd-sequence-sep"> </span>}
          <SeqElemBadge elem={elem} />
        </Fragment>
      ))}
    </kbd>
  )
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
export function Omnibar({
  actions: actionsProp,
  handlers: handlersProp,
  keymap: keymapProp,
  defaultBinding = 'meta+k',
  isOpen: isOpenProp,
  onOpen: onOpenProp,
  onClose: onCloseProp,
  onExecute: onExecuteProp,
  onExecuteRemote: onExecuteRemoteProp,
  maxResults,
  placeholder = 'Type a command...',
  renderResult,
  renderRemoteResult,
  renderDetails,
  renderRemoteDetails,
  children,
  backdropClassName = 'kbd-omnibar-backdrop',
  omnibarClassName = 'kbd-omnibar',
  inline = false,
}: OmnibarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  // Try to get context (returns null if not within HotkeysProvider)
  const ctx = useMaybeHotkeysContext()

  // Use context values with prop overrides
  const actions = actionsProp ?? ctx?.registry.actionRegistry ?? {}
  const keymap = keymapProp ?? ctx?.registry.keymap ?? EMPTY_KEYMAP

  // Register the omnibar trigger action (only works within HotkeysProvider)
  useAction(ACTION_OMNIBAR, {
    label: 'Command palette',
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    sortOrder: 1,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: useCallback(() => ctx?.toggleOmnibar(), [ctx?.toggleOmnibar]),
  })

  // Create execute handler that falls back to context
  const handleExecute = useCallback((actionId: string, captures?: number[], event?: globalThis.KeyboardEvent) => {
    if (onExecuteProp) {
      onExecuteProp(actionId, captures, event)
    } else if (ctx?.executeAction) {
      ctx.executeAction(actionId, captures, event)
    } else {
      const href = resolveHref(actions[actionId]?.href)
      if (href && !handlersProp?.[actionId]) window.location.assign(href)
    }
  }, [onExecuteProp, ctx, actions, handlersProp])

  // Create close handler that falls back to context
  const handleClose = useCallback(() => {
    if (onCloseProp) {
      onCloseProp()
    } else if (ctx?.closeOmnibar) {
      ctx.closeOmnibar()
    }
  }, [onCloseProp, ctx])

  // Create open handler that falls back to context
  const handleOpen = useCallback(() => {
    if (onOpenProp) {
      onOpenProp()
    } else if (ctx?.openOmnibar) {
      ctx.openOmnibar()
    }
  }, [onOpenProp, ctx])

  // Create remote execute handler
  const handleExecuteRemote = useCallback((entry: OmnibarEntry, event?: OmnibarExecutionEvent) => {
    if (onExecuteRemoteProp) {
      onExecuteRemoteProp(entry, event)
    } else if ('href' in entry && entry.href) {
      // Default behavior: navigate to href using window.location
      window.location.href = entry.href
    }
  }, [onExecuteRemoteProp])

  const {
    isOpen: internalIsOpen,
    close,
    query,
    setQuery,
    results,
    remoteResults,
    isLoadingRemote,
    endpointPagination,
    loadMore,
    selectedIndex,
    totalResults,
    selectNext,
    selectPrev,
    execute,
    completions,
    pendingKeys,
    isAwaitingSequence,
    pendingParamAction,
    submitParam,
    cancelParam,
  } = useOmnibar({
    actions,
    handlers: handlersProp,
    keymap,
    openKey: '', // Trigger is handled via useAction, not useOmnibar
    enabled: false,
    onOpen: handleOpen,
    onClose: handleClose,
    onExecute: handleExecute,
    onExecuteRemote: handleExecuteRemote,
    maxResults,
    endpointsRegistry: ctx?.endpointsRegistry,
    recentActionIds: ctx?.recentActionIds,
    isEnabled: ctx?.registry.isActionEnabled,
    // Re-read live `enabled` state each time the (externally owned) omnibar opens
    refreshKey: isOpenProp ?? ctx?.isOmnibarOpen,
  })

  // Use prop, then context, then internal state
  const isOpen = isOpenProp ?? ctx?.isOmnibarOpen ?? internalIsOpen

  // An inline palette isn't a modal: the provider skips back-button history for it
  const registerInlineOmnibar = ctx?.registerInlineOmnibar
  useEffect(() => inline ? registerInlineOmnibar?.() : undefined, [inline, registerInlineOmnibar])

  // Inline: when it closes (Escape, executing, ⌘K), hand the keyboard back to the page
  const wasOpenRef = useRef(isOpen)
  useEffect(() => {
    const active = document.activeElement
    if (inline && wasOpenRef.current && !isOpen && active instanceof HTMLElement && containerRef.current?.contains(active)) {
      active.blur()
    }
    wasOpenRef.current = isOpen
  }, [inline, isOpen])

  // Inline: close when focus leaves the box (Tab, or a click elsewhere)
  const handleInlineBlur = useCallback((e: React.FocusEvent) => {
    if (isOpen && !pendingParamAction && !containerRef.current?.contains(e.relatedTarget as Node | null)) close()
  }, [isOpen, pendingParamAction, close])
  const openOnInput = useCallback(() => {
    if (inline && !isOpen) handleOpen()
  }, [inline, isOpen, handleOpen])

  // Ref for the results container (IntersectionObserver root)
  const resultsContainerRef = useRef<HTMLDivElement | null>(null)

  // Infinite scroll for local results: render a page at a time
  const PAGE_SIZE = 25
  const [renderedCount, setRenderedCount] = useState(PAGE_SIZE)
  const localSentinelRef = useRef<HTMLDivElement | null>(null)

  // Reset rendered count when query changes
  useEffect(() => {
    setRenderedCount(PAGE_SIZE)
  }, [query])

  // Expand rendered count when arrow key selection approaches the boundary
  useEffect(() => {
    if (selectedIndex >= renderedCount - 5 && renderedCount < results.length) {
      setRenderedCount(prev => Math.min(prev + PAGE_SIZE, results.length))
    }
  }, [selectedIndex, renderedCount, results.length])

  const visibleResults = renderedCount < results.length ? results.slice(0, renderedCount) : results
  const hasMoreLocal = renderedCount < results.length

  // Refs for sentinel elements (one per endpoint with scroll mode)
  const sentinelRefs = useRef<Map<string, HTMLDivElement | null>>(new Map())

  // Group remote results by endpoint for rendering sentinels
  const remoteResultsByEndpoint = useMemo(() => {
    const grouped = new Map<string, RemoteOmnibarResult[]>()
    for (const result of remoteResults) {
      const existing = grouped.get(result.endpointId) ?? []
      existing.push(result)
      grouped.set(result.endpointId, existing)
    }
    return grouped
  }, [remoteResults])

  // Note: Browser back button handling is centralized in HotkeysProvider

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      // Slight delay to ensure DOM is ready
      requestAnimationFrame(() => {
        inputRef.current?.focus()
      })
    }
  }, [isOpen])

  // Parameter entry for actions with digit placeholders
  const handleParamSubmit = useCallback((actionId: string, captures: number[]) => {
    submitParam(captures[0])
  }, [submitParam])

  const handleParamCancel = useCallback(() => {
    cancelParam()
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [cancelParam])

  const paramEntry = useParamEntry({
    onSubmit: handleParamSubmit,
    onCancel: handleParamCancel,
  })

  // Start param entry when useOmnibar sets pendingParamAction
  useEffect(() => {
    if (pendingParamAction) {
      const label = results.find(r => r.id === pendingParamAction)?.action.label ?? pendingParamAction
      paramEntry.startParamEntry({ id: pendingParamAction, label })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingParamAction])

  // IntersectionObserver for scroll-based pagination
  useEffect(() => {
    if (!isOpen) return

    const container = resultsContainerRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue

          // Get endpoint ID from data attribute
          const endpointId = (entry.target as HTMLElement).dataset.endpointId
          if (!endpointId) continue

          // Check if this endpoint uses scroll mode and has more results
          const paginationInfo = endpointPagination.get(endpointId)
          if (!paginationInfo) continue
          if (paginationInfo.mode !== 'scroll') continue
          if (!paginationInfo.hasMore) continue
          if (paginationInfo.isLoading) continue

          // Load more!
          loadMore(endpointId)
        }
      },
      {
        root: container,
        rootMargin: '100px', // Trigger slightly before sentinel is visible
        threshold: 0,
      },
    )

    // Observe all sentinel elements
    for (const [_endpointId, sentinel] of sentinelRefs.current) {
      if (sentinel) {
        observer.observe(sentinel)
      }
    }

    return () => observer.disconnect()
  }, [isOpen, endpointPagination, loadMore])

  // IntersectionObserver for local results infinite scroll
  useEffect(() => {
    if (!isOpen || !hasMoreLocal) return
    const container = resultsContainerRef.current
    const sentinel = localSentinelRef.current
    if (!container || !sentinel) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRenderedCount(prev => Math.min(prev + PAGE_SIZE, results.length))
        }
      },
      { root: container, rootMargin: '100px', threshold: 0 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [isOpen, hasMoreLocal, results.length])

  // The omnibar's own modifier bindings (⌘K) close it again. Provider hotkeys are paused while it's open, so the
  // toggle action can't. Plain-key bindings are left alone: they're typed into the query.
  const closeCombos = useMemo(() => (getActionBindings(keymap).get(ACTION_OMNIBAR) ?? [])
    .filter(b => !isSequence(b))
    .map(b => parseHotkeyString(b)[0])
    .filter(c => c.modifiers.ctrl || c.modifiers.meta), [keymap])

  // Global Escape / ⌘K handler to close omnibar (works even if input loses focus)
  useEffect(() => {
    if (!isOpen) return

    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' || closeCombos.some(c => combinationsMatch(eventToCombination(e), c))) {
        e.preventDefault()
        e.stopPropagation()
        close()
      }
    }

    // Use capture phase to catch ESC before other handlers
    document.addEventListener('keydown', handleGlobalKeyDown, true)
    return () => document.removeEventListener('keydown', handleGlobalKeyDown, true)
  }, [isOpen, close, closeCombos])

  // Escape swallowed by an extension (Vimium) blurs the input instead; close then too. Inline closes on any blur.
  useCloseOnFocusLoss(isOpen && !inline, containerRef, close, inputRef)

  // Handle input keydown
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          e.preventDefault()
          close()
          break
        case 'ArrowDown':
          e.preventDefault()
          selectNext()
          break
        case 'ArrowUp':
          e.preventDefault()
          selectPrev()
          break
        case 'Enter':
          e.preventDefault()
          execute(undefined, undefined, e.nativeEvent)
          break
      }
    },
    [close, selectNext, selectPrev, execute],
  )

  // Close on backdrop click
  const handleBackdropClick = useCallback(
    (e: MouseEvent) => {
      if (e.target === e.currentTarget) {
        close()
      }
    },
    [close],
  )

  if (!isOpen && !inline) return null

  // Custom render
  if (children) {
    return (
      <>
        {children({
          isOpen,
          open: handleOpen,
          query,
          setQuery,
          results,
          remoteResults,
          isLoadingRemote,
          endpointPagination,
          loadMore,
          selectedIndex,
          totalResults,
          selectNext,
          selectPrev,
          execute,
          close,
          completions,
          pendingKeys,
          isAwaitingSequence,
          inputRef,
          pendingParamAction,
          submitParam,
          cancelParam,
        })}
      </>
    )
  }

  // Default render: the input, then the results (a dropdown when inline)
  const header = (
    <div className="kbd-omnibar-header">
      {pendingParamAction ? (
      // Parameter entry mode
        <div className="kbd-omnibar-param-entry">
          <span className="kbd-omnibar-param-label">
            {paramEntry.pendingAction?.label ?? results.find(r => r.id === pendingParamAction)?.action.label ?? pendingParamAction}
          </span>
          <input
            ref={paramEntry.paramInputRef}
            type="text"
            inputMode="decimal"
            pattern="[0-9.]*"
            className="kbd-omnibar-param-input"
            value={paramEntry.paramValue}
            onChange={(e) => paramEntry.setParamValue(e.target.value)}
            onKeyDown={paramEntry.handleParamKeyDown}
            placeholder="Enter value..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
          <span className="kbd-omnibar-param-hint">↵ to confirm · Esc to cancel</span>
        </div>
      ) : (
        <input
          ref={inputRef}
          type="text"
          className="kbd-omnibar-input"
          value={query}
          onChange={(e) => { setQuery(e.target.value); openOnInput() }}
          onFocus={inline ? openOnInput : undefined}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={inline ? placeholder : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      )}
      {isOpen && (
        <button
          type="button"
          className="kbd-omnibar-close"
          onClick={close}
          aria-label="Close"
        >
            ×
        </button>
      )}
    </div>
  )

  const body = (
    <>
      {isOpen && <div
        className="kbd-omnibar-results"
        ref={resultsContainerRef}
        // Inline: keep focus in the input while clicking a result
        onMouseDown={inline ? e => e.preventDefault() : undefined}
      >
        {totalResults === 0 && !isLoadingRemote ? (
          <div className="kbd-omnibar-no-results">
            {query ? 'No matching commands' : 'Start typing to search commands...'}
          </div>
        ) : (
          <>
            {/* Local action results */}
            {visibleResults.map((result, i) => {
              const modeId = result.mode
              const modeInfo = modeId && ctx?.modes ? ctx.modes.get(modeId) : undefined
              const isModeInactive = modeId && ctx?.activeMode !== modeId
              // Skip mode activation actions (they're internal)
              if (result.id.startsWith(ACTION_MODE_PREFIX)) return null

              return (
                <OmnibarResultRow
                  key={result.id}
                  href={result.action.href}
                  onNavigate={close}
                  className={`kbd-omnibar-result ${i === selectedIndex ? 'selected' : ''}${isModeInactive ? ' kbd-mode-inactive' : ''}`}
                  onExecute={event => execute(result.id, undefined, event)}
                >
                  {renderResult ? renderResult(result, { selected: i === selectedIndex, query }) : <>
                    <ResultMain
                      label={result.action.label}
                      labelMatches={result.labelMatches}
                      matches={result.matches}
                      details={renderDetails ? customDetails(renderDetails(result, { selected: i === selectedIndex, query })) : undefined}
                    />
                    {modeInfo && (
                      <span
                        className="kbd-mode-badge"
                        style={modeInfo.config.color ? { '--kbd-mode-color': modeInfo.config.color } as React.CSSProperties : undefined}
                      >
                        {modeInfo.config.label}
                      </span>
                    )}
                    {!modeInfo && result.action.group && (
                      <span className="kbd-omnibar-result-category">
                        {result.action.group}
                      </span>
                    )}
                    {result.bindings.length > 0 && (
                      <div className="kbd-omnibar-result-bindings">
                        {result.bindings.slice(0, 2).map((binding) => (
                          <BindingBadge key={binding} binding={binding} />
                        ))}
                      </div>
                    )}
                  </>}
                </OmnibarResultRow>
              )
            })}

            {/* Infinite scroll sentinel for local results */}
            {hasMoreLocal && (
              <div
                ref={localSentinelRef}
                className="kbd-omnibar-pagination"
              >
                <span className="kbd-omnibar-pagination-info">
                  {visibleResults.length} of {results.length}
                </span>
              </div>
            )}

            {/* Remote endpoint results grouped by endpoint */}
            {(() => {
              let remoteIndex = 0
              return Array.from(remoteResultsByEndpoint.entries()).map(([endpointId, endpointResults]) => {
                const paginationInfo = endpointPagination.get(endpointId)
                const showPagination = paginationInfo?.mode === 'scroll' && paginationInfo.total !== undefined

                return (
                  <Fragment key={endpointId}>
                    {endpointResults.map((result) => {
                      const absoluteIndex = results.length + remoteIndex
                      remoteIndex++
                      // Custom details, else the entry's snippet, else (undefined) a matching keyword's
                      const details = renderRemoteDetails
                        ? customDetails(renderRemoteDetails(result, { selected: absoluteIndex === selectedIndex, query }))
                        : result.entry.snippet !== undefined ? <EntrySnippet snippet={result.entry.snippet} query={query} /> : undefined
                      return (
                        <OmnibarResultRow
                          key={result.id}
                          href={result.entry.href}
                          onNavigate={close}
                          className={`kbd-omnibar-result ${absoluteIndex === selectedIndex ? 'selected' : ''}`}
                          onExecute={event => execute(result.id, undefined, event)}
                        >
                          {renderRemoteResult ? renderRemoteResult(result, { selected: absoluteIndex === selectedIndex, query }) : <>
                            <ResultMain
                              label={result.entry.label}
                              labelMatches={result.labelMatches}
                              matches={result.matches}
                              fields={['keyword']}
                              details={details}
                            />
                            {result.entry.group && (
                              <span className="kbd-omnibar-result-category">
                                {result.entry.group}
                              </span>
                            )}
                            {result.entry.description && (
                              <span className="kbd-omnibar-result-description">
                                {result.entry.description}
                              </span>
                            )}
                          </>}
                        </OmnibarResultRow>
                      )
                    })}

                    {/* Pagination info and sentinel for scroll mode */}
                    {paginationInfo?.mode === 'scroll' && (
                      <div
                        className="kbd-omnibar-pagination"
                        ref={(el) => sentinelRefs.current.set(endpointId, el)}
                        data-endpoint-id={endpointId}
                      >
                        {paginationInfo.isLoading ? (
                          <span className="kbd-omnibar-pagination-loading">Loading more...</span>
                        ) : showPagination ? (
                          <span className="kbd-omnibar-pagination-info">
                            {paginationInfo.loaded} of {paginationInfo.total}
                          </span>
                        ) : paginationInfo.hasMore ? (
                          <span className="kbd-omnibar-pagination-more">Scroll for more...</span>
                        ) : null}
                      </div>
                    )}
                  </Fragment>
                )
              })
            })()}

            {/* Loading indicator for initial load */}
            {isLoadingRemote && remoteResults.length === 0 && (
              <div className="kbd-omnibar-loading">
                Searching...
              </div>
            )}
          </>
        )}
      </div>}
      {isOpen && !pendingParamAction && (selectedIndex < results.length
        ? results[selectedIndex]?.action.href
        : remoteResults[selectedIndex - results.length]?.entry.href) && <OmnibarNewTabHint />}
    </>
  )

  if (inline) {
    return (
      <div
        ref={containerRef}
        className={`${omnibarClassName} kbd-omnibar-inline`}
        data-open={isOpen || undefined}
        role="search"
        onBlur={handleInlineBlur}
      >
        {header}
        {isOpen && <div className="kbd-omnibar-dropdown">{body}</div>}
      </div>
    )
  }

  return (
    <div className={backdropClassName} onClick={handleBackdropClick}>
      <div ref={containerRef} className={omnibarClassName} role="dialog" aria-modal="true" aria-label="Command palette">
        {header}
        {body}
      </div>
    </div>
  )
}
