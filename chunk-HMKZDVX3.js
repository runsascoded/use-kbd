import { OmnibarEndpointsRegistryContext } from './chunk-JDM5JXTI.js';
import { useContext, useRef, useEffect } from 'react';

function useOmnibarEndpoint(id, config) {
  const registry = useContext(OmnibarEndpointsRegistryContext);
  if (!registry) {
    throw new Error("useOmnibarEndpoint must be used within a HotkeysProvider");
  }
  const registryRef = useRef(registry);
  registryRef.current = registry;
  const isSync = "filter" in config && config.filter !== void 0;
  const fetchFn = isSync ? void 0 : config.fetch;
  const filterFn = isSync ? config.filter : void 0;
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;
  const filterRef = useRef(filterFn);
  filterRef.current = filterFn;
  const isSyncRef = useRef(isSync);
  isSyncRef.current = isSync;
  const enabledRef = useRef(config.enabled ?? true);
  enabledRef.current = config.enabled ?? true;
  useEffect(() => {
    const asyncConfig = {
      group: config.group,
      priority: config.priority,
      minQueryLength: config.minQueryLength,
      enabled: config.enabled,
      pageSize: config.pageSize,
      pagination: config.pagination,
      sort: config.sort,
      isSync: isSyncRef.current,
      // Track sync endpoints to skip debouncing
      fetch: async (query, signal, pagination) => {
        if (!enabledRef.current) return { entries: [] };
        if (isSyncRef.current && filterRef.current) {
          return filterRef.current(query, pagination);
        }
        return fetchRef.current(query, signal, pagination);
      }
    };
    registryRef.current.register(id, asyncConfig);
    return () => {
      registryRef.current.unregister(id);
    };
  }, [
    id,
    config.group,
    config.priority,
    config.minQueryLength,
    config.pageSize,
    config.pagination,
    config.sort
    // Note: we use refs for fetch/filter and enabled, so they don't cause re-registration
  ]);
}

export { useOmnibarEndpoint };
//# sourceMappingURL=chunk-HMKZDVX3.js.map
//# sourceMappingURL=chunk-HMKZDVX3.js.map