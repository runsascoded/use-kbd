import { dbg } from './chunk-LCY56F6V.js';
import { createContext, useRef, useState, useCallback, useMemo } from 'react';

var ModesRegistryContext = createContext(null);
function useModesRegistry() {
  const modesRef = useRef(/* @__PURE__ */ new Map());
  const [modesVersion, setModesVersion] = useState(0);
  const [activeMode, setActiveMode] = useState(null);
  const activeModeRef = useRef(null);
  activeModeRef.current = activeMode;
  const register = useCallback((id, config) => {
    dbg.modes("register mode: %s (%s)", id, config.label);
    modesRef.current.set(id, {
      config,
      registeredAt: Date.now()
    });
    setModesVersion((v) => v + 1);
  }, []);
  const unregister = useCallback((id) => {
    dbg.modes("unregister mode: %s", id);
    modesRef.current.delete(id);
    if (activeModeRef.current === id) {
      setActiveMode(null);
    }
    setModesVersion((v) => v + 1);
  }, []);
  const activateMode = useCallback((id) => {
    const mode = modesRef.current.get(id);
    if (!mode) return;
    dbg.modes("activate mode: %s", id);
    const prev = activeModeRef.current;
    if (prev && prev !== id) {
      const prevMode = modesRef.current.get(prev);
      prevMode?.config.onDeactivate?.();
    }
    activeModeRef.current = id;
    setActiveMode(id);
    mode.config.onActivate?.();
  }, []);
  const deactivateMode = useCallback(() => {
    const current = activeModeRef.current;
    if (!current) return;
    dbg.modes("deactivate mode: %s", current);
    const mode = modesRef.current.get(current);
    activeModeRef.current = null;
    setActiveMode(null);
    mode?.config.onDeactivate?.();
  }, []);
  const toggleMode = useCallback((id) => {
    if (activeModeRef.current === id) {
      deactivateMode();
    } else {
      activateMode(id);
    }
  }, [activateMode, deactivateMode]);
  const modes = useMemo(() => {
    return new Map(modesRef.current);
  }, [modesVersion]);
  return useMemo(() => ({
    register,
    unregister,
    modes,
    activeMode,
    activateMode,
    deactivateMode,
    toggleMode
  }), [
    register,
    unregister,
    modes,
    activeMode,
    activateMode,
    deactivateMode,
    toggleMode
  ]);
}

export { ModesRegistryContext, useModesRegistry };
//# sourceMappingURL=chunk-HGY4YRW2.js.map
//# sourceMappingURL=chunk-HGY4YRW2.js.map