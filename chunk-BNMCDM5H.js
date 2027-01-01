import { useHotkeys } from './chunk-S3VUIQHV.js';
import { resolveHref, opensNewContext, openHref, executionKeyEvent } from './chunk-YA7LI725.js';
import { resolveModifiers, searchActions, getActionBindings, hasAnyPlaceholderBindings, rankMatch, getSequenceCompletions } from './chunk-33N3GV67.js';
import { useState, useRef, useMemo, useEffect, useCallback } from 'react';

var { max, min } = Math;
var DEFAULT_DEBOUNCE_MS = 150;
function useOmnibar(options) {
  const {
    actions,
    handlers,
    keymap = {},
    openKey = "mod+k",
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
    initialQuery = ""
  } = options;
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [endpointStates, setEndpointStates] = useState(/* @__PURE__ */ new Map());
  const [pendingParamAction, setPendingParamAction] = useState(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const onExecuteRef = useRef(onExecute);
  onExecuteRef.current = onExecute;
  const onExecuteRemoteRef = useRef(onExecuteRemote);
  onExecuteRemoteRef.current = onExecuteRemote;
  const abortControllerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const currentQueryRef = useRef(query);
  currentQueryRef.current = query;
  const omnibarKeymap = useMemo(() => {
    if (!enabled) return {};
    return { [resolveModifiers(openKey)]: "omnibar:toggle" };
  }, [enabled, openKey]);
  const { pendingKeys, isAwaitingSequence } = useHotkeys(
    omnibarKeymap,
    {
      "omnibar:toggle": () => {
        setIsOpen((prev) => {
          const next = !prev;
          if (next) {
            onOpen?.();
          } else {
            onClose?.();
          }
          return next;
        });
      }
    },
    { enabled }
  );
  const results = useMemo(() => {
    const allResults = searchActions(query, actions, keymap, isEnabled);
    if (!query.trim() && recentActionIds.length > 0) {
      const actionBindings = getActionBindings(keymap);
      const recentResults = [];
      const recentIdSet = /* @__PURE__ */ new Set();
      for (const actionId of recentActionIds) {
        const action = actions[actionId];
        const actionEnabled = isEnabled ? isEnabled(actionId) : action?.enabled !== false;
        if (action && actionEnabled) {
          const bindings = actionBindings.get(actionId) ?? [];
          const hasPlaceholders = hasAnyPlaceholderBindings(bindings);
          recentResults.push({
            id: actionId,
            action,
            bindings,
            score: 1e3,
            // High score to ensure they appear first
            labelMatches: [],
            matches: [],
            ...hasPlaceholders && { hasPlaceholders: true }
          });
          recentIdSet.add(actionId);
        }
      }
      const otherResults = allResults.filter((r) => !recentIdSet.has(r.id));
      const merged = [...recentResults, ...otherResults];
      return maxResults != null ? merged.slice(0, maxResults) : merged;
    }
    return maxResults != null ? allResults.slice(0, maxResults) : allResults;
  }, [query, actions, keymap, maxResults, recentActionIds, isEnabled, isOpen, refreshKey]);
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (!endpointsRegistry) {
      setEndpointStates(/* @__PURE__ */ new Map());
      return;
    }
    const syncEndpoints = [];
    const asyncEndpoints = [];
    for (const [id, ep] of endpointsRegistry.endpoints) {
      if (ep.config.isSync) {
        syncEndpoints.push(id);
      } else {
        asyncEndpoints.push(id);
      }
    }
    const updateEndpointState = (epResult) => {
      const ep = endpointsRegistry.endpoints.get(epResult.endpointId);
      const pageSize = ep?.config.pageSize ?? 10;
      return {
        entries: epResult.entries,
        offset: pageSize,
        total: epResult.total,
        hasMore: epResult.hasMore ?? (epResult.total !== void 0 ? epResult.entries.length < epResult.total : void 0),
        isLoading: false
      };
    };
    if (syncEndpoints.length > 0) {
      const syncController = new AbortController();
      Promise.all(
        syncEndpoints.map(
          (id) => endpointsRegistry.queryEndpoint(id, query, { offset: 0, limit: endpointsRegistry.endpoints.get(id)?.config.pageSize ?? 10 }, syncController.signal)
        )
      ).then((results2) => {
        if (syncController.signal.aborted) return;
        setEndpointStates((prev) => {
          const next = new Map(prev);
          for (const result of results2) {
            if (result) {
              next.set(result.endpointId, updateEndpointState(result));
            }
          }
          return next;
        });
      });
    }
    if (asyncEndpoints.length > 0) {
      setEndpointStates((prev) => {
        const next = new Map(prev);
        for (const id of asyncEndpoints) {
          const existing = prev.get(id);
          next.set(id, {
            entries: existing?.entries ?? [],
            offset: existing?.offset ?? 0,
            total: existing?.total,
            hasMore: existing?.hasMore,
            isLoading: true
          });
        }
        return next;
      });
      debounceTimerRef.current = setTimeout(async () => {
        const controller = new AbortController();
        abortControllerRef.current = controller;
        try {
          const results2 = await Promise.all(
            asyncEndpoints.map(
              (id) => endpointsRegistry.queryEndpoint(id, query, { offset: 0, limit: endpointsRegistry.endpoints.get(id)?.config.pageSize ?? 10 }, controller.signal)
            )
          );
          if (controller.signal.aborted) return;
          setEndpointStates((prev) => {
            const next = new Map(prev);
            for (const result of results2) {
              if (result) {
                next.set(result.endpointId, updateEndpointState(result));
              }
            }
            return next;
          });
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
          console.error("Omnibar endpoint query failed:", error);
          setEndpointStates((prev) => {
            const next = new Map(prev);
            for (const id of asyncEndpoints) {
              const state = next.get(id);
              if (state) {
                next.set(id, { ...state, isLoading: false });
              }
            }
            return next;
          });
        }
      }, debounceMs);
    }
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [query, endpointsRegistry, debounceMs]);
  const loadMore = useCallback(async (endpointId) => {
    if (!endpointsRegistry) return;
    const currentState = endpointStates.get(endpointId);
    if (!currentState || currentState.isLoading) return;
    if (currentState.hasMore === false) return;
    const ep = endpointsRegistry.endpoints.get(endpointId);
    if (!ep) return;
    const pageSize = ep.config.pageSize ?? 10;
    setEndpointStates((prev) => {
      const next = new Map(prev);
      const state = next.get(endpointId);
      if (state) {
        next.set(endpointId, { ...state, isLoading: true });
      }
      return next;
    });
    try {
      const controller = new AbortController();
      const result = await endpointsRegistry.queryEndpoint(
        endpointId,
        currentQueryRef.current,
        { offset: currentState.offset, limit: pageSize },
        controller.signal
      );
      if (!result) return;
      setEndpointStates((prev) => {
        const next = new Map(prev);
        const state = next.get(endpointId);
        if (state) {
          next.set(endpointId, {
            entries: [...state.entries, ...result.entries],
            offset: state.offset + pageSize,
            total: result.total ?? state.total,
            hasMore: result.hasMore ?? (result.total !== void 0 ? state.entries.length + result.entries.length < result.total : void 0),
            isLoading: false
          });
        }
        return next;
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      console.error(`Omnibar loadMore failed for ${endpointId}:`, error);
      setEndpointStates((prev) => {
        const next = new Map(prev);
        const state = next.get(endpointId);
        if (state) {
          next.set(endpointId, { ...state, isLoading: false });
        }
        return next;
      });
    }
  }, [endpointsRegistry, endpointStates]);
  const remoteResults = useMemo(() => {
    if (!endpointsRegistry) return [];
    const blocks = [];
    const better = (a, b) => a.tier - b.tier || b.score - a.score;
    for (const [endpointId, state] of endpointStates) {
      const endpoint = endpointsRegistry.endpoints.get(endpointId);
      if (!endpoint) continue;
      const priority = endpoint.config.priority ?? 0;
      const processed = [];
      for (const entry of state.entries) {
        const rank = rankMatch(query, [
          { field: "label", text: entry.label, weight: 3 },
          ...entry.description ? [{ field: "description", text: entry.description, weight: 1.5 }] : [],
          ...(entry.keywords ?? []).map((text) => ({ field: "keyword", text, weight: 2 }))
        ]);
        const fieldMatches = rank.matches;
        const score = fieldMatches[0]?.weighted ?? 0;
        const labelMatches = fieldMatches.find((m) => m.field === "label")?.ranges ?? [];
        processed.push({
          id: `${endpointId}:${entry.id}`,
          entry,
          endpointId,
          priority,
          score: score || 1,
          // An entry the endpoint returned but that matches none of its own fields ranks last
          tier: rank.tier ?? 5,
          labelMatches,
          // An endpoint may match on data the entry doesn't carry; report only what it does
          matches: query ? fieldMatches.map(({ weighted: _, ...m }) => m) : []
        });
      }
      if (processed.length === 0) continue;
      if (endpoint.config.sort !== "none") {
        processed.sort(better);
      }
      const best = processed.reduce((m, r) => better(r, m) < 0 ? r : m);
      blocks.push({ priority, best, results: processed });
    }
    blocks.sort((a, b) => b.priority - a.priority || better(a.best, b.best));
    return blocks.flatMap((b) => b.results);
  }, [endpointStates, endpointsRegistry, query]);
  const isLoadingRemote = useMemo(() => {
    for (const [, state] of endpointStates) {
      if (state.isLoading) return true;
    }
    return false;
  }, [endpointStates]);
  const endpointPagination = useMemo(() => {
    const info = /* @__PURE__ */ new Map();
    if (!endpointsRegistry) return info;
    for (const [endpointId, state] of endpointStates) {
      const ep = endpointsRegistry.endpoints.get(endpointId);
      info.set(endpointId, {
        endpointId,
        loaded: state.entries.length,
        total: state.total,
        hasMore: state.hasMore ?? false,
        isLoading: state.isLoading,
        mode: ep?.config.pagination ?? "none"
      });
    }
    return info;
  }, [endpointStates, endpointsRegistry]);
  const totalResults = results.length + remoteResults.length;
  const selected = useMemo(() => {
    if (selectedIndex < results.length) {
      const result2 = results[selectedIndex];
      return result2 ? { type: "local", result: result2 } : null;
    }
    const result = remoteResults[selectedIndex - results.length];
    return result ? { type: "remote", result } : null;
  }, [results, remoteResults, selectedIndex]);
  const completions = useMemo(() => {
    return getSequenceCompletions(pendingKeys, keymap, actions, isEnabled);
  }, [pendingKeys, keymap, actions, isEnabled]);
  const selectedIdRef = useRef(null);
  const selectedQueryRef = useRef(query);
  const movedRef = useRef(false);
  useEffect(() => {
    if (selectedQueryRef.current !== query) movedRef.current = false;
    const id = movedRef.current ? selectedIdRef.current : null;
    selectedQueryRef.current = query;
    const i = id === null ? -1 : [...results, ...remoteResults].findIndex((r) => r.id === id);
    setSelectedIndex(max(i, 0));
  }, [query, results, remoteResults]);
  useEffect(() => {
    selectedIdRef.current = selected?.result.id ?? null;
  }, [selected]);
  const open = useCallback(() => {
    setIsOpen(true);
    setQuery("");
    movedRef.current = false;
    setSelectedIndex(0);
    onOpen?.();
  }, [onOpen]);
  const close = useCallback(() => {
    setIsOpen(false);
    setQuery("");
    movedRef.current = false;
    setSelectedIndex(0);
    onClose?.();
  }, [onClose]);
  const toggle = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setQuery("");
        movedRef.current = false;
        setSelectedIndex(0);
        onOpen?.();
      } else {
        onClose?.();
      }
      return next;
    });
  }, [onOpen, onClose]);
  const selectNext = useCallback(() => {
    movedRef.current = true;
    setSelectedIndex((prev) => min(prev + 1, totalResults - 1));
  }, [totalResults]);
  const selectPrev = useCallback(() => {
    movedRef.current = true;
    setSelectedIndex((prev) => max(prev - 1, 0));
  }, []);
  const resetSelection = useCallback(() => {
    movedRef.current = false;
    setSelectedIndex(0);
  }, []);
  const pendingExecutionEvent = useRef(void 0);
  const executeWithCaptures = useCallback((actionId, captures, event) => {
    const href = resolveHref(actions[actionId]?.href);
    close();
    if (href && opensNewContext(event)) {
      openHref(href, event);
      return;
    }
    const keyEvent = executionKeyEvent(event);
    if (handlersRef.current?.[actionId]) {
      handlersRef.current[actionId](keyEvent, captures);
    }
    onExecuteRef.current?.(actionId, captures, keyEvent);
    if (href && !handlersRef.current?.[actionId] && !onExecuteRef.current) {
      window.location.assign(href);
    }
  }, [actions, close]);
  const execute = useCallback((actionId, captures, event) => {
    const remoteResult = actionId ? remoteResults.find((r) => r.id === actionId) : remoteResults[selectedIndex - results.length];
    if (remoteResult) {
      const entry = remoteResult.entry;
      const href = entry.href;
      close();
      if (href && opensNewContext(event)) {
        openHref(href, event);
      } else {
        entry.handler?.();
        if (onExecuteRemoteRef.current) onExecuteRemoteRef.current(entry, event);
        else if (href) window.location.assign(href);
      }
      return;
    }
    const result = actionId ? results.find((r) => r.id === actionId) : results[selectedIndex];
    const id = actionId ?? result?.id;
    if (!id) return;
    const effectiveCaptures = captures ?? result?.captures;
    if (result?.hasPlaceholders && !effectiveCaptures?.length && !(actions[id]?.href && opensNewContext(event))) {
      pendingExecutionEvent.current = event;
      setPendingParamAction(id);
      return;
    }
    executeWithCaptures(id, effectiveCaptures, event);
  }, [actions, results, remoteResults, selectedIndex, close, executeWithCaptures]);
  const submitParam = useCallback((value) => {
    if (pendingParamAction) {
      executeWithCaptures(pendingParamAction, [value], pendingExecutionEvent.current);
      pendingExecutionEvent.current = void 0;
      setPendingParamAction(null);
    }
  }, [pendingParamAction, executeWithCaptures]);
  const cancelParam = useCallback(() => {
    setPendingParamAction(null);
    pendingExecutionEvent.current = void 0;
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      const target = e.target;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
        return;
      }
      switch (e.key) {
        case "Escape":
          e.preventDefault();
          close();
          break;
        case "ArrowDown":
          e.preventDefault();
          selectNext();
          break;
        case "ArrowUp":
          e.preventDefault();
          selectPrev();
          break;
        case "Enter":
          e.preventDefault();
          execute(void 0, void 0, e);
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, close, selectNext, selectPrev, execute]);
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
    cancelParam
  };
}

export { useOmnibar };
//# sourceMappingURL=chunk-BNMCDM5H.js.map
//# sourceMappingURL=chunk-BNMCDM5H.js.map