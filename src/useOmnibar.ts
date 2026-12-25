import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useHotkeys, HotkeyMap, HandlerMap } from './useHotkeys'

const { max, min } = Math
import { searchActions, getSequenceCompletions, fuzzyMatch, getActionBindings, hasAnyPlaceholderBindings, literalTier, queryTerms } from './utils'
import type { WeightedMatch } from './utils'
import type { ActionRegistry, ActionSearchResult, EndpointPaginationMode, FieldMatch, HotkeySequence, MatchField, OmnibarEntry } from './types'
import type { SequenceCompletion } from './types'
import type { EndpointQueryResult, OmnibarEndpointsRegistryValue } from './OmnibarEndpointsRegistry'
import { executionKeyEvent, openHref, opensNewContext, resolveHref, type OmnibarExecutionEvent } from './omnibarNavigation'

/** Default debounce time for remote queries */
const DEFAULT_DEBOUNCE_MS = 150

/**
 * Pagination state for a single endpoint
 */
interface EndpointState {
  entries: OmnibarEntry[]
  offset: number
  total?: number
  hasMore?: boolean
  isLoading: boolean
}

/**
 * Result from remote endpoint, normalized for display
 */
export interface RemoteOmnibarResult {
  /** Unique ID (prefixed with endpoint ID) */
  id: string
  /** Entry data from endpoint */
  entry: OmnibarEntry
  /** Endpoint ID this came from */
  endpointId: string
  /** Priority from endpoint config */
  priority: number
  /** Match score within its `tier` */
  score: number
  /** How the query matched, as for actions (`ActionSearchResult.tier`): label words, words anywhere, subsequences */
  tier: 1 | 2 | 3
  /** Matched ranges in label for highlighting */
  labelMatches: Array<[number, number]>
  /** Every field the query matched (`label`, `description`, `keyword`), best first */
  matches: FieldMatch[]
}

/**
 * The omnibar's selected result: a local action, or an endpoint entry (e.g. for a preview pane)
 */
export type OmnibarSelection =
  | { type: 'local', result: ActionSearchResult }
  | { type: 'remote', result: RemoteOmnibarResult }

/**
 * Pagination info for an endpoint's results group
 */
export interface EndpointPaginationInfo {
  endpointId: string
  loaded: number
  total?: number
  hasMore: boolean
  isLoading: boolean
  mode: EndpointPaginationMode
}

export interface UseOmnibarOptions {
  /** Registry of available actions */
  actions: ActionRegistry
  /** Handlers for actions (optional - if not provided, use onExecute callback) */
  handlers?: HandlerMap
  /** Current keymap (to show bindings in results) */
  keymap?: HotkeyMap
  /** Hotkey to open omnibar (default: 'meta+k') */
  openKey?: string
  /** Whether omnibar hotkey is enabled (default: true) */
  enabled?: boolean
  /** Called when an action is executed (if handlers not provided, or in addition to) */
  onExecute?: (actionId: string, captures?: number[], event?: KeyboardEvent) => void
  /** Called when a remote entry is executed */
  onExecuteRemote?: (entry: OmnibarEntry, event?: OmnibarExecutionEvent) => void
  /** Called when omnibar opens */
  onOpen?: () => void
  /** Called when omnibar closes */
  onClose?: () => void
  /** Hard cap on results. Omit for no limit (component handles pagination). */
  maxResults?: number
  /** Remote endpoints registry (optional - enables remote search) */
  endpointsRegistry?: OmnibarEndpointsRegistryValue
  /** Debounce time for remote queries in ms (default: 150) */
  debounceMs?: number
  /** Recently executed action IDs to show first when query is empty */
  recentActionIds?: string[]
  /**
   * Live enabled check (e.g. the registry's `isActionEnabled`). `enabled` is
   * tracked out-of-band (toggling it doesn't bump the registry), so without this
   * results use the registration-time `actions[id].enabled` snapshot.
   */
  isEnabled?: (id: string) => boolean
  /**
   * Local results recompute when this changes. Pass the omnibar's (externally
   * owned) open state, so a live `isEnabled` is re-read each time it opens —
   * `isEnabled` is ref-backed, so its changes don't otherwise trigger a recompute.
   */
  refreshKey?: unknown
}

export interface UseOmnibarResult {
  /** Whether omnibar is open */
  isOpen: boolean
  /** Open the omnibar */
  open: () => void
  /** Close the omnibar */
  close: () => void
  /** Toggle the omnibar */
  toggle: () => void
  /** Current search query */
  query: string
  /** Set the search query */
  setQuery: (query: string) => void
  /** Local action search results (filtered and sorted) */
  results: ActionSearchResult[]
  /** Remote endpoint results */
  remoteResults: RemoteOmnibarResult[]
  /** Whether any remote endpoint is loading (initial or more) */
  isLoadingRemote: boolean
  /** Pagination info per endpoint */
  endpointPagination: Map<string, EndpointPaginationInfo>
  /** Load more results for a specific endpoint */
  loadMore: (endpointId: string) => void
  /** Currently selected result index (across local + remote) */
  selectedIndex: number
  /** The selected result (`null` when there are none) */
  selected: OmnibarSelection | null
  /** Total number of results (local + remote) */
  totalResults: number
  /** Select the next result */
  selectNext: () => void
  /** Select the previous result */
  selectPrev: () => void
  /** Execute the selected action (or a specific action by ID, with optional captures) */
  execute: (actionId?: string, captures?: number[], event?: OmnibarExecutionEvent) => void
  /** Reset selection to first result */
  resetSelection: () => void
  /** Sequence completions based on pending keys */
  completions: SequenceCompletion[]
  /** Keys pressed so far in current sequence (from useHotkeys) */
  pendingKeys: HotkeySequence
  /** Whether currently awaiting more keys in a sequence */
  isAwaitingSequence: boolean
  /** Action ID pending parameter entry (null if not awaiting input) */
  pendingParamAction: string | null
  /** Submit parameter value for pending action */
  submitParam: (value: number) => void
  /** Cancel parameter entry */
  cancelParam: () => void
}

/**
 * Hook for implementing an omnibar/command palette.
 *
 * @example
 * ```tsx
 * const ACTIONS: ActionRegistry = {
 *   'metric:temp': { label: 'Temperature', category: 'Metrics' },
 *   'metric:co2': { label: 'CO₂', category: 'Metrics' },
 *   'save': { label: 'Save', description: 'Save current settings' },
 * }
 *
 * function App() {
 *   const {
 *     isOpen, open, close,
 *     query, setQuery,
 *     results,
 *     selectedIndex, selectNext, selectPrev,
 *     execute,
 *   } = useOmnibar({
 *     actions: ACTIONS,
 *     handlers: HANDLERS,
 *     keymap: KEYMAP,
 *   })
 *
 *   return (
 *     <>
 *       {isOpen && (
 *         <div className="omnibar">
 *           <input
 *             value={query}
 *             onChange={e => setQuery(e.target.value)}
 *             onKeyDown={e => {
 *               if (e.key === 'ArrowDown') selectNext()
 *               if (e.key === 'ArrowUp') selectPrev()
 *               if (e.key === 'Enter') execute()
 *               if (e.key === 'Escape') close()
 *             }}
 *           />
 *           {results.map((result, i) => (
 *             <div
 *               key={result.id}
 *               className={i === selectedIndex ? 'selected' : ''}
 *               onClick={() => execute(result.id)}
 *             >
 *               {result.action.label}
 *               {result.bindings.length > 0 && (
 *                 <kbd>{result.bindings[0]}</kbd>
 *               )}
 *             </div>
 *           ))}
 *         </div>
 *       )}
 *     </>
 *   )
 * }
 * ```
 */
export function useOmnibar(options: UseOmnibarOptions): UseOmnibarResult {
  const {
    actions,
    handlers,
    keymap = {},
    openKey = 'meta+k',
    enabled = true,
    onExecute,
    onExecuteRemote,
    onOpen,
    onClose,
    maxResults,
    endpointsRegistry,
    debounceMs = DEFAULT_DEBOUNCE_MS,
    recentActionIds = [],
    isEnabled,
    refreshKey,
  } = options

  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  // Per-endpoint pagination state
  const [endpointStates, setEndpointStates] = useState<Map<string, EndpointState>>(new Map())
  // Pending parameter entry (for placeholder actions)
  const [pendingParamAction, setPendingParamAction] = useState<string | null>(null)

  // Refs for stable callbacks
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  const onExecuteRef = useRef(onExecute)
  onExecuteRef.current = onExecute

  const onExecuteRemoteRef = useRef(onExecuteRemote)
  onExecuteRemoteRef.current = onExecuteRemote

  // Refs for abort controller, debounce timer, and current query
  const abortControllerRef = useRef<AbortController | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentQueryRef = useRef(query)
  currentQueryRef.current = query

  // Register omnibar hotkey
  const omnibarKeymap = useMemo(() => {
    if (!enabled) return {}
    return { [openKey]: 'omnibar:toggle' }
  }, [enabled, openKey])

  const { pendingKeys, isAwaitingSequence } = useHotkeys(
    omnibarKeymap,
    {
      'omnibar:toggle': () => {
        setIsOpen(prev => {
          const next = !prev
          if (next) {
            onOpen?.()
          } else {
            onClose?.()
          }
          return next
        })
      },
    },
    { enabled },
  )

  // Search results (local actions)
  const results = useMemo(() => {
    const allResults = searchActions(query, actions, keymap, isEnabled)

    // When query is empty, show recent actions first
    if (!query.trim() && recentActionIds.length > 0) {
      // Build a map of action -> bindings for lookup
      const actionBindings = getActionBindings(keymap)

      // Build results for recent actions that still exist and are enabled
      const recentResults: ActionSearchResult[] = []
      const recentIdSet = new Set<string>()

      for (const actionId of recentActionIds) {
        const action = actions[actionId]
        const actionEnabled = isEnabled ? isEnabled(actionId) : action?.enabled !== false
        if (action && actionEnabled) {
          const bindings = actionBindings.get(actionId) ?? []
          const hasPlaceholders = hasAnyPlaceholderBindings(bindings)
          recentResults.push({
            id: actionId,
            action,
            bindings,
            score: 1000, // High score to ensure they appear first
            labelMatches: [],
            matches: [],
            ...(hasPlaceholders && { hasPlaceholders: true }),
          })
          recentIdSet.add(actionId)
        }
      }

      // Filter out recents from the rest of the results to avoid duplicates
      const otherResults = allResults.filter(r => !recentIdSet.has(r.id))

      const merged = [...recentResults, ...otherResults]
      return maxResults != null ? merged.slice(0, maxResults) : merged
    }

    return maxResults != null ? allResults.slice(0, maxResults) : allResults
    // `isOpen` / `refreshKey` aren't read: they're recompute triggers, so a
    // ref-backed `isEnabled` is re-read when the omnibar opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, actions, keymap, maxResults, recentActionIds, isEnabled, isOpen, refreshKey])

  // Query endpoints - sync immediately, async debounced
  useEffect(() => {
    // Clear any pending debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }

    // Abort any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    // Skip if no endpoints registry
    if (!endpointsRegistry) {
      setEndpointStates(new Map())
      return
    }

    // Separate sync and async endpoints
    const syncEndpoints: string[] = []
    const asyncEndpoints: string[] = []
    for (const [id, ep] of endpointsRegistry.endpoints) {
      if (ep.config.isSync) {
        syncEndpoints.push(id)
      } else {
        asyncEndpoints.push(id)
      }
    }

    // Helper to update state with results
    const updateEndpointState = (epResult: EndpointQueryResult) => {
      const ep = endpointsRegistry.endpoints.get(epResult.endpointId)
      const pageSize = ep?.config.pageSize ?? 10
      return {
        entries: epResult.entries,
        offset: pageSize,
        total: epResult.total,
        hasMore: epResult.hasMore ?? (epResult.total !== undefined ? epResult.entries.length < epResult.total : undefined),
        isLoading: false,
      }
    }

    // Query sync endpoints immediately (no debounce)
    if (syncEndpoints.length > 0) {
      const syncController = new AbortController()
      Promise.all(
        syncEndpoints.map(id =>
          endpointsRegistry.queryEndpoint(id, query, { offset: 0, limit: endpointsRegistry.endpoints.get(id)?.config.pageSize ?? 10 }, syncController.signal)
        )
      ).then(results => {
        if (syncController.signal.aborted) return
        setEndpointStates(prev => {
          const next = new Map(prev)
          for (const result of results) {
            if (result) {
              next.set(result.endpointId, updateEndpointState(result))
            }
          }
          return next
        })
      })
    }

    // Set async endpoints to loading state, preserving existing entries (stale-while-revalidate)
    if (asyncEndpoints.length > 0) {
      setEndpointStates(prev => {
        const next = new Map(prev)
        for (const id of asyncEndpoints) {
          const existing = prev.get(id)
          next.set(id, {
            entries: existing?.entries ?? [],
            offset: existing?.offset ?? 0,
            total: existing?.total,
            hasMore: existing?.hasMore,
            isLoading: true,
          })
        }
        return next
      })

      // Debounce async endpoint queries
      debounceTimerRef.current = setTimeout(async () => {
        const controller = new AbortController()
        abortControllerRef.current = controller

        try {
          const results = await Promise.all(
            asyncEndpoints.map(id =>
              endpointsRegistry.queryEndpoint(id, query, { offset: 0, limit: endpointsRegistry.endpoints.get(id)?.config.pageSize ?? 10 }, controller.signal)
            )
          )

          // Don't update if aborted
          if (controller.signal.aborted) return

          // Update state with results
          setEndpointStates(prev => {
            const next = new Map(prev)
            for (const result of results) {
              if (result) {
                next.set(result.endpointId, updateEndpointState(result))
              }
            }
            return next
          })
        } catch (error) {
          // Ignore abort errors
          if (error instanceof Error && error.name === 'AbortError') return
          console.error('Omnibar endpoint query failed:', error)
          setEndpointStates(prev => {
            const next = new Map(prev)
            for (const id of asyncEndpoints) {
              const state = next.get(id)
              if (state) {
                next.set(id, { ...state, isLoading: false })
              }
            }
            return next
          })
        }
      }, debounceMs)
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [query, endpointsRegistry, debounceMs])

  // Load more results for a specific endpoint
  const loadMore = useCallback(async (endpointId: string) => {
    if (!endpointsRegistry) return

    const currentState = endpointStates.get(endpointId)
    if (!currentState || currentState.isLoading) return
    if (currentState.hasMore === false) return

    const ep = endpointsRegistry.endpoints.get(endpointId)
    if (!ep) return

    const pageSize = ep.config.pageSize ?? 10

    // Set loading state
    setEndpointStates(prev => {
      const next = new Map(prev)
      const state = next.get(endpointId)
      if (state) {
        next.set(endpointId, { ...state, isLoading: true })
      }
      return next
    })

    try {
      const controller = new AbortController()
      const result = await endpointsRegistry.queryEndpoint(
        endpointId,
        currentQueryRef.current,
        { offset: currentState.offset, limit: pageSize },
        controller.signal,
      )

      if (!result) return

      setEndpointStates(prev => {
        const next = new Map(prev)
        const state = next.get(endpointId)
        if (state) {
          next.set(endpointId, {
            entries: [...state.entries, ...result.entries],
            offset: state.offset + pageSize,
            total: result.total ?? state.total,
            hasMore: result.hasMore ?? (result.total !== undefined ? state.entries.length + result.entries.length < result.total : undefined),
            isLoading: false,
          })
        }
        return next
      })
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      console.error(`Omnibar loadMore failed for ${endpointId}:`, error)
      setEndpointStates(prev => {
        const next = new Map(prev)
        const state = next.get(endpointId)
        if (state) {
          next.set(endpointId, { ...state, isLoading: false })
        }
        return next
      })
    }
  }, [endpointsRegistry, endpointStates])

  // Compute flattened remote results from endpoint states. Each endpoint's
  // entries form one contiguous block: rows render grouped by endpoint, and
  // keyboard selection indexes this flat list, so the two orders must agree
  // (no interleaving of same-priority endpoints by score).
  const remoteResults = useMemo(() => {
    if (!endpointsRegistry) return []

    const blocks: Array<{ priority: number; best: RemoteOmnibarResult; results: RemoteOmnibarResult[] }> = []
    const better = (a: RemoteOmnibarResult, b: RemoteOmnibarResult) => a.tier - b.tier || b.score - a.score
    const terms = queryTerms(query)

    for (const [endpointId, state] of endpointStates) {
      // Skip entries for endpoints that no longer exist (were unregistered)
      const endpoint = endpointsRegistry.endpoints.get(endpointId)
      if (!endpoint) continue

      const priority = endpoint.config.priority ?? 0
      const processed: RemoteOmnibarResult[] = []

      for (const entry of state.entries) {
        // Score the entry against the query: literal words first (tiers 1–2), else subsequences (tier 3); the
        // best-weighted field sets the score
        const literal = literalTier(terms, [
          { field: 'label', text: entry.label, weight: 3 },
          ...(entry.description ? [{ field: 'description' as const, text: entry.description, weight: 1.5 }] : []),
          ...(entry.keywords ?? []).map(text => ({ field: 'keyword' as const, text, weight: 2 })),
        ])
        let fieldMatches: WeightedMatch[] = literal.matches
        if (!literal.tier) {
          const matches: WeightedMatch[] = []
          const add = (field: MatchField, text: string, weight: number) => {
            const m = fuzzyMatch(query, text)
            if (m.matched) matches.push({ field, text, ranges: m.ranges, score: m.score, weighted: m.score * weight })
          }
          add('label', entry.label, 3)
          if (entry.description) add('description', entry.description, 1.5)
          for (const keyword of entry.keywords ?? []) add('keyword', keyword, 2)
          matches.sort((a, b) => b.weighted - a.weighted)
          // Keep only the best keyword
          fieldMatches = matches.filter((m, i) => m.field !== 'keyword' || matches.findIndex(o => o.field === 'keyword') === i)
        }
        const score = fieldMatches[0]?.weighted ?? 0
        const labelMatches = fieldMatches.find(m => m.field === 'label')?.ranges ?? []

        processed.push({
          id: `${endpointId}:${entry.id}`,
          entry,
          endpointId,
          priority,
          score: score || 1,
          tier: literal.tier ?? 3,
          labelMatches,
          // An endpoint may match on data the entry doesn't carry; report only what it does
          matches: query ? fieldMatches.map(({ weighted: _, ...m }) => m) : [],
        })
      }
      if (processed.length === 0) continue

      // Within an endpoint: tier, then score (stable), unless it keeps its own order
      if (endpoint.config.sort !== 'none') {
        processed.sort(better)
      }
      const best = processed.reduce((m, r) => (better(r, m) < 0 ? r : m))
      blocks.push({ priority, best, results: processed })
    }

    // Endpoints: priority (desc), then best match (tier, then score); ties keep registration order
    blocks.sort((a, b) => b.priority - a.priority || better(a.best, b.best))
    return blocks.flatMap(b => b.results)
  }, [endpointStates, endpointsRegistry, query])

  // Compute isLoadingRemote
  const isLoadingRemote = useMemo(() => {
    for (const [, state] of endpointStates) {
      if (state.isLoading) return true
    }
    return false
  }, [endpointStates])

  // Compute pagination info per endpoint
  const endpointPagination = useMemo(() => {
    const info = new Map<string, EndpointPaginationInfo>()
    if (!endpointsRegistry) return info

    for (const [endpointId, state] of endpointStates) {
      const ep = endpointsRegistry.endpoints.get(endpointId)
      info.set(endpointId, {
        endpointId,
        loaded: state.entries.length,
        total: state.total,
        hasMore: state.hasMore ?? false,
        isLoading: state.isLoading,
        mode: ep?.config.pagination ?? 'none',
      })
    }

    return info
  }, [endpointStates, endpointsRegistry])

  // Total results count
  const totalResults = results.length + remoteResults.length

  const selected = useMemo((): OmnibarSelection | null => {
    if (selectedIndex < results.length) {
      const result = results[selectedIndex]
      return result ? { type: 'local', result } : null
    }
    const result = remoteResults[selectedIndex - results.length]
    return result ? { type: 'remote', result } : null
  }, [results, remoteResults, selectedIndex])

  // Sequence completions (based on pending keys from main hotkey handler, not omnibar)
  const completions = useMemo(() => {
    return getSequenceCompletions(pendingKeys, keymap, actions, isEnabled)
  }, [pendingKeys, keymap, actions, isEnabled])

  // A new query selects the first result. New results for the same query (an endpoint answering, another page
  // loading) keep the selected one, where it still is.
  const selectedIdRef = useRef<string | null>(null)
  const selectedQueryRef = useRef(query)
  useEffect(() => {
    const id = selectedQueryRef.current === query ? selectedIdRef.current : null
    selectedQueryRef.current = query
    const i = id === null ? -1 : [...results, ...remoteResults].findIndex(r => r.id === id)
    setSelectedIndex(max(i, 0))
  }, [query, results, remoteResults])
  useEffect(() => {
    selectedIdRef.current = selected?.result.id ?? null
  }, [selected])

  const open = useCallback(() => {
    setIsOpen(true)
    setQuery('')
    setSelectedIndex(0)
    onOpen?.()
  }, [onOpen])

  const close = useCallback(() => {
    setIsOpen(false)
    setQuery('')
    setSelectedIndex(0)
    onClose?.()
  }, [onClose])

  const toggle = useCallback(() => {
    setIsOpen(prev => {
      const next = !prev
      if (next) {
        setQuery('')
        setSelectedIndex(0)
        onOpen?.()
      } else {
        onClose?.()
      }
      return next
    })
  }, [onOpen, onClose])

  const selectNext = useCallback(() => {
    setSelectedIndex(prev => min(prev + 1, totalResults - 1))
  }, [totalResults])

  const selectPrev = useCallback(() => {
    setSelectedIndex(prev => max(prev - 1, 0))
  }, [])

  const resetSelection = useCallback(() => {
    setSelectedIndex(0)
  }, [])

  const pendingExecutionEvent = useRef<OmnibarExecutionEvent | undefined>(undefined)

  const executeWithCaptures = useCallback((actionId: string, captures?: number[], event?: OmnibarExecutionEvent) => {
    const href = resolveHref(actions[actionId]?.href)
    close()
    if (href && opensNewContext(event)) {
      openHref(href, event)
      return
    }
    const keyEvent = executionKeyEvent(event)
    if (handlersRef.current?.[actionId]) {
      handlersRef.current[actionId](keyEvent, captures)
    }
    onExecuteRef.current?.(actionId, captures, keyEvent)
    if (href && !handlersRef.current?.[actionId] && !onExecuteRef.current) {
      window.location.assign(href)
    }
  }, [actions, close])

  const execute = useCallback((actionId?: string, captures?: number[], event?: OmnibarExecutionEvent) => {
    const remoteResult = actionId
      ? remoteResults.find(r => r.id === actionId)
      : remoteResults[selectedIndex - results.length]
    if (remoteResult) {
      const entry = remoteResult.entry
      const href = entry.href
      close()
      if (href && opensNewContext(event)) {
        openHref(href, event)
      } else {
        entry.handler?.()
        if (onExecuteRemoteRef.current) onExecuteRemoteRef.current(entry, event)
        else if (href) window.location.assign(href)
      }
      return
    }

    const result = actionId ? results.find(r => r.id === actionId) : results[selectedIndex]
    const id = actionId ?? result?.id
    if (!id) return
    const effectiveCaptures = captures ?? result?.captures

    // Opening a new context only needs the URL, not the handler's captured args.
    if (result?.hasPlaceholders && !effectiveCaptures?.length && !(actions[id]?.href && opensNewContext(event))) {
      pendingExecutionEvent.current = event
      setPendingParamAction(id)
      return
    }
    executeWithCaptures(id, effectiveCaptures, event)
  }, [actions, results, remoteResults, selectedIndex, close, executeWithCaptures])

  const submitParam = useCallback((value: number) => {
    if (pendingParamAction) {
      executeWithCaptures(pendingParamAction, [value], pendingExecutionEvent.current)
      pendingExecutionEvent.current = undefined
      setPendingParamAction(null)
    }
  }, [pendingParamAction, executeWithCaptures])

  const cancelParam = useCallback(() => {
    setPendingParamAction(null)
    pendingExecutionEvent.current = undefined
  }, [])

  // Handle keyboard navigation when open
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle if focused on an input (let the input handle it)
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        // Still handle Escape to close
        if (e.key === 'Escape') {
          e.preventDefault()
          close()
        }
        return
      }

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
          execute(undefined, undefined, e)
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, close, selectNext, selectPrev, execute])

  return {
    isOpen,
    open,
    close,
    toggle,
    query,
    setQuery,
    results,
    remoteResults,
    isLoadingRemote,
    endpointPagination,
    loadMore,
    selectedIndex,
    selected,
    totalResults,
    selectNext,
    selectPrev,
    execute,
    resetSelection,
    completions,
    pendingKeys,
    isAwaitingSequence,
    pendingParamAction,
    submitParam,
    cancelParam,
  }
}
