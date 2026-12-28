import { jsx, jsxs } from 'react/jsx-runtime';

// src/KeyIcons.tsx
var baseStyle = {
  width: "1em",
  height: "1em",
  verticalAlign: "middle"
};
function Up({ className, style }) {
  return /* @__PURE__ */ jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsx("path", { d: "M12 19V5M5 12l7-7 7 7" })
    }
  );
}
function Down({ className, style }) {
  return /* @__PURE__ */ jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsx("path", { d: "M12 5v14M5 12l7 7 7-7" })
    }
  );
}
function Left({ className, style }) {
  return /* @__PURE__ */ jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsx("path", { d: "M19 12H5M12 5l-7 7 7 7" })
    }
  );
}
function Right({ className, style }) {
  return /* @__PURE__ */ jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsx("path", { d: "M5 12h14M12 5l7 7-7 7" })
    }
  );
}
function Enter({ className, style }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsx("path", { d: "M9 10l-4 4 4 4" }),
        /* @__PURE__ */ jsx("path", { d: "M19 6v8a2 2 0 01-2 2H5" })
      ]
    }
  );
}
function Backspace({ className, style }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsx("path", { d: "M21 4H8l-7 8 7 8h13a2 2 0 002-2V6a2 2 0 00-2-2z" }),
        /* @__PURE__ */ jsx("line", { x1: "18", y1: "9", x2: "12", y2: "15" }),
        /* @__PURE__ */ jsx("line", { x1: "12", y1: "9", x2: "18", y2: "15" })
      ]
    }
  );
}
function Tab({ className, style }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsx("line", { x1: "4", y1: "12", x2: "16", y2: "12" }),
        /* @__PURE__ */ jsx("polyline", { points: "12 8 16 12 12 16" }),
        /* @__PURE__ */ jsx("line", { x1: "20", y1: "6", x2: "20", y2: "18" })
      ]
    }
  );
}
var compactStyle = {
  width: "1.4em",
  height: "1.4em",
  verticalAlign: "middle"
};
function ArrowsMove({ className, style }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      style: { ...compactStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsx("line", { x1: "3", y1: "12", x2: "21", y2: "12" }),
        /* @__PURE__ */ jsx("polyline", { points: "18 9 21 12 18 15" }),
        /* @__PURE__ */ jsx("polyline", { points: "6 9 3 12 6 15" }),
        /* @__PURE__ */ jsx("line", { x1: "12", y1: "3", x2: "12", y2: "21" }),
        /* @__PURE__ */ jsx("polyline", { points: "9 6 12 3 15 6" }),
        /* @__PURE__ */ jsx("polyline", { points: "9 18 12 21 15 18" })
      ]
    }
  );
}
function ArrowsDpad({ className, style }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      style: { ...compactStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "currentColor",
      stroke: "none",
      children: [
        /* @__PURE__ */ jsx("polygon", { points: "12,2 8,9 16,9" }),
        /* @__PURE__ */ jsx("polygon", { points: "12,22 8,15 16,15" }),
        /* @__PURE__ */ jsx("polygon", { points: "2,12 9,8 9,16" }),
        /* @__PURE__ */ jsx("polygon", { points: "22,12 15,8 15,16" })
      ]
    }
  );
}
function ArrowsDouble({ className, style }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      style: { ...compactStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsx("line", { x1: "3", y1: "12", x2: "21", y2: "12" }),
        /* @__PURE__ */ jsx("polyline", { points: "18 9 21 12 18 15" }),
        /* @__PURE__ */ jsx("polyline", { points: "6 9 3 12 6 15" }),
        /* @__PURE__ */ jsx("line", { x1: "12", y1: "3", x2: "12", y2: "21" }),
        /* @__PURE__ */ jsx("polyline", { points: "9 6 12 3 15 6" }),
        /* @__PURE__ */ jsx("polyline", { points: "9 18 12 21 15 18" })
      ]
    }
  );
}
function getKeyIcon(key) {
  switch (key.toLowerCase()) {
    case "arrowup":
      return Up;
    case "arrowdown":
      return Down;
    case "arrowleft":
      return Left;
    case "arrowright":
      return Right;
    case "enter":
      return Enter;
    case "backspace":
      return Backspace;
    case "tab":
      return Tab;
    default:
      return null;
  }
}

export { ArrowsDouble, ArrowsDpad, ArrowsMove, Backspace, Down, Enter, Left, Right, Tab, Up, getKeyIcon };
//# sourceMappingURL=chunk-TDRBX75N.js.map
//# sourceMappingURL=chunk-TDRBX75N.js.map