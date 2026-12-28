import { isMac } from './chunk-QYUWLIQT.js';
import { forwardRef } from 'react';
import { jsx } from 'react/jsx-runtime';

var baseStyle = {
  width: "1.2em",
  height: "1.2em",
  marginRight: "2px",
  verticalAlign: "middle"
};
var wideStyle = {
  ...baseStyle,
  width: "1.4em"
};
var Command = forwardRef(
  ({ className, style, ...props }, ref) => /* @__PURE__ */ jsx(
    "svg",
    {
      ref,
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "currentColor",
      ...props,
      children: /* @__PURE__ */ jsx("path", { d: "M6 4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2v4H6a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2h4v2a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-2v-4h2a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v2h-4V6a2 2 0 0 0-2-2H6zm4 6h4v4h-4v-4z" })
    }
  )
);
Command.displayName = "Command";
var Ctrl = forwardRef(
  ({ className, style, ...props }, ref) => /* @__PURE__ */ jsx(
    "svg",
    {
      ref,
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      ...props,
      children: /* @__PURE__ */ jsx("path", { d: "M6 15l6-6 6 6" })
    }
  )
);
Ctrl.displayName = "Ctrl";
var Shift = forwardRef(
  ({ className, style, ...props }, ref) => /* @__PURE__ */ jsx(
    "svg",
    {
      ref,
      className,
      style: { ...wideStyle, ...style },
      viewBox: "0 0 28 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinejoin: "round",
      ...props,
      children: /* @__PURE__ */ jsx("path", { d: "M14 3L3 14h6v7h10v-7h6L14 3z" })
    }
  )
);
Shift.displayName = "Shift";
var Option = forwardRef(
  ({ className, style, ...props }, ref) => /* @__PURE__ */ jsx(
    "svg",
    {
      ref,
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      ...props,
      children: /* @__PURE__ */ jsx("path", { d: "M4 6h6l8 12h6M14 6h6" })
    }
  )
);
Option.displayName = "Option";
var Alt = forwardRef(
  ({ className, style, ...props }, ref) => /* @__PURE__ */ jsx(
    "svg",
    {
      ref,
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      ...props,
      children: /* @__PURE__ */ jsx("path", { d: "M4 18h8M12 18l4-6M12 18l4 0M16 12l4-6h-8" })
    }
  )
);
Alt.displayName = "Alt";
function getModifierIcon(modifier) {
  switch (modifier) {
    case "meta":
      return Command;
    case "ctrl":
      return Ctrl;
    case "shift":
      return Shift;
    case "opt":
      return Option;
    case "alt":
      return isMac() ? Option : Alt;
  }
}
var ModifierIcon = forwardRef(
  ({ modifier, ...props }, ref) => {
    const Icon = getModifierIcon(modifier);
    return /* @__PURE__ */ jsx(Icon, { ref, ...props });
  }
);
ModifierIcon.displayName = "ModifierIcon";

export { Alt, Command, Ctrl, ModifierIcon, Option, Shift, getModifierIcon };
//# sourceMappingURL=chunk-XK3M6E6R.js.map
//# sourceMappingURL=chunk-XK3M6E6R.js.map