import { useMaybeHotkeysContext } from './chunk-HETXQNFF.js';
import { useCallback } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function SearchIcon({ className }) {
  return /* @__PURE__ */ jsxs(
    "svg",
    {
      className,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: { width: "1em", height: "1em" },
      children: [
        /* @__PURE__ */ jsx("circle", { cx: "11", cy: "11", r: "7" }),
        /* @__PURE__ */ jsx("path", { d: "m20 20-4-4" })
      ]
    }
  );
}
function SearchTrigger({
  target = "omnibar",
  className,
  ariaLabel,
  children
}) {
  const ctx = useMaybeHotkeysContext();
  const handleClick = useCallback(() => {
    if (!ctx) return;
    if (target === "lookup") {
      ctx.openLookup();
    } else {
      ctx.openOmnibar();
    }
  }, [ctx, target]);
  if (!ctx) return null;
  const label = ariaLabel ?? (target === "lookup" ? "Open key lookup" : "Open command palette");
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      className,
      onClick: handleClick,
      "aria-label": label,
      children: children ?? /* @__PURE__ */ jsx(SearchIcon, {})
    }
  );
}

export { SearchIcon, SearchTrigger };
//# sourceMappingURL=chunk-2BQLILFY.js.map
//# sourceMappingURL=chunk-2BQLILFY.js.map