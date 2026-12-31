import { useSpeedDialPlacement, SPEED_DIAL_CORNERS } from './chunk-GDBV3ROJ.js';
import { useState, useRef, useCallback, useLayoutEffect, useEffect } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

var CLEARANCE_GAP = 8;
var MOVE_MS = 300;
function safeAreaInsets() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  document.documentElement.append(probe);
  const cs = getComputedStyle(probe);
  const insets = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  probe.remove();
  return insets;
}
var sameBoxes = (a, b) => !!a && SPEED_DIAL_CORNERS.every((c) => a[c].top === b[c].top && a[c].left === b[c].left && a[c].bottom === b[c].bottom && a[c].right === b[c].right);
var tipText = ({ label, binding }) => binding ? `${label} (${binding})` : label;
function isCrossOrigin(href) {
  if (typeof window === "undefined") return /^https?:\/\//i.test(href);
  const url = new URL(href, window.location.href);
  return (url.protocol === "http:" || url.protocol === "https:") && url.origin !== window.location.origin;
}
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
function TabHandle({ kind, side }) {
  return /* @__PURE__ */ jsxs("span", { className: `kbd-speed-dial-tab-handle kbd-speed-dial-tab-${kind}`, "aria-hidden": true, children: [
    kind === "caret" && /* @__PURE__ */ jsx("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ jsx("path", { d: side === "right" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6" }) }),
    kind === "dots" && /* @__PURE__ */ jsxs("svg", { viewBox: "0 0 8 24", fill: "currentColor", children: [
      /* @__PURE__ */ jsx("circle", { cx: "4", cy: "5", r: "2" }),
      /* @__PURE__ */ jsx("circle", { cx: "4", cy: "12", r: "2" }),
      /* @__PURE__ */ jsx("circle", { cx: "4", cy: "19", r: "2" })
    ] })
  ] });
}
function SpeedDialCore({
  primary,
  actions,
  position,
  longPressDuration = 400,
  className,
  chevronMode = "separate",
  TooltipRenderer,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeOnAction = true,
  onAction,
  avoid,
  tabHandle = "pill",
  tabLabel = "Actions",
  onWarm
}) {
  const controlled = openProp !== void 0;
  const [facts, setFacts] = useState(() => ({
    pinned: openProp ?? defaultOpen,
    hovered: false,
    hoverBlocked: false,
    openRequest: null
  }));
  const factsRef = useRef(facts);
  const update = useCallback((patch) => {
    factsRef.current = { ...factsRef.current, ...patch };
    setFacts(factsRef.current);
  }, []);
  const [tooltip, setTooltip] = useState(null);
  const containerRef = useRef(null);
  const primaryBtnRef = useRef(null);
  const chevronRef = useRef(null);
  const tabRef = useRef(null);
  const home = `${position?.top != null ? "top" : "bottom"}-${position?.left != null ? "left" : "right"}`;
  const verticalVal = position?.top ?? position?.bottom ?? 20;
  const horizontalVal = position?.left ?? position?.right ?? 20;
  const [boxes, setBoxes] = useState(null);
  useLayoutEffect(() => {
    const container = containerRef.current;
    const primary2 = primaryBtnRef.current;
    if (!container || !primary2) return;
    const measure = () => {
      const root = document.documentElement;
      const vw = root.clientWidth;
      const vh = root.clientHeight;
      const chevron = chevronRef.current;
      const w = Math.max(primary2.offsetWidth, chevron?.offsetWidth ?? 0);
      let h = primary2.offsetHeight;
      if (chevron) {
        const ccs = getComputedStyle(chevron);
        h += (parseFloat(getComputedStyle(container).rowGap) || 0) + chevron.offsetHeight + parseFloat(ccs.marginTop) + parseFloat(ccs.marginBottom);
      }
      const insets = safeAreaInsets();
      const next = Object.fromEntries(SPEED_DIAL_CORNERS.map((corner2) => {
        const [v, hz] = corner2.split("-");
        const top = v === "top" ? verticalVal + insets.top : vh - verticalVal - insets.bottom - h;
        const left = hz === "left" ? horizontalVal : vw - horizontalVal - w;
        return [corner2, { top, left, bottom: top + h, right: left + w }];
      }));
      setBoxes((prev) => sameBoxes(prev, next) ? prev : next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(primary2);
    if (chevronRef.current) ro.observe(chevronRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [verticalVal, horizontalVal, chevronMode]);
  const { corner, tucked } = useSpeedDialPlacement(boxes, home, avoid);
  const [verticalProp, horizontalProp] = corner.split("-");
  const box = boxes?.[corner] ?? null;
  const placed = useRef({ corner, tucked });
  useLayoutEffect(() => {
    const prev = placed.current;
    placed.current = { corner, tucked };
    const container = containerRef.current;
    if (prev.corner === corner || prev.tucked || tucked || !boxes || !container) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = boxes[prev.corner];
    const to = boxes[corner];
    container.animate(
      [{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: "0 0" }],
      { duration: MOVE_MS, easing: "ease-in-out" }
    );
  }, [corner, tucked, boxes]);
  useEffect(() => {
    if (!box) return;
    const root = document.documentElement;
    const vw = root.clientWidth;
    const vh = root.clientHeight;
    const vars = [
      [`--speed-dial-clear-${verticalProp}`, verticalProp === "bottom" ? vh - box.top : box.bottom],
      [`--speed-dial-clear-${horizontalProp}`, horizontalProp === "right" ? vw - box.left : box.right]
    ];
    for (const [name, px] of vars) root.style.setProperty(name, `${px + CLEARANCE_GAP}px`);
    root.dataset.speedDialCorner = `${verticalProp}-${horizontalProp}`;
    return () => {
      for (const [name] of vars) root.style.removeProperty(name);
      delete root.dataset.speedDialCorner;
    };
  }, [box, verticalProp, horizontalProp]);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.speedDialForm = tucked ? "tab" : "fab";
    return () => {
      delete root.dataset.speedDialForm;
    };
  }, [tucked]);
  useEffect(() => {
    if (!tucked) return;
    const active = document.activeElement;
    if (active && (active === primaryBtnRef.current || active === chevronRef.current)) tabRef.current?.focus();
  }, [tucked]);
  const openOf = ({ pinned, hovered, hoverBlocked }) => openProp ?? (pinned || hovered && !hoverBlocked);
  const isExpanded = openOf(facts);
  const currentOpen = () => openOf(factsRef.current);
  const [prevExpanded, setPrevExpanded] = useState(isExpanded);
  if (isExpanded !== prevExpanded) {
    setPrevExpanded(isExpanded);
    if (!isExpanded && tooltip?.key.startsWith("action:")) setTooltip(null);
  }
  const prevOpenProp = useRef(openProp);
  useLayoutEffect(() => {
    if (openProp === prevOpenProp.current) return;
    prevOpenProp.current = openProp;
    if (openProp === void 0) return;
    const { openRequest, hovered } = factsRef.current;
    update(openProp ? { pinned: openRequest !== "hover" } : { pinned: false, hoverBlocked: hovered });
  }, [openProp, update]);
  const change = (next, reason) => {
    if (next === currentOpen()) return;
    if (controlled) update({ openRequest: next ? reason : null });
    else update(next ? { pinned: true } : { pinned: false, hoverBlocked: factsRef.current.hovered });
    onOpenChange?.(next, reason);
  };
  const handlePointerEnter = () => {
    const was = currentOpen();
    update({ hovered: true, hoverBlocked: false });
    if (was) return;
    if (controlled) update({ openRequest: "hover" });
    onOpenChange?.(true, "hover");
  };
  const handlePointerLeave = () => {
    const was = currentOpen();
    const { pinned } = factsRef.current;
    update({ hovered: false, hoverBlocked: false, openRequest: null });
    if (was && !pinned) onOpenChange?.(false, "hover");
  };
  const latest = useRef({ currentOpen, change });
  useEffect(() => {
    latest.current = { currentOpen, change };
  });
  const focusHome = () => (tabRef.current ?? chevronRef.current ?? primaryBtnRef.current)?.focus();
  useEffect(() => {
    if (!isExpanded) return;
    const handler = (e) => {
      const target = e.target;
      if (!document.contains(target)) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        latest.current.change(false, "outside");
      }
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [isExpanded]);
  useEffect(() => {
    const btn = primaryBtnRef.current;
    if (!btn) return;
    let timer = null;
    let longPressFired = false;
    const onTouchStart = (_e) => {
      longPressFired = false;
      timer = setTimeout(() => {
        longPressFired = true;
        const { currentOpen: currentOpen2, change: change2 } = latest.current;
        change2(!currentOpen2(), "long-press");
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
  const handleChevronClick = () => {
    if (currentOpen() && !factsRef.current.pinned) update({ pinned: true });
    else change(!currentOpen(), "chevron");
  };
  const handleKeyDown = (e) => {
    if (e.key !== "Escape" || !currentOpen()) return;
    e.preventDefault();
    e.stopPropagation();
    focusHome();
    change(false, "escape");
  };
  const runAction = (action, e) => {
    action.onClick?.();
    onAction?.(action.key, e);
    if (!closeOnAction || action.keepOpen) return;
    if (e.detail === 0 && containerRef.current?.contains(document.activeElement)) focusHome();
    change(false, "action");
  };
  const containerClasses = ["kbd-speed-dial"];
  if (isExpanded) containerClasses.push("kbd-speed-dial-expanded");
  if (tucked) containerClasses.push("kbd-speed-dial-tucked");
  if (verticalProp === "top") containerClasses.push("kbd-speed-dial-top");
  if (horizontalProp === "left") containerClasses.push("kbd-speed-dial-left");
  if (chevronMode === "badge") containerClasses.push("kbd-speed-dial-badge-mode");
  if (className) containerClasses.push(className);
  const chevronClasses = ["kbd-speed-dial-chevron"];
  if (isExpanded && facts.pinned) chevronClasses.push("kbd-speed-dial-sticky");
  if (chevronMode === "badge") chevronClasses.push("kbd-speed-dial-badge");
  const menu = [
    ...tucked ? [{ ...primary, key: primary.key ?? "_primary" }] : [],
    ...actions ?? []
  ];
  const fabHidden = tucked ? { tabIndex: -1, "aria-hidden": true } : {};
  const chevronTitle = !isExpanded ? "Expand actions" : facts.pinned ? "Collapse actions" : "Keep actions open";
  const tips = new Map([
    ...tucked ? [["tab", { label: tabLabel }]] : [],
    ["primary", primary],
    ...chevronMode !== "none" ? [["chevron", { label: chevronTitle }]] : [],
    ...isExpanded ? menu.map((action) => [`action:${action.key}`, action]) : []
  ]);
  const shownTip = tooltip && tips.get(tooltip.key);
  const tipProps = (key) => TooltipRenderer ? {
    onPointerEnter: (e) => {
      if (e.pointerType === "mouse") setTooltip({ key, anchor: e.currentTarget });
    },
    onPointerLeave: () => setTooltip(null)
  } : { title: tipText(tips.get(key)) };
  return /* @__PURE__ */ jsxs(
    "div",
    {
      ref: containerRef,
      className: containerClasses.join(" "),
      style: {
        position: "fixed",
        [verticalProp]: `calc(${verticalVal}px + env(safe-area-inset-${verticalProp}, 0px))`,
        [horizontalProp]: `${horizontalVal}px`,
        "--kbd-speed-dial-offset": `${horizontalVal}px`
      },
      onPointerEnter: (e) => {
        onWarm?.();
        if (e.pointerType === "mouse" && !tucked) handlePointerEnter();
      },
      onPointerLeave: (e) => {
        if (e.pointerType === "mouse") handlePointerLeave();
      },
      onPointerDown: onWarm,
      onFocus: onWarm,
      onKeyDown: handleKeyDown,
      children: [
        tucked && /* @__PURE__ */ jsx(
          "button",
          {
            ref: tabRef,
            type: "button",
            className: "kbd-speed-dial-tab",
            onClick: () => change(!currentOpen(), "tab"),
            "aria-label": tabLabel,
            "aria-expanded": isExpanded,
            ...tipProps("tab"),
            children: /* @__PURE__ */ jsx(TabHandle, { kind: tabHandle, side: horizontalProp })
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            ref: primaryBtnRef,
            type: "button",
            ...fabHidden,
            className: "kbd-speed-dial-primary",
            onClick: primary.onClick,
            "aria-label": primary.label,
            ...tipProps("primary"),
            children: primary.icon
          }
        ),
        chevronMode !== "none" && /* @__PURE__ */ jsx(
          "button",
          {
            ref: chevronRef,
            type: "button",
            ...fabHidden,
            className: chevronClasses.join(" "),
            onClick: handleChevronClick,
            "aria-label": chevronTitle,
            "aria-expanded": isExpanded,
            ...tipProps("chevron"),
            children: /* @__PURE__ */ jsx(ChevronIcon, { direction: isExpanded === (verticalProp === "top") ? "up" : "down" })
          }
        ),
        isExpanded && menu.map((action) => {
          const cls = "kbd-speed-dial-action";
          const { label } = action;
          const tip = tipProps(`action:${action.key}`);
          if (action.href) {
            const external = action.external ?? isCrossOrigin(action.href);
            return /* @__PURE__ */ jsx(
              "a",
              {
                className: cls,
                href: action.href,
                onClick: (e) => runAction(action, e),
                "aria-label": label,
                ...external ? { target: "_blank", rel: "noopener noreferrer" } : {},
                ...tip,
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
              onClick: (e) => runAction(action, e),
              "aria-label": label,
              ...tip,
              children: action.icon
            },
            action.key
          );
        }),
        TooltipRenderer && tooltip && shownTip && /* @__PURE__ */ jsx(TooltipRenderer, { title: tipText(shownTip), label: shownTip.label, binding: shownTip.binding, anchor: tooltip.anchor }, tooltip.key)
      ]
    }
  );
}

export { SpeedDialCore };
//# sourceMappingURL=chunk-YPSPCP6R.js.map
//# sourceMappingURL=chunk-YPSPCP6R.js.map