import { useId, useLayoutEffect, useSyncExternalStore } from 'react';

// src/speedDialActions.ts
var contributed = /* @__PURE__ */ new Map();
var NONE = [];
var snapshot = NONE;
var listeners = /* @__PURE__ */ new Set();
var publish = () => {
  snapshot = [...contributed.values()].flat();
  for (const listener of listeners) listener();
};
var subscribe = (listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
function useSpeedDialActions(actions) {
  const id = useId();
  useLayoutEffect(() => {
    contributed.set(id, actions);
    publish();
  });
  useLayoutEffect(() => () => {
    contributed.delete(id);
    publish();
  }, [id]);
}
function useContributedSpeedDialActions() {
  return useSyncExternalStore(subscribe, () => snapshot, () => NONE);
}

export { useContributedSpeedDialActions, useSpeedDialActions };
//# sourceMappingURL=chunk-RTYTEZWT.js.map
//# sourceMappingURL=chunk-RTYTEZWT.js.map