import { useRef, useEffect, useSyncExternalStore, useState } from 'react';

// src/speedDialAvoid.ts
var registered = /* @__PURE__ */ new Set();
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
function useSpeedDialAvoid(ref) {
  const current = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el === current.current) return;
    if (current.current) registered.delete(current.current);
    current.current = el;
    if (el) registered.add(el);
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
function useSpeedDialTuck(box, selectors) {
  useSyncExternalStore(subscribe, () => version, () => 0);
  const [overlapping, setOverlapping] = useState(false);
  const selectorKey = selectors?.join(",") ?? "";
  useEffect(() => {
    if (!box) return;
    const root = document.documentElement;
    const vw = root.clientWidth;
    const vh = root.clientHeight;
    const intersecting = /* @__PURE__ */ new Map();
    const recompute = () => setOverlapping([...intersecting.values()].some(Boolean));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) intersecting.set(e.target, e.isIntersecting);
      recompute();
    }, {
      rootMargin: `${-box.top}px ${-(vw - box.right)}px ${-(vh - box.bottom)}px ${-box.left}px`
    });
    const query = [`[${SPEED_DIAL_AVOID_ATTR}]`, ...selectorKey ? [selectorKey] : []].join(",");
    const sync = () => {
      const els = new Set(registered);
      document.querySelectorAll(query).forEach((el) => els.add(el));
      for (const el of intersecting.keys()) {
        if (els.has(el)) continue;
        io.unobserve(el);
        intersecting.delete(el);
      }
      for (const el of els) {
        if (intersecting.has(el)) continue;
        intersecting.set(el, false);
        io.observe(el);
      }
      recompute();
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
      attributeFilter: selectorKey ? [SPEED_DIAL_AVOID_ATTR, "class", "id"] : [SPEED_DIAL_AVOID_ATTR]
    });
    return () => {
      io.disconnect();
      mo.disconnect();
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, [box?.top, box?.right, box?.bottom, box?.left, selectorKey]);
  return hiddenCount > 0 || overlapping;
}

export { SPEED_DIAL_AVOID_ATTR, useSpeedDialAvoid, useSpeedDialHidden, useSpeedDialTuck };
//# sourceMappingURL=chunk-72YDHZHQ.js.map
//# sourceMappingURL=chunk-72YDHZHQ.js.map