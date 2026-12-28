import { createContext, useRef, useState, useCallback, useMemo } from 'react';

// src/OmnibarEndpointsRegistry.ts
var OmnibarEndpointsRegistryContext = createContext(null);
function useOmnibarEndpointsRegistry() {
  const endpointsRef = useRef(/* @__PURE__ */ new Map());
  const [endpointsVersion, setEndpointsVersion] = useState(0);
  const register = useCallback((id, config) => {
    endpointsRef.current.set(id, {
      id,
      config,
      registeredAt: Date.now()
    });
    setEndpointsVersion((v) => v + 1);
  }, []);
  const unregister = useCallback((id) => {
    endpointsRef.current.delete(id);
    setEndpointsVersion((v) => v + 1);
  }, []);
  const queryEndpoint = useCallback(async (endpointId, query, pagination, signal) => {
    const ep = endpointsRef.current.get(endpointId);
    if (!ep) return null;
    if (query.length < (ep.config.minQueryLength ?? 2)) return null;
    try {
      const response = await ep.config.fetch(query, signal, pagination);
      const entriesWithGroup = response.entries.map((entry) => ({
        ...entry,
        group: entry.group ?? ep.config.group
      }));
      return {
        endpointId: ep.id,
        entries: entriesWithGroup,
        total: response.total,
        hasMore: response.hasMore
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return { endpointId: ep.id, entries: [] };
      }
      return {
        endpointId: ep.id,
        entries: [],
        error: error instanceof Error ? error : new Error(String(error))
      };
    }
  }, []);
  const queryAll = useCallback(async (query, signal) => {
    const endpoints2 = Array.from(endpointsRef.current.values());
    const filteredByMinQuery = endpoints2.filter((ep) => {
      const minLen = ep.config.minQueryLength ?? 2;
      return query.length >= minLen;
    });
    const promises = filteredByMinQuery.map(async (ep) => {
      const pageSize = ep.config.pageSize ?? 10;
      const result = await queryEndpoint(ep.id, query, { offset: 0, limit: pageSize }, signal);
      return result ?? { endpointId: ep.id, entries: [] };
    });
    return Promise.all(promises);
  }, [queryEndpoint]);
  const endpoints = useMemo(() => {
    return new Map(endpointsRef.current);
  }, [endpointsVersion]);
  return useMemo(() => ({
    register,
    unregister,
    endpoints,
    queryAll,
    queryEndpoint
  }), [register, unregister, endpoints, queryAll, queryEndpoint]);
}

export { OmnibarEndpointsRegistryContext, useOmnibarEndpointsRegistry };
//# sourceMappingURL=chunk-JDM5JXTI.js.map
//# sourceMappingURL=chunk-JDM5JXTI.js.map