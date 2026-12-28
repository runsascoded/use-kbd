import { useMaybeHotkeysContext } from './chunk-ECPGD6ME.js';
import { useMemo } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function ModeIndicator({
  position = "bottom-right",
  className
}) {
  const ctx = useMaybeHotkeysContext();
  const activeMode = ctx?.activeMode;
  const modeInfo = useMemo(() => {
    if (!activeMode || !ctx?.modes) return null;
    return ctx.modes.get(activeMode) ?? null;
  }, [activeMode, ctx?.modes]);
  if (!modeInfo || !activeMode) return null;
  const positionClass = `kbd-mode-${position}`;
  const classes = ["kbd-mode-indicator", positionClass, className].filter(Boolean).join(" ");
  return /* @__PURE__ */ jsxs(
    "div",
    {
      className: classes,
      style: modeInfo.config.color ? { "--kbd-mode-color": modeInfo.config.color } : void 0,
      children: [
        /* @__PURE__ */ jsx("span", { className: "kbd-mode-indicator-label", children: modeInfo.config.label }),
        /* @__PURE__ */ jsx(
          "button",
          {
            className: "kbd-mode-indicator-dismiss",
            onClick: () => ctx?.deactivateMode(),
            "aria-label": `Exit ${modeInfo.config.label} mode`,
            children: "\xD7"
          }
        )
      ]
    }
  );
}

export { ModeIndicator };
//# sourceMappingURL=chunk-V4DK22EA.js.map
//# sourceMappingURL=chunk-V4DK22EA.js.map