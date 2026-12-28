import { DEFAULT_SEQUENCE_TIMEOUT } from './chunk-5YFL4AHB.js';
import { dbg } from './chunk-LCY56F6V.js';
import { normalizeKey, isShiftedChar, parseKeySeq, parseHotkeyString, isModifierKey } from './chunk-QYUWLIQT.js';
import { useState, useRef, useEffect, useCallback } from 'react';

function eventToCombination(e) {
  return {
    key: normalizeKey(e.key),
    modifiers: {
      ctrl: e.ctrlKey,
      alt: e.altKey,
      shift: e.shiftKey,
      meta: e.metaKey
    }
  };
}
function isPartialMatch(pending, target) {
  if (pending.length >= target.length) return false;
  for (let i = 0; i < pending.length; i++) {
    if (!combinationsMatch(pending[i], target[i])) {
      return false;
    }
  }
  return true;
}
function combinationsMatch(event, target) {
  const shiftMatches = isShiftedChar(event.key) ? target.modifiers.shift ? event.modifiers.shift : true : event.modifiers.shift === target.modifiers.shift;
  return event.modifiers.ctrl === target.modifiers.ctrl && event.modifiers.alt === target.modifiers.alt && shiftMatches && event.modifiers.meta === target.modifiers.meta && event.key === target.key;
}
function sequencesMatch(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!combinationsMatch(a[i], b[i])) {
      return false;
    }
  }
  return true;
}
function isDigit(key) {
  return /^[0-9]$/.test(key);
}
function isFloatChar(key) {
  return /^[0-9.]$/.test(key);
}
function initMatchState(seq) {
  return seq.map((elem) => {
    if (elem.type === "digit") return { type: "digit" };
    if (elem.type === "digits") return { type: "digits" };
    if (elem.type === "float") return { type: "float" };
    return { type: "key", key: elem.key, modifiers: elem.modifiers };
  });
}
function matchesKeyElem(combo, elem) {
  const shiftMatches = isShiftedChar(combo.key) ? elem.modifiers.shift ? combo.modifiers.shift : true : combo.modifiers.shift === elem.modifiers.shift;
  return combo.modifiers.ctrl === elem.modifiers.ctrl && combo.modifiers.alt === elem.modifiers.alt && shiftMatches && combo.modifiers.meta === elem.modifiers.meta && combo.key === elem.key;
}
function advanceMatchState(state, pattern, combo) {
  const newState = [...state];
  let pos = 0;
  for (let i = 0; i < state.length; i++) {
    const elem = state[i];
    if (elem.type === "key" && !elem.matched) break;
    if (elem.type === "digit" && elem.value === void 0) break;
    if (elem.type === "digits" && elem.value === void 0) {
      if (!elem.partial) break;
      if (isDigit(combo.key)) {
        const newPartial = (elem.partial || "") + combo.key;
        newState[i] = { type: "digits", partial: newPartial };
        return { status: "partial", state: newState };
      } else {
        const digitValue = parseInt(elem.partial, 10);
        newState[i] = { type: "digits", value: digitValue };
        pos = i + 1;
        if (pos >= pattern.length) {
          return { status: "failed" };
        }
        break;
      }
    }
    if (elem.type === "float" && elem.value === void 0) {
      if (!elem.partial) break;
      if (isFloatChar(combo.key)) {
        const newPartial = (elem.partial || "") + combo.key;
        if (combo.key === "." && elem.partial.includes(".")) {
          const floatVal = parseFloat(elem.partial);
          if (isNaN(floatVal)) {
            return { status: "failed" };
          }
          newState[i] = { type: "float", value: floatVal };
          pos = i + 1;
          if (pos >= pattern.length) {
            return { status: "failed" };
          }
          break;
        }
        newState[i] = { type: "float", partial: newPartial };
        return { status: "partial", state: newState };
      } else {
        const floatVal = parseFloat(elem.partial);
        if (isNaN(floatVal)) {
          return { status: "failed" };
        }
        newState[i] = { type: "float", value: floatVal };
        pos = i + 1;
        if (pos >= pattern.length) {
          return { status: "failed" };
        }
        break;
      }
    }
    pos++;
  }
  if (pos >= pattern.length) {
    return { status: "failed" };
  }
  const currentPattern = pattern[pos];
  if (currentPattern.type === "digit") {
    if (!isDigit(combo.key) || combo.modifiers.ctrl || combo.modifiers.alt || combo.modifiers.meta) {
      return { status: "failed" };
    }
    newState[pos] = { type: "digit", value: parseInt(combo.key, 10) };
  } else if (currentPattern.type === "digits") {
    if (!isDigit(combo.key) || combo.modifiers.ctrl || combo.modifiers.alt || combo.modifiers.meta) {
      return { status: "failed" };
    }
    newState[pos] = { type: "digits", partial: combo.key };
  } else if (currentPattern.type === "float") {
    if (!isFloatChar(combo.key) || combo.modifiers.ctrl || combo.modifiers.alt || combo.modifiers.meta) {
      return { status: "failed" };
    }
    newState[pos] = { type: "float", partial: combo.key };
  } else {
    if (!matchesKeyElem(combo, currentPattern)) {
      return { status: "failed" };
    }
    newState[pos] = { type: "key", key: currentPattern.key, modifiers: currentPattern.modifiers, matched: true };
  }
  const isComplete = newState.every((elem) => {
    if (elem.type === "key") return elem.matched === true;
    if (elem.type === "digit") return elem.value !== void 0;
    if (elem.type === "digits") return elem.value !== void 0;
    if (elem.type === "float") return elem.value !== void 0;
    return false;
  });
  if (isComplete) {
    const captures = newState.filter(
      (e) => (e.type === "digit" || e.type === "digits" || e.type === "float") && e.value !== void 0
    ).map((e) => e.value);
    return { status: "matched", state: newState, captures };
  }
  return { status: "partial", state: newState };
}
function isCollectingDigits(state) {
  return state.some(
    (elem) => elem.type === "digits" && elem.partial !== void 0 && elem.value === void 0 || elem.type === "float" && elem.partial !== void 0 && elem.value === void 0
  );
}
function finalizeDigits(state) {
  return state.map((elem) => {
    if (elem.type === "digits" && elem.partial !== void 0 && elem.value === void 0) {
      return { type: "digits", value: parseInt(elem.partial, 10) };
    }
    if (elem.type === "float" && elem.partial !== void 0 && elem.value === void 0) {
      let partial = elem.partial;
      if (partial.startsWith(".")) partial = "0" + partial;
      if (partial.endsWith(".")) partial = partial.slice(0, -1);
      const val = parseFloat(partial);
      if (isNaN(val)) return elem;
      return { type: "float", value: val };
    }
    return elem;
  });
}
function extractMatchCaptures(state) {
  return state.filter(
    (e) => (e.type === "digit" || e.type === "digits" || e.type === "float") && e.value !== void 0
  ).map((e) => e.value);
}
function useHotkeys(keymap, handlers, options = {}) {
  const {
    enabled = true,
    target,
    preventDefault = true,
    stopPropagation = true,
    enableOnFormTags = false,
    sequenceTimeout = DEFAULT_SEQUENCE_TIMEOUT,
    onTimeout = "submit",
    onSequenceStart,
    onSequenceProgress,
    onSequenceCancel,
    isActionEnabled
  } = options;
  const [pendingKeys, setPendingKeys] = useState([]);
  const [isAwaitingSequence, setIsAwaitingSequence] = useState(false);
  const [timeoutStartedAt, setTimeoutStartedAt] = useState(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const isActionEnabledRef = useRef(isActionEnabled);
  isActionEnabledRef.current = isActionEnabled;
  const keymapRef = useRef(keymap);
  keymapRef.current = keymap;
  const timeoutRef = useRef(null);
  const pendingKeysRef = useRef([]);
  pendingKeysRef.current = pendingKeys;
  const matchStatesRef = useRef(/* @__PURE__ */ new Map());
  const parsedKeymapRef = useRef([]);
  useEffect(() => {
    parsedKeymapRef.current = Object.entries(keymap).map(([key, actionOrActions]) => ({
      key,
      sequence: parseHotkeyString(key),
      keySeq: parseKeySeq(key),
      actions: Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]
    }));
  }, [keymap]);
  const actionEnabled = useCallback((id) => {
    const fn = isActionEnabledRef.current;
    return fn ? fn(id) : true;
  }, []);
  const entryHasEnabledAction = useCallback((entry) => {
    const fn = isActionEnabledRef.current;
    if (!fn) return true;
    return entry.actions.some(fn);
  }, []);
  const clearPending = useCallback(() => {
    setPendingKeys((prev) => prev.length === 0 ? prev : []);
    setIsAwaitingSequence((prev) => prev ? false : prev);
    setTimeoutStartedAt((prev) => prev === null ? prev : null);
    matchStatesRef.current.clear();
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);
  const cancelSequence = useCallback(() => {
    clearPending();
    onSequenceCancel?.();
  }, [clearPending, onSequenceCancel]);
  const tryExecute = useCallback((sequence, e, captures) => {
    for (const entry of parsedKeymapRef.current) {
      if (sequencesMatch(sequence, entry.sequence)) {
        for (const action of entry.actions) {
          if (!actionEnabled(action)) continue;
          const handler = handlersRef.current[action];
          if (handler) {
            if (preventDefault) {
              e.preventDefault();
            }
            if (stopPropagation) {
              e.stopPropagation();
            }
            handler(e, captures);
            return true;
          }
        }
      }
    }
    return false;
  }, [preventDefault, stopPropagation, actionEnabled]);
  const tryExecuteKeySeq = useCallback((matchKey, captures, e) => {
    for (const entry of parsedKeymapRef.current) {
      if (entry.key === matchKey) {
        for (const action of entry.actions) {
          if (!actionEnabled(action)) continue;
          const handler = handlersRef.current[action];
          if (handler) {
            if (preventDefault) {
              e.preventDefault();
            }
            if (stopPropagation) {
              e.stopPropagation();
            }
            handler(e, captures.length > 0 ? captures : void 0);
            return true;
          }
        }
      }
    }
    return false;
  }, [preventDefault, stopPropagation, actionEnabled]);
  const hasPotentialMatch = useCallback((sequence) => {
    for (const entry of parsedKeymapRef.current) {
      if (!entryHasEnabledAction(entry)) continue;
      if (isPartialMatch(sequence, entry.sequence) || sequencesMatch(sequence, entry.sequence)) {
        return true;
      }
    }
    return false;
  }, [entryHasEnabledAction]);
  const hasSequenceExtension = useCallback((sequence) => {
    for (const entry of parsedKeymapRef.current) {
      if (!entryHasEnabledAction(entry)) continue;
      if (entry.sequence.length > sequence.length && isPartialMatch(sequence, entry.sequence)) {
        return true;
      }
    }
    return false;
  }, [entryHasEnabledAction]);
  useEffect(() => {
    if (!enabled) return;
    const targetElement = target ?? window;
    const handleKeyDown = (e) => {
      if (!enableOnFormTags) {
        const eventTarget = e.target;
        const isTextInput = eventTarget instanceof HTMLInputElement && ["text", "email", "password", "search", "tel", "url", "number", "date", "datetime-local", "month", "time", "week"].includes(eventTarget.type);
        if (isTextInput || eventTarget instanceof HTMLTextAreaElement || eventTarget instanceof HTMLSelectElement || eventTarget.isContentEditable) {
          dbg.hotkeys("skip: form element focused (%s)", eventTarget.tagName);
          return;
        }
      }
      if (isModifierKey(e.key)) {
        dbg.hotkeys("skip: modifier-only key (%s)", e.key);
        return;
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (e.key === "Enter" && pendingKeysRef.current.length > 0) {
        dbg.hotkeys("Enter during sequence (%d pending keys)", pendingKeysRef.current.length);
        e.preventDefault();
        let executed = false;
        for (const [key, state] of matchStatesRef.current.entries()) {
          const finalizedState = isCollectingDigits(state) ? finalizeDigits(state) : state;
          const isComplete = finalizedState.every((elem) => {
            if (elem.type === "key") return elem.matched === true;
            if (elem.type === "digit") return elem.value !== void 0;
            if (elem.type === "digits") return elem.value !== void 0;
            if (elem.type === "float") return elem.value !== void 0;
            return false;
          });
          if (isComplete) {
            const captures = extractMatchCaptures(finalizedState);
            executed = tryExecuteKeySeq(key, captures, e);
            if (executed) break;
          }
        }
        if (!executed) {
          executed = tryExecute(pendingKeysRef.current, e);
        }
        clearPending();
        if (!executed) {
          onSequenceCancel?.();
        }
        return;
      }
      if (e.key === "Escape" && pendingKeysRef.current.length > 0) {
        dbg.hotkeys("Escape: cancelling sequence");
        e.preventDefault();
        cancelSequence();
        return;
      }
      const currentCombo = eventToCombination(e);
      if (e.key === "Backspace" && pendingKeysRef.current.length > 0) {
        dbg.hotkeys("Backspace during sequence (%d pending keys)", pendingKeysRef.current.length);
        let backspaceMatches = false;
        for (const entry of parsedKeymapRef.current) {
          let state = matchStatesRef.current.get(entry.key);
          if (!state) {
            state = initMatchState(entry.keySeq);
          }
          if (isCollectingDigits(state)) {
            continue;
          }
          const result = advanceMatchState(state, entry.keySeq, currentCombo);
          if (result.status === "matched" || result.status === "partial") {
            backspaceMatches = true;
            break;
          }
        }
        if (!backspaceMatches) {
          e.preventDefault();
          const newPending = pendingKeysRef.current.slice(0, -1);
          if (newPending.length === 0) {
            clearPending();
            onSequenceCancel?.();
          } else {
            setPendingKeys(newPending);
            matchStatesRef.current.clear();
            for (const combo of newPending) {
              for (const entry of parsedKeymapRef.current) {
                let state = matchStatesRef.current.get(entry.key);
                if (!state) {
                  state = initMatchState(entry.keySeq);
                }
                const result = advanceMatchState(state, entry.keySeq, combo);
                if (result.status === "partial") {
                  matchStatesRef.current.set(entry.key, result.state);
                } else {
                  matchStatesRef.current.delete(entry.key);
                }
              }
            }
          }
          return;
        }
      }
      const newSequence = [...pendingKeysRef.current, currentCombo];
      const completeMatches = [];
      let hasPartials = false;
      const matchStates = matchStatesRef.current;
      const hadPartialMatches = matchStates.size > 0;
      for (const entry of parsedKeymapRef.current) {
        if (!entryHasEnabledAction(entry)) {
          matchStates.delete(entry.key);
          continue;
        }
        let state = matchStates.get(entry.key);
        if (hadPartialMatches && !state) {
          continue;
        }
        if (!state) {
          state = initMatchState(entry.keySeq);
          matchStates.set(entry.key, state);
        }
        const result = advanceMatchState(state, entry.keySeq, currentCombo);
        if (result.status === "matched") {
          completeMatches.push({
            key: entry.key,
            state: result.state,
            captures: result.captures
          });
          matchStates.delete(entry.key);
        } else if (result.status === "partial") {
          matchStates.set(entry.key, result.state);
          hasPartials = true;
        } else {
          matchStates.delete(entry.key);
        }
      }
      dbg.hotkeys("KeySeq results: %d complete, %d partial, key=%s", completeMatches.length, hasPartials ? matchStates.size : 0, normalizeKey(e.key));
      if (completeMatches.length === 1 && !hasPartials) {
        const match = completeMatches[0];
        dbg.hotkeys("immediate execute: %s (captures: %o)", match.key, match.captures);
        if (tryExecuteKeySeq(match.key, match.captures, e)) {
          clearPending();
          return;
        }
      }
      if (completeMatches.length > 0 || hasPartials) {
        dbg.hotkeys("sequence mode: %d complete, %d partial pending", completeMatches.length, matchStates.size);
        setPendingKeys(newSequence);
        setIsAwaitingSequence(true);
        if (pendingKeysRef.current.length === 0) {
          onSequenceStart?.(newSequence);
        } else {
          onSequenceProgress?.(newSequence);
        }
        if (preventDefault) {
          e.preventDefault();
        }
        if (Number.isFinite(sequenceTimeout)) {
          setTimeoutStartedAt(Date.now());
          timeoutRef.current = setTimeout(() => {
            for (const [key, state] of matchStates.entries()) {
              if (isCollectingDigits(state)) {
                const finalizedState = finalizeDigits(state);
                const entry = parsedKeymapRef.current.find((e2) => e2.key === key);
                if (entry) {
                  const isComplete = finalizedState.every((elem) => {
                    if (elem.type === "key") return elem.matched === true;
                    if (elem.type === "digit") return elem.value !== void 0;
                    if (elem.type === "digits") return elem.value !== void 0;
                    if (elem.type === "float") return elem.value !== void 0;
                    return false;
                  });
                  if (isComplete) {
                    void extractMatchCaptures(finalizedState);
                  }
                }
              }
            }
            setPendingKeys([]);
            setIsAwaitingSequence(false);
            setTimeoutStartedAt(null);
            matchStatesRef.current.clear();
            onSequenceCancel?.();
            timeoutRef.current = null;
          }, sequenceTimeout);
        }
        return;
      }
      const exactMatch = tryExecute(newSequence, e);
      if (exactMatch) {
        dbg.hotkeys("legacy exact match for sequence of %d keys", newSequence.length);
        clearPending();
        return;
      }
      if (hasPotentialMatch(newSequence)) {
        if (hasSequenceExtension(newSequence)) {
          dbg.hotkeys("partial sequence: waiting for more keys (%d so far)", newSequence.length);
          setPendingKeys(newSequence);
          setIsAwaitingSequence(true);
          if (pendingKeysRef.current.length === 0) {
            onSequenceStart?.(newSequence);
          } else {
            onSequenceProgress?.(newSequence);
          }
          if (Number.isFinite(sequenceTimeout)) {
            setTimeoutStartedAt(Date.now());
            timeoutRef.current = setTimeout(() => {
              if (onTimeout === "submit") {
                setPendingKeys((current) => {
                  if (current.length > 0) {
                    onSequenceCancel?.();
                  }
                  return [];
                });
                setIsAwaitingSequence(false);
                setTimeoutStartedAt(null);
              } else {
                setPendingKeys([]);
                setIsAwaitingSequence(false);
                setTimeoutStartedAt(null);
                onSequenceCancel?.();
              }
              timeoutRef.current = null;
            }, sequenceTimeout);
          }
          if (preventDefault) {
            e.preventDefault();
          }
          return;
        }
      }
      if (pendingKeysRef.current.length > 0) {
        dbg.hotkeys("no match: invalid key in sequence (%s)", normalizeKey(e.key));
        setPendingKeys(newSequence);
        if (preventDefault) {
          e.preventDefault();
        }
        return;
      }
      const singleMatch = tryExecute([currentCombo], e);
      if (singleMatch) {
        dbg.hotkeys("single key match: %s", normalizeKey(e.key));
      } else {
        if (hasSequenceExtension([currentCombo])) {
          dbg.hotkeys("sequence start: %s", normalizeKey(e.key));
          setPendingKeys([currentCombo]);
          setIsAwaitingSequence(true);
          onSequenceStart?.([currentCombo]);
          if (preventDefault) {
            e.preventDefault();
          }
          if (Number.isFinite(sequenceTimeout)) {
            setTimeoutStartedAt(Date.now());
            timeoutRef.current = setTimeout(() => {
              if (onTimeout === "submit") {
                setPendingKeys([]);
                setIsAwaitingSequence(false);
                setTimeoutStartedAt(null);
                onSequenceCancel?.();
              } else {
                setPendingKeys([]);
                setIsAwaitingSequence(false);
                setTimeoutStartedAt(null);
                onSequenceCancel?.();
              }
              timeoutRef.current = null;
            }, sequenceTimeout);
          }
        }
      }
    };
    targetElement.addEventListener("keydown", handleKeyDown);
    return () => {
      targetElement.removeEventListener("keydown", handleKeyDown);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [
    enabled,
    target,
    preventDefault,
    stopPropagation,
    enableOnFormTags,
    sequenceTimeout,
    onTimeout,
    clearPending,
    cancelSequence,
    tryExecute,
    tryExecuteKeySeq,
    hasPotentialMatch,
    hasSequenceExtension,
    entryHasEnabledAction,
    onSequenceStart,
    onSequenceProgress,
    onSequenceCancel
  ]);
  return { pendingKeys, isAwaitingSequence, cancelSequence, timeoutStartedAt, sequenceTimeout };
}

export { combinationsMatch, eventToCombination, useHotkeys };
//# sourceMappingURL=chunk-ZIR3XWBO.js.map
//# sourceMappingURL=chunk-ZIR3XWBO.js.map