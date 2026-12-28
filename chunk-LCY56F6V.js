// src/debug.ts
function makeDebug(namespace) {
  return (...args) => {
    try {
      const pattern = localStorage.getItem("debug") || "";
      if (!pattern) return;
      const regex = new RegExp("^" + pattern.replace(/\*/g, ".*") + "$");
      if (regex.test(namespace)) {
        console.log(`%c${namespace}`, "color: #888", ...args);
      }
    } catch {
    }
  };
}
var dbg = {
  hotkeys: makeDebug("use-kbd:hotkeys"),
  recording: makeDebug("use-kbd:recording"),
  registry: makeDebug("use-kbd:registry"),
  modes: makeDebug("use-kbd:modes")
};

export { dbg };
//# sourceMappingURL=chunk-LCY56F6V.js.map
//# sourceMappingURL=chunk-LCY56F6V.js.map