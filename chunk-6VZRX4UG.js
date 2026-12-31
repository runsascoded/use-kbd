import { useMaybeHotkeysContext } from './chunk-C3UTAH72.js';
import { useState, useEffect, useCallback } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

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
      children: [
        /* @__PURE__ */ jsx("circle", { cx: "11", cy: "11", r: "7" }),
        /* @__PURE__ */ jsx("path", { d: "m20 20-4-4" })
      ]
    }
  );
}
function MobileFAB({
  target = "omnibar",
  visibility = "auto",
  hideOnScroll = true,
  scrollIdleDelay = 800,
  className,
  ariaLabel,
  icon
}) {
  const ctx = useMaybeHotkeysContext();
  const [isScrolling, setIsScrolling] = useState(false);
  useEffect(() => {
    if (!hideOnScroll) return;
    let scrollTimeout;
    const handleScroll = () => {
      setIsScrolling(true);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setIsScrolling(false);
      }, scrollIdleDelay);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, [hideOnScroll, scrollIdleDelay]);
  const handleClick = useCallback(() => {
    if (!ctx) return;
    if (target === "lookup") {
      ctx.openLookup();
    } else {
      ctx.openOmnibar();
    }
  }, [ctx, target]);
  if (visibility === "never") return null;
  if (!ctx) return null;
  const classNames = ["kbd-fab"];
  if (visibility === "auto") {
    classNames.push("kbd-fab-auto");
  }
  if (isScrolling) {
    classNames.push("kbd-fab-hidden");
  }
  if (className) {
    classNames.push(className);
  }
  const label = ariaLabel ?? (target === "lookup" ? "Open key lookup" : "Open command palette");
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      className: classNames.join(" "),
      onClick: handleClick,
      "aria-label": label,
      children: icon ?? /* @__PURE__ */ jsx(SearchIcon, { className: "kbd-fab-icon" })
    }
  );
}

export { MobileFAB };
//# sourceMappingURL=chunk-6VZRX4UG.js.map
//# sourceMappingURL=chunk-6VZRX4UG.js.map