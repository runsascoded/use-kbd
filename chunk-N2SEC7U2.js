import { useAction } from './chunk-4PL7MSRB.js';
import { ModesRegistryContext } from './chunk-HGY4YRW2.js';
import { ACTION_MODE_PREFIX } from './chunk-5YFL4AHB.js';
import { useContext, useRef, useEffect, useCallback, useMemo } from 'react';

function useMode(id, config) {
  const registry = useContext(ModesRegistryContext);
  if (!registry) {
    throw new Error("useMode must be used within a HotkeysProvider");
  }
  const registryRef = useRef(registry);
  registryRef.current = registry;
  const configRef = useRef(config);
  configRef.current = config;
  useEffect(() => {
    registryRef.current.register(id, config);
    return () => {
      registryRef.current.unregister(id);
    };
  }, [
    id,
    config.label,
    config.color,
    JSON.stringify(config.defaultBindings),
    config.toggle,
    config.escapeExits,
    config.passthrough
  ]);
  const toggle = config.toggle !== false;
  const activationHandler = useCallback(() => {
    if (toggle) {
      registryRef.current.toggleMode(id);
    } else {
      registryRef.current.activateMode(id);
    }
  }, [id, toggle]);
  useAction(`${ACTION_MODE_PREFIX}${id}`, {
    label: `${config.label} mode`,
    group: "Modes",
    defaultBindings: config.defaultBindings ?? [],
    handler: activationHandler,
    hideFromModal: true
  });
  const active = registry.activeMode === id;
  const activate = useCallback(() => {
    registryRef.current.activateMode(id);
  }, [id]);
  const deactivate = useCallback(() => {
    registryRef.current.deactivateMode();
  }, []);
  const toggleFn = useCallback(() => {
    registryRef.current.toggleMode(id);
  }, [id]);
  return useMemo(() => ({
    id,
    active,
    label: config.label,
    color: config.color,
    activate,
    deactivate,
    toggle: toggleFn
  }), [id, active, config.label, config.color, activate, deactivate, toggleFn]);
}

export { useMode };
//# sourceMappingURL=chunk-N2SEC7U2.js.map
//# sourceMappingURL=chunk-N2SEC7U2.js.map