import { useOmnibarEndpoint } from './chunk-HMKZDVX3.js';
import { useHotkeys } from './chunk-S3VUIQHV.js';
import { useMode } from './chunk-N2SEC7U2.js';
import { useAction } from './chunk-4PL7MSRB.js';
import { useModesRegistry, ModesRegistryContext } from './chunk-HGY4YRW2.js';
import { useOmnibarEndpointsRegistry, OmnibarEndpointsRegistryContext } from './chunk-JDM5JXTI.js';
import { useActionsRegistry, ActionsRegistryContext, ActionsRegistryApiContext } from './chunk-OG44HBST.js';
import { DEFAULT_SEQUENCE_TIMEOUT, DEFAULT_BUILTIN_GROUP, ACTION_MODE_PREFIX, ACTION_URL_PARAMS } from './chunk-5YFL4AHB.js';
import { dbg } from './chunk-LCY56F6V.js';
import { findConflicts, searchActions, getSequenceCompletions, parseHotkeyString } from './chunk-33N3GV67.js';
import { createContext, useMemo, useState, useEffect, useCallback, useRef, useContext, isValidElement } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

var HotkeysContext = createContext(null);
var SequenceStateContext = createContext(null);
var DEFAULT_CONFIG = {
  storageKey: "use-kbd",
  builtinGroup: DEFAULT_BUILTIN_GROUP,
  sequenceTimeout: DEFAULT_SEQUENCE_TIMEOUT,
  disableConflicts: false,
  // Keep conflicting bindings active; SeqM handles disambiguation
  minViewportWidth: false,
  // Don't disable based on viewport; use enableOnTouch instead
  enableOnTouch: false,
  urlParams: true,
  actions: {},
  preload: "idle"
};
var MODAL_KEYS = /* @__PURE__ */ new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "pageup", "pagedown", "home", "end", "space", "escape"]);
function withoutModalKeys(keymap) {
  return Object.fromEntries(Object.entries(keymap).filter(([binding]) => {
    const [first] = parseHotkeyString(binding);
    if (!first || !MODAL_KEYS.has(first.key)) return true;
    const { ctrl, alt, meta, shift } = first.modifiers;
    return ctrl || alt || meta || shift && first.key !== "space";
  }));
}
function HotkeysProvider({
  config: configProp = {},
  children
}) {
  const config = useMemo(() => ({
    ...DEFAULT_CONFIG,
    ...configProp
  }), [configProp]);
  const registry = useActionsRegistry({ storageKey: config.storageKey, actions: config.actions });
  const modesRegistry = useModesRegistry();
  const endpointsRegistry = useOmnibarEndpointsRegistry();
  const [isEnabled, setIsEnabled] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkEnabled = () => {
      if (config.minViewportWidth !== false) {
        if (window.innerWidth < config.minViewportWidth) {
          setIsEnabled(false);
          return;
        }
      }
      if (!config.enableOnTouch) {
        const hasHover = window.matchMedia("(hover: hover)").matches;
        if (!hasHover) {
          setIsEnabled(false);
          return;
        }
      }
      setIsEnabled(true);
    };
    checkEnabled();
    window.addEventListener("resize", checkEnabled);
    return () => window.removeEventListener("resize", checkEnabled);
  }, [config.minViewportWidth, config.enableOnTouch]);
  const modalStorageKey = `${config.storageKey}-modal-open`;
  const [isModalOpen, setIsModalOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem(modalStorageKey) === "true";
  });
  useEffect(() => {
    sessionStorage.setItem(modalStorageKey, String(isModalOpen));
  }, [modalStorageKey, isModalOpen]);
  const openModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);
  const toggleModal = useCallback(() => setIsModalOpen((prev) => !prev), []);
  const [isOmnibarOpen, setIsOmnibarOpen] = useState(false);
  const openOmnibar = useCallback(() => setIsOmnibarOpen(true), []);
  const closeOmnibar = useCallback(() => setIsOmnibarOpen(false), []);
  const toggleOmnibar = useCallback(() => setIsOmnibarOpen((prev) => !prev), []);
  const [inlineOmnibars, setInlineOmnibars] = useState(0);
  const registerInlineOmnibar = useCallback(() => {
    setInlineOmnibars((n) => n + 1);
    return () => setInlineOmnibars((n) => n - 1);
  }, []);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [lookupInitialKeys, setLookupInitialKeys] = useState([]);
  const openLookup = useCallback((initialKeys) => {
    setLookupInitialKeys(initialKeys ?? []);
    setIsLookupOpen(true);
  }, []);
  const closeLookup = useCallback(() => setIsLookupOpen(false), []);
  const toggleLookup = useCallback(() => setIsLookupOpen((prev) => !prev), []);
  const activeModal = isModalOpen ? "shortcuts" : isOmnibarOpen && !inlineOmnibars ? "omnibar" : isLookupOpen ? "lookup" : null;
  const closedByPopstateRef = useRef(false);
  const prevActiveModalRef = useRef(null);
  const isTouchDevice = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
  useEffect(() => {
    if (typeof window === "undefined" || !isTouchDevice) return;
    const stateKey = "kbdActiveModal";
    const prevModal = prevActiveModalRef.current;
    prevActiveModalRef.current = activeModal;
    if (!activeModal) {
      if (prevModal && !closedByPopstateRef.current && window.history.state?.[stateKey]) {
        const { [stateKey]: _, ...cleanState } = window.history.state;
        window.history.replaceState(cleanState, "");
      }
      closedByPopstateRef.current = false;
      return;
    }
    const currentState = window.history.state;
    if (!currentState?.[stateKey]) {
      window.history.pushState({ ...currentState, [stateKey]: activeModal }, "");
    } else if (currentState[stateKey] !== activeModal) {
      window.history.replaceState({ ...currentState, [stateKey]: activeModal }, "");
    }
    const handlePopstate = () => {
      if (window.history.state?.[stateKey]) {
        return;
      }
      closedByPopstateRef.current = true;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (isModalOpen) setIsModalOpen(false);
      if (isOmnibarOpen) setIsOmnibarOpen(false);
      if (isLookupOpen) setIsLookupOpen(false);
    };
    window.addEventListener("popstate", handlePopstate);
    return () => {
      window.removeEventListener("popstate", handlePopstate);
    };
  }, [activeModal, isModalOpen, isOmnibarOpen, isLookupOpen]);
  const [isEditingBinding, setIsEditingBinding] = useState(false);
  const recentsStorageKey = `${config.storageKey}-recents`;
  const MAX_RECENTS = 5;
  const [recentActionIds, setRecentActionIds] = useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem(recentsStorageKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const trackRecentAction = useCallback((actionId) => {
    setRecentActionIds((prev) => {
      const filtered = prev.filter((id) => id !== actionId);
      const updated = [actionId, ...filtered].slice(0, MAX_RECENTS);
      try {
        localStorage.setItem(recentsStorageKey, JSON.stringify(updated));
      } catch {
      }
      return updated;
    });
  }, [recentsStorageKey]);
  const keymap = registry.keymap;
  const conflicts = useMemo(() => findConflicts(keymap, registry.getEffectiveMode), [keymap, registry.getEffectiveMode]);
  const hasConflicts = conflicts.size > 0;
  const { activeMode } = modesRegistry;
  const effectiveKeymap = useMemo(() => {
    const activeModeConfig = activeMode ? modesRegistry.modes.get(activeMode)?.config : null;
    let baseKeymap = keymap;
    if (config.disableConflicts && conflicts.size > 0) {
      baseKeymap = {};
      for (const [key, action] of Object.entries(keymap)) {
        if (!conflicts.has(key)) {
          baseKeymap[key] = action;
        }
      }
    }
    if (modesRegistry.modes.size === 0) return baseKeymap;
    const result = {};
    for (const [key, actionOrActions] of Object.entries(baseKeymap)) {
      const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];
      const filtered = actions.filter((id) => {
        const actionMode = registry.getEffectiveMode(id);
        if (!actionMode) return true;
        if (actionMode === activeMode) return true;
        if (id.startsWith(ACTION_MODE_PREFIX)) return true;
        return false;
      });
      if (filtered.length === 0) continue;
      if (activeMode && activeModeConfig?.passthrough !== false) {
        const modeActions = filtered.filter((id) => registry.getEffectiveMode(id) === activeMode);
        if (modeActions.length > 0) {
          result[key] = modeActions.length === 1 ? modeActions[0] : modeActions;
          continue;
        }
      }
      result[key] = filtered.length === 1 ? filtered[0] : filtered;
    }
    if (activeMode && activeModeConfig?.escapeExits !== false) {
      result["escape"] = "__mode:exit";
    }
    dbg.modes("effective keymap: %d bindings (active mode: %s)", Object.keys(result).length, activeMode ?? "none");
    return result;
  }, [keymap, activeMode, modesRegistry.modes, registry.actions, conflicts, config.disableConflicts]);
  const handlers = useMemo(() => {
    const map = {};
    for (const id of registry.actions.keys()) {
      map[id] = (e, captures) => registry.execute(id, captures, e);
    }
    if (activeMode) {
      map["__mode:exit"] = () => {
        modesRegistry.deactivateMode();
      };
    }
    return map;
  }, [registry.actions, activeMode, modesRegistry]);
  const hotkeysKeymap = useMemo(
    () => isModalOpen ? withoutModalKeys(effectiveKeymap) : effectiveKeymap,
    [isModalOpen, effectiveKeymap]
  );
  const hotkeysEnabled = isEnabled && !isEditingBinding && !isOmnibarOpen && !isLookupOpen;
  dbg.modes("hotkeys %s (editing=%s, omnibar=%s, lookup=%s)", hotkeysEnabled ? "enabled" : "disabled", isEditingBinding, isOmnibarOpen, isLookupOpen);
  const {
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    timeoutStartedAt: sequenceTimeoutStartedAt,
    sequenceTimeout
  } = useHotkeys(hotkeysKeymap, handlers, {
    enabled: hotkeysEnabled,
    sequenceTimeout: config.sequenceTimeout,
    isActionEnabled: registry.isActionEnabled
  });
  useEffect(() => {
    if (isAwaitingSequence && isModalOpen) {
      closeModal();
    }
  }, [isAwaitingSequence, isModalOpen, closeModal]);
  const searchActionsHelper = useCallback(
    (query) => searchActions(query, registry.actionRegistry, keymap, registry.isActionEnabled),
    [registry.actionRegistry, registry.isActionEnabled, keymap]
  );
  const getCompletions = useCallback(
    (pending) => getSequenceCompletions(pending, keymap, registry.actionRegistry, registry.isActionEnabled),
    [keymap, registry.actionRegistry, registry.isActionEnabled]
  );
  const executeAction = useCallback((id, captures, event) => {
    const actionMode = registry.getEffectiveMode(id);
    if (actionMode && modesRegistry.activeMode !== actionMode) {
      modesRegistry.activateMode(actionMode);
    }
    registry.execute(id, captures, event);
    trackRecentAction(id);
  }, [registry, trackRecentAction, modesRegistry]);
  const value = useMemo(() => ({
    storageKey: config.storageKey,
    builtinGroup: config.builtinGroup,
    preload: config.preload,
    registry,
    endpointsRegistry,
    isEnabled,
    isModalOpen,
    openModal,
    closeModal,
    toggleModal,
    isOmnibarOpen,
    openOmnibar,
    closeOmnibar,
    toggleOmnibar,
    registerInlineOmnibar,
    isLookupOpen,
    lookupInitialKeys,
    openLookup,
    closeLookup,
    toggleLookup,
    isEditingBinding,
    setIsEditingBinding,
    executeAction,
    recentActionIds,
    conflicts,
    hasConflicts,
    searchActions: searchActionsHelper,
    getCompletions,
    activeMode: modesRegistry.activeMode,
    modes: modesRegistry.modes,
    modesRegistry,
    activateMode: modesRegistry.activateMode,
    deactivateMode: modesRegistry.deactivateMode
  }), [
    config.storageKey,
    config.builtinGroup,
    config.preload,
    registry,
    endpointsRegistry,
    isEnabled,
    isModalOpen,
    openModal,
    closeModal,
    toggleModal,
    isOmnibarOpen,
    openOmnibar,
    closeOmnibar,
    toggleOmnibar,
    registerInlineOmnibar,
    isLookupOpen,
    lookupInitialKeys,
    openLookup,
    closeLookup,
    toggleLookup,
    isEditingBinding,
    executeAction,
    recentActionIds,
    conflicts,
    hasConflicts,
    searchActionsHelper,
    getCompletions,
    modesRegistry
  ]);
  const sequenceState = useMemo(() => ({
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    sequenceTimeoutStartedAt,
    sequenceTimeout
  }), [pendingKeys, isAwaitingSequence, cancelSequence, sequenceTimeoutStartedAt, sequenceTimeout]);
  return /* @__PURE__ */ jsx(ActionsRegistryContext.Provider, { value: registry, children: /* @__PURE__ */ jsx(ActionsRegistryApiContext.Provider, { value: registry.api, children: /* @__PURE__ */ jsx(ModesRegistryContext.Provider, { value: modesRegistry, children: /* @__PURE__ */ jsx(OmnibarEndpointsRegistryContext.Provider, { value: endpointsRegistry, children: /* @__PURE__ */ jsx(HotkeysContext.Provider, { value, children: /* @__PURE__ */ jsxs(SequenceStateContext.Provider, { value: sequenceState, children: [
    Object.entries(registry.modeCustomizations.userModes).map(([id, config2]) => /* @__PURE__ */ jsx(UserModeRegistration, { id, config: config2 }, id)),
    children,
    config.urlParams && /* @__PURE__ */ jsx(UrlParamsBuiltin, {})
  ] }) }) }) }) }) });
}
function UserModeRegistration({ id, config }) {
  useMode(id, {
    label: config.label,
    color: config.color,
    defaultBindings: config.bindings ?? []
  });
  return null;
}
function useHotkeysContext() {
  const context = useContext(HotkeysContext);
  if (!context) {
    throw new Error("useHotkeysContext must be used within a HotkeysProvider");
  }
  return context;
}
function useMaybeHotkeysContext() {
  return useContext(HotkeysContext);
}
function useSequenceState() {
  const context = useContext(SequenceStateContext);
  if (!context) {
    throw new Error("useSequenceState must be used within a HotkeysProvider");
  }
  return context;
}
function useMaybeSequenceState() {
  return useContext(SequenceStateContext);
}
var HANDLE_KEY = Symbol.for("use-prms.reflection");
function getReflectionHandle() {
  const handle = globalThis[HANDLE_KEY];
  return handle?.version === 1 ? handle : void 0;
}
function reflect(handle) {
  const present = (params) => [
    ...params.filter((p) => p.state !== "absent"),
    ...params.filter((p) => p.state === "absent")
  ];
  const hash = handle.reflectParams({ strategy: "hash" });
  const unknown = (strategy) => handle.reflectUnknown({ strategy }).map((u) => ({ ...u, strategy }));
  return {
    query: present(handle.reflectParams({ strategy: "query" })),
    hash: present(hash),
    unknown: [...unknown("query"), ...hash.length ? unknown("hash") : []]
  };
}
function useReflection(handle) {
  const [reflection, setReflection] = useState(() => reflect(handle));
  useEffect(() => {
    setReflection(reflect(handle));
    return handle.onReflectionChange(() => setReflection(reflect(handle)));
  }, [handle]);
  return reflection;
}
function assignment(key, raw, multi) {
  return multi ? raw.split(",").map((v) => `${key}=${v}`).join("&") : `${key}=${raw}`;
}
function formatValue(value) {
  if (value === void 0 || value === null) return "not set";
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join(", ") : "none";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function valueText(p) {
  if (p.state === "absent") {
    if (p.defaultRaw !== void 0 && p.defaultRaw !== "") return `default: ${p.defaultLabel ? `${p.defaultRaw} \xB7 ${p.defaultLabel}` : p.defaultRaw}`;
    return p.value === void 0 || p.value === null || p.value === "" ? "not set" : `default: ${formatValue(p.value)}`;
  }
  if (p.valueLabels) return p.raw.split(",").map((v, i) => p.valueLabels[i] ?? v).join(", ");
  return p.valueLabel;
}
var ownerName = (owner) => owner == null ? "the app" : owner;
function conflictText({ key, owners }, strategy) {
  return `${strategy === "hash" ? "#" : "?"}${key}= is read by ${owners.map(ownerName).join(" and ")}, which share its value`;
}
var descriptionNode = (d) => typeof d === "string" || typeof d === "number" || isValidElement(d) ? d : void 0;
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return /* @__PURE__ */ jsx(
    "button",
    {
      className: "kbd-url-param-copy",
      title: `Copy ${text}`,
      onClick: () => {
        void navigator.clipboard?.writeText(text).then(() => setCopied(true));
      },
      children: copied ? "Copied" : "Copy"
    }
  );
}
function ParamRow({ param: p, focused }) {
  const ref = useRef(null);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "nearest" });
  }, [focused]);
  const value = p.raw === void 0 ? p.key : assignment(p.key, p.raw, p.multi);
  const text = valueText(p);
  const description = descriptionNode(p.description);
  return /* @__PURE__ */ jsxs("div", { ref, className: "kbd-url-param", "data-key": p.key, "data-state": p.state, "data-focused": focused || void 0, children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-url-param-head", children: [
      /* @__PURE__ */ jsx("span", { className: "kbd-url-param-label", children: p.label ?? p.key }),
      /* @__PURE__ */ jsx("code", { className: "kbd-url-param-value", children: value }),
      text !== void 0 && /* @__PURE__ */ jsx("span", { className: "kbd-url-param-value-label", children: text }),
      (p.state === "stale" || p.state === "malformed") && /* @__PURE__ */ jsx("span", { className: "kbd-url-param-canonical", title: "What this value normalizes to", children: p.canonical === void 0 ? "default" : assignment(p.key, p.canonical, p.multi) }),
      p.raw !== void 0 && /* @__PURE__ */ jsx(CopyButton, { text: value })
    ] }),
    description !== void 0 && /* @__PURE__ */ jsx("div", { className: "kbd-url-param-description", children: description }),
    p.conflicts?.map((c) => /* @__PURE__ */ jsx("div", { className: "kbd-url-param-conflict", children: conflictText(c, p.strategy) }, c.key))
  ] });
}
function UnknownRow({ param: u, focused }) {
  const value = `${u.strategy === "hash" ? "#" : ""}${u.key}=${u.raw}`;
  return /* @__PURE__ */ jsx("div", { className: "kbd-url-param", "data-key": u.key, "data-state": "unknown", "data-focused": focused || void 0, children: /* @__PURE__ */ jsxs("div", { className: "kbd-url-param-head", children: [
    /* @__PURE__ */ jsx("code", { className: "kbd-url-param-value", children: value }),
    /* @__PURE__ */ jsx(CopyButton, { text: `${u.key}=${u.raw}` })
  ] }) });
}
function byOwner(params) {
  const groups = /* @__PURE__ */ new Map([[void 0, []]]);
  for (const p of params) {
    const group = groups.get(p.owner) ?? [];
    group.push(p);
    groups.set(p.owner, group);
  }
  const [app, ...libraries] = [...groups];
  return [app, ...libraries.sort(([a], [b]) => a.localeCompare(b))];
}
function UrlParamsModal({ handle, focusKey, onClose }) {
  const { query, hash, unknown } = useReflection(handle);
  const modalRef = useRef(null);
  useEffect(() => {
    modalRef.current?.focus();
  }, []);
  useHotkeys({ escape: "close" }, { close: onClose });
  const onBackdrop = useCallback((e) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);
  const rows = (params) => params.map((p) => /* @__PURE__ */ jsx(ParamRow, { param: p, focused: p.key === focusKey }, p.key));
  const groups = [
    ...byOwner(query).map(([owner, params]) => [owner === void 0 ? "Parameters" : `${owner} parameters`, rows(params)]),
    ...byOwner(hash).map(([owner, params]) => [owner === void 0 ? "Hash parameters" : `${owner} hash parameters`, rows(params)]),
    ["Unrecognized", unknown.map((u) => /* @__PURE__ */ jsx(UnknownRow, { param: u, focused: u.key === focusKey }, `${u.strategy}:${u.key}`))]
  ];
  const shown = groups.filter(([, rows2]) => rows2.length);
  return /* @__PURE__ */ jsx("div", { className: "kbd-backdrop", onClick: onBackdrop, children: /* @__PURE__ */ jsxs("div", { ref: modalRef, className: "kbd-modal kbd-url-params", role: "dialog", "aria-modal": "true", "aria-label": "URL parameters", tabIndex: -1, children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-modal-header", children: [
      /* @__PURE__ */ jsx("h2", { className: "kbd-modal-title", children: "URL parameters" }),
      /* @__PURE__ */ jsx("button", { className: "kbd-modal-close", onClick: onClose, "aria-label": "Close", children: "\xD7" })
    ] }),
    shown.length ? shown.map(([title, rows2]) => /* @__PURE__ */ jsxs("div", { className: "kbd-group", children: [
      /* @__PURE__ */ jsx("h3", { className: "kbd-group-title", children: title }),
      rows2
    ] }, title)) : /* @__PURE__ */ jsx("p", { className: "kbd-hint", children: "This page reads no URL parameters." })
  ] }) });
}
var words = (s) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function wordPrefixMatch(query, texts) {
  const haystack = texts.flatMap((t) => t ? words(t) : []);
  const terms = words(query);
  return terms.length > 0 && terms.every((term) => haystack.some((w) => w.startsWith(term)));
}
function searchReflection(query, { query: q, hash, unknown }, open) {
  const entries = [];
  for (const p of [...q, ...hash]) {
    const description = typeof p.description === "string" ? p.description : void 0;
    const valueLabels = Object.values(p.values ?? {});
    if (!wordPrefixMatch(query, [p.key, p.label, p.raw, description, p.owner, ...valueLabels])) continue;
    const value = p.raw === void 0 ? p.key : assignment(p.key, p.raw, p.multi);
    const text = valueText(p);
    const label = `${p.label ? `${p.label}: ` : ""}${value}${text === void 0 ? "" : ` (${text})`}`;
    entries.push({
      id: `${p.strategy}:${p.key}`,
      label,
      description,
      keywords: [p.key, ...p.owner ? [p.owner] : [], ...valueLabels],
      handler: () => open(p.key)
    });
  }
  for (const u of unknown) {
    if (!wordPrefixMatch(query, [u.key, u.raw])) continue;
    entries.push({
      id: `unknown:${u.strategy}:${u.key}`,
      label: `${u.key}=${u.raw}`,
      description: "Unrecognized",
      keywords: [u.key],
      handler: () => open(u.key)
    });
  }
  return entries;
}
function UrlParamsRegistration({ handle }) {
  const ctx = useMaybeHotkeysContext();
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);
  useAction(ACTION_URL_PARAMS, {
    label: "URL parameters",
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    keywords: ["url", "params", "parameters", "query", "querystring", "link", "address"],
    sortOrder: 3,
    handler: useCallback(() => setOpen((prev) => prev ? null : {}), [])
  });
  const filter = useCallback((query) => {
    const entries = searchReflection(query, reflect(handle), (focusKey) => setOpen({ focusKey }));
    return { entries, total: entries.length };
  }, [handle]);
  useOmnibarEndpoint(ACTION_URL_PARAMS, useMemo(() => ({
    group: "URL parameters",
    minQueryLength: 1,
    pageSize: 20,
    filter
  }), [filter]));
  return open ? /* @__PURE__ */ jsx(UrlParamsModal, { handle, focusKey: open.focusKey, onClose: close }) : null;
}
function UrlParamsBuiltin() {
  const ctx = useMaybeHotkeysContext();
  const [handle, setHandle] = useState(getReflectionHandle);
  const isOmnibarOpen = ctx?.isOmnibarOpen;
  const isModalOpen = ctx?.isModalOpen;
  useEffect(() => {
    if (!handle) setHandle(getReflectionHandle());
  }, [handle, isOmnibarOpen, isModalOpen]);
  return handle ? /* @__PURE__ */ jsx(UrlParamsRegistration, { handle }) : null;
}

export { HotkeysProvider, UrlParamsBuiltin, UrlParamsModal, getReflectionHandle, useHotkeysContext, useMaybeHotkeysContext, useMaybeSequenceState, useSequenceState };
//# sourceMappingURL=chunk-C3UTAH72.js.map
//# sourceMappingURL=chunk-C3UTAH72.js.map