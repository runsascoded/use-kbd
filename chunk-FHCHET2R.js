import { ModifierIcon } from './chunk-XK3M6E6R.js';
import { resolveHref, isModifiedLinkClick } from './chunk-BXJO5I2N.js';
import { isMac } from './chunk-QYUWLIQT.js';
import { forwardRef } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var OmnibarResultRow = forwardRef(
  function OmnibarResultRow2({ href, onExecute, onNavigate, onClick, onAuxClick, children, ...props }, ref) {
    const handleClick = (event) => {
      if (event.button !== 0 && event.button !== 1) return;
      if (url && isModifiedLinkClick(event.nativeEvent)) {
        const link = event.currentTarget;
        link.href = resolveHref(href) ?? url;
        window.setTimeout(onNavigate, 0);
        return;
      }
      event.preventDefault();
      onExecute(event.nativeEvent);
    };
    const url = resolveHref(href);
    const handlers = {
      onClick: (event) => {
        handleClick(event);
        onClick?.(event);
      },
      onAuxClick: (event) => {
        handleClick(event);
        onAuxClick?.(event);
      }
    };
    return url ? /* @__PURE__ */ jsxs("a", { ...props, ...handlers, ref, href: url, rel: "noopener", children: [
      children,
      /* @__PURE__ */ jsx("svg", { className: "kbd-omnibar-link-indicator", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ jsx("path", { d: "M4 12 12 4M4 4h8v8" }) })
    ] }) : /* @__PURE__ */ jsx("div", { ...props, ...handlers, ref, children });
  }
);
function OmnibarNewTabHint() {
  const mac = isMac();
  return /* @__PURE__ */ jsxs("div", { className: "kbd-omnibar-new-tab-hint", "aria-label": `${mac ? "Command" : "Ctrl"}+Enter: open in a new tab; ${mac ? "Command" : "Ctrl"}+Shift+Enter: open and switch to a new tab; Shift+Enter: open in a new window`, children: [
    /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-navigation-hint", children: [
      /* @__PURE__ */ jsxs("kbd", { className: "kbd-kbd", children: [
        mac ? /* @__PURE__ */ jsx(ModifierIcon, { modifier: "meta", "aria-hidden": "true" }) : "Ctrl",
        "\u21B5"
      ] }),
      " new tab"
    ] }),
    /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-navigation-hint", children: [
      /* @__PURE__ */ jsxs("kbd", { className: "kbd-kbd", children: [
        mac ? /* @__PURE__ */ jsx(ModifierIcon, { modifier: "meta", "aria-hidden": "true" }) : "Ctrl",
        /* @__PURE__ */ jsx(ModifierIcon, { modifier: "shift", "aria-hidden": "true" }),
        "\u21B5"
      ] }),
      " switch"
    ] }),
    /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-navigation-hint", children: [
      /* @__PURE__ */ jsxs("kbd", { className: "kbd-kbd", children: [
        /* @__PURE__ */ jsx(ModifierIcon, { modifier: "shift", "aria-hidden": "true" }),
        "\u21B5"
      ] }),
      " new window"
    ] })
  ] });
}

export { OmnibarNewTabHint, OmnibarResultRow };
//# sourceMappingURL=chunk-FHCHET2R.js.map
//# sourceMappingURL=chunk-FHCHET2R.js.map