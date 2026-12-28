import { useSyncExternalStore } from 'react';

// src/useLocationHref.ts
var HISTORY_CHANGE = "kbd:historychange";
var WINDOW_EVENTS = ["popstate", "hashchange", HISTORY_CHANGE];
var historyPatched = false;
function patchHistory() {
  if (historyPatched) return;
  historyPatched = true;
  for (const method of ["pushState", "replaceState"]) {
    const original = history[method];
    history[method] = function(...args) {
      original.apply(this, args);
      window.dispatchEvent(new Event(HISTORY_CHANGE));
    };
  }
}
function subscribeLocation(onChange) {
  const notify = () => queueMicrotask(onChange);
  const navigation = globalThis.navigation;
  if (navigation) {
    navigation.addEventListener("currententrychange", notify);
    return () => navigation.removeEventListener("currententrychange", notify);
  }
  patchHistory();
  for (const type of WINDOW_EVENTS) window.addEventListener(type, notify);
  return () => {
    for (const type of WINDOW_EVENTS) window.removeEventListener(type, notify);
  };
}
var getHref = () => location.href;
var getServerHref = () => "";
function useLocationHref(subscribe = subscribeLocation) {
  return useSyncExternalStore(subscribe, getHref, getServerHref);
}

export { subscribeLocation, useLocationHref };
//# sourceMappingURL=chunk-XGQWJG7R.js.map
//# sourceMappingURL=chunk-XGQWJG7R.js.map