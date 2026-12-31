import { DEFAULT_SEQUENCE_TIMEOUT } from './chunk-5YFL4AHB.js';
import { dbg } from './chunk-LCY56F6V.js';
import { formatCombination, isModifierKey, normalizeKey, isShiftedSymbol, DIGIT_PLACEHOLDER, DIGITS_PLACEHOLDER } from './chunk-33N3GV67.js';
import { useState, useRef, useCallback, useEffect } from 'react';

function useEventCallback(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  return useCallback(((...args) => ref.current?.(...args)), []);
}
function useRecordHotkey(options = {}) {
  const {
    onCapture: onCaptureProp,
    onCancel: onCancelProp,
    onTab: onTabProp,
    onShiftTab: onShiftTabProp,
    preventDefault = true,
    sequenceTimeout = DEFAULT_SEQUENCE_TIMEOUT,
    pauseTimeout = false
  } = options;
  const onCapture = useEventCallback(onCaptureProp);
  const onCancel = useEventCallback(onCancelProp);
  const onTab = useEventCallback(onTabProp);
  const onShiftTab = useEventCallback(onShiftTabProp);
  const [isRecording, setIsRecording] = useState(false);
  const [sequence, setSequence] = useState(null);
  const [pendingKeys, setPendingKeys] = useState([]);
  const [activeKeys, setActiveKeys] = useState(null);
  const pressedKeysRef = useRef(/* @__PURE__ */ new Set());
  const hasNonModifierRef = useRef(false);
  const currentComboRef = useRef(null);
  const timeoutRef = useRef(null);
  const pauseTimeoutRef = useRef(pauseTimeout);
  pauseTimeoutRef.current = pauseTimeout;
  const pendingKeysRef = useRef([]);
  const hashCycleRef = useRef(0);
  const clearTimeout_ = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);
  const submit = useCallback((seq) => {
    if (seq.length === 0) return;
    const display2 = formatCombination(seq);
    dbg.recording("submit: %s (%d keys)", display2.id, seq.length);
    clearTimeout_();
    pressedKeysRef.current.clear();
    hasNonModifierRef.current = false;
    currentComboRef.current = null;
    setSequence(seq);
    pendingKeysRef.current = [];
    setPendingKeys([]);
    setIsRecording(false);
    setActiveKeys(null);
    onCapture?.(seq, display2);
  }, [clearTimeout_, onCapture]);
  const cancel = useCallback(() => {
    dbg.recording("cancel recording");
    clearTimeout_();
    setIsRecording(false);
    pendingKeysRef.current = [];
    setPendingKeys([]);
    setActiveKeys(null);
    pressedKeysRef.current.clear();
    hasNonModifierRef.current = false;
    currentComboRef.current = null;
    hashCycleRef.current = 0;
    onCancel?.();
  }, [clearTimeout_, onCancel]);
  const commit = useCallback(() => {
    const current = pendingKeysRef.current;
    if (current.length > 0) {
      submit(current);
    } else {
      cancel();
    }
  }, [submit, cancel]);
  const startRecording = useCallback(() => {
    dbg.recording("start recording");
    clearTimeout_();
    setIsRecording(true);
    setSequence(null);
    pendingKeysRef.current = [];
    setPendingKeys([]);
    setActiveKeys(null);
    pressedKeysRef.current.clear();
    hasNonModifierRef.current = false;
    currentComboRef.current = null;
    hashCycleRef.current = 0;
    return cancel;
  }, [cancel, clearTimeout_]);
  useEffect(() => {
    if (pauseTimeout) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    } else if (isRecording && pendingKeysRef.current.length > 0 && !timeoutRef.current) {
      const currentSequence = pendingKeysRef.current;
      if (sequenceTimeout === 0) {
        submit(currentSequence);
      } else if (Number.isFinite(sequenceTimeout)) {
        timeoutRef.current = setTimeout(() => {
          submit(currentSequence);
        }, sequenceTimeout);
      }
    }
  }, [pauseTimeout, isRecording, sequenceTimeout, submit]);
  useEffect(() => {
    if (!isRecording) return;
    const handleKeyDown = (e) => {
      if (e.key === "Tab") {
        dbg.recording("Tab: committing pending keys");
        clearTimeout_();
        const pendingSeq = [...pendingKeysRef.current];
        if (hasNonModifierRef.current && currentComboRef.current) {
          pendingSeq.push(currentComboRef.current);
        }
        pendingKeysRef.current = [];
        setPendingKeys([]);
        pressedKeysRef.current.clear();
        hasNonModifierRef.current = false;
        currentComboRef.current = null;
        setActiveKeys(null);
        setIsRecording(false);
        if (pendingSeq.length > 0) {
          const display2 = formatCombination(pendingSeq);
          onCapture?.(pendingSeq, display2);
        }
        if (!e.shiftKey && onTab) {
          e.preventDefault();
          e.stopPropagation();
          onTab();
        } else if (e.shiftKey && onShiftTab) {
          e.preventDefault();
          e.stopPropagation();
          onShiftTab();
        }
        return;
      }
      if (preventDefault) {
        e.preventDefault();
        e.stopPropagation();
      }
      clearTimeout_();
      if (e.key === "Enter") {
        dbg.recording("Enter: submitting sequence");
        setPendingKeys((current) => {
          if (current.length > 0) {
            submit(current);
          }
          return current;
        });
        return;
      }
      if (e.key === "Escape") {
        dbg.recording("Escape: cancelling");
        cancel();
        return;
      }
      let key = e.key;
      if (e.altKey && e.code.startsWith("Key")) {
        key = e.code.slice(3).toLowerCase();
      } else if (e.altKey && e.code.startsWith("Digit")) {
        key = e.code.slice(5);
      }
      pressedKeysRef.current.add(key);
      let nonModifierKey = "";
      for (const k of pressedKeysRef.current) {
        if (!isModifierKey(k)) {
          nonModifierKey = normalizeKey(k);
          hasNonModifierRef.current = true;
          break;
        }
      }
      const combo = {
        key: nonModifierKey,
        modifiers: {
          ctrl: e.ctrlKey,
          alt: e.altKey,
          shift: e.shiftKey && !isShiftedSymbol(nonModifierKey),
          meta: e.metaKey
        }
      };
      if (combo.key) {
        currentComboRef.current = combo;
        setActiveKeys(combo);
      } else {
        setActiveKeys({
          key: "",
          modifiers: combo.modifiers
        });
      }
    };
    const handleKeyUp = (e) => {
      if (preventDefault) {
        e.preventDefault();
        e.stopPropagation();
      }
      let key = e.key;
      if (e.altKey && e.code.startsWith("Key")) {
        key = e.code.slice(3).toLowerCase();
      } else if (e.altKey && e.code.startsWith("Digit")) {
        key = e.code.slice(5);
      }
      pressedKeysRef.current.delete(key);
      const shouldComplete = pressedKeysRef.current.size === 0 || e.key === "Meta" && hasNonModifierRef.current;
      if (shouldComplete && hasNonModifierRef.current && currentComboRef.current) {
        let combo = currentComboRef.current;
        pressedKeysRef.current.clear();
        hasNonModifierRef.current = false;
        currentComboRef.current = null;
        setActiveKeys(null);
        let newSequence;
        const noModifiers = !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.meta && !combo.modifiers.shift;
        if (combo.key === "#" && noModifiers) {
          const pending = pendingKeysRef.current;
          const lastCombo = pending[pending.length - 1];
          if (hashCycleRef.current === 0) {
            combo = { key: DIGIT_PLACEHOLDER, modifiers: { ctrl: false, alt: false, shift: false, meta: false } };
            newSequence = [...pending, combo];
            hashCycleRef.current = 1;
            dbg.recording("hash cycle: # \u2192 single digit placeholder");
          } else if (hashCycleRef.current === 1 && lastCombo?.key === DIGIT_PLACEHOLDER) {
            newSequence = [...pending.slice(0, -1), { key: DIGITS_PLACEHOLDER, modifiers: { ctrl: false, alt: false, shift: false, meta: false } }];
            hashCycleRef.current = 2;
            dbg.recording("hash cycle: ## \u2192 multi-digit placeholder");
          } else if (hashCycleRef.current === 2 && lastCombo?.key === DIGITS_PLACEHOLDER) {
            newSequence = [...pending.slice(0, -1), { key: "#", modifiers: { ctrl: false, alt: false, shift: false, meta: false } }];
            hashCycleRef.current = 3;
            dbg.recording("hash cycle: ### \u2192 literal #");
          } else {
            combo = { key: DIGIT_PLACEHOLDER, modifiers: { ctrl: false, alt: false, shift: false, meta: false } };
            newSequence = [...pending, combo];
            hashCycleRef.current = 1;
            dbg.recording("hash cycle: #### \u2192 commit literal, new single digit");
          }
        } else {
          hashCycleRef.current = 0;
          newSequence = [...pendingKeysRef.current, combo];
        }
        pendingKeysRef.current = newSequence;
        setPendingKeys(newSequence);
        dbg.recording("key committed (%d pending)", newSequence.length);
        clearTimeout_();
        if (sequenceTimeout === 0) {
          submit(newSequence);
        } else if (!pauseTimeoutRef.current && Number.isFinite(sequenceTimeout)) {
          timeoutRef.current = setTimeout(() => {
            submit(newSequence);
          }, sequenceTimeout);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
      clearTimeout_();
    };
  }, [isRecording, preventDefault, sequenceTimeout, clearTimeout_, submit, cancel, onCapture, onTab, onShiftTab]);
  const display = sequence ? formatCombination(sequence) : null;
  return {
    isRecording,
    startRecording,
    cancel,
    commit,
    sequence,
    display,
    pendingKeys,
    activeKeys,
    sequenceTimeout
  };
}

export { useRecordHotkey };
//# sourceMappingURL=chunk-XLZ25MF4.js.map
//# sourceMappingURL=chunk-XLZ25MF4.js.map