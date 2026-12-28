import { preloadModals } from './chunk-EQ452GJC.js';
import { SearchIcon } from './chunk-XQWMHPCU.js';
import { useMaybeHotkeysContext } from './chunk-ECPGD6ME.js';
import { useState, useRef, useEffect, useCallback } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function ChevronIcon({ direction }) {
  const d = direction === "up" ? "M18 15l-6-6-6 6" : "M6 9l6 6 6-6";
  return /* @__PURE__ */ jsx(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: { width: "1em", height: "1em" },
      children: /* @__PURE__ */ jsx("path", { d })
    }
  );
}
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
  position,
  longPressDuration = 400,
  primaryIcon,
  ariaLabel = "Open command palette",
  className,
  chevronMode = "separate",
  TooltipRenderer
}) {
  const ctx = useMaybeHotkeysContext();
  const [isSticky, setIsSticky] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [tooltip, setTooltip] = useState(null);
  const containerRef = useRef(null);
  const primaryBtnRef = useRef(null);
  const isExpanded = isSticky || isHovered;
  useEffect(() => {
    if (!isSticky) return;
    const handler = (e) => {
      const target = e.target;
      if (!document.contains(target)) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsSticky(false);
      }
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [isSticky]);
  useEffect(() => {
    const btn = primaryBtnRef.current;
    if (!btn) return;
    let timer = null;
    let longPressFired = false;
    const onTouchStart = (_e) => {
      longPressFired = false;
      timer = setTimeout(() => {
        longPressFired = true;
        setIsSticky((s) => !s);
      }, longPressDuration);
    };
    const onTouchEnd = (e) => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (longPressFired) {
        e.preventDefault();
      }
    };
    const onTouchMove = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    btn.addEventListener("touchstart", onTouchStart, { passive: false });
    btn.addEventListener("touchend", onTouchEnd, { passive: false });
    btn.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      btn.removeEventListener("touchstart", onTouchStart);
      btn.removeEventListener("touchend", onTouchEnd);
      btn.removeEventListener("touchmove", onTouchMove);
      if (timer) clearTimeout(timer);
    };
  }, [longPressDuration]);
  const handlePrimaryClick = useCallback(() => {
    if (!ctx) return;
    ctx.openOmnibar();
  }, [ctx]);
  const handleChevronClick = useCallback(() => {
    setIsSticky((s) => !s);
  }, []);
  if (!ctx) return null;
  const verticalProp = position?.top != null ? "top" : "bottom";
  const verticalVal = position?.top ?? position?.bottom ?? 20;
  const horizontalProp = position?.left != null ? "left" : "right";
  const horizontalVal = position?.left ?? position?.right ?? 20;
  const containerClasses = ["kbd-speed-dial"];
  if (isExpanded) containerClasses.push("kbd-speed-dial-expanded");
  if (chevronMode === "badge") containerClasses.push("kbd-speed-dial-badge-mode");
  if (className) containerClasses.push(className);
  const chevronClasses = ["kbd-speed-dial-chevron"];
  if (isSticky) chevronClasses.push("kbd-speed-dial-sticky");
  if (chevronMode === "badge") chevronClasses.push("kbd-speed-dial-badge");
  const builtinActions = [];
  if (showShortcuts) {
    builtinActions.push({
      key: "_kbd_shortcuts",
      label: "Shortcuts",
      icon: /* @__PURE__ */ jsx(KeyboardIcon, {}),
      onClick: () => ctx.openModal()
    });
  }
  const allSecondaryActions = [...builtinActions, ...actions ?? []];
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: containerRef,
      className: containerClasses.join(" "),
      style: {
        position: "fixed",
        [verticalProp]: `calc(${verticalVal}px + env(safe-area-inset-${verticalProp}, 0px))`,
        [horizontalProp]: `${horizontalVal}px`
      },
      onPointerEnter: (e) => {
        preloadModals();
        if (e.pointerType === "mouse") setIsHovered(true);
      },
      onPointerLeave: (e) => {
        if (e.pointerType === "mouse") setIsHovered(false);
      },
      onPointerDown: preloadModals,
      onFocus: preloadModals,
      children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            ref: primaryBtnRef,
            type: "button",
            className: "kbd-speed-dial-primary",
            onClick: handlePrimaryClick,
            "aria-label": ariaLabel,
            title: TooltipRenderer ? void 0 : ariaLabel,
            onMouseEnter: TooltipRenderer ? (e) => setTooltip({ key: "primary", title: ariaLabel, anchor: e.currentTarget }) : void 0,
            onMouseLeave: TooltipRenderer ? () => setTooltip(null) : void 0,
            children: primaryIcon ?? /* @__PURE__ */ jsx(SearchIcon, { className: "kbd-speed-dial-icon" })
          }
        ),
        chevronMode !== "none" && (() => {
          const chevronTitle = isExpanded ? "Collapse actions" : "Expand actions";
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              className: chevronClasses.join(" "),
              onClick: handleChevronClick,
              "aria-label": chevronTitle,
              "aria-expanded": isExpanded,
              title: TooltipRenderer ? void 0 : chevronTitle,
              onMouseEnter: TooltipRenderer ? (e) => setTooltip({ key: "chevron", title: chevronTitle, anchor: e.currentTarget }) : void 0,
              onMouseLeave: TooltipRenderer ? () => setTooltip(null) : void 0,
              children: /* @__PURE__ */ jsx(ChevronIcon, { direction: isExpanded ? "down" : "up" })
            }
          );
        })(),
        isExpanded && allSecondaryActions.map((action) => {
          const cls = "kbd-speed-dial-action";
          const tipProps = TooltipRenderer ? {
            onMouseEnter: (e) => setTooltip({ key: `action:${action.key}`, title: action.label, anchor: e.currentTarget }),
            onMouseLeave: () => setTooltip(null)
          } : { title: action.label };
          if (action.href) {
            const external = action.external ?? true;
            return /* @__PURE__ */ jsx(
              "a",
              {
                className: cls,
                href: action.href,
                "aria-label": action.label,
                ...external ? { target: "_blank", rel: "noopener noreferrer" } : {},
                ...tipProps,
                children: action.icon
              },
              action.key
            );
          }
          return /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              className: cls,
              onClick: action.onClick,
              "aria-label": action.label,
              ...tipProps,
              children: action.icon
            },
            action.key
          );
        }),
        TooltipRenderer && tooltip && /* @__PURE__ */ jsx(TooltipRenderer, { title: tooltip.title, anchor: tooltip.anchor }, tooltip.key)
      ]
    }
  );
}

export { SpeedDial };
//# sourceMappingURL=chunk-TPU2AZZT.js.map
//# sourceMappingURL=chunk-TPU2AZZT.js.map