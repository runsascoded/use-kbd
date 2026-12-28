import { useActions } from './chunk-SYAYHN7W.js';
import { useMemo } from 'react';

var SPECS = {
  "up": { label: "Row up", bindings: ["k", "arrowup"], run: (sel) => sel.moveCursor(-1) },
  "down": { label: "Row down", bindings: ["j", "arrowdown"], run: (sel) => sel.moveCursor(1) },
  "extend-up": { label: "Extend up", bindings: ["shift+k", "shift+arrowup"], run: (sel) => sel.moveCursor(-1, true) },
  "extend-down": { label: "Extend down", bindings: ["shift+j", "shift+arrowdown"], run: (sel) => sel.moveCursor(1, true) },
  "up-n": { label: "Up N rows", bindings: ["\\d+ k", "\\d+ arrowup"], numeric: true, run: (sel, n) => sel.moveCursor(-n) },
  "down-n": { label: "Down N rows", bindings: ["\\d+ j", "\\d+ arrowdown"], numeric: true, run: (sel, n) => sel.moveCursor(n) },
  "extend-up-n": { label: "Extend up N rows", bindings: ["\\d+ shift+k", "\\d+ shift+arrowup"], numeric: true, run: (sel, n) => sel.moveCursor(-n, true) },
  "extend-down-n": { label: "Extend down N rows", bindings: ["\\d+ shift+j", "\\d+ shift+arrowdown"], numeric: true, run: (sel, n) => sel.moveCursor(n, true) },
  "first": { label: "First row", bindings: ["meta+arrowup"], run: (sel) => sel.moveCursor("first") },
  "last": { label: "Last row", bindings: ["meta+arrowdown"], run: (sel) => sel.moveCursor("last") },
  "extend-first": { label: "Select to first", bindings: ["meta+shift+arrowup"], run: (sel) => sel.moveCursor("first", true) },
  "extend-last": { label: "Select to last", bindings: ["meta+shift+arrowdown"], run: (sel) => sel.moveCursor("last", true) },
  "all": { label: "Select all", bindings: ["ctrl+a"], selection: true, run: (sel) => sel.selectPage() },
  "clear": { label: "Deselect all", bindings: ["escape"], selection: true, run: (sel) => sel.clear() }
};
var ORDER = Object.keys(SPECS);
function useRowSelectionKeys(sel, options = {}) {
  const {
    enabled = true,
    numeric = true,
    idPrefix = "select",
    group = "Selection",
    selectionGroup = group,
    labels,
    bindings,
    hideFromModal
  } = options;
  const bindingsKey = JSON.stringify(bindings);
  const labelsKey = JSON.stringify(labels);
  const actions = useMemo(() => {
    const map = {};
    for (const action of ORDER) {
      const spec = SPECS[action];
      if (spec.numeric && !numeric) continue;
      const override = bindings?.[action];
      if (override === false) continue;
      const keys = override ?? spec.bindings;
      const actionEnabled = action === "clear" ? enabled && sel.count > 0 : enabled;
      map[`${idPrefix}:${action}`] = {
        label: labels?.[action] ?? spec.label,
        group: spec.selection ? selectionGroup : group,
        defaultBindings: keys,
        enabled: actionEnabled,
        hideFromModal,
        handler: (_e, captures) => spec.run(sel, captures?.[0] ?? 1)
      };
    }
    return map;
  }, [enabled, numeric, idPrefix, group, selectionGroup, hideFromModal, bindingsKey, labelsKey, sel]);
  useActions(actions);
}

export { useRowSelectionKeys };
//# sourceMappingURL=chunk-6FBTNXSY.js.map
//# sourceMappingURL=chunk-6FBTNXSY.js.map