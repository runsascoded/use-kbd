import { useRef, useEffect, useSyncExternalStore, useState } from 'react';

// src/speedDialAvoid.ts
var { hypot } = Math;
var SPEED_DIAL_CORNERS = ["bottom-right", "bottom-left", "top-right", "top-left"];
var registered = /* @__PURE__ */ new Map();
var hiddenCount = 0;
var version = 0;
var listeners = /* @__PURE__ */ new Set();
var notify = () => {
  version++;
  listeners.forEach((l) => l());
};
var subscribe = (l) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
var SPEED_DIAL_AVOID_ATTR = "data-speed-dial-avoid";
function useSpeedDialAvoid(ref, policy = "tuck") {
  const current = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el === current.current && (!el || registered.get(el) === policy)) return;
    if (current.current && current.current !== el) registered.delete(current.current);
    current.current = el;
    if (el) registered.set(el, policy);
    notify();
  });
  useEffect(() => () => {
    if (!current.current) return;
    registered.delete(current.current);
    current.current = null;
    notify();
  }, []);
}
function useSpeedDialHidden(active = true) {
  useEffect(() => {
    if (!active) return;
    hiddenCount++;
    notify();
    return () => {
      hiddenCount--;
      notify();
    };
  }, [active]);
}
var split = (c) => c.split("-");
function placeSpeedDial(home, overlaps, boxes) {
  const { tuck, move } = overlaps[home];
  if (!tuck && !move) return { corner: home, tucked: false };
  if (tuck) return { corner: home, tucked: true };
  const center = ({ top, right, bottom, left }) => [(left + right) / 2, (top + bottom) / 2];
  const [x0, y0] = center(boxes[home]);
  const distance = (c) => {
    const [x, y] = center(boxes[c]);
    return hypot(x - x0, y - y0);
  };
  const sameEdge = (c) => split(c)[0] === split(home)[0] ? 0 : 1;
  const clear = SPEED_DIAL_CORNERS.filter((c) => c !== home && !overlaps[c].tuck && !overlaps[c].move).sort((a, b) => distance(a) - distance(b) || sameEdge(a) - sameEdge(b));
  return clear.length ? { corner: clear[0], tucked: false } : { corner: home, tucked: true };
}
var noOverlaps = () => ({
  "bottom-right": { tuck: false, move: false },
  "bottom-left": { tuck: false, move: false },
  "top-right": { tuck: false, move: false },
  "top-left": { tuck: false, move: false }
});
var sameOverlaps = (a, b) => SPEED_DIAL_CORNERS.every((c) => a[c].tuck === b[c].tuck && a[c].move === b[c].move);
function useSpeedDialPlacement(boxes, home, avoid) {
  useSyncExternalStore(subscribe, () => version, () => 0);
  const [overlaps, setOverlaps] = useState(noOverlaps);
  const selectors = (avoid ?? []).map((a) => typeof a === "string" ? [a, "tuck"] : [a.selector, a.policy ?? "tuck"]);
  const selectorKey = JSON.stringify(selectors);
  const boxesKey = boxes && JSON.stringify(SPEED_DIAL_CORNERS.map((c) => boxes[c]));
  useEffect(() => {
    if (!boxes) return;
    const selectors2 = JSON.parse(selectorKey);
    const root = document.documentElement;
    const vw = root.clientWidth;
    const vh = root.clientHeight;
    const policies = /* @__PURE__ */ new Map();
    const hits = /* @__PURE__ */ new Map();
    const recompute = () => {
      const next = noOverlaps();
      for (const [el, corners] of hits) {
        const policy = policies.get(el);
        for (const c of corners) next[c][policy] = true;
      }
      setOverlaps((prev) => sameOverlaps(prev, next) ? prev : next);
    };
    const observers = SPEED_DIAL_CORNERS.map((corner) => {
      const box = boxes[corner];
      return new IntersectionObserver((entries) => {
        for (const e of entries) {
          const corners = hits.get(e.target);
          if (!corners) continue;
          if (e.isIntersecting) corners.add(corner);
          else corners.delete(corner);
        }
        recompute();
      }, {
        rootMargin: `${-box.top}px ${-(vw - box.right)}px ${-(vh - box.bottom)}px ${-box.left}px`
      });
    });
    let first = true;
    const sync = () => {
      const els = new Map(registered);
      document.querySelectorAll(`[${SPEED_DIAL_AVOID_ATTR}]`).forEach((el) => {
        if (!els.has(el)) els.set(el, el.getAttribute(SPEED_DIAL_AVOID_ATTR) === "move" ? "move" : "tuck");
      });
      for (const [selector, policy] of selectors2) {
        document.querySelectorAll(selector).forEach((el) => {
          if (!els.has(el)) els.set(el, policy);
        });
      }
      let changed = first;
      let added = false;
      first = false;
      for (const el of hits.keys()) {
        if (els.has(el)) continue;
        observers.forEach((io) => io.unobserve(el));
        hits.delete(el);
        policies.delete(el);
        changed = true;
      }
      for (const [el, policy] of els) {
        if (policies.get(el) !== policy) changed = true;
        policies.set(el, policy);
        if (hits.has(el)) continue;
        hits.set(el, /* @__PURE__ */ new Set());
        observers.forEach((io) => io.observe(el));
        added = true;
      }
      if (changed && !added) recompute();
    };
    sync();
    const unsubscribe = subscribe(sync);
    let frame = 0;
    const mo = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        sync();
      });
    });
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: selectors2.length ? [SPEED_DIAL_AVOID_ATTR, "class", "id"] : [SPEED_DIAL_AVOID_ATTR]
    });
    return () => {
      observers.forEach((io) => io.disconnect());
      mo.disconnect();
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, [boxesKey, selectorKey]);
  if (hiddenCount > 0) return { corner: home, tucked: true };
  return boxes ? placeSpeedDial(home, overlaps, boxes) : { corner: home, tucked: false };
}

export { SPEED_DIAL_AVOID_ATTR, SPEED_DIAL_CORNERS, placeSpeedDial, useSpeedDialAvoid, useSpeedDialHidden, useSpeedDialPlacement };
//# sourceMappingURL=chunk-GDBV3ROJ.js.map
//# sourceMappingURL=chunk-GDBV3ROJ.js.map