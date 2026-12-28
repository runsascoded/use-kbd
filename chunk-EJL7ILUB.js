import { useState, useRef, useMemo, useEffect, useCallback } from 'react';

// src/useRowSelection.ts
function computeSelected(state, rows, key) {
  const selected = new Set(state.pinned);
  const { cursor, anchor } = state;
  if (cursor >= 0 && anchor >= 0) {
    const lo = Math.min(cursor, anchor);
    const hi = Math.max(cursor, anchor);
    for (let i = lo; i <= hi; i++) {
      const row = rows[i];
      if (row !== void 0) selected.add(key(row));
    }
  }
  return selected;
}
function useRowSelection(rows, key, options = {}) {
  const {
    initialCursor = -1,
    onSelectionChange,
    cursorClassName = "cursor",
    selectedClassName = "selected",
    commitOnRowsChange = true
  } = options;
  const [state, setState] = useState(() => ({
    cursor: initialCursor,
    anchor: initialCursor,
    pinned: /* @__PURE__ */ new Set()
  }));
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const keyRef = useRef(key);
  keyRef.current = key;
  const mouseHoverRef = useRef(-1);
  const fingerprint = useMemo(
    () => rows.map((r) => keyRef.current(r)).join("\0"),
    [rows]
  );
  const lastSelectedRef = useRef(state.pinned);
  const [prevFingerprint, setPrevFingerprint] = useState(fingerprint);
  let effectiveState = state;
  if (commitOnRowsChange && fingerprint !== prevFingerprint) {
    setPrevFingerprint(fingerprint);
    if (state.cursor >= 0 && state.anchor >= 0) {
      effectiveState = { cursor: -1, anchor: -1, pinned: lastSelectedRef.current };
      setState(effectiveState);
    }
  }
  const selected = useMemo(
    () => computeSelected(effectiveState, rows, keyRef.current),
    [effectiveState, rows]
  );
  lastSelectedRef.current = selected;
  const onChangeRef = useRef(onSelectionChange);
  onChangeRef.current = onSelectionChange;
  useEffect(() => {
    onChangeRef.current?.(selected);
  }, [selected]);
  const select = useCallback((index) => {
    setState({ cursor: index, anchor: index, pinned: /* @__PURE__ */ new Set() });
  }, []);
  const extendTo = useCallback((index) => {
    setState((prev) => ({
      cursor: index,
      anchor: prev.anchor >= 0 ? prev.anchor : index,
      pinned: prev.pinned
    }));
  }, []);
  const toggle = useCallback((index) => {
    setState((prev) => {
      const rows2 = rowsRef.current;
      const row = rows2[index];
      if (row === void 0) return prev;
      const k = keyRef.current(row);
      const current = computeSelected(prev, rows2, keyRef.current);
      if (current.has(k)) {
        const pinned = new Set(current);
        pinned.delete(k);
        return { cursor: -1, anchor: -1, pinned };
      }
      return { cursor: index, anchor: index, pinned: new Set(current) };
    });
  }, []);
  const moveCursor = useCallback((target, extend = false) => {
    setState((prev) => {
      const len = rowsRef.current.length;
      if (len === 0) return prev;
      const clamp = (i) => Math.max(0, Math.min(len - 1, i));
      const resolve = (from) => target === "first" ? 0 : target === "last" ? len - 1 : clamp(from + target);
      if (prev.cursor < 0) {
        const mh = mouseHoverRef.current;
        const place = target === "first" ? 0 : target === "last" ? len - 1 : mh >= 0 ? mh : 0;
        if (extend) {
          return { cursor: place, anchor: prev.anchor >= 0 ? prev.anchor : place, pinned: prev.pinned };
        }
        return { cursor: place, anchor: place, pinned: /* @__PURE__ */ new Set() };
      }
      const next = resolve(prev.cursor);
      if (extend) {
        return { cursor: next, anchor: prev.anchor >= 0 ? prev.anchor : prev.cursor, pinned: prev.pinned };
      }
      return { cursor: next, anchor: next, pinned: /* @__PURE__ */ new Set() };
    });
  }, []);
  const selectPage = useCallback(() => {
    setState(() => {
      const k = keyRef.current;
      return { cursor: -1, anchor: -1, pinned: new Set(rowsRef.current.map(k)) };
    });
  }, []);
  const commit = useCallback(() => {
    setState((prev) => ({
      cursor: -1,
      anchor: -1,
      pinned: computeSelected(prev, rowsRef.current, keyRef.current)
    }));
  }, []);
  const setKeys = useCallback((keys, on) => {
    setState((prev) => {
      const pinned = computeSelected(prev, rowsRef.current, keyRef.current);
      for (const k of keys) {
        if (on) pinned.add(k);
        else pinned.delete(k);
      }
      return { cursor: -1, anchor: -1, pinned };
    });
  }, []);
  const setCursor = useCallback((index) => {
    setState((prev) => ({ cursor: index, anchor: index, pinned: prev.pinned }));
  }, []);
  const clear = useCallback(() => {
    setState({ cursor: -1, anchor: -1, pinned: /* @__PURE__ */ new Set() });
  }, []);
  const isSelected = useCallback(
    (row) => selected.has(key(row)),
    [selected, key]
  );
  const selectedRows = useCallback(
    () => rows.filter((row) => selected.has(key(row))),
    [rows, selected, key]
  );
  const rowProps = useCallback((index) => {
    const row = rows[index];
    const on = row !== void 0 && selected.has(key(row));
    const className = [
      effectiveState.cursor === index ? cursorClassName : "",
      on ? selectedClassName : ""
    ].filter(Boolean).join(" ");
    return {
      className,
      onClick: (e) => {
        if (e.shiftKey) extendTo(index);
        else if (e.metaKey || e.ctrlKey) toggle(index);
        else select(index);
      },
      // Suppress the browser's own text-selection gesture on modified clicks
      // (shift/meta/ctrl+mousedown otherwise extends the DOM text selection),
      // while leaving plain clicks free to select and copy cell text.
      onMouseDown: (e) => {
        if (e.shiftKey || e.metaKey || e.ctrlKey) e.preventDefault();
      },
      onMouseEnter: () => {
        mouseHoverRef.current = index;
      },
      onMouseLeave: () => {
        mouseHoverRef.current = -1;
      }
    };
  }, [rows, selected, key, effectiveState.cursor, cursorClassName, selectedClassName, extendTo, toggle, select]);
  return {
    selected,
    count: selected.size,
    isSelected,
    selectedRows,
    cursor: effectiveState.cursor,
    anchor: effectiveState.anchor,
    rowProps,
    select,
    extendTo,
    toggle,
    moveCursor,
    selectPage,
    commit,
    setKeys,
    setCursor,
    clear
  };
}

export { computeSelected, useRowSelection };
//# sourceMappingURL=chunk-EJL7ILUB.js.map
//# sourceMappingURL=chunk-EJL7ILUB.js.map