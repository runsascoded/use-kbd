import { useParamEntry } from './chunk-NH245BR3.js';
import { useCloseOnFocusLoss } from './chunk-DXACLWDU.js';
import { renderSeqElem, renderKeySeq } from './chunk-PZVR3HCN.js';
import './chunk-XK3M6E6R.js';
import './chunk-TDRBX75N.js';
import { useHotkeysContext } from './chunk-ECPGD6ME.js';
import './chunk-HMKZDVX3.js';
import './chunk-YD37KDQU.js';
import './chunk-ZIR3XWBO.js';
import './chunk-SYAYHN7W.js';
import './chunk-HGY4YRW2.js';
import './chunk-JDM5JXTI.js';
import './chunk-3TRNLIS3.js';
import './chunk-N742TDKS.js';
import './chunk-BXJO5I2N.js';
import './chunk-5YFL4AHB.js';
import './chunk-LCY56F6V.js';
import { parseHotkeyString, parseKeySeq, formatKeySeq, formatCombination, hasDigitPlaceholders, normalizeKey, isModifierKey } from './chunk-QYUWLIQT.js';
import { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { jsx, jsxs } from 'react/jsx-runtime';

function LookupModalBody() {
  const {
    isLookupOpen,
    lookupInitialKeys,
    closeLookup,
    registry,
    executeAction
  } = useHotkeysContext();
  const [pendingKeys, setPendingKeys] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const handleParamSubmit = useCallback((actionId, captures) => {
    closeLookup();
    executeAction(actionId, captures);
  }, [closeLookup, executeAction]);
  const handleParamCancel = useCallback(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);
  const paramEntry = useParamEntry({
    onSubmit: handleParamSubmit,
    onCancel: handleParamCancel
  });
  const allBindings = useMemo(() => {
    const results = [];
    const keymap = registry.keymap;
    for (const [binding, actionOrActions] of Object.entries(keymap)) {
      if (binding.startsWith("__")) continue;
      const allActions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];
      const actions = allActions.filter(registry.isActionEnabled);
      if (actions.length === 0) continue;
      const sequence = parseHotkeyString(binding);
      const keySeq = parseKeySeq(binding);
      const display = formatKeySeq(keySeq).display;
      const labels = actions.map((actionId) => {
        const action = registry.actions.get(actionId);
        return action?.config.label || actionId;
      });
      results.push({ binding, sequence, keySeq, display, actions, labels });
    }
    results.sort((a, b) => a.binding.localeCompare(b.binding));
    return results;
  }, [registry.keymap, registry.actions]);
  const filteredBindings = useMemo(() => {
    if (pendingKeys.length === 0) return allBindings;
    return allBindings.filter((result) => {
      const keySeq = result.keySeq;
      if (keySeq.length < pendingKeys.length) return false;
      let keySeqIdx = 0;
      for (let i = 0; i < pendingKeys.length && keySeqIdx < keySeq.length; i++) {
        const pending = pendingKeys[i];
        const elem = keySeq[keySeqIdx];
        const isDigit = /^[0-9]$/.test(pending.key);
        const isFloatCh = /^[0-9.]$/.test(pending.key);
        if (elem.type === "float") {
          if (!isFloatCh) return false;
          if (i + 1 < pendingKeys.length && /^[0-9.]$/.test(pendingKeys[i + 1].key)) {
            continue;
          }
          keySeqIdx++;
        } else if (elem.type === "digits") {
          if (!isDigit) return false;
          if (i + 1 < pendingKeys.length && /^[0-9]$/.test(pendingKeys[i + 1].key)) {
            continue;
          }
          keySeqIdx++;
        } else if (elem.type === "digit") {
          if (!isDigit) return false;
          keySeqIdx++;
        } else {
          if (pending.key !== elem.key) return false;
          if (pending.modifiers.ctrl !== elem.modifiers.ctrl) return false;
          if (pending.modifiers.alt !== elem.modifiers.alt) return false;
          if (pending.modifiers.shift !== elem.modifiers.shift) return false;
          if (pending.modifiers.meta !== elem.modifiers.meta) return false;
          keySeqIdx++;
        }
      }
      return true;
    });
  }, [allBindings, pendingKeys]);
  const groupedByNextKey = useMemo(() => {
    const groups = /* @__PURE__ */ new Map();
    for (const result of filteredBindings) {
      if (result.sequence.length > pendingKeys.length) {
        const nextCombo = result.sequence[pendingKeys.length];
        const nextKey = formatCombination([nextCombo]).display;
        const existing = groups.get(nextKey) || [];
        existing.push(result);
        groups.set(nextKey, existing);
      } else {
        const existing = groups.get("") || [];
        existing.push(result);
        groups.set("", existing);
      }
    }
    return groups;
  }, [filteredBindings, pendingKeys]);
  const renderedPendingKeys = useMemo(() => {
    if (pendingKeys.length === 0) return null;
    return pendingKeys.map(
      (combo, i) => renderSeqElem({ type: "key", key: combo.key, modifiers: combo.modifiers }, i)
    );
  }, [pendingKeys]);
  const extractDigitsFromPending = useCallback(() => {
    let digitStr = "";
    for (const combo of pendingKeys) {
      if (/^[0-9]$/.test(combo.key) && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.meta) {
        digitStr += combo.key;
      } else {
        break;
      }
    }
    if (digitStr) {
      const num = parseInt(digitStr, 10);
      return isNaN(num) ? null : num;
    }
    return null;
  }, [pendingKeys]);
  const attemptExecute = useCallback((result) => {
    if (result.actions.length === 0) return;
    const actionId = result.actions[0];
    const label = result.labels[0];
    if (hasDigitPlaceholders(result.keySeq)) {
      const capturedDigit = extractDigitsFromPending();
      if (capturedDigit !== null) {
        closeLookup();
        executeAction(actionId, [capturedDigit]);
      } else {
        paramEntry.startParamEntry({ id: actionId, label });
      }
    } else {
      closeLookup();
      executeAction(actionId);
    }
  }, [extractDigitsFromPending, closeLookup, executeAction, paramEntry]);
  useEffect(() => {
    if (isLookupOpen) {
      setPendingKeys(lookupInitialKeys);
      setSelectedIndex(0);
      paramEntry.cancelParam();
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isLookupOpen, lookupInitialKeys]);
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredBindings.length]);
  const handleInputChange = useCallback((e) => {
    const value = e.target.value;
    if (!value) return;
    for (const char of value) {
      const newCombo = {
        key: normalizeKey(char),
        modifiers: { ctrl: false, alt: false, shift: false, meta: false }
      };
      setPendingKeys((prev) => [...prev, newCombo]);
    }
    e.target.value = "";
  }, []);
  useCloseOnFocusLoss(isLookupOpen, containerRef, closeLookup);
  useEffect(() => {
    if (!isLookupOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (pendingKeys.length > 0) {
          setPendingKeys([]);
        } else {
          closeLookup();
        }
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        setPendingKeys((prev) => prev.slice(0, -1));
        return;
      }
      if (e.key === "ArrowDown" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filteredBindings.length - 1));
        return;
      }
      if (e.key === "ArrowUp" && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        const selected = filteredBindings[selectedIndex];
        if (selected) {
          attemptExecute(selected);
        }
        return;
      }
      if (isModifierKey(e.key)) return;
      const hasModifier = e.ctrlKey || e.altKey || e.metaKey || e.shiftKey;
      if (hasModifier) {
        e.preventDefault();
        const newCombo = {
          key: normalizeKey(e.key),
          modifiers: {
            ctrl: e.ctrlKey,
            alt: e.altKey,
            shift: e.shiftKey,
            meta: e.metaKey
          }
        };
        setPendingKeys((prev) => [...prev, newCombo]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLookupOpen, pendingKeys, filteredBindings, selectedIndex, closeLookup, attemptExecute]);
  const handleBackdropClick = useCallback(() => {
    closeLookup();
  }, [closeLookup]);
  if (!isLookupOpen) return null;
  return /* @__PURE__ */ jsx("div", { className: "kbd-lookup-backdrop", onClick: handleBackdropClick, children: /* @__PURE__ */ jsxs("div", { ref: containerRef, className: "kbd-lookup", onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-lookup-header", children: [
      /* @__PURE__ */ jsxs("div", { className: "kbd-lookup-search", children: [
        renderedPendingKeys && /* @__PURE__ */ jsx("span", { className: "kbd-lookup-pending", children: renderedPendingKeys }),
        /* @__PURE__ */ jsx(
          "input",
          {
            ref: inputRef,
            type: "text",
            className: "kbd-lookup-input",
            onChange: handleInputChange,
            placeholder: pendingKeys.length === 0 ? "Type keys to filter..." : "",
            autoComplete: "off",
            autoCorrect: "off",
            autoCapitalize: "off",
            spellCheck: false
          }
        )
      ] }),
      /* @__PURE__ */ jsxs("span", { className: "kbd-lookup-hint", children: [
        "\u2191\u2193 navigate \xB7 Enter select \xB7 Esc ",
        pendingKeys.length > 0 ? "clear" : "close",
        " \xB7 \u232B back"
      ] })
    ] }),
    paramEntry.isEnteringParam ? /* @__PURE__ */ jsxs("div", { className: "kbd-lookup-param", children: [
      /* @__PURE__ */ jsx("div", { className: "kbd-lookup-param-label", children: paramEntry.pendingAction?.label }),
      /* @__PURE__ */ jsx(
        "input",
        {
          ref: paramEntry.paramInputRef,
          type: "text",
          inputMode: "decimal",
          className: "kbd-lookup-param-input",
          value: paramEntry.paramValue,
          onChange: (e) => paramEntry.setParamValue(e.target.value),
          onKeyDown: paramEntry.handleParamKeyDown,
          placeholder: "Enter number...",
          autoComplete: "off"
        }
      ),
      /* @__PURE__ */ jsx("div", { className: "kbd-lookup-param-hint", children: "\u21B5 confirm \xB7 Esc cancel" })
    ] }) : (
      /* Results list */
      /* @__PURE__ */ jsx("div", { className: "kbd-lookup-results", children: filteredBindings.length === 0 ? /* @__PURE__ */ jsx("div", { className: "kbd-lookup-empty", children: "No matching shortcuts" }) : filteredBindings.map((result, index) => /* @__PURE__ */ jsxs(
        "div",
        {
          className: `kbd-lookup-result ${index === selectedIndex ? "selected" : ""}`,
          onClick: () => attemptExecute(result),
          onMouseEnter: () => setSelectedIndex(index),
          children: [
            /* @__PURE__ */ jsx("span", { className: "kbd-lookup-binding", children: renderKeySeq(result.keySeq) }),
            /* @__PURE__ */ jsx("span", { className: "kbd-lookup-labels", children: result.labels.join(", ") })
          ]
        },
        result.binding
      )) })
    ),
    pendingKeys.length > 0 && groupedByNextKey.size > 1 && /* @__PURE__ */ jsxs("div", { className: "kbd-lookup-continuations", children: [
      /* @__PURE__ */ jsx("span", { className: "kbd-lookup-continuations-label", children: "Continue with:" }),
      Array.from(groupedByNextKey.keys()).filter((k) => k !== "").slice(0, 8).map((nextKey) => /* @__PURE__ */ jsx("kbd", { className: "kbd-kbd kbd-small", children: nextKey }, nextKey)),
      groupedByNextKey.size > 9 && /* @__PURE__ */ jsx("span", { children: "..." })
    ] })
  ] }) });
}

export { LookupModalBody };
//# sourceMappingURL=LookupModal.js.map
//# sourceMappingURL=LookupModal.js.map