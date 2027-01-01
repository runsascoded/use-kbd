import { preloadModals } from './chunk-HZI2GOV7.js';
import { SpeedDialCore } from './chunk-FT3MIF7E.js';
import { SearchIcon } from './chunk-RFJHCZ73.js';
import { useMaybeHotkeysContext } from './chunk-C3UTAH72.js';
import { ACTION_MODAL, ACTION_OMNIBAR } from './chunk-5YFL4AHB.js';
import { formatBinding } from './chunk-33N3GV67.js';
import { jsx, jsxs } from 'react/jsx-runtime';

function KeyboardIcon() {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: { width: "1em", height: "1em" },
      children: [
        /* @__PURE__ */ jsx("rect", { x: "2", y: "4", width: "20", height: "16", rx: "2" }),
        /* @__PURE__ */ jsx("path", { d: "M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8" })
      ]
    }
  );
}
function SpeedDial({
  actions,
  showShortcuts = true,
  primaryIcon,
  ariaLabel = "Open command palette",
  ...props
}) {
  const ctx = useMaybeHotkeysContext();
  if (!ctx) return null;
  const bindingOf = (actionId) => {
    const binding = actionId && ctx.registry.getFirstBindingForAction(actionId);
    return binding ? formatBinding(binding) : void 0;
  };
  const menu = [];
  if (showShortcuts) {
    menu.push({
      key: "_kbd_shortcuts",
      label: "Shortcuts",
      icon: /* @__PURE__ */ jsx(KeyboardIcon, {}),
      onClick: () => ctx.openModal(),
      binding: bindingOf(ACTION_MODAL)
    });
  }
  for (const { actionId, label, onClick, ...action } of actions ?? []) {
    menu.push({
      ...action,
      label: label ?? (actionId && ctx.registry.actions.get(actionId)?.config.label) ?? action.key,
      binding: bindingOf(actionId),
      onClick: actionId ? () => {
        ctx.executeAction(actionId);
        onClick?.();
      } : onClick
    });
  }
  return /* @__PURE__ */ jsx(
    SpeedDialCore,
    {
      ...props,
      primary: {
        key: "_kbd_search",
        label: ariaLabel,
        icon: primaryIcon ?? /* @__PURE__ */ jsx(SearchIcon, { className: "kbd-speed-dial-icon" }),
        onClick: () => ctx.openOmnibar(),
        binding: bindingOf(ACTION_OMNIBAR)
      },
      actions: menu,
      tabLabel: "Search and actions",
      onWarm: preloadModals
    }
  );
}

export { SpeedDial };
//# sourceMappingURL=chunk-5K27NEBK.js.map
//# sourceMappingURL=chunk-5K27NEBK.js.map