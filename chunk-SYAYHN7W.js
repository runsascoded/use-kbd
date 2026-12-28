import { ActionsRegistryApiContext } from './chunk-3TRNLIS3.js';
import { resolveHref } from './chunk-BXJO5I2N.js';
import { useContext, useRef, useEffect } from 'react';

function useAction(id, config) {
  const registry = useContext(ActionsRegistryApiContext);
  if (!registry && config.owner === void 0) {
    throw new Error("useAction must be used within a HotkeysProvider");
  }
  const registryRef = useRef(registry);
  registryRef.current = registry;
  const configRef = useRef(config);
  configRef.current = config;
  const enabledRef = useRef(config.enabled ?? true);
  enabledRef.current = config.enabled ?? true;
  const registeredRef = useRef();
  useEffect(() => {
    if (!registryRef.current) return;
    const registered = {
      ...config,
      get href() {
        return configRef.current.href;
      },
      handler: (e, captures) => {
        if (enabledRef.current) {
          const current = configRef.current;
          if (current.handler) current.handler(e, captures);
          else {
            const href = resolveHref(current.href);
            if (href) window.location.assign(href);
          }
        }
      }
    };
    registeredRef.current = registered;
    const registry2 = registryRef.current;
    registry2.register(id, registered);
    return () => {
      registry2.unregister(id, registered);
    };
  }, [
    id,
    config.label,
    config.description,
    config.searchText,
    config.group,
    config.owner,
    config.mode,
    // Compare bindings by value
    JSON.stringify(config.defaultBindings),
    JSON.stringify(config.keywords),
    config.priority,
    config.hideFromModal,
    config.protected,
    JSON.stringify(config.arrowGroup),
    JSON.stringify(config.actionPair),
    JSON.stringify(config.actionTriplet),
    config.sortOrder
  ]);
  useEffect(() => {
    registryRef.current?.setActionEnabled(id, config.enabled ?? true, registeredRef.current);
  }, [id, config.enabled]);
}
function useActions(actions) {
  const registry = useContext(ActionsRegistryApiContext);
  if (!registry && Object.values(actions).some((c) => c.owner === void 0)) {
    throw new Error("useActions must be used within a HotkeysProvider");
  }
  const registryRef = useRef(registry);
  registryRef.current = registry;
  const configsRef = useRef(actions);
  configsRef.current = actions;
  const enabledRef = useRef({});
  for (const [id, config] of Object.entries(actions)) {
    enabledRef.current[id] = config.enabled ?? true;
  }
  const registeredRef = useRef({});
  useEffect(() => {
    const registry2 = registryRef.current;
    if (!registry2) return;
    const registered = {};
    for (const [id, config] of Object.entries(actions)) {
      registered[id] = {
        ...config,
        get href() {
          return configsRef.current[id]?.href;
        },
        handler: (e, captures) => {
          if (enabledRef.current[id]) {
            const current = configsRef.current[id];
            if (current?.handler) current.handler(e, captures);
            else {
              const href = resolveHref(current?.href);
              if (href) window.location.assign(href);
            }
          }
        }
      };
      registry2.register(id, registered[id]);
    }
    registeredRef.current = registered;
    return () => {
      for (const [id, config] of Object.entries(registered)) {
        registry2.unregister(id, config);
      }
    };
  }, [
    // Re-register if action set changes
    JSON.stringify(
      Object.entries(actions).map(([id, c]) => [
        id,
        c.label,
        c.description,
        c.searchText,
        c.group,
        c.owner,
        c.mode,
        c.defaultBindings,
        c.keywords,
        c.priority,
        c.hideFromModal,
        c.protected,
        c.arrowGroup,
        c.actionPair,
        c.actionTriplet,
        c.sortOrder
      ])
    )
  ]);
  const enabledKey = JSON.stringify(
    Object.entries(actions).map(([id, c]) => [id, c.enabled ?? true])
  );
  useEffect(() => {
    for (const [id, config] of Object.entries(actions)) {
      registryRef.current?.setActionEnabled(id, config.enabled ?? true, registeredRef.current[id]);
    }
  }, [enabledKey]);
}

export { useAction, useActions };
//# sourceMappingURL=chunk-SYAYHN7W.js.map
//# sourceMappingURL=chunk-SYAYHN7W.js.map