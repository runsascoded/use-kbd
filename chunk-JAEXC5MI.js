import { renderModifierIcons, renderKeyContent } from './chunk-RPKPHBTX.js';
import { useMaybeHotkeysContext } from './chunk-PFJJZPEO.js';
import { ACTION_MODAL, ACTION_OMNIBAR, ACTION_LOOKUP } from './chunk-5YFL4AHB.js';
import { parseKeySeq } from './chunk-33N3GV67.js';
import { useRef, useEffect, Fragment as Fragment$1 } from 'react';
import { jsx, Fragment, jsxs } from 'react/jsx-runtime';

function KeyCombo({ combo }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    renderModifierIcons(combo.modifiers),
    renderKeyContent(combo.key)
  ] });
}
function SeqElemDisplay({ elem }) {
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsx("span", { className: "kbd-placeholder", title: "Any single digit (0-9)", children: "#" });
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsx("span", { className: "kbd-placeholder", title: "One or more digits (0-9)", children: "##" });
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsx("span", { className: "kbd-placeholder", title: "A number (integer or decimal)", children: "#.#" });
  }
  return /* @__PURE__ */ jsx(KeyCombo, { combo: { key: elem.key, modifiers: elem.modifiers } });
}
function BindingDisplay({ binding }) {
  const sequence = parseKeySeq(binding);
  return /* @__PURE__ */ jsx(Fragment, { children: sequence.map((elem, i) => /* @__PURE__ */ jsxs(Fragment$1, { children: [
    i > 0 && /* @__PURE__ */ jsx("span", { className: "kbd-sequence-sep", children: " " }),
    /* @__PURE__ */ jsx(SeqElemDisplay, { elem })
  ] }, i)) });
}
function Kbd({
  action,
  separator = " / ",
  all = false,
  fallback = null,
  className,
  clickable = true
}) {
  const ctx = useMaybeHotkeysContext();
  const warnedRef = useRef(false);
  const bindings = ctx ? all ? ctx.registry.getBindingsForAction(action) : [ctx.registry.getFirstBindingForAction(action)].filter(Boolean) : [];
  useEffect(() => {
    if (!ctx) return;
    if (warnedRef.current) return;
    const timer = setTimeout(() => {
      if (!ctx.registry.actions.has(action)) {
        console.warn(`Kbd: Action "${action}" not found in registry`);
        warnedRef.current = true;
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [ctx, action]);
  if (!ctx) {
    return null;
  }
  if (bindings.length === 0) {
    return /* @__PURE__ */ jsx(Fragment, { children: fallback });
  }
  const content = bindings.map((binding, i) => /* @__PURE__ */ jsxs(Fragment$1, { children: [
    i > 0 && separator,
    /* @__PURE__ */ jsx(BindingDisplay, { binding })
  ] }, binding));
  if (clickable) {
    return /* @__PURE__ */ jsx(
      "kbd",
      {
        className: `${className || ""} kbd-clickable`.trim(),
        onClick: () => ctx.executeAction(action),
        role: "button",
        tabIndex: 0,
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            ctx.executeAction(action);
          }
        },
        children: content
      }
    );
  }
  return /* @__PURE__ */ jsx("kbd", { className, children: content });
}
function Key(props) {
  return /* @__PURE__ */ jsx(Kbd, { ...props, clickable: false });
}
function Kbds(props) {
  return /* @__PURE__ */ jsx(Kbd, { ...props, all: true });
}
function KbdModal(props) {
  return /* @__PURE__ */ jsx(Kbd, { ...props, action: ACTION_MODAL });
}
function KbdOmnibar(props) {
  return /* @__PURE__ */ jsx(Kbd, { ...props, action: ACTION_OMNIBAR });
}
function KbdLookup(props) {
  return /* @__PURE__ */ jsx(Kbd, { ...props, action: ACTION_LOOKUP });
}

export { Kbd, KbdLookup, KbdModal, KbdOmnibar, Kbds, Key };
//# sourceMappingURL=chunk-JAEXC5MI.js.map
//# sourceMappingURL=chunk-JAEXC5MI.js.map