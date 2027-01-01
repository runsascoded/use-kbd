'use strict';

var react = require('react');
var jsxRuntime = require('react/jsx-runtime');

var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/types.ts
function extractCaptures(state) {
  return state.filter(
    (e) => (e.type === "digit" || e.type === "digits" || e.type === "float") && e.value !== void 0
  ).map((e) => e.value);
}
function isDigitPlaceholder(elem) {
  return elem.type === "digit" || elem.type === "digits" || elem.type === "float";
}
function countPlaceholders(seq) {
  return seq.filter(isDigitPlaceholder).length;
}
var EMPTY_MODE_CUSTOMIZATIONS;
var init_types = __esm({
  "src/types.ts"() {
    EMPTY_MODE_CUSTOMIZATIONS = {
      additions: {},
      removals: {},
      userModes: {}
    };
  }
});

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
var dbg;
var init_debug = __esm({
  "src/debug.ts"() {
    dbg = {
      hotkeys: makeDebug("use-kbd:hotkeys"),
      recording: makeDebug("use-kbd:recording"),
      registry: makeDebug("use-kbd:registry"),
      modes: makeDebug("use-kbd:modes")
    };
  }
});

// src/constants.ts
exports.DEFAULT_SEQUENCE_TIMEOUT = void 0; exports.ACTION_MODAL = void 0; exports.ACTION_OMNIBAR = void 0; exports.ACTION_LOOKUP = void 0; exports.ACTION_URL_PARAMS = void 0; exports.DEFAULT_BUILTIN_GROUP = void 0; exports.ACTION_MODE_PREFIX = void 0;
var init_constants = __esm({
  "src/constants.ts"() {
    exports.DEFAULT_SEQUENCE_TIMEOUT = Infinity;
    exports.ACTION_MODAL = "__hotkeys:modal";
    exports.ACTION_OMNIBAR = "__hotkeys:omnibar";
    exports.ACTION_LOOKUP = "__hotkeys:lookup";
    exports.ACTION_URL_PARAMS = "__hotkeys:url-params";
    exports.DEFAULT_BUILTIN_GROUP = "Meta";
    exports.ACTION_MODE_PREFIX = "__mode:";
  }
});

// src/utils.ts
function isShiftedSymbol(key) {
  return SHIFTED_SYMBOLS.has(key);
}
function isMac() {
  if (typeof navigator === "undefined") return false;
  const platform = navigator.userAgentData?.platform;
  if (platform) {
    return platform === "macOS" || platform === "iOS";
  }
  return /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
}
function modModifier() {
  return isMac() ? "meta" : "ctrl";
}
function normalizeKey(key) {
  const keyMap = {
    " ": "space",
    "Escape": "escape",
    "Enter": "enter",
    "Tab": "tab",
    "Backspace": "backspace",
    "Delete": "delete",
    "Insert": "insert",
    "ArrowUp": "arrowup",
    "ArrowDown": "arrowdown",
    "ArrowLeft": "arrowleft",
    "ArrowRight": "arrowright",
    "Home": "home",
    "End": "end",
    "PageUp": "pageup",
    "PageDown": "pagedown"
  };
  if (key in keyMap) {
    return keyMap[key];
  }
  const lower = key.toLowerCase();
  if (lower in KEY_ALIASES) {
    return KEY_ALIASES[lower];
  }
  if (key.length === 1) {
    return lower;
  }
  if (/^F\d{1,2}$/i.test(key)) {
    return lower;
  }
  return lower;
}
function formatKeyForDisplay(key) {
  const displayMap = {
    "space": "Space",
    "escape": "Esc",
    "enter": "\u21B5",
    "tab": "\u21E5",
    "backspace": "\u232B",
    "delete": "Del",
    "arrowup": "\u2191",
    "arrowdown": "\u2193",
    "arrowleft": "\u2190",
    "arrowright": "\u2192",
    "home": "Home",
    "end": "End",
    "pageup": "PgUp",
    "pagedown": "PgDn"
  };
  if (key in displayMap) {
    return displayMap[key];
  }
  if (/^f\d{1,2}$/.test(key)) {
    return key.toUpperCase();
  }
  if (key.length === 1) {
    return key.toUpperCase();
  }
  return key;
}
function isPlaceholderSentinel(key) {
  return key === exports.DIGIT_PLACEHOLDER || key === exports.DIGITS_PLACEHOLDER || key === exports.FLOAT_PLACEHOLDER;
}
function formatSingleCombination(combo) {
  if (combo.key === exports.DIGIT_PLACEHOLDER) {
    return { display: "#", id: "\\d" };
  }
  if (combo.key === exports.DIGITS_PLACEHOLDER) {
    return { display: "##", id: "\\d+" };
  }
  if (combo.key === exports.FLOAT_PLACEHOLDER) {
    return { display: "#.#", id: "\\f" };
  }
  const mac = isMac();
  const parts = [];
  const idParts = [];
  if (combo.modifiers.ctrl) {
    parts.push(mac ? "\u2303" : "Ctrl");
    idParts.push("ctrl");
  }
  if (combo.modifiers.meta) {
    parts.push(mac ? "\u2318" : "Win");
    idParts.push("meta");
  }
  if (combo.modifiers.alt) {
    parts.push(mac ? "\u2325" : "Alt");
    idParts.push("alt");
  }
  if (combo.modifiers.shift) {
    parts.push(mac ? "\u21E7" : "Shift");
    idParts.push("shift");
  }
  parts.push(formatKeyForDisplay(combo.key));
  idParts.push(combo.key);
  return {
    display: mac ? parts.join("") : parts.join("+"),
    id: idParts.join("+")
  };
}
function formatCombination(input) {
  if (Array.isArray(input)) {
    if (input.length === 0) {
      return { display: "", id: "", isSequence: false };
    }
    if (input.length === 1) {
      const single2 = formatSingleCombination(input[0]);
      return { ...single2, isSequence: false };
    }
    const formatted = input.map(formatSingleCombination);
    return {
      display: formatted.map((f) => f.display).join(" "),
      id: formatted.map((f) => f.id).join(" "),
      isSequence: true
    };
  }
  const single = formatSingleCombination(input);
  return { ...single, isSequence: false };
}
function formatBinding(binding) {
  const parsed = parseHotkeyString(binding);
  return formatCombination(parsed).display;
}
function isModifierKey(key) {
  return ["Control", "Alt", "Shift", "Meta"].includes(key);
}
function isShiftedChar(key) {
  return SHIFTED_CHARS.has(key);
}
function isSequence(hotkeyStr) {
  return hotkeyStr.includes(" ");
}
function splitCombination(str) {
  if (str === "+") return ["+"];
  if (str.endsWith("++")) return [...str.slice(0, -2).split("+"), "+"];
  return str.split("+");
}
function parseModifiers(parts) {
  const mod = parts.slice(0, -1).includes("mod") ? modModifier() : null;
  return {
    ctrl: parts.includes("ctrl") || parts.includes("control") || mod === "ctrl",
    alt: parts.includes("alt") || parts.includes("option"),
    shift: parts.includes("shift"),
    meta: parts.includes("meta") || parts.includes("cmd") || parts.includes("command") || mod === "meta"
  };
}
function resolveModifiers(binding) {
  if (!/(^|[+\s])mod\+/i.test(binding)) return binding;
  const mod = modModifier();
  return binding.trim().split(/\s+/).map((combo) => {
    const parts = splitCombination(combo);
    return parts.map((part, i) => i < parts.length - 1 && part.toLowerCase() === "mod" ? mod : part).join("+");
  }).join(" ");
}
function parseSingleCombination(str) {
  if (str.length === 1 && /^[A-Z]$/.test(str)) {
    return {
      key: str.toLowerCase(),
      modifiers: { ctrl: false, alt: false, shift: true, meta: false }
    };
  }
  const parts = splitCombination(str.toLowerCase());
  const rawKey = parts[parts.length - 1];
  const key = normalizeKey(rawKey);
  return { key, modifiers: parseModifiers(parts) };
}
function parseHotkeyString(hotkeyStr) {
  if (!hotkeyStr.trim()) return [];
  const parts = hotkeyStr.trim().split(/\s+/);
  return parts.map(parseSingleCombination);
}
function parseSeqElem(str) {
  if (str === "\\d") {
    return { type: "digit" };
  }
  if (str === "\\d+") {
    return { type: "digits" };
  }
  if (str === "\\f") {
    return { type: "float" };
  }
  if (str.length === 1 && /^[A-Z]$/.test(str)) {
    return {
      type: "key",
      key: str.toLowerCase(),
      modifiers: { ctrl: false, alt: false, shift: true, meta: false }
    };
  }
  const parts = splitCombination(str.toLowerCase());
  const rawKey = parts[parts.length - 1];
  const key = normalizeKey(rawKey);
  return { type: "key", key, modifiers: parseModifiers(parts) };
}
function parseKeySeq(hotkeyStr) {
  if (!hotkeyStr.trim()) return [];
  const parts = hotkeyStr.trim().split(/\s+/);
  return parts.map(parseSeqElem);
}
function formatSeqElem(elem) {
  if (elem.type === "digit") {
    return { display: "\u27E8#\u27E9", id: "\\d" };
  }
  if (elem.type === "digits") {
    return { display: "\u27E8##\u27E9", id: "\\d+" };
  }
  if (elem.type === "float") {
    return { display: "\u27E8#.#\u27E9", id: "\\f" };
  }
  const mac = isMac();
  const parts = [];
  const idParts = [];
  if (elem.modifiers.ctrl) {
    parts.push(mac ? "\u2303" : "Ctrl");
    idParts.push("ctrl");
  }
  if (elem.modifiers.meta) {
    parts.push(mac ? "\u2318" : "Win");
    idParts.push("meta");
  }
  if (elem.modifiers.alt) {
    parts.push(mac ? "\u2325" : "Alt");
    idParts.push("alt");
  }
  if (elem.modifiers.shift) {
    parts.push(mac ? "\u21E7" : "Shift");
    idParts.push("shift");
  }
  parts.push(formatKeyForDisplay(elem.key));
  idParts.push(elem.key);
  return {
    display: mac ? parts.join("") : parts.join("+"),
    id: idParts.join("+")
  };
}
function formatKeySeq(seq) {
  if (seq.length === 0) {
    return { display: "", id: "", isSequence: false };
  }
  const formatted = seq.map(formatSeqElem);
  if (seq.length === 1) {
    return { ...formatted[0], isSequence: false };
  }
  return {
    display: formatted.map((f) => f.display).join(" "),
    id: formatted.map((f) => f.id).join(" "),
    isSequence: true
  };
}
function hasDigitPlaceholders(seq) {
  return seq.some((elem) => elem.type === "digit" || elem.type === "digits" || elem.type === "float");
}
function keySeqToHotkeySequence(seq) {
  return seq.map((elem) => {
    if (elem.type === "digit") {
      return { key: "\\d", modifiers: NO_MODIFIERS };
    }
    if (elem.type === "digits") {
      return { key: "\\d+", modifiers: NO_MODIFIERS };
    }
    if (elem.type === "float") {
      return { key: "\\f", modifiers: NO_MODIFIERS };
    }
    return { key: elem.key, modifiers: elem.modifiers };
  });
}
function hotkeySequenceToKeySeq(seq) {
  return seq.map((combo) => {
    if (combo.key === "\\d" && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.shift && !combo.modifiers.meta) {
      return { type: "digit" };
    }
    if (combo.key === "\\d+" && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.shift && !combo.modifiers.meta) {
      return { type: "digits" };
    }
    if (combo.key === "\\f" && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.shift && !combo.modifiers.meta) {
      return { type: "float" };
    }
    return { type: "key", key: combo.key, modifiers: combo.modifiers };
  });
}
function isPrefix(a, b) {
  if (a.length >= b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!combinationsEqual(a[i], b[i])) return false;
  }
  return true;
}
function combinationsEqual(a, b) {
  return a.key === b.key && a.modifiers.ctrl === b.modifiers.ctrl && a.modifiers.alt === b.modifiers.alt && a.modifiers.shift === b.modifiers.shift && a.modifiers.meta === b.modifiers.meta;
}
function keyMatchesPattern(pending, pattern) {
  if (pending.modifiers.ctrl !== pattern.modifiers.ctrl || pending.modifiers.alt !== pattern.modifiers.alt || pending.modifiers.shift !== pattern.modifiers.shift || pending.modifiers.meta !== pattern.modifiers.meta) {
    return false;
  }
  if (pending.key === pattern.key) return true;
  if (/^[0-9]$/.test(pending.key) && (pattern.key === exports.DIGIT_PLACEHOLDER || pattern.key === exports.DIGITS_PLACEHOLDER || pattern.key === exports.FLOAT_PLACEHOLDER)) {
    return true;
  }
  if (pending.key === "." && pattern.key === exports.FLOAT_PLACEHOLDER) {
    return true;
  }
  return false;
}
function isDigitKey(key) {
  return /^[0-9]$/.test(key);
}
function isFloatKey(key) {
  return /^[0-9.]$/.test(key);
}
function seqElemsCouldConflict(a, b) {
  if (a.type === "digit" && b.type === "digit") return true;
  if (a.type === "digit" && b.type === "key" && isDigitKey(b.key)) return true;
  if (a.type === "key" && isDigitKey(a.key) && b.type === "digit") return true;
  if (a.type === "digits" && b.type === "digits") return true;
  if (a.type === "digits" && b.type === "digit") return true;
  if (a.type === "digit" && b.type === "digits") return true;
  if (a.type === "digits" && b.type === "key" && isDigitKey(b.key)) return true;
  if (a.type === "key" && isDigitKey(a.key) && b.type === "digits") return true;
  if (a.type === "float" && b.type === "float") return true;
  if (a.type === "float" && b.type === "digits") return true;
  if (a.type === "digits" && b.type === "float") return true;
  if (a.type === "float" && b.type === "digit") return true;
  if (a.type === "digit" && b.type === "float") return true;
  if (a.type === "float" && b.type === "key" && isFloatKey(b.key)) return true;
  if (a.type === "key" && isFloatKey(a.key) && b.type === "float") return true;
  if (a.type === "key" && b.type === "key") {
    return a.key === b.key && a.modifiers.ctrl === b.modifiers.ctrl && a.modifiers.alt === b.modifiers.alt && a.modifiers.shift === b.modifiers.shift && a.modifiers.meta === b.modifiers.meta;
  }
  return false;
}
function keySeqIsPrefix(a, b) {
  if (a.length >= b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!seqElemsCouldConflict(a[i], b[i])) return false;
  }
  return true;
}
function keySeqsCouldConflict(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!seqElemsCouldConflict(a[i], b[i])) return false;
  }
  return true;
}
function bindingsCollide(a, b) {
  if (a === b) return true;
  const aSeq = parseKeySeq(a);
  const bSeq = parseKeySeq(b);
  return keySeqsCouldConflict(aSeq, bSeq) || keySeqIsPrefix(aSeq, bSeq) || keySeqIsPrefix(bSeq, aSeq) || isPrefix(parseHotkeyString(a), parseHotkeyString(b)) || isPrefix(parseHotkeyString(b), parseHotkeyString(a));
}
function findConflicts(keymap, getEffectiveMode) {
  const conflicts = /* @__PURE__ */ new Map();
  const entries = Object.entries(keymap).map(([key, actionOrActions]) => ({
    key,
    sequence: parseHotkeyString(key),
    keySeq: parseKeySeq(key),
    actions: Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]
  }));
  const keyToActions = /* @__PURE__ */ new Map();
  for (const { key, actions } of entries) {
    const existing = keyToActions.get(key) ?? [];
    keyToActions.set(key, [...existing, ...actions]);
  }
  for (const [key, actions] of keyToActions) {
    if (actions.length > 1) {
      if (getEffectiveMode) {
        const scopeGroups = /* @__PURE__ */ new Map();
        for (const action of actions) {
          const scope = getEffectiveMode(action);
          const group = scopeGroups.get(scope) ?? [];
          group.push(action);
          scopeGroups.set(scope, group);
        }
        for (const group of scopeGroups.values()) {
          if (group.length > 1) {
            conflicts.set(key, group);
          }
        }
      } else {
        conflicts.set(key, actions);
      }
    }
  }
  const anySharedScope = (aActions, bActions) => {
    if (!getEffectiveMode) return true;
    for (const a of aActions) {
      for (const b of bActions) {
        if (getEffectiveMode(a) === getEffectiveMode(b)) return true;
      }
    }
    return false;
  };
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i];
      const b = entries[j];
      if (!anySharedScope(a.actions, b.actions)) continue;
      if (keySeqsCouldConflict(a.keySeq, b.keySeq) && a.key !== b.key) {
        const existingA = conflicts.get(a.key) ?? [];
        if (!existingA.includes(`conflicts with: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `conflicts with: ${b.key}`]);
        }
        const existingB = conflicts.get(b.key) ?? [];
        if (!existingB.includes(`conflicts with: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `conflicts with: ${a.key}`]);
        }
        continue;
      }
      if (keySeqIsPrefix(a.keySeq, b.keySeq)) {
        const existingA = conflicts.get(a.key) ?? [];
        if (!existingA.includes(`prefix of: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `prefix of: ${b.key}`]);
        }
        const existingB = conflicts.get(b.key) ?? [];
        if (!existingB.includes(`has prefix: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `has prefix: ${a.key}`]);
        }
      } else if (keySeqIsPrefix(b.keySeq, a.keySeq)) {
        const existingB = conflicts.get(b.key) ?? [];
        if (!existingB.includes(`prefix of: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `prefix of: ${a.key}`]);
        }
        const existingA = conflicts.get(a.key) ?? [];
        if (!existingA.includes(`has prefix: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `has prefix: ${b.key}`]);
        }
      } else if (isPrefix(a.sequence, b.sequence)) {
        const existingA = conflicts.get(a.key) ?? [];
        if (!existingA.includes(`prefix of: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `prefix of: ${b.key}`]);
        }
        const existingB = conflicts.get(b.key) ?? [];
        if (!existingB.includes(`has prefix: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `has prefix: ${a.key}`]);
        }
      } else if (isPrefix(b.sequence, a.sequence)) {
        const existingB = conflicts.get(b.key) ?? [];
        if (!existingB.includes(`prefix of: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `prefix of: ${a.key}`]);
        }
        const existingA = conflicts.get(a.key) ?? [];
        if (!existingA.includes(`has prefix: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `has prefix: ${b.key}`]);
        }
      }
    }
  }
  return conflicts;
}
function hasConflicts(keymap) {
  return findConflicts(keymap).size > 0;
}
function getConflictsArray(keymap) {
  const conflicts = findConflicts(keymap);
  return Array.from(conflicts.entries()).map(([key, actions]) => ({
    key,
    actions: actions.filter((a) => !a.startsWith("prefix of:") && !a.startsWith("has prefix:")),
    type: actions.some((a) => a.startsWith("prefix of:") || a.startsWith("has prefix:")) ? "prefix" : "duplicate"
  }));
}
function getSequenceCompletions(pendingKeys, keymap, actionRegistry, isEnabled) {
  if (pendingKeys.length === 0) return [];
  const completions = [];
  for (const [hotkeyStr, actionOrActions] of Object.entries(keymap)) {
    const keySeq = parseKeySeq(hotkeyStr);
    const hasMultiCharPlaceholder = keySeq.some((e) => e.type === "digits" || e.type === "float");
    if (!hasMultiCharPlaceholder && keySeq.length < pendingKeys.length) continue;
    let keySeqIdx = 0;
    let pendingIdx = 0;
    let isMatch = true;
    const captures = [];
    let currentDigits = "";
    let currentFloat = "";
    for (; pendingIdx < pendingKeys.length && keySeqIdx < keySeq.length; pendingIdx++) {
      const elem = keySeq[keySeqIdx];
      if (elem.type === "float") {
        if (!/^[0-9.]$/.test(pendingKeys[pendingIdx].key)) {
          isMatch = false;
          break;
        }
        currentFloat += pendingKeys[pendingIdx].key;
        if (pendingIdx + 1 < pendingKeys.length && /^[0-9.]$/.test(pendingKeys[pendingIdx + 1].key)) {
          continue;
        }
        if (pendingIdx + 1 >= pendingKeys.length) {
          const partialVal = parseFloat(currentFloat);
          if (!isNaN(partialVal)) {
            captures.push(partialVal);
            currentFloat = "";
            keySeqIdx++;
          }
          continue;
        }
        const floatVal = parseFloat(currentFloat);
        if (isNaN(floatVal)) {
          isMatch = false;
          break;
        }
        captures.push(floatVal);
        currentFloat = "";
        keySeqIdx++;
      } else if (elem.type === "digits") {
        if (!/^[0-9]$/.test(pendingKeys[pendingIdx].key)) {
          isMatch = false;
          break;
        }
        currentDigits += pendingKeys[pendingIdx].key;
        if (pendingIdx + 1 < pendingKeys.length && /^[0-9]$/.test(pendingKeys[pendingIdx + 1].key)) {
          continue;
        }
        captures.push(parseInt(currentDigits, 10));
        currentDigits = "";
        keySeqIdx++;
      } else if (elem.type === "digit") {
        if (!/^[0-9]$/.test(pendingKeys[pendingIdx].key)) {
          isMatch = false;
          break;
        }
        captures.push(parseInt(pendingKeys[pendingIdx].key, 10));
        keySeqIdx++;
      } else {
        const keyElem = elem;
        const targetCombo = { key: keyElem.key, modifiers: keyElem.modifiers };
        if (!keyMatchesPattern(pendingKeys[pendingIdx], targetCombo)) {
          isMatch = false;
          break;
        }
        keySeqIdx++;
      }
    }
    if (pendingIdx < pendingKeys.length) {
      isMatch = false;
    }
    if (!isMatch) continue;
    const allActions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];
    const actions = isEnabled ? allActions.filter((id) => isEnabled(id)) : actionRegistry ? allActions.filter((id) => actionRegistry[id]?.enabled !== false) : allActions;
    if (actions.length === 0) continue;
    if (keySeqIdx === keySeq.length) {
      completions.push({
        nextKeys: "",
        fullSequence: hotkeyStr,
        display: formatKeySeq(keySeq),
        actions,
        isComplete: true,
        captures: captures.length > 0 ? captures : void 0
      });
    } else {
      const remainingKeySeq = keySeq.slice(keySeqIdx);
      const nextKeys = formatKeySeq(remainingKeySeq).display;
      completions.push({
        nextKeys,
        nextKeySeq: remainingKeySeq,
        fullSequence: hotkeyStr,
        display: formatKeySeq(keySeq),
        actions,
        isComplete: false,
        captures: captures.length > 0 ? captures : void 0
      });
    }
  }
  completions.sort((a, b) => {
    if (a.isComplete !== b.isComplete) return a.isComplete ? -1 : 1;
    return a.fullSequence.localeCompare(b.fullSequence);
  });
  return completions;
}
function getActionBindings(keymap) {
  const actionToKeys = /* @__PURE__ */ new Map();
  for (const [key, actionOrActions] of Object.entries(keymap)) {
    const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];
    for (const action of actions) {
      const existing = actionToKeys.get(action) ?? [];
      actionToKeys.set(action, [...existing, key]);
    }
  }
  return actionToKeys;
}
function isWordStart(text, idx) {
  return idx === 0 || WORD_BOUNDARY.test(text[idx - 1]);
}
function alignFrom(patternLower, text, textLower, from) {
  let patternIdx = 0;
  let score = 0;
  let consecutiveBonus = 0;
  let lastMatchIdx = -2;
  const ranges = [];
  let rangeStart = -1;
  for (let textIdx = from; textIdx < textLower.length && patternIdx < patternLower.length; textIdx++) {
    if (textLower[textIdx] === patternLower[patternIdx]) {
      let matchScore = 1;
      if (lastMatchIdx === textIdx - 1) {
        consecutiveBonus += 1;
        matchScore += consecutiveBonus;
      } else {
        consecutiveBonus = 0;
      }
      if (isWordStart(text, textIdx)) {
        matchScore += 2;
      }
      if (text[textIdx] === text[textIdx].toUpperCase() && /[a-z]/.test(text[textIdx].toLowerCase())) {
        matchScore += 1;
      }
      matchScore -= textIdx * 0.01;
      score += matchScore;
      lastMatchIdx = textIdx;
      patternIdx++;
      if (rangeStart === -1) {
        rangeStart = textIdx;
      }
    } else if (rangeStart !== -1) {
      ranges.push([rangeStart, lastMatchIdx + 1]);
      rangeStart = -1;
    }
  }
  if (rangeStart !== -1) {
    ranges.push([rangeStart, lastMatchIdx + 1]);
  }
  return { matched: patternIdx === patternLower.length, score, ranges };
}
function fuzzyMatch(pattern, text) {
  if (!pattern) return { matched: true, score: 1, ranges: [] };
  if (!text) return { matched: false, score: 0, ranges: [] };
  const patternLower = pattern.toLowerCase();
  const textLower = text.toLowerCase();
  let best = null;
  for (let from = textLower.indexOf(patternLower[0]); from !== -1; from = textLower.indexOf(patternLower[0], from + 1)) {
    const m = alignFrom(patternLower, text, textLower, from);
    if (!m.matched) break;
    if (!best || m.score > best.score) best = m;
  }
  if (!best) return { matched: false, score: 0, ranges: [] };
  const { score, ranges } = best;
  if (textLower === patternLower) {
    return { matched: true, score: score + 15, ranges };
  }
  if (textLower.startsWith(patternLower)) {
    return { matched: true, score: score + 5, ranges };
  }
  return { matched: true, score, ranges };
}
function strictMatch(query, text) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return { matched: true, score: 1, ranges: [] };
  if (!text) return { matched: false, score: 0, ranges: [] };
  const textLower = text.toLowerCase();
  let score = 0;
  const ranges = [];
  for (const term of terms) {
    let bestIdx = -1;
    let bestScore = -Infinity;
    for (let idx = textLower.indexOf(term); idx !== -1; idx = textLower.indexOf(term, idx + 1)) {
      const end = idx + term.length;
      const wordStart = isWordStart(text, idx);
      const wholeWord = wordStart && (end === text.length || WORD_BOUNDARY.test(text[end]));
      const s = term.length * 2 + (wordStart ? term.length : 0) + (wholeWord ? 2 : 0) - idx * 1e-3;
      if (s > bestScore) {
        bestScore = s;
        bestIdx = idx;
      }
    }
    if (bestIdx === -1) return { matched: false, score: 0, ranges: [] };
    score += bestScore;
    ranges.push([bestIdx, bestIdx + term.length]);
  }
  return { matched: true, score, ranges: mergeRanges(ranges) };
}
function startsWord(text, i) {
  if (i === 0 || !WORD_CHAR.test(text[i - 1])) return true;
  return /\p{Ll}/u.test(text[i - 1]) && /\p{Lu}/u.test(text[i]);
}
function queryTerms(query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}
function literalMatch(terms, text, { words: words2 = true } = {}) {
  const lower = text.toLowerCase();
  const found = [];
  const at = [];
  let score = 0;
  const ranges = [];
  for (const term of terms) {
    const anywhere = !WORD_CHAR.test(term[0]);
    let best = -1;
    let bestScore = -Infinity;
    for (let i = lower.indexOf(term); i !== -1; i = lower.indexOf(term, i + 1)) {
      const wordStart = anywhere || startsWord(text, i);
      if (words2 && !wordStart) continue;
      ranges.push([i, i + term.length]);
      const end = i + term.length;
      const whole = wordStart && (end === text.length || !WORD_CHAR.test(text[end]));
      const s = term.length * 2 + (wordStart ? term.length : 0) + (whole ? 2 : 0) - i * 1e-3;
      if (s > bestScore) {
        bestScore = s;
        best = i;
      }
    }
    found.push(best !== -1);
    at.push(best);
    if (best !== -1) score += bestScore;
  }
  const complete = terms.length > 0 && found.every(Boolean);
  if (complete) {
    const query = terms.join(" ");
    if (terms.length > 1) {
      let phrase = false;
      for (let p = lower.indexOf(query); p !== -1; p = lower.indexOf(query, p + 1)) {
        if (words2 && !startsWord(text, p)) continue;
        phrase = true;
        ranges.push([p, p + query.length]);
      }
      if (phrase) score *= 1.5;
      else if (at.every((a, i) => i === 0 || a > at[i - 1])) score *= 1.2;
    }
    const trimmed = lower.trim();
    if (trimmed === query) score += 15;
    else if (trimmed.startsWith(query)) score += 5;
  }
  return { found, complete, score, ranges: mergeRanges(ranges) };
}
function initialsMatch(query, text) {
  const q = query.toLowerCase().replace(/\s+/g, "");
  const none = { matched: false, score: 0, ranges: [] };
  if (!q || !text) return none;
  const lower = text.toLowerCase();
  const words2 = [];
  for (let i = 0; i < text.length; i++) {
    if (!WORD_CHAR.test(text[i]) || !startsWord(text, i)) continue;
    let end = i + 1;
    while (end < text.length && WORD_CHAR.test(text[end]) && !startsWord(text, end)) end++;
    words2.push([i, end]);
  }
  const Q = q.length;
  const W = words2.length;
  const cell = (qi, wi) => qi * (W + 1) + wi;
  const best = new Float64Array((Q + 1) * (W + 1)).fill(-Infinity);
  const piece = new Uint32Array((Q + 1) * (W + 1));
  for (let wi = 0; wi <= W; wi++) best[cell(Q, wi)] = 0;
  for (let qi = Q - 1; qi >= 0; qi--) {
    for (let wi = W - 1; wi >= 0; wi--) {
      let b = best[cell(qi, wi + 1)] - (qi > 0 ? 1 : 0.1);
      let p = 0;
      const [start, end] = words2[wi];
      for (let k = 1; qi + k <= Q && start + k <= end && lower[start + k - 1] === q[qi + k - 1]; k++) {
        const s = 3 * k - 2 + best[cell(qi + k, wi + 1)];
        if (s > b) {
          b = s;
          p = k;
        }
      }
      best[cell(qi, wi)] = b;
      piece[cell(qi, wi)] = p;
    }
  }
  const score = best[cell(0, 0)];
  if (score === -Infinity) return none;
  const ranges = [];
  for (let qi = 0, wi = 0; qi < Q; wi++) {
    const p = piece[cell(qi, wi)];
    if (!p) continue;
    ranges.push([words2[wi][0], words2[wi][0] + p]);
    qi += p;
  }
  return { matched: true, score, ranges };
}
function oneKeyword(matches) {
  let keyword;
  const rest = [];
  for (const m of matches) {
    if (m.field !== "keyword") rest.push(m);
    else if (!keyword || (m.found ?? 0) > (keyword.found ?? 0) || (m.found ?? 0) === (keyword.found ?? 0) && m.score > keyword.score) keyword = m;
  }
  if (keyword) rest.push(keyword);
  return rest.map(({ found: _, ...m }) => m).sort((a, b) => b.weighted - a.weighted);
}
function literalFields(terms, fields, words2) {
  const covered = terms.map(() => false);
  let labelComplete = false;
  const matches = [];
  for (const { field, text, weight } of fields) {
    const m = literalMatch(terms, text, { words: words2 });
    m.found.forEach((f, i) => {
      if (f) covered[i] = true;
    });
    const found = m.found.filter(Boolean).length;
    if (found === 0) continue;
    if (field === "label" && m.complete) labelComplete = true;
    matches.push({ field, text, ranges: m.ranges, score: m.score, weighted: m.score * weight, found, ...!m.complete && { partial: true } });
  }
  return { labelComplete, covered: covered.every(Boolean), matches: oneKeyword(matches) };
}
function rankMatch(query, fields) {
  const terms = queryTerms(query);
  if (terms.length === 0) return { tier: 1, matches: oneKeyword(fields.map(({ field, text, weight }) => ({ field, text, ranges: [], score: 1, weighted: weight }))) };
  const literal = fields.filter((f) => f.literal !== false);
  const words2 = literalFields(terms, literal, true);
  if (words2.labelComplete) return { tier: 1, matches: words2.matches };
  if (words2.covered) return { tier: 2, matches: words2.matches };
  const substrings = literalFields(terms, literal, false);
  if (substrings.covered) return { tier: 3, matches: substrings.matches };
  const subsequence = fields.filter((f) => f.subsequence !== false);
  for (const [tier, match] of [[4, initialsMatch], [5, fuzzyMatch]]) {
    const matches = [];
    for (const { field, text, weight } of subsequence) {
      const m = match(query, text);
      if (m.matched) matches.push({ field, text, ranges: m.ranges, score: m.score, weighted: m.score * weight });
    }
    if (matches.length) return { tier, matches: oneKeyword(matches) };
  }
  return { tier: void 0, matches: [] };
}
function mergeRanges(ranges) {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [a, b] of sorted) {
    const last = merged[merged.length - 1];
    if (last && a <= last[1]) last[1] = max(last[1], b);
    else merged.push([a, b]);
  }
  return merged;
}
function snippet(text, ranges, { radius = 40, ellipsis = "\u2026" } = {}) {
  if (ranges.length === 0) {
    if (text.length <= 2 * radius) return { text, ranges: [] };
    ranges = [[0, 0]];
  }
  const [a, b] = ranges.reduce((best, r) => r[1] - r[0] > best[1] - best[0] ? r : best);
  const isSpace = (i) => /\s/.test(text[i]);
  let start = max(0, a - radius);
  if (start > 0) {
    let k = start;
    while (k < a && !isSpace(k)) k++;
    if (k < a) {
      while (k < a && isSpace(k)) k++;
      start = k;
    }
  }
  let end = min(text.length, b + radius);
  if (end < text.length) {
    let k = end - 1;
    while (k >= b && !isSpace(k)) k--;
    if (k >= b) {
      while (k > b && isSpace(k - 1)) k--;
      end = k;
    }
  }
  const prefix = start > 0 ? ellipsis : "";
  const suffix = end < text.length ? ellipsis : "";
  const shift = prefix.length - start;
  const rebased = [];
  for (const [x, y] of ranges) {
    const lo = max(x, start);
    const hi = min(y, end);
    if (hi > lo) rebased.push([lo + shift, hi + shift]);
  }
  return { text: prefix + text.slice(start, end) + suffix, ranges: rebased };
}
function markedSnippet(html, { tag = "mark" } = {}) {
  let text = "";
  const ranges = [];
  let open = -1;
  let last = 0;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)[^>]*>|&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g)) {
    text += html.slice(last, m.index);
    last = m.index + m[0].length;
    const [raw, closing, name, entity] = m;
    if (name !== void 0) {
      if (name.toLowerCase() !== tag) continue;
      if (!closing) {
        if (open < 0) open = text.length;
      } else if (open >= 0) {
        if (text.length > open) ranges.push([open, text.length]);
        open = -1;
      }
      continue;
    }
    const code = entity[0] !== "#" ? void 0 : entity[1] === "x" || entity[1] === "X" ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
    text += code === void 0 ? ENTITIES[entity] ?? raw : code <= 1114111 ? String.fromCodePoint(code) : raw;
  }
  text += html.slice(last);
  if (open >= 0 && text.length > open) ranges.push([open, text.length]);
  return { text, ranges: mergeRanges(ranges) };
}
function termRanges(text, query) {
  const lower = text.toLowerCase();
  const ranges = [];
  for (const term of new Set(query.toLowerCase().split(/\s+/).filter(Boolean))) {
    for (let i = lower.indexOf(term); i >= 0; i = lower.indexOf(term, i + 1)) {
      if (i === 0 || !/[\p{L}\p{N}]/u.test(lower[i - 1])) ranges.push([i, i + term.length]);
    }
  }
  return mergeRanges(ranges);
}
function bindingHasPlaceholders(binding) {
  return binding.includes("\\d") || binding.includes("\\f");
}
function hasAnyPlaceholderBindings(bindings) {
  return bindings.some(bindingHasPlaceholders);
}
function parseQueryNumbers(query) {
  const trimmed = query.trim();
  if (/^\d*\.?\d+$/.test(trimmed)) {
    return {
      text: "",
      numbers: [parseFloat(trimmed)]
    };
  }
  const startMatch = trimmed.match(/^(\d*\.?\d+)\s*(.+)$/);
  if (startMatch) {
    return {
      text: startMatch[2].trim(),
      numbers: [parseFloat(startMatch[1])]
    };
  }
  const endMatch = trimmed.match(/^(.+?)\s+(\d*\.?\d+)$/);
  if (endMatch) {
    return {
      text: endMatch[1].trim(),
      numbers: [parseFloat(endMatch[2])]
    };
  }
  return { text: trimmed, numbers: [] };
}
function searchActions(query, actions, keymap, isEnabled) {
  const actionBindings = keymap ? getActionBindings(keymap) : /* @__PURE__ */ new Map();
  const results = [];
  const { text: queryText, numbers: queryNumbers } = parseQueryNumbers(query);
  for (const [id, action] of Object.entries(actions)) {
    if (isEnabled ? !isEnabled(id) : action.enabled === false) continue;
    const bindings = actionBindings.get(id) ?? [];
    const hasPlaceholders = hasAnyPlaceholderBindings(bindings);
    const effectiveQuery = queryNumbers.length > 0 && hasPlaceholders ? queryText : query;
    const isNumberOnlyQuery = queryNumbers.length > 0 && queryText === "";
    const includeForPlaceholder = isNumberOnlyQuery && hasPlaceholders;
    const groupLabel = action.actionPair?.label ?? action.actionTriplet?.label;
    const keywords = groupLabel ? [...action.keywords ?? [], groupLabel] : action.keywords ?? [];
    const rank = rankMatch(effectiveQuery, [
      { field: "label", text: action.label, weight: 3 },
      ...action.description ? [{ field: "description", text: action.description, weight: 1.5 }] : [],
      // Body text matches literally (tiers 1–3), never as scattered letters
      ...action.searchText ? [{ field: "searchText", text: action.searchText, weight: 1.5, subsequence: false }] : [],
      // A pair/triplet's group label counts as a keyword, so "Previous / Next year" finds each member
      ...keywords.map((text) => ({ field: "keyword", text, weight: 2 })),
      ...action.group ? [{ field: "group", text: action.group, weight: 1 }] : [],
      // The id mostly repeats the label: it counts only as letters (tiers 4–5)
      { field: "id", text: id, weight: 0.5, literal: false }
    ]);
    const { matches } = rank;
    const tier = rank.tier ?? 5;
    const labelMatches = matches.find((m) => m.field === "label")?.ranges ?? [];
    if (matches.length === 0 && !includeForPlaceholder) continue;
    let score = matches.reduce((sum, m) => sum + m.weighted, 0) + (action.priority ?? 0);
    if (queryNumbers.length > 0 && hasPlaceholders) {
      score += 5;
    }
    const result = {
      id,
      action,
      bindings,
      score,
      tier,
      labelMatches,
      // An empty (number-only) query trivially "matches" every field; report none
      matches: effectiveQuery ? matches.map(({ weighted: _, ...m }) => m) : [],
      mode: action.mode
    };
    if (hasPlaceholders) {
      result.hasPlaceholders = true;
      if (queryNumbers.length > 0) {
        result.captures = queryNumbers;
      }
    }
    results.push(result);
  }
  results.sort((a, b) => (a.tier ?? 5) - (b.tier ?? 5) || b.score - a.score);
  return results;
}
var max, min, SHIFTED_SYMBOLS, KEY_ALIASES; exports.DIGIT_PLACEHOLDER = void 0; exports.DIGITS_PLACEHOLDER = void 0; exports.FLOAT_PLACEHOLDER = void 0; var SHIFTED_CHARS, NO_MODIFIERS, WORD_BOUNDARY, WORD_CHAR, ENTITIES;
var init_utils = __esm({
  "src/utils.ts"() {
    ({ max, min } = Math);
    SHIFTED_SYMBOLS = /* @__PURE__ */ new Set([
      "!",
      "@",
      "#",
      "$",
      "%",
      "^",
      "&",
      "*",
      "(",
      ")",
      "_",
      "+",
      "{",
      "}",
      "|",
      ":",
      '"',
      "<",
      ">",
      "?",
      "~"
    ]);
    KEY_ALIASES = {
      "left": "arrowleft",
      "right": "arrowright",
      "up": "arrowup",
      "down": "arrowdown",
      "esc": "escape",
      "del": "delete",
      "return": "enter",
      "ins": "insert",
      "pgup": "pageup",
      "pgdn": "pagedown",
      "pgdown": "pagedown"
    };
    exports.DIGIT_PLACEHOLDER = "__DIGIT__";
    exports.DIGITS_PLACEHOLDER = "__DIGITS__";
    exports.FLOAT_PLACEHOLDER = "__FLOAT__";
    SHIFTED_CHARS = /* @__PURE__ */ new Set([
      "~",
      "!",
      "@",
      "#",
      "$",
      "%",
      "^",
      "&",
      "*",
      "(",
      ")",
      "_",
      "+",
      "{",
      "}",
      "|",
      ":",
      '"',
      "<",
      ">",
      "?"
    ]);
    NO_MODIFIERS = { ctrl: false, alt: false, shift: false, meta: false };
    WORD_BOUNDARY = /[\s\-_./:,;()[\]]/;
    WORD_CHAR = /[\p{L}\p{N}]/u;
    ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\xA0" };
  }
});

// src/omnibarNavigation.ts
function resolveHref(href) {
  return typeof href === "function" ? href() : href;
}
function opensNewContext(event) {
  return !!event && (event.shiftKey || "button" in event && event.button === 1 || (isMac() ? event.metaKey : event.ctrlKey));
}
function isModifiedLinkClick(event) {
  return event.button === 1 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}
function openHref(href, event) {
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener";
  document.body.append(link);
  const middle = !!event && "button" in event && event.button === 1;
  link.dispatchEvent(new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    view: window,
    metaKey: event?.metaKey || middle && isMac(),
    ctrlKey: event?.ctrlKey || middle && !isMac(),
    shiftKey: event?.shiftKey,
    altKey: event?.altKey
  }));
  link.remove();
}
function executionKeyEvent(event) {
  return event instanceof KeyboardEvent ? event : new KeyboardEvent("keydown", {
    key: "Enter",
    metaKey: event?.metaKey,
    ctrlKey: event?.ctrlKey,
    shiftKey: event?.shiftKey,
    altKey: event?.altKey
  });
}
var init_omnibarNavigation = __esm({
  "src/omnibarNavigation.ts"() {
    init_utils();
  }
});
function useActionsRegistry(options = {}) {
  const { storageKey } = options;
  const actionsRef = react.useRef(/* @__PURE__ */ new Map());
  const registrationsRef = react.useRef(/* @__PURE__ */ new Map());
  const seqRef = react.useRef(0);
  const [actionsVersion, setActionsVersion] = react.useState(0);
  const patchesRef = react.useRef(options.actions);
  patchesRef.current = options.actions;
  const patchesKey = JSON.stringify(options.actions ?? {});
  const patched = (id, source) => {
    const patch = patchesRef.current?.[id];
    if (patch === false) return false;
    const bindings = (patch && patch.defaultBindings) ?? source.defaultBindings;
    const resolved = bindings?.map(resolveModifiers);
    const changed = !!bindings && resolved.some((b, i) => b !== bindings[i]);
    if (!patch && !changed) return source;
    const config = Object.defineProperties({}, Object.getOwnPropertyDescriptors(source));
    return Object.assign(config, patch, changed ? { defaultBindings: resolved } : {});
  };
  const syncAction = (id) => {
    const registrations = registrationsRef.current.get(id);
    if (registrations?.length && patchesRef.current?.[id] !== false) {
      actionsRef.current.set(id, registrations[registrations.length - 1]);
    } else {
      actionsRef.current.delete(id);
    }
  };
  const appliedPatchesKeyRef = react.useRef(patchesKey);
  if (appliedPatchesKeyRef.current !== patchesKey) {
    appliedPatchesKeyRef.current = patchesKey;
    for (const [id, registrations] of registrationsRef.current) {
      for (const r of registrations) {
        const config = patched(id, r.source);
        r.config = config === false ? r.source : config;
      }
      syncAction(id);
    }
  }
  const warnedIdsRef = react.useRef(/* @__PURE__ */ new Set());
  const [overrides, setOverrides] = react.useState(() => {
    if (!storageKey || typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });
  const [removedDefaults, setRemovedDefaults] = react.useState(() => {
    if (!storageKey || typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem(`${storageKey}-removed`);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });
  const [modeCustomizations, setModeCustomizationsRaw] = react.useState(() => {
    if (!storageKey || typeof window === "undefined") return EMPTY_MODE_CUSTOMIZATIONS;
    try {
      const stored = localStorage.getItem(`${storageKey}-modes`);
      return stored ? JSON.parse(stored) : EMPTY_MODE_CUSTOMIZATIONS;
    } catch {
      return EMPTY_MODE_CUSTOMIZATIONS;
    }
  });
  const setModeCustomizations = react.useCallback((update) => {
    setModeCustomizationsRaw((prev) => {
      const next = typeof update === "function" ? update(prev) : update;
      if (storageKey && typeof window !== "undefined") {
        try {
          const key = `${storageKey}-modes`;
          const isEmpty = Object.keys(next.additions).length === 0 && Object.keys(next.removals).length === 0 && Object.keys(next.userModes).length === 0;
          if (isEmpty) {
            localStorage.removeItem(key);
          } else {
            localStorage.setItem(key, JSON.stringify(next));
          }
        } catch {
        }
      }
      return next;
    });
  }, [storageKey]);
  const getEffectiveMode = react.useCallback((actionId) => {
    for (const [modeId, actionIds] of Object.entries(modeCustomizations.removals)) {
      if (actionIds.includes(actionId)) return void 0;
    }
    for (const [modeId, actionIds] of Object.entries(modeCustomizations.additions)) {
      if (actionIds.includes(actionId)) return modeId;
    }
    for (const [modeId, config] of Object.entries(modeCustomizations.userModes)) {
      if (config.actions.includes(actionId)) return modeId;
    }
    const action = actionsRef.current.get(actionId);
    return action?.config.mode;
  }, [modeCustomizations]);
  const addActionToMode = react.useCallback((actionId, modeId) => {
    const action = actionsRef.current.get(actionId);
    const groupId = action?.config.arrowGroup?.groupId;
    const pairId = action?.config.actionPair?.pairId;
    const tripletId = action?.config.actionTriplet?.tripletId;
    const actionIds = groupId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.arrowGroup?.groupId === groupId).map(([id]) => id) : pairId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionPair?.pairId === pairId).map(([id]) => id) : tripletId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionTriplet?.tripletId === tripletId).map(([id]) => id) : [actionId];
    setModeCustomizations((prev) => {
      const next = { ...prev, additions: { ...prev.additions }, removals: { ...prev.removals }, userModes: { ...prev.userModes } };
      for (const id of actionIds) {
        const defaultMode = actionsRef.current.get(id)?.config.mode;
        for (const [mid, ids] of Object.entries(next.additions)) {
          if (mid !== modeId && ids.includes(id)) {
            next.additions[mid] = ids.filter((a) => a !== id);
            if (next.additions[mid].length === 0) delete next.additions[mid];
          }
        }
        for (const [mid, config] of Object.entries(next.userModes)) {
          if (mid !== modeId && config.actions.includes(id)) {
            next.userModes[mid] = { ...config, actions: config.actions.filter((a) => a !== id) };
          }
        }
        if (modeId === defaultMode) {
          const removals = next.removals[modeId];
          if (removals?.includes(id)) {
            next.removals[modeId] = removals.filter((a) => a !== id);
            if (next.removals[modeId].length === 0) delete next.removals[modeId];
          }
        } else if (next.userModes[modeId]) {
          if (!next.userModes[modeId].actions.includes(id)) {
            next.userModes[modeId] = { ...next.userModes[modeId], actions: [...next.userModes[modeId].actions, id] };
          }
          if (defaultMode) {
            next.removals[defaultMode] = [...next.removals[defaultMode] ?? [], id];
          }
        } else {
          if (!next.additions[modeId]?.includes(id)) {
            next.additions[modeId] = [...next.additions[modeId] ?? [], id];
          }
          if (defaultMode && defaultMode !== modeId) {
            next.removals[defaultMode] = [...next.removals[defaultMode] ?? [], id];
          }
        }
      }
      return next;
    });
  }, [setModeCustomizations]);
  const removeActionFromMode = react.useCallback((actionId, modeId) => {
    const action = actionsRef.current.get(actionId);
    const groupId = action?.config.arrowGroup?.groupId;
    const pairId = action?.config.actionPair?.pairId;
    const tripletId = action?.config.actionTriplet?.tripletId;
    const actionIds = groupId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.arrowGroup?.groupId === groupId).map(([id]) => id) : pairId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionPair?.pairId === pairId).map(([id]) => id) : tripletId ? Array.from(actionsRef.current.entries()).filter(([, a]) => a.config.actionTriplet?.tripletId === tripletId).map(([id]) => id) : [actionId];
    setModeCustomizations((prev) => {
      const next = { ...prev, additions: { ...prev.additions }, removals: { ...prev.removals }, userModes: { ...prev.userModes } };
      for (const id of actionIds) {
        const defaultMode = actionsRef.current.get(id)?.config.mode;
        if (defaultMode === modeId) {
          if (!next.removals[modeId]?.includes(id)) {
            next.removals[modeId] = [...next.removals[modeId] ?? [], id];
          }
        } else if (next.additions[modeId]?.includes(id)) {
          next.additions[modeId] = next.additions[modeId].filter((a) => a !== id);
          if (next.additions[modeId].length === 0) delete next.additions[modeId];
        } else if (next.userModes[modeId]?.actions.includes(id)) {
          next.userModes[modeId] = { ...next.userModes[modeId], actions: next.userModes[modeId].actions.filter((a) => a !== id) };
        }
      }
      return next;
    });
  }, [setModeCustomizations]);
  const isDefaultBinding = react.useCallback((key, actionId) => {
    const action = actionsRef.current.get(actionId);
    return action?.config.defaultBindings?.includes(key) ?? false;
  }, []);
  const filterRedundantOverrides = react.useCallback((overrides2) => {
    const filtered = {};
    for (const [key, actionOrActions] of Object.entries(overrides2)) {
      if (actionOrActions === "") ; else if (Array.isArray(actionOrActions)) {
        const nonDefaultActions = actionOrActions.filter((a) => !isDefaultBinding(key, a));
        if (nonDefaultActions.length > 0) {
          filtered[key] = nonDefaultActions.length === 1 ? nonDefaultActions[0] : nonDefaultActions;
        }
      } else {
        if (!isDefaultBinding(key, actionOrActions)) {
          filtered[key] = actionOrActions;
        }
      }
    }
    return filtered;
  }, [isDefaultBinding]);
  const updateOverrides = react.useCallback((update) => {
    setOverrides((prev) => {
      const newOverrides = typeof update === "function" ? update(prev) : update;
      const filteredOverrides = filterRedundantOverrides(newOverrides);
      if (storageKey && typeof window !== "undefined") {
        try {
          if (Object.keys(filteredOverrides).length === 0) {
            localStorage.removeItem(storageKey);
          } else {
            localStorage.setItem(storageKey, JSON.stringify(filteredOverrides));
          }
        } catch {
        }
      }
      return filteredOverrides;
    });
  }, [storageKey, filterRedundantOverrides]);
  const updateRemovedDefaults = react.useCallback((update) => {
    setRemovedDefaults((prev) => {
      const newRemoved = typeof update === "function" ? update(prev) : update;
      const filtered = {};
      for (const [action, keys] of Object.entries(newRemoved)) {
        if (keys.length > 0) {
          filtered[action] = keys;
        }
      }
      if (storageKey && typeof window !== "undefined") {
        try {
          const key = `${storageKey}-removed`;
          if (Object.keys(filtered).length === 0) {
            localStorage.removeItem(key);
          } else {
            localStorage.setItem(key, JSON.stringify(filtered));
          }
        } catch {
        }
      }
      return filtered;
    });
  }, [storageKey]);
  const register = react.useCallback((id, config) => {
    dbg.registry("register: %s (bindings: %o, group: %s)", id, config.defaultBindings, config.group);
    const registrations = [
      ...registrationsRef.current.get(id) ?? [],
      { config: patched(id, config) || config, source: config, registeredAt: Date.now(), seq: ++seqRef.current }
    ];
    registrationsRef.current.set(id, registrations);
    syncAction(id);
    const owners = [...new Set(registrations.map((r) => r.source.owner))];
    if (owners.length > 1 && !warnedIdsRef.current.has(id)) {
      warnedIdsRef.current.add(id);
      console.warn(`[use-kbd] action "${id}" is registered by ${owners.map(ownerName).join(" and ")}; give one of them another id`);
    }
    setActionsVersion((v) => v + 1);
  }, []);
  const findRegistration = (id, config) => {
    const registrations = registrationsRef.current.get(id);
    if (!registrations) return void 0;
    return config ? registrations.find((r) => r.source === config) : registrations[registrations.length - 1];
  };
  const unregister = react.useCallback((id, config) => {
    dbg.registry("unregister: %s", id);
    const registration = findRegistration(id, config);
    if (!registration) return;
    const rest = registrationsRef.current.get(id).filter((r) => r !== registration);
    if (rest.length) registrationsRef.current.set(id, rest);
    else registrationsRef.current.delete(id);
    syncAction(id);
    setActionsVersion((v) => v + 1);
  }, []);
  const runnable = (id) => {
    if (!actionsRef.current.has(id)) return void 0;
    const registrations = registrationsRef.current.get(id) ?? [];
    for (let i = registrations.length - 1; i >= 0; i--) {
      if (registrationEnabled(registrations[i])) return registrations[i];
    }
    return void 0;
  };
  const isActionEnabled = react.useCallback((id) => {
    if (!actionsRef.current.has(id)) return true;
    return runnable(id) !== void 0;
  }, []);
  const setActionEnabled = react.useCallback((id, enabled, config) => {
    const registration = findRegistration(id, config);
    if (registration) registration.enabled = enabled;
  }, []);
  const execute = react.useCallback((id, captures, event) => {
    const action = runnable(id);
    if (action) {
      dbg.registry("execute: %s (captures: %o)", id, captures);
      if (action.config.handler) action.config.handler(event, captures);
      else {
        const href = resolveHref(action.config.href);
        if (href) window.location.assign(href);
      }
    }
  }, []);
  const keymap = react.useMemo(() => {
    const map = {};
    const addToKey = (key, actionId) => {
      const existing = map[key];
      if (existing) {
        const existingArray = Array.isArray(existing) ? existing : [existing];
        if (!existingArray.includes(actionId)) {
          map[key] = [...existingArray, actionId];
        }
      } else {
        map[key] = actionId;
      }
    };
    const strong = [];
    const libraryDefaults = [];
    for (const [id, { config }] of actionsRef.current) {
      const removedForAction = removedDefaults[id] ?? [];
      for (const binding of config.defaultBindings ?? []) {
        if (removedForAction.includes(binding)) continue;
        (config.owner === void 0 ? strong : libraryDefaults).push({ key: binding, id });
      }
    }
    for (const [key, actionOrActions] of Object.entries(overrides)) {
      if (actionOrActions === "") continue;
      for (const id of Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]) {
        strong.push({ key, id });
      }
    }
    const yielded = libraryDefaults.filter(({ key, id }) => strong.some(
      (other) => other.id !== id && getEffectiveMode(other.id) === getEffectiveMode(id) && bindingsCollide(key, other.key)
    ));
    if (yielded.length) dbg.registry("library defaults yielding to app/user bindings: %o", yielded);
    const isDefault = (b) => actionsRef.current.get(b.id)?.config.defaultBindings?.includes(b.key) ?? false;
    for (const b of strong.filter(isDefault)) addToKey(b.key, b.id);
    for (const b of libraryDefaults) if (!yielded.includes(b)) addToKey(b.key, b.id);
    for (const b of strong.filter((b2) => !isDefault(b2))) addToKey(b.key, b.id);
    dbg.registry("keymap recomputed: %d bindings, %d actions", Object.keys(map).length, actionsRef.current.size);
    return map;
  }, [actionsVersion, patchesKey, overrides, removedDefaults, getEffectiveMode]);
  const actionRegistry = react.useMemo(() => {
    const registry = {};
    for (const [id, { config }] of actionsRef.current) {
      registry[id] = {
        label: config.label,
        get href() {
          return config.href;
        },
        description: config.description,
        group: config.group ?? config.owner,
        owner: config.owner,
        mode: config.mode,
        keywords: config.keywords,
        searchText: config.searchText,
        priority: config.priority,
        hideFromModal: config.hideFromModal,
        enabled: config.enabled,
        protected: config.protected,
        arrowGroup: config.arrowGroup,
        actionPair: config.actionPair,
        actionTriplet: config.actionTriplet,
        sortOrder: config.sortOrder
      };
    }
    return registry;
  }, [actionsVersion, patchesKey]);
  const getBindingsForAction = react.useCallback((actionId) => {
    const bindings = [];
    for (const [key, action] of Object.entries(keymap)) {
      const actions2 = Array.isArray(action) ? action : [action];
      if (actions2.includes(actionId)) {
        bindings.push(key);
      }
    }
    return bindings;
  }, [keymap]);
  const getFirstBindingForAction = react.useCallback((actionId) => {
    return getBindingsForAction(actionId)[0];
  }, [getBindingsForAction]);
  const setBinding = react.useCallback((actionId, key) => {
    dbg.registry("setBinding: %s \u2192 %s", key, actionId);
    if (isDefaultBinding(key, actionId)) {
      updateRemovedDefaults((prev) => {
        const existing = prev[actionId] ?? [];
        if (existing.includes(key)) {
          const filtered = existing.filter((k) => k !== key);
          if (filtered.length === 0) {
            const { [actionId]: _, ...rest } = prev;
            return rest;
          }
          return { ...prev, [actionId]: filtered };
        }
        return prev;
      });
    } else {
      updateOverrides((prev) => ({
        ...prev,
        [key]: actionId
      }));
    }
  }, [updateOverrides, updateRemovedDefaults, isDefaultBinding]);
  const removeBinding = react.useCallback((actionId, key) => {
    dbg.registry("removeBinding: %s from %s", key, actionId);
    const action = actionsRef.current.get(actionId);
    const isDefault = action?.config.defaultBindings?.includes(key);
    if (isDefault) {
      updateRemovedDefaults((prev) => {
        const existing = prev[actionId] ?? [];
        if (existing.includes(key)) return prev;
        return { ...prev, [actionId]: [...existing, key] };
      });
    }
    updateOverrides((prev) => {
      const boundAction = prev[key];
      if (boundAction === actionId) {
        const { [key]: _, ...rest } = prev;
        return rest;
      }
      if (Array.isArray(boundAction) && boundAction.includes(actionId)) {
        const newActions = boundAction.filter((a) => a !== actionId);
        if (newActions.length === 0) {
          const { [key]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [key]: newActions.length === 1 ? newActions[0] : newActions };
      }
      return prev;
    });
  }, [updateOverrides, updateRemovedDefaults]);
  const createUserMode = react.useCallback((id, config) => {
    setModeCustomizations((prev) => ({ ...prev, userModes: { ...prev.userModes, [id]: config } }));
  }, [setModeCustomizations]);
  const updateUserMode = react.useCallback((id, config) => {
    setModeCustomizations((prev) => {
      const existing = prev.userModes[id];
      if (!existing) return prev;
      return { ...prev, userModes: { ...prev.userModes, [id]: { ...existing, ...config } } };
    });
  }, [setModeCustomizations]);
  const deleteUserMode = react.useCallback((id) => {
    setModeCustomizations((prev) => {
      if (!prev.userModes[id]) return prev;
      const { [id]: _deleted, ...userModes } = prev.userModes;
      return { ...prev, userModes };
    });
    const activationId = `${exports.ACTION_MODE_PREFIX}${id}`;
    updateOverrides((prev) => {
      const next = {};
      for (const [key, target] of Object.entries(prev)) {
        const kept = (Array.isArray(target) ? target : [target]).filter((a) => a !== activationId);
        if (kept.length === 1) next[key] = kept[0];
        else if (kept.length > 1) next[key] = kept;
      }
      return next;
    });
  }, [setModeCustomizations, updateOverrides]);
  const resetOverrides = react.useCallback(() => {
    updateOverrides({});
    updateRemovedDefaults({});
    setModeCustomizations(EMPTY_MODE_CUSTOMIZATIONS);
  }, [updateOverrides, updateRemovedDefaults, setModeCustomizations]);
  const exportBindings = react.useCallback(() => {
    const hasModeCusts = Object.keys(modeCustomizations.additions).length > 0 || Object.keys(modeCustomizations.removals).length > 0 || Object.keys(modeCustomizations.userModes).length > 0;
    return {
      version: EXPORT_VERSION,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      origin: typeof window !== "undefined" ? window.location.origin : void 0,
      overrides,
      removedDefaults,
      ...hasModeCusts ? { modeCustomizations } : {}
    };
  }, [overrides, removedDefaults, modeCustomizations]);
  const importBindings = react.useCallback((data) => {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid import data: expected an object");
    }
    if (typeof data.overrides !== "object" || data.overrides === null) {
      throw new Error("Invalid import data: missing or invalid overrides");
    }
    if (typeof data.removedDefaults !== "object" || data.removedDefaults === null) {
      throw new Error("Invalid import data: missing or invalid removedDefaults");
    }
    for (const [key, value] of Object.entries(data.overrides)) {
      if (typeof value !== "string" && !Array.isArray(value)) {
        throw new Error(`Invalid override for key "${key}": expected string or array`);
      }
      if (Array.isArray(value) && !value.every((v) => typeof v === "string")) {
        throw new Error(`Invalid override for key "${key}": array must contain only strings`);
      }
    }
    for (const [action, keys] of Object.entries(data.removedDefaults)) {
      if (!Array.isArray(keys) || !keys.every((k) => typeof k === "string")) {
        throw new Error(`Invalid removedDefaults for action "${action}": expected array of strings`);
      }
    }
    updateOverrides(data.overrides);
    updateRemovedDefaults(data.removedDefaults);
    if (data.modeCustomizations) {
      setModeCustomizations(data.modeCustomizations);
    } else {
      setModeCustomizations(EMPTY_MODE_CUSTOMIZATIONS);
    }
  }, [updateOverrides, updateRemovedDefaults, setModeCustomizations]);
  const actions = react.useMemo(() => {
    return new Map(actionsRef.current);
  }, [actionsVersion, patchesKey]);
  const api = react.useMemo(() => ({
    register,
    unregister,
    setActionEnabled
  }), [register, unregister, setActionEnabled]);
  return react.useMemo(() => ({
    register,
    unregister,
    execute,
    isActionEnabled,
    setActionEnabled,
    api,
    actions,
    keymap,
    actionRegistry,
    getBindingsForAction,
    getFirstBindingForAction,
    overrides,
    removedDefaults,
    setBinding,
    removeBinding,
    resetOverrides,
    exportBindings,
    importBindings,
    modeCustomizations,
    setModeCustomizations,
    getEffectiveMode,
    addActionToMode,
    removeActionFromMode,
    createUserMode,
    deleteUserMode,
    updateUserMode
  }), [
    register,
    unregister,
    execute,
    isActionEnabled,
    setActionEnabled,
    api,
    actions,
    keymap,
    actionRegistry,
    getBindingsForAction,
    getFirstBindingForAction,
    overrides,
    removedDefaults,
    setBinding,
    removeBinding,
    resetOverrides,
    exportBindings,
    importBindings,
    modeCustomizations,
    setModeCustomizations,
    getEffectiveMode,
    addActionToMode,
    removeActionFromMode,
    createUserMode,
    deleteUserMode,
    updateUserMode
  ]);
}
var EXPORT_VERSION, registrationEnabled; exports.ActionsRegistryContext = void 0; var ActionsRegistryApiContext, ownerName;
var init_ActionsRegistry = __esm({
  "src/ActionsRegistry.ts"() {
    init_debug();
    init_constants();
    init_types();
    init_omnibarNavigation();
    init_utils();
    EXPORT_VERSION = "0.8.0";
    registrationEnabled = (r) => (r.enabled ?? r.config.enabled) !== false;
    exports.ActionsRegistryContext = react.createContext(null);
    ActionsRegistryApiContext = react.createContext(null);
    ownerName = (owner) => owner === void 0 ? "the app" : owner;
  }
});
function useModesRegistry() {
  const modesRef = react.useRef(/* @__PURE__ */ new Map());
  const [modesVersion, setModesVersion] = react.useState(0);
  const [activeMode, setActiveMode] = react.useState(null);
  const activeModeRef = react.useRef(null);
  activeModeRef.current = activeMode;
  const register = react.useCallback((id, config) => {
    dbg.modes("register mode: %s (%s)", id, config.label);
    modesRef.current.set(id, {
      config,
      registeredAt: Date.now()
    });
    setModesVersion((v) => v + 1);
  }, []);
  const unregister = react.useCallback((id) => {
    dbg.modes("unregister mode: %s", id);
    modesRef.current.delete(id);
    if (activeModeRef.current === id) {
      setActiveMode(null);
    }
    setModesVersion((v) => v + 1);
  }, []);
  const activateMode = react.useCallback((id) => {
    const mode = modesRef.current.get(id);
    if (!mode) return;
    dbg.modes("activate mode: %s", id);
    const prev = activeModeRef.current;
    if (prev && prev !== id) {
      const prevMode = modesRef.current.get(prev);
      prevMode?.config.onDeactivate?.();
    }
    activeModeRef.current = id;
    setActiveMode(id);
    mode.config.onActivate?.();
  }, []);
  const deactivateMode = react.useCallback(() => {
    const current = activeModeRef.current;
    if (!current) return;
    dbg.modes("deactivate mode: %s", current);
    const mode = modesRef.current.get(current);
    activeModeRef.current = null;
    setActiveMode(null);
    mode?.config.onDeactivate?.();
  }, []);
  const toggleMode = react.useCallback((id) => {
    if (activeModeRef.current === id) {
      deactivateMode();
    } else {
      activateMode(id);
    }
  }, [activateMode, deactivateMode]);
  const modes = react.useMemo(() => {
    return new Map(modesRef.current);
  }, [modesVersion]);
  return react.useMemo(() => ({
    register,
    unregister,
    modes,
    activeMode,
    activateMode,
    deactivateMode,
    toggleMode
  }), [
    register,
    unregister,
    modes,
    activeMode,
    activateMode,
    deactivateMode,
    toggleMode
  ]);
}
exports.ModesRegistryContext = void 0;
var init_ModesRegistry = __esm({
  "src/ModesRegistry.ts"() {
    init_debug();
    exports.ModesRegistryContext = react.createContext(null);
  }
});
function useOmnibarEndpointsRegistry() {
  const endpointsRef = react.useRef(/* @__PURE__ */ new Map());
  const [endpointsVersion, setEndpointsVersion] = react.useState(0);
  const register = react.useCallback((id, config) => {
    endpointsRef.current.set(id, {
      id,
      config,
      registeredAt: Date.now()
    });
    setEndpointsVersion((v) => v + 1);
  }, []);
  const unregister = react.useCallback((id) => {
    endpointsRef.current.delete(id);
    setEndpointsVersion((v) => v + 1);
  }, []);
  const queryEndpoint = react.useCallback(async (endpointId, query, pagination, signal) => {
    const ep = endpointsRef.current.get(endpointId);
    if (!ep) return null;
    if (query.length < (ep.config.minQueryLength ?? 2)) return null;
    try {
      const response = await ep.config.fetch(query, signal, pagination);
      const entriesWithGroup = response.entries.map((entry) => ({
        ...entry,
        group: entry.group ?? ep.config.group
      }));
      return {
        endpointId: ep.id,
        entries: entriesWithGroup,
        total: response.total,
        hasMore: response.hasMore
      };
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return { endpointId: ep.id, entries: [] };
      }
      return {
        endpointId: ep.id,
        entries: [],
        error: error instanceof Error ? error : new Error(String(error))
      };
    }
  }, []);
  const queryAll = react.useCallback(async (query, signal) => {
    const endpoints2 = Array.from(endpointsRef.current.values());
    const filteredByMinQuery = endpoints2.filter((ep) => {
      const minLen = ep.config.minQueryLength ?? 2;
      return query.length >= minLen;
    });
    const promises = filteredByMinQuery.map(async (ep) => {
      const pageSize = ep.config.pageSize ?? 10;
      const result = await queryEndpoint(ep.id, query, { offset: 0, limit: pageSize }, signal);
      return result ?? { endpointId: ep.id, entries: [] };
    });
    return Promise.all(promises);
  }, [queryEndpoint]);
  const endpoints = react.useMemo(() => {
    return new Map(endpointsRef.current);
  }, [endpointsVersion]);
  return react.useMemo(() => ({
    register,
    unregister,
    endpoints,
    queryAll,
    queryEndpoint
  }), [register, unregister, endpoints, queryAll, queryEndpoint]);
}
exports.OmnibarEndpointsRegistryContext = void 0;
var init_OmnibarEndpointsRegistry = __esm({
  "src/OmnibarEndpointsRegistry.ts"() {
    exports.OmnibarEndpointsRegistryContext = react.createContext(null);
  }
});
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
    sequenceTimeout = exports.DEFAULT_SEQUENCE_TIMEOUT,
    onTimeout = "submit",
    onSequenceStart,
    onSequenceProgress,
    onSequenceCancel,
    isActionEnabled
  } = options;
  const [pendingKeys, setPendingKeys] = react.useState([]);
  const [isAwaitingSequence, setIsAwaitingSequence] = react.useState(false);
  const [timeoutStartedAt, setTimeoutStartedAt] = react.useState(null);
  const handlersRef = react.useRef(handlers);
  handlersRef.current = handlers;
  const isActionEnabledRef = react.useRef(isActionEnabled);
  isActionEnabledRef.current = isActionEnabled;
  const keymapRef = react.useRef(keymap);
  keymapRef.current = keymap;
  const timeoutRef = react.useRef(null);
  const pendingKeysRef = react.useRef([]);
  pendingKeysRef.current = pendingKeys;
  const matchStatesRef = react.useRef(/* @__PURE__ */ new Map());
  const parsedKeymapRef = react.useRef([]);
  react.useEffect(() => {
    parsedKeymapRef.current = Object.entries(keymap).map(([key, actionOrActions]) => ({
      key,
      sequence: parseHotkeyString(key),
      keySeq: parseKeySeq(key),
      actions: Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]
    }));
  }, [keymap]);
  const actionEnabled = react.useCallback((id) => {
    const fn = isActionEnabledRef.current;
    return fn ? fn(id) : true;
  }, []);
  const entryHasEnabledAction = react.useCallback((entry) => {
    const fn = isActionEnabledRef.current;
    if (!fn) return true;
    return entry.actions.some(fn);
  }, []);
  const clearPending = react.useCallback(() => {
    setPendingKeys((prev) => prev.length === 0 ? prev : []);
    setIsAwaitingSequence((prev) => prev ? false : prev);
    setTimeoutStartedAt((prev) => prev === null ? prev : null);
    matchStatesRef.current.clear();
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);
  const cancelSequence = react.useCallback(() => {
    clearPending();
    onSequenceCancel?.();
  }, [clearPending, onSequenceCancel]);
  const tryExecute = react.useCallback((sequence, e, captures) => {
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
  const tryExecuteKeySeq = react.useCallback((matchKey, captures, e) => {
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
  const hasPotentialMatch = react.useCallback((sequence) => {
    for (const entry of parsedKeymapRef.current) {
      if (!entryHasEnabledAction(entry)) continue;
      if (isPartialMatch(sequence, entry.sequence) || sequencesMatch(sequence, entry.sequence)) {
        return true;
      }
    }
    return false;
  }, [entryHasEnabledAction]);
  const hasSequenceExtension = react.useCallback((sequence) => {
    for (const entry of parsedKeymapRef.current) {
      if (!entryHasEnabledAction(entry)) continue;
      if (entry.sequence.length > sequence.length && isPartialMatch(sequence, entry.sequence)) {
        return true;
      }
    }
    return false;
  }, [entryHasEnabledAction]);
  react.useEffect(() => {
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
var init_useHotkeys = __esm({
  "src/useHotkeys.ts"() {
    init_constants();
    init_debug();
    init_utils();
  }
});
function useAction(id, config) {
  const registry = react.useContext(ActionsRegistryApiContext);
  if (!registry && config.owner === void 0) {
    throw new Error("useAction must be used within a HotkeysProvider");
  }
  const registryRef = react.useRef(registry);
  registryRef.current = registry;
  const configRef = react.useRef(config);
  configRef.current = config;
  const enabledRef = react.useRef(config.enabled ?? true);
  enabledRef.current = config.enabled ?? true;
  const registeredRef = react.useRef();
  react.useEffect(() => {
    if (!registryRef.current) return;
    const registered2 = {
      ...config,
      get href() {
        return configRef.current.href;
      },
      handler: (e, captures) => {
        if (enabledRef.current) {
          const current = configRef.current;
          if (current.handler) current.handler(e, captures);
          else {
            const href = resolveHref(current.href);
            if (href) window.location.assign(href);
          }
        }
      }
    };
    registeredRef.current = registered2;
    const registry2 = registryRef.current;
    registry2.register(id, registered2);
    return () => {
      registry2.unregister(id, registered2);
    };
  }, [
    id,
    config.label,
    config.description,
    config.searchText,
    config.group,
    config.owner,
    config.mode,
    // Compare bindings by value
    JSON.stringify(config.defaultBindings),
    JSON.stringify(config.keywords),
    config.priority,
    config.hideFromModal,
    config.protected,
    JSON.stringify(config.arrowGroup),
    JSON.stringify(config.actionPair),
    JSON.stringify(config.actionTriplet),
    config.sortOrder
  ]);
  react.useEffect(() => {
    registryRef.current?.setActionEnabled(id, config.enabled ?? true, registeredRef.current);
  }, [id, config.enabled]);
}
function useActions(actions) {
  const registry = react.useContext(ActionsRegistryApiContext);
  if (!registry && Object.values(actions).some((c) => c.owner === void 0)) {
    throw new Error("useActions must be used within a HotkeysProvider");
  }
  const registryRef = react.useRef(registry);
  registryRef.current = registry;
  const configsRef = react.useRef(actions);
  configsRef.current = actions;
  const enabledRef = react.useRef({});
  for (const [id, config] of Object.entries(actions)) {
    enabledRef.current[id] = config.enabled ?? true;
  }
  const registeredRef = react.useRef({});
  react.useEffect(() => {
    const registry2 = registryRef.current;
    if (!registry2) return;
    const registered2 = {};
    for (const [id, config] of Object.entries(actions)) {
      registered2[id] = {
        ...config,
        get href() {
          return configsRef.current[id]?.href;
        },
        handler: (e, captures) => {
          if (enabledRef.current[id]) {
            const current = configsRef.current[id];
            if (current?.handler) current.handler(e, captures);
            else {
              const href = resolveHref(current?.href);
              if (href) window.location.assign(href);
            }
          }
        }
      };
      registry2.register(id, registered2[id]);
    }
    registeredRef.current = registered2;
    return () => {
      for (const [id, config] of Object.entries(registered2)) {
        registry2.unregister(id, config);
      }
    };
  }, [
    // Re-register if action set changes
    JSON.stringify(
      Object.entries(actions).map(([id, c]) => [
        id,
        c.label,
        c.description,
        c.searchText,
        c.group,
        c.owner,
        c.mode,
        c.defaultBindings,
        c.keywords,
        c.priority,
        c.hideFromModal,
        c.protected,
        c.arrowGroup,
        c.actionPair,
        c.actionTriplet,
        c.sortOrder
      ])
    )
  ]);
  const enabledKey = JSON.stringify(
    Object.entries(actions).map(([id, c]) => [id, c.enabled ?? true])
  );
  react.useEffect(() => {
    for (const [id, config] of Object.entries(actions)) {
      registryRef.current?.setActionEnabled(id, config.enabled ?? true, registeredRef.current[id]);
    }
  }, [enabledKey]);
}
var init_useAction = __esm({
  "src/useAction.ts"() {
    init_ActionsRegistry();
    init_omnibarNavigation();
  }
});
function useMode(id, config) {
  const registry = react.useContext(exports.ModesRegistryContext);
  if (!registry) {
    throw new Error("useMode must be used within a HotkeysProvider");
  }
  const registryRef = react.useRef(registry);
  registryRef.current = registry;
  const configRef = react.useRef(config);
  configRef.current = config;
  react.useEffect(() => {
    registryRef.current.register(id, config);
    return () => {
      registryRef.current.unregister(id);
    };
  }, [
    id,
    config.label,
    config.color,
    JSON.stringify(config.defaultBindings),
    config.toggle,
    config.escapeExits,
    config.passthrough
  ]);
  const toggle = config.toggle !== false;
  const activationHandler = react.useCallback(() => {
    if (toggle) {
      registryRef.current.toggleMode(id);
    } else {
      registryRef.current.activateMode(id);
    }
  }, [id, toggle]);
  useAction(`${exports.ACTION_MODE_PREFIX}${id}`, {
    label: `${config.label} mode`,
    group: "Modes",
    defaultBindings: config.defaultBindings ?? [],
    handler: activationHandler,
    hideFromModal: true
  });
  const active = registry.activeMode === id;
  const activate = react.useCallback(() => {
    registryRef.current.activateMode(id);
  }, [id]);
  const deactivate = react.useCallback(() => {
    registryRef.current.deactivateMode();
  }, []);
  const toggleFn = react.useCallback(() => {
    registryRef.current.toggleMode(id);
  }, [id]);
  return react.useMemo(() => ({
    id,
    active,
    label: config.label,
    color: config.color,
    activate,
    deactivate,
    toggle: toggleFn
  }), [id, active, config.label, config.color, activate, deactivate, toggleFn]);
}
var init_useMode = __esm({
  "src/useMode.ts"() {
    init_constants();
    init_ModesRegistry();
    init_useAction();
  }
});
function useOmnibarEndpoint(id, config) {
  const registry = react.useContext(exports.OmnibarEndpointsRegistryContext);
  if (!registry) {
    throw new Error("useOmnibarEndpoint must be used within a HotkeysProvider");
  }
  const registryRef = react.useRef(registry);
  registryRef.current = registry;
  const isSync = "filter" in config && config.filter !== void 0;
  const fetchFn = isSync ? void 0 : config.fetch;
  const filterFn = isSync ? config.filter : void 0;
  const fetchRef = react.useRef(fetchFn);
  fetchRef.current = fetchFn;
  const filterRef = react.useRef(filterFn);
  filterRef.current = filterFn;
  const isSyncRef = react.useRef(isSync);
  isSyncRef.current = isSync;
  const enabledRef = react.useRef(config.enabled ?? true);
  enabledRef.current = config.enabled ?? true;
  react.useEffect(() => {
    const asyncConfig = {
      group: config.group,
      priority: config.priority,
      minQueryLength: config.minQueryLength,
      enabled: config.enabled,
      pageSize: config.pageSize,
      pagination: config.pagination,
      sort: config.sort,
      isSync: isSyncRef.current,
      // Track sync endpoints to skip debouncing
      fetch: async (query, signal, pagination) => {
        if (!enabledRef.current) return { entries: [] };
        if (isSyncRef.current && filterRef.current) {
          return filterRef.current(query, pagination);
        }
        return fetchRef.current(query, signal, pagination);
      }
    };
    registryRef.current.register(id, asyncConfig);
    return () => {
      registryRef.current.unregister(id);
    };
  }, [
    id,
    config.group,
    config.priority,
    config.minQueryLength,
    config.pageSize,
    config.pagination,
    config.sort
    // Note: we use refs for fetch/filter and enabled, so they don't cause re-registration
  ]);
}
var init_useOmnibarEndpoint = __esm({
  "src/useOmnibarEndpoint.ts"() {
    init_OmnibarEndpointsRegistry();
  }
});
function getReflectionHandle() {
  const handle = globalThis[HANDLE_KEY];
  return handle?.version === 1 ? handle : void 0;
}
function reflect(handle) {
  const present = (params) => [
    ...params.filter((p) => p.state !== "absent"),
    ...params.filter((p) => p.state === "absent")
  ];
  const hash = handle.reflectParams({ strategy: "hash" });
  const unknown = (strategy) => handle.reflectUnknown({ strategy }).map((u) => ({ ...u, strategy }));
  return {
    query: present(handle.reflectParams({ strategy: "query" })),
    hash: present(hash),
    unknown: [...unknown("query"), ...hash.length ? unknown("hash") : []]
  };
}
function useReflection(handle) {
  const [reflection, setReflection] = react.useState(() => reflect(handle));
  react.useEffect(() => {
    setReflection(reflect(handle));
    return handle.onReflectionChange(() => setReflection(reflect(handle)));
  }, [handle]);
  return reflection;
}
function assignment(key, raw, multi) {
  return multi ? raw.split(",").map((v) => `${key}=${v}`).join("&") : `${key}=${raw}`;
}
function formatValue(value) {
  if (value === void 0 || value === null) return "not set";
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join(", ") : "none";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function valueText(p) {
  if (p.state === "absent") {
    if (p.defaultRaw !== void 0 && p.defaultRaw !== "") return `default: ${p.defaultLabel ? `${p.defaultRaw} \xB7 ${p.defaultLabel}` : p.defaultRaw}`;
    return p.value === void 0 || p.value === null || p.value === "" ? "not set" : `default: ${formatValue(p.value)}`;
  }
  if (p.valueLabels) return p.raw.split(",").map((v, i) => p.valueLabels[i] ?? v).join(", ");
  return p.valueLabel;
}
function conflictText({ key, owners }, strategy) {
  return `${strategy === "hash" ? "#" : "?"}${key}= is read by ${owners.map(ownerName2).join(" and ")}, which share its value`;
}
function CopyButton({ text }) {
  const [copied, setCopied] = react.useState(false);
  react.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);
  return /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      className: "kbd-url-param-copy",
      title: `Copy ${text}`,
      onClick: () => {
        void navigator.clipboard?.writeText(text).then(() => setCopied(true));
      },
      children: copied ? "Copied" : "Copy"
    }
  );
}
function ParamRow({ param: p, focused }) {
  const ref = react.useRef(null);
  react.useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "nearest" });
  }, [focused]);
  const value = p.raw === void 0 ? p.key : assignment(p.key, p.raw, p.multi);
  const text = valueText(p);
  const description = descriptionNode(p.description);
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { ref, className: "kbd-url-param", "data-key": p.key, "data-state": p.state, "data-focused": focused || void 0, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-url-param-head", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-url-param-label", children: p.label ?? p.key }),
      /* @__PURE__ */ jsxRuntime.jsx("code", { className: "kbd-url-param-value", children: value }),
      text !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-url-param-value-label", children: text }),
      (p.state === "stale" || p.state === "malformed") && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-url-param-canonical", title: "What this value normalizes to", children: p.canonical === void 0 ? "default" : assignment(p.key, p.canonical, p.multi) }),
      p.raw !== void 0 && /* @__PURE__ */ jsxRuntime.jsx(CopyButton, { text: value })
    ] }),
    description !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-url-param-description", children: description }),
    p.conflicts?.map((c) => /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-url-param-conflict", children: conflictText(c, p.strategy) }, c.key))
  ] });
}
function UnknownRow({ param: u, focused }) {
  const value = `${u.strategy === "hash" ? "#" : ""}${u.key}=${u.raw}`;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-url-param", "data-key": u.key, "data-state": "unknown", "data-focused": focused || void 0, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-url-param-head", children: [
    /* @__PURE__ */ jsxRuntime.jsx("code", { className: "kbd-url-param-value", children: value }),
    /* @__PURE__ */ jsxRuntime.jsx(CopyButton, { text: `${u.key}=${u.raw}` })
  ] }) });
}
function byOwner(params) {
  const groups = /* @__PURE__ */ new Map([[void 0, []]]);
  for (const p of params) {
    const group = groups.get(p.owner) ?? [];
    group.push(p);
    groups.set(p.owner, group);
  }
  const [app, ...libraries] = [...groups];
  return [app, ...libraries.sort(([a], [b]) => a.localeCompare(b))];
}
function UrlParamsModal({ handle, focusKey, onClose }) {
  const { query, hash, unknown } = useReflection(handle);
  const modalRef = react.useRef(null);
  react.useEffect(() => {
    modalRef.current?.focus();
  }, []);
  useHotkeys({ escape: "close" }, { close: onClose });
  const onBackdrop = react.useCallback((e) => {
    if (e.target === e.currentTarget) onClose();
  }, [onClose]);
  const rows = (params) => params.map((p) => /* @__PURE__ */ jsxRuntime.jsx(ParamRow, { param: p, focused: p.key === focusKey }, p.key));
  const groups = [
    ...byOwner(query).map(([owner, params]) => [owner === void 0 ? "Parameters" : `${owner} parameters`, rows(params)]),
    ...byOwner(hash).map(([owner, params]) => [owner === void 0 ? "Hash parameters" : `${owner} hash parameters`, rows(params)]),
    ["Unrecognized", unknown.map((u) => /* @__PURE__ */ jsxRuntime.jsx(UnknownRow, { param: u, focused: u.key === focusKey }, `${u.strategy}:${u.key}`))]
  ];
  const shown = groups.filter(([, rows2]) => rows2.length);
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-backdrop", onClick: onBackdrop, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: modalRef, className: "kbd-modal kbd-url-params", role: "dialog", "aria-modal": "true", "aria-label": "URL parameters", tabIndex: -1, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modal-header", children: [
      /* @__PURE__ */ jsxRuntime.jsx("h2", { className: "kbd-modal-title", children: "URL parameters" }),
      /* @__PURE__ */ jsxRuntime.jsx("button", { className: "kbd-modal-close", onClick: onClose, "aria-label": "Close", children: "\xD7" })
    ] }),
    shown.length ? shown.map(([title, rows2]) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-group", children: [
      /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "kbd-group-title", children: title }),
      rows2
    ] }, title)) : /* @__PURE__ */ jsxRuntime.jsx("p", { className: "kbd-hint", children: "This page reads no URL parameters." })
  ] }) });
}
function wordPrefixMatch(query, texts) {
  const haystack = texts.flatMap((t) => t ? words(t) : []);
  const terms = words(query);
  return terms.length > 0 && terms.every((term) => haystack.some((w) => w.startsWith(term)));
}
function searchReflection(query, { query: q, hash, unknown }, open) {
  const entries = [];
  for (const p of [...q, ...hash]) {
    const description = typeof p.description === "string" ? p.description : void 0;
    const valueLabels = Object.values(p.values ?? {});
    if (!wordPrefixMatch(query, [p.key, p.label, p.raw, description, p.owner, ...valueLabels])) continue;
    const value = p.raw === void 0 ? p.key : assignment(p.key, p.raw, p.multi);
    const text = valueText(p);
    const label = `${p.label ? `${p.label}: ` : ""}${value}${text === void 0 ? "" : ` (${text})`}`;
    entries.push({
      id: `${p.strategy}:${p.key}`,
      label,
      description,
      keywords: [p.key, ...p.owner ? [p.owner] : [], ...valueLabels],
      handler: () => open(p.key)
    });
  }
  for (const u of unknown) {
    if (!wordPrefixMatch(query, [u.key, u.raw])) continue;
    entries.push({
      id: `unknown:${u.strategy}:${u.key}`,
      label: `${u.key}=${u.raw}`,
      description: "Unrecognized",
      keywords: [u.key],
      handler: () => open(u.key)
    });
  }
  return entries;
}
function UrlParamsRegistration({ handle }) {
  const ctx = useMaybeHotkeysContext();
  const [open, setOpen] = react.useState(null);
  const close = react.useCallback(() => setOpen(null), []);
  useAction(exports.ACTION_URL_PARAMS, {
    label: "URL parameters",
    group: ctx?.builtinGroup ?? exports.DEFAULT_BUILTIN_GROUP,
    keywords: ["url", "params", "parameters", "query", "querystring", "link", "address"],
    sortOrder: 3,
    handler: react.useCallback(() => setOpen((prev) => prev ? null : {}), [])
  });
  const filter = react.useCallback((query) => {
    const entries = searchReflection(query, reflect(handle), (focusKey) => setOpen({ focusKey }));
    return { entries, total: entries.length };
  }, [handle]);
  useOmnibarEndpoint(exports.ACTION_URL_PARAMS, react.useMemo(() => ({
    group: "URL parameters",
    minQueryLength: 1,
    pageSize: 20,
    filter
  }), [filter]));
  return open ? /* @__PURE__ */ jsxRuntime.jsx(UrlParamsModal, { handle, focusKey: open.focusKey, onClose: close }) : null;
}
function UrlParamsBuiltin() {
  const ctx = useMaybeHotkeysContext();
  const [handle, setHandle] = react.useState(getReflectionHandle);
  const isOmnibarOpen = ctx?.isOmnibarOpen;
  const isModalOpen = ctx?.isModalOpen;
  react.useEffect(() => {
    if (!handle) setHandle(getReflectionHandle());
  }, [handle, isOmnibarOpen, isModalOpen]);
  return handle ? /* @__PURE__ */ jsxRuntime.jsx(UrlParamsRegistration, { handle }) : null;
}
var HANDLE_KEY, ownerName2, descriptionNode, words;
var init_UrlParams = __esm({
  "src/UrlParams.tsx"() {
    init_constants();
    init_HotkeysProvider();
    init_useAction();
    init_useHotkeys();
    init_useOmnibarEndpoint();
    HANDLE_KEY = Symbol.for("use-prms.reflection");
    ownerName2 = (owner) => owner == null ? "the app" : owner;
    descriptionNode = (d) => typeof d === "string" || typeof d === "number" || react.isValidElement(d) ? d : void 0;
    words = (s) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }
});
function withoutModalKeys(keymap) {
  return Object.fromEntries(Object.entries(keymap).filter(([binding]) => {
    const [first] = parseHotkeyString(binding);
    if (!first || !MODAL_KEYS.has(first.key)) return true;
    const { ctrl, alt, meta, shift } = first.modifiers;
    return ctrl || alt || meta || shift && first.key !== "space";
  }));
}
function HotkeysProvider({
  config: configProp = {},
  children
}) {
  const config = react.useMemo(() => ({
    ...DEFAULT_CONFIG,
    ...configProp
  }), [configProp]);
  const registry = useActionsRegistry({ storageKey: config.storageKey, actions: config.actions });
  const modesRegistry = useModesRegistry();
  const endpointsRegistry = useOmnibarEndpointsRegistry();
  const [isEnabled, setIsEnabled] = react.useState(true);
  react.useEffect(() => {
    if (typeof window === "undefined") return;
    const checkEnabled = () => {
      if (config.minViewportWidth !== false) {
        if (window.innerWidth < config.minViewportWidth) {
          setIsEnabled(false);
          return;
        }
      }
      if (!config.enableOnTouch) {
        const hasHover = window.matchMedia("(hover: hover)").matches;
        if (!hasHover) {
          setIsEnabled(false);
          return;
        }
      }
      setIsEnabled(true);
    };
    checkEnabled();
    window.addEventListener("resize", checkEnabled);
    return () => window.removeEventListener("resize", checkEnabled);
  }, [config.minViewportWidth, config.enableOnTouch]);
  const modalStorageKey = `${config.storageKey}-modal-open`;
  const [isModalOpen, setIsModalOpen] = react.useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem(modalStorageKey) === "true";
  });
  react.useEffect(() => {
    sessionStorage.setItem(modalStorageKey, String(isModalOpen));
  }, [modalStorageKey, isModalOpen]);
  const openModal = react.useCallback(() => setIsModalOpen(true), []);
  const closeModal = react.useCallback(() => setIsModalOpen(false), []);
  const toggleModal = react.useCallback(() => setIsModalOpen((prev) => !prev), []);
  const [isOmnibarOpen, setIsOmnibarOpen] = react.useState(false);
  const openOmnibar = react.useCallback(() => setIsOmnibarOpen(true), []);
  const closeOmnibar = react.useCallback(() => setIsOmnibarOpen(false), []);
  const toggleOmnibar = react.useCallback(() => setIsOmnibarOpen((prev) => !prev), []);
  const [inlineOmnibars, setInlineOmnibars] = react.useState(0);
  const registerInlineOmnibar = react.useCallback(() => {
    setInlineOmnibars((n) => n + 1);
    return () => setInlineOmnibars((n) => n - 1);
  }, []);
  const [isLookupOpen, setIsLookupOpen] = react.useState(false);
  const [lookupInitialKeys, setLookupInitialKeys] = react.useState([]);
  const openLookup = react.useCallback((initialKeys) => {
    setLookupInitialKeys(initialKeys ?? []);
    setIsLookupOpen(true);
  }, []);
  const closeLookup = react.useCallback(() => setIsLookupOpen(false), []);
  const toggleLookup = react.useCallback(() => setIsLookupOpen((prev) => !prev), []);
  const activeModal = isModalOpen ? "shortcuts" : isOmnibarOpen && !inlineOmnibars ? "omnibar" : isLookupOpen ? "lookup" : null;
  const closedByPopstateRef = react.useRef(false);
  const prevActiveModalRef = react.useRef(null);
  const isTouchDevice = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;
  react.useEffect(() => {
    if (typeof window === "undefined" || !isTouchDevice) return;
    const stateKey = "kbdActiveModal";
    const prevModal = prevActiveModalRef.current;
    prevActiveModalRef.current = activeModal;
    if (!activeModal) {
      if (prevModal && !closedByPopstateRef.current && window.history.state?.[stateKey]) {
        const { [stateKey]: _, ...cleanState } = window.history.state;
        window.history.replaceState(cleanState, "");
      }
      closedByPopstateRef.current = false;
      return;
    }
    const currentState = window.history.state;
    if (!currentState?.[stateKey]) {
      window.history.pushState({ ...currentState, [stateKey]: activeModal }, "");
    } else if (currentState[stateKey] !== activeModal) {
      window.history.replaceState({ ...currentState, [stateKey]: activeModal }, "");
    }
    const handlePopstate = () => {
      if (window.history.state?.[stateKey]) {
        return;
      }
      closedByPopstateRef.current = true;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (isModalOpen) setIsModalOpen(false);
      if (isOmnibarOpen) setIsOmnibarOpen(false);
      if (isLookupOpen) setIsLookupOpen(false);
    };
    window.addEventListener("popstate", handlePopstate);
    return () => {
      window.removeEventListener("popstate", handlePopstate);
    };
  }, [activeModal, isModalOpen, isOmnibarOpen, isLookupOpen]);
  const [isEditingBinding, setIsEditingBinding] = react.useState(false);
  const recentsStorageKey = `${config.storageKey}-recents`;
  const MAX_RECENTS = 5;
  const [recentActionIds, setRecentActionIds] = react.useState(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem(recentsStorageKey);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const trackRecentAction = react.useCallback((actionId) => {
    setRecentActionIds((prev) => {
      const filtered = prev.filter((id) => id !== actionId);
      const updated = [actionId, ...filtered].slice(0, MAX_RECENTS);
      try {
        localStorage.setItem(recentsStorageKey, JSON.stringify(updated));
      } catch {
      }
      return updated;
    });
  }, [recentsStorageKey]);
  const keymap = registry.keymap;
  const conflicts = react.useMemo(() => findConflicts(keymap, registry.getEffectiveMode), [keymap, registry.getEffectiveMode]);
  const hasConflicts2 = conflicts.size > 0;
  const { activeMode } = modesRegistry;
  const effectiveKeymap = react.useMemo(() => {
    const activeModeConfig = activeMode ? modesRegistry.modes.get(activeMode)?.config : null;
    let baseKeymap = keymap;
    if (config.disableConflicts && conflicts.size > 0) {
      baseKeymap = {};
      for (const [key, action] of Object.entries(keymap)) {
        if (!conflicts.has(key)) {
          baseKeymap[key] = action;
        }
      }
    }
    if (modesRegistry.modes.size === 0) return baseKeymap;
    const result = {};
    for (const [key, actionOrActions] of Object.entries(baseKeymap)) {
      const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];
      const filtered = actions.filter((id) => {
        const actionMode = registry.getEffectiveMode(id);
        if (!actionMode) return true;
        if (actionMode === activeMode) return true;
        if (id.startsWith(exports.ACTION_MODE_PREFIX)) return true;
        return false;
      });
      if (filtered.length === 0) continue;
      if (activeMode && activeModeConfig?.passthrough !== false) {
        const modeActions = filtered.filter((id) => registry.getEffectiveMode(id) === activeMode);
        if (modeActions.length > 0) {
          result[key] = modeActions.length === 1 ? modeActions[0] : modeActions;
          continue;
        }
      }
      result[key] = filtered.length === 1 ? filtered[0] : filtered;
    }
    if (activeMode && activeModeConfig?.escapeExits !== false) {
      result["escape"] = "__mode:exit";
    }
    dbg.modes("effective keymap: %d bindings (active mode: %s)", Object.keys(result).length, activeMode ?? "none");
    return result;
  }, [keymap, activeMode, modesRegistry.modes, registry.actions, conflicts, config.disableConflicts]);
  const handlers = react.useMemo(() => {
    const map = {};
    for (const id of registry.actions.keys()) {
      map[id] = (e, captures) => registry.execute(id, captures, e);
    }
    if (activeMode) {
      map["__mode:exit"] = () => {
        modesRegistry.deactivateMode();
      };
    }
    return map;
  }, [registry.actions, activeMode, modesRegistry]);
  const hotkeysKeymap = react.useMemo(
    () => isModalOpen ? withoutModalKeys(effectiveKeymap) : effectiveKeymap,
    [isModalOpen, effectiveKeymap]
  );
  const hotkeysEnabled = isEnabled && !isEditingBinding && !isOmnibarOpen && !isLookupOpen;
  dbg.modes("hotkeys %s (editing=%s, omnibar=%s, lookup=%s)", hotkeysEnabled ? "enabled" : "disabled", isEditingBinding, isOmnibarOpen, isLookupOpen);
  const {
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    timeoutStartedAt: sequenceTimeoutStartedAt,
    sequenceTimeout
  } = useHotkeys(hotkeysKeymap, handlers, {
    enabled: hotkeysEnabled,
    sequenceTimeout: config.sequenceTimeout,
    isActionEnabled: registry.isActionEnabled
  });
  react.useEffect(() => {
    if (isAwaitingSequence && isModalOpen) {
      closeModal();
    }
  }, [isAwaitingSequence, isModalOpen, closeModal]);
  const searchActionsHelper = react.useCallback(
    (query) => searchActions(query, registry.actionRegistry, keymap, registry.isActionEnabled),
    [registry.actionRegistry, registry.isActionEnabled, keymap]
  );
  const getCompletions = react.useCallback(
    (pending) => getSequenceCompletions(pending, keymap, registry.actionRegistry, registry.isActionEnabled),
    [keymap, registry.actionRegistry, registry.isActionEnabled]
  );
  const executeAction = react.useCallback((id, captures, event) => {
    const actionMode = registry.getEffectiveMode(id);
    if (actionMode && modesRegistry.activeMode !== actionMode) {
      modesRegistry.activateMode(actionMode);
    }
    registry.execute(id, captures, event);
    trackRecentAction(id);
  }, [registry, trackRecentAction, modesRegistry]);
  const value = react.useMemo(() => ({
    storageKey: config.storageKey,
    builtinGroup: config.builtinGroup,
    preload: config.preload,
    registry,
    endpointsRegistry,
    isEnabled,
    isModalOpen,
    openModal,
    closeModal,
    toggleModal,
    isOmnibarOpen,
    openOmnibar,
    closeOmnibar,
    toggleOmnibar,
    registerInlineOmnibar,
    isLookupOpen,
    lookupInitialKeys,
    openLookup,
    closeLookup,
    toggleLookup,
    isEditingBinding,
    setIsEditingBinding,
    executeAction,
    recentActionIds,
    conflicts,
    hasConflicts: hasConflicts2,
    searchActions: searchActionsHelper,
    getCompletions,
    activeMode: modesRegistry.activeMode,
    modes: modesRegistry.modes,
    modesRegistry,
    activateMode: modesRegistry.activateMode,
    deactivateMode: modesRegistry.deactivateMode
  }), [
    config.storageKey,
    config.builtinGroup,
    config.preload,
    registry,
    endpointsRegistry,
    isEnabled,
    isModalOpen,
    openModal,
    closeModal,
    toggleModal,
    isOmnibarOpen,
    openOmnibar,
    closeOmnibar,
    toggleOmnibar,
    registerInlineOmnibar,
    isLookupOpen,
    lookupInitialKeys,
    openLookup,
    closeLookup,
    toggleLookup,
    isEditingBinding,
    executeAction,
    recentActionIds,
    conflicts,
    hasConflicts2,
    searchActionsHelper,
    getCompletions,
    modesRegistry
  ]);
  const sequenceState = react.useMemo(() => ({
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    sequenceTimeoutStartedAt,
    sequenceTimeout
  }), [pendingKeys, isAwaitingSequence, cancelSequence, sequenceTimeoutStartedAt, sequenceTimeout]);
  return /* @__PURE__ */ jsxRuntime.jsx(exports.ActionsRegistryContext.Provider, { value: registry, children: /* @__PURE__ */ jsxRuntime.jsx(ActionsRegistryApiContext.Provider, { value: registry.api, children: /* @__PURE__ */ jsxRuntime.jsx(exports.ModesRegistryContext.Provider, { value: modesRegistry, children: /* @__PURE__ */ jsxRuntime.jsx(exports.OmnibarEndpointsRegistryContext.Provider, { value: endpointsRegistry, children: /* @__PURE__ */ jsxRuntime.jsx(HotkeysContext.Provider, { value, children: /* @__PURE__ */ jsxRuntime.jsxs(SequenceStateContext.Provider, { value: sequenceState, children: [
    Object.entries(registry.modeCustomizations.userModes).map(([id, config2]) => /* @__PURE__ */ jsxRuntime.jsx(UserModeRegistration, { id, config: config2 }, id)),
    children,
    config.urlParams && /* @__PURE__ */ jsxRuntime.jsx(UrlParamsBuiltin, {})
  ] }) }) }) }) }) });
}
function UserModeRegistration({ id, config }) {
  useMode(id, {
    label: config.label,
    color: config.color,
    defaultBindings: config.bindings ?? []
  });
  return null;
}
function useHotkeysContext() {
  const context = react.useContext(HotkeysContext);
  if (!context) {
    throw new Error("useHotkeysContext must be used within a HotkeysProvider");
  }
  return context;
}
function useMaybeHotkeysContext() {
  return react.useContext(HotkeysContext);
}
function useSequenceState() {
  const context = react.useContext(SequenceStateContext);
  if (!context) {
    throw new Error("useSequenceState must be used within a HotkeysProvider");
  }
  return context;
}
function useMaybeSequenceState() {
  return react.useContext(SequenceStateContext);
}
var HotkeysContext, SequenceStateContext, DEFAULT_CONFIG, MODAL_KEYS;
var init_HotkeysProvider = __esm({
  "src/HotkeysProvider.tsx"() {
    init_ActionsRegistry();
    init_debug();
    init_ModesRegistry();
    init_OmnibarEndpointsRegistry();
    init_constants();
    init_useHotkeys();
    init_useMode();
    init_UrlParams();
    init_utils();
    HotkeysContext = react.createContext(null);
    SequenceStateContext = react.createContext(null);
    DEFAULT_CONFIG = {
      storageKey: "use-kbd",
      builtinGroup: exports.DEFAULT_BUILTIN_GROUP,
      sequenceTimeout: exports.DEFAULT_SEQUENCE_TIMEOUT,
      disableConflicts: false,
      // Keep conflicting bindings active; SeqM handles disambiguation
      minViewportWidth: false,
      // Don't disable based on viewport; use enableOnTouch instead
      enableOnTouch: false,
      urlParams: true,
      actions: {},
      preload: "idle"
    };
    MODAL_KEYS = /* @__PURE__ */ new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "pageup", "pagedown", "home", "end", "space", "escape"]);
  }
});
function useEventCallback(fn) {
  const ref = react.useRef(fn);
  ref.current = fn;
  return react.useCallback(((...args) => ref.current?.(...args)), []);
}
function useRecordHotkey(options = {}) {
  const {
    onCapture: onCaptureProp,
    onCancel: onCancelProp,
    onTab: onTabProp,
    onShiftTab: onShiftTabProp,
    preventDefault = true,
    sequenceTimeout = exports.DEFAULT_SEQUENCE_TIMEOUT,
    pauseTimeout = false
  } = options;
  const onCapture = useEventCallback(onCaptureProp);
  const onCancel = useEventCallback(onCancelProp);
  const onTab = useEventCallback(onTabProp);
  const onShiftTab = useEventCallback(onShiftTabProp);
  const [isRecording, setIsRecording] = react.useState(false);
  const [sequence, setSequence] = react.useState(null);
  const [pendingKeys, setPendingKeys] = react.useState([]);
  const [activeKeys, setActiveKeys] = react.useState(null);
  const pressedKeysRef = react.useRef(/* @__PURE__ */ new Set());
  const hasNonModifierRef = react.useRef(false);
  const currentComboRef = react.useRef(null);
  const timeoutRef = react.useRef(null);
  const pauseTimeoutRef = react.useRef(pauseTimeout);
  pauseTimeoutRef.current = pauseTimeout;
  const pendingKeysRef = react.useRef([]);
  const hashCycleRef = react.useRef(0);
  const clearTimeout_ = react.useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);
  const submit = react.useCallback((seq) => {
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
  const cancel = react.useCallback(() => {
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
  const commit = react.useCallback(() => {
    const current = pendingKeysRef.current;
    if (current.length > 0) {
      submit(current);
    } else {
      cancel();
    }
  }, [submit, cancel]);
  const startRecording = react.useCallback(() => {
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
  react.useEffect(() => {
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
  react.useEffect(() => {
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
            combo = { key: exports.DIGIT_PLACEHOLDER, modifiers: { ctrl: false, alt: false, shift: false, meta: false } };
            newSequence = [...pending, combo];
            hashCycleRef.current = 1;
            dbg.recording("hash cycle: # \u2192 single digit placeholder");
          } else if (hashCycleRef.current === 1 && lastCombo?.key === exports.DIGIT_PLACEHOLDER) {
            newSequence = [...pending.slice(0, -1), { key: exports.DIGITS_PLACEHOLDER, modifiers: { ctrl: false, alt: false, shift: false, meta: false } }];
            hashCycleRef.current = 2;
            dbg.recording("hash cycle: ## \u2192 multi-digit placeholder");
          } else if (hashCycleRef.current === 2 && lastCombo?.key === exports.DIGITS_PLACEHOLDER) {
            newSequence = [...pending.slice(0, -1), { key: "#", modifiers: { ctrl: false, alt: false, shift: false, meta: false } }];
            hashCycleRef.current = 3;
            dbg.recording("hash cycle: ### \u2192 literal #");
          } else {
            combo = { key: exports.DIGIT_PLACEHOLDER, modifiers: { ctrl: false, alt: false, shift: false, meta: false } };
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
var init_useRecordHotkey = __esm({
  "src/useRecordHotkey.ts"() {
    init_constants();
    init_debug();
    init_utils();
  }
});
function useOmnibar(options) {
  const {
    actions,
    handlers,
    keymap = {},
    openKey = "mod+k",
    enabled = true,
    onExecute,
    onExecuteRemote,
    onOpen,
    onClose,
    maxResults,
    endpointsRegistry,
    debounceMs = DEFAULT_DEBOUNCE_MS,
    recentActionIds = [],
    isEnabled,
    refreshKey,
    initialQuery = ""
  } = options;
  const [isOpen, setIsOpen] = react.useState(false);
  const [query, setQuery] = react.useState(initialQuery);
  const [selectedIndex, setSelectedIndex] = react.useState(0);
  const [endpointStates, setEndpointStates] = react.useState(/* @__PURE__ */ new Map());
  const [pendingParamAction, setPendingParamAction] = react.useState(null);
  const handlersRef = react.useRef(handlers);
  handlersRef.current = handlers;
  const onExecuteRef = react.useRef(onExecute);
  onExecuteRef.current = onExecute;
  const onExecuteRemoteRef = react.useRef(onExecuteRemote);
  onExecuteRemoteRef.current = onExecuteRemote;
  const abortControllerRef = react.useRef(null);
  const debounceTimerRef = react.useRef(null);
  const currentQueryRef = react.useRef(query);
  currentQueryRef.current = query;
  const omnibarKeymap = react.useMemo(() => {
    if (!enabled) return {};
    return { [resolveModifiers(openKey)]: "omnibar:toggle" };
  }, [enabled, openKey]);
  const { pendingKeys, isAwaitingSequence } = useHotkeys(
    omnibarKeymap,
    {
      "omnibar:toggle": () => {
        setIsOpen((prev) => {
          const next = !prev;
          if (next) {
            onOpen?.();
          } else {
            onClose?.();
          }
          return next;
        });
      }
    },
    { enabled }
  );
  const results = react.useMemo(() => {
    const allResults = searchActions(query, actions, keymap, isEnabled);
    if (!query.trim() && recentActionIds.length > 0) {
      const actionBindings = getActionBindings(keymap);
      const recentResults = [];
      const recentIdSet = /* @__PURE__ */ new Set();
      for (const actionId of recentActionIds) {
        const action = actions[actionId];
        const actionEnabled = isEnabled ? isEnabled(actionId) : action?.enabled !== false;
        if (action && actionEnabled) {
          const bindings = actionBindings.get(actionId) ?? [];
          const hasPlaceholders = hasAnyPlaceholderBindings(bindings);
          recentResults.push({
            id: actionId,
            action,
            bindings,
            score: 1e3,
            // High score to ensure they appear first
            labelMatches: [],
            matches: [],
            ...hasPlaceholders && { hasPlaceholders: true }
          });
          recentIdSet.add(actionId);
        }
      }
      const otherResults = allResults.filter((r) => !recentIdSet.has(r.id));
      const merged = [...recentResults, ...otherResults];
      return maxResults != null ? merged.slice(0, maxResults) : merged;
    }
    return maxResults != null ? allResults.slice(0, maxResults) : allResults;
  }, [query, actions, keymap, maxResults, recentActionIds, isEnabled, isOpen, refreshKey]);
  react.useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (!endpointsRegistry) {
      setEndpointStates(/* @__PURE__ */ new Map());
      return;
    }
    const syncEndpoints = [];
    const asyncEndpoints = [];
    for (const [id, ep] of endpointsRegistry.endpoints) {
      if (ep.config.isSync) {
        syncEndpoints.push(id);
      } else {
        asyncEndpoints.push(id);
      }
    }
    const updateEndpointState = (epResult) => {
      const ep = endpointsRegistry.endpoints.get(epResult.endpointId);
      const pageSize = ep?.config.pageSize ?? 10;
      return {
        entries: epResult.entries,
        offset: pageSize,
        total: epResult.total,
        hasMore: epResult.hasMore ?? (epResult.total !== void 0 ? epResult.entries.length < epResult.total : void 0),
        isLoading: false
      };
    };
    if (syncEndpoints.length > 0) {
      const syncController = new AbortController();
      Promise.all(
        syncEndpoints.map(
          (id) => endpointsRegistry.queryEndpoint(id, query, { offset: 0, limit: endpointsRegistry.endpoints.get(id)?.config.pageSize ?? 10 }, syncController.signal)
        )
      ).then((results2) => {
        if (syncController.signal.aborted) return;
        setEndpointStates((prev) => {
          const next = new Map(prev);
          for (const result of results2) {
            if (result) {
              next.set(result.endpointId, updateEndpointState(result));
            }
          }
          return next;
        });
      });
    }
    if (asyncEndpoints.length > 0) {
      setEndpointStates((prev) => {
        const next = new Map(prev);
        for (const id of asyncEndpoints) {
          const existing = prev.get(id);
          next.set(id, {
            entries: existing?.entries ?? [],
            offset: existing?.offset ?? 0,
            total: existing?.total,
            hasMore: existing?.hasMore,
            isLoading: true
          });
        }
        return next;
      });
      debounceTimerRef.current = setTimeout(async () => {
        const controller = new AbortController();
        abortControllerRef.current = controller;
        try {
          const results2 = await Promise.all(
            asyncEndpoints.map(
              (id) => endpointsRegistry.queryEndpoint(id, query, { offset: 0, limit: endpointsRegistry.endpoints.get(id)?.config.pageSize ?? 10 }, controller.signal)
            )
          );
          if (controller.signal.aborted) return;
          setEndpointStates((prev) => {
            const next = new Map(prev);
            for (const result of results2) {
              if (result) {
                next.set(result.endpointId, updateEndpointState(result));
              }
            }
            return next;
          });
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return;
          console.error("Omnibar endpoint query failed:", error);
          setEndpointStates((prev) => {
            const next = new Map(prev);
            for (const id of asyncEndpoints) {
              const state = next.get(id);
              if (state) {
                next.set(id, { ...state, isLoading: false });
              }
            }
            return next;
          });
        }
      }, debounceMs);
    }
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [query, endpointsRegistry, debounceMs]);
  const loadMore = react.useCallback(async (endpointId) => {
    if (!endpointsRegistry) return;
    const currentState = endpointStates.get(endpointId);
    if (!currentState || currentState.isLoading) return;
    if (currentState.hasMore === false) return;
    const ep = endpointsRegistry.endpoints.get(endpointId);
    if (!ep) return;
    const pageSize = ep.config.pageSize ?? 10;
    setEndpointStates((prev) => {
      const next = new Map(prev);
      const state = next.get(endpointId);
      if (state) {
        next.set(endpointId, { ...state, isLoading: true });
      }
      return next;
    });
    try {
      const controller = new AbortController();
      const result = await endpointsRegistry.queryEndpoint(
        endpointId,
        currentQueryRef.current,
        { offset: currentState.offset, limit: pageSize },
        controller.signal
      );
      if (!result) return;
      setEndpointStates((prev) => {
        const next = new Map(prev);
        const state = next.get(endpointId);
        if (state) {
          next.set(endpointId, {
            entries: [...state.entries, ...result.entries],
            offset: state.offset + pageSize,
            total: result.total ?? state.total,
            hasMore: result.hasMore ?? (result.total !== void 0 ? state.entries.length + result.entries.length < result.total : void 0),
            isLoading: false
          });
        }
        return next;
      });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      console.error(`Omnibar loadMore failed for ${endpointId}:`, error);
      setEndpointStates((prev) => {
        const next = new Map(prev);
        const state = next.get(endpointId);
        if (state) {
          next.set(endpointId, { ...state, isLoading: false });
        }
        return next;
      });
    }
  }, [endpointsRegistry, endpointStates]);
  const remoteResults = react.useMemo(() => {
    if (!endpointsRegistry) return [];
    const blocks = [];
    const better = (a, b) => a.tier - b.tier || b.score - a.score;
    for (const [endpointId, state] of endpointStates) {
      const endpoint = endpointsRegistry.endpoints.get(endpointId);
      if (!endpoint) continue;
      const priority = endpoint.config.priority ?? 0;
      const processed = [];
      for (const entry of state.entries) {
        const rank = rankMatch(query, [
          { field: "label", text: entry.label, weight: 3 },
          ...entry.description ? [{ field: "description", text: entry.description, weight: 1.5 }] : [],
          ...(entry.keywords ?? []).map((text) => ({ field: "keyword", text, weight: 2 }))
        ]);
        const fieldMatches = rank.matches;
        const score = fieldMatches[0]?.weighted ?? 0;
        const labelMatches = fieldMatches.find((m) => m.field === "label")?.ranges ?? [];
        processed.push({
          id: `${endpointId}:${entry.id}`,
          entry,
          endpointId,
          priority,
          score: score || 1,
          // An entry the endpoint returned but that matches none of its own fields ranks last
          tier: rank.tier ?? 5,
          labelMatches,
          // An endpoint may match on data the entry doesn't carry; report only what it does
          matches: query ? fieldMatches.map(({ weighted: _, ...m }) => m) : []
        });
      }
      if (processed.length === 0) continue;
      if (endpoint.config.sort !== "none") {
        processed.sort(better);
      }
      const best = processed.reduce((m, r) => better(r, m) < 0 ? r : m);
      blocks.push({ priority, best, results: processed });
    }
    blocks.sort((a, b) => b.priority - a.priority || better(a.best, b.best));
    return blocks.flatMap((b) => b.results);
  }, [endpointStates, endpointsRegistry, query]);
  const isLoadingRemote = react.useMemo(() => {
    for (const [, state] of endpointStates) {
      if (state.isLoading) return true;
    }
    return false;
  }, [endpointStates]);
  const endpointPagination = react.useMemo(() => {
    const info = /* @__PURE__ */ new Map();
    if (!endpointsRegistry) return info;
    for (const [endpointId, state] of endpointStates) {
      const ep = endpointsRegistry.endpoints.get(endpointId);
      info.set(endpointId, {
        endpointId,
        loaded: state.entries.length,
        total: state.total,
        hasMore: state.hasMore ?? false,
        isLoading: state.isLoading,
        mode: ep?.config.pagination ?? "none"
      });
    }
    return info;
  }, [endpointStates, endpointsRegistry]);
  const totalResults = results.length + remoteResults.length;
  const selected = react.useMemo(() => {
    if (selectedIndex < results.length) {
      const result2 = results[selectedIndex];
      return result2 ? { type: "local", result: result2 } : null;
    }
    const result = remoteResults[selectedIndex - results.length];
    return result ? { type: "remote", result } : null;
  }, [results, remoteResults, selectedIndex]);
  const completions = react.useMemo(() => {
    return getSequenceCompletions(pendingKeys, keymap, actions, isEnabled);
  }, [pendingKeys, keymap, actions, isEnabled]);
  const selectedIdRef = react.useRef(null);
  const selectedQueryRef = react.useRef(query);
  const movedRef = react.useRef(false);
  react.useEffect(() => {
    if (selectedQueryRef.current !== query) movedRef.current = false;
    const id = movedRef.current ? selectedIdRef.current : null;
    selectedQueryRef.current = query;
    const i = id === null ? -1 : [...results, ...remoteResults].findIndex((r) => r.id === id);
    setSelectedIndex(max2(i, 0));
  }, [query, results, remoteResults]);
  react.useEffect(() => {
    selectedIdRef.current = selected?.result.id ?? null;
  }, [selected]);
  const open = react.useCallback(() => {
    setIsOpen(true);
    setQuery("");
    movedRef.current = false;
    setSelectedIndex(0);
    onOpen?.();
  }, [onOpen]);
  const close = react.useCallback(() => {
    setIsOpen(false);
    setQuery("");
    movedRef.current = false;
    setSelectedIndex(0);
    onClose?.();
  }, [onClose]);
  const toggle = react.useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setQuery("");
        movedRef.current = false;
        setSelectedIndex(0);
        onOpen?.();
      } else {
        onClose?.();
      }
      return next;
    });
  }, [onOpen, onClose]);
  const selectNext = react.useCallback(() => {
    movedRef.current = true;
    setSelectedIndex((prev) => min2(prev + 1, totalResults - 1));
  }, [totalResults]);
  const selectPrev = react.useCallback(() => {
    movedRef.current = true;
    setSelectedIndex((prev) => max2(prev - 1, 0));
  }, []);
  const resetSelection = react.useCallback(() => {
    movedRef.current = false;
    setSelectedIndex(0);
  }, []);
  const pendingExecutionEvent = react.useRef(void 0);
  const executeWithCaptures = react.useCallback((actionId, captures, event) => {
    const href = resolveHref(actions[actionId]?.href);
    close();
    if (href && opensNewContext(event)) {
      openHref(href, event);
      return;
    }
    const keyEvent = executionKeyEvent(event);
    if (handlersRef.current?.[actionId]) {
      handlersRef.current[actionId](keyEvent, captures);
    }
    onExecuteRef.current?.(actionId, captures, keyEvent);
    if (href && !handlersRef.current?.[actionId] && !onExecuteRef.current) {
      window.location.assign(href);
    }
  }, [actions, close]);
  const execute = react.useCallback((actionId, captures, event) => {
    const remoteResult = actionId ? remoteResults.find((r) => r.id === actionId) : remoteResults[selectedIndex - results.length];
    if (remoteResult) {
      const entry = remoteResult.entry;
      const href = entry.href;
      close();
      if (href && opensNewContext(event)) {
        openHref(href, event);
      } else {
        entry.handler?.();
        if (onExecuteRemoteRef.current) onExecuteRemoteRef.current(entry, event);
        else if (href) window.location.assign(href);
      }
      return;
    }
    const result = actionId ? results.find((r) => r.id === actionId) : results[selectedIndex];
    const id = actionId ?? result?.id;
    if (!id) return;
    const effectiveCaptures = captures ?? result?.captures;
    if (result?.hasPlaceholders && !effectiveCaptures?.length && !(actions[id]?.href && opensNewContext(event))) {
      pendingExecutionEvent.current = event;
      setPendingParamAction(id);
      return;
    }
    executeWithCaptures(id, effectiveCaptures, event);
  }, [actions, results, remoteResults, selectedIndex, close, executeWithCaptures]);
  const submitParam = react.useCallback((value) => {
    if (pendingParamAction) {
      executeWithCaptures(pendingParamAction, [value], pendingExecutionEvent.current);
      pendingExecutionEvent.current = void 0;
      setPendingParamAction(null);
    }
  }, [pendingParamAction, executeWithCaptures]);
  const cancelParam = react.useCallback(() => {
    setPendingParamAction(null);
    pendingExecutionEvent.current = void 0;
  }, []);
  react.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      const target = e.target;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        if (e.key === "Escape") {
          e.preventDefault();
          close();
        }
        return;
      }
      switch (e.key) {
        case "Escape":
          e.preventDefault();
          close();
          break;
        case "ArrowDown":
          e.preventDefault();
          selectNext();
          break;
        case "ArrowUp":
          e.preventDefault();
          selectPrev();
          break;
        case "Enter":
          e.preventDefault();
          execute(void 0, void 0, e);
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, close, selectNext, selectPrev, execute]);
  return {
    isOpen,
    open,
    close,
    toggle,
    query,
    setQuery,
    results,
    remoteResults,
    isLoadingRemote,
    endpointPagination,
    loadMore,
    selectedIndex,
    selected,
    totalResults,
    selectNext,
    selectPrev,
    execute,
    resetSelection,
    completions,
    pendingKeys,
    isAwaitingSequence,
    pendingParamAction,
    submitParam,
    cancelParam
  };
}
var max2, min2, DEFAULT_DEBOUNCE_MS;
var init_useOmnibar = __esm({
  "src/useOmnibar.ts"() {
    init_useHotkeys();
    init_utils();
    init_omnibarNavigation();
    ({ max: max2, min: min2 } = Math);
    DEFAULT_DEBOUNCE_MS = 150;
  }
});
function useParamEntry({
  onSubmit,
  onCancel
}) {
  const [pendingAction, setPendingAction] = react.useState(null);
  const [paramValue, setParamValue] = react.useState("");
  const paramInputRef = react.useRef(null);
  const startParamEntry = react.useCallback((action) => {
    setPendingAction(action);
    setParamValue("");
    requestAnimationFrame(() => {
      paramInputRef.current?.focus();
    });
  }, []);
  const submitParam = react.useCallback(() => {
    if (!pendingAction || !paramValue) return;
    const num = parseFloat(paramValue);
    if (isNaN(num)) return;
    onSubmit(pendingAction.id, [num]);
    setPendingAction(null);
    setParamValue("");
  }, [pendingAction, paramValue, onSubmit]);
  const cancelParam = react.useCallback(() => {
    setPendingAction(null);
    setParamValue("");
    onCancel?.();
  }, [onCancel]);
  const handleParamKeyDown = react.useCallback((e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (paramValue) {
        submitParam();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelParam();
    }
  }, [paramValue, submitParam, cancelParam]);
  return {
    pendingAction,
    paramValue,
    setParamValue,
    paramInputRef,
    startParamEntry,
    submitParam,
    cancelParam,
    handleParamKeyDown,
    isEnteringParam: pendingAction !== null
  };
}
var init_useParamEntry = __esm({
  "src/useParamEntry.ts"() {
  }
});
function Up({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 19V5M5 12l7-7 7 7" })
    }
  );
}
function Down({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 5v14M5 12l7 7 7-7" })
    }
  );
}
function Left({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M19 12H5M12 5l-7 7 7 7" })
    }
  );
}
function Right({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M5 12h14M12 5l7 7-7 7" })
    }
  );
}
function Enter({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "3",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M9 10l-4 4 4 4" }),
        /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M19 6v8a2 2 0 01-2 2H5" })
      ]
    }
  );
}
function Backspace({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M21 4H8l-7 8 7 8h13a2 2 0 002-2V6a2 2 0 00-2-2z" }),
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "18", y1: "9", x2: "12", y2: "15" }),
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "12", y1: "9", x2: "18", y2: "15" })
      ]
    }
  );
}
function Tab({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      style: { ...baseStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "4", y1: "12", x2: "16", y2: "12" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "12 8 16 12 12 16" }),
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "20", y1: "6", x2: "20", y2: "18" })
      ]
    }
  );
}
function ArrowsMove({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      style: { ...compactStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "3", y1: "12", x2: "21", y2: "12" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "18 9 21 12 18 15" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "6 9 3 12 6 15" }),
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "12", y1: "3", x2: "12", y2: "21" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "9 6 12 3 15 6" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "9 18 12 21 15 18" })
      ]
    }
  );
}
function ArrowsDpad({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      style: { ...compactStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "currentColor",
      stroke: "none",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("polygon", { points: "12,2 8,9 16,9" }),
        /* @__PURE__ */ jsxRuntime.jsx("polygon", { points: "12,22 8,15 16,15" }),
        /* @__PURE__ */ jsxRuntime.jsx("polygon", { points: "2,12 9,8 9,16" }),
        /* @__PURE__ */ jsxRuntime.jsx("polygon", { points: "22,12 15,8 15,16" })
      ]
    }
  );
}
function ArrowsDouble({ className, style }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      style: { ...compactStyle, ...style },
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "3", y1: "12", x2: "21", y2: "12" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "18 9 21 12 18 15" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "6 9 3 12 6 15" }),
        /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "12", y1: "3", x2: "12", y2: "21" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "9 6 12 3 15 6" }),
        /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "9 18 12 21 15 18" })
      ]
    }
  );
}
function getKeyIcon(key) {
  switch (key.toLowerCase()) {
    case "arrowup":
      return Up;
    case "arrowdown":
      return Down;
    case "arrowleft":
      return Left;
    case "arrowright":
      return Right;
    case "enter":
      return Enter;
    case "backspace":
      return Backspace;
    case "tab":
      return Tab;
    default:
      return null;
  }
}
var baseStyle, compactStyle;
var init_KeyIcons = __esm({
  "src/KeyIcons.tsx"() {
    baseStyle = {
      width: "1em",
      height: "1em",
      verticalAlign: "middle"
    };
    compactStyle = {
      width: "1.4em",
      height: "1.4em",
      verticalAlign: "middle"
    };
  }
});
function getModifierIcon(modifier) {
  switch (modifier) {
    case "meta":
      return exports.Command;
    case "ctrl":
      return exports.Ctrl;
    case "shift":
      return exports.Shift;
    case "opt":
      return exports.Option;
    case "alt":
      return isMac() ? exports.Option : exports.Alt;
  }
}
var baseStyle2, wideStyle; exports.Command = void 0; exports.Ctrl = void 0; exports.Shift = void 0; exports.Option = void 0; exports.Alt = void 0; exports.ModifierIcon = void 0;
var init_ModifierIcons = __esm({
  "src/ModifierIcons.tsx"() {
    init_utils();
    baseStyle2 = {
      width: "1.2em",
      height: "1.2em",
      marginRight: "2px",
      verticalAlign: "middle"
    };
    wideStyle = {
      ...baseStyle2,
      width: "1.4em"
    };
    exports.Command = react.forwardRef(
      ({ className, style, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
        "svg",
        {
          ref,
          className,
          style: { ...baseStyle2, ...style },
          viewBox: "0 0 24 24",
          fill: "currentColor",
          ...props,
          children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M6 4a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2v4H6a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2h4v2a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-2v-4h2a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v2h-4V6a2 2 0 0 0-2-2H6zm4 6h4v4h-4v-4z" })
        }
      )
    );
    exports.Command.displayName = "Command";
    exports.Ctrl = react.forwardRef(
      ({ className, style, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
        "svg",
        {
          ref,
          className,
          style: { ...baseStyle2, ...style },
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "3",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          ...props,
          children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M6 15l6-6 6 6" })
        }
      )
    );
    exports.Ctrl.displayName = "Ctrl";
    exports.Shift = react.forwardRef(
      ({ className, style, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
        "svg",
        {
          ref,
          className,
          style: { ...wideStyle, ...style },
          viewBox: "0 0 28 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "2",
          strokeLinejoin: "round",
          ...props,
          children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M14 3L3 14h6v7h10v-7h6L14 3z" })
        }
      )
    );
    exports.Shift.displayName = "Shift";
    exports.Option = react.forwardRef(
      ({ className, style, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
        "svg",
        {
          ref,
          className,
          style: { ...baseStyle2, ...style },
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "2.5",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          ...props,
          children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M4 6h6l8 12h6M14 6h6" })
        }
      )
    );
    exports.Option.displayName = "Option";
    exports.Alt = react.forwardRef(
      ({ className, style, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
        "svg",
        {
          ref,
          className,
          style: { ...baseStyle2, ...style },
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "2.5",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          ...props,
          children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M4 18h8M12 18l4-6M12 18l4 0M16 12l4-6h-8" })
        }
      )
    );
    exports.Alt.displayName = "Alt";
    exports.ModifierIcon = react.forwardRef(
      ({ modifier, ...props }, ref) => {
        const Icon = getModifierIcon(modifier);
        return /* @__PURE__ */ jsxRuntime.jsx(Icon, { ref, ...props });
      }
    );
    exports.ModifierIcon.displayName = "ModifierIcon";
  }
});
function renderModifierIcons(modifiers, className = "kbd-modifier-icon") {
  const icons = [];
  if (modifiers.meta) {
    icons.push(/* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "meta", className }, "meta"));
  }
  if (modifiers.ctrl) {
    icons.push(/* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "ctrl", className }, "ctrl"));
  }
  if (modifiers.alt) {
    icons.push(/* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "alt", className }, "alt"));
  }
  if (modifiers.shift) {
    icons.push(/* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "shift", className }, "shift"));
  }
  return icons;
}
function renderKeyContent(key, iconClassName = "kbd-key-icon") {
  const Icon = getKeyIcon(key);
  const displayKey = formatKeyForDisplay(key);
  return Icon ? /* @__PURE__ */ jsxRuntime.jsx(Icon, { className: iconClassName }) : /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: displayKey });
}
function renderSeqElem(elem, index, kbdClassName = "kbd-kbd") {
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: kbdClassName, children: "\u27E8#\u27E9" }, index);
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: kbdClassName, children: "\u27E8##\u27E9" }, index);
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: kbdClassName, children: "\u27E8#.#\u27E9" }, index);
  }
  return /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: kbdClassName, children: [
    renderModifierIcons(elem.modifiers),
    renderKeyContent(elem.key)
  ] }, index);
}
function renderKeySeq(keySeq, kbdClassName = "kbd-kbd") {
  return keySeq.map((elem, i) => renderSeqElem(elem, i, kbdClassName));
}
var init_KeyElements = __esm({
  "src/KeyElements.tsx"() {
    init_KeyIcons();
    init_ModifierIcons();
    init_utils();
  }
});
function useCloseOnFocusLoss(isOpen, containerRef, close, inputRef) {
  react.useEffect(() => {
    if (!isOpen) return;
    let active = true;
    let lastPointer = -Infinity;
    const onPointer = () => {
      lastPointer = performance.now();
    };
    const onFocusOut = (e) => {
      if (e.relatedTarget || performance.now() - lastPointer < 500) return;
      const from = e.target;
      if (from !== inputRef?.current && !containerRef.current?.contains(from)) return;
      setTimeout(() => {
        const focused = document.activeElement;
        if (!active || !document.hasFocus() || focused && focused !== document.body) return;
        close();
      });
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("pointerup", onPointer, true);
    document.addEventListener("focusout", onFocusOut, true);
    return () => {
      active = false;
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("pointerup", onPointer, true);
      document.removeEventListener("focusout", onFocusOut, true);
    };
  }, [isOpen, containerRef, close, inputRef]);
}
var init_useCloseOnFocusLoss = __esm({
  "src/useCloseOnFocusLoss.ts"() {
  }
});
function useOmnibarCloseKeys(isOpen, keymap, close) {
  const closeCombos = react.useMemo(() => (getActionBindings(keymap).get(exports.ACTION_OMNIBAR) ?? []).filter((b) => !isSequence(b)).map((b) => parseHotkeyString(b)[0]).filter((c) => c.modifiers.ctrl || c.modifiers.meta), [keymap]);
  react.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" || closeCombos.some((c) => combinationsMatch(eventToCombination(e), c))) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen, close, closeCombos]);
}
var init_useOmnibarCloseKeys = __esm({
  "src/useOmnibarCloseKeys.ts"() {
    init_constants();
    init_useHotkeys();
    init_utils();
  }
});

// src/ShortcutsModal.tsx
var ShortcutsModal_exports = {};
__export(ShortcutsModal_exports, {
  ShortcutsModalBody: () => ShortcutsModalBody
});
function parseActionId(actionId) {
  const colonIndex = actionId.indexOf(":");
  if (colonIndex > 0) {
    return { group: actionId.slice(0, colonIndex), name: actionId.slice(colonIndex + 1) };
  }
  return { group: "General", name: actionId };
}
function organizeShortcuts(keymap, labels, descriptions, groupNames, groupOrder, actionRegistry, showUnbound = true, modesMap, activeMode, getEffectiveMode, registeredActions) {
  const actionBindings = getActionBindings(keymap);
  const groupMap = /* @__PURE__ */ new Map();
  const includedActions = /* @__PURE__ */ new Set();
  const getGroupName = (actionId) => {
    let groupKey;
    const actionMode = getEffectiveMode ? getEffectiveMode(actionId) : actionRegistry?.[actionId]?.mode;
    if (actionMode && modesMap) {
      const mode = modesMap.get(actionMode);
      if (mode) return mode.config.label;
    }
    const registeredGroup = actionRegistry?.[actionId]?.group;
    if (registeredGroup) {
      groupKey = registeredGroup;
    } else {
      groupKey = parseActionId(actionId).group;
    }
    return groupNames?.[groupKey] ?? groupKey;
  };
  const getModeForAction = (actionId) => {
    const actionMode = getEffectiveMode ? getEffectiveMode(actionId) : actionRegistry?.[actionId]?.mode;
    if (!actionMode || !modesMap) return void 0;
    const mode = modesMap.get(actionMode);
    if (!mode) return void 0;
    const activationActionId = `${exports.ACTION_MODE_PREFIX}${actionMode}`;
    const activationBindings = actionBindings.get(activationActionId) ?? [];
    return {
      id: actionMode,
      color: mode.config.color,
      active: activeMode === actionMode,
      activationBindings
    };
  };
  for (const [actionId, bindings] of actionBindings) {
    if (actionRegistry?.[actionId]?.hideFromModal) continue;
    includedActions.add(actionId);
    const { name } = parseActionId(actionId);
    const groupName = getGroupName(actionId);
    if (!groupMap.has(groupName)) {
      groupMap.set(groupName, { name: groupName, shortcuts: [], mode: getModeForAction(actionId) });
    }
    groupMap.get(groupName).shortcuts.push({
      type: "action",
      actionId,
      label: labels?.[actionId] ?? actionRegistry?.[actionId]?.label ?? name,
      description: descriptions?.[actionId] ?? actionRegistry?.[actionId]?.description,
      bindings
    });
  }
  if (actionRegistry && showUnbound) {
    for (const [actionId, action] of Object.entries(actionRegistry)) {
      if (includedActions.has(actionId)) continue;
      if (action.hideFromModal) continue;
      const { name } = parseActionId(actionId);
      const groupName = getGroupName(actionId);
      if (!groupMap.has(groupName)) {
        groupMap.set(groupName, { name: groupName, shortcuts: [], mode: getModeForAction(actionId) });
      }
      groupMap.get(groupName).shortcuts.push({
        type: "action",
        actionId,
        label: labels?.[actionId] ?? action.label ?? name,
        description: descriptions?.[actionId] ?? action.description,
        bindings: []
        // No bindings
      });
    }
  }
  const getSortKey = (entry) => {
    const actionId = entry.type === "action" ? entry.actionId : entry.type === "arrowGroup" ? entry.actionIds.left : entry.actionIds[0];
    const order = actionRegistry?.[actionId]?.sortOrder ?? 0;
    const seq = registeredActions?.get(actionId)?.seq ?? 0;
    return { order, seq };
  };
  for (const group of groupMap.values()) {
    group.shortcuts.sort((a, b) => {
      const ak = getSortKey(a);
      const bk = getSortKey(b);
      if (ak.order !== bk.order) return ak.order - bk.order;
      return ak.seq - bk.seq;
    });
  }
  if (actionRegistry) {
    for (const group of groupMap.values()) {
      const arrowGroups = /* @__PURE__ */ new Map();
      for (const entry of group.shortcuts) {
        if (entry.type !== "action") continue;
        const ag = actionRegistry[entry.actionId]?.arrowGroup;
        if (!ag) continue;
        if (!arrowGroups.has(ag.groupId)) {
          arrowGroups.set(ag.groupId, { entries: [], directions: /* @__PURE__ */ new Set() });
        }
        const g = arrowGroups.get(ag.groupId);
        g.entries.push(entry);
        g.directions.add(ag.direction);
      }
      const toRemove = /* @__PURE__ */ new Set();
      const toInsert = [];
      for (const [groupId, { entries, directions }] of arrowGroups) {
        if (directions.size !== 4) continue;
        const firstEntry = entries[0];
        const label = firstEntry.label.replace(/\s+(left|right|up|down)$/i, "");
        const actionIds = {};
        const extraBindings = {};
        let modifierPrefix = "";
        for (const entry of entries) {
          const ag = actionRegistry[entry.actionId].arrowGroup;
          actionIds[ag.direction] = entry.actionId;
          const arrowKey = `arrow${ag.direction}`;
          const extras = [];
          for (const b of entry.bindings) {
            if (b.endsWith(arrowKey)) {
              const prefix = b.slice(0, b.length - arrowKey.length);
              if (ag.direction === "left") {
                modifierPrefix = prefix;
              }
            } else {
              extras.push(b);
            }
          }
          if (extras.length > 0) {
            extraBindings[ag.direction] = extras;
          }
          toRemove.add(entry.actionId);
        }
        const firstIndex = group.shortcuts.findIndex(
          (s) => s.type === "action" && s.actionId === entries[0].actionId
        );
        toInsert.push({
          index: firstIndex,
          entry: {
            type: "arrowGroup",
            groupId,
            label,
            description: firstEntry.description,
            actionIds,
            modifierPrefix,
            extraBindings
          }
        });
      }
      if (toRemove.size > 0) {
        group.shortcuts = group.shortcuts.filter(
          (s) => s.type !== "action" || !toRemove.has(s.actionId)
        );
        toInsert.sort((a, b) => b.index - a.index);
        for (const { entry } of toInsert) {
          let insertIdx = group.shortcuts.findIndex((s) => {
            const sId = s.type === "action" ? s.actionId : s.type === "arrowGroup" ? s.groupId : s.type === "actionPair" ? s.pairId : s.tripletId;
            return sId.localeCompare(entry.groupId) > 0;
          });
          if (insertIdx === -1) insertIdx = group.shortcuts.length;
          group.shortcuts.splice(insertIdx, 0, entry);
        }
      }
    }
    for (const group of groupMap.values()) {
      const pairs = /* @__PURE__ */ new Map();
      for (const entry of group.shortcuts) {
        if (entry.type !== "action") continue;
        const ap = actionRegistry[entry.actionId]?.actionPair;
        if (!ap) continue;
        if (!pairs.has(ap.pairId)) {
          pairs.set(ap.pairId, { entries: [], indices: /* @__PURE__ */ new Set() });
        }
        const p = pairs.get(ap.pairId);
        p.entries.push(entry);
        p.indices.add(ap.index);
      }
      const toRemovePair = /* @__PURE__ */ new Set();
      const toInsertPair = [];
      for (const [pairId, { entries, indices }] of pairs) {
        if (indices.size !== 2) continue;
        entries.sort((a, b) => {
          const ai = actionRegistry[a.actionId].actionPair.index;
          const bi = actionRegistry[b.actionId].actionPair.index;
          return ai - bi;
        });
        const label = actionRegistry[entries[0].actionId].actionPair.label ?? entries[0].label.replace(/\s+[ab]$/i, "");
        toInsertPair.push({
          type: "actionPair",
          pairId,
          label,
          description: entries[0].description,
          actionIds: [entries[0].actionId, entries[1].actionId],
          bindings: [entries[0].bindings, entries[1].bindings]
        });
        for (const entry of entries) {
          toRemovePair.add(entry.actionId);
        }
      }
      if (toRemovePair.size > 0) {
        group.shortcuts = group.shortcuts.filter(
          (s) => s.type !== "action" || !toRemovePair.has(s.actionId)
        );
        for (const entry of toInsertPair) {
          let insertIdx = group.shortcuts.findIndex((s) => {
            const sId = s.type === "action" ? s.actionId : s.type === "arrowGroup" ? s.groupId : s.type === "actionPair" ? s.pairId : s.tripletId;
            return sId.localeCompare(entry.pairId) > 0;
          });
          if (insertIdx === -1) insertIdx = group.shortcuts.length;
          group.shortcuts.splice(insertIdx, 0, entry);
        }
      }
    }
    for (const group of groupMap.values()) {
      const triplets = /* @__PURE__ */ new Map();
      for (const entry of group.shortcuts) {
        if (entry.type !== "action") continue;
        const at = actionRegistry[entry.actionId]?.actionTriplet;
        if (!at) continue;
        if (!triplets.has(at.tripletId)) {
          triplets.set(at.tripletId, { entries: [], indices: /* @__PURE__ */ new Set() });
        }
        const t = triplets.get(at.tripletId);
        t.entries.push(entry);
        t.indices.add(at.index);
      }
      const toRemoveTriplet = /* @__PURE__ */ new Set();
      const toInsertTriplet = [];
      for (const [tripletId, { entries, indices }] of triplets) {
        if (indices.size !== 3) continue;
        entries.sort((a, b) => {
          const ai = actionRegistry[a.actionId].actionTriplet.index;
          const bi = actionRegistry[b.actionId].actionTriplet.index;
          return ai - bi;
        });
        const label = actionRegistry[entries[0].actionId].actionTriplet.label ?? entries[0].label.replace(/\s+[abc]$/i, "");
        toInsertTriplet.push({
          type: "actionTriplet",
          tripletId,
          label,
          description: entries[0].description,
          actionIds: [entries[0].actionId, entries[1].actionId, entries[2].actionId],
          bindings: [entries[0].bindings, entries[1].bindings, entries[2].bindings]
        });
        for (const entry of entries) {
          toRemoveTriplet.add(entry.actionId);
        }
      }
      if (toRemoveTriplet.size > 0) {
        group.shortcuts = group.shortcuts.filter(
          (s) => s.type !== "action" || !toRemoveTriplet.has(s.actionId)
        );
        for (const entry of toInsertTriplet) {
          let insertIdx = group.shortcuts.findIndex((s) => {
            const sId = s.type === "action" ? s.actionId : s.type === "arrowGroup" ? s.groupId : s.type === "actionPair" ? s.pairId : s.tripletId;
            return sId.localeCompare(entry.tripletId) > 0;
          });
          if (insertIdx === -1) insertIdx = group.shortcuts.length;
          group.shortcuts.splice(insertIdx, 0, entry);
        }
      }
    }
  }
  const groups = Array.from(groupMap.values());
  if (groupOrder) {
    groups.sort((a, b) => {
      const aIdx = groupOrder.indexOf(a.name);
      const bIdx = groupOrder.indexOf(b.name);
      if (aIdx === -1 && bIdx === -1) return a.name.localeCompare(b.name);
      if (aIdx === -1) return 1;
      if (bIdx === -1) return -1;
      return aIdx - bIdx;
    });
  } else {
    groups.sort((a, b) => {
      if (a.name === "General") return 1;
      if (b.name === "General") return -1;
      if (a.mode && !b.mode) return 1;
      if (!a.mode && b.mode) return -1;
      return a.name.localeCompare(b.name);
    });
  }
  return groups;
}
function KeyDisplay({
  combo,
  className
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs("span", { className, children: [
    renderModifierIcons(combo.modifiers),
    renderKeyContent(combo.key)
  ] });
}
function SeqElemDisplay2({ elem, className }) {
  const Tooltip = react.useContext(TooltipContext);
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: "Any single digit (0-9)", children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: `kbd-placeholder ${className || ""}`, children: "#" }) });
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: "One or more digits (0-9)", children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: `kbd-placeholder ${className || ""}`, children: "##" }) });
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: "A number (integer or decimal)", children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: `kbd-placeholder ${className || ""}`, children: "#.#" }) });
  }
  return /* @__PURE__ */ jsxRuntime.jsx(KeyDisplay, { combo: { key: elem.key, modifiers: elem.modifiers }, className });
}
function conflictLines(actionId, conflictActions, keymap, actionRegistry) {
  const nameOf = (id) => {
    const action = actionRegistry?.[id];
    if (!action?.label) return void 0;
    return action.owner ? `${action.label} \xB7 ${action.owner}` : action.label;
  };
  const labelFor = (key) => {
    const a = keymap[key];
    const ids = Array.isArray(a) ? a : a != null ? [a] : [];
    const labels = ids.map(nameOf).filter((l) => !!l);
    return labels.length ? ` (${labels.join(", ")})` : "";
  };
  const lines = [];
  const seen = /* @__PURE__ */ new Set();
  const alsoTriggers = [];
  for (const entry of conflictActions) {
    const relation = CONFLICT_RELATIONS.find(([prefix]) => entry.startsWith(prefix));
    if (relation) {
      const otherKey = entry.slice(relation[0].length);
      const line = `${relation[1]} ${formatBinding(otherKey)}${labelFor(otherKey)}`;
      if (!seen.has(line)) {
        seen.add(line);
        lines.push(line);
      }
    } else if (entry !== actionId) {
      const label = nameOf(entry);
      if (label && !alsoTriggers.includes(label)) alsoTriggers.push(label);
    }
  }
  if (alsoTriggers.length) lines.unshift(`also triggers ${alsoTriggers.join(", ")}`);
  return lines;
}
function formatConflictTitle(lines) {
  if (!lines.length) return "";
  return `Binding conflict:
${lines.map((l) => `\u2022 ${l}`).join("\n")}`;
}
function buildConflictTitle(actionId, conflictActions, keymap, actionRegistry) {
  return formatConflictTitle(conflictLines(actionId, conflictActions, keymap, actionRegistry));
}
function BindingDisplay2({
  binding,
  className,
  editable,
  isEditing,
  isConflict,
  conflictDetails,
  isPendingConflict,
  isDefault,
  onEdit,
  onRemove,
  onAdd,
  pendingKeys,
  activeKeys,
  timeoutDuration = exports.DEFAULT_SEQUENCE_TIMEOUT
}) {
  const Tooltip = react.useContext(TooltipContext);
  const sequence = parseHotkeyString(binding);
  const keySeq = parseKeySeq(binding);
  let kbdClassName = "kbd-kbd";
  if (editable && !isEditing) kbdClassName += " editable";
  if (isEditing) kbdClassName += " editing";
  if (isConflict) kbdClassName += " conflict";
  if (isPendingConflict) kbdClassName += " pending-conflict";
  if (isDefault) kbdClassName += " default-binding";
  if (className) kbdClassName += " " + className;
  const handleClick = editable && onEdit ? onEdit : void 0;
  if (isEditing) {
    let content;
    if (pendingKeys && pendingKeys.length > 0) {
      content = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        pendingKeys.map((combo, i) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
          i > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-sep", children: " " }),
          /* @__PURE__ */ jsxRuntime.jsx(KeyDisplay, { combo })
        ] }, i)),
        activeKeys && activeKeys.key && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-sep", children: " \u2192 " }),
          /* @__PURE__ */ jsxRuntime.jsx(KeyDisplay, { combo: activeKeys })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: "..." })
      ] });
    } else if (activeKeys && activeKeys.key) {
      content = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(KeyDisplay, { combo: activeKeys }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: "..." })
      ] });
    } else {
      content = "...";
    }
    return /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: kbdClassName, tabIndex: editable ? 0 : void 0, children: [
      content,
      pendingKeys && pendingKeys.length > 0 && Number.isFinite(timeoutDuration) && /* @__PURE__ */ jsxRuntime.jsx(
        "span",
        {
          className: "kbd-timeout-bar",
          style: { animationDuration: `${timeoutDuration}ms` }
        },
        pendingKeys.length
      )
    ] });
  }
  const kbdEl = /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: kbdClassName, onClick: handleClick, tabIndex: editable ? 0 : void 0, onKeyDown: editable && onEdit ? (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onEdit();
    }
  } : void 0, children: [
    keySeq.length > 1 ? keySeq.map((elem, i) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
      i > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-sep", children: " " }),
      /* @__PURE__ */ jsxRuntime.jsx(SeqElemDisplay2, { elem })
    ] }, i)) : keySeq.length === 1 ? /* @__PURE__ */ jsxRuntime.jsx(SeqElemDisplay2, { elem: keySeq[0] }) : (
      // Fallback for legacy parsing
      /* @__PURE__ */ jsxRuntime.jsx(KeyDisplay, { combo: sequence[0] })
    ),
    editable && onRemove && /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        className: "kbd-remove-btn",
        onClick: (e) => {
          e.stopPropagation();
          onRemove();
        },
        "aria-label": "Remove binding",
        children: "\xD7"
      }
    ),
    editable && onAdd && /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        className: "kbd-add-inline-btn",
        onClick: (e) => {
          e.stopPropagation();
          onAdd();
        },
        "aria-label": "Add binding",
        children: "+"
      }
    )
  ] });
  return isConflict && conflictDetails ? /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: conflictDetails, children: kbdEl }) : kbdEl;
}
function parseModifierPrefix(prefix) {
  const p = prefix.toLowerCase();
  return {
    ctrl: p.includes("ctrl"),
    alt: p.includes("alt"),
    shift: p.includes("shift"),
    meta: p.includes("meta")
  };
}
function ArrowGroupRow({
  entry,
  editable,
  TooltipComponent: Tooltip,
  onStartEditing,
  renderExtraBindings,
  arrowGroupEditState,
  arrowGroupActiveKeys,
  conflicts,
  keymap,
  actionRegistry,
  ArrowIconComponent
}) {
  const isEditing = arrowGroupEditState?.groupId === entry.groupId;
  const modifiers = parseModifierPrefix(entry.modifierPrefix);
  const hasModifiers = modifiers.ctrl || modifiers.alt || modifiers.shift || modifiers.meta;
  const arrowKeys = {
    left: "arrowleft",
    right: "arrowright",
    up: "arrowup",
    down: "arrowdown"
  };
  const hasConflict = DIRECTION_ORDER.some((dir) => {
    const binding = `${entry.modifierPrefix}${arrowKeys[dir]}`;
    return conflicts.has(binding);
  });
  const conflictDetails = (() => {
    if (!hasConflict) return void 0;
    const lines = [];
    const seen = /* @__PURE__ */ new Set();
    for (const dir of DIRECTION_ORDER) {
      const binding = `${entry.modifierPrefix}${arrowKeys[dir]}`;
      const conflictActions = conflicts.get(binding);
      if (conflictActions && conflictActions.length > 1) {
        for (const line of conflictLines(entry.actionIds[dir], conflictActions, keymap, actionRegistry)) {
          if (!seen.has(line)) {
            seen.add(line);
            lines.push(line);
          }
        }
      }
    }
    return formatConflictTitle(lines) || void 0;
  })();
  const hasExtras = DIRECTION_ORDER.some((d) => (entry.extraBindings[d]?.length ?? 0) > 0);
  const renderArrows = () => {
    if (ArrowIconComponent) {
      return /* @__PURE__ */ jsxRuntime.jsx(ArrowIconComponent, { className: "kbd-key-icon kbd-arrow-group-compact" });
    }
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-arrow-group-arrows", children: DIRECTION_ORDER.map((dir) => {
      const Icon = DIRECTION_ICONS[dir];
      return /* @__PURE__ */ jsxRuntime.jsx(Icon, { className: "kbd-key-icon" }, dir);
    }) });
  };
  const kbdEl = /* @__PURE__ */ jsxRuntime.jsx(
    "kbd",
    {
      className: `kbd-kbd kbd-arrow-group-binding${editable ? " editable" : ""}${isEditing ? " editing" : ""}${hasConflict ? " conflict" : ""}`,
      onClick: editable ? () => onStartEditing(entry.groupId) : void 0,
      tabIndex: editable ? 0 : void 0,
      onKeyDown: editable ? (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStartEditing(entry.groupId);
        }
      } : void 0,
      children: isEditing ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        arrowGroupActiveKeys && (arrowGroupActiveKeys.modifiers.ctrl || arrowGroupActiveKeys.modifiers.alt || arrowGroupActiveKeys.modifiers.shift || arrowGroupActiveKeys.modifiers.meta) ? /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: renderModifierIcons(arrowGroupActiveKeys.modifiers) }) : null,
        renderArrows(),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: "..." })
      ] }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        hasModifiers && /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: renderModifierIcons(modifiers) }),
        renderArrows()
      ] })
    }
  );
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-action kbd-arrow-group-row", "data-arrow-group": entry.groupId, children: [
    entry.description ? /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: entry.description, children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: entry.label }) }) : /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: entry.label }),
    /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-action-bindings", children: [
      hasConflict && conflictDetails ? /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: conflictDetails, children: kbdEl }) : kbdEl,
      hasExtras && DIRECTION_ORDER.map((dir) => {
        const extras = entry.extraBindings[dir];
        if (!extras || extras.length === 0) return null;
        return /* @__PURE__ */ jsxRuntime.jsx(react.Fragment, { children: renderExtraBindings(entry.actionIds[dir], extras) }, dir);
      })
    ] })
  ] });
}
function ActionPairRow({
  entry,
  renderCell,
  TooltipComponent: Tooltip
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-action kbd-action-pair-row", "data-action-pair": entry.pairId, children: [
    entry.description ? /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: entry.description, children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: entry.label }) }) : /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: entry.label }),
    /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-action-bindings", children: [
      renderCell(entry.actionIds[0], entry.bindings[0]),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-pair-sep", children: "/" }),
      renderCell(entry.actionIds[1], entry.bindings[1])
    ] })
  ] });
}
function ActionTripletRow({
  entry,
  renderCell,
  TooltipComponent: Tooltip
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-action kbd-action-triplet-row", "data-action-triplet": entry.tripletId, children: [
    entry.description ? /* @__PURE__ */ jsxRuntime.jsx(Tooltip, { title: entry.description, children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: entry.label }) }) : /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: entry.label }),
    /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-action-bindings", children: [
      renderCell(entry.actionIds[0], entry.bindings[0]),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-pair-sep", children: "/" }),
      renderCell(entry.actionIds[1], entry.bindings[1]),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-pair-sep", children: "/" }),
      renderCell(entry.actionIds[2], entry.bindings[2])
    ] })
  ] });
}
function ModesSection({ modeGroups, modes, editable, allowNewModes, registry, actionRegistry, renderShortcutEntry, renderCell }) {
  const [addingToMode, setAddingToMode] = react.useState(null);
  const [searchQuery, setSearchQuery] = react.useState("");
  const [selectedIndex, setSelectedIndex] = react.useState(-1);
  const [form, setForm] = react.useState(null);
  const searchInputRef = react.useRef(null);
  const {
    getEffectiveMode,
    addActionToMode,
    removeActionFromMode,
    getBindingsForAction,
    modeCustomizations,
    createUserMode,
    updateUserMode,
    deleteUserMode
  } = registry;
  const userModes = modeCustomizations.userModes;
  const modeEntries = react.useMemo(() => {
    const grouped = new Set(modeGroups.map((g) => g.mode.id));
    const empty = [];
    for (const [id, mode] of modes) {
      if (grouped.has(id)) continue;
      empty.push({
        name: mode.config.label,
        shortcuts: [],
        mode: {
          id,
          color: mode.config.color,
          active: false,
          activationBindings: getBindingsForAction(`${exports.ACTION_MODE_PREFIX}${id}`)
        }
      });
    }
    return [...modeGroups, ...empty];
  }, [modeGroups, modes, getBindingsForAction]);
  const submitForm = react.useCallback(() => {
    if (!form) return;
    const label = form.label.trim();
    if (!label) return;
    if (form.modeId) {
      updateUserMode(form.modeId, { label, color: form.color });
    } else {
      const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "mode";
      let id = `user:${slug}`;
      for (let n = 2; modes.has(id) || userModes[id]; n++) id = `user:${slug}-${n}`;
      createUserMode(id, { label, color: form.color, actions: [] });
    }
    setForm(null);
  }, [form, modes, userModes, createUserMode, updateUserMode]);
  const renderForm = () => form && /* @__PURE__ */ jsxRuntime.jsxs(
    "form",
    {
      className: "kbd-modes-form",
      onSubmit: (e) => {
        e.preventDefault();
        submitForm();
      },
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            type: "color",
            className: "kbd-modes-form-color",
            "aria-label": "Mode color",
            value: form.color,
            onChange: (e) => setForm({ ...form, color: e.target.value })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            type: "text",
            className: "kbd-modes-form-label",
            placeholder: "Mode name",
            "aria-label": "Mode name",
            autoFocus: true,
            value: form.label,
            onChange: (e) => setForm({ ...form, label: e.target.value }),
            onKeyDown: (e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setForm(null);
              }
            }
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("button", { type: "submit", className: "kbd-modes-form-save", disabled: !form.label.trim(), children: form.modeId ? "Save" : "Create" }),
        /* @__PURE__ */ jsxRuntime.jsx("button", { type: "button", className: "kbd-modes-form-cancel", onClick: () => setForm(null), children: "Cancel" })
      ]
    }
  );
  react.useEffect(() => {
    if (addingToMode && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [addingToMode]);
  const globalActions = react.useMemo(() => {
    return Object.entries(actionRegistry).filter(([id, action]) => {
      if (id.startsWith(exports.ACTION_MODE_PREFIX)) return false;
      if (action.hideFromModal) return false;
      return !getEffectiveMode(id);
    }).map(([id, action]) => ({ id, label: action.label }));
  }, [actionRegistry, getEffectiveMode]);
  const filteredGlobalActions = react.useMemo(() => {
    if (!searchQuery) return globalActions;
    const q = searchQuery.toLowerCase();
    return globalActions.filter(
      (a) => a.id.toLowerCase().includes(q) || a.label.toLowerCase().includes(q)
    );
  }, [globalActions, searchQuery]);
  react.useEffect(() => {
    setSelectedIndex(-1);
  }, [filteredGlobalActions]);
  const addAction = react.useCallback((actionId, modeId) => {
    addActionToMode(actionId, modeId);
    setAddingToMode(null);
    setSearchQuery("");
    setSelectedIndex(-1);
  }, [addActionToMode]);
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modes-section", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modes-title-row", children: [
      /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "kbd-modes-title", children: "Modes" }),
      editable && allowNewModes && !form && /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          className: "kbd-modes-new-btn",
          onClick: () => setForm({
            modeId: null,
            label: "",
            color: USER_MODE_COLORS[Object.keys(userModes).length % USER_MODE_COLORS.length]
          }),
          children: "+ New mode"
        }
      )
    ] }),
    form?.modeId === null && renderForm(),
    modeEntries.map((group) => {
      const mode = group.mode;
      const isUserMode = !!userModes[mode.id];
      return /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: "kbd-modes-entry",
          "data-mode-id": mode.id,
          style: mode.color ? { "--kbd-mode-color": mode.color } : void 0,
          children: [
            form?.modeId === mode.id ? renderForm() : /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modes-header", children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-modes-label", style: mode.color ? { color: mode.color } : void 0, children: group.name }),
              editable ? (
                // Activation bindings, editable like any other binding
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-modes-binding kbd-modes-activation", children: renderCell(`${exports.ACTION_MODE_PREFIX}${mode.id}`, mode.activationBindings) })
              ) : mode.activationBindings.map((binding) => /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "kbd-kbd kbd-modes-binding", children: parseKeySeq(binding).map((elem, i) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
                i > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-sep", children: " " }),
                /* @__PURE__ */ jsxRuntime.jsx(SeqElemDisplay2, { elem })
              ] }, i)) }, binding)),
              mode.color && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-modes-color", style: { backgroundColor: mode.color } }),
              editable && isUserMode && /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-modes-user-actions", children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    className: "kbd-modes-edit",
                    onClick: () => setForm({ modeId: mode.id, label: group.name, color: mode.color ?? USER_MODE_COLORS[0] }),
                    "aria-label": `Edit ${group.name} mode`,
                    children: "Edit"
                  }
                ),
                /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    className: "kbd-modes-delete",
                    onClick: () => deleteUserMode(mode.id),
                    "aria-label": `Delete ${group.name} mode`,
                    children: "Delete"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modes-shortcuts", children: [
              group.shortcuts.map((entry) => {
                const entryKey = entry.type === "action" ? entry.actionId : entry.type === "arrowGroup" ? entry.groupId : entry.type === "actionPair" ? entry.pairId : entry.tripletId;
                const actionIdForRemove = entry.type === "action" ? entry.actionId : entry.type === "arrowGroup" ? entry.actionIds.left : entry.actionIds[0];
                const entryLabel = entry.label;
                return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modes-action-row", children: [
                  renderShortcutEntry(entry),
                  editable && /* @__PURE__ */ jsxRuntime.jsx(
                    "button",
                    {
                      className: "kbd-modes-remove",
                      onClick: () => removeActionFromMode(actionIdForRemove, mode.id),
                      "aria-label": `Remove ${entryLabel} from ${group.name}`,
                      title: "Remove from mode",
                      children: "\xD7"
                    }
                  )
                ] }, entryKey);
              }),
              group.shortcuts.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-modes-empty", children: "No actions" })
            ] }),
            editable && (addingToMode === mode.id ? /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modes-add-panel", children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                "input",
                {
                  ref: searchInputRef,
                  type: "text",
                  className: "kbd-modes-search",
                  placeholder: "Search actions...",
                  value: searchQuery,
                  onChange: (e) => setSearchQuery(e.target.value),
                  onKeyDown: (e) => {
                    const items = filteredGlobalActions.slice(0, 8);
                    if (e.key === "Escape") {
                      setAddingToMode(null);
                      setSearchQuery("");
                      setSelectedIndex(-1);
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setSelectedIndex((prev) => Math.max(prev - 1, -1));
                    } else if (e.key === "Enter" && selectedIndex >= 0 && selectedIndex < items.length) {
                      e.preventDefault();
                      addAction(items[selectedIndex].id, mode.id);
                    }
                  }
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsxs("ul", { className: "kbd-modes-search-results", children: [
                filteredGlobalActions.slice(0, 8).map((action, i) => /* @__PURE__ */ jsxRuntime.jsx("li", { children: /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    className: `kbd-modes-search-item${i === selectedIndex ? " selected" : ""}`,
                    onClick: () => addAction(action.id, mode.id),
                    children: action.label
                  }
                ) }, action.id)),
                filteredGlobalActions.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("li", { className: "kbd-modes-no-results", children: "No global actions found" })
              ] })
            ] }) : /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                className: "kbd-modes-add-btn",
                onClick: () => {
                  setAddingToMode(mode.id);
                  setSearchQuery("");
                  setSelectedIndex(-1);
                },
                children: "+ Add action..."
              }
            ))
          ]
        },
        mode.id
      );
    })
  ] });
}
function ShortcutsModalBody({
  keymap: keymapProp,
  defaults: defaultsProp,
  labels: labelsProp,
  descriptions: descriptionsProp,
  groups: groupNamesProp,
  groupOrder,
  groupRenderers,
  isOpen,
  onClose,
  editable: editableProp = false,
  userModes: userModesProp,
  onBindingChange,
  onBindingAdd,
  onBindingRemove,
  onReset,
  onExport,
  onImport,
  multipleBindings = true,
  children,
  backdropClassName = "kbd-backdrop",
  modalClassName = "kbd-modal",
  title = "Keyboard Shortcuts",
  hint,
  showUnbound,
  TooltipComponent: TooltipComponentProp = DefaultTooltip,
  arrowIcon: arrowIconProp,
  footerContent
}) {
  const ctx = useMaybeHotkeysContext();
  const ArrowIconComponent = react.useMemo(() => {
    if (!arrowIconProp) return null;
    if (typeof arrowIconProp === "string") {
      switch (arrowIconProp) {
        case "move":
          return ArrowsMove;
        case "dpad":
          return ArrowsDpad;
        case "double":
          return ArrowsDouble;
        default:
          return null;
      }
    }
    return arrowIconProp;
  }, [arrowIconProp]);
  const [isTouchDevice, setIsTouchDevice] = react.useState(false);
  react.useEffect(() => {
    if (typeof window === "undefined") return;
    const hasHover = window.matchMedia("(hover: hover)").matches;
    setIsTouchDevice(!hasHover);
  }, []);
  const editable = editableProp && !isTouchDevice;
  const contextLabels = react.useMemo(() => {
    const registry = ctx?.registry.actionRegistry;
    if (!registry) return void 0;
    const labels2 = {};
    for (const [id, action] of Object.entries(registry)) {
      labels2[id] = action.label;
    }
    return labels2;
  }, [ctx?.registry.actionRegistry]);
  const contextDescriptions = react.useMemo(() => {
    const registry = ctx?.registry.actionRegistry;
    if (!registry) return void 0;
    const descriptions2 = {};
    for (const [id, action] of Object.entries(registry)) {
      if (action.description) descriptions2[id] = action.description;
    }
    return descriptions2;
  }, [ctx?.registry.actionRegistry]);
  const contextGroups = react.useMemo(() => {
    const registry = ctx?.registry.actionRegistry;
    if (!registry) return void 0;
    const groups = {};
    for (const action of Object.values(registry)) {
      if (action.group) {
        const prefix = action.group.toLowerCase().replace(/[\s-]/g, "");
        groups[prefix] = action.group;
      }
    }
    return groups;
  }, [ctx?.registry.actionRegistry]);
  const keymap = keymapProp ?? ctx?.registry.keymap ?? {};
  const defaults = defaultsProp;
  const labels = labelsProp ?? contextLabels;
  const descriptions = descriptionsProp ?? contextDescriptions;
  const groupNames = groupNamesProp ?? contextGroups;
  const handleBindingChange = onBindingChange ?? (ctx ? (action, oldKey, newKey) => {
    if (oldKey) ctx.registry.removeBinding(action, oldKey);
    ctx.registry.setBinding(action, newKey);
  } : void 0);
  const handleBindingAdd = onBindingAdd ?? (ctx ? (action, key) => {
    ctx.registry.setBinding(action, key);
  } : void 0);
  const handleBindingRemove = onBindingRemove ?? (ctx ? (action, key) => {
    ctx.registry.removeBinding(action, key);
  } : void 0);
  const handleReset = onReset ?? (ctx ? () => {
    ctx.registry.resetOverrides();
  } : void 0);
  const modalRef = react.useRef(null);
  const importInputRef = react.useRef(null);
  const [importError, setImportError] = react.useState(null);
  const modeCusts = ctx?.registry.modeCustomizations;
  const hasCustomizations = ctx ? Object.keys(ctx.registry.overrides).length > 0 || Object.keys(ctx.registry.removedDefaults).length > 0 || modeCusts && (Object.keys(modeCusts.additions).length > 0 || Object.keys(modeCusts.removals).length > 0 || Object.keys(modeCusts.userModes).length > 0) : false;
  const handleExport = onExport ?? (ctx ? () => {
    const data = ctx.registry.exportBindings();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const appName = ctx.storageKey.replace(/[^a-zA-Z0-9-_]/g, "-");
    a.download = `${appName}-shortcuts-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } : void 0);
  const handleImport = onImport ?? (ctx ? async (file) => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      ctx.registry.importBindings(data);
      setImportError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to import bindings";
      setImportError(message);
    }
  } : void 0);
  const handleFileChange = react.useCallback((e) => {
    const file = e.target.files?.[0];
    if (file && handleImport) {
      handleImport(file);
    }
    if (importInputRef.current) {
      importInputRef.current.value = "";
    }
  }, [handleImport]);
  const [editingAction, setEditingAction] = react.useState(null);
  const [editingKey, setEditingKey] = react.useState(null);
  const [addingAction, setAddingAction] = react.useState(null);
  const [addAfterKey, setAddAfterKey] = react.useState(null);
  const [pendingConflict, setPendingConflict] = react.useState(null);
  const [hasPendingConflictState, setHasPendingConflictState] = react.useState(false);
  const [arrowGroupEditState, setArrowGroupEditState] = react.useState(null);
  const [arrowGroupActiveKeys, setArrowGroupActiveKeys] = react.useState(null);
  const arrowGroupEditRef = react.useRef(null);
  const editingActionRef = react.useRef(null);
  const editingKeyRef = react.useRef(null);
  const addingActionRef = react.useRef(null);
  const addAfterKeyRef = react.useRef(null);
  const setIsEditingBindingRef = react.useRef(ctx?.setIsEditingBinding);
  setIsEditingBindingRef.current = ctx?.setIsEditingBinding;
  const conflicts = react.useMemo(() => findConflicts(keymap, ctx?.registry.getEffectiveMode), [keymap, ctx?.registry.getEffectiveMode]);
  const actionBindings = react.useMemo(() => getActionBindings(keymap), [keymap]);
  const close = react.useCallback(() => {
    setEditingAction(null);
    setEditingKey(null);
    setAddingAction(null);
    setAddAfterKey(null);
    editingActionRef.current = null;
    editingKeyRef.current = null;
    addingActionRef.current = null;
    addAfterKeyRef.current = null;
    setPendingConflict(null);
    arrowGroupEditRef.current = null;
    setArrowGroupEditState(null);
    setArrowGroupActiveKeys(null);
    onClose();
  }, [onClose]);
  const checkConflict = react.useCallback((newKey, forAction) => {
    const existingActions = keymap[newKey];
    if (!existingActions) return null;
    const actions = Array.isArray(existingActions) ? existingActions : [existingActions];
    const conflicts2 = actions.filter((a) => a !== forAction);
    return conflicts2.length > 0 ? conflicts2 : null;
  }, [keymap]);
  const combinationsEqual2 = react.useCallback((a, b) => {
    return a.key === b.key && a.modifiers.ctrl === b.modifiers.ctrl && a.modifiers.alt === b.modifiers.alt && a.modifiers.shift === b.modifiers.shift && a.modifiers.meta === b.modifiers.meta;
  }, []);
  const isSequencePrefix = react.useCallback((a, b) => {
    if (a.length >= b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!combinationsEqual2(a[i], b[i])) return false;
    }
    return true;
  }, [combinationsEqual2]);
  const sequencesEqual = react.useCallback((a, b) => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!combinationsEqual2(a[i], b[i])) return false;
    }
    return true;
  }, [combinationsEqual2]);
  const { isRecording, startRecording, cancel, pendingKeys, activeKeys, sequenceTimeout } = useRecordHotkey({
    onCapture: react.useCallback(
      (_sequence, display) => {
        const currentAddingAction = addingActionRef.current;
        const currentEditingAction = editingActionRef.current;
        const currentEditingKey = editingKeyRef.current;
        const actionToUpdate = currentAddingAction || currentEditingAction;
        if (!actionToUpdate) return;
        const conflictActions = checkConflict(display.id, actionToUpdate);
        if (conflictActions && conflictActions.length > 0) {
          setPendingConflict({
            action: actionToUpdate,
            key: display.id,
            conflictsWith: conflictActions
          });
          return;
        }
        if (currentAddingAction) {
          handleBindingAdd?.(currentAddingAction, display.id);
        } else if (currentEditingAction && currentEditingKey) {
          handleBindingChange?.(currentEditingAction, currentEditingKey, display.id);
        }
        editingActionRef.current = null;
        editingKeyRef.current = null;
        addingActionRef.current = null;
        addAfterKeyRef.current = null;
        setEditingAction(null);
        setEditingKey(null);
        setAddingAction(null);
        setAddAfterKey(null);
        setIsEditingBindingRef.current?.(false);
      },
      [checkConflict, handleBindingChange, handleBindingAdd]
    ),
    onCancel: react.useCallback(() => {
      editingActionRef.current = null;
      editingKeyRef.current = null;
      addingActionRef.current = null;
      addAfterKeyRef.current = null;
      setEditingAction(null);
      setEditingKey(null);
      setAddingAction(null);
      setAddAfterKey(null);
      setPendingConflict(null);
      setIsEditingBindingRef.current?.(false);
    }, []),
    // Tab to next/prev editable kbd and start editing
    onTab: react.useCallback(() => {
      const editables = Array.from(document.querySelectorAll(".kbd-kbd.editable, .kbd-kbd.editing"));
      const current = document.querySelector(".kbd-kbd.editing");
      const currentIndex = current ? editables.indexOf(current) : -1;
      const nextIndex = (currentIndex + 1) % editables.length;
      const next = editables[nextIndex];
      if (next) {
        next.focus();
        next.click();
      }
    }, []),
    onShiftTab: react.useCallback(() => {
      const editables = Array.from(document.querySelectorAll(".kbd-kbd.editable, .kbd-kbd.editing"));
      const current = document.querySelector(".kbd-kbd.editing");
      const currentIndex = current ? editables.indexOf(current) : -1;
      const prevIndex = currentIndex <= 0 ? editables.length - 1 : currentIndex - 1;
      const prev = editables[prevIndex];
      if (prev) {
        prev.focus();
        prev.click();
      }
    }, []),
    pauseTimeout: pendingConflict !== null || hasPendingConflictState
  });
  const startEditingBinding = react.useCallback(
    (action, key) => {
      addingActionRef.current = null;
      editingActionRef.current = action;
      editingKeyRef.current = key;
      setAddingAction(null);
      setEditingAction(action);
      setEditingKey(key);
      setPendingConflict(null);
      ctx?.setIsEditingBinding(true);
      startRecording();
    },
    [startRecording, ctx?.setIsEditingBinding]
  );
  const startAddingBinding = react.useCallback(
    (action) => {
      editingActionRef.current = null;
      editingKeyRef.current = null;
      addingActionRef.current = action;
      addAfterKeyRef.current = null;
      setEditingAction(null);
      setEditingKey(null);
      setAddingAction(action);
      setAddAfterKey(null);
      setPendingConflict(null);
      ctx?.setIsEditingBinding(true);
      startRecording();
    },
    [startRecording, ctx?.setIsEditingBinding]
  );
  const startAddingAfter = react.useCallback(
    (action, afterKey) => {
      editingActionRef.current = null;
      editingKeyRef.current = null;
      addingActionRef.current = action;
      addAfterKeyRef.current = afterKey;
      setEditingAction(null);
      setEditingKey(null);
      setAddingAction(action);
      setAddAfterKey(afterKey);
      setPendingConflict(null);
      ctx?.setIsEditingBinding(true);
      startRecording();
    },
    [startRecording, ctx?.setIsEditingBinding]
  );
  const startEditing = react.useCallback(
    (action, bindingIndex) => {
      const bindings = actionBindings.get(action) ?? [];
      if (bindingIndex !== void 0 && bindings[bindingIndex]) {
        startEditingBinding(action, bindings[bindingIndex]);
      } else {
        startAddingBinding(action);
      }
    },
    [actionBindings, startEditingBinding, startAddingBinding]
  );
  const cancelEditing = react.useCallback(() => {
    cancel();
    editingActionRef.current = null;
    editingKeyRef.current = null;
    addingActionRef.current = null;
    addAfterKeyRef.current = null;
    setEditingAction(null);
    setEditingKey(null);
    setAddingAction(null);
    setAddAfterKey(null);
    setPendingConflict(null);
    ctx?.setIsEditingBinding(false);
  }, [cancel, ctx?.setIsEditingBinding]);
  const startArrowGroupEditing = react.useCallback((groupId) => {
    dbg.recording("arrow group edit start: %s", groupId);
    cancelEditing();
    arrowGroupEditRef.current = { groupId };
    setArrowGroupEditState({ groupId });
    setArrowGroupActiveKeys(null);
    ctx?.setIsEditingBinding(true);
  }, [cancelEditing, ctx?.setIsEditingBinding]);
  const cancelArrowGroupEditing = react.useCallback(() => {
    dbg.recording("arrow group edit cancel");
    arrowGroupEditRef.current = null;
    setArrowGroupEditState(null);
    setArrowGroupActiveKeys(null);
    ctx?.setIsEditingBinding(false);
  }, [ctx?.setIsEditingBinding]);
  const removeBinding = react.useCallback(
    (action, key) => {
      handleBindingRemove?.(action, key);
    },
    [handleBindingRemove]
  );
  const reset = react.useCallback(() => {
    handleReset?.();
  }, [handleReset]);
  const pendingConflictInfo = react.useMemo(() => {
    if (!isRecording || pendingKeys.length === 0) {
      return { hasConflict: false, conflictingKeys: /* @__PURE__ */ new Set() };
    }
    const conflictingKeys = /* @__PURE__ */ new Set();
    for (const key of Object.keys(keymap)) {
      if (editingKey && key.toLowerCase() === editingKey.toLowerCase()) continue;
      const keySequence = parseHotkeyString(key);
      if (sequencesEqual(pendingKeys, keySequence)) {
        conflictingKeys.add(key);
        continue;
      }
      if (isSequencePrefix(pendingKeys, keySequence)) {
        conflictingKeys.add(key);
        continue;
      }
      if (isSequencePrefix(keySequence, pendingKeys)) {
        conflictingKeys.add(key);
      }
    }
    return { hasConflict: conflictingKeys.size > 0, conflictingKeys };
  }, [isRecording, pendingKeys, keymap, editingKey, sequencesEqual, isSequencePrefix]);
  react.useEffect(() => {
    setHasPendingConflictState(pendingConflictInfo.hasConflict);
  }, [pendingConflictInfo.hasConflict]);
  const renderEditableKbd = react.useCallback(
    (actionId, key, showRemove = false) => {
      const isEditingThis = editingAction === actionId && editingKey === key && !addingAction;
      const conflictActions = conflicts.get(key);
      const isConflict = conflictActions && conflictActions.length > 1;
      const conflictDetails = isConflict ? buildConflictTitle(actionId, conflictActions, keymap, ctx?.registry.actionRegistry) : void 0;
      const isDefault = defaults ? (() => {
        const defaultAction = defaults[key];
        if (!defaultAction) return false;
        const defaultActions = Array.isArray(defaultAction) ? defaultAction : [defaultAction];
        return defaultActions.includes(actionId);
      })() : true;
      const isPendingConflict = pendingConflictInfo.conflictingKeys.has(key);
      const isProtected = ctx?.registry.actionRegistry?.[actionId]?.protected ?? false;
      return /* @__PURE__ */ jsxRuntime.jsx(
        BindingDisplay2,
        {
          binding: key,
          editable,
          isEditing: isEditingThis,
          isConflict,
          conflictDetails,
          isPendingConflict,
          isDefault,
          onEdit: () => {
            if (isRecording && !(editingAction === actionId && editingKey === key)) {
              if (pendingKeys.length > 0) {
                const display = formatCombination(pendingKeys);
                const currentAddingAction = addingActionRef.current;
                const currentEditingAction = editingActionRef.current;
                const currentEditingKey = editingKeyRef.current;
                if (currentAddingAction) {
                  handleBindingAdd?.(currentAddingAction, display.id);
                } else if (currentEditingAction && currentEditingKey) {
                  handleBindingChange?.(currentEditingAction, currentEditingKey, display.id);
                }
              }
              cancel();
            }
            startEditingBinding(actionId, key);
          },
          onRemove: editable && showRemove && !isProtected ? () => removeBinding(actionId, key) : void 0,
          onAdd: editable && multipleBindings ? () => startAddingAfter(actionId, key) : void 0,
          pendingKeys,
          activeKeys,
          timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
        },
        key
      );
    },
    [editingAction, editingKey, addingAction, conflicts, keymap, defaults, editable, startEditingBinding, startAddingAfter, removeBinding, pendingKeys, activeKeys, isRecording, cancel, handleBindingAdd, handleBindingChange, sequenceTimeout, pendingConflictInfo, multipleBindings, ctx?.registry.actionRegistry]
  );
  const renderAddButton = react.useCallback(
    (actionId) => {
      const isAddingThis = addingAction === actionId;
      if (isAddingThis) {
        return /* @__PURE__ */ jsxRuntime.jsx(
          BindingDisplay2,
          {
            binding: "",
            isEditing: true,
            isPendingConflict: pendingConflictInfo.hasConflict,
            pendingKeys,
            activeKeys,
            timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
          }
        );
      }
      return /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          className: "kbd-add-btn",
          onClick: () => {
            if (isRecording && !isAddingThis) {
              if (pendingKeys.length > 0) {
                const display = formatCombination(pendingKeys);
                const currentAddingAction = addingActionRef.current;
                const currentEditingAction = editingActionRef.current;
                const currentEditingKey = editingKeyRef.current;
                if (currentAddingAction) {
                  handleBindingAdd?.(currentAddingAction, display.id);
                } else if (currentEditingAction && currentEditingKey) {
                  handleBindingChange?.(currentEditingAction, currentEditingKey, display.id);
                }
              }
              cancel();
            }
            startAddingBinding(actionId);
          },
          children: "+"
        }
      );
    },
    [addingAction, pendingKeys, activeKeys, startAddingBinding, isRecording, cancel, handleBindingAdd, handleBindingChange, sequenceTimeout, pendingConflictInfo]
  );
  const renderCell = react.useCallback(
    (actionId, keys) => {
      const isAddingThis = addingAction === actionId;
      const showStandaloneAdd = editable && keys.length === 0;
      return /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-action-bindings", children: [
        keys.map((key) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
          renderEditableKbd(actionId, key, true),
          isAddingThis && addAfterKey === key && /* @__PURE__ */ jsxRuntime.jsx(
            BindingDisplay2,
            {
              binding: "",
              isEditing: true,
              isPendingConflict: pendingConflictInfo.hasConflict,
              pendingKeys,
              activeKeys,
              timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
            }
          )
        ] }, key)),
        isAddingThis && addAfterKey === null && /* @__PURE__ */ jsxRuntime.jsx(
          BindingDisplay2,
          {
            binding: "",
            isEditing: true,
            isPendingConflict: pendingConflictInfo.hasConflict,
            pendingKeys,
            activeKeys,
            timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
          }
        ),
        showStandaloneAdd && !isAddingThis && renderAddButton(actionId)
      ] });
    },
    [renderEditableKbd, renderAddButton, editable, addingAction, addAfterKey, pendingKeys, activeKeys, sequenceTimeout, pendingConflictInfo]
  );
  const groupRendererProps = react.useMemo(() => ({
    renderCell,
    renderEditableKbd,
    renderAddButton,
    startEditing: startEditingBinding,
    startAdding: startAddingBinding,
    removeBinding,
    isRecording,
    editingAction,
    editingKey,
    addingAction
  }), [renderCell, renderEditableKbd, renderAddButton, startEditingBinding, startAddingBinding, removeBinding, isRecording, editingAction, editingKey, addingAction]);
  useHotkeys(
    { escape: "closeShortcuts" },
    { closeShortcuts: close },
    { enabled: isOpen }
  );
  react.useEffect(() => {
    if (!isOpen || !editingAction && !addingAction) return;
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelEditing();
      }
    };
    window.addEventListener("keydown", handleEscape, true);
    return () => window.removeEventListener("keydown", handleEscape, true);
  }, [isOpen, editingAction, addingAction, cancelEditing]);
  react.useEffect(() => {
    if (!isOpen || !ctx) return;
    const handleMetaK = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        e.stopPropagation();
        close();
        ctx.openOmnibar();
      }
    };
    window.addEventListener("keydown", handleMetaK, true);
    return () => window.removeEventListener("keydown", handleMetaK, true);
  }, [isOpen, ctx, close]);
  react.useEffect(() => {
    if (isOpen) modalRef.current?.focus();
  }, [isOpen]);
  const handleBackdropClick = react.useCallback(
    (e) => {
      if (e.target === e.currentTarget) {
        close();
      }
    },
    [close]
  );
  const handleModalClick = react.useCallback(
    (e) => {
      if (arrowGroupEditState) {
        const target2 = e.target;
        if (!target2.closest(".kbd-arrow-group-binding")) {
          cancelArrowGroupEditing();
        }
        return;
      }
      if (!editingAction && !addingAction) return;
      const target = e.target;
      if (target.closest(".kbd-kbd.editing")) return;
      if (target.closest(".kbd-kbd.editable")) return;
      if (target.closest(".kbd-add-btn")) return;
      if (target.closest(".kbd-add-inline-btn")) return;
      cancelEditing();
    },
    [editingAction, addingAction, cancelEditing, arrowGroupEditState, cancelArrowGroupEditing]
  );
  const effectiveShowUnbound = showUnbound ?? editable;
  const shortcutGroups = react.useMemo(
    () => organizeShortcuts(keymap, labels, descriptions, groupNames, groupOrder, ctx?.registry.actionRegistry, effectiveShowUnbound, ctx?.modes, ctx?.activeMode, ctx?.registry.getEffectiveMode, ctx?.registry.actions),
    [keymap, labels, descriptions, groupNames, groupOrder, ctx?.registry.actionRegistry, effectiveShowUnbound, ctx?.modes, ctx?.activeMode, ctx?.registry.getEffectiveMode, ctx?.registry.actions]
  );
  react.useEffect(() => {
    if (!arrowGroupEditState) return;
    const handleKeyDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        cancelArrowGroupEditing();
        return;
      }
      const isArrow = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key);
      if (isArrow || e.key === "Enter") {
        const currentRef = arrowGroupEditRef.current;
        if (!currentRef) return;
        dbg.recording("arrow group confirm: %s (key: %s)", currentRef.groupId, e.key);
        const mods = [];
        if (e.ctrlKey) mods.push("ctrl");
        if (e.altKey) mods.push("alt");
        if (e.shiftKey) mods.push("shift");
        if (e.metaKey) mods.push("meta");
        const modPrefix = mods.length > 0 ? mods.join("+") + "+" : "";
        for (const group of shortcutGroups) {
          for (const entry of group.shortcuts) {
            if (entry.type === "arrowGroup" && entry.groupId === currentRef.groupId) {
              const arrowKeys = {
                left: "arrowleft",
                right: "arrowright",
                up: "arrowup",
                down: "arrowdown"
              };
              for (const dir of DIRECTION_ORDER) {
                const actionId = entry.actionIds[dir];
                const oldArrowBinding = `${entry.modifierPrefix}${arrowKeys[dir]}`;
                const newArrowBinding = `${modPrefix}${arrowKeys[dir]}`;
                if (oldArrowBinding !== newArrowBinding) {
                  handleBindingChange?.(actionId, oldArrowBinding, newArrowBinding);
                }
              }
              break;
            }
          }
        }
        cancelArrowGroupEditing();
        return;
      }
      if (!["Control", "Alt", "Shift", "Meta"].includes(e.key)) {
        cancelArrowGroupEditing();
        return;
      }
      dbg.recording("arrow group modifier update: ctrl=%s alt=%s shift=%s meta=%s", e.ctrlKey, e.altKey, e.shiftKey, e.metaKey);
      setArrowGroupActiveKeys({
        key: "",
        modifiers: {
          ctrl: e.ctrlKey,
          alt: e.altKey,
          shift: e.shiftKey,
          meta: e.metaKey
        }
      });
    };
    const handleKeyUp = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) {
        setArrowGroupActiveKeys({
          key: "",
          modifiers: {
            ctrl: e.ctrlKey,
            alt: e.altKey,
            shift: e.shiftKey,
            meta: e.metaKey
          }
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
    };
  }, [arrowGroupEditState, shortcutGroups, handleBindingChange, cancelArrowGroupEditing]);
  if (!isOpen) return null;
  if (children) {
    return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: children({
      groups: shortcutGroups,
      close,
      editable,
      editingAction,
      editingBindingIndex: null,
      // deprecated, use editingKey
      pendingKeys,
      activeKeys,
      conflicts,
      startEditing,
      cancelEditing,
      removeBinding,
      reset
    }) });
  }
  const renderShortcutEntry = (entry) => {
    if (entry.type === "arrowGroup") {
      return /* @__PURE__ */ jsxRuntime.jsx(
        ArrowGroupRow,
        {
          entry,
          editable,
          TooltipComponent: TooltipComponentProp,
          onStartEditing: startArrowGroupEditing,
          renderExtraBindings: (actionId2, bindings2) => /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: bindings2.map((key) => renderEditableKbd(actionId2, key, true)) }),
          arrowGroupEditState,
          arrowGroupActiveKeys,
          conflicts,
          keymap,
          actionRegistry: ctx?.registry.actionRegistry,
          ArrowIconComponent
        },
        entry.groupId
      );
    }
    if (entry.type === "actionPair") {
      return /* @__PURE__ */ jsxRuntime.jsx(
        ActionPairRow,
        {
          entry,
          renderCell,
          TooltipComponent: TooltipComponentProp
        },
        entry.pairId
      );
    }
    if (entry.type === "actionTriplet") {
      return /* @__PURE__ */ jsxRuntime.jsx(
        ActionTripletRow,
        {
          entry,
          renderCell,
          TooltipComponent: TooltipComponentProp
        },
        entry.tripletId
      );
    }
    const { actionId, label, description, bindings } = entry;
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-action", children: [
      description ? /* @__PURE__ */ jsxRuntime.jsx(TooltipComponentProp, { title: description, children: /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: label }) }) : /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-action-label", children: label }),
      renderCell(actionId, bindings)
    ] }, actionId);
  };
  const renderGroup = (group) => {
    const customRenderer = groupRenderers?.[group.name];
    if (customRenderer) {
      return customRenderer({ group, ...groupRendererProps });
    }
    return group.shortcuts.map(renderShortcutEntry);
  };
  return /* @__PURE__ */ jsxRuntime.jsx(TooltipContext.Provider, { value: TooltipComponentProp, children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: backdropClassName, onClick: handleBackdropClick, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: modalRef, className: modalClassName, role: "dialog", "aria-modal": "true", "aria-label": "Keyboard shortcuts", tabIndex: -1, onClick: handleModalClick, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modal-header", children: [
      /* @__PURE__ */ jsxRuntime.jsx("h2", { className: "kbd-modal-title", children: title }),
      /* @__PURE__ */ jsxRuntime.jsx("button", { className: "kbd-modal-close", onClick: close, "aria-label": "Close", children: "\xD7" })
    ] }),
    hint && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "kbd-hint", children: hint }),
    importError && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-import-error", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { children: importError }),
      /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: () => setImportError(null), "aria-label": "Dismiss error", children: "\xD7" })
    ] }),
    shortcutGroups.filter((g) => !g.mode).map((group) => /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: "kbd-group",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("h3", { className: "kbd-group-title", children: group.name }),
          renderGroup(group)
        ]
      },
      group.name
    )),
    ctx && (() => {
      const allowNewModes = userModesProp ?? ctx.modes.size > 0;
      if (ctx.modes.size === 0 && !(editable && allowNewModes)) return null;
      return /* @__PURE__ */ jsxRuntime.jsx(
        ModesSection,
        {
          modeGroups: shortcutGroups.filter((g) => g.mode),
          modes: ctx.modes,
          editable,
          allowNewModes,
          registry: ctx.registry,
          actionRegistry: ctx.registry.actionRegistry,
          renderShortcutEntry,
          renderCell
        }
      );
    })(),
    editable && (handleExport || handleImport || handleReset) && (footerContent !== null && (footerContent ? footerContent({
      exportBindings: hasCustomizations ? handleExport : void 0,
      importBindings: handleImport ? () => importInputRef.current?.click() : void 0,
      resetBindings: hasCustomizations ? reset : void 0,
      importInputRef,
      handleFileChange
    }) : /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-modal-footer", children: [
      handleExport && /* @__PURE__ */ jsxRuntime.jsx(TooltipComponentProp, { title: hasCustomizations ? "Export bindings" : "No customizations to export", children: /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          className: "kbd-footer-btn",
          onClick: handleExport,
          disabled: !hasCustomizations,
          children: [
            /* @__PURE__ */ jsxRuntime.jsx(DownloadIcon, {}),
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: "Export" })
          ]
        }
      ) }),
      handleImport && /* @__PURE__ */ jsxRuntime.jsx(TooltipComponentProp, { title: "Import bindings", children: /* @__PURE__ */ jsxRuntime.jsxs("button", { className: "kbd-footer-btn", onClick: () => importInputRef.current?.click(), children: [
        /* @__PURE__ */ jsxRuntime.jsx(UploadIcon, {}),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: "Import" })
      ] }) }),
      handleReset && /* @__PURE__ */ jsxRuntime.jsx(TooltipComponentProp, { title: hasCustomizations ? "Reset to defaults" : "No customizations to reset", children: /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          className: "kbd-footer-btn",
          onClick: reset,
          disabled: !hasCustomizations,
          children: [
            /* @__PURE__ */ jsxRuntime.jsx(ResetIcon, {}),
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: "Reset" })
          ]
        }
      ) })
    ] }))),
    handleImport && /* @__PURE__ */ jsxRuntime.jsx(
      "input",
      {
        type: "file",
        accept: ".json,application/json",
        ref: importInputRef,
        onChange: handleFileChange,
        style: { display: "none" }
      }
    ),
    pendingConflict && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-conflict-warning", style: {
      padding: "12px",
      marginTop: "16px",
      backgroundColor: "var(--kbd-warning-bg)",
      borderRadius: "var(--kbd-radius-sm)",
      border: "1px solid var(--kbd-warning)"
    }, children: [
      /* @__PURE__ */ jsxRuntime.jsxs("p", { style: { margin: "0 0 8px", color: "var(--kbd-warning)" }, children: [
        "This key is already bound to: ",
        pendingConflict.conflictsWith.join(", ")
      ] }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "flex", gap: "8px" }, children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            onClick: () => {
              if (addingActionRef.current) {
                handleBindingAdd?.(pendingConflict.action, pendingConflict.key);
              } else if (editingKeyRef.current) {
                handleBindingChange?.(pendingConflict.action, editingKeyRef.current, pendingConflict.key);
              }
              editingActionRef.current = null;
              editingKeyRef.current = null;
              addingActionRef.current = null;
              setEditingAction(null);
              setEditingKey(null);
              setAddingAction(null);
              setPendingConflict(null);
            },
            style: {
              padding: "4px 12px",
              backgroundColor: "var(--kbd-accent)",
              color: "white",
              border: "none",
              borderRadius: "var(--kbd-radius-sm)",
              cursor: "pointer"
            },
            children: "Override"
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            onClick: cancelEditing,
            style: {
              padding: "4px 12px",
              backgroundColor: "var(--kbd-bg-secondary)",
              border: "1px solid var(--kbd-border)",
              borderRadius: "var(--kbd-radius-sm)",
              cursor: "pointer"
            },
            children: "Cancel"
          }
        )
      ] })
    ] })
  ] }) }) });
}
var DefaultTooltip, DownloadIcon, UploadIcon, ResetIcon, TooltipContext, CONFLICT_RELATIONS, DIRECTION_ICONS, DIRECTION_ORDER, USER_MODE_COLORS;
var init_ShortcutsModal = __esm({
  "src/ShortcutsModal.tsx"() {
    init_constants();
    init_debug();
    init_HotkeysProvider();
    init_KeyElements();
    init_KeyIcons();
    init_useHotkeys();
    init_useRecordHotkey();
    init_utils();
    DefaultTooltip = ({ title, children }) => /* @__PURE__ */ jsxRuntime.jsx("span", { title, style: { display: "contents" }, children });
    DownloadIcon = () => /* @__PURE__ */ jsxRuntime.jsxs("svg", { className: "kbd-footer-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
      /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
      /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "7 10 12 15 17 10" }),
      /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "12", y1: "15", x2: "12", y2: "3" })
    ] });
    UploadIcon = () => /* @__PURE__ */ jsxRuntime.jsxs("svg", { className: "kbd-footer-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
      /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
      /* @__PURE__ */ jsxRuntime.jsx("polyline", { points: "17 8 12 3 7 8" }),
      /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "12", y1: "3", x2: "12", y2: "15" })
    ] });
    ResetIcon = () => /* @__PURE__ */ jsxRuntime.jsxs("svg", { className: "kbd-footer-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
      /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }),
      /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M3 3v5h5" })
    ] });
    TooltipContext = react.createContext(DefaultTooltip);
    CONFLICT_RELATIONS = [
      ["conflicts with: ", "also matches"],
      ["has prefix: ", "shares a prefix with"],
      ["prefix of: ", "is a prefix of"]
    ];
    DIRECTION_ICONS = { left: Left, right: Right, up: Up, down: Down };
    DIRECTION_ORDER = ["left", "right", "up", "down"];
    USER_MODE_COLORS = ["#ff9800", "#ab47bc", "#26a69a", "#ef5350", "#5c6bc0", "#9ccc65"];
  }
});
function Highlight({ text, ranges, className = "kbd-omnibar-match" }) {
  if (!ranges?.length) return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: text });
  const parts = [];
  let pos = 0;
  for (const [start, end] of ranges) {
    if (start > pos) parts.push(text.slice(pos, start));
    parts.push(/* @__PURE__ */ jsxRuntime.jsx("mark", { className, children: text.slice(start, end) }, start));
    pos = end;
  }
  if (pos < text.length) parts.push(text.slice(pos));
  return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: parts.map((p, i) => /* @__PURE__ */ jsxRuntime.jsx(react.Fragment, { children: p }, i)) });
}
function contextMatch(matches, fields = exports.SNIPPET_FIELDS) {
  if (!matches.length || matches[0].field === "label" && !matches[0].partial) return void 0;
  const candidates = matches.filter((m) => fields.includes(m.field));
  return candidates.find((m) => !m.partial) ?? candidates[0];
}
function ResultSnippet({ matches, fields, radius }) {
  const match = contextMatch(matches, fields);
  if (!match) return null;
  const s = snippet(match.text, match.ranges, { radius });
  return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-snippet", "data-field": match.field, children: /* @__PURE__ */ jsxRuntime.jsx(Highlight, { text: s.text, ranges: s.ranges }) });
}
function entrySnippets(s, query) {
  if (s === void 0) return [];
  const list = typeof s === "string" ? [{ text: s }] : Array.isArray(s) ? s : [s];
  return list.map((h) => ({ ...h, ranges: h.ranges ?? termRanges(h.text, query) }));
}
function EntrySnippet({ snippet: s, query, radius = 80 }) {
  const [first] = entrySnippets(s, query);
  if (!first) return null;
  const w = snippet(first.text, first.ranges, { radius });
  return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-snippet", "data-field": "snippet", children: /* @__PURE__ */ jsxRuntime.jsx(Highlight, { text: w.text, ranges: w.ranges }) });
}
function ResultContext({ hits, max: max3 = 3, radius = 60 }) {
  if (!hits.length) return null;
  return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-context", children: hits.slice(0, max3).map((h, i) => {
    const w = snippet(h.text, h.ranges ?? [], { radius });
    return /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-result-context-hit", children: [
      h.heading && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-context-heading", children: h.heading }),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-context-text", children: /* @__PURE__ */ jsxRuntime.jsx(Highlight, { text: w.text, ranges: w.ranges }) })
    ] }, i);
  }) });
}
function ResultMain({ label, labelMatches, matches, fields, details }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-result-main", children: [
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-label", children: /* @__PURE__ */ jsxRuntime.jsx(Highlight, { text: label, ranges: labelMatches }) }),
    details === void 0 ? /* @__PURE__ */ jsxRuntime.jsx(ResultSnippet, { matches, fields }) : details
  ] });
}
function SeqElemBadge({ elem }) {
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-placeholder", title: "Any single digit (0-9)", children: "#" });
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-placeholder", title: "One or more digits (0-9)", children: "##" });
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-placeholder", title: "A number (integer or decimal)", children: "#.#" });
  }
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    elem.modifiers.meta && /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "meta", className: "kbd-modifier-icon" }),
    elem.modifiers.ctrl && /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "ctrl", className: "kbd-modifier-icon" }),
    elem.modifiers.alt && /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "alt", className: "kbd-modifier-icon" }),
    elem.modifiers.shift && /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "shift", className: "kbd-modifier-icon" }),
    /* @__PURE__ */ jsxRuntime.jsx("span", { children: formatKeyForDisplay(elem.key) })
  ] });
}
function BindingBadge({ binding }) {
  const keySeq = parseKeySeq(binding);
  return /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "kbd-kbd", children: keySeq.map((elem, i) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
    i > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-sep", children: " " }),
    /* @__PURE__ */ jsxRuntime.jsx(SeqElemBadge, { elem })
  ] }, i)) });
}
function ResultPreview({ selected, query, max: max3 = 5, radius = 160 }) {
  const { result } = selected;
  const item = selected.type === "local" ? selected.result.action : selected.result.entry;
  const href = resolveHref(item.href);
  const descriptionMatch = result.matches.find((m) => m.field === "description");
  const bindings = selected.type === "local" ? selected.result.bindings : [];
  const hits = [
    ...selected.type === "remote" ? entrySnippets(selected.result.entry.snippet, query) : [],
    ...previewFieldHits(result.matches)
  ];
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-omnibar-preview-content", "data-type": selected.type, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-omnibar-preview-header", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-preview-title", children: /* @__PURE__ */ jsxRuntime.jsx(Highlight, { text: item.label, ranges: result.labelMatches }) }),
      item.group && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-preview-group", children: item.group })
    ] }),
    href && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-preview-url", children: href }),
    item.description && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "kbd-omnibar-preview-description", children: /* @__PURE__ */ jsxRuntime.jsx(Highlight, { text: item.description, ranges: descriptionMatch?.ranges }) }),
    bindings.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-preview-bindings", children: bindings.map((b) => /* @__PURE__ */ jsxRuntime.jsx(BindingBadge, { binding: b }, b)) }),
    /* @__PURE__ */ jsxRuntime.jsx(ResultContext, { hits, max: max3, radius })
  ] });
}
exports.SNIPPET_FIELDS = void 0; var previewFieldHits;
var init_OmnibarResultContent = __esm({
  "src/OmnibarResultContent.tsx"() {
    init_ModifierIcons();
    init_omnibarNavigation();
    init_utils();
    exports.SNIPPET_FIELDS = ["searchText", "description", "keyword"];
    previewFieldHits = (matches) => matches.filter((m) => m.field === "searchText" || m.field === "keyword").map((m) => ({ text: m.text, ranges: m.ranges, heading: m.field === "keyword" ? "Keyword" : void 0 }));
  }
});
function OmnibarNewTabHint() {
  const mac = isMac();
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-omnibar-new-tab-hint", "aria-label": `${mac ? "Command" : "Ctrl"}+Enter: open in a new tab; ${mac ? "Command" : "Ctrl"}+Shift+Enter: open and switch to a new tab; Shift+Enter: open in a new window`, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-navigation-hint", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: "kbd-kbd", children: [
        mac ? /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "meta", "aria-hidden": "true" }) : "Ctrl",
        "\u21B5"
      ] }),
      " new tab"
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-navigation-hint", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: "kbd-kbd", children: [
        mac ? /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "meta", "aria-hidden": "true" }) : "Ctrl",
        /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "shift", "aria-hidden": "true" }),
        "\u21B5"
      ] }),
      " switch"
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-navigation-hint", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: "kbd-kbd", children: [
        /* @__PURE__ */ jsxRuntime.jsx(exports.ModifierIcon, { modifier: "shift", "aria-hidden": "true" }),
        "\u21B5"
      ] }),
      " new window"
    ] })
  ] });
}
var OmnibarResultRow;
var init_OmnibarResultRow = __esm({
  "src/OmnibarResultRow.tsx"() {
    init_omnibarNavigation();
    init_ModifierIcons();
    init_utils();
    OmnibarResultRow = react.forwardRef(
      function OmnibarResultRow2({ href, onExecute, onNavigate, onClick, onAuxClick, children, ...props }, ref) {
        const handleClick = (event) => {
          if (event.button !== 0 && event.button !== 1) return;
          if (url && isModifiedLinkClick(event.nativeEvent)) {
            const link = event.currentTarget;
            link.href = resolveHref(href) ?? url;
            window.setTimeout(onNavigate, 0);
            return;
          }
          event.preventDefault();
          onExecute(event.nativeEvent);
        };
        const url = resolveHref(href);
        const handlers = {
          onClick: (event) => {
            handleClick(event);
            onClick?.(event);
          },
          onAuxClick: (event) => {
            handleClick(event);
            onAuxClick?.(event);
          }
        };
        return url ? /* @__PURE__ */ jsxRuntime.jsxs("a", { ...props, ...handlers, ref, href: url, rel: "noopener", children: [
          children,
          /* @__PURE__ */ jsxRuntime.jsx("svg", { className: "kbd-omnibar-link-indicator", viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M4 12 12 4M4 4h8v8" }) })
        ] }) : /* @__PURE__ */ jsxRuntime.jsx("div", { ...props, ...handlers, ref, children });
      }
    );
  }
});

// src/Omnibar.tsx
var Omnibar_exports = {};
__export(Omnibar_exports, {
  OmnibarBody: () => OmnibarBody
});
function OmnibarBody({
  actions: actionsProp,
  handlers: handlersProp,
  keymap: keymapProp,
  isOpen: isOpenProp,
  onOpen: onOpenProp,
  onClose: onCloseProp,
  onExecute: onExecuteProp,
  onExecuteRemote: onExecuteRemoteProp,
  maxResults,
  placeholder = "Type a command...",
  renderResult,
  renderRemoteResult,
  renderDetails,
  renderRemoteDetails,
  renderPreview,
  children,
  backdropClassName = "kbd-omnibar-backdrop",
  omnibarClassName = "kbd-omnibar",
  inline = false,
  initialQuery,
  initialFocus,
  initialSubmit
}) {
  const inputRef = react.useRef(null);
  const containerRef = react.useRef(null);
  const ctx = useMaybeHotkeysContext();
  const actions = actionsProp ?? ctx?.registry.actionRegistry ?? {};
  const keymap = keymapProp ?? ctx?.registry.keymap ?? EMPTY_KEYMAP;
  const handleExecute = react.useCallback((actionId, captures, event) => {
    if (onExecuteProp) {
      onExecuteProp(actionId, captures, event);
    } else if (ctx?.executeAction) {
      ctx.executeAction(actionId, captures, event);
    } else {
      const href = resolveHref(actions[actionId]?.href);
      if (href && !handlersProp?.[actionId]) window.location.assign(href);
    }
  }, [onExecuteProp, ctx, actions, handlersProp]);
  const handleClose = react.useCallback(() => {
    if (onCloseProp) {
      onCloseProp();
    } else if (ctx?.closeOmnibar) {
      ctx.closeOmnibar();
    }
  }, [onCloseProp, ctx]);
  const handleOpen = react.useCallback(() => {
    if (onOpenProp) {
      onOpenProp();
    } else if (ctx?.openOmnibar) {
      ctx.openOmnibar();
    }
  }, [onOpenProp, ctx]);
  const handleExecuteRemote = react.useCallback((entry, event) => {
    if (onExecuteRemoteProp) {
      onExecuteRemoteProp(entry, event);
    } else if ("href" in entry && entry.href) {
      window.location.href = entry.href;
    }
  }, [onExecuteRemoteProp]);
  const {
    isOpen: internalIsOpen,
    close,
    query,
    setQuery,
    results,
    remoteResults,
    isLoadingRemote,
    endpointPagination,
    loadMore,
    selectedIndex,
    selected,
    totalResults,
    selectNext,
    selectPrev,
    execute,
    completions,
    pendingKeys,
    isAwaitingSequence,
    pendingParamAction,
    submitParam,
    cancelParam
  } = useOmnibar({
    actions,
    handlers: handlersProp,
    keymap,
    openKey: "",
    // The trigger action is the shell's, not useOmnibar's
    enabled: false,
    onOpen: handleOpen,
    onClose: handleClose,
    onExecute: handleExecute,
    onExecuteRemote: handleExecuteRemote,
    maxResults,
    endpointsRegistry: ctx?.endpointsRegistry,
    recentActionIds: ctx?.recentActionIds,
    isEnabled: ctx?.registry.isActionEnabled,
    // Re-read live `enabled` state each time the (externally owned) omnibar opens
    refreshKey: isOpenProp ?? ctx?.isOmnibarOpen,
    initialQuery
  });
  const isOpen = isOpenProp ?? ctx?.isOmnibarOpen ?? internalIsOpen;
  react.useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || !initialQuery && !initialFocus) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, []);
  const submitted = react.useRef(false);
  react.useEffect(() => {
    if (!initialSubmit || submitted.current) return;
    submitted.current = true;
    execute(void 0, void 0, initialSubmit);
  }, []);
  const registerInlineOmnibar = ctx?.registerInlineOmnibar;
  react.useEffect(() => inline ? registerInlineOmnibar?.() : void 0, [inline, registerInlineOmnibar]);
  const wasOpenRef = react.useRef(isOpen);
  react.useEffect(() => {
    const active = document.activeElement;
    if (inline && wasOpenRef.current && !isOpen && active instanceof HTMLElement && containerRef.current?.contains(active)) {
      active.blur();
    }
    wasOpenRef.current = isOpen;
  }, [inline, isOpen]);
  const handleInlineBlur = react.useCallback((e) => {
    if (isOpen && !pendingParamAction && !containerRef.current?.contains(e.relatedTarget)) close();
  }, [isOpen, pendingParamAction, close]);
  const openOnInput = react.useCallback(() => {
    if (inline && !isOpen) handleOpen();
  }, [inline, isOpen, handleOpen]);
  const resultsContainerRef = react.useRef(null);
  const PAGE_SIZE = 25;
  const [renderedCount, setRenderedCount] = react.useState(PAGE_SIZE);
  const localSentinelRef = react.useRef(null);
  react.useEffect(() => {
    setRenderedCount(PAGE_SIZE);
  }, [query]);
  react.useEffect(() => {
    if (selectedIndex >= renderedCount - 5 && renderedCount < results.length) {
      setRenderedCount((prev) => Math.min(prev + PAGE_SIZE, results.length));
    }
  }, [selectedIndex, renderedCount, results.length]);
  const visibleResults = renderedCount < results.length ? results.slice(0, renderedCount) : results;
  const hasMoreLocal = renderedCount < results.length;
  const sentinelRefs = react.useRef(/* @__PURE__ */ new Map());
  const remoteResultsByEndpoint = react.useMemo(() => {
    const grouped = /* @__PURE__ */ new Map();
    for (const result of remoteResults) {
      const existing = grouped.get(result.endpointId) ?? [];
      existing.push(result);
      grouped.set(result.endpointId, existing);
    }
    return grouped;
  }, [remoteResults]);
  react.useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isOpen]);
  const handleParamSubmit = react.useCallback((actionId, captures) => {
    submitParam(captures[0]);
  }, [submitParam]);
  const handleParamCancel = react.useCallback(() => {
    cancelParam();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [cancelParam]);
  const paramEntry = useParamEntry({
    onSubmit: handleParamSubmit,
    onCancel: handleParamCancel
  });
  react.useEffect(() => {
    if (pendingParamAction) {
      const label = results.find((r) => r.id === pendingParamAction)?.action.label ?? pendingParamAction;
      paramEntry.startParamEntry({ id: pendingParamAction, label });
    }
  }, [pendingParamAction]);
  react.useEffect(() => {
    if (!isOpen) return;
    const container = resultsContainerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const endpointId = entry.target.dataset.endpointId;
          if (!endpointId) continue;
          const paginationInfo = endpointPagination.get(endpointId);
          if (!paginationInfo) continue;
          if (paginationInfo.mode !== "scroll") continue;
          if (!paginationInfo.hasMore) continue;
          if (paginationInfo.isLoading) continue;
          loadMore(endpointId);
        }
      },
      {
        root: container,
        rootMargin: "100px",
        // Trigger slightly before sentinel is visible
        threshold: 0
      }
    );
    for (const [_endpointId, sentinel] of sentinelRefs.current) {
      if (sentinel) {
        observer.observe(sentinel);
      }
    }
    return () => observer.disconnect();
  }, [isOpen, endpointPagination, loadMore]);
  react.useEffect(() => {
    if (!isOpen || !hasMoreLocal) return;
    const container = resultsContainerRef.current;
    const sentinel = localSentinelRef.current;
    if (!container || !sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRenderedCount((prev) => Math.min(prev + PAGE_SIZE, results.length));
        }
      },
      { root: container, rootMargin: "100px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, hasMoreLocal, results.length]);
  useOmnibarCloseKeys(isOpen, keymap, close);
  useCloseOnFocusLoss(isOpen && !inline, containerRef, close, inputRef);
  const handleKeyDown = react.useCallback(
    (e) => {
      switch (e.key) {
        case "Escape":
          e.preventDefault();
          close();
          break;
        case "ArrowDown":
          e.preventDefault();
          selectNext();
          break;
        case "ArrowUp":
          e.preventDefault();
          selectPrev();
          break;
        case "Enter":
          e.preventDefault();
          execute(void 0, void 0, e.nativeEvent);
          break;
      }
    },
    [close, selectNext, selectPrev, execute]
  );
  const handleBackdropClick = react.useCallback(
    (e) => {
      if (e.target === e.currentTarget) {
        close();
      }
    },
    [close]
  );
  if (!isOpen && !inline) return null;
  if (children) {
    return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: children({
      isOpen,
      open: handleOpen,
      query,
      setQuery,
      results,
      remoteResults,
      isLoadingRemote,
      endpointPagination,
      loadMore,
      selectedIndex,
      selected,
      totalResults,
      selectNext,
      selectPrev,
      execute,
      close,
      completions,
      pendingKeys,
      isAwaitingSequence,
      inputRef,
      pendingParamAction,
      submitParam,
      cancelParam
    }) });
  }
  const header = /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-omnibar-header", children: [
    pendingParamAction ? (
      // Parameter entry mode
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-omnibar-param-entry", children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-param-label", children: paramEntry.pendingAction?.label ?? results.find((r) => r.id === pendingParamAction)?.action.label ?? pendingParamAction }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            ref: paramEntry.paramInputRef,
            type: "text",
            inputMode: "decimal",
            pattern: "[0-9.]*",
            className: "kbd-omnibar-param-input",
            value: paramEntry.paramValue,
            onChange: (e) => paramEntry.setParamValue(e.target.value),
            onKeyDown: paramEntry.handleParamKeyDown,
            placeholder: "Enter value...",
            autoComplete: "off",
            autoCorrect: "off",
            autoCapitalize: "off",
            spellCheck: false
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-param-hint", children: "\u21B5 to confirm \xB7 Esc to cancel" })
      ] })
    ) : /* @__PURE__ */ jsxRuntime.jsx(
      "input",
      {
        ref: inputRef,
        type: "text",
        className: "kbd-omnibar-input",
        value: query,
        onChange: (e) => {
          setQuery(e.target.value);
          openOnInput();
        },
        onFocus: inline ? openOnInput : void 0,
        onKeyDown: handleKeyDown,
        placeholder,
        "aria-label": inline ? placeholder : void 0,
        autoComplete: "off",
        autoCorrect: "off",
        autoCapitalize: "off",
        spellCheck: false
      }
    ),
    isOpen && /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        type: "button",
        className: "kbd-omnibar-close",
        onClick: close,
        "aria-label": "Close",
        children: "\xD7"
      }
    )
  ] });
  const keepInputFocus = inline ? (e) => e.preventDefault() : void 0;
  const resultsList = /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      className: "kbd-omnibar-results",
      ref: resultsContainerRef,
      onMouseDown: keepInputFocus,
      children: totalResults === 0 && !isLoadingRemote ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-no-results", children: query ? "No matching commands" : "Start typing to search commands..." }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        visibleResults.map((result, i) => {
          const modeId = result.mode;
          const modeInfo = modeId && ctx?.modes ? ctx.modes.get(modeId) : void 0;
          const isModeInactive = modeId && ctx?.activeMode !== modeId;
          if (result.id.startsWith(exports.ACTION_MODE_PREFIX)) return null;
          return /* @__PURE__ */ jsxRuntime.jsx(
            OmnibarResultRow,
            {
              href: result.action.href,
              onNavigate: close,
              className: `kbd-omnibar-result ${i === selectedIndex ? "selected" : ""}${isModeInactive ? " kbd-mode-inactive" : ""}`,
              onExecute: (event) => execute(result.id, void 0, event),
              children: renderResult ? renderResult(result, { selected: i === selectedIndex, query }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                /* @__PURE__ */ jsxRuntime.jsx(
                  ResultMain,
                  {
                    label: result.action.label,
                    labelMatches: result.labelMatches,
                    matches: result.matches,
                    details: renderDetails ? customDetails(renderDetails(result, { selected: i === selectedIndex, query })) : void 0
                  }
                ),
                modeInfo && /* @__PURE__ */ jsxRuntime.jsx(
                  "span",
                  {
                    className: "kbd-mode-badge",
                    style: modeInfo.config.color ? { "--kbd-mode-color": modeInfo.config.color } : void 0,
                    children: modeInfo.config.label
                  }
                ),
                !modeInfo && result.action.group && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-category", children: result.action.group }),
                result.bindings.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-result-bindings", children: result.bindings.slice(0, 2).map((binding) => /* @__PURE__ */ jsxRuntime.jsx(BindingBadge, { binding }, binding)) })
              ] })
            },
            result.id
          );
        }),
        hasMoreLocal && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            ref: localSentinelRef,
            className: "kbd-omnibar-pagination",
            children: /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-pagination-info", children: [
              visibleResults.length,
              " of ",
              results.length
            ] })
          }
        ),
        (() => {
          let remoteIndex = 0;
          return Array.from(remoteResultsByEndpoint.entries()).map(([endpointId, endpointResults]) => {
            const paginationInfo = endpointPagination.get(endpointId);
            const showPagination = paginationInfo?.mode === "scroll" && paginationInfo.total !== void 0;
            return /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
              endpointResults.map((result) => {
                const absoluteIndex = results.length + remoteIndex;
                remoteIndex++;
                const details = renderRemoteDetails ? customDetails(renderRemoteDetails(result, { selected: absoluteIndex === selectedIndex, query })) : result.entry.snippet !== void 0 ? /* @__PURE__ */ jsxRuntime.jsx(EntrySnippet, { snippet: result.entry.snippet, query }) : void 0;
                return /* @__PURE__ */ jsxRuntime.jsx(
                  OmnibarResultRow,
                  {
                    href: result.entry.href,
                    onNavigate: close,
                    className: `kbd-omnibar-result ${absoluteIndex === selectedIndex ? "selected" : ""}`,
                    onExecute: (event) => execute(result.id, void 0, event),
                    children: renderRemoteResult ? renderRemoteResult(result, { selected: absoluteIndex === selectedIndex, query }) : /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntime.jsx(
                        ResultMain,
                        {
                          label: result.entry.label,
                          labelMatches: result.labelMatches,
                          matches: result.matches,
                          fields: ["keyword"],
                          details
                        }
                      ),
                      result.entry.group && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-category", children: result.entry.group }),
                      result.entry.description && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-description", children: result.entry.description })
                    ] })
                  },
                  result.id
                );
              }),
              paginationInfo?.mode === "scroll" && /* @__PURE__ */ jsxRuntime.jsx(
                "div",
                {
                  className: "kbd-omnibar-pagination",
                  ref: (el) => sentinelRefs.current.set(endpointId, el),
                  "data-endpoint-id": endpointId,
                  children: paginationInfo.isLoading ? /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-pagination-loading", children: "Loading more..." }) : showPagination ? /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-omnibar-pagination-info", children: [
                    paginationInfo.loaded,
                    " of ",
                    paginationInfo.total
                  ] }) : paginationInfo.hasMore ? /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-pagination-more", children: "Scroll for more..." }) : null
                }
              )
            ] }, endpointId);
          });
        })(),
        isLoadingRemote && remoteResults.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-loading", children: "Searching..." })
      ] })
    }
  );
  const body = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    isOpen && (renderPreview ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-body", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-omnibar-panes", children: [
      resultsList,
      totalResults > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-preview", role: "region", "aria-label": "Preview", onMouseDown: keepInputFocus, children: selected && renderPreview(selected, { query }) })
    ] }) }) : resultsList),
    isOpen && !pendingParamAction && (selected?.type === "local" ? selected.result.action.href : selected?.result.entry.href) && /* @__PURE__ */ jsxRuntime.jsx(OmnibarNewTabHint, {})
  ] });
  if (inline) {
    return /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        ref: containerRef,
        className: `${omnibarClassName} kbd-omnibar-inline${renderPreview ? " kbd-omnibar-with-preview" : ""}`,
        "data-open": isOpen || void 0,
        role: "search",
        onBlur: handleInlineBlur,
        children: [
          header,
          isOpen && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-dropdown", children: body })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: backdropClassName, onClick: handleBackdropClick, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: containerRef, className: `${omnibarClassName}${renderPreview ? " kbd-omnibar-with-preview" : ""}`, role: "dialog", "aria-modal": "true", "aria-label": "Command palette", children: [
    header,
    body
  ] }) });
}
var EMPTY_KEYMAP, customDetails;
var init_Omnibar = __esm({
  "src/Omnibar.tsx"() {
    init_constants();
    init_HotkeysProvider();
    init_useCloseOnFocusLoss();
    init_useOmnibarCloseKeys();
    init_useOmnibar();
    init_useParamEntry();
    init_omnibarNavigation();
    init_OmnibarResultContent();
    init_OmnibarResultRow();
    EMPTY_KEYMAP = {};
    customDetails = (node) => node === null || node === void 0 || node === false ? null : /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-omnibar-result-details", children: node });
  }
});

// src/LookupModal.tsx
var LookupModal_exports = {};
__export(LookupModal_exports, {
  LookupModalBody: () => LookupModalBody
});
function LookupModalBody() {
  const {
    isLookupOpen,
    lookupInitialKeys,
    closeLookup,
    registry,
    executeAction
  } = useHotkeysContext();
  const [pendingKeys, setPendingKeys] = react.useState([]);
  const [selectedIndex, setSelectedIndex] = react.useState(0);
  const inputRef = react.useRef(null);
  const containerRef = react.useRef(null);
  const handleParamSubmit = react.useCallback((actionId, captures) => {
    closeLookup();
    executeAction(actionId, captures);
  }, [closeLookup, executeAction]);
  const handleParamCancel = react.useCallback(() => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, []);
  const paramEntry = useParamEntry({
    onSubmit: handleParamSubmit,
    onCancel: handleParamCancel
  });
  const allBindings = react.useMemo(() => {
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
  const filteredBindings = react.useMemo(() => {
    if (pendingKeys.length === 0) return allBindings;
    return allBindings.filter((result) => {
      const keySeq = result.keySeq;
      if (keySeq.length < pendingKeys.length) return false;
      let keySeqIdx = 0;
      for (let i = 0; i < pendingKeys.length && keySeqIdx < keySeq.length; i++) {
        const pending = pendingKeys[i];
        const elem = keySeq[keySeqIdx];
        const isDigit2 = /^[0-9]$/.test(pending.key);
        const isFloatCh = /^[0-9.]$/.test(pending.key);
        if (elem.type === "float") {
          if (!isFloatCh) return false;
          if (i + 1 < pendingKeys.length && /^[0-9.]$/.test(pendingKeys[i + 1].key)) {
            continue;
          }
          keySeqIdx++;
        } else if (elem.type === "digits") {
          if (!isDigit2) return false;
          if (i + 1 < pendingKeys.length && /^[0-9]$/.test(pendingKeys[i + 1].key)) {
            continue;
          }
          keySeqIdx++;
        } else if (elem.type === "digit") {
          if (!isDigit2) return false;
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
  const groupedByNextKey = react.useMemo(() => {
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
  const renderedPendingKeys = react.useMemo(() => {
    if (pendingKeys.length === 0) return null;
    return pendingKeys.map(
      (combo, i) => renderSeqElem({ type: "key", key: combo.key, modifiers: combo.modifiers }, i)
    );
  }, [pendingKeys]);
  const extractDigitsFromPending = react.useCallback(() => {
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
  const attemptExecute = react.useCallback((result) => {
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
  react.useEffect(() => {
    if (isLookupOpen) {
      setPendingKeys(lookupInitialKeys);
      setSelectedIndex(0);
      paramEntry.cancelParam();
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isLookupOpen, lookupInitialKeys]);
  react.useEffect(() => {
    setSelectedIndex(0);
  }, [filteredBindings.length]);
  const handleInputChange = react.useCallback((e) => {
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
  react.useEffect(() => {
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
  const handleBackdropClick = react.useCallback(() => {
    closeLookup();
  }, [closeLookup]);
  if (!isLookupOpen) return null;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-lookup-backdrop", onClick: handleBackdropClick, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: containerRef, className: "kbd-lookup", onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-lookup-header", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-lookup-search", children: [
        renderedPendingKeys && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-lookup-pending", children: renderedPendingKeys }),
        /* @__PURE__ */ jsxRuntime.jsx(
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
      /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "kbd-lookup-hint", children: [
        "\u2191\u2193 navigate \xB7 Enter select \xB7 Esc ",
        pendingKeys.length > 0 ? "clear" : "close",
        " \xB7 \u232B back"
      ] })
    ] }),
    paramEntry.isEnteringParam ? /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-lookup-param", children: [
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-lookup-param-label", children: paramEntry.pendingAction?.label }),
      /* @__PURE__ */ jsxRuntime.jsx(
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
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-lookup-param-hint", children: "\u21B5 confirm \xB7 Esc cancel" })
    ] }) : (
      /* Results list */
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-lookup-results", children: filteredBindings.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-lookup-empty", children: "No matching shortcuts" }) : filteredBindings.map((result, index) => /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          className: `kbd-lookup-result ${index === selectedIndex ? "selected" : ""}`,
          onClick: () => attemptExecute(result),
          onMouseEnter: () => setSelectedIndex(index),
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-lookup-binding", children: renderKeySeq(result.keySeq) }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-lookup-labels", children: result.labels.join(", ") })
          ]
        },
        result.binding
      )) })
    ),
    pendingKeys.length > 0 && groupedByNextKey.size > 1 && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-lookup-continuations", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-lookup-continuations-label", children: "Continue with:" }),
      Array.from(groupedByNextKey.keys()).filter((k) => k !== "").slice(0, 8).map((nextKey) => /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "kbd-kbd kbd-small", children: nextKey }, nextKey)),
      groupedByNextKey.size > 9 && /* @__PURE__ */ jsxRuntime.jsx("span", { children: "..." })
    ] })
  ] }) });
}
var init_LookupModal = __esm({
  "src/LookupModal.tsx"() {
    init_HotkeysProvider();
    init_KeyElements();
    init_useCloseOnFocusLoss();
    init_useParamEntry();
    init_utils();
  }
});

// src/index.ts
init_types();
function createTwoColumnRenderer(config) {
  const { headers, getRows } = config;
  const [labelHeader, leftHeader, rightHeader] = headers;
  return function TwoColumnRenderer({ group, renderCell }) {
    const bindingsMap = new Map(
      group.shortcuts.filter((s) => s.type === "action").map((s) => [s.actionId, s.bindings])
    );
    const rows = getRows(group);
    return /* @__PURE__ */ jsxRuntime.jsxs("table", { className: "kbd-table", children: [
      /* @__PURE__ */ jsxRuntime.jsx("thead", { children: /* @__PURE__ */ jsxRuntime.jsxs("tr", { children: [
        /* @__PURE__ */ jsxRuntime.jsx("th", { children: labelHeader }),
        /* @__PURE__ */ jsxRuntime.jsx("th", { children: leftHeader }),
        /* @__PURE__ */ jsxRuntime.jsx("th", { children: rightHeader })
      ] }) }),
      /* @__PURE__ */ jsxRuntime.jsx("tbody", { children: rows.map(({ label, leftAction, rightAction }, i) => {
        const leftBindings = bindingsMap.get(leftAction) ?? [];
        const rightBindings = bindingsMap.get(rightAction) ?? [];
        if (leftBindings.length === 0 && rightBindings.length === 0) return null;
        return /* @__PURE__ */ jsxRuntime.jsxs("tr", { children: [
          /* @__PURE__ */ jsxRuntime.jsx("td", { children: label }),
          /* @__PURE__ */ jsxRuntime.jsx("td", { children: leftAction ? renderCell(leftAction, leftBindings) : "-" }),
          /* @__PURE__ */ jsxRuntime.jsx("td", { children: rightAction ? renderCell(rightAction, rightBindings) : "-" })
        ] }, i);
      }) })
    ] });
  };
}

// src/index.ts
init_HotkeysProvider();
init_useAction();

// src/useArrowGroup.ts
init_useAction();
var DIRECTIONS = ["left", "right", "up", "down"];
var ARROW_KEYS = {
  left: "arrowleft",
  right: "arrowright",
  up: "arrowup",
  down: "arrowdown"
};
function useArrowGroup(id, config) {
  const {
    label,
    group,
    owner,
    mode,
    description,
    defaultModifiers,
    handlers,
    enabled,
    keywords,
    extraBindings
  } = config;
  const actions = react.useMemo(() => {
    const modPrefix = defaultModifiers.length > 0 ? defaultModifiers.join("+") + "+" : "";
    const result = {};
    for (const dir of DIRECTIONS) {
      const arrowBinding = `${modPrefix}${ARROW_KEYS[dir]}`;
      const extra = extraBindings?.[dir] ?? [];
      const allBindings = [arrowBinding, ...extra];
      result[`${id}-${dir}`] = {
        label: `${label} ${dir}`,
        group,
        owner,
        mode,
        description,
        defaultBindings: allBindings,
        keywords: keywords ? [...keywords, dir] : [dir],
        handler: handlers[dir],
        enabled,
        arrowGroup: { groupId: id, direction: dir }
      };
    }
    return result;
  }, [
    id,
    label,
    group,
    owner,
    mode,
    description,
    JSON.stringify(defaultModifiers),
    JSON.stringify(extraBindings),
    JSON.stringify(keywords),
    enabled
    // handlers excluded — refs handle staleness in useActions
  ]);
  useActions(actions);
}

// src/useActionPair.ts
init_useAction();
function useActionPair(id, config) {
  const {
    label,
    group,
    owner,
    mode,
    description,
    actions: [actionA, actionB],
    enabled,
    keywords
  } = config;
  const actionConfigs = react.useMemo(() => {
    const result = {};
    const makeConfig = (entry, index) => ({
      label: entry.label ?? `${label} ${index === 0 ? "a" : "b"}`,
      group,
      owner,
      mode,
      description,
      defaultBindings: entry.defaultBindings,
      keywords: [
        ...keywords ?? [],
        ...entry.keywords ?? []
      ],
      handler: entry.handler,
      enabled: entry.enabled ?? enabled,
      actionPair: { pairId: id, index, label }
    });
    result[`${id}-a`] = makeConfig(actionA, 0);
    result[`${id}-b`] = makeConfig(actionB, 1);
    return result;
  }, [
    id,
    label,
    group,
    owner,
    mode,
    description,
    JSON.stringify(keywords),
    actionA.label,
    actionB.label,
    JSON.stringify(actionA.defaultBindings),
    JSON.stringify(actionA.keywords),
    actionA.enabled,
    JSON.stringify(actionB.defaultBindings),
    JSON.stringify(actionB.keywords),
    actionB.enabled,
    enabled
    // handlers and enabled excluded — patched below to avoid stale closures
  ]);
  actionConfigs[`${id}-a`].handler = actionA.handler;
  actionConfigs[`${id}-b`].handler = actionB.handler;
  actionConfigs[`${id}-a`].enabled = actionA.enabled ?? enabled;
  actionConfigs[`${id}-b`].enabled = actionB.enabled ?? enabled;
  useActions(actionConfigs);
}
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
  const [state, setState] = react.useState(() => ({
    cursor: initialCursor,
    anchor: initialCursor,
    pinned: /* @__PURE__ */ new Set()
  }));
  const rowsRef = react.useRef(rows);
  rowsRef.current = rows;
  const keyRef = react.useRef(key);
  keyRef.current = key;
  const mouseHoverRef = react.useRef(-1);
  const fingerprint = react.useMemo(
    () => rows.map((r) => keyRef.current(r)).join("\0"),
    [rows]
  );
  const lastSelectedRef = react.useRef(state.pinned);
  const [prevFingerprint, setPrevFingerprint] = react.useState(fingerprint);
  let effectiveState = state;
  if (commitOnRowsChange && fingerprint !== prevFingerprint) {
    setPrevFingerprint(fingerprint);
    if (state.cursor >= 0 && state.anchor >= 0) {
      effectiveState = { cursor: -1, anchor: -1, pinned: lastSelectedRef.current };
      setState(effectiveState);
    }
  }
  const selected = react.useMemo(
    () => computeSelected(effectiveState, rows, keyRef.current),
    [effectiveState, rows]
  );
  lastSelectedRef.current = selected;
  const onChangeRef = react.useRef(onSelectionChange);
  onChangeRef.current = onSelectionChange;
  react.useEffect(() => {
    onChangeRef.current?.(selected);
  }, [selected]);
  const select = react.useCallback((index) => {
    setState({ cursor: index, anchor: index, pinned: /* @__PURE__ */ new Set() });
  }, []);
  const extendTo = react.useCallback((index) => {
    setState((prev) => ({
      cursor: index,
      anchor: prev.anchor >= 0 ? prev.anchor : index,
      pinned: prev.pinned
    }));
  }, []);
  const toggle = react.useCallback((index) => {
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
  const moveCursor = react.useCallback((target, extend = false) => {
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
  const selectPage = react.useCallback(() => {
    setState(() => {
      const k = keyRef.current;
      return { cursor: -1, anchor: -1, pinned: new Set(rowsRef.current.map(k)) };
    });
  }, []);
  const commit = react.useCallback(() => {
    setState((prev) => ({
      cursor: -1,
      anchor: -1,
      pinned: computeSelected(prev, rowsRef.current, keyRef.current)
    }));
  }, []);
  const setKeys = react.useCallback((keys, on) => {
    setState((prev) => {
      const pinned = computeSelected(prev, rowsRef.current, keyRef.current);
      for (const k of keys) {
        if (on) pinned.add(k);
        else pinned.delete(k);
      }
      return { cursor: -1, anchor: -1, pinned };
    });
  }, []);
  const setCursor = react.useCallback((index) => {
    setState((prev) => ({ cursor: index, anchor: index, pinned: prev.pinned }));
  }, []);
  const clear = react.useCallback(() => {
    setState({ cursor: -1, anchor: -1, pinned: /* @__PURE__ */ new Set() });
  }, []);
  const isSelected = react.useCallback(
    (row) => selected.has(key(row)),
    [selected, key]
  );
  const selectedRows = react.useCallback(
    () => rows.filter((row) => selected.has(key(row))),
    [rows, selected, key]
  );
  const rowProps = react.useCallback((index) => {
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

// src/useRowSelectionKeys.ts
init_useAction();
var SPECS = {
  "up": { label: "Row up", bindings: ["k", "arrowup"], run: (sel) => sel.moveCursor(-1) },
  "down": { label: "Row down", bindings: ["j", "arrowdown"], run: (sel) => sel.moveCursor(1) },
  "extend-up": { label: "Extend up", bindings: ["shift+k", "shift+arrowup"], run: (sel) => sel.moveCursor(-1, true) },
  "extend-down": { label: "Extend down", bindings: ["shift+j", "shift+arrowdown"], run: (sel) => sel.moveCursor(1, true) },
  "up-n": { label: "Up N rows", bindings: ["\\d+ k", "\\d+ arrowup"], numeric: true, run: (sel, n) => sel.moveCursor(-n) },
  "down-n": { label: "Down N rows", bindings: ["\\d+ j", "\\d+ arrowdown"], numeric: true, run: (sel, n) => sel.moveCursor(n) },
  "extend-up-n": { label: "Extend up N rows", bindings: ["\\d+ shift+k", "\\d+ shift+arrowup"], numeric: true, run: (sel, n) => sel.moveCursor(-n, true) },
  "extend-down-n": { label: "Extend down N rows", bindings: ["\\d+ shift+j", "\\d+ shift+arrowdown"], numeric: true, run: (sel, n) => sel.moveCursor(n, true) },
  "first": { label: "First row", bindings: ["mod+arrowup"], run: (sel) => sel.moveCursor("first") },
  "last": { label: "Last row", bindings: ["mod+arrowdown"], run: (sel) => sel.moveCursor("last") },
  "extend-first": { label: "Select to first", bindings: ["mod+shift+arrowup"], run: (sel) => sel.moveCursor("first", true) },
  "extend-last": { label: "Select to last", bindings: ["mod+shift+arrowdown"], run: (sel) => sel.moveCursor("last", true) },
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
  const actions = react.useMemo(() => {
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

// src/useActionTriplet.ts
init_useAction();
var SUFFIXES = ["a", "b", "c"];
function useActionTriplet(id, config) {
  const {
    label,
    group,
    owner,
    mode,
    description,
    actions: [actionA, actionB, actionC],
    enabled,
    keywords
  } = config;
  const actionConfigs = react.useMemo(() => {
    const result = {};
    const makeConfig = (entry, index) => ({
      label: entry.label ?? `${label} ${SUFFIXES[index]}`,
      group,
      owner,
      mode,
      description,
      defaultBindings: entry.defaultBindings,
      keywords: [
        ...keywords ?? [],
        ...entry.keywords ?? []
      ],
      handler: entry.handler,
      enabled: entry.enabled ?? enabled,
      actionTriplet: { tripletId: id, index, label }
    });
    result[`${id}-a`] = makeConfig(actionA, 0);
    result[`${id}-b`] = makeConfig(actionB, 1);
    result[`${id}-c`] = makeConfig(actionC, 2);
    return result;
  }, [
    id,
    label,
    group,
    owner,
    mode,
    description,
    JSON.stringify(keywords),
    actionA.label,
    actionB.label,
    actionC.label,
    JSON.stringify(actionA.defaultBindings),
    JSON.stringify(actionA.keywords),
    actionA.enabled,
    JSON.stringify(actionB.defaultBindings),
    JSON.stringify(actionB.keywords),
    actionB.enabled,
    JSON.stringify(actionC.defaultBindings),
    JSON.stringify(actionC.keywords),
    actionC.enabled,
    enabled
    // handlers and enabled excluded — patched below to avoid stale closures
  ]);
  actionConfigs[`${id}-a`].handler = actionA.handler;
  actionConfigs[`${id}-b`].handler = actionB.handler;
  actionConfigs[`${id}-c`].handler = actionC.handler;
  actionConfigs[`${id}-a`].enabled = actionA.enabled ?? enabled;
  actionConfigs[`${id}-b`].enabled = actionB.enabled ?? enabled;
  actionConfigs[`${id}-c`].enabled = actionC.enabled ?? enabled;
  useActions(actionConfigs);
}

// src/index.ts
init_ActionsRegistry();
init_useMode();
init_ModesRegistry();
init_OmnibarEndpointsRegistry();
init_useOmnibarEndpoint();
init_useHotkeys();
init_useRecordHotkey();

// src/useEditableHotkeys.ts
init_useHotkeys();
init_utils();
function useEditableHotkeys(defaults, handlers, options = {}) {
  const { storageKey, disableConflicts = false, ...hotkeyOptions } = options;
  const [overrides, setOverrides] = react.useState(() => {
    if (!storageKey || typeof window === "undefined") return {};
    try {
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });
  react.useEffect(() => {
    if (!storageKey || typeof window === "undefined") return;
    try {
      if (Object.keys(overrides).length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(storageKey, JSON.stringify(overrides));
      }
    } catch {
    }
  }, [storageKey, overrides]);
  const keymap = react.useMemo(() => {
    const actionToKey = {};
    for (const [key, action] of Object.entries(defaults)) {
      const actions = Array.isArray(action) ? action : [action];
      for (const a of actions) {
        actionToKey[a] = key;
      }
    }
    for (const [key, action] of Object.entries(overrides)) {
      if (action === void 0) continue;
      const actions = Array.isArray(action) ? action : [action];
      for (const a of actions) {
        actionToKey[a] = key;
      }
    }
    const result = {};
    for (const [action, key] of Object.entries(actionToKey)) {
      if (result[key]) {
        const existing = result[key];
        result[key] = Array.isArray(existing) ? [...existing, action] : [existing, action];
      } else {
        result[key] = action;
      }
    }
    return result;
  }, [defaults, overrides]);
  const conflicts = react.useMemo(() => findConflicts(keymap), [keymap]);
  const hasConflictsValue = conflicts.size > 0;
  const effectiveKeymap = react.useMemo(() => {
    if (!disableConflicts || conflicts.size === 0) {
      return keymap;
    }
    const filtered = {};
    for (const [key, action] of Object.entries(keymap)) {
      if (!conflicts.has(key)) {
        filtered[key] = action;
      }
    }
    return filtered;
  }, [keymap, conflicts, disableConflicts]);
  const { pendingKeys, isAwaitingSequence, cancelSequence, timeoutStartedAt, sequenceTimeout } = useHotkeys(effectiveKeymap, handlers, hotkeyOptions);
  const setBinding = react.useCallback((action, key) => {
    setOverrides((prev) => {
      const cleaned = {};
      for (const [k, v] of Object.entries(prev)) {
        const actions = Array.isArray(v) ? v : [v];
        if (k === key || !actions.includes(action)) {
          cleaned[k] = v;
        }
      }
      return { ...cleaned, [key]: action };
    });
  }, []);
  const setKeymap = react.useCallback((newOverrides) => {
    setOverrides((prev) => ({ ...prev, ...newOverrides }));
  }, []);
  const reset = react.useCallback(() => {
    setOverrides({});
  }, []);
  return {
    keymap,
    setBinding,
    setKeymap,
    reset,
    overrides,
    conflicts,
    hasConflicts: hasConflictsValue,
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    timeoutStartedAt,
    sequenceTimeout
  };
}

// src/index.ts
init_useOmnibar();
init_useParamEntry();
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
  const notify2 = () => queueMicrotask(onChange);
  const navigation = globalThis.navigation;
  if (navigation) {
    navigation.addEventListener("currententrychange", notify2);
    return () => navigation.removeEventListener("currententrychange", notify2);
  }
  patchHistory();
  for (const type of WINDOW_EVENTS) window.addEventListener(type, notify2);
  return () => {
    for (const type of WINDOW_EVENTS) window.removeEventListener(type, notify2);
  };
}
var getHref = () => location.href;
var getServerHref = () => "";
function useLocationHref(subscribe3 = subscribeLocation) {
  return react.useSyncExternalStore(subscribe3, getHref, getServerHref);
}

// src/hostToggle.ts
init_useAction();
var LOCAL_IPV4 = /^(127|10)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./;
function isLocalHost(hostname) {
  return !hostname.includes(".") || hostname.endsWith(".localhost") || hostname === "[::1]" || LOCAL_IPV4.test(hostname);
}
function isDevHost(hostname, hosts) {
  if (hostname === hosts.dev) return true;
  const { local = isLocalHost } = hosts;
  return typeof local === "function" ? local(hostname) : local.includes(hostname);
}
function otherHostUrl(href, hosts) {
  const url = new URL(href);
  url.hostname = isDevHost(url.hostname, hosts) ? hosts.prod : hosts.dev;
  url.protocol = "https:";
  url.port = "";
  return url.toString();
}
function urlLabel(href, max3 = 48) {
  const { host, pathname, search, hash } = new URL(href);
  const s = host + (pathname === "/" ? "" : pathname) + search + hash;
  return s.length <= max3 ? s : s.slice(0, max3 - 13) + "\u2026" + s.slice(-12);
}
var HOST_TOGGLE_KEYWORDS = [
  "domain",
  "host",
  "environment",
  "env",
  "deployment",
  "dev",
  "development",
  "prod",
  "production",
  "staging",
  "switch",
  "toggle"
];
function useHostToggle(hosts, options = {}) {
  const {
    id = "host:toggle",
    group = "Pages",
    bindings = ["g d"],
    labels,
    keywords = [],
    labelMax = 54,
    subscribe: subscribe3
  } = options;
  const href = useLocationHref(subscribe3);
  const actions = {};
  if (hosts && href) {
    const toProd = isDevHost(new URL(href).hostname, hosts);
    const prefix = `This page on ${toProd ? labels?.prod ?? "prod" : labels?.dev ?? "dev"}: `;
    actions[id] = {
      label: prefix + urlLabel(otherHostUrl(href, hosts), labelMax - prefix.length),
      group,
      keywords: [...HOST_TOGGLE_KEYWORDS, hosts.prod, hosts.dev, ...keywords],
      defaultBindings: bindings,
      // Read at execution, in case the URL changed after the last render
      href: () => otherHostUrl(location.href, hosts)
    };
  }
  useActions(actions);
}
function HostToggle({ hosts, ...options }) {
  useHostToggle(hosts, options);
  return null;
}

// src/Kbd.tsx
init_constants();
init_HotkeysProvider();
init_KeyElements();
init_utils();
function KeyCombo({ combo }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    renderModifierIcons(combo.modifiers),
    renderKeyContent(combo.key)
  ] });
}
function SeqElemDisplay({ elem }) {
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-placeholder", title: "Any single digit (0-9)", children: "#" });
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-placeholder", title: "One or more digits (0-9)", children: "##" });
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-placeholder", title: "A number (integer or decimal)", children: "#.#" });
  }
  return /* @__PURE__ */ jsxRuntime.jsx(KeyCombo, { combo: { key: elem.key, modifiers: elem.modifiers } });
}
function BindingDisplay({ binding }) {
  const sequence = parseKeySeq(binding);
  return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: sequence.map((elem, i) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
    i > 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-sep", children: " " }),
    /* @__PURE__ */ jsxRuntime.jsx(SeqElemDisplay, { elem })
  ] }, i)) });
}
function Kbd({
  action,
  separator = " / ",
  all = false,
  fallback = null,
  className,
  clickable = true
}) {
  const ctx = useMaybeHotkeysContext();
  const warnedRef = react.useRef(false);
  const bindings = ctx ? all ? ctx.registry.getBindingsForAction(action) : [ctx.registry.getFirstBindingForAction(action)].filter(Boolean) : [];
  react.useEffect(() => {
    if (!ctx) return;
    if (warnedRef.current) return;
    const timer = setTimeout(() => {
      if (!ctx.registry.actions.has(action)) {
        console.warn(`Kbd: Action "${action}" not found in registry`);
        warnedRef.current = true;
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [ctx, action]);
  if (!ctx) {
    return null;
  }
  if (bindings.length === 0) {
    return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: fallback });
  }
  const content = bindings.map((binding, i) => /* @__PURE__ */ jsxRuntime.jsxs(react.Fragment, { children: [
    i > 0 && separator,
    /* @__PURE__ */ jsxRuntime.jsx(BindingDisplay, { binding })
  ] }, binding));
  if (clickable) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "kbd",
      {
        className: `${className || ""} kbd-clickable`.trim(),
        onClick: () => ctx.executeAction(action),
        role: "button",
        tabIndex: 0,
        onKeyDown: (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            ctx.executeAction(action);
          }
        },
        children: content
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx("kbd", { className, children: content });
}
function Key(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Kbd, { ...props, clickable: false });
}
function Kbds(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Kbd, { ...props, all: true });
}
function KbdModal(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Kbd, { ...props, action: exports.ACTION_MODAL });
}
function KbdOmnibar(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Kbd, { ...props, action: exports.ACTION_OMNIBAR });
}
function KbdLookup(props) {
  return /* @__PURE__ */ jsxRuntime.jsx(Kbd, { ...props, action: exports.ACTION_LOOKUP });
}

// src/KeybindingEditor.tsx
init_useRecordHotkey();
init_utils();
function buildActionMap(keymap) {
  const map = /* @__PURE__ */ new Map();
  for (const [key, actionOrActions] of Object.entries(keymap)) {
    const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions];
    for (const action of actions) {
      map.set(action, key);
    }
  }
  return map;
}
function KeybindingEditor({
  keymap,
  defaults,
  descriptions,
  onChange,
  onReset,
  className,
  children
}) {
  const [editingAction, setEditingAction] = react.useState(null);
  const actionMap = react.useMemo(() => buildActionMap(keymap), [keymap]);
  const defaultActionMap = react.useMemo(() => buildActionMap(defaults), [defaults]);
  const conflicts = react.useMemo(() => findConflicts(keymap), [keymap]);
  const { isRecording, startRecording, cancel, pendingKeys, activeKeys } = useRecordHotkey({
    onCapture: react.useCallback(
      (_sequence, display) => {
        if (editingAction) {
          onChange(editingAction, display.id);
          setEditingAction(null);
        }
      },
      [editingAction, onChange]
    ),
    onCancel: react.useCallback(() => {
      setEditingAction(null);
    }, [])
  });
  const startEditing = react.useCallback(
    (action) => {
      setEditingAction(action);
      startRecording();
    },
    [startRecording]
  );
  const cancelEditing = react.useCallback(() => {
    cancel();
    setEditingAction(null);
  }, [cancel]);
  const reset = react.useCallback(() => {
    onReset?.();
  }, [onReset]);
  const getRecordingDisplay = () => {
    if (pendingKeys.length === 0 && (!activeKeys || !activeKeys.key)) {
      return "Press keys...";
    }
    let display = pendingKeys.length > 0 ? formatCombination(pendingKeys).display : "";
    if (activeKeys && activeKeys.key) {
      if (display) display += " \u2192 ";
      display += formatCombination([activeKeys]).display;
    }
    return display + "...";
  };
  const bindings = react.useMemo(() => {
    const allActions = /* @__PURE__ */ new Set([...actionMap.keys(), ...defaultActionMap.keys()]);
    return Array.from(allActions).map((action) => {
      const key = actionMap.get(action) ?? defaultActionMap.get(action) ?? "";
      const defaultKey = defaultActionMap.get(action) ?? "";
      const combo = parseHotkeyString(key);
      const display = formatCombination(combo);
      const conflictActions = conflicts.get(key);
      return {
        action,
        key,
        display,
        description: descriptions?.[action] ?? action,
        isDefault: key === defaultKey,
        hasConflict: conflictActions !== void 0 && conflictActions.length > 1
      };
    }).sort((a, b) => a.action.localeCompare(b.action));
  }, [actionMap, defaultActionMap, descriptions, conflicts]);
  if (children) {
    return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: children({
      bindings,
      editingAction,
      pendingKeys,
      activeKeys,
      startEditing,
      cancelEditing,
      reset,
      conflicts
    }) });
  }
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className, children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }, children: [
      /* @__PURE__ */ jsxRuntime.jsx("h3", { style: { margin: 0 }, children: "Keybindings" }),
      onReset && /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          onClick: reset,
          style: {
            padding: "6px 12px",
            backgroundColor: "#f5f5f5",
            border: "1px solid #ddd",
            borderRadius: "4px",
            cursor: "pointer"
          },
          children: "Reset to defaults"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs("table", { style: { width: "100%", borderCollapse: "collapse" }, children: [
      /* @__PURE__ */ jsxRuntime.jsx("thead", { children: /* @__PURE__ */ jsxRuntime.jsxs("tr", { children: [
        /* @__PURE__ */ jsxRuntime.jsx("th", { style: { textAlign: "left", padding: "8px", borderBottom: "2px solid #ddd" }, children: "Action" }),
        /* @__PURE__ */ jsxRuntime.jsx("th", { style: { textAlign: "left", padding: "8px", borderBottom: "2px solid #ddd" }, children: "Keybinding" }),
        /* @__PURE__ */ jsxRuntime.jsx("th", { style: { width: "80px", padding: "8px", borderBottom: "2px solid #ddd" } })
      ] }) }),
      /* @__PURE__ */ jsxRuntime.jsx("tbody", { children: bindings.map(({ action, display, description, isDefault, hasConflict }) => {
        const isEditing = editingAction === action;
        return /* @__PURE__ */ jsxRuntime.jsxs("tr", { style: { backgroundColor: hasConflict ? "#fff3cd" : void 0 }, children: [
          /* @__PURE__ */ jsxRuntime.jsxs("td", { style: { padding: "8px", borderBottom: "1px solid #eee" }, children: [
            description,
            !isDefault && /* @__PURE__ */ jsxRuntime.jsx("span", { style: { marginLeft: "8px", fontSize: "0.75rem", color: "#666" }, children: "(modified)" })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs("td", { style: { padding: "8px", borderBottom: "1px solid #eee" }, children: [
            isEditing ? /* @__PURE__ */ jsxRuntime.jsx(
              "kbd",
              {
                style: {
                  backgroundColor: "#e3f2fd",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  border: "2px solid #2196f3",
                  fontFamily: "monospace"
                },
                children: getRecordingDisplay()
              }
            ) : /* @__PURE__ */ jsxRuntime.jsx(
              "kbd",
              {
                style: {
                  backgroundColor: "#f5f5f5",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  border: "1px solid #ddd",
                  fontFamily: "monospace"
                },
                children: display.display
              }
            ),
            hasConflict && !isEditing && /* @__PURE__ */ jsxRuntime.jsx("span", { style: { marginLeft: "8px", color: "#856404", fontSize: "0.75rem" }, children: "\u26A0 Conflict" })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx("td", { style: { padding: "8px", borderBottom: "1px solid #eee", textAlign: "center" }, children: isEditing ? /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              onClick: cancelEditing,
              style: {
                padding: "4px 8px",
                backgroundColor: "#f5f5f5",
                border: "1px solid #ddd",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "0.875rem"
              },
              children: "Cancel"
            }
          ) : /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              onClick: () => startEditing(action),
              disabled: isRecording,
              style: {
                padding: "4px 8px",
                backgroundColor: "#f5f5f5",
                border: "1px solid #ddd",
                borderRadius: "4px",
                cursor: isRecording ? "not-allowed" : "pointer",
                fontSize: "0.875rem",
                opacity: isRecording ? 0.5 : 1
              },
              children: "Edit"
            }
          ) })
        ] }, action);
      }) })
    ] })
  ] });
}

// src/lazyModals.tsx
init_constants();
init_HotkeysProvider();
init_useAction();
init_useCloseOnFocusLoss();
init_useOmnibarCloseKeys();
init_utils();
function lazyBody(importer) {
  let component;
  let pending;
  return {
    load: () => pending ?? (pending = importer().then(
      (c) => component = c,
      (err) => {
        pending = void 0;
        throw err;
      }
    )),
    get: () => component
  };
}
var shortcutsModalBody = lazyBody(() => Promise.resolve().then(() => (init_ShortcutsModal(), ShortcutsModal_exports)).then((m) => m.ShortcutsModalBody));
var omnibarBody = lazyBody(() => Promise.resolve().then(() => (init_Omnibar(), Omnibar_exports)).then((m) => m.OmnibarBody));
var lookupModalBody = lazyBody(() => Promise.resolve().then(() => (init_LookupModal(), LookupModal_exports)).then((m) => m.LookupModalBody));
var EMPTY_KEYMAP2 = {};
var preloaders = /* @__PURE__ */ new Set();
function preloadModals() {
  for (const load of preloaders) load();
}
var MODIFIER_KEYS = {
  meta: ["Meta", "Control"],
  ctrl: ["Control"],
  alt: ["Alt"],
  shift: ["Shift"]
};
function intentKeys(keymap, actionId) {
  const keys = /* @__PURE__ */ new Set();
  for (const [binding, actions] of Object.entries(keymap)) {
    if (![actions].flat().includes(actionId)) continue;
    const [first, ...rest] = parseHotkeyString(binding);
    if (!first) continue;
    for (const [mod, names] of Object.entries(MODIFIER_KEYS)) {
      if (first.modifiers[mod]) names.forEach((k) => keys.add(k));
    }
    if (isShiftedSymbol(first.key)) keys.add("Shift");
    if (rest.length) keys.add(first.key);
  }
  return keys;
}
function useLazyBody(lazy, needed, preload, keymap, actionId) {
  const [, loaded] = react.useReducer((n) => n + 1, 0);
  const Body = lazy.get();
  react.useEffect(() => {
    if (!needed || Body) return;
    let live = true;
    lazy.load().then(
      () => {
        if (live) loaded();
      },
      (err) => console.error("use-kbd: failed to load a modal", err)
    );
    return () => {
      live = false;
    };
  }, [lazy, needed, Body]);
  react.useEffect(() => {
    if (Body || preload === "none") return;
    const load = () => {
      lazy.load().catch(() => {
      });
    };
    preloaders.add(load);
    let cancelIdle;
    if (preload === "idle") {
      if (typeof requestIdleCallback === "function") {
        const id = requestIdleCallback(load, { timeout: 5e3 });
        cancelIdle = () => cancelIdleCallback(id);
      } else {
        const id = setTimeout(load, 2e3);
        cancelIdle = () => clearTimeout(id);
      }
    }
    return () => {
      preloaders.delete(load);
      cancelIdle?.();
    };
  }, [lazy, preload, Body]);
  const keys = react.useMemo(() => keymap ? intentKeys(keymap, actionId) : /* @__PURE__ */ new Set(), [keymap, actionId]);
  react.useEffect(() => {
    if (Body || preload === "none" || !keys.size) return;
    const onKeyDown = (e) => {
      if (keys.has(e.key) || keys.has(e.key.toLowerCase())) lazy.load().catch(() => {
      });
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [lazy, preload, Body, keys]);
  return Body;
}
function useSticky(on) {
  const [sticky, setSticky] = react.useState(on);
  if (on && !sticky) setSticky(true);
  return sticky || on;
}
function ShortcutsModal(props) {
  const { isOpen: isOpenProp, onClose: onCloseProp, defaultBinding = "?", backdropClassName = "kbd-backdrop" } = props;
  const ctx = useMaybeHotkeysContext();
  const [internalIsOpen, setInternalIsOpen] = react.useState(false);
  const isOpen = isOpenProp ?? ctx?.isModalOpen ?? internalIsOpen;
  useAction(exports.ACTION_MODAL, {
    label: "Show shortcuts",
    group: ctx?.builtinGroup ?? exports.DEFAULT_BUILTIN_GROUP,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    sortOrder: 0,
    protected: true,
    // Prevent users from removing the only way to edit shortcuts
    handler: react.useCallback(() => {
      if (ctx) {
        ctx.toggleModal();
      } else {
        setInternalIsOpen((prev) => !prev);
      }
    }, [ctx])
  });
  const onClose = react.useCallback(() => {
    setInternalIsOpen(false);
    if (onCloseProp) {
      onCloseProp();
    } else {
      ctx?.closeModal();
    }
  }, [onCloseProp, ctx]);
  const mounted = useSticky(isOpen);
  const Body = useLazyBody(shortcutsModalBody, mounted, ctx?.preload ?? "idle", ctx?.registry.keymap, exports.ACTION_MODAL);
  if (Body && mounted) return /* @__PURE__ */ jsxRuntime.jsx(Body, { ...props, isOpen, onClose });
  return isOpen ? /* @__PURE__ */ jsxRuntime.jsx("div", { className: backdropClassName, onClick: (e) => {
    if (e.target === e.currentTarget) onClose();
  } }) : null;
}
function Omnibar(props) {
  const { isOpen: isOpenProp, defaultBinding = "mod+k", inline = false, onClose: onCloseProp, children } = props;
  const ctx = useMaybeHotkeysContext();
  useAction(exports.ACTION_OMNIBAR, {
    label: "Command palette",
    group: ctx?.builtinGroup ?? exports.DEFAULT_BUILTIN_GROUP,
    sortOrder: 1,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: react.useCallback(() => ctx?.toggleOmnibar(), [ctx?.toggleOmnibar])
  });
  const isOpen = isOpenProp ?? ctx?.isOmnibarOpen ?? false;
  const mounted = useSticky(isOpen || inline);
  const Body = useLazyBody(omnibarBody, mounted, ctx?.preload ?? "idle", ctx?.registry.keymap, exports.ACTION_OMNIBAR);
  const [draft, setDraft] = react.useState(EMPTY_DRAFT);
  const close = react.useCallback(() => {
    setDraft(EMPTY_DRAFT);
    if (onCloseProp) onCloseProp();
    else ctx?.closeOmnibar();
  }, [onCloseProp, ctx]);
  if (Body && mounted) return /* @__PURE__ */ jsxRuntime.jsx(Body, { ...props, initialQuery: draft.query, initialFocus: draft.focused, initialSubmit: draft.submit ?? void 0 });
  if (!(isOpen || inline) || children) return null;
  return /* @__PURE__ */ jsxRuntime.jsx(
    OmnibarPlaceholder,
    {
      ...props,
      isOpen,
      keymap: props.keymap ?? ctx?.registry.keymap ?? EMPTY_KEYMAP2,
      query: draft.query,
      setDraft,
      close
    }
  );
}
var EMPTY_DRAFT = { query: "", focused: false, submit: null };
function OmnibarPlaceholder({
  isOpen,
  keymap,
  inline = false,
  placeholder = "Type a command...",
  backdropClassName = "kbd-omnibar-backdrop",
  omnibarClassName = "kbd-omnibar",
  query,
  setDraft,
  close
}) {
  const containerRef = react.useRef(null);
  const inputRef = react.useRef(null);
  useOmnibarCloseKeys(isOpen, keymap, close);
  useCloseOnFocusLoss(isOpen && !inline, containerRef, close, inputRef);
  const header = /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-omnibar-header", children: /* @__PURE__ */ jsxRuntime.jsx(
    "input",
    {
      ref: inputRef,
      type: "text",
      className: "kbd-omnibar-input",
      value: query,
      onChange: (e) => {
        const { value } = e.target;
        setDraft((d) => ({ ...d, query: value, submit: null }));
      },
      onKeyDown: (e) => {
        if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
        e.preventDefault();
        const { nativeEvent } = e;
        setDraft((d) => ({ ...d, submit: nativeEvent }));
      },
      onFocus: () => setDraft((d) => ({ ...d, focused: true })),
      onBlur: () => setDraft((d) => ({ ...d, focused: false })),
      placeholder,
      "aria-label": inline ? placeholder : void 0,
      autoFocus: !inline,
      autoComplete: "off",
      autoCorrect: "off",
      autoCapitalize: "off",
      spellCheck: false
    }
  ) });
  if (inline) {
    return /* @__PURE__ */ jsxRuntime.jsx("div", { ref: containerRef, className: `${omnibarClassName} kbd-omnibar-inline`, role: "search", children: header });
  }
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: backdropClassName, onClick: (e) => {
    if (e.target === e.currentTarget) close();
  }, children: /* @__PURE__ */ jsxRuntime.jsx("div", { ref: containerRef, className: omnibarClassName, role: "dialog", "aria-modal": "true", "aria-label": "Command palette", children: header }) });
}
function LookupModal({ defaultBinding = "mod+shift+k" } = {}) {
  const { builtinGroup, isLookupOpen, toggleLookup, preload, registry } = useHotkeysContext();
  useAction(exports.ACTION_LOOKUP, {
    label: "Key lookup",
    group: builtinGroup,
    sortOrder: 2,
    defaultBindings: defaultBinding ? [defaultBinding] : [],
    handler: react.useCallback(() => toggleLookup(), [toggleLookup])
  });
  const mounted = useSticky(isLookupOpen);
  const Body = useLazyBody(lookupModalBody, mounted, preload, registry.keymap, exports.ACTION_LOOKUP);
  return Body && mounted ? /* @__PURE__ */ jsxRuntime.jsx(Body, {}) : null;
}

// src/ModeIndicator.tsx
init_HotkeysProvider();
function ModeIndicator({
  position = "bottom-right",
  className
}) {
  const ctx = useMaybeHotkeysContext();
  const activeMode = ctx?.activeMode;
  const modeInfo = react.useMemo(() => {
    if (!activeMode || !ctx?.modes) return null;
    return ctx.modes.get(activeMode) ?? null;
  }, [activeMode, ctx?.modes]);
  if (!modeInfo || !activeMode) return null;
  const positionClass = `kbd-mode-${position}`;
  const classes = ["kbd-mode-indicator", positionClass, className].filter(Boolean).join(" ");
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: classes,
      style: modeInfo.config.color ? { "--kbd-mode-color": modeInfo.config.color } : void 0,
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-mode-indicator-label", children: modeInfo.config.label }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            className: "kbd-mode-indicator-dismiss",
            onClick: () => ctx?.deactivateMode(),
            "aria-label": `Exit ${modeInfo.config.label} mode`,
            children: "\xD7"
          }
        )
      ]
    }
  );
}

// src/MobileFAB.tsx
init_HotkeysProvider();
function SearchIcon({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("circle", { cx: "11", cy: "11", r: "7" }),
        /* @__PURE__ */ jsxRuntime.jsx("path", { d: "m20 20-4-4" })
      ]
    }
  );
}
function MobileFAB({
  target = "omnibar",
  visibility = "auto",
  hideOnScroll = true,
  scrollIdleDelay = 800,
  className,
  ariaLabel,
  icon
}) {
  const ctx = useMaybeHotkeysContext();
  const [isScrolling, setIsScrolling] = react.useState(false);
  react.useEffect(() => {
    if (!hideOnScroll) return;
    let scrollTimeout;
    const handleScroll = () => {
      setIsScrolling(true);
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        setIsScrolling(false);
      }, scrollIdleDelay);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(scrollTimeout);
    };
  }, [hideOnScroll, scrollIdleDelay]);
  const handleClick = react.useCallback(() => {
    if (!ctx) return;
    if (target === "lookup") {
      ctx.openLookup();
    } else {
      ctx.openOmnibar();
    }
  }, [ctx, target]);
  if (visibility === "never") return null;
  if (!ctx) return null;
  const classNames = ["kbd-fab"];
  if (visibility === "auto") {
    classNames.push("kbd-fab-auto");
  }
  if (isScrolling) {
    classNames.push("kbd-fab-hidden");
  }
  if (className) {
    classNames.push(className);
  }
  const label = ariaLabel ?? (target === "lookup" ? "Open key lookup" : "Open command palette");
  return /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      type: "button",
      className: classNames.join(" "),
      onClick: handleClick,
      "aria-label": label,
      children: icon ?? /* @__PURE__ */ jsxRuntime.jsx(SearchIcon, { className: "kbd-fab-icon" })
    }
  );
}

// src/SpeedDial.tsx
init_constants();
init_HotkeysProvider();

// src/SearchTrigger.tsx
init_HotkeysProvider();
function SearchIcon2({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      className,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: { width: "1em", height: "1em" },
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("circle", { cx: "11", cy: "11", r: "7" }),
        /* @__PURE__ */ jsxRuntime.jsx("path", { d: "m20 20-4-4" })
      ]
    }
  );
}
function SearchTrigger({
  target = "omnibar",
  className,
  ariaLabel,
  children
}) {
  const ctx = useMaybeHotkeysContext();
  const handleClick = react.useCallback(() => {
    if (!ctx) return;
    if (target === "lookup") {
      ctx.openLookup();
    } else {
      ctx.openOmnibar();
    }
  }, [ctx, target]);
  if (!ctx) return null;
  const label = ariaLabel ?? (target === "lookup" ? "Open key lookup" : "Open command palette");
  return /* @__PURE__ */ jsxRuntime.jsx(
    "button",
    {
      type: "button",
      className,
      onClick: handleClick,
      "aria-label": label,
      children: children ?? /* @__PURE__ */ jsxRuntime.jsx(SearchIcon2, {})
    }
  );
}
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
  const id = react.useId();
  react.useLayoutEffect(() => {
    contributed.set(id, actions);
    publish();
  });
  react.useLayoutEffect(() => () => {
    contributed.delete(id);
    publish();
  }, [id]);
}
function useContributedSpeedDialActions() {
  return react.useSyncExternalStore(subscribe, () => snapshot, () => NONE);
}
var { hypot } = Math;
var SPEED_DIAL_CORNERS = ["bottom-right", "bottom-left", "top-right", "top-left"];
var registered = /* @__PURE__ */ new Map();
var hiddenCount = 0;
var version = 0;
var listeners2 = /* @__PURE__ */ new Set();
var notify = () => {
  version++;
  listeners2.forEach((l) => l());
};
var subscribe2 = (l) => {
  listeners2.add(l);
  return () => {
    listeners2.delete(l);
  };
};
var SPEED_DIAL_AVOID_ATTR = "data-speed-dial-avoid";
function useSpeedDialAvoid(ref, policy = "tuck") {
  const current = react.useRef(null);
  react.useEffect(() => {
    const el = ref.current;
    if (el === current.current && (!el || registered.get(el) === policy)) return;
    if (current.current && current.current !== el) registered.delete(current.current);
    current.current = el;
    if (el) registered.set(el, policy);
    notify();
  });
  react.useEffect(() => () => {
    if (!current.current) return;
    registered.delete(current.current);
    current.current = null;
    notify();
  }, []);
}
function useSpeedDialHidden(active = true) {
  react.useEffect(() => {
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
  react.useSyncExternalStore(subscribe2, () => version, () => 0);
  const [overlaps, setOverlaps] = react.useState(noOverlaps);
  const selectors = (avoid ?? []).map((a) => typeof a === "string" ? [a, "tuck"] : [a.selector, a.policy ?? "tuck"]);
  const selectorKey = JSON.stringify(selectors);
  const boxesKey = boxes && JSON.stringify(SPEED_DIAL_CORNERS.map((c) => boxes[c]));
  react.useEffect(() => {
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
    const unsubscribe = subscribe2(sync);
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
var CLEARANCE_GAP = 8;
var MOVE_MS = 300;
var DRAG_THRESHOLD = 8;
var TAB_MARGIN = 30;
var TAB_STEP = 0.1;
var TAB_DETENT = 0.04;
var MENU_MARGIN = 8;
var readerState = ({ corner, hidden, edge, at }) => ({
  ...corner && { corner },
  ...hidden && { hidden: true },
  ...edge && { edge },
  ...at !== void 0 && { at }
});
function loadReader(key) {
  if (!key || typeof window === "undefined") return {};
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return readerState({
      corner: SPEED_DIAL_CORNERS.includes(v?.corner) ? v.corner : void 0,
      hidden: v?.hidden === true,
      edge: v?.edge === "left" || v?.edge === "right" ? v.edge : void 0,
      at: typeof v?.at === "number" && v.at >= 0 && v.at <= 1 ? v.at : void 0
    });
  } catch {
    return {};
  }
}
function saveReader(key, state) {
  if (!key) return;
  try {
    if (Object.keys(state).length) localStorage.setItem(key, JSON.stringify(state));
    else localStorage.removeItem(key);
  } catch {
  }
}
function safeAreaInsets() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
  document.documentElement.append(probe);
  const cs = getComputedStyle(probe);
  const insets = { top: parseFloat(cs.paddingTop) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
  probe.remove();
  return insets;
}
var sameBoxes = (a, b) => !!a && SPEED_DIAL_CORNERS.every((c) => a[c].top === b[c].top && a[c].left === b[c].left && a[c].bottom === b[c].bottom && a[c].right === b[c].right);
var tipText = ({ label, binding }) => binding ? `${label} (${binding})` : label;
var TIP_GAP = 10;
function layoutBox(el, root) {
  let top = 0, left = 0;
  for (let e = el; e && e !== root; e = e.offsetParent) {
    top += e.offsetTop;
    left += e.offsetLeft;
  }
  return { top, left, width: el.offsetWidth, height: el.offsetHeight };
}
var tipTarget = (anchor) => anchor.querySelector(".kbd-speed-dial-tab-handle") ?? anchor;
function placeTooltip(tip, root, anchor) {
  const box = layoutBox(tipTarget(anchor), root);
  tip.style.top = `${box.top + box.height / 2}px`;
  if (root.classList.contains("kbd-speed-dial-left")) {
    tip.style.left = `${box.left + box.width + TIP_GAP}px`;
    tip.style.right = "";
  } else {
    tip.style.right = `${root.clientWidth - box.left + TIP_GAP}px`;
    tip.style.left = "";
  }
}
function tabOffset(from, at) {
  const to = from === "top" ? "bottom" : "top";
  const pct = Math.round((from === "top" ? at : 1 - at) * 1e4) / 100;
  return `calc(clamp(calc(${TAB_MARGIN}px + env(safe-area-inset-${from}, 0px)), ${pct}%, calc(100% - ${TAB_MARGIN}px - env(safe-area-inset-${to}, 0px))) - var(--kbd-speed-dial-size) / 2)`;
}
function isCrossOrigin(href) {
  if (typeof window === "undefined") return /^https?:\/\//i.test(href);
  const url = new URL(href, window.location.href);
  return (url.protocol === "http:" || url.protocol === "https:") && url.origin !== window.location.origin;
}
function ChevronIcon({ direction }) {
  const d = direction === "up" ? "M18 15l-6-6-6 6" : "M6 9l6 6 6-6";
  return /* @__PURE__ */ jsxRuntime.jsx(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2.5",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: { width: "1em", height: "1em" },
      children: /* @__PURE__ */ jsxRuntime.jsx("path", { d })
    }
  );
}
function EyeIcon({ off }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", style: { width: "1em", height: "1em" }, "aria-hidden": true, children: [
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" }),
    /* @__PURE__ */ jsxRuntime.jsx("circle", { cx: "12", cy: "12", r: "3" }),
    off && /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M3 3l18 18" })
  ] });
}
function TabHandle({ kind, side }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("span", { className: `kbd-speed-dial-tab-handle kbd-speed-dial-tab-${kind}`, "aria-hidden": true, children: [
    kind === "caret" && /* @__PURE__ */ jsxRuntime.jsx("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", children: /* @__PURE__ */ jsxRuntime.jsx("path", { d: side === "right" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6" }) }),
    kind === "dots" && /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 8 24", fill: "currentColor", children: [
      /* @__PURE__ */ jsxRuntime.jsx("circle", { cx: "4", cy: "5", r: "2" }),
      /* @__PURE__ */ jsxRuntime.jsx("circle", { cx: "4", cy: "12", r: "2" }),
      /* @__PURE__ */ jsxRuntime.jsx("circle", { cx: "4", cy: "19", r: "2" })
    ] })
  ] });
}
function SpeedDialCore({
  primary,
  actions,
  position,
  longPressDuration = 400,
  className,
  chevronMode = "separate",
  TooltipRenderer,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  closeOnAction = true,
  onAction,
  avoid,
  tabHandle = "pill",
  tabLabel = "Actions",
  onWarm,
  movable = true,
  hideLabel = "Hide button",
  showLabel = "Show button",
  storageKey = "use-kbd-speed-dial",
  rest = "fab",
  tabAt = 0.5
}) {
  const controlled = openProp !== void 0;
  const [facts, setFacts] = react.useState(() => ({
    pinned: openProp ?? defaultOpen,
    hovered: false,
    hoverBlocked: false,
    openRequest: null
  }));
  const factsRef = react.useRef(facts);
  const update = react.useCallback((patch) => {
    factsRef.current = { ...factsRef.current, ...patch };
    setFacts(factsRef.current);
  }, []);
  const [tooltip, setTooltip] = react.useState(null);
  const tipRef = react.useRef(null);
  const containerRef = react.useRef(null);
  const primaryBtnRef = react.useRef(null);
  const chevronRef = react.useRef(null);
  const tabRef = react.useRef(null);
  const menuRef = react.useRef(null);
  const menuId = react.useId();
  const focusFirstOnOpen = react.useRef(false);
  const appHome = `${position?.top != null ? "top" : "bottom"}-${position?.left != null ? "left" : "right"}`;
  const [reader, setReader] = react.useState(() => movable ? loadReader(storageKey) : {});
  react.useEffect(() => {
    if (movable) saveReader(storageKey, reader);
  }, [movable, storageKey, reader]);
  const restTab = rest === "tab";
  const home = movable && reader.corner || appHome;
  const readerHidden = !restTab && movable && !!reader.hidden;
  const moveTo = (next, show) => setReader((r) => readerState({
    ...r,
    corner: next !== appHome ? next : void 0,
    hidden: !show && r.hidden
  }));
  const setHidden = (hidden) => setReader((r) => readerState({ ...r, hidden }));
  const appEdge = appHome.split("-")[1];
  const tabEdge = movable && reader.edge || appEdge;
  const restAt = movable && reader.at !== void 0 ? reader.at : tabAt;
  const landAt = (at) => Math.abs(at - tabAt) < TAB_DETENT ? tabAt : Math.round(Math.min(1, Math.max(0, at)) * 1e3) / 1e3;
  const placeTab = (edge, at) => {
    const landed = landAt(at);
    setReader((r) => readerState({
      ...r,
      edge: edge !== appEdge ? edge : void 0,
      at: landed !== tabAt ? landed : void 0
    }));
  };
  const verticalVal = position?.top ?? position?.bottom ?? 20;
  const horizontalVal = position?.left ?? position?.right ?? 20;
  const [boxes, setBoxes] = react.useState(null);
  react.useLayoutEffect(() => {
    const container = containerRef.current;
    const primary2 = primaryBtnRef.current;
    if (!container || !primary2) return;
    const measure = () => {
      const root = document.documentElement;
      const vw = root.clientWidth;
      const vh = root.clientHeight;
      const chevron = chevronRef.current;
      const w = Math.max(primary2.offsetWidth, chevron?.offsetWidth ?? 0);
      let h = primary2.offsetHeight;
      if (chevron) {
        const ccs = getComputedStyle(chevron);
        h += (parseFloat(getComputedStyle(container).rowGap) || 0) + chevron.offsetHeight + parseFloat(ccs.marginTop) + parseFloat(ccs.marginBottom);
      }
      const insets = safeAreaInsets();
      const next = Object.fromEntries(SPEED_DIAL_CORNERS.map((corner2) => {
        const [v, hz] = corner2.split("-");
        const top = v === "top" ? verticalVal + insets.top : vh - verticalVal - insets.bottom - h;
        const left = hz === "left" ? horizontalVal : vw - horizontalVal - w;
        return [corner2, { top, left, bottom: top + h, right: left + w }];
      }));
      setBoxes((prev) => sameBoxes(prev, next) ? prev : next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(primary2);
    if (chevronRef.current) ro.observe(chevronRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [verticalVal, horizontalVal, chevronMode]);
  const placement = useSpeedDialPlacement(boxes, home, avoid);
  const corner = restTab ? `top-${tabEdge}` : readerHidden ? home : placement.corner;
  const tucked = restTab || readerHidden || placement.tucked;
  const [verticalProp, horizontalProp] = corner.split("-");
  react.useLayoutEffect(() => {
    const tip = tipRef.current, root = containerRef.current;
    if (tip && root && tooltip) placeTooltip(tip, root, tooltip.anchor);
  });
  react.useEffect(() => {
    const tip = tipRef.current, root = containerRef.current;
    if (!tip || !root || !tooltip) return;
    const ro = new ResizeObserver(() => placeTooltip(tip, root, tooltip.anchor));
    ro.observe(tipTarget(tooltip.anchor));
    return () => ro.disconnect();
  }, [tooltip]);
  const box = restTab ? null : boxes?.[corner] ?? null;
  const spot = restTab ? `${tabEdge} ${restAt}` : null;
  const placed = react.useRef({ corner, tucked, spot, tab: null });
  const droppedAt = react.useRef(null);
  const dropping = react.useRef(false);
  react.useLayoutEffect(() => {
    const prev = placed.current;
    const tabNow = restTab ? tabRef.current?.getBoundingClientRect() ?? null : null;
    placed.current = { corner, tucked, spot, tab: tabNow };
    const dropped = droppedAt.current;
    droppedAt.current = null;
    if (dropped) dropping.current = false;
    const container = containerRef.current;
    const primaryBtn = primaryBtnRef.current;
    if (!container || !primaryBtn) return;
    if (!restTab && (tucked || !boxes)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const delta = (from, now) => [
      Math.round(from.left + from.width / 2 - (now.left + now.width / 2)),
      Math.round(from.top + from.height / 2 - (now.top + now.height / 2))
    ];
    let dx;
    let dy;
    if (restTab) {
      const from = dropped ?? (prev.spot !== null && prev.spot !== spot ? prev.tab : null);
      if (!from || !tabNow) return;
      [dx, dy] = delta(from, tabNow);
    } else if (dropped) {
      [dx, dy] = delta(dropped, primaryBtn.getBoundingClientRect());
    } else {
      if (prev.corner === corner || prev.tucked) return;
      dx = boxes[prev.corner].left - boxes[corner].left;
      dy = boxes[prev.corner].top - boxes[corner].top;
    }
    if (!dx && !dy) return;
    const slide = container.animate(
      [{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }],
      { duration: MOVE_MS, easing: "ease-in-out" }
    );
    if (dropped) {
      dropping.current = true;
      const done = () => {
        dropping.current = false;
      };
      slide.finished.then(done, done);
    }
  });
  react.useEffect(() => {
    if (!box) return;
    const root = document.documentElement;
    const vw = root.clientWidth;
    const vh = root.clientHeight;
    const vars = [
      [`--speed-dial-clear-${verticalProp}`, verticalProp === "bottom" ? vh - box.top : box.bottom],
      [`--speed-dial-clear-${horizontalProp}`, horizontalProp === "right" ? vw - box.left : box.right]
    ];
    for (const [name, px] of vars) root.style.setProperty(name, `${px + CLEARANCE_GAP}px`);
    root.dataset.speedDialCorner = `${verticalProp}-${horizontalProp}`;
    return () => {
      for (const [name] of vars) root.style.removeProperty(name);
      delete root.dataset.speedDialCorner;
    };
  }, [box, verticalProp, horizontalProp]);
  react.useEffect(() => {
    const root = document.documentElement;
    root.dataset.speedDialForm = tucked ? "tab" : "fab";
    return () => {
      delete root.dataset.speedDialForm;
    };
  }, [tucked]);
  react.useEffect(() => {
    if (!restTab) return;
    const root = document.documentElement;
    root.dataset.speedDialEdge = tabEdge;
    return () => {
      delete root.dataset.speedDialEdge;
    };
  }, [restTab, tabEdge]);
  react.useEffect(() => {
    if (!tucked) return;
    const active = document.activeElement;
    if (active && (active === primaryBtnRef.current || active === chevronRef.current)) tabRef.current?.focus();
  }, [tucked]);
  const openOf = ({ pinned, hovered, hoverBlocked }) => openProp ?? (pinned || hovered && !hoverBlocked);
  const isExpanded = openOf(facts);
  const currentOpen = () => openOf(factsRef.current);
  const [prevExpanded, setPrevExpanded] = react.useState(isExpanded);
  if (isExpanded !== prevExpanded) {
    setPrevExpanded(isExpanded);
    if (!isExpanded && tooltip?.key.startsWith("action:")) setTooltip(null);
  }
  const menuItems = () => [...menuRef.current?.querySelectorAll('[role="menuitem"]') ?? []];
  react.useLayoutEffect(() => {
    const menu2 = menuRef.current;
    if (!restTab || !isExpanded || !menu2) return;
    menu2.style.removeProperty("translate");
    const { top, bottom } = menu2.getBoundingClientRect();
    const insets = safeAreaInsets();
    const min3 = MENU_MARGIN + insets.top;
    const max3 = document.documentElement.clientHeight - MENU_MARGIN - insets.bottom;
    const shift = top < min3 ? min3 - top : bottom > max3 ? max3 - bottom : 0;
    if (shift) menu2.style.translate = `0 ${Math.round(shift)}px`;
  });
  react.useLayoutEffect(() => {
    const focusFirst = focusFirstOnOpen.current;
    focusFirstOnOpen.current = false;
    if (isExpanded && focusFirst) menuItems()[0]?.focus();
  }, [isExpanded]);
  const prevOpenProp = react.useRef(openProp);
  react.useLayoutEffect(() => {
    if (openProp === prevOpenProp.current) return;
    prevOpenProp.current = openProp;
    if (openProp === void 0) return;
    const { openRequest, hovered } = factsRef.current;
    update(openProp ? { pinned: openRequest !== "hover" } : { pinned: false, hoverBlocked: hovered });
  }, [openProp, update]);
  const change = (next, reason) => {
    if (next === currentOpen()) return;
    if (controlled) update({ openRequest: next ? reason : null });
    else update(next ? { pinned: true } : { pinned: false, hoverBlocked: factsRef.current.hovered });
    onOpenChange?.(next, reason);
  };
  const handlePointerEnter = () => {
    if (dropping.current) return;
    const was = currentOpen();
    update({ hovered: true, hoverBlocked: false });
    if (was) return;
    if (controlled) update({ openRequest: "hover" });
    onOpenChange?.(true, "hover");
  };
  const handlePointerLeave = () => {
    const was = currentOpen();
    const { pinned } = factsRef.current;
    update({ hovered: false, hoverBlocked: false, openRequest: null });
    if (was && !pinned) onOpenChange?.(false, "hover");
  };
  const latest = react.useRef({ currentOpen, change });
  react.useEffect(() => {
    latest.current = { currentOpen, change };
  });
  const focusHome = () => (tabRef.current ?? chevronRef.current ?? primaryBtnRef.current)?.focus();
  react.useEffect(() => {
    if (!isExpanded) return;
    const handler = (e) => {
      const target = e.target;
      if (!document.contains(target)) return;
      if (containerRef.current && !containerRef.current.contains(target)) {
        latest.current.change(false, "outside");
      }
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [isExpanded]);
  react.useEffect(() => {
    const btn = primaryBtnRef.current;
    if (!btn) return;
    let timer = null;
    let longPressFired = false;
    const onTouchStart = (_e) => {
      longPressFired = false;
      timer = setTimeout(() => {
        longPressFired = true;
        longPressed.current = true;
        const { currentOpen: currentOpen2, change: change2 } = latest.current;
        change2(!currentOpen2(), "long-press");
      }, longPressDuration);
    };
    const onTouchEnd = (e) => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (longPressFired) {
        e.preventDefault();
      }
    };
    const onTouchMove = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };
    btn.addEventListener("touchstart", onTouchStart, { passive: false });
    btn.addEventListener("touchend", onTouchEnd, { passive: false });
    btn.addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      btn.removeEventListener("touchstart", onTouchStart);
      btn.removeEventListener("touchend", onTouchEnd);
      btn.removeEventListener("touchmove", onTouchMove);
      if (timer) clearTimeout(timer);
    };
  }, [longPressDuration]);
  const drag = react.useRef(null);
  const [dragZone, setDragZone] = react.useState(null);
  const [tabDrop, setTabDrop] = react.useState(null);
  const [, setDrops] = react.useState(0);
  const suppressClick = react.useRef(false);
  const longPressed = react.useRef(false);
  const zoneAt = (x, y) => {
    const root = document.documentElement;
    return `${y < root.clientHeight / 2 ? "top" : "bottom"}-${x < root.clientWidth / 2 ? "left" : "right"}`;
  };
  const tabSpotAt = (x, y) => {
    const { clientWidth: vw, clientHeight: vh } = document.documentElement;
    const at = y / vh;
    const px = Math.min(vh - TAB_MARGIN, Math.max(TAB_MARGIN, landAt(at) * vh));
    return { edge: x < vw / 2 ? "left" : "right", at, y: Math.round(px) };
  };
  const endDrag = (e, drop) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.dragging) return;
    setDragZone(null);
    setTabDrop(null);
    if (drop) {
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      });
      droppedAt.current = (d.from === "tab" ? tabRef : primaryBtnRef).current?.getBoundingClientRect() ?? null;
      dropping.current = true;
      if (restTab) {
        const { edge, at } = tabSpotAt(e.clientX, e.clientY);
        placeTab(edge, at);
      } else moveTo(zoneAt(e.clientX, e.clientY), d.from === "tab");
    }
    containerRef.current?.style.removeProperty("translate");
    setDrops((n) => n + 1);
  };
  const dragProps = (from) => movable ? {
    onPointerDown: (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      longPressed.current = false;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from, dragging: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      const d = drag.current;
      const container = containerRef.current;
      if (!d || d.id !== e.pointerId || !container) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.dragging) {
        if (longPressed.current || Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        d.dragging = true;
        setTooltip(null);
        const was = currentOpen();
        update({ hoverBlocked: true, ...controlled && !factsRef.current.pinned && { openRequest: null } });
        if (was && !factsRef.current.pinned) onOpenChange?.(false, "hover");
      }
      container.style.translate = `${dx}px ${dy}px`;
      if (restTab) {
        const { edge, y } = tabSpotAt(e.clientX, e.clientY);
        setTabDrop((t) => t?.edge === edge && t.y === y ? t : { edge, y });
        return;
      }
      const zone = zoneAt(e.clientX, e.clientY);
      setDragZone((z) => z === zone ? z : zone);
    },
    onPointerUp: (e) => endDrag(e, true),
    onPointerCancel: (e) => endDrag(e, false)
  } : {};
  const toggleFrom = (reason, e) => {
    if (!currentOpen() && e.detail === 0) focusFirstOnOpen.current = true;
    change(!currentOpen(), reason);
  };
  const handleChevronClick = (e) => {
    if (currentOpen() && !factsRef.current.pinned) update({ pinned: true });
    else toggleFrom("chevron", e);
  };
  const handleKeyDown = (e) => {
    const claim = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (e.key === "Escape") {
      if (!currentOpen()) return;
      claim();
      focusHome();
      change(false, "escape");
      return;
    }
    if (restTab && movable && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && document.activeElement === tabRef.current) {
      const to = {
        ArrowUp: [tabEdge, restAt - TAB_STEP],
        ArrowDown: [tabEdge, restAt + TAB_STEP],
        ArrowLeft: ["left", restAt],
        ArrowRight: ["right", restAt]
      }[e.key];
      if (to) {
        claim();
        placeTab(...to);
        return;
      }
    }
    if (!restTab && movable && e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const [v, h] = home.split("-");
      const next2 = { ArrowUp: `top-${h}`, ArrowDown: `bottom-${h}`, ArrowLeft: `${v}-left`, ArrowRight: `${v}-right` }[e.key];
      const focused = document.activeElement;
      if (next2 && focused && [primaryBtnRef.current, chevronRef.current, tabRef.current].includes(focused)) {
        claim();
        if (next2 !== home) moveTo(next2, false);
        return;
      }
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const active = document.activeElement;
    const items = menuItems();
    const inMenu = !!active && items.includes(active);
    if (e.key === " " && inMenu && active instanceof HTMLAnchorElement) {
      claim();
      active.click();
      return;
    }
    if (e.key === "Home" || e.key === "End") {
      if (!inMenu) return;
      claim();
      (e.key === "Home" ? items[0] : items[items.length - 1]).focus();
      return;
    }
    const outward = verticalProp === "top" ? "ArrowDown" : "ArrowUp";
    const inward = verticalProp === "top" ? "ArrowUp" : "ArrowDown";
    const step = e.key === outward ? 1 : e.key === inward ? -1 : 0;
    if (!step || !active) return;
    const triggers = (tucked ? [tabRef.current] : [primaryBtnRef.current, chevronRef.current]).filter((el) => !!el);
    const seq = [...triggers, ...items];
    const i = seq.indexOf(active);
    if (i < 0) return;
    const next = seq[i + step];
    if (next) {
      claim();
      if (items.includes(next) && !factsRef.current.pinned) update({ pinned: true });
      next.focus();
    } else if (step > 0 && !currentOpen()) {
      claim();
      focusFirstOnOpen.current = true;
      change(true, "keyboard");
    } else if (inMenu) {
      claim();
    }
  };
  const runAction = (action, e) => {
    action.onClick?.();
    onAction?.(action.key, e);
    if (!closeOnAction || action.keepOpen) return;
    if (e.detail === 0 && containerRef.current?.contains(document.activeElement)) focusHome();
    change(false, "action");
  };
  const containerClasses = ["kbd-speed-dial"];
  if (isExpanded) containerClasses.push("kbd-speed-dial-expanded");
  if (tucked) containerClasses.push("kbd-speed-dial-tucked");
  if (verticalProp === "top") containerClasses.push("kbd-speed-dial-top");
  if (horizontalProp === "left") containerClasses.push("kbd-speed-dial-left");
  if (chevronMode === "badge") containerClasses.push("kbd-speed-dial-badge-mode");
  if (movable) containerClasses.push("kbd-speed-dial-movable");
  if (restTab) containerClasses.push("kbd-speed-dial-rest-tab");
  if (dragZone) containerClasses.push("kbd-speed-dial-dragging");
  if (className) containerClasses.push(className);
  const chevronClasses = ["kbd-speed-dial-chevron"];
  if (isExpanded && facts.pinned) chevronClasses.push("kbd-speed-dial-sticky");
  if (chevronMode === "badge") chevronClasses.push("kbd-speed-dial-badge");
  const menu = [
    ...tucked ? [{ ...primary, key: primary.key ?? "_primary" }] : [],
    ...actions ?? [],
    ...!movable || restTab ? [] : readerHidden ? [{ key: "_show", label: showLabel, icon: /* @__PURE__ */ jsxRuntime.jsx(EyeIcon, {}), onClick: () => setHidden(false) }] : [{ key: "_hide", label: hideLabel, icon: /* @__PURE__ */ jsxRuntime.jsx(EyeIcon, { off: true }), onClick: () => setHidden(true) }]
  ];
  const fabHidden = tucked ? { tabIndex: -1, "aria-hidden": true } : {};
  const chevronTitle = !isExpanded ? "Expand actions" : facts.pinned ? "Collapse actions" : "Keep actions open";
  const tips = new Map([
    ...tucked ? [["tab", { label: tabLabel }]] : [],
    ["primary", primary],
    ...chevronMode !== "none" ? [["chevron", { label: chevronTitle }]] : [],
    ...isExpanded ? menu.map((action) => [`action:${action.key}`, action]) : []
  ]);
  const shownTip = tooltip && tips.get(tooltip.key);
  const bindingIds = new Map([...tips].filter(([, tip]) => tip.binding).map(([key], i) => [key, `${menuId}-kbd-${i}`]));
  const tipProps = (key) => ({
    onPointerEnter: (e) => {
      if (e.pointerType === "mouse") setTooltip({ key, anchor: e.currentTarget });
    },
    onPointerLeave: () => setTooltip(null),
    onFocus: (e) => {
      if (e.currentTarget.matches(":focus-visible")) setTooltip({ key, anchor: e.currentTarget });
    },
    onBlur: () => setTooltip((t) => t?.key === key ? null : t),
    "aria-describedby": bindingIds.get(key)
  });
  const triggerProps = { "aria-haspopup": "menu", "aria-controls": menuId, "aria-expanded": isExpanded };
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    dragZone && boxes && SPEED_DIAL_CORNERS.map((c) => {
      const b = boxes[c];
      return /* @__PURE__ */ jsxRuntime.jsx(
        "div",
        {
          className: `kbd-speed-dial-drop${c === dragZone ? " kbd-speed-dial-drop-target" : ""}`,
          "data-corner": c,
          style: { top: b.top, left: b.left, width: b.right - b.left, height: b.bottom - b.top },
          "aria-hidden": true
        },
        c
      );
    }),
    tabDrop && /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: "kbd-speed-dial-drop kbd-speed-dial-drop-target",
        "data-edge": tabDrop.edge,
        style: { top: tabDrop.y - 18, height: 36, width: 20, [tabDrop.edge]: 0 },
        "aria-hidden": true
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        ref: containerRef,
        className: containerClasses.join(" "),
        style: {
          position: "fixed",
          [verticalProp]: restTab ? tabOffset(verticalProp, restAt) : `calc(${verticalVal}px + env(safe-area-inset-${verticalProp}, 0px))`,
          [horizontalProp]: `${horizontalVal}px`,
          "--kbd-speed-dial-offset": `${horizontalVal}px`
        },
        onPointerEnter: (e) => {
          onWarm?.();
          if (e.pointerType === "mouse" && !tucked) handlePointerEnter();
        },
        onPointerLeave: (e) => {
          if (e.pointerType === "mouse") handlePointerLeave();
        },
        onPointerDown: onWarm,
        onFocus: onWarm,
        onKeyDown: handleKeyDown,
        onClickCapture: (e) => {
          if (!suppressClick.current) return;
          suppressClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        },
        children: [
          tucked && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              ref: tabRef,
              type: "button",
              className: "kbd-speed-dial-tab",
              onClick: (e) => toggleFrom("tab", e),
              "aria-label": tabLabel,
              ...triggerProps,
              ...tipProps("tab"),
              ...dragProps("tab"),
              children: /* @__PURE__ */ jsxRuntime.jsx(TabHandle, { kind: tabHandle, side: horizontalProp })
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              ref: primaryBtnRef,
              type: "button",
              ...fabHidden,
              className: "kbd-speed-dial-primary",
              onClick: primary.onClick,
              "aria-label": primary.label,
              ...tipProps("primary"),
              ...dragProps("fab"),
              children: primary.icon
            }
          ),
          chevronMode !== "none" && /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              ref: chevronRef,
              type: "button",
              ...fabHidden,
              className: chevronClasses.join(" "),
              onClick: handleChevronClick,
              "aria-label": chevronTitle,
              ...triggerProps,
              ...tipProps("chevron"),
              ...dragProps("fab"),
              children: /* @__PURE__ */ jsxRuntime.jsx(ChevronIcon, { direction: isExpanded === (verticalProp === "top") ? "up" : "down" })
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            "div",
            {
              ref: menuRef,
              id: menuId,
              className: "kbd-speed-dial-menu",
              role: "menu",
              "aria-orientation": "vertical",
              "aria-label": tucked ? tabLabel : "Actions",
              hidden: !isExpanded,
              children: isExpanded && menu.map((action) => {
                const cls = "kbd-speed-dial-action";
                const { label } = action;
                const tip = tipProps(`action:${action.key}`);
                const item = { role: "menuitem", tabIndex: -1 };
                if (action.href) {
                  const external = action.external ?? isCrossOrigin(action.href);
                  return /* @__PURE__ */ jsxRuntime.jsx(
                    "a",
                    {
                      className: cls,
                      href: action.href,
                      onClick: (e) => runAction(action, e),
                      "aria-label": label,
                      ...item,
                      ...external ? { target: "_blank", rel: "noopener noreferrer" } : {},
                      ...tip,
                      children: action.icon
                    },
                    action.key
                  );
                }
                return /* @__PURE__ */ jsxRuntime.jsx(
                  "button",
                  {
                    type: "button",
                    className: cls,
                    onClick: (e) => runAction(action, e),
                    "aria-label": label,
                    ...item,
                    ...tip,
                    children: action.icon
                  },
                  action.key
                );
              })
            }
          ),
          tooltip && shownTip && (TooltipRenderer ? /* @__PURE__ */ jsxRuntime.jsx(TooltipRenderer, { title: tipText(shownTip), label: shownTip.label, binding: shownTip.binding, anchor: tooltip.anchor }, tooltip.key) : /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: tipRef, className: "kbd-speed-dial-tooltip", "aria-hidden": "true", children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-speed-dial-tooltip-label", children: shownTip.label }),
            shownTip.binding && /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "kbd-speed-dial-tooltip-kbd", children: shownTip.binding })
          ] }, tooltip.key)),
          bindingIds.size > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { hidden: true, children: [...bindingIds].map(([key, id]) => /* @__PURE__ */ jsxRuntime.jsx("span", { id, children: tips.get(key).binding }, key)) })
        ]
      }
    )
  ] });
}

// src/SpeedDial.tsx
init_utils();
var SHORTCUTS_KEY = "_kbd_shortcuts";
function KeyboardIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      style: { width: "1em", height: "1em" },
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("rect", { x: "2", y: "4", width: "20", height: "16", rx: "2" }),
        /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8" })
      ]
    }
  );
}
function SpeedDial({
  actions,
  showShortcuts = true,
  primaryIcon,
  ariaLabel = "Open command palette",
  ...props
}) {
  const ctx = useMaybeHotkeysContext();
  const contributed2 = useContributedSpeedDialActions();
  if (!ctx) return null;
  const bindingOf = (actionId) => {
    const binding = actionId && ctx.registry.getFirstBindingForAction(actionId);
    return binding ? formatBinding(binding) : void 0;
  };
  const shortcuts = (own) => ({
    key: SHORTCUTS_KEY,
    label: own?.label ?? "Shortcuts",
    icon: own?.icon ?? /* @__PURE__ */ jsxRuntime.jsx(KeyboardIcon, {}),
    onClick: () => {
      ctx.openModal();
      own?.onClick?.();
    },
    binding: bindingOf(exports.ACTION_MODAL),
    keepOpen: own?.keepOpen
  });
  const all = [...contributed2, ...actions ?? []];
  const menu = [];
  if (showShortcuts && !all.some((action) => action.key === SHORTCUTS_KEY)) menu.push(shortcuts());
  const keys = new Set(menu.map((action) => action.key));
  for (const own of all) {
    const { actionId, label, onClick, ...action } = own;
    if (keys.has(action.key)) continue;
    keys.add(action.key);
    if (action.key === SHORTCUTS_KEY) {
      if (showShortcuts) menu.push(shortcuts(own));
      continue;
    }
    menu.push({
      ...action,
      label: label ?? (actionId && ctx.registry.actions.get(actionId)?.config.label) ?? action.key,
      binding: bindingOf(actionId),
      onClick: actionId ? () => {
        ctx.executeAction(actionId);
        onClick?.();
      } : onClick
    });
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    SpeedDialCore,
    {
      ...props,
      primary: {
        key: "_kbd_search",
        label: ariaLabel,
        icon: primaryIcon ?? /* @__PURE__ */ jsxRuntime.jsx(SearchIcon2, { className: "kbd-speed-dial-icon" }),
        onClick: () => ctx.openOmnibar(),
        binding: bindingOf(exports.ACTION_OMNIBAR)
      },
      actions: menu,
      tabLabel: "Search and actions",
      onWarm: preloadModals
    }
  );
}

// src/index.ts
init_OmnibarResultContent();

// src/SequenceModal.tsx
init_HotkeysProvider();
init_KeyElements();
function SequenceModal() {
  const {
    getCompletions,
    registry,
    executeAction
  } = useHotkeysContext();
  const {
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    sequenceTimeoutStartedAt: timeoutStartedAt,
    sequenceTimeout
  } = useSequenceState();
  const [selectedIndex, setSelectedIndex] = react.useState(0);
  const [hasInteracted, setHasInteracted] = react.useState(false);
  const completions = react.useMemo(() => {
    if (pendingKeys.length === 0) return [];
    return getCompletions(pendingKeys);
  }, [getCompletions, pendingKeys]);
  const flatCompletions = react.useMemo(() => {
    const items = [];
    for (const c of completions) {
      for (const action of c.actions) {
        const displayKey = c.isComplete ? "\u21B5" : c.nextKeys;
        items.push({
          completion: c,
          action,
          displayKey,
          isComplete: c.isComplete
        });
      }
    }
    return items;
  }, [completions]);
  const itemCount = flatCompletions.length;
  const shouldShowTimeout = timeoutStartedAt !== null && completions.length === 1 && !hasInteracted;
  react.useEffect(() => {
    setSelectedIndex(0);
    setHasInteracted(false);
  }, [pendingKeys]);
  const executeSelected = react.useCallback(() => {
    if (selectedIndex >= 0 && selectedIndex < flatCompletions.length) {
      const item = flatCompletions[selectedIndex];
      executeAction(item.action, item.completion.captures);
      cancelSequence();
    }
  }, [selectedIndex, flatCompletions, executeAction, cancelSequence]);
  react.useEffect(() => {
    if (!isAwaitingSequence || pendingKeys.length === 0) return;
    const handleKeyDown = (e) => {
      if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          e.stopPropagation();
          setSelectedIndex((prev) => Math.min(prev + 1, itemCount - 1));
          setHasInteracted(true);
          break;
        case "ArrowUp":
          e.preventDefault();
          e.stopPropagation();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          setHasInteracted(true);
          break;
        case "Enter":
          e.preventDefault();
          e.stopPropagation();
          executeSelected();
          break;
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [isAwaitingSequence, pendingKeys.length, itemCount, executeSelected]);
  const renderKey = react.useCallback((combo, index) => {
    const { key, modifiers } = combo;
    return /* @__PURE__ */ jsxRuntime.jsxs("kbd", { className: "kbd-kbd", children: [
      renderModifierIcons(modifiers),
      renderKeyContent(key)
    ] }, index);
  }, []);
  const getActionLabel = (actionId, captures) => {
    const action = registry.actions.get(actionId);
    let label = action?.config.label || actionId;
    if (captures && captures.length > 0) {
      let captureIdx = 0;
      label = label.replace(/\bN\b/g, () => {
        if (captureIdx < captures.length) {
          return String(captures[captureIdx++]);
        }
        return "N";
      });
    }
    return label;
  };
  if (!isAwaitingSequence || pendingKeys.length === 0) {
    return null;
  }
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-sequence-backdrop", onClick: cancelSequence, children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-sequence", onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "kbd-sequence-current", children: [
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-sequence-keys", children: pendingKeys.map((combo, i) => renderKey(combo, i)) }),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-ellipsis", children: "\u2026" })
    ] }),
    shouldShowTimeout && /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        className: "kbd-sequence-timeout",
        style: { animationDuration: `${sequenceTimeout}ms` }
      },
      timeoutStartedAt
    ),
    flatCompletions.length > 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-sequence-completions", children: flatCompletions.map((item, index) => /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `kbd-sequence-completion ${index === selectedIndex ? "selected" : ""} ${item.isComplete ? "complete" : ""}`,
        children: [
          item.isComplete ? /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "kbd-kbd", children: "\u21B5" }) : item.completion.nextKeySeq ? renderKeySeq(item.completion.nextKeySeq) : /* @__PURE__ */ jsxRuntime.jsx("kbd", { className: "kbd-kbd", children: item.displayKey }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-arrow", children: "\u2192" }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "kbd-sequence-actions", children: getActionLabel(item.action, item.completion.captures) })
        ]
      },
      `${item.completion.fullSequence}-${item.action}`
    )) }),
    flatCompletions.length === 0 && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "kbd-sequence-empty", children: "No matching shortcuts" })
  ] }) });
}

// src/index.ts
init_ModifierIcons();
init_KeyIcons();
init_utils();
init_constants();

exports.ArrowsDouble = ArrowsDouble;
exports.ArrowsDpad = ArrowsDpad;
exports.ArrowsMove = ArrowsMove;
exports.Backspace = Backspace;
exports.BindingBadge = BindingBadge;
exports.Down = Down;
exports.Enter = Enter;
exports.EntrySnippet = EntrySnippet;
exports.HOST_TOGGLE_KEYWORDS = HOST_TOGGLE_KEYWORDS;
exports.Highlight = Highlight;
exports.HostToggle = HostToggle;
exports.HotkeysProvider = HotkeysProvider;
exports.Kbd = Kbd;
exports.KbdLookup = KbdLookup;
exports.KbdModal = KbdModal;
exports.KbdOmnibar = KbdOmnibar;
exports.Kbds = Kbds;
exports.Key = Key;
exports.KeybindingEditor = KeybindingEditor;
exports.Left = Left;
exports.LookupModal = LookupModal;
exports.MobileFAB = MobileFAB;
exports.ModeIndicator = ModeIndicator;
exports.Omnibar = Omnibar;
exports.ResultContext = ResultContext;
exports.ResultPreview = ResultPreview;
exports.ResultSnippet = ResultSnippet;
exports.Right = Right;
exports.SPEED_DIAL_AVOID_ATTR = SPEED_DIAL_AVOID_ATTR;
exports.SearchIcon = SearchIcon2;
exports.SearchTrigger = SearchTrigger;
exports.SequenceModal = SequenceModal;
exports.ShortcutsModal = ShortcutsModal;
exports.SpeedDial = SpeedDial;
exports.SpeedDialCore = SpeedDialCore;
exports.Up = Up;
exports.bindingHasPlaceholders = bindingHasPlaceholders;
exports.bindingsCollide = bindingsCollide;
exports.computeSelected = computeSelected;
exports.contextMatch = contextMatch;
exports.countPlaceholders = countPlaceholders;
exports.createTwoColumnRenderer = createTwoColumnRenderer;
exports.entrySnippets = entrySnippets;
exports.extractCaptures = extractCaptures;
exports.findConflicts = findConflicts;
exports.formatBinding = formatBinding;
exports.formatCombination = formatCombination;
exports.formatKeyForDisplay = formatKeyForDisplay;
exports.formatKeySeq = formatKeySeq;
exports.fuzzyMatch = fuzzyMatch;
exports.getActionBindings = getActionBindings;
exports.getConflictsArray = getConflictsArray;
exports.getKeyIcon = getKeyIcon;
exports.getModifierIcon = getModifierIcon;
exports.getSequenceCompletions = getSequenceCompletions;
exports.hasAnyPlaceholderBindings = hasAnyPlaceholderBindings;
exports.hasConflicts = hasConflicts;
exports.hasDigitPlaceholders = hasDigitPlaceholders;
exports.hotkeySequenceToKeySeq = hotkeySequenceToKeySeq;
exports.isDevHost = isDevHost;
exports.isDigitPlaceholder = isDigitPlaceholder;
exports.isLocalHost = isLocalHost;
exports.isMac = isMac;
exports.isModifierKey = isModifierKey;
exports.isPlaceholderSentinel = isPlaceholderSentinel;
exports.isSequence = isSequence;
exports.isShiftedSymbol = isShiftedSymbol;
exports.keySeqToHotkeySequence = keySeqToHotkeySequence;
exports.markedSnippet = markedSnippet;
exports.modModifier = modModifier;
exports.normalizeKey = normalizeKey;
exports.otherHostUrl = otherHostUrl;
exports.parseHotkeyString = parseHotkeyString;
exports.parseKeySeq = parseKeySeq;
exports.parseQueryNumbers = parseQueryNumbers;
exports.resolveModifiers = resolveModifiers;
exports.searchActions = searchActions;
exports.snippet = snippet;
exports.strictMatch = strictMatch;
exports.subscribeLocation = subscribeLocation;
exports.termRanges = termRanges;
exports.urlLabel = urlLabel;
exports.useAction = useAction;
exports.useActionPair = useActionPair;
exports.useActionTriplet = useActionTriplet;
exports.useActions = useActions;
exports.useActionsRegistry = useActionsRegistry;
exports.useArrowGroup = useArrowGroup;
exports.useEditableHotkeys = useEditableHotkeys;
exports.useHostToggle = useHostToggle;
exports.useHotkeys = useHotkeys;
exports.useHotkeysContext = useHotkeysContext;
exports.useLocationHref = useLocationHref;
exports.useMaybeHotkeysContext = useMaybeHotkeysContext;
exports.useMaybeSequenceState = useMaybeSequenceState;
exports.useMode = useMode;
exports.useModesRegistry = useModesRegistry;
exports.useOmnibar = useOmnibar;
exports.useOmnibarEndpoint = useOmnibarEndpoint;
exports.useOmnibarEndpointsRegistry = useOmnibarEndpointsRegistry;
exports.useParamEntry = useParamEntry;
exports.useRecordHotkey = useRecordHotkey;
exports.useRowSelection = useRowSelection;
exports.useRowSelectionKeys = useRowSelectionKeys;
exports.useSequenceState = useSequenceState;
exports.useSpeedDialActions = useSpeedDialActions;
exports.useSpeedDialAvoid = useSpeedDialAvoid;
exports.useSpeedDialHidden = useSpeedDialHidden;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map