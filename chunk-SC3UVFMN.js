import { preloadModals } from './chunk-ZSGXPNW5.js';
import { useSpeedDialTuck } from './chunk-72YDHZHQ.js';
import { SearchIcon } from './chunk-2BQLILFY.js';
import { useMaybeHotkeysContext } from './chunk-HETXQNFF.js';
import { useState, useRef, useCallback, useLayoutEffect, useEffect } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

var CLEARANCE_GAP = 8;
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
  TooltipRenderer,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeOnAction = true,
  onAction,
  avoid,
  tabHandle = "pill"
}) {
  const ctx = useMaybeHotkeysContext();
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
  const verticalProp = position?.top != null ? "top" : "bottom";
  const verticalVal = position?.top ?? position?.bottom ?? 20;
  const horizontalProp = position?.left != null ? "left" : "right";
  const horizontalVal = position?.left ?? position?.right ?? 20;
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    const container = containerRef.current;
    const primary = primaryBtnRef.current;
    if (!container || !primary) return;
    const measure = () => {
      const root = document.documentElement;
      const vw = root.clientWidth;
      const vh = root.clientHeight;
      const cs = getComputedStyle(container);
      const chevron = chevronRef.current;
      const w = Math.max(primary.offsetWidth, chevron?.offsetWidth ?? 0);
      const h = primary.offsetHeight + (chevron ? (parseFloat(cs.rowGap) || 0) + chevron.offsetHeight + parseFloat(getComputedStyle(chevron).marginBottom) : 0);
      const v = parseFloat(cs[verticalProp]);
      const hz = parseFloat(cs[horizontalProp]);
      const top = verticalProp === "bottom" ? vh - v - h : v;
      const left = horizontalProp === "right" ? vw - hz - w : hz;
      const next = { top, left, bottom: top + h, right: left + w };
      setBox((prev) => prev && prev.top === next.top && prev.left === next.left && prev.bottom === next.bottom && prev.right === next.right ? prev : next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(primary);
    if (chevronRef.current) ro.observe(chevronRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [verticalProp, verticalVal, horizontalProp, horizontalVal, chevronMode, ctx]);
  const tucked = useSpeedDialTuck(box, avoid);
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
    return () => {
      for (const [name] of vars) root.style.removeProperty(name);
    };
  }, [box, verticalProp, horizontalProp]);
  useEffect(() => {
    if (!ctx) return;
    const root = document.documentElement;
    root.dataset.speedDialForm = tucked ? "tab" : "fab";
    return () => {
      delete root.dataset.speedDialForm;
    };
  }, [tucked, ctx]);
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
  const handlePrimaryClick = () => ctx?.openOmnibar();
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
    if (action.actionId) ctx?.executeAction(action.actionId);
    action.onClick?.();
    onAction?.(action.key, e);
    if (!closeOnAction || action.keepOpen) return;
    if (e.detail === 0 && containerRef.current?.contains(document.activeElement)) focusHome();
    change(false, "action");
  };
  if (!ctx) return null;
  const containerClasses = ["kbd-speed-dial"];
  if (isExpanded) containerClasses.push("kbd-speed-dial-expanded");
  if (tucked) containerClasses.push("kbd-speed-dial-tucked");
  if (horizontalProp === "left") containerClasses.push("kbd-speed-dial-left");
  if (chevronMode === "badge") containerClasses.push("kbd-speed-dial-badge-mode");
  if (className) containerClasses.push(className);
  const chevronClasses = ["kbd-speed-dial-chevron"];
  if (isExpanded && facts.pinned) chevronClasses.push("kbd-speed-dial-sticky");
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
  const searchAction = tucked ? [{
    key: "_kbd_search",
    label: ariaLabel,
    icon: primaryIcon ?? /* @__PURE__ */ jsx(SearchIcon, { className: "kbd-speed-dial-icon" }),
    onClick: handlePrimaryClick
  }] : [];
  const allSecondaryActions = [...searchAction, ...builtinActions, ...actions ?? []];
  const fabHidden = tucked ? { tabIndex: -1, "aria-hidden": true } : {};
  const tabTitle = "Search and actions";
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
        preloadModals();
        if (e.pointerType === "mouse" && !tucked) handlePointerEnter();
      },
      onPointerLeave: (e) => {
        if (e.pointerType === "mouse") handlePointerLeave();
      },
      onPointerDown: preloadModals,
      onFocus: preloadModals,
      onKeyDown: handleKeyDown,
      children: [
        tucked && /* @__PURE__ */ jsx(
          "button",
          {
            ref: tabRef,
            type: "button",
            className: "kbd-speed-dial-tab",
            onClick: () => change(!currentOpen(), "tab"),
            "aria-label": tabTitle,
            "aria-expanded": isExpanded,
            title: TooltipRenderer ? void 0 : tabTitle,
            onMouseEnter: TooltipRenderer ? (e) => setTooltip({ key: "tab", title: tabTitle, anchor: e.currentTarget }) : void 0,
            onMouseLeave: TooltipRenderer ? () => setTooltip(null) : void 0,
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
            onClick: handlePrimaryClick,
            "aria-label": ariaLabel,
            title: TooltipRenderer ? void 0 : ariaLabel,
            onMouseEnter: TooltipRenderer ? (e) => setTooltip({ key: "primary", title: ariaLabel, anchor: e.currentTarget }) : void 0,
            onMouseLeave: TooltipRenderer ? () => setTooltip(null) : void 0,
            children: primaryIcon ?? /* @__PURE__ */ jsx(SearchIcon, { className: "kbd-speed-dial-icon" })
          }
        ),
        chevronMode !== "none" && (() => {
          const chevronTitle = !isExpanded ? "Expand actions" : facts.pinned ? "Collapse actions" : "Keep actions open";
          return /* @__PURE__ */ jsx(
            "button",
            {
              ref: chevronRef,
              type: "button",
              ...fabHidden,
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
          const label = action.label ?? (action.actionId && ctx.registry.actions.get(action.actionId)?.config.label) ?? action.key;
          const tipProps = TooltipRenderer ? {
            onMouseEnter: (e) => setTooltip({ key: `action:${action.key}`, title: label, anchor: e.currentTarget }),
            onMouseLeave: () => setTooltip(null)
          } : { title: label };
          if (action.href) {
            const external = action.external ?? true;
            return /* @__PURE__ */ jsx(
              "a",
              {
                className: cls,
                href: action.href,
                onClick: (e) => runAction(action, e),
                "aria-label": label,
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
              onClick: (e) => runAction(action, e),
              "aria-label": label,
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
//# sourceMappingURL=chunk-SC3UVFMN.js.map
//# sourceMappingURL=chunk-SC3UVFMN.js.map