import { EMPTY_MODE_CUSTOMIZATIONS } from './chunk-N742TDKS.js';
import { resolveHref } from './chunk-YA7LI725.js';
import { ACTION_MODE_PREFIX } from './chunk-5YFL4AHB.js';
import { dbg } from './chunk-LCY56F6V.js';
import { bindingsCollide, resolveModifiers } from './chunk-33N3GV67.js';
import { createContext, useRef, useState, useCallback, useMemo } from 'react';

var EXPORT_VERSION = "0.8.0";
var registrationEnabled = (r) => (r.enabled ?? r.config.enabled) !== false;
var ActionsRegistryContext = createContext(null);
var ActionsRegistryApiContext = createContext(null);
var ownerName = (owner) => owner === void 0 ? "the app" : owner;
function useActionsRegistry(options = {}) {
  const { storageKey } = options;
  const actionsRef = useRef(/* @__PURE__ */ new Map());
  const registrationsRef = useRef(/* @__PURE__ */ new Map());
  const seqRef = useRef(0);
  const [actionsVersion, setActionsVersion] = useState(0);
  const patchesRef = useRef(options.actions);
  patchesRef.current = options.actions;
  const patchesKey = JSON.stringify(options.actions ?? {});
  const patched = (id, source) => {
    const patch = patchesRef.current?.[id];
    if (patch === false) return false;
    const bindings = (patch && patch.defaultBindings) ?? source.defaultBindings;
    const resolved = bindings?.map(resolveModifiers);
    const changed = !!bindings && resolved.some((b, i) => b !== bindings[i]);
    if (!patch && !changed) return source;
    const config = Object.defineProperties({}, Object.getOwnPropertyDescriptors(source));
    return Object.assign(config, patch, changed ? { defaultBindings: resolved } : {});
  };
  const syncAction = (id) => {
    const registrations = registrationsRef.current.get(id);
    if (registrations?.length && patchesRef.current?.[id] !== false) {
      actionsRef.current.set(id, registrations[registrations.length - 1]);
    } else {
      actionsRef.current.delete(id);
    }
  };
  const appliedPatchesKeyRef = useRef(patchesKey);
  if (appliedPatchesKeyRef.current !== patchesKey) {
    appliedPatchesKeyRef.current = patchesKey;
    for (const [id, registrations] of registrationsRef.current) {
      for (const r of registrations) {
        const config = patched(id, r.source);
        r.config = config === false ? r.source : config;
      }
      syncAction(id);
    }
  }
  const warnedIdsRef = useRef(/* @__PURE__ */ new Set());
  const [overrides, setOverrides] = useState(() => {
    if (!storageKey || typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });
  const [removedDefaults, setRemovedDefaults] = useState(() => {
    if (!storageKey || typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem(`${storageKey}-removed`);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });
  const [modeCustomizations, setModeCustomizationsRaw] = useState(() => {
    if (!storageKey || typeof window === "undefined") return EMPTY_MODE_CUSTOMIZATIONS;
    try {
      const stored = localStorage.getItem(`${storageKey}-modes`);
      return stored ? JSON.parse(stored) : EMPTY_MODE_CUSTOMIZATIONS;
    } catch {
      return EMPTY_MODE_CUSTOMIZATIONS;
    }
  });
  const setModeCustomizations = useCallback((update) => {
    setModeCustomizationsRaw((prev) => {
      const next = typeof update === "function" ? update(prev) : update;
      if (storageKey && typeof window !== "undefined") {
        try {
          const key = `${storageKey}-modes`;
          const isEmpty = Object.keys(next.additions).length === 0 && Object.keys(next.removals).length === 0 && Object.keys(next.userModes).length === 0;
          if (isEmpty) {
            localStorage.removeItem(key);
          } else {
            localStorage.setItem(key, JSON.stringify(next));
          }
        } catch {
        }
      }
      return next;
    });
  }, [storageKey]);
  const getEffectiveMode = useCallback((actionId) => {
    for (const [modeId, actionIds] of Object.entries(modeCustomizations.removals)) {
      if (actionIds.includes(actionId)) return void 0;
    }
    for (const [modeId, actionIds] of Object.entries(modeCustomizations.additions)) {
      if (actionIds.includes(actionId)) return modeId;
    }
    for (const [modeId, config] of Object.entries(modeCustomizations.userModes)) {
      if (config.actions.includes(actionId)) return modeId;
    }
    const action = actionsRef.current.get(actionId);
    return action?.config.mode;
  }, [modeCustomizations]);
  const addActionToMode = useCallback((actionId, modeId) => {
    const action = actionsRef.current.get(actionId);
    const groupId = action?.config.arrowGroup?.groupId;
    const pairId = action?.config.actionPair?.pairId;
    const tripletId = action?.config.actionTriplet?.tripletId;
    const actionIds = groupId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.arrowGroup?.groupId === groupId).map(([id]) => id) : pairId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionPair?.pairId === pairId).map(([id]) => id) : tripletId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionTriplet?.tripletId === tripletId).map(([id]) => id) : [actionId];
    setModeCustomizations((prev) => {
      const next = { ...prev, additions: { ...prev.additions }, removals: { ...prev.removals }, userModes: { ...prev.userModes } };
      for (const id of actionIds) {
        const defaultMode = actionsRef.current.get(id)?.config.mode;
        for (const [mid, ids] of Object.entries(next.additions)) {
          if (mid !== modeId && ids.includes(id)) {
            next.additions[mid] = ids.filter((a) => a !== id);
            if (next.additions[mid].length === 0) delete next.additions[mid];
          }
        }
        for (const [mid, config] of Object.entries(next.userModes)) {
          if (mid !== modeId && config.actions.includes(id)) {
            next.userModes[mid] = { ...config, actions: config.actions.filter((a) => a !== id) };
          }
        }
        if (modeId === defaultMode) {
          const removals = next.removals[modeId];
          if (removals?.includes(id)) {
            next.removals[modeId] = removals.filter((a) => a !== id);
            if (next.removals[modeId].length === 0) delete next.removals[modeId];
          }
        } else if (next.userModes[modeId]) {
          if (!next.userModes[modeId].actions.includes(id)) {
            next.userModes[modeId] = { ...next.userModes[modeId], actions: [...next.userModes[modeId].actions, id] };
          }
          if (defaultMode) {
            next.removals[defaultMode] = [...next.removals[defaultMode] ?? [], id];
          }
        } else {
          if (!next.additions[modeId]?.includes(id)) {
            next.additions[modeId] = [...next.additions[modeId] ?? [], id];
          }
          if (defaultMode && defaultMode !== modeId) {
            next.removals[defaultMode] = [...next.removals[defaultMode] ?? [], id];
          }
        }
      }
      return next;
    });
  }, [setModeCustomizations]);
  const removeActionFromMode = useCallback((actionId, modeId) => {
    const action = actionsRef.current.get(actionId);
    const groupId = action?.config.arrowGroup?.groupId;
    const pairId = action?.config.actionPair?.pairId;
    const tripletId = action?.config.actionTriplet?.tripletId;
    const actionIds = groupId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.arrowGroup?.groupId === groupId).map(([id]) => id) : pairId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionPair?.pairId === pairId).map(([id]) => id) : tripletId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionTriplet?.tripletId === tripletId).map(([id]) => id) : [actionId];
    setModeCustomizations((prev) => {
      const next = { ...prev, additions: { ...prev.additions }, removals: { ...prev.removals }, userModes: { ...prev.userModes } };
      for (const id of actionIds) {
        const defaultMode = actionsRef.current.get(id)?.config.mode;
        if (defaultMode === modeId) {
          if (!next.removals[modeId]?.includes(id)) {
            next.removals[modeId] = [...next.removals[modeId] ?? [], id];
          }
        } else if (next.additions[modeId]?.includes(id)) {
          next.additions[modeId] = next.additions[modeId].filter((a) => a !== id);
          if (next.additions[modeId].length === 0) delete next.additions[modeId];
        } else if (next.userModes[modeId]?.actions.includes(id)) {
          next.userModes[modeId] = { ...next.userModes[modeId], actions: next.userModes[modeId].actions.filter((a) => a !== id) };
        }
      }
      return next;
    });
  }, [setModeCustomizations]);
  const isDefaultBinding = useCallback((key, actionId) => {
    const action = actionsRef.current.get(actionId);
    return action?.config.defaultBindings?.includes(key) ?? false;
  }, []);
  const filterRedundantOverrides = useCallback((overrides2) => {
    const filtered = {};
    for (const [key, actionOrActions] of Object.entries(overrides2)) {
      if (actionOrActions === "") ; else if (Array.isArray(actionOrActions)) {
        const nonDefaultActions = actionOrActions.filter((a) => !isDefaultBinding(key, a));
        if (nonDefaultActions.length > 0) {
          filtered[key] = nonDefaultActions.length === 1 ? nonDefaultActions[0] : nonDefaultActions;
        }
      } else {
        if (!isDefaultBinding(key, actionOrActions)) {
          filtered[key] = actionOrActions;
        }
      }
    }
    return filtered;
  }, [isDefaultBinding]);
  const updateOverrides = useCallback((update) => {
    setOverrides((prev) => {
      const newOverrides = typeof update === "function" ? update(prev) : update;
      const filteredOverrides = filterRedundantOverrides(newOverrides);
      if (storageKey && typeof window !== "undefined") {
        try {
          if (Object.keys(filteredOverrides).length === 0) {
            localStorage.removeItem(storageKey);
          } else {
            localStorage.setItem(storageKey, JSON.stringify(filteredOverrides));
          }
        } catch {
        }
      }
      return filteredOverrides;
    });
  }, [storageKey, filterRedundantOverrides]);
  const updateRemovedDefaults = useCallback((update) => {
    setRemovedDefaults((prev) => {
      const newRemoved = typeof update === "function" ? update(prev) : update;
      const filtered = {};
      for (const [action, keys] of Object.entries(newRemoved)) {
        if (keys.length > 0) {
          filtered[action] = keys;
        }
      }
      if (storageKey && typeof window !== "undefined") {
        try {
          const key = `${storageKey}-removed`;
          if (Object.keys(filtered).length === 0) {
            localStorage.removeItem(key);
          } else {
            localStorage.setItem(key, JSON.stringify(filtered));
          }
        } catch {
        }
      }
      return filtered;
    });
  }, [storageKey]);
  const register = useCallback((id, config) => {
    dbg.registry("register: %s (bindings: %o, group: %s)", id, config.defaultBindings, config.group);
    const registrations = [
      ...registrationsRef.current.get(id) ?? [],
      { config: patched(id, config) || config, source: config, registeredAt: Date.now(), seq: ++seqRef.current }
    ];
    registrationsRef.current.set(id, registrations);
    syncAction(id);
    const owners = [...new Set(registrations.map((r) => r.source.owner))];
    if (owners.length > 1 && !warnedIdsRef.current.has(id)) {
      warnedIdsRef.current.add(id);
      console.warn(`[use-kbd] action "${id}" is registered by ${owners.map(ownerName).join(" and ")}; give one of them another id`);
    }
    setActionsVersion((v) => v + 1);
  }, []);
  const findRegistration = (id, config) => {
    const registrations = registrationsRef.current.get(id);
    if (!registrations) return void 0;
    return config ? registrations.find((r) => r.source === config) : registrations[registrations.length - 1];
  };
  const unregister = useCallback((id, config) => {
    dbg.registry("unregister: %s", id);
    const registration = findRegistration(id, config);
    if (!registration) return;
    const rest = registrationsRef.current.get(id).filter((r) => r !== registration);
    if (rest.length) registrationsRef.current.set(id, rest);
    else registrationsRef.current.delete(id);
    syncAction(id);
    setActionsVersion((v) => v + 1);
  }, []);
  const runnable = (id) => {
    if (!actionsRef.current.has(id)) return void 0;
    const registrations = registrationsRef.current.get(id) ?? [];
    for (let i = registrations.length - 1; i >= 0; i--) {
      if (registrationEnabled(registrations[i])) return registrations[i];
    }
    return void 0;
  };
  const isActionEnabled = useCallback((id) => {
    if (!actionsRef.current.has(id)) return true;
    return runnable(id) !== void 0;
  }, []);
  const setActionEnabled = useCallback((id, enabled, config) => {
    const registration = findRegistration(id, config);
    if (registration) registration.enabled = enabled;
  }, []);
  const execute = useCallback((id, captures, event) => {
    const action = runnable(id);
    if (action) {
      dbg.registry("execute: %s (captures: %o)", id, captures);
      if (action.config.handler) action.config.handler(event, captures);
      else {
        const href = resolveHref(action.config.href);
        if (href) window.location.assign(href);
      }
    }
  }, []);
  const keymap = useMemo(() => {
    const map = {};
    const addToKey = (key, actionId) => {
      const existing = map[key];
      if (existing) {
        const existingArray = Array.isArray(existing) ? existing : [existing];
        if (!existingArray.includes(actionId)) {
          map[key] = [...existingArray, actionId];
        }
      } else {
        map[key] = actionId;
      }
    };
    const strong = [];
    const libraryDefaults = [];
    for (const [id, { config }] of actionsRef.current) {
      const removedForAction = removedDefaults[id] ?? [];
      for (const binding of config.defaultBindings ?? []) {
        if (removedForAction.includes(binding)) continue;
        (config.owner === void 0 ? strong : libraryDefaults).push({ key: binding, id });
      }
    }
    for (const [key, actionOrActions] of Object.entries(overrides)) {
      if (actionOrActions === "") continue;
      for (const id of Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]) {
        strong.push({ key, id });
      }
    }
    const yielded = libraryDefaults.filter(({ key, id }) => strong.some(
      (other) => other.id !== id && getEffectiveMode(other.id) === getEffectiveMode(id) && bindingsCollide(key, other.key)
    ));
    if (yielded.length) dbg.registry("library defaults yielding to app/user bindings: %o", yielded);
    const isDefault = (b) => actionsRef.current.get(b.id)?.config.defaultBindings?.includes(b.key) ?? false;
    for (const b of strong.filter(isDefault)) addToKey(b.key, b.id);
    for (const b of libraryDefaults) if (!yielded.includes(b)) addToKey(b.key, b.id);
    for (const b of strong.filter((b2) => !isDefault(b2))) addToKey(b.key, b.id);
    dbg.registry("keymap recomputed: %d bindings, %d actions", Object.keys(map).length, actionsRef.current.size);
    return map;
  }, [actionsVersion, patchesKey, overrides, removedDefaults, getEffectiveMode]);
  const actionRegistry = useMemo(() => {
    const registry = {};
    for (const [id, { config }] of actionsRef.current) {
      registry[id] = {
        label: config.label,
        get href() {
          return config.href;
        },
        description: config.description,
        group: config.group ?? config.owner,
        owner: config.owner,
        mode: config.mode,
        keywords: config.keywords,
        searchText: config.searchText,
        priority: config.priority,
        hideFromModal: config.hideFromModal,
        enabled: config.enabled,
        protected: config.protected,
        arrowGroup: config.arrowGroup,
        actionPair: config.actionPair,
        actionTriplet: config.actionTriplet,
        sortOrder: config.sortOrder
      };
    }
    return registry;
  }, [actionsVersion, patchesKey]);
  const getBindingsForAction = useCallback((actionId) => {
    const bindings = [];
    for (const [key, action] of Object.entries(keymap)) {
      const actions2 = Array.isArray(action) ? action : [action];
      if (actions2.includes(actionId)) {
        bindings.push(key);
      }
    }
    return bindings;
  }, [keymap]);
  const getFirstBindingForAction = useCallback((actionId) => {
    return getBindingsForAction(actionId)[0];
  }, [getBindingsForAction]);
  const setBinding = useCallback((actionId, key) => {
    dbg.registry("setBinding: %s \u2192 %s", key, actionId);
    if (isDefaultBinding(key, actionId)) {
      updateRemovedDefaults((prev) => {
        const existing = prev[actionId] ?? [];
        if (existing.includes(key)) {
          const filtered = existing.filter((k) => k !== key);
          if (filtered.length === 0) {
            const { [actionId]: _, ...rest } = prev;
            return rest;
          }
          return { ...prev, [actionId]: filtered };
        }
        return prev;
      });
    } else {
      updateOverrides((prev) => ({
        ...prev,
        [key]: actionId
      }));
    }
  }, [updateOverrides, updateRemovedDefaults, isDefaultBinding]);
  const removeBinding = useCallback((actionId, key) => {
    dbg.registry("removeBinding: %s from %s", key, actionId);
    const action = actionsRef.current.get(actionId);
    const isDefault = action?.config.defaultBindings?.includes(key);
    if (isDefault) {
      updateRemovedDefaults((prev) => {
        const existing = prev[actionId] ?? [];
        if (existing.includes(key)) return prev;
        return { ...prev, [actionId]: [...existing, key] };
      });
    }
    updateOverrides((prev) => {
      const boundAction = prev[key];
      if (boundAction === actionId) {
        const { [key]: _, ...rest } = prev;
        return rest;
      }
      if (Array.isArray(boundAction) && boundAction.includes(actionId)) {
        const newActions = boundAction.filter((a) => a !== actionId);
        if (newActions.length === 0) {
          const { [key]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [key]: newActions.length === 1 ? newActions[0] : newActions };
      }
      return prev;
    });
  }, [updateOverrides, updateRemovedDefaults]);
  const createUserMode = useCallback((id, config) => {
    setModeCustomizations((prev) => ({ ...prev, userModes: { ...prev.userModes, [id]: config } }));
  }, [setModeCustomizations]);
  const updateUserMode = useCallback((id, config) => {
    setModeCustomizations((prev) => {
      const existing = prev.userModes[id];
      if (!existing) return prev;
      return { ...prev, userModes: { ...prev.userModes, [id]: { ...existing, ...config } } };
    });
  }, [setModeCustomizations]);
  const deleteUserMode = useCallback((id) => {
    setModeCustomizations((prev) => {
      if (!prev.userModes[id]) return prev;
      const { [id]: _deleted, ...userModes } = prev.userModes;
      return { ...prev, userModes };
    });
    const activationId = `${ACTION_MODE_PREFIX}${id}`;
    updateOverrides((prev) => {
      const next = {};
      for (const [key, target] of Object.entries(prev)) {
        const kept = (Array.isArray(target) ? target : [target]).filter((a) => a !== activationId);
        if (kept.length === 1) next[key] = kept[0];
        else if (kept.length > 1) next[key] = kept;
      }
      return next;
    });
  }, [setModeCustomizations, updateOverrides]);
  const resetOverrides = useCallback(() => {
    updateOverrides({});
    updateRemovedDefaults({});
    setModeCustomizations(EMPTY_MODE_CUSTOMIZATIONS);
  }, [updateOverrides, updateRemovedDefaults, setModeCustomizations]);
  const exportBindings = useCallback(() => {
    const hasModeCusts = Object.keys(modeCustomizations.additions).length > 0 || Object.keys(modeCustomizations.removals).length > 0 || Object.keys(modeCustomizations.userModes).length > 0;
    return {
      version: EXPORT_VERSION,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      origin: typeof window !== "undefined" ? window.location.origin : void 0,
      overrides,
      removedDefaults,
      ...hasModeCusts ? { modeCustomizations } : {}
    };
  }, [overrides, removedDefaults, modeCustomizations]);
  const importBindings = useCallback((data) => {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid import data: expected an object");
    }
    if (typeof data.overrides !== "object" || data.overrides === null) {
      throw new Error("Invalid import data: missing or invalid overrides");
    }
    if (typeof data.removedDefaults !== "object" || data.removedDefaults === null) {
      throw new Error("Invalid import data: missing or invalid removedDefaults");
    }
    for (const [key, value] of Object.entries(data.overrides)) {
      if (typeof value !== "string" && !Array.isArray(value)) {
        throw new Error(`Invalid override for key "${key}": expected string or array`);
      }
      if (Array.isArray(value) && !value.every((v) => typeof v === "string")) {
        throw new Error(`Invalid override for key "${key}": array must contain only strings`);
      }
    }
    for (const [action, keys] of Object.entries(data.removedDefaults)) {
      if (!Array.isArray(keys) || !keys.every((k) => typeof k === "string")) {
        throw new Error(`Invalid removedDefaults for action "${action}": expected array of strings`);
      }
    }
    updateOverrides(data.overrides);
    updateRemovedDefaults(data.removedDefaults);
    if (data.modeCustomizations) {
      setModeCustomizations(data.modeCustomizations);
    } else {
      setModeCustomizations(EMPTY_MODE_CUSTOMIZATIONS);
    }
  }, [updateOverrides, updateRemovedDefaults, setModeCustomizations]);
  const actions = useMemo(() => {
    return new Map(actionsRef.current);
  }, [actionsVersion, patchesKey]);
  const api = useMemo(() => ({
    register,
    unregister,
    setActionEnabled
  }), [register, unregister, setActionEnabled]);
  return useMemo(() => ({
    register,
    unregister,
    execute,
    isActionEnabled,
    setActionEnabled,
    api,
    actions,
    keymap,
    actionRegistry,
    getBindingsForAction,
    getFirstBindingForAction,
    overrides,
    removedDefaults,
    setBinding,
    removeBinding,
    resetOverrides,
    exportBindings,
    importBindings,
    modeCustomizations,
    setModeCustomizations,
    getEffectiveMode,
    addActionToMode,
    removeActionFromMode,
    createUserMode,
    deleteUserMode,
    updateUserMode
  }), [
    register,
    unregister,
    execute,
    isActionEnabled,
    setActionEnabled,
    api,
    actions,
    keymap,
    actionRegistry,
    getBindingsForAction,
    getFirstBindingForAction,
    overrides,
    removedDefaults,
    setBinding,
    removeBinding,
    resetOverrides,
    exportBindings,
    importBindings,
    modeCustomizations,
    setModeCustomizations,
    getEffectiveMode,
    addActionToMode,
    removeActionFromMode,
    createUserMode,
    deleteUserMode,
    updateUserMode
  ]);
}

export { ActionsRegistryApiContext, ActionsRegistryContext, useActionsRegistry };
//# sourceMappingURL=chunk-OG44HBST.js.map
//# sourceMappingURL=chunk-OG44HBST.js.map