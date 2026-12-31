// src/utils.ts
var { max, min } = Math;
var SHIFTED_SYMBOLS = /* @__PURE__ */ new Set([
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
var KEY_ALIASES = {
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
var DIGIT_PLACEHOLDER = "__DIGIT__";
var DIGITS_PLACEHOLDER = "__DIGITS__";
var FLOAT_PLACEHOLDER = "__FLOAT__";
function isPlaceholderSentinel(key) {
  return key === DIGIT_PLACEHOLDER || key === DIGITS_PLACEHOLDER || key === FLOAT_PLACEHOLDER;
}
function formatSingleCombination(combo) {
  if (combo.key === DIGIT_PLACEHOLDER) {
    return { display: "#", id: "\\d" };
  }
  if (combo.key === DIGITS_PLACEHOLDER) {
    return { display: "##", id: "\\d+" };
  }
  if (combo.key === FLOAT_PLACEHOLDER) {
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
var SHIFTED_CHARS = /* @__PURE__ */ new Set([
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
var NO_MODIFIERS = { ctrl: false, alt: false, shift: false, meta: false };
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
  if (/^[0-9]$/.test(pending.key) && (pattern.key === DIGIT_PLACEHOLDER || pattern.key === DIGITS_PLACEHOLDER || pattern.key === FLOAT_PLACEHOLDER)) {
    return true;
  }
  if (pending.key === "." && pattern.key === FLOAT_PLACEHOLDER) {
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
var WORD_BOUNDARY = /[\s\-_./:,;()[\]]/;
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
var WORD_CHAR = /[\p{L}\p{N}]/u;
function startsWord(text, i) {
  if (i === 0 || !WORD_CHAR.test(text[i - 1])) return true;
  return /\p{Ll}/u.test(text[i - 1]) && /\p{Lu}/u.test(text[i]);
}
function queryTerms(query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}
function literalMatch(terms, text, { words = true } = {}) {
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
      if (words && !wordStart) continue;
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
        if (words && !startsWord(text, p)) continue;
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
  const words = [];
  for (let i = 0; i < text.length; i++) {
    if (!WORD_CHAR.test(text[i]) || !startsWord(text, i)) continue;
    let end = i + 1;
    while (end < text.length && WORD_CHAR.test(text[end]) && !startsWord(text, end)) end++;
    words.push([i, end]);
  }
  const Q = q.length;
  const W = words.length;
  const cell = (qi, wi) => qi * (W + 1) + wi;
  const best = new Float64Array((Q + 1) * (W + 1)).fill(-Infinity);
  const piece = new Uint32Array((Q + 1) * (W + 1));
  for (let wi = 0; wi <= W; wi++) best[cell(Q, wi)] = 0;
  for (let qi = Q - 1; qi >= 0; qi--) {
    for (let wi = W - 1; wi >= 0; wi--) {
      let b = best[cell(qi, wi + 1)] - (qi > 0 ? 1 : 0.1);
      let p = 0;
      const [start, end] = words[wi];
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
    ranges.push([words[wi][0], words[wi][0] + p]);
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
function literalFields(terms, fields, words) {
  const covered = terms.map(() => false);
  let labelComplete = false;
  const matches = [];
  for (const { field, text, weight } of fields) {
    const m = literalMatch(terms, text, { words });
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
  const words = literalFields(terms, literal, true);
  if (words.labelComplete) return { tier: 1, matches: words.matches };
  if (words.covered) return { tier: 2, matches: words.matches };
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
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\xA0" };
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

export { DIGITS_PLACEHOLDER, DIGIT_PLACEHOLDER, FLOAT_PLACEHOLDER, bindingHasPlaceholders, bindingsCollide, findConflicts, formatBinding, formatCombination, formatKeyForDisplay, formatKeySeq, fuzzyMatch, getActionBindings, getConflictsArray, getSequenceCompletions, hasAnyPlaceholderBindings, hasConflicts, hasDigitPlaceholders, hotkeySequenceToKeySeq, initialsMatch, isMac, isModifierKey, isPlaceholderSentinel, isSequence, isShiftedChar, isShiftedSymbol, keySeqToHotkeySequence, literalMatch, markedSnippet, modModifier, normalizeKey, parseHotkeyString, parseKeySeq, parseQueryNumbers, queryTerms, rankMatch, resolveModifiers, searchActions, snippet, strictMatch, termRanges };
//# sourceMappingURL=chunk-33N3GV67.js.map
//# sourceMappingURL=chunk-33N3GV67.js.map