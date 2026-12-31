import { useOmnibarCloseKeys } from './chunk-6M3CGLNF.js';
import { useCloseOnFocusLoss } from './chunk-DXACLWDU.js';
import { useMaybeHotkeysContext, useHotkeysContext } from './chunk-HWAN7S62.js';
import { useAction } from './chunk-SYAYHN7W.js';
import { ACTION_MODAL, DEFAULT_BUILTIN_GROUP, ACTION_OMNIBAR, ACTION_LOOKUP } from './chunk-5YFL4AHB.js';
import { parseHotkeyString, isShiftedSymbol } from './chunk-QYUWLIQT.js';
import { useState, useCallback, useRef, useReducer, useEffect, useMemo } from 'react';
import { jsx } from 'react/jsx-runtime';

function lazyBody(importer) {
  let component;
  let pending;
  return {
    load: () => pending ?? (pending = importer().then(
      (c) => component = c,
      (err) => {
        pending = void 0;
        throw err;
      }
    )),
    get: () => component
  };
}
var shortcutsModalBody = lazyBody(() => import('./ShortcutsModal.js').then((m) => m.ShortcutsModalBody));
var omnibarBody = lazyBody(() => import('./Omnibar.js').then((m) => m.OmnibarBody));
var lookupModalBody = lazyBody(() => import('./LookupModal.js').then((m) => m.LookupModalBody));
var EMPTY_KEYMAP = {};
var preloaders = /* @__PURE__ */ new Set();
function preloadModals() {
  for (const load of preloaders) load();
}
var MODIFIER_KEYS = {
  meta: ["Meta", "Control"],
  ctrl: ["Control"],
  alt: ["Alt"],
  shift: ["Shift"]
};
function intentKeys(keymap, actionId) {
  const keys = /* @__PURE__ */ new Set();
  for (const [binding, actions] of Object.entries(keymap)) {
    if (![actions].flat().includes(actionId)) continue;
    const [first, ...rest] = parseHotkeyString(binding);
    if (!first) continue;
    for (const [mod, names] of Object.entries(MODIFIER_KEYS)) {
      if (first.modifiers[mod]) names.forEach((k) => keys.add(k));
    }
    if (isShiftedSymbol(first.key)) keys.add("Shift");
    if (rest.length) keys.add(first.key);
  }
  return keys;
}
function useLazyBody(lazy, needed, preload, keymap, actionId) {
  const [, loaded] = useReducer((n) => n + 1, 0);
  const Body = lazy.get();
  useEffect(() => {
    if (!needed || Body) return;
    let live = true;
    lazy.load().then(
      () => {
        if (live) loaded();
      },
      (err) => console.error("use-kbd: failed to load a modal", err)
    );
    return () => {
      live = false;
    };
  }, [lazy, needed, Body]);
  useEffect(() => {
    if (Body || preload === "none") return;
    const load = () => {
      lazy.load().catch(() => {
      });
    };
    preloaders.add(load);
    let cancelIdle;
    if (preload === "idle") {
      if (typeof requestIdleCallback === "function") {
        const id = requestIdleCallback(load, { timeout: 5e3 });
        cancelIdle = () => cancelIdleCallback(id);
      } else {
        const id = setTimeout(load, 2e3);
        cancelIdle = () => clearTimeout(id);
      }
    }
    return () => {
      preloaders.delete(load);
      cancelIdle?.();
    };
  }, [lazy, preload, Body]);
  const keys = useMemo(() => keymap ? intentKeys(keymap, actionId) : /* @__PURE__ */ new Set(), [keymap, actionId]);
  useEffect(() => {
    if (Body || preload === "none" || !keys.size) return;
    const onKeyDown = (e) => {
      if (keys.has(e.key) || keys.has(e.key.toLowerCase())) lazy.load().catch(() => {
      });
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [lazy, preload, Body, keys]);
  return Body;
}
function useSticky(on) {
  const [sticky, setSticky] = useState(on);
  if (on && !sticky) setSticky(true);
  return sticky || on;
}
function ShortcutsModal(props) {
  const { isOpen: isOpenProp, onClose: onCloseProp, defaultBinding = "?", backdropClassName = "kbd-backdrop" } = props;
  const ctx = useMaybeHotkeysContext();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = isOpenProp ?? ctx?.isModalOpen ?? internalIsOpen;
  useAction(ACTION_MODAL, {
    label: "Show shortcuts",
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    sortOrder: 0,
    protected: true,
    // Prevent users from removing the only way to edit shortcuts
    handler: useCallback(() => {
      if (ctx) {
        ctx.toggleModal();
      } else {
        setInternalIsOpen((prev) => !prev);
      }
    }, [ctx])
  });
  const onClose = useCallback(() => {
    setInternalIsOpen(false);
    if (onCloseProp) {
      onCloseProp();
    } else {
      ctx?.closeModal();
    }
  }, [onCloseProp, ctx]);
  const mounted = useSticky(isOpen);
  const Body = useLazyBody(shortcutsModalBody, mounted, ctx?.preload ?? "idle", ctx?.registry.keymap, ACTION_MODAL);
  if (Body && mounted) return /* @__PURE__ */ jsx(Body, { ...props, isOpen, onClose });
  return isOpen ? /* @__PURE__ */ jsx("div", { className: backdropClassName, onClick: (e) => {
    if (e.target === e.currentTarget) onClose();
  } }) : null;
}
function Omnibar(props) {
  const { isOpen: isOpenProp, defaultBinding = "meta+k", inline = false, onClose: onCloseProp, children } = props;
  const ctx = useMaybeHotkeysContext();
  useAction(ACTION_OMNIBAR, {
    label: "Command palette",
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    sortOrder: 1,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: useCallback(() => ctx?.toggleOmnibar(), [ctx?.toggleOmnibar])
  });
  const isOpen = isOpenProp ?? ctx?.isOmnibarOpen ?? false;
  const mounted = useSticky(isOpen || inline);
  const Body = useLazyBody(omnibarBody, mounted, ctx?.preload ?? "idle", ctx?.registry.keymap, ACTION_OMNIBAR);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const close = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    if (onCloseProp) onCloseProp();
    else ctx?.closeOmnibar();
  }, [onCloseProp, ctx]);
  if (Body && mounted) return /* @__PURE__ */ jsx(Body, { ...props, initialQuery: draft.query, initialFocus: draft.focused, initialSubmit: draft.submit ?? void 0 });
  if (!(isOpen || inline) || children) return null;
  return /* @__PURE__ */ jsx(
    OmnibarPlaceholder,
    {
      ...props,
      isOpen,
      keymap: props.keymap ?? ctx?.registry.keymap ?? EMPTY_KEYMAP,
      query: draft.query,
      setDraft,
      close
    }
  );
}
var EMPTY_DRAFT = { query: "", focused: false, submit: null };
function OmnibarPlaceholder({
  isOpen,
  keymap,
  inline = false,
  placeholder = "Type a command...",
  backdropClassName = "kbd-omnibar-backdrop",
  omnibarClassName = "kbd-omnibar",
  query,
  setDraft,
  close
}) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  useOmnibarCloseKeys(isOpen, keymap, close);
  useCloseOnFocusLoss(isOpen && !inline, containerRef, close, inputRef);
  const header = /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-header", children: /* @__PURE__ */ jsx(
    "input",
    {
      ref: inputRef,
      type: "text",
      className: "kbd-omnibar-input",
      value: query,
      onChange: (e) => {
        const { value } = e.target;
        setDraft((d) => ({ ...d, query: value, submit: null }));
      },
      onKeyDown: (e) => {
        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
        e.preventDefault();
        const { nativeEvent } = e;
        setDraft((d) => ({ ...d, submit: nativeEvent }));
      },
      onFocus: () => setDraft((d) => ({ ...d, focused: true })),
      onBlur: () => setDraft((d) => ({ ...d, focused: false })),
      placeholder,
      "aria-label": inline ? placeholder : void 0,
      autoFocus: !inline,
      autoComplete: "off",
      autoCorrect: "off",
      autoCapitalize: "off",
      spellCheck: false
    }
  ) });
  if (inline) {
    return /* @__PURE__ */ jsx("div", { ref: containerRef, className: `${omnibarClassName} kbd-omnibar-inline`, role: "search", children: header });
  }
  return /* @__PURE__ */ jsx("div", { className: backdropClassName, onClick: (e) => {
    if (e.target === e.currentTarget) close();
  }, children: /* @__PURE__ */ jsx("div", { ref: containerRef, className: omnibarClassName, role: "dialog", "aria-modal": "true", "aria-label": "Command palette", children: header }) });
}
function LookupModal({ defaultBinding = "meta+shift+k" } = {}) {
  const { builtinGroup, isLookupOpen, toggleLookup, preload, registry } = useHotkeysContext();
  useAction(ACTION_LOOKUP, {
    label: "Key lookup",
    group: builtinGroup,
    sortOrder: 2,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: useCallback(() => toggleLookup(), [toggleLookup])
  });
  const mounted = useSticky(isLookupOpen);
  const Body = useLazyBody(lookupModalBody, mounted, preload, registry.keymap, ACTION_LOOKUP);
  return Body && mounted ? /* @__PURE__ */ jsx(Body, {}) : null;
}

export { LookupModal, Omnibar, ShortcutsModal, preloadModals };
//# sourceMappingURL=chunk-SLF36IBP.js.map
//# sourceMappingURL=chunk-SLF36IBP.js.map