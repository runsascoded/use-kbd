import { preloadModals } from './chunk-TJNTSVKQ.js';
import { useContributedSpeedDialActions } from './chunk-RTYTEZWT.js';
import { SpeedDialCore } from './chunk-YHH3SQER.js';
import { SearchIcon } from './chunk-DLEMQ67J.js';
import { useMaybeHotkeysContext } from './chunk-PFJJZPEO.js';
import { ACTION_MODAL, ACTION_OMNIBAR } from './chunk-5YFL4AHB.js';
import { formatBinding } from './chunk-33N3GV67.js';
import { jsx, jsxs } from 'react/jsx-runtime';

var SHORTCUTS_KEY = "_kbd_shortcuts";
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
  const contributed = useContributedSpeedDialActions();
  if (!ctx) return null;
  const bindingOf = (actionId) => {
    const binding = actionId && ctx.registry.getFirstBindingForAction(actionId);
    return binding ? formatBinding(binding) : void 0;
  };
  const shortcuts = (own) => ({
    key: SHORTCUTS_KEY,
    label: own?.label ?? "Shortcuts",
    icon: own?.icon ?? /* @__PURE__ */ jsx(KeyboardIcon, {}),
    onClick: () => {
      ctx.openModal();
      own?.onClick?.();
    },
    binding: bindingOf(ACTION_MODAL),
    keepOpen: own?.keepOpen
  });
  const all = [...contributed, ...actions ?? []];
  const menu = [];
  if (showShortcuts && !all.some((action) => action.key === SHORTCUTS_KEY)) menu.push(shortcuts());
  const keys = new Set(menu.map((action) => action.key));
  for (const own of all) {
    const { actionId, label, onClick, ...action } = own;
    if (keys.has(action.key)) continue;
    keys.add(action.key);
    if (action.key === SHORTCUTS_KEY) {
      if (showShortcuts) menu.push(shortcuts(own));
      continue;
    }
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
//# sourceMappingURL=chunk-ZGZ7ZJC6.js.map
//# sourceMappingURL=chunk-ZGZ7ZJC6.js.map