import { useSpeedDialPlacement, SPEED_DIAL_CORNERS } from './chunk-GDBV3ROJ.js';
import { useState, useRef, useCallback, useId, useEffect, useLayoutEffect } from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

var CLEARANCE_GAP = 8;
var MOVE_MS = 300;
var DRAG_THRESHOLD = 8;
var TAB_MARGIN = 30;
var TAB_STEP = 0.1;
var TAB_DETENT = 0.04;
var MENU_MARGIN = 8;
var readerState = ({ corner, hidden, edge, at }) => ({
  ...corner && { corner },
  ...hidden && { hidden: true },
  ...edge && { edge },
  ...at !== void 0 && { at }
});
function loadReader(key) {
  if (!key || typeof window === "undefined") return {};
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return readerState({
      corner: SPEED_DIAL_CORNERS.includes(v?.corner) ? v.corner : void 0,
      hidden: v?.hidden === true,
      edge: v?.edge === "left" || v?.edge === "right" ? v.edge : void 0,
      at: typeof v?.at === "number" && v.at >= 0 && v.at <= 1 ? v.at : void 0
    });
  } catch {
    return {};
  }
}
function saveReader(key, state) {
  if (!key) return;
  try {
    if (Object.keys(state).length) localStorage.setItem(key, JSON.stringify(state));
    else localStorage.removeItem(key);
  } catch {
  }
}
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
var TIP_GAP = 10;
function layoutBox(el, root) {
  let top = 0, left = 0;
  for (let e = el; e && e !== root; e = e.offsetParent) {
    top += e.offsetTop;
    left += e.offsetLeft;
  }
  return { top, left, width: el.offsetWidth, height: el.offsetHeight };
}
var tipTarget = (anchor) => anchor.querySelector(".kbd-speed-dial-tab-handle") ?? anchor;
function placeTooltip(tip, root, anchor) {
  const box = layoutBox(tipTarget(anchor), root);
  tip.style.top = `${box.top + box.height / 2}px`;
  if (root.classList.contains("kbd-speed-dial-left")) {
    tip.style.left = `${box.left + box.width + TIP_GAP}px`;
    tip.style.right = "";
  } else {
    tip.style.right = `${root.clientWidth - box.left + TIP_GAP}px`;
    tip.style.left = "";
  }
}
function tabOffset(from, at) {
  const to = from === "top" ? "bottom" : "top";
  const pct = Math.round((from === "top" ? at : 1 - at) * 1e4) / 100;
  return `calc(clamp(calc(${TAB_MARGIN}px + env(safe-area-inset-${from}, 0px)), ${pct}%, calc(100% - ${TAB_MARGIN}px - env(safe-area-inset-${to}, 0px))) - var(--kbd-speed-dial-size) / 2)`;
}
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
function EyeIcon({ off }) {
  return /* @__PURE__ */ jsxs("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", style: { width: "1em", height: "1em" }, "aria-hidden": true, children: [
    /* @__PURE__ */ jsx("path", { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" }),
    /* @__PURE__ */ jsx("circle", { cx: "12", cy: "12", r: "3" }),
    off && /* @__PURE__ */ jsx("path", { d: "M3 3l18 18" })
  ] });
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
  onWarm,
  movable = true,
  hideLabel = "Hide button",
  showLabel = "Show button",
  storageKey = "use-kbd-speed-dial",
  rest = "fab",
  tabAt = 0.5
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
  const tipRef = useRef(null);
  const containerRef = useRef(null);
  const primaryBtnRef = useRef(null);
  const chevronRef = useRef(null);
  const tabRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const focusFirstOnOpen = useRef(false);
  const appHome = `${position?.top != null ? "top" : "bottom"}-${position?.left != null ? "left" : "right"}`;
  const [reader, setReader] = useState(() => movable ? loadReader(storageKey) : {});
  useEffect(() => {
    if (movable) saveReader(storageKey, reader);
  }, [movable, storageKey, reader]);
  const restTab = rest === "tab";
  const home = movable && reader.corner || appHome;
  const readerHidden = !restTab && movable && !!reader.hidden;
  const moveTo = (next, show) => setReader((r) => readerState({
    ...r,
    corner: next !== appHome ? next : void 0,
    hidden: !show && r.hidden
  }));
  const setHidden = (hidden) => setReader((r) => readerState({ ...r, hidden }));
  const appEdge = appHome.split("-")[1];
  const tabEdge = movable && reader.edge || appEdge;
  const restAt = movable && reader.at !== void 0 ? reader.at : tabAt;
  const landAt = (at) => Math.abs(at - tabAt) < TAB_DETENT ? tabAt : Math.round(Math.min(1, Math.max(0, at)) * 1e3) / 1e3;
  const placeTab = (edge, at) => {
    const landed = landAt(at);
    setReader((r) => readerState({
      ...r,
      edge: edge !== appEdge ? edge : void 0,
      at: landed !== tabAt ? landed : void 0
    }));
  };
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
  const placement = useSpeedDialPlacement(boxes, home, avoid);
  const corner = restTab ? `top-${tabEdge}` : readerHidden ? home : placement.corner;
  const tucked = restTab || readerHidden || placement.tucked;
  const [verticalProp, horizontalProp] = corner.split("-");
  useLayoutEffect(() => {
    const tip = tipRef.current, root = containerRef.current;
    if (tip && root && tooltip) placeTooltip(tip, root, tooltip.anchor);
  });
  useEffect(() => {
    const tip = tipRef.current, root = containerRef.current;
    if (!tip || !root || !tooltip) return;
    const ro = new ResizeObserver(() => placeTooltip(tip, root, tooltip.anchor));
    ro.observe(tipTarget(tooltip.anchor));
    return () => ro.disconnect();
  }, [tooltip]);
  const box = restTab ? null : boxes?.[corner] ?? null;
  const spot = restTab ? `${tabEdge} ${restAt}` : null;
  const placed = useRef({ corner, tucked, spot, tab: null });
  const droppedAt = useRef(null);
  const dropping = useRef(false);
  useLayoutEffect(() => {
    const prev = placed.current;
    const tabNow = restTab ? tabRef.current?.getBoundingClientRect() ?? null : null;
    placed.current = { corner, tucked, spot, tab: tabNow };
    const dropped = droppedAt.current;
    droppedAt.current = null;
    if (dropped) dropping.current = false;
    const container = containerRef.current;
    const primaryBtn = primaryBtnRef.current;
    if (!container || !primaryBtn) return;
    if (!restTab && (tucked || !boxes)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const delta = (from, now) => [
      Math.round(from.left + from.width / 2 - (now.left + now.width / 2)),
      Math.round(from.top + from.height / 2 - (now.top + now.height / 2))
    ];
    let dx;
    let dy;
    if (restTab) {
      const from = dropped ?? (prev.spot !== null && prev.spot !== spot ? prev.tab : null);
      if (!from || !tabNow) return;
      [dx, dy] = delta(from, tabNow);
    } else if (dropped) {
      [dx, dy] = delta(dropped, primaryBtn.getBoundingClientRect());
    } else {
      if (prev.corner === corner || prev.tucked) return;
      dx = boxes[prev.corner].left - boxes[corner].left;
      dy = boxes[prev.corner].top - boxes[corner].top;
    }
    if (!dx && !dy) return;
    const slide = container.animate(
      [{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }],
      { duration: MOVE_MS, easing: "ease-in-out" }
    );
    if (dropped) {
      dropping.current = true;
      const done = () => {
        dropping.current = false;
      };
      slide.finished.then(done, done);
    }
  });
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
    if (!restTab) return;
    const root = document.documentElement;
    root.dataset.speedDialEdge = tabEdge;
    return () => {
      delete root.dataset.speedDialEdge;
    };
  }, [restTab, tabEdge]);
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
  const menuItems = () => [...menuRef.current?.querySelectorAll('[role="menuitem"]') ?? []];
  useLayoutEffect(() => {
    const menu2 = menuRef.current;
    if (!restTab || !isExpanded || !menu2) return;
    menu2.style.removeProperty("translate");
    const { top, bottom } = menu2.getBoundingClientRect();
    const insets = safeAreaInsets();
    const min = MENU_MARGIN + insets.top;
    const max = document.documentElement.clientHeight - MENU_MARGIN - insets.bottom;
    const shift = top < min ? min - top : bottom > max ? max - bottom : 0;
    if (shift) menu2.style.translate = `0 ${Math.round(shift)}px`;
  });
  useLayoutEffect(() => {
    const focusFirst = focusFirstOnOpen.current;
    focusFirstOnOpen.current = false;
    if (isExpanded && focusFirst) menuItems()[0]?.focus();
  }, [isExpanded]);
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
    if (dropping.current) return;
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
        longPressed.current = true;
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
  const drag = useRef(null);
  const [dragZone, setDragZone] = useState(null);
  const [tabDrop, setTabDrop] = useState(null);
  const [, setDrops] = useState(0);
  const suppressClick = useRef(false);
  const longPressed = useRef(false);
  const zoneAt = (x, y) => {
    const root = document.documentElement;
    return `${y < root.clientHeight / 2 ? "top" : "bottom"}-${x < root.clientWidth / 2 ? "left" : "right"}`;
  };
  const tabSpotAt = (x, y) => {
    const { clientWidth: vw, clientHeight: vh } = document.documentElement;
    const at = y / vh;
    const px = Math.min(vh - TAB_MARGIN, Math.max(TAB_MARGIN, landAt(at) * vh));
    return { edge: x < vw / 2 ? "left" : "right", at, y: Math.round(px) };
  };
  const endDrag = (e, drop) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.dragging) return;
    setDragZone(null);
    setTabDrop(null);
    if (drop) {
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      });
      droppedAt.current = (d.from === "tab" ? tabRef : primaryBtnRef).current?.getBoundingClientRect() ?? null;
      dropping.current = true;
      if (restTab) {
        const { edge, at } = tabSpotAt(e.clientX, e.clientY);
        placeTab(edge, at);
      } else moveTo(zoneAt(e.clientX, e.clientY), d.from === "tab");
    }
    containerRef.current?.style.removeProperty("translate");
    setDrops((n) => n + 1);
  };
  const dragProps = (from) => movable ? {
    onPointerDown: (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      longPressed.current = false;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from, dragging: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      const d = drag.current;
      const container = containerRef.current;
      if (!d || d.id !== e.pointerId || !container) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.dragging) {
        if (longPressed.current || Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        d.dragging = true;
        setTooltip(null);
        const was = currentOpen();
        update({ hoverBlocked: true, ...controlled && !factsRef.current.pinned && { openRequest: null } });
        if (was && !factsRef.current.pinned) onOpenChange?.(false, "hover");
      }
      container.style.translate = `${dx}px ${dy}px`;
      if (restTab) {
        const { edge, y } = tabSpotAt(e.clientX, e.clientY);
        setTabDrop((t) => t?.edge === edge && t.y === y ? t : { edge, y });
        return;
      }
      const zone = zoneAt(e.clientX, e.clientY);
      setDragZone((z) => z === zone ? z : zone);
    },
    onPointerUp: (e) => endDrag(e, true),
    onPointerCancel: (e) => endDrag(e, false)
  } : {};
  const toggleFrom = (reason, e) => {
    if (!currentOpen() && e.detail === 0) focusFirstOnOpen.current = true;
    change(!currentOpen(), reason);
  };
  const handleChevronClick = (e) => {
    if (currentOpen() && !factsRef.current.pinned) update({ pinned: true });
    else toggleFrom("chevron", e);
  };
  const handleKeyDown = (e) => {
    const claim = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (e.key === "Escape") {
      if (!currentOpen()) return;
      claim();
      focusHome();
      change(false, "escape");
      return;
    }
    if (restTab && movable && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && document.activeElement === tabRef.current) {
      const to = {
        ArrowUp: [tabEdge, restAt - TAB_STEP],
        ArrowDown: [tabEdge, restAt + TAB_STEP],
        ArrowLeft: ["left", restAt],
        ArrowRight: ["right", restAt]
      }[e.key];
      if (to) {
        claim();
        placeTab(...to);
        return;
      }
    }
    if (!restTab && movable && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const [v, h] = home.split("-");
      const next2 = { ArrowUp: `top-${h}`, ArrowDown: `bottom-${h}`, ArrowLeft: `${v}-left`, ArrowRight: `${v}-right` }[e.key];
      const focused = document.activeElement;
      if (next2 && focused && [primaryBtnRef.current, chevronRef.current, tabRef.current].includes(focused)) {
        claim();
        if (next2 !== home) moveTo(next2, false);
        return;
      }
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const active = document.activeElement;
    const items = menuItems();
    const inMenu = !!active && items.includes(active);
    if (e.key === " " && inMenu && active instanceof HTMLAnchorElement) {
      claim();
      active.click();
      return;
    }
    if (e.key === "Home" || e.key === "End") {
      if (!inMenu) return;
      claim();
      (e.key === "Home" ? items[0] : items[items.length - 1]).focus();
      return;
    }
    const outward = verticalProp === "top" ? "ArrowDown" : "ArrowUp";
    const inward = verticalProp === "top" ? "ArrowUp" : "ArrowDown";
    const step = e.key === outward ? 1 : e.key === inward ? -1 : 0;
    if (!step || !active) return;
    const triggers = (tucked ? [tabRef.current] : [primaryBtnRef.current, chevronRef.current]).filter((el) => !!el);
    const seq = [...triggers, ...items];
    const i = seq.indexOf(active);
    if (i < 0) return;
    const next = seq[i + step];
    if (next) {
      claim();
      if (items.includes(next) && !factsRef.current.pinned) update({ pinned: true });
      next.focus();
    } else if (step > 0 && !currentOpen()) {
      claim();
      focusFirstOnOpen.current = true;
      change(true, "keyboard");
    } else if (inMenu) {
      claim();
    }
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
  if (movable) containerClasses.push("kbd-speed-dial-movable");
  if (restTab) containerClasses.push("kbd-speed-dial-rest-tab");
  if (dragZone) containerClasses.push("kbd-speed-dial-dragging");
  if (className) containerClasses.push(className);
  const chevronClasses = ["kbd-speed-dial-chevron"];
  if (isExpanded && facts.pinned) chevronClasses.push("kbd-speed-dial-sticky");
  if (chevronMode === "badge") chevronClasses.push("kbd-speed-dial-badge");
  const menu = [
    ...tucked ? [{ ...primary, key: primary.key ?? "_primary" }] : [],
    ...actions ?? [],
    ...!movable || restTab ? [] : readerHidden ? [{ key: "_show", label: showLabel, icon: /* @__PURE__ */ jsx(EyeIcon, {}), onClick: () => setHidden(false) }] : [{ key: "_hide", label: hideLabel, icon: /* @__PURE__ */ jsx(EyeIcon, { off: true }), onClick: () => setHidden(true) }]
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
  const bindingIds = new Map([...tips].filter(([, tip]) => tip.binding).map(([key], i) => [key, `${menuId}-kbd-${i}`]));
  const tipProps = (key) => ({
    onPointerEnter: (e) => {
      if (e.pointerType === "mouse") setTooltip({ key, anchor: e.currentTarget });
    },
    onPointerLeave: () => setTooltip(null),
    onFocus: (e) => {
      if (e.currentTarget.matches(":focus-visible")) setTooltip({ key, anchor: e.currentTarget });
    },
    onBlur: () => setTooltip((t) => t?.key === key ? null : t),
    "aria-describedby": bindingIds.get(key)
  });
  const triggerProps = { "aria-haspopup": "menu", "aria-controls": menuId, "aria-expanded": isExpanded };
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    dragZone && boxes && SPEED_DIAL_CORNERS.map((c) => {
      const b = boxes[c];
      return /* @__PURE__ */ jsx(
        "div",
        {
          className: `kbd-speed-dial-drop${c === dragZone ? " kbd-speed-dial-drop-target" : ""}`,
          "data-corner": c,
          style: { top: b.top, left: b.left, width: b.right - b.left, height: b.bottom - b.top },
          "aria-hidden": true
        },
        c
      );
    }),
    tabDrop && /* @__PURE__ */ jsx(
      "div",
      {
        className: "kbd-speed-dial-drop kbd-speed-dial-drop-target",
        "data-edge": tabDrop.edge,
        style: { top: tabDrop.y - 18, height: 36, width: 20, [tabDrop.edge]: 0 },
        "aria-hidden": true
      }
    ),
    /* @__PURE__ */ jsxs(
      "div",
      {
        ref: containerRef,
        className: containerClasses.join(" "),
        style: {
          position: "fixed",
          [verticalProp]: restTab ? tabOffset(verticalProp, restAt) : `calc(${verticalVal}px + env(safe-area-inset-${verticalProp}, 0px))`,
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
        onClickCapture: (e) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        },
        children: [
          tucked && /* @__PURE__ */ jsx(
            "button",
            {
              ref: tabRef,
              type: "button",
              className: "kbd-speed-dial-tab",
              onClick: (e) => toggleFrom("tab", e),
              "aria-label": tabLabel,
              ...triggerProps,
              ...tipProps("tab"),
              ...dragProps("tab"),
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
              ...dragProps("fab"),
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
              ...triggerProps,
              ...tipProps("chevron"),
              ...dragProps("fab"),
              children: /* @__PURE__ */ jsx(ChevronIcon, { direction: isExpanded === (verticalProp === "top") ? "up" : "down" })
            }
          ),
          /* @__PURE__ */ jsx(
            "div",
            {
              ref: menuRef,
              id: menuId,
              className: "kbd-speed-dial-menu",
              role: "menu",
              "aria-orientation": "vertical",
              "aria-label": tucked ? tabLabel : "Actions",
              hidden: !isExpanded,
              children: isExpanded && menu.map((action) => {
                const cls = "kbd-speed-dial-action";
                const { label } = action;
                const tip = tipProps(`action:${action.key}`);
                const item = { role: "menuitem", tabIndex: -1 };
                if (action.href) {
                  const external = action.external ?? isCrossOrigin(action.href);
                  return /* @__PURE__ */ jsx(
                    "a",
                    {
                      className: cls,
                      href: action.href,
                      onClick: (e) => runAction(action, e),
                      "aria-label": label,
                      ...item,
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
                    ...item,
                    ...tip,
                    children: action.icon
                  },
                  action.key
                );
              })
            }
          ),
          tooltip && shownTip && (TooltipRenderer ? /* @__PURE__ */ jsx(TooltipRenderer, { title: tipText(shownTip), label: shownTip.label, binding: shownTip.binding, anchor: tooltip.anchor }, tooltip.key) : /* @__PURE__ */ jsxs("div", { ref: tipRef, className: "kbd-speed-dial-tooltip", "aria-hidden": "true", children: [
            /* @__PURE__ */ jsx("span", { className: "kbd-speed-dial-tooltip-label", children: shownTip.label }),
            shownTip.binding && /* @__PURE__ */ jsx("kbd", { className: "kbd-speed-dial-tooltip-kbd", children: shownTip.binding })
          ] }, tooltip.key)),
          bindingIds.size > 0 && /* @__PURE__ */ jsx("div", { hidden: true, children: [...bindingIds].map(([key, id]) => /* @__PURE__ */ jsx("span", { id, children: tips.get(key).binding }, key)) })
        ]
      }
    )
  ] });
}

export { SpeedDialCore };
//# sourceMappingURL=chunk-YHH3SQER.js.map
//# sourceMappingURL=chunk-YHH3SQER.js.map