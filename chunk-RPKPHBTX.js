import { ModifierIcon } from './chunk-ZLK5R46A.js';
import { getKeyIcon } from './chunk-TDRBX75N.js';
import { formatKeyForDisplay } from './chunk-33N3GV67.js';
import { jsx, Fragment, jsxs } from 'react/jsx-runtime';

function renderModifierIcons(modifiers, className = "kbd-modifier-icon") {
  const icons = [];
  if (modifiers.meta) {
    icons.push(/* @__PURE__ */ jsx(ModifierIcon, { modifier: "meta", className }, "meta"));
  }
  if (modifiers.ctrl) {
    icons.push(/* @__PURE__ */ jsx(ModifierIcon, { modifier: "ctrl", className }, "ctrl"));
  }
  if (modifiers.alt) {
    icons.push(/* @__PURE__ */ jsx(ModifierIcon, { modifier: "alt", className }, "alt"));
  }
  if (modifiers.shift) {
    icons.push(/* @__PURE__ */ jsx(ModifierIcon, { modifier: "shift", className }, "shift"));
  }
  return icons;
}
function renderKeyContent(key, iconClassName = "kbd-key-icon") {
  const Icon = getKeyIcon(key);
  const displayKey = formatKeyForDisplay(key);
  return Icon ? /* @__PURE__ */ jsx(Icon, { className: iconClassName }) : /* @__PURE__ */ jsx(Fragment, { children: displayKey });
}
function renderSeqElem(elem, index, kbdClassName = "kbd-kbd") {
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsx("kbd", { className: kbdClassName, children: "\u27E8#\u27E9" }, index);
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsx("kbd", { className: kbdClassName, children: "\u27E8##\u27E9" }, index);
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsx("kbd", { className: kbdClassName, children: "\u27E8#.#\u27E9" }, index);
  }
  return /* @__PURE__ */ jsxs("kbd", { className: kbdClassName, children: [
    renderModifierIcons(elem.modifiers),
    renderKeyContent(elem.key)
  ] }, index);
}
function renderKeySeq(keySeq, kbdClassName = "kbd-kbd") {
  return keySeq.map((elem, i) => renderSeqElem(elem, i, kbdClassName));
}

export { renderKeyContent, renderKeySeq, renderModifierIcons, renderSeqElem };
//# sourceMappingURL=chunk-RPKPHBTX.js.map
//# sourceMappingURL=chunk-RPKPHBTX.js.map