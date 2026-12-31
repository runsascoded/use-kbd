import type { KeyCombination, KeyCombinationDisplay, HotkeySequence, SeqElem, KeySeq, Modifiers } from './types'

const { max, min } = Math

/**
 * Symbols that require Shift key on US keyboard layout.
 * When these are the key, we should not show/store the shift modifier
 * since it's implicit in the symbol itself.
 */
const SHIFTED_SYMBOLS = new Set([
  '!', '@', '#', '$', '%', '^', '&', '*', '(', ')',
  '_', '+', '{', '}', '|', ':', '"', '<', '>', '?', '~',
])

/**
 * Check if a key is a shifted symbol (requires Shift on US keyboard).
 * For these keys, shift modifier should be implicit, not shown separately.
 */
export function isShiftedSymbol(key: string): boolean {
  return SHIFTED_SYMBOLS.has(key)
}

/**
 * Detect if running on macOS/iOS
 */
export function isMac(): boolean {
  if (typeof navigator === 'undefined') return false
  // Use userAgentData if available (modern browsers), fallback to userAgent
  const platform = (navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform
  if (platform) {
    return platform === 'macOS' || platform === 'iOS'
  }
  return /Mac|iPhone|iPad|iPod/.test(navigator.userAgent)
}

/**
 * The platform's main modifier, which `mod` in a binding stands for: `meta`
 * (⌘) on a Mac, `ctrl` elsewhere. Off a Mac, `meta` is the Windows or Super
 * key, whose combinations the OS or desktop mostly takes.
 */
export function modModifier(): 'meta' | 'ctrl' {
  return isMac() ? 'meta' : 'ctrl'
}

/**
 * Aliases for common key names (user-friendly → canonical).
 * Applied after lowercasing, so use lowercase keys.
 */
const KEY_ALIASES: Record<string, string> = {
  'left': 'arrowleft',
  'right': 'arrowright',
  'up': 'arrowup',
  'down': 'arrowdown',
  'esc': 'escape',
  'del': 'delete',
  'return': 'enter',
  'ins': 'insert',
  'pgup': 'pageup',
  'pgdn': 'pagedown',
  'pgdown': 'pagedown',
}

/**
 * Normalize a key name to a canonical form.
 * Handles browser event key names (ArrowUp) and user-friendly aliases (up, left).
 */
export function normalizeKey(key: string): string {
  // Handle special keys from browser events (mixed case)
  const keyMap: Record<string, string> = {
    ' ': 'space',
    'Escape': 'escape',
    'Enter': 'enter',
    'Tab': 'tab',
    'Backspace': 'backspace',
    'Delete': 'delete',
    'Insert': 'insert',
    'ArrowUp': 'arrowup',
    'ArrowDown': 'arrowdown',
    'ArrowLeft': 'arrowleft',
    'ArrowRight': 'arrowright',
    'Home': 'home',
    'End': 'end',
    'PageUp': 'pageup',
    'PageDown': 'pagedown',
  }

  if (key in keyMap) {
    return keyMap[key]
  }

  // Lowercase for further processing
  const lower = key.toLowerCase()

  // Apply user-friendly aliases
  if (lower in KEY_ALIASES) {
    return KEY_ALIASES[lower]
  }

  // Single characters to lowercase
  if (key.length === 1) {
    return lower
  }

  // Function keys (F1-F12)
  if (/^F\d{1,2}$/i.test(key)) {
    return lower
  }

  return lower
}

/**
 * Format a key for display (platform-aware)
 */
export function formatKeyForDisplay(key: string): string {
  const displayMap: Record<string, string> = {
    'space': 'Space',
    'escape': 'Esc',
    'enter': '↵',
    'tab': '⇥',
    'backspace': '⌫',
    'delete': 'Del',
    'arrowup': '↑',
    'arrowdown': '↓',
    'arrowleft': '←',
    'arrowright': '→',
    'home': 'Home',
    'end': 'End',
    'pageup': 'PgUp',
    'pagedown': 'PgDn',
  }

  if (key in displayMap) {
    return displayMap[key]
  }

  // Function keys
  if (/^f\d{1,2}$/.test(key)) {
    return key.toUpperCase()
  }

  // Single letter - uppercase for display
  if (key.length === 1) {
    return key.toUpperCase()
  }

  return key
}

/**
 * Sentinel values for digit placeholders in KeyCombination.key
 * These are used during recording to represent placeholder patterns.
 */
export const DIGIT_PLACEHOLDER = '__DIGIT__'
export const DIGITS_PLACEHOLDER = '__DIGITS__'
export const FLOAT_PLACEHOLDER = '__FLOAT__'

/**
 * Check if a key string is a digit placeholder sentinel value.
 * Used during recording to identify placeholder keys.
 */
export function isPlaceholderSentinel(key: string): boolean {
  return key === DIGIT_PLACEHOLDER || key === DIGITS_PLACEHOLDER || key === FLOAT_PLACEHOLDER
}

/**
 * Format a single KeyCombination (internal helper)
 */
function formatSingleCombination(combo: KeyCombination): { display: string; id: string } {
  // Handle digit placeholder sentinels
  if (combo.key === DIGIT_PLACEHOLDER) {
    return { display: '#', id: '\\d' }
  }
  if (combo.key === DIGITS_PLACEHOLDER) {
    return { display: '##', id: '\\d+' }
  }
  if (combo.key === FLOAT_PLACEHOLDER) {
    return { display: '#.#', id: '\\f' }
  }

  const mac = isMac()
  const parts: string[] = []
  const idParts: string[] = []

  // Order: Ctrl/Cmd, Alt/Option, Shift, Key
  if (combo.modifiers.ctrl) {
    parts.push(mac ? '⌃' : 'Ctrl')
    idParts.push('ctrl')
  }
  if (combo.modifiers.meta) {
    parts.push(mac ? '⌘' : 'Win')
    idParts.push('meta')
  }
  if (combo.modifiers.alt) {
    parts.push(mac ? '⌥' : 'Alt')
    idParts.push('alt')
  }
  if (combo.modifiers.shift) {
    parts.push(mac ? '⇧' : 'Shift')
    idParts.push('shift')
  }

  parts.push(formatKeyForDisplay(combo.key))
  idParts.push(combo.key)

  return {
    display: mac ? parts.join('') : parts.join('+'),
    id: idParts.join('+'),
  }
}

/**
 * Convert a KeyCombination or HotkeySequence to display format
 */
export function formatCombination(combo: KeyCombination): KeyCombinationDisplay
export function formatCombination(sequence: HotkeySequence): KeyCombinationDisplay
export function formatCombination(input: KeyCombination | HotkeySequence): KeyCombinationDisplay {
  // Handle array (sequence)
  if (Array.isArray(input)) {
    if (input.length === 0) {
      return { display: '', id: '', isSequence: false }
    }
    if (input.length === 1) {
      const single = formatSingleCombination(input[0])
      return { ...single, isSequence: false }
    }
    // Multiple keys = sequence
    const formatted = input.map(formatSingleCombination)
    return {
      display: formatted.map(f => f.display).join(' '),
      id: formatted.map(f => f.id).join(' '),
      isSequence: true,
    }
  }

  // Handle single KeyCombination
  const single = formatSingleCombination(input)
  return { ...single, isSequence: false }
}

/**
 * Format a binding string for display.
 * Takes a binding like "mod+k" or "2 w" and returns a display string like "⌘K" or "2 W".
 *
 * @example
 * formatBinding('mod+k')  // "⌘K" on a Mac, "Ctrl+K" elsewhere
 * formatBinding('meta+k') // "⌘K" on a Mac, "Win+K" elsewhere
 * formatBinding('2 w')    // "2 W"
 * formatBinding('?')      // "?"
 */
export function formatBinding(binding: string): string {
  const parsed = parseHotkeyString(binding)
  return formatCombination(parsed).display
}

/**
 * Check if a key is a modifier key
 */
export function isModifierKey(key: string): boolean {
  return ['Control', 'Alt', 'Shift', 'Meta'].includes(key)
}

/**
 * Characters that require shift to type (US keyboard layout)
 * When matching these keys, we should ignore shiftKey mismatch
 */
const SHIFTED_CHARS = new Set([
  '~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')',
  '_', '+', '{', '}', '|', ':', '"', '<', '>', '?',
])

/**
 * Check if a key is a shifted character (requires shift to type)
 */
export function isShiftedChar(key: string): boolean {
  return SHIFTED_CHARS.has(key)
}

/**
 * Check if a hotkey string represents a sequence (space-separated keys)
 */
export function isSequence(hotkeyStr: string): boolean {
  // A sequence has spaces that aren't inside a modifier combo
  // "2 w" is a sequence, "ctrl+k" is not, "ctrl+k ctrl+c" is a sequence
  return hotkeyStr.includes(' ')
}

/**
 * Parse a single combination string (e.g., "ctrl+k") to KeyCombination.
 * Supports uppercase letters as shorthand for shift+letter (e.g., "J" → shift+j)
 */
/**
 * Split a combination string on its `+` separators. A `+` that ends the string
 * is the `+` key itself: `"+"` → `["+"]`, `"ctrl++"` → `["ctrl", "+"]`.
 */
function splitCombination(str: string): string[] {
  if (str === '+') return ['+']
  if (str.endsWith('++')) return [...str.slice(0, -2).split('+'), '+']
  return str.split('+')
}

/** A combination's modifiers, from its parts; `mod` counts only before its key */
function parseModifiers(parts: string[]): Modifiers {
  const mod = parts.slice(0, -1).includes('mod') ? modModifier() : null
  return {
    ctrl: parts.includes('ctrl') || parts.includes('control') || mod === 'ctrl',
    alt: parts.includes('alt') || parts.includes('option'),
    shift: parts.includes('shift'),
    meta: parts.includes('meta') || parts.includes('cmd') || parts.includes('command') || mod === 'meta',
  }
}

/**
 * Replace `mod` in a binding with the platform's main modifier
 * (`modModifier`), so it's stored, compared and shown as the key it is.
 *
 * @example
 * resolveModifiers('mod+k')       // "meta+k" on a Mac, "ctrl+k" elsewhere
 * resolveModifiers('mod+shift+k') // "meta+shift+k" on a Mac, "ctrl+shift+k" elsewhere
 * resolveModifiers('g h')         // "g h"
 */
export function resolveModifiers(binding: string): string {
  if (!/(^|[+\s])mod\+/i.test(binding)) return binding
  const mod = modModifier()
  return binding.trim().split(/\s+/).map(combo => {
    const parts = splitCombination(combo)
    return parts.map((part, i) => i < parts.length - 1 && part.toLowerCase() === 'mod' ? mod : part).join('+')
  }).join(' ')
}

function parseSingleCombination(str: string): KeyCombination {
  // Single uppercase letter (A-Z) is shorthand for shift+<lowercase>
  if (str.length === 1 && /^[A-Z]$/.test(str)) {
    return {
      key: str.toLowerCase(),
      modifiers: { ctrl: false, alt: false, shift: true, meta: false },
    }
  }

  const parts = splitCombination(str.toLowerCase())
  const rawKey = parts[parts.length - 1]
  // Normalize key to handle aliases (e.g., "left" → "arrowleft")
  const key = normalizeKey(rawKey)

  return { key, modifiers: parseModifiers(parts) }
}

/**
 * Parse a hotkey string to a HotkeySequence.
 * Handles both single keys ("ctrl+k") and sequences ("2 w", "ctrl+k ctrl+c")
 */
export function parseHotkeyString(hotkeyStr: string): HotkeySequence {
  if (!hotkeyStr.trim()) return []

  // Split by space to get sequence parts
  const parts = hotkeyStr.trim().split(/\s+/)
  return parts.map(parseSingleCombination)
}

// ============================================================================
// New KeySeq Parsing (with digit placeholder support)
// ============================================================================

const NO_MODIFIERS: Modifiers = { ctrl: false, alt: false, shift: false, meta: false }

/**
 * Parse a single sequence element string to SeqElem.
 * Handles:
 * - `\d` → digit placeholder
 * - `\d+` → digits placeholder (one or more)
 * - Regular keys with modifiers (e.g., "ctrl+k", "J", "2")
 */
function parseSeqElem(str: string): SeqElem {
  // Check for digit placeholders
  if (str === '\\d') {
    return { type: 'digit' }
  }
  if (str === '\\d+') {
    return { type: 'digits' }
  }
  if (str === '\\f') {
    return { type: 'float' }
  }

  // Single uppercase letter (A-Z) is shorthand for shift+<lowercase>
  if (str.length === 1 && /^[A-Z]$/.test(str)) {
    return {
      type: 'key',
      key: str.toLowerCase(),
      modifiers: { ctrl: false, alt: false, shift: true, meta: false },
    }
  }

  const parts = splitCombination(str.toLowerCase())
  const rawKey = parts[parts.length - 1]
  // Normalize key to handle aliases (e.g., "left" → "arrowleft")
  const key = normalizeKey(rawKey)

  return { type: 'key', key, modifiers: parseModifiers(parts) }
}

/**
 * Parse a hotkey string to a KeySeq (new sequence type with digit placeholders).
 * Handles both single keys ("ctrl+k") and sequences ("2 w", "\\d+ d")
 *
 * @example
 * parseKeySeq('\\d+ d')  // [{ type: 'digits' }, { type: 'key', key: 'd', ... }]
 * parseKeySeq('ctrl+k')  // [{ type: 'key', key: 'k', modifiers: { ctrl: true, ... } }]
 */
export function parseKeySeq(hotkeyStr: string): KeySeq {
  if (!hotkeyStr.trim()) return []

  // Split by space to get sequence parts
  const parts = hotkeyStr.trim().split(/\s+/)
  return parts.map(parseSeqElem)
}

/**
 * Format a single SeqElem for display
 */
function formatSeqElem(elem: SeqElem): { display: string; id: string } {
  if (elem.type === 'digit') {
    return { display: '⟨#⟩', id: '\\d' }
  }
  if (elem.type === 'digits') {
    return { display: '⟨##⟩', id: '\\d+' }
  }
  if (elem.type === 'float') {
    return { display: '⟨#.#⟩', id: '\\f' }
  }

  // Regular key
  const mac = isMac()
  const parts: string[] = []
  const idParts: string[] = []

  if (elem.modifiers.ctrl) {
    parts.push(mac ? '⌃' : 'Ctrl')
    idParts.push('ctrl')
  }
  if (elem.modifiers.meta) {
    parts.push(mac ? '⌘' : 'Win')
    idParts.push('meta')
  }
  if (elem.modifiers.alt) {
    parts.push(mac ? '⌥' : 'Alt')
    idParts.push('alt')
  }
  if (elem.modifiers.shift) {
    parts.push(mac ? '⇧' : 'Shift')
    idParts.push('shift')
  }

  parts.push(formatKeyForDisplay(elem.key))
  idParts.push(elem.key)

  return {
    display: mac ? parts.join('') : parts.join('+'),
    id: idParts.join('+'),
  }
}

/**
 * Format a KeySeq to display format
 */
export function formatKeySeq(seq: KeySeq): KeyCombinationDisplay {
  if (seq.length === 0) {
    return { display: '', id: '', isSequence: false }
  }

  const formatted = seq.map(formatSeqElem)

  if (seq.length === 1) {
    return { ...formatted[0], isSequence: false }
  }

  return {
    display: formatted.map(f => f.display).join(' '),
    id: formatted.map(f => f.id).join(' '),
    isSequence: true,
  }
}

/**
 * Check if a KeySeq contains any digit placeholders
 */
export function hasDigitPlaceholders(seq: KeySeq): boolean {
  return seq.some(elem => elem.type === 'digit' || elem.type === 'digits' || elem.type === 'float')
}

/**
 * Convert a KeySeq to HotkeySequence (for backwards compatibility).
 * Note: Digit placeholders become literal '\d' or '\d+' keys.
 * This is only useful for legacy code paths.
 */
export function keySeqToHotkeySequence(seq: KeySeq): HotkeySequence {
  return seq.map(elem => {
    if (elem.type === 'digit') {
      return { key: '\\d', modifiers: NO_MODIFIERS }
    }
    if (elem.type === 'digits') {
      return { key: '\\d+', modifiers: NO_MODIFIERS }
    }
    if (elem.type === 'float') {
      return { key: '\\f', modifiers: NO_MODIFIERS }
    }
    return { key: elem.key, modifiers: elem.modifiers }
  })
}

/**
 * Convert a HotkeySequence to KeySeq (for migration).
 * Note: This does NOT detect digit patterns - use parseKeySeq for that.
 */
export function hotkeySequenceToKeySeq(seq: HotkeySequence): KeySeq {
  return seq.map(combo => {
    // Check if it's a digit placeholder (from keySeqToHotkeySequence)
    if (combo.key === '\\d' && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.shift && !combo.modifiers.meta) {
      return { type: 'digit' }
    }
    if (combo.key === '\\d+' && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.shift && !combo.modifiers.meta) {
      return { type: 'digits' }
    }
    if (combo.key === '\\f' && !combo.modifiers.ctrl && !combo.modifiers.alt && !combo.modifiers.shift && !combo.modifiers.meta) {
      return { type: 'float' }
    }
    return { type: 'key', key: combo.key, modifiers: combo.modifiers }
  })
}

/**
 * Conflict detection result
 */
export interface KeyConflict {
  /** The key combination that has a conflict */
  key: string
  /** Actions bound to this key */
  actions: string[]
  /** Type of conflict */
  type: 'duplicate' | 'prefix'
}

/**
 * Check if sequence A is a prefix of sequence B
 */
function isPrefix(a: HotkeySequence, b: HotkeySequence): boolean {
  if (a.length >= b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!combinationsEqual(a[i], b[i])) return false
  }
  return true
}

/**
 * Check if two KeyCombinations are equal
 */
function combinationsEqual(a: KeyCombination, b: KeyCombination): boolean {
  return (
    a.key === b.key &&
    a.modifiers.ctrl === b.modifiers.ctrl &&
    a.modifiers.alt === b.modifiers.alt &&
    a.modifiers.shift === b.modifiers.shift &&
    a.modifiers.meta === b.modifiers.meta
  )
}

/**
 * Check if a pending key matches a pattern key (handles digit placeholders)
 */
function keyMatchesPattern(pending: KeyCombination, pattern: KeyCombination): boolean {
  // Check modifiers first
  if (
    pending.modifiers.ctrl !== pattern.modifiers.ctrl ||
    pending.modifiers.alt !== pattern.modifiers.alt ||
    pending.modifiers.shift !== pattern.modifiers.shift ||
    pending.modifiers.meta !== pattern.modifiers.meta
  ) {
    return false
  }

  // Exact match
  if (pending.key === pattern.key) return true

  // Check if pending is a digit and pattern expects a digit placeholder
  if (/^[0-9]$/.test(pending.key) && (pattern.key === DIGIT_PLACEHOLDER || pattern.key === DIGITS_PLACEHOLDER || pattern.key === FLOAT_PLACEHOLDER)) {
    return true
  }
  // Check if pending is a dot and pattern expects a float placeholder
  if (pending.key === '.' && pattern.key === FLOAT_PLACEHOLDER) {
    return true
  }
  return false
}

// ============================================================================
// KeySeq Conflict Detection
// ============================================================================

/**
 * Check if a key is a digit (0-9)
 */
function isDigitKey(key: string): boolean {
  return /^[0-9]$/.test(key)
}

/**
 * Check if a key is a float character (digit or dot)
 */
function isFloatKey(key: string): boolean {
  return /^[0-9.]$/.test(key)
}

/**
 * Check if two SeqElems could potentially match the same input.
 * - digit matches any single digit key
 * - digits matches any sequence of digit keys
 * - key matches itself exactly
 */
function seqElemsCouldConflict(a: SeqElem, b: SeqElem): boolean {
  // digit matches any single digit
  if (a.type === 'digit' && b.type === 'digit') return true
  if (a.type === 'digit' && b.type === 'key' && isDigitKey(b.key)) return true
  if (a.type === 'key' && isDigitKey(a.key) && b.type === 'digit') return true

  // digits matches any sequence starting with digits
  if (a.type === 'digits' && b.type === 'digits') return true
  if (a.type === 'digits' && b.type === 'digit') return true
  if (a.type === 'digit' && b.type === 'digits') return true
  if (a.type === 'digits' && b.type === 'key' && isDigitKey(b.key)) return true
  if (a.type === 'key' && isDigitKey(a.key) && b.type === 'digits') return true

  // float matches digits, digit, other floats, and digit/float keys
  if (a.type === 'float' && b.type === 'float') return true
  if (a.type === 'float' && b.type === 'digits') return true
  if (a.type === 'digits' && b.type === 'float') return true
  if (a.type === 'float' && b.type === 'digit') return true
  if (a.type === 'digit' && b.type === 'float') return true
  if (a.type === 'float' && b.type === 'key' && isFloatKey(b.key)) return true
  if (a.type === 'key' && isFloatKey(a.key) && b.type === 'float') return true

  // key vs key - exact match
  if (a.type === 'key' && b.type === 'key') {
    return (
      a.key === b.key &&
      a.modifiers.ctrl === b.modifiers.ctrl &&
      a.modifiers.alt === b.modifiers.alt &&
      a.modifiers.shift === b.modifiers.shift &&
      a.modifiers.meta === b.modifiers.meta
    )
  }

  return false
}

/**
 * Check if KeySeq A could be a prefix of KeySeq B (considering digit patterns)
 */
function keySeqIsPrefix(a: KeySeq, b: KeySeq): boolean {
  if (a.length >= b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!seqElemsCouldConflict(a[i], b[i])) return false
  }
  return true
}

/**
 * Check if two KeySeqs could match the same input (exact match)
 */
function keySeqsCouldConflict(a: KeySeq, b: KeySeq): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!seqElemsCouldConflict(a[i], b[i])) return false
  }
  return true
}

/**
 * Whether two bindings can't both work as bound: the same key, patterns that
 * can match the same input (`\d d` and `5 d`), or one a prefix of the other
 * (`g` and `g t`). The pairwise test `findConflicts` applies across a keymap.
 */
export function bindingsCollide(a: string, b: string): boolean {
  if (a === b) return true
  const aSeq = parseKeySeq(a)
  const bSeq = parseKeySeq(b)
  return keySeqsCouldConflict(aSeq, bSeq) ||
    keySeqIsPrefix(aSeq, bSeq) ||
    keySeqIsPrefix(bSeq, aSeq) ||
    isPrefix(parseHotkeyString(a), parseHotkeyString(b)) ||
    isPrefix(parseHotkeyString(b), parseHotkeyString(a))
}

/**
 * Find conflicts in a keymap.
 * Detects:
 * - Duplicate: multiple actions bound to the exact same key/sequence
 * - Pattern overlap: digit patterns that could match the same input (e.g., "\d d" and "5 d")
 * - Prefix: one hotkey is a prefix of another (e.g., "2" and "2 w")
 *
 * @param keymap - HotkeyMap to check for conflicts
 * @param getEffectiveMode - Optional function to get the mode scope of an action.
 *   When provided, two actions on the same key only conflict if they share the
 *   same scope (both global/undefined, or both in the same mode ID).
 *   Cross-scope overlap (e.g., global vs mode-scoped) is intentional shadowing.
 * @returns Map of key -> actions[] for keys with conflicts
 */
export function findConflicts(
  keymap: Record<string, string | string[]>,
  getEffectiveMode?: (actionId: string) => string | undefined,
): Map<string, string[]> {
  const conflicts = new Map<string, string[]>()

  // Parse all hotkeys into sequences for comparison
  const entries = Object.entries(keymap).map(([key, actionOrActions]) => ({
    key,
    sequence: parseHotkeyString(key),
    keySeq: parseKeySeq(key),
    actions: Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions],
  }))

  // Helper: check if two actions share the same mode scope
  const sameScope = (a: string, b: string): boolean => {
    if (!getEffectiveMode) return true
    return getEffectiveMode(a) === getEffectiveMode(b)
  }

  // Check for duplicate keys (multiple actions on same key)
  const keyToActions = new Map<string, string[]>()
  for (const { key, actions } of entries) {
    const existing = keyToActions.get(key) ?? []
    keyToActions.set(key, [...existing, ...actions])
  }
  for (const [key, actions] of keyToActions) {
    if (actions.length > 1) {
      // With mode awareness, only flag actions that share the same scope
      if (getEffectiveMode) {
        const scopeGroups = new Map<string | undefined, string[]>()
        for (const action of actions) {
          const scope = getEffectiveMode(action)
          const group = scopeGroups.get(scope) ?? []
          group.push(action)
          scopeGroups.set(scope, group)
        }
        for (const group of scopeGroups.values()) {
          if (group.length > 1) {
            conflicts.set(key, group)
          }
        }
      } else {
        conflicts.set(key, actions)
      }
    }
  }

  // Helper: check if any action pair across two entries shares mode scope
  const anySharedScope = (aActions: string[], bActions: string[]): boolean => {
    if (!getEffectiveMode) return true
    for (const a of aActions) {
      for (const b of bActions) {
        if (getEffectiveMode(a) === getEffectiveMode(b)) return true
      }
    }
    return false
  }

  // Check for pattern conflicts and prefix conflicts
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i]
      const b = entries[j]

      // Skip cross-scope pairs (intentional mode shadowing, not conflict)
      if (!anySharedScope(a.actions, b.actions)) continue

      // Check for exact conflict (including digit patterns)
      if (keySeqsCouldConflict(a.keySeq, b.keySeq) && a.key !== b.key) {
        // These patterns could match the same input
        const existingA = conflicts.get(a.key) ?? []
        if (!existingA.includes(`conflicts with: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `conflicts with: ${b.key}`])
        }
        const existingB = conflicts.get(b.key) ?? []
        if (!existingB.includes(`conflicts with: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `conflicts with: ${a.key}`])
        }
        continue
      }

      // Check if a is prefix of b (with digit pattern support)
      if (keySeqIsPrefix(a.keySeq, b.keySeq)) {
        // a is a prefix of b - both are conflicted
        const existingA = conflicts.get(a.key) ?? []
        if (!existingA.includes(`prefix of: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `prefix of: ${b.key}`])
        }
        const existingB = conflicts.get(b.key) ?? []
        if (!existingB.includes(`has prefix: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `has prefix: ${a.key}`])
        }
      } else if (keySeqIsPrefix(b.keySeq, a.keySeq)) {
        // b is a prefix of a
        const existingB = conflicts.get(b.key) ?? []
        if (!existingB.includes(`prefix of: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `prefix of: ${a.key}`])
        }
        const existingA = conflicts.get(a.key) ?? []
        if (!existingA.includes(`has prefix: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `has prefix: ${b.key}`])
        }
      } else if (isPrefix(a.sequence, b.sequence)) {
        // Legacy check for non-pattern sequences
        const existingA = conflicts.get(a.key) ?? []
        if (!existingA.includes(`prefix of: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `prefix of: ${b.key}`])
        }
        const existingB = conflicts.get(b.key) ?? []
        if (!existingB.includes(`has prefix: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `has prefix: ${a.key}`])
        }
      } else if (isPrefix(b.sequence, a.sequence)) {
        // Legacy check for non-pattern sequences
        const existingB = conflicts.get(b.key) ?? []
        if (!existingB.includes(`prefix of: ${a.key}`)) {
          conflicts.set(b.key, [...existingB, ...b.actions, `prefix of: ${a.key}`])
        }
        const existingA = conflicts.get(a.key) ?? []
        if (!existingA.includes(`has prefix: ${b.key}`)) {
          conflicts.set(a.key, [...existingA, ...a.actions, `has prefix: ${b.key}`])
        }
      }
    }
  }

  return conflicts
}

/**
 * Check if a keymap has any conflicts
 */
export function hasConflicts(keymap: Record<string, string | string[]>): boolean {
  return findConflicts(keymap).size > 0
}

/**
 * Get conflicts as an array of KeyConflict objects
 */
export function getConflictsArray(keymap: Record<string, string | string[]>): KeyConflict[] {
  const conflicts = findConflicts(keymap)
  return Array.from(conflicts.entries()).map(([key, actions]) => ({
    key,
    actions: actions.filter(a => !a.startsWith('prefix of:') && !a.startsWith('has prefix:')),
    type: actions.some(a => a.startsWith('prefix of:') || a.startsWith('has prefix:')) ? 'prefix' : 'duplicate',
  }))
}

// ============================================================================
// Sequence Completion Utilities
// ============================================================================

import type { SequenceCompletion, ActionRegistry, ActionSearchResult, FieldMatch, MatchField, MatchTier } from './types'

/**
 * Get possible completions for a partially-typed sequence.
 * Returns both exact matches (isComplete: true) and continuations (isComplete: false).
 *
 * @example
 * ```tsx
 * const keymap = { 'h': 'humidity', 'h \\d+': 'nHours', '2 w': 'twoWeeks' }
 * const pending = parseHotkeyString('h')
 * const completions = getSequenceCompletions(pending, keymap)
 * // Returns:
 * // [
 * //   { nextKeys: '', fullSequence: 'h', actions: ['humidity'], isComplete: true },
 * //   { nextKeys: '⟨##⟩', fullSequence: 'h \\d+', actions: ['nHours'], isComplete: false },
 * // ]
 * ```
 */
export function getSequenceCompletions(
  pendingKeys: HotkeySequence,
  keymap: Record<string, string | string[]>,
  actionRegistry?: ActionRegistry,
  /**
   * Live enabled check (e.g. the registry's `isActionEnabled`). Preferred over
   * `actionRegistry[id].enabled`, which is only the registration-time value.
   */
  isEnabled?: (id: string) => boolean,
): SequenceCompletion[] {
  if (pendingKeys.length === 0) return []

  const completions: SequenceCompletion[] = []

  for (const [hotkeyStr, actionOrActions] of Object.entries(keymap)) {
    const keySeq = parseKeySeq(hotkeyStr)

    // Skip if pattern is clearly too short (but \d+ and \f can consume multiple keys)
    const hasMultiCharPlaceholder = keySeq.some(e => e.type === 'digits' || e.type === 'float')
    if (!hasMultiCharPlaceholder && keySeq.length < pendingKeys.length) continue

    // Track how many keySeq elements we've matched and how many pending keys consumed
    let keySeqIdx = 0
    let pendingIdx = 0
    let isMatch = true
    const captures: number[] = []
    let currentDigits = '' // For accumulating \d+ digits
    let currentFloat = '' // For accumulating \f chars

    for (; pendingIdx < pendingKeys.length && keySeqIdx < keySeq.length; pendingIdx++) {
      const elem = keySeq[keySeqIdx]

      if (elem.type === 'float') {
        // \f can consume multiple pending digit/dot keys
        if (!/^[0-9.]$/.test(pendingKeys[pendingIdx].key)) {
          isMatch = false
          break
        }
        currentFloat += pendingKeys[pendingIdx].key
        // Check if next pending key is also a float char (still accumulating)
        if (pendingIdx + 1 < pendingKeys.length && /^[0-9.]$/.test(pendingKeys[pendingIdx + 1].key)) {
          continue
        }
        // No more pending keys — partial float, don't require strict finalization
        if (pendingIdx + 1 >= pendingKeys.length) {
          const partialVal = parseFloat(currentFloat)
          if (!isNaN(partialVal)) {
            captures.push(partialVal)
            currentFloat = ''
            keySeqIdx++
          }
          // If NaN (e.g. just "."), leave keySeqIdx on float element — still partial
          continue
        }
        // Next pending key is not a float char — finalize
        const floatVal = parseFloat(currentFloat)
        if (isNaN(floatVal)) {
          isMatch = false
          break
        }
        captures.push(floatVal)
        currentFloat = ''
        keySeqIdx++
      } else if (elem.type === 'digits') {
        // \d+ can consume multiple pending digit keys
        if (!/^[0-9]$/.test(pendingKeys[pendingIdx].key)) {
          isMatch = false
          break
        }
        currentDigits += pendingKeys[pendingIdx].key
        // Check if next pending key is also a digit (still accumulating)
        // or if we should move to next keySeq element
        if (pendingIdx + 1 < pendingKeys.length && /^[0-9]$/.test(pendingKeys[pendingIdx + 1].key)) {
          // Next is also digit, stay on this keySeq element
          continue
        }
        // Either no more pending keys, or next pending is not a digit
        captures.push(parseInt(currentDigits, 10))
        currentDigits = ''
        keySeqIdx++
      } else if (elem.type === 'digit') {
        // \d matches exactly one digit
        if (!/^[0-9]$/.test(pendingKeys[pendingIdx].key)) {
          isMatch = false
          break
        }
        captures.push(parseInt(pendingKeys[pendingIdx].key, 10))
        keySeqIdx++
      } else {
        // Regular key - must match exactly (with modifiers)
        const keyElem = elem as { type: 'key'; key: string; modifiers: Modifiers }
        const targetCombo: KeyCombination = { key: keyElem.key, modifiers: keyElem.modifiers }
        if (!keyMatchesPattern(pendingKeys[pendingIdx], targetCombo)) {
          isMatch = false
          break
        }
        keySeqIdx++
      }
    }

    // If there are unconsumed pending keys, it's not a match
    if (pendingIdx < pendingKeys.length) {
      isMatch = false
    }

    if (!isMatch) continue

    const allActions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]

    // Filter out disabled actions: live check if given, else the registry snapshot
    const actions = isEnabled
      ? allActions.filter(id => isEnabled(id))
      : actionRegistry
        ? allActions.filter(id => actionRegistry[id]?.enabled !== false)
        : allActions

    // Skip if no enabled actions remain
    if (actions.length === 0) continue

    if (keySeqIdx === keySeq.length) {
      // Exact match - pending keys fully match this pattern
      completions.push({
        nextKeys: '',
        fullSequence: hotkeyStr,
        display: formatKeySeq(keySeq),
        actions,
        isComplete: true,
        captures: captures.length > 0 ? captures : undefined,
      })
    } else {
      // Continuation - more keys needed
      const remainingKeySeq = keySeq.slice(keySeqIdx)
      const nextKeys = formatKeySeq(remainingKeySeq).display

      completions.push({
        nextKeys,
        nextKeySeq: remainingKeySeq,
        fullSequence: hotkeyStr,
        display: formatKeySeq(keySeq),
        actions,
        isComplete: false,
        captures: captures.length > 0 ? captures : undefined,
      })
    }
  }

  // Sort: complete matches first, then by fullSequence
  completions.sort((a, b) => {
    if (a.isComplete !== b.isComplete) return a.isComplete ? -1 : 1
    return a.fullSequence.localeCompare(b.fullSequence)
  })

  return completions
}

/**
 * Build a map of action -> keys[] from a keymap
 */
export function getActionBindings(keymap: Record<string, string | string[]>): Map<string, string[]> {
  const actionToKeys = new Map<string, string[]>()

  for (const [key, actionOrActions] of Object.entries(keymap)) {
    const actions = Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]
    for (const action of actions) {
      const existing = actionToKeys.get(action) ?? []
      actionToKeys.set(action, [...existing, key])
    }
  }

  return actionToKeys
}

// ============================================================================
// Fuzzy Search Utilities
// ============================================================================

/**
 * Fuzzy match result
 */
export interface FuzzyMatchResult {
  /** Whether the pattern matched */
  matched: boolean
  /** Match score (higher = better) */
  score: number
  /** Matched character ranges for highlighting [start, end] */
  ranges: Array<[number, number]>
}

const WORD_BOUNDARY = /[\s\-_./:,;()[\]]/

function isWordStart(text: string, idx: number): boolean {
  return idx === 0 || WORD_BOUNDARY.test(text[idx - 1])
}

/** Score one greedy subsequence alignment of `patternLower`, starting at `from`. */
function alignFrom(patternLower: string, text: string, textLower: string, from: number): FuzzyMatchResult {
  let patternIdx = 0
  let score = 0
  let consecutiveBonus = 0
  let lastMatchIdx = -2
  const ranges: Array<[number, number]> = []
  let rangeStart = -1

  for (let textIdx = from; textIdx < textLower.length && patternIdx < patternLower.length; textIdx++) {
    if (textLower[textIdx] === patternLower[patternIdx]) {
      // Base score for match
      let matchScore = 1

      // Bonus for consecutive matches
      if (lastMatchIdx === textIdx - 1) {
        consecutiveBonus += 1
        matchScore += consecutiveBonus
      } else {
        consecutiveBonus = 0
      }

      // Bonus for word boundary match (start of word)
      if (isWordStart(text, textIdx)) {
        matchScore += 2
      }

      // Bonus for matching uppercase (camelCase boundary)
      if (text[textIdx] === text[textIdx].toUpperCase() && /[a-z]/.test(text[textIdx].toLowerCase())) {
        matchScore += 1
      }

      // Penalty for later matches (prefer earlier matches)
      matchScore -= textIdx * 0.01

      score += matchScore
      lastMatchIdx = textIdx
      patternIdx++

      if (rangeStart === -1) {
        rangeStart = textIdx
      }
    } else if (rangeStart !== -1) {
      ranges.push([rangeStart, lastMatchIdx + 1])
      rangeStart = -1
    }
  }

  if (rangeStart !== -1) {
    ranges.push([rangeStart, lastMatchIdx + 1])
  }

  return { matched: patternIdx === patternLower.length, score, ranges }
}

/**
 * Perform fuzzy matching of a pattern against text.
 * Returns match info including score and ranges for highlighting.
 *
 * Every alignment start (each occurrence of the pattern's first character) is
 * tried and the best-scoring alignment wins, so a contiguous occurrence later
 * in the text beats a scattered one that happens to start earlier.
 *
 * Scoring:
 * - Consecutive matches score higher
 * - Matches at word boundaries score higher
 * - Earlier matches score higher
 */
export function fuzzyMatch(pattern: string, text: string): FuzzyMatchResult {
  if (!pattern) return { matched: true, score: 1, ranges: [] }
  if (!text) return { matched: false, score: 0, ranges: [] }

  const patternLower = pattern.toLowerCase()
  const textLower = text.toLowerCase()

  let best: FuzzyMatchResult | null = null
  for (let from = textLower.indexOf(patternLower[0]); from !== -1; from = textLower.indexOf(patternLower[0], from + 1)) {
    const m = alignFrom(patternLower, text, textLower, from)
    // Later starts only see a suffix of the text, so once one fails, all later ones do
    if (!m.matched) break
    if (!best || m.score > best.score) best = m
  }
  if (!best) return { matched: false, score: 0, ranges: [] }

  const { score, ranges } = best

  // Bonus for exact match
  if (textLower === patternLower) {
    return { matched: true, score: score + 15, ranges }
  }

  // Bonus for prefix match
  if (textLower.startsWith(patternLower)) {
    return { matched: true, score: score + 5, ranges }
  }

  return { matched: true, score, ranges }
}

/**
 * Strict matching, for long body text (`ActionConfig.searchText`): every
 * whitespace-separated query term must occur in `text` as a contiguous,
 * case-insensitive substring. Scattered subsequences never match. Each term's
 * best occurrence (preferring a word start, then a whole word, then the
 * earliest) is reported in `ranges`.
 */
export function strictMatch(query: string, text: string): FuzzyMatchResult {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (terms.length === 0) return { matched: true, score: 1, ranges: [] }
  if (!text) return { matched: false, score: 0, ranges: [] }

  const textLower = text.toLowerCase()
  let score = 0
  const ranges: Array<[number, number]> = []
  for (const term of terms) {
    let bestIdx = -1
    let bestScore = -Infinity
    for (let idx = textLower.indexOf(term); idx !== -1; idx = textLower.indexOf(term, idx + 1)) {
      const end = idx + term.length
      const wordStart = isWordStart(text, idx)
      const wholeWord = wordStart && (end === text.length || WORD_BOUNDARY.test(text[end]))
      const s = term.length * 2 + (wordStart ? term.length : 0) + (wholeWord ? 2 : 0) - idx * 0.001
      if (s > bestScore) {
        bestScore = s
        bestIdx = idx
      }
    }
    if (bestIdx === -1) return { matched: false, score: 0, ranges: [] }
    score += bestScore
    ranges.push([bestIdx, bestIdx + term.length])
  }
  return { matched: true, score, ranges: mergeRanges(ranges) }
}

const WORD_CHAR = /[\p{L}\p{N}]/u

/** Whether `text[i]` starts a word: after a non-letter/digit, or at a camelCase boundary ("Mass" in "BigMass"). */
function startsWord(text: string, i: number): boolean {
  if (i === 0 || !WORD_CHAR.test(text[i - 1])) return true
  return /\p{Ll}/u.test(text[i - 1]) && /\p{Lu}/u.test(text[i])
}

/** A query's whitespace-separated terms, lowercased. */
export function queryTerms(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean)
}

/** Which of a query's terms occur in a field, and where. */
export interface LiteralMatch {
  /** Per term (in query order), whether it occurs */
  found: boolean[]
  /** Whether every term occurs */
  complete: boolean
  score: number
  ranges: Array<[number, number]>
}

/**
 * Literal matching, for ranking: each term's best occurrence in `text` (case-insensitive, in any order), preferring
 * word starts, then whole words, then earlier ones (scored as in `strictMatch`). With `words`, only occurrences that
 * start a word count (a term starting with punctuation may occur anywhere). With every term present, a contiguous
 * phrase occurrence scores ×1.5, terms in query order ×1.2, and text that is (or starts with) the query gets +15
 * (+5), as in `fuzzyMatch`. `ranges` mark every occurrence of the terms (and the phrase, as one range).
 */
export function literalMatch(terms: string[], text: string, { words = true }: { words?: boolean } = {}): LiteralMatch {
  const lower = text.toLowerCase()
  const found: boolean[] = []
  const at: number[] = []
  let score = 0
  const ranges: Array<[number, number]> = []
  for (const term of terms) {
    const anywhere = !WORD_CHAR.test(term[0])
    let best = -1
    let bestScore = -Infinity
    for (let i = lower.indexOf(term); i !== -1; i = lower.indexOf(term, i + 1)) {
      const wordStart = anywhere || startsWord(text, i)
      if (words && !wordStart) continue
      ranges.push([i, i + term.length])
      const end = i + term.length
      const whole = wordStart && (end === text.length || !WORD_CHAR.test(text[end]))
      const s = term.length * 2 + (wordStart ? term.length : 0) + (whole ? 2 : 0) - i * 0.001
      if (s > bestScore) {
        bestScore = s
        best = i
      }
    }
    found.push(best !== -1)
    at.push(best)
    if (best !== -1) score += bestScore
  }
  const complete = terms.length > 0 && found.every(Boolean)
  if (complete) {
    const query = terms.join(' ')
    if (terms.length > 1) {
      let phrase = false
      for (let p = lower.indexOf(query); p !== -1; p = lower.indexOf(query, p + 1)) {
        if (words && !startsWord(text, p)) continue
        phrase = true
        ranges.push([p, p + query.length])
      }
      if (phrase) score *= 1.5
      else if (at.every((a, i) => i === 0 || a > at[i - 1])) score *= 1.2
    }
    const trimmed = lower.trim()
    if (trimmed === query) score += 15
    else if (trimmed.startsWith(query)) score += 5
  }
  return { found, complete, score, ranges: mergeRanges(ranges) }
}

/**
 * Whether `query` (spaces ignored) spells the starts of words of `text`, in order: each piece a prefix of a word,
 * later pieces in later words, skipping words as needed ("mtb" or "matib" → "Mass Timber Bridge"). Prefers fewer,
 * longer pieces, then fewer skipped words, then starting earlier. `ranges` mark the pieces.
 */
export function initialsMatch(query: string, text: string): FuzzyMatchResult {
  const q = query.toLowerCase().replace(/\s+/g, '')
  const none = { matched: false, score: 0, ranges: [] }
  if (!q || !text) return none
  const lower = text.toLowerCase()
  // Each word's start, and where it ends (letters / digits, up to the next word start)
  const words: Array<[number, number]> = []
  for (let i = 0; i < text.length; i++) {
    if (!WORD_CHAR.test(text[i]) || !startsWord(text, i)) continue
    let end = i + 1
    while (end < text.length && WORD_CHAR.test(text[end]) && !startsWord(text, end)) end++
    words.push([i, end])
  }
  const Q = q.length
  const W = words.length
  const cell = (qi: number, wi: number) => qi * (W + 1) + wi
  // best[cell(qi, wi)]: the best score spelling q[qi..] from words wi.., and the piece taken from word wi (0: skip it)
  const best = new Float64Array((Q + 1) * (W + 1)).fill(-Infinity)
  const piece = new Uint32Array((Q + 1) * (W + 1))
  for (let wi = 0; wi <= W; wi++) best[cell(Q, wi)] = 0
  for (let qi = Q - 1; qi >= 0; qi--) {
    for (let wi = W - 1; wi >= 0; wi--) {
      // Skipping a word costs 1 between pieces, 0.1 before the first
      let b = best[cell(qi, wi + 1)] - (qi > 0 ? 1 : 0.1)
      let p = 0
      const [start, end] = words[wi]
      for (let k = 1; qi + k <= Q && start + k <= end && lower[start + k - 1] === q[qi + k - 1]; k++) {
        const s = 3 * k - 2 + best[cell(qi + k, wi + 1)]
        if (s > b) {
          b = s
          p = k
        }
      }
      best[cell(qi, wi)] = b
      piece[cell(qi, wi)] = p
    }
  }
  const score = best[cell(0, 0)]
  if (score === -Infinity) return none
  const ranges: Array<[number, number]> = []
  for (let qi = 0, wi = 0; qi < Q; wi++) {
    const p = piece[cell(qi, wi)]
    if (!p) continue
    ranges.push([words[wi][0], words[wi][0] + p])
    qi += p
  }
  return { matched: true, score, ranges }
}

/** A field to match, with its ranking weight */
export interface WeightedField {
  field: MatchField
  text: string
  weight: number
  /** Whether literal matches count (tiers 1–3; default true) */
  literal?: boolean
  /** Whether subsequence matches count (tiers 4–5; default true) */
  subsequence?: boolean
}

export type WeightedMatch = FieldMatch & { weighted: number }

/** Of several `keyword` matches, keep the best (most terms, then highest score) */
function oneKeyword(matches: Array<WeightedMatch & { found?: number }>): WeightedMatch[] {
  let keyword: (WeightedMatch & { found?: number }) | undefined
  const rest: WeightedMatch[] = []
  for (const m of matches) {
    if (m.field !== 'keyword') rest.push(m)
    else if (!keyword || (m.found ?? 0) > (keyword.found ?? 0) || ((m.found ?? 0) === (keyword.found ?? 0) && m.score > keyword.score)) keyword = m
  }
  if (keyword) rest.push(keyword)
  return rest.map(({ found: _, ...m }: WeightedMatch & { found?: number }) => m).sort((a, b) => b.weighted - a.weighted)
}

/** Literal matches of `terms` in each field, whether the label holds them all, and whether the fields do together */
function literalFields(terms: string[], fields: WeightedField[], words: boolean) {
  const covered = terms.map(() => false)
  let labelComplete = false
  const matches: Array<WeightedMatch & { found: number }> = []
  for (const { field, text, weight } of fields) {
    const m = literalMatch(terms, text, { words })
    m.found.forEach((f, i) => { if (f) covered[i] = true })
    const found = m.found.filter(Boolean).length
    if (found === 0) continue
    if (field === 'label' && m.complete) labelComplete = true
    matches.push({ field, text, ranges: m.ranges, score: m.score, weighted: m.score * weight, found, ...(!m.complete && { partial: true }) })
  }
  return { labelComplete, covered: covered.every(Boolean), matches: oneKeyword(matches) }
}

/**
 * Rank a query against an action's or entry's fields (shared by `searchActions` and endpoint entries). The tier:
 * 1. every query term starts a word of the label, in any order;
 * 2. every term starts a word of some field;
 * 3. every term occurs in some field, some inside a word;
 * 4. the query spells the starts of words of a field (`initialsMatch`: "mtb" → "Mass Timber Bridge");
 * 5. the query is a subsequence of a field (`fuzzyMatch`).
 * `matches` holds the tier's kind of match only, in each field that has one (of several keywords, the best), best
 * weighted first; in tiers 1–3, fields holding only some of the terms are marked `partial`. An empty query matches
 * every field (tier 1, no ranges).
 */
export function rankMatch(query: string, fields: WeightedField[]): { tier: MatchTier | undefined, matches: WeightedMatch[] } {
  const terms = queryTerms(query)
  // An empty query matches every field trivially (as `fuzzyMatch('')` does), so everything is listed
  if (terms.length === 0) return { tier: 1, matches: oneKeyword(fields.map(({ field, text, weight }) => ({ field, text, ranges: [], score: 1, weighted: weight }))) }
  const literal = fields.filter(f => f.literal !== false)
  const words = literalFields(terms, literal, true)
  if (words.labelComplete) return { tier: 1, matches: words.matches }
  if (words.covered) return { tier: 2, matches: words.matches }
  const substrings = literalFields(terms, literal, false)
  if (substrings.covered) return { tier: 3, matches: substrings.matches }
  const subsequence = fields.filter(f => f.subsequence !== false)
  for (const [tier, match] of [[4, initialsMatch], [5, fuzzyMatch]] as const) {
    const matches: WeightedMatch[] = []
    for (const { field, text, weight } of subsequence) {
      const m = match(query, text)
      if (m.matched) matches.push({ field, text, ranges: m.ranges, score: m.score, weighted: m.score * weight })
    }
    if (matches.length) return { tier, matches: oneKeyword(matches) }
  }
  return { tier: undefined, matches: [] }
}

/** Sort ranges and merge overlapping / adjacent ones. */
function mergeRanges(ranges: Array<[number, number]>): Array<[number, number]> {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0])
  const merged: Array<[number, number]> = []
  for (const [a, b] of sorted) {
    const last = merged[merged.length - 1]
    if (last && a <= last[1]) last[1] = max(last[1], b)
    else merged.push([a, b])
  }
  return merged
}

export interface SnippetOptions {
  /** Characters of context on each side of the best range (default: 40) */
  radius?: number
  /** Marks truncation at either end (default: '…') */
  ellipsis?: string
}

export interface Snippet {
  text: string
  /** Match ranges re-based onto `text` (ranges outside the window are dropped, partial ones clipped) */
  ranges: Array<[number, number]>
}

/**
 * Cut a window of `text` around its best (longest, then earliest) match range,
 * for rendering e.g. "…the July bill net of **credits** was…". The window is
 * `radius` characters each side, shrunk to word boundaries, with `ellipsis`
 * marking truncated ends; `ranges` are re-based onto the returned text.
 */
export function snippet(
  text: string,
  ranges: Array<[number, number]>,
  { radius = 40, ellipsis = '…' }: SnippetOptions = {},
): Snippet {
  if (ranges.length === 0) {
    if (text.length <= 2 * radius) return { text, ranges: [] }
    ranges = [[0, 0]]
  }
  const [a, b] = ranges.reduce((best, r) => (r[1] - r[0] > best[1] - best[0] ? r : best))
  const isSpace = (i: number) => /\s/.test(text[i])

  let start = max(0, a - radius)
  if (start > 0) {
    let k = start
    while (k < a && !isSpace(k)) k++
    if (k < a) {
      while (k < a && isSpace(k)) k++
      start = k
    }
  }
  let end = min(text.length, b + radius)
  if (end < text.length) {
    let k = end - 1
    while (k >= b && !isSpace(k)) k--
    if (k >= b) {
      while (k > b && isSpace(k - 1)) k--
      end = k
    }
  }

  const prefix = start > 0 ? ellipsis : ''
  const suffix = end < text.length ? ellipsis : ''
  const shift = prefix.length - start
  const rebased: Array<[number, number]> = []
  for (const [x, y] of ranges) {
    const lo = max(x, start)
    const hi = min(y, end)
    if (hi > lo) rebased.push([lo + shift, hi + shift])
  }
  return { text: prefix + text.slice(start, end) + suffix, ranges: rebased }
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }

/**
 * Turn an excerpt with highlight tags into plain text plus match ranges, e.g. Pagefind's `excerpt`
 * (`…the <mark>fox</mark> jumps…`) or Algolia's `_snippetResult` (`tag: 'em'` by default there). Other tags are
 * dropped and HTML entities decoded. Nothing is parsed as HTML, so an excerpt can't inject markup.
 */
export function markedSnippet(html: string, { tag = 'mark' }: { tag?: string } = {}): Snippet {
  let text = ''
  const ranges: Array<[number, number]> = []
  let open = -1
  let last = 0
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)[^>]*>|&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g)) {
    text += html.slice(last, m.index)
    last = m.index + m[0].length
    const [raw, closing, name, entity] = m
    if (name !== undefined) {
      if (name.toLowerCase() !== tag) continue
      if (!closing) {
        if (open < 0) open = text.length
      } else if (open >= 0) {
        if (text.length > open) ranges.push([open, text.length])
        open = -1
      }
      continue
    }
    const code = entity[0] !== '#' ? undefined : entity[1] === 'x' || entity[1] === 'X' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
    text += code === undefined ? ENTITIES[entity] ?? raw : code <= 0x10ffff ? String.fromCodePoint(code) : raw
  }
  text += html.slice(last)
  if (open >= 0 && text.length > open) ranges.push([open, text.length])
  return { text, ranges: mergeRanges(ranges) }
}

/**
 * Where `query`'s words start words of `text` (case-insensitive), e.g. to highlight a vector-search hit, which comes
 * without highlights: `termRanges('Rotate API keys', 'key rot')` → `[[0, 3], [11, 14]]`.
 */
export function termRanges(text: string, query: string): Array<[number, number]> {
  const lower = text.toLowerCase()
  const ranges: Array<[number, number]> = []
  for (const term of new Set(query.toLowerCase().split(/\s+/).filter(Boolean))) {
    for (let i = lower.indexOf(term); i >= 0; i = lower.indexOf(term, i + 1)) {
      if (i === 0 || !/[\p{L}\p{N}]/u.test(lower[i - 1])) ranges.push([i, i + term.length])
    }
  }
  return mergeRanges(ranges)
}

/**
 * Check if a binding string contains digit placeholders (\d or \d+)
 */
export function bindingHasPlaceholders(binding: string): boolean {
  return binding.includes('\\d') || binding.includes('\\f')
}

/**
 * Check if any bindings have digit placeholders
 */
export function hasAnyPlaceholderBindings(bindings: string[]): boolean {
  return bindings.some(bindingHasPlaceholders)
}

/**
 * Parse a query to extract numbers for placeholder matching.
 * Supports multiple formats:
 * - "smooth 3" → { text: "smooth", numbers: [3] }
 * - "3 smooth" → { text: "smooth", numbers: [3] }
 * - "3" → { text: "", numbers: [3] }
 * - "smooth" → { text: "smooth", numbers: [] }
 */
export function parseQueryNumbers(query: string): { text: string; numbers: number[] } {
  const trimmed = query.trim()

  // Check if query is just a number (integer or decimal)
  if (/^\d*\.?\d+$/.test(trimmed)) {
    return {
      text: '',
      numbers: [parseFloat(trimmed)],
    }
  }

  // Match number at the start followed by text: "5 smooth" or "0.5 smooth"
  const startMatch = trimmed.match(/^(\d*\.?\d+)\s*(.+)$/)
  if (startMatch) {
    return {
      text: startMatch[2].trim(),
      numbers: [parseFloat(startMatch[1])],
    }
  }

  // Match trailing number: "smooth 3" or "smooth 0.5"
  const endMatch = trimmed.match(/^(.+?)\s+(\d*\.?\d+)$/)
  if (endMatch) {
    return {
      text: endMatch[1].trim(),
      numbers: [parseFloat(endMatch[2])],
    }
  }

  return { text: trimmed, numbers: [] }
}

/**
 * Search actions by query. Results rank by how they matched (`tier`, see `rankMatch`), then by score:
 * 1. every query term starts a word of the label, in any order ("timber mass" → "Mass Timber Bridge");
 * 2. every term starts a word of some field (label, description, `searchText`, keywords, group);
 * 3. every term occurs in some field, some inside a word ("imber" → "Mass Timber");
 * 4. the query spells the starts of words ("mtb" → "Mass Timber Bridge"; the id counts here and below);
 * 5. the query is a subsequence ("mtbr" → "Mass Timber Bridge"). `searchText` never matches as letters.
 *
 * Within a tier, the score sums each matched field's score, weighted (label highest), plus `priority`, so `priority`
 * never lifts a result above a better tier. Each tier reports and highlights its own kind of match only.
 *
 * Supports number-aware search: "smooth 3" matches actions with `\d+` placeholders
 * and captures the number for execution.
 *
 * @example
 * ```tsx
 * const results = searchActions('temp', actions, keymap)
 * // Returns ActionSearchResult[] sorted by relevance
 *
 * // Number-aware search
 * const results = searchActions('smooth 3', actions, keymap)
 * // Matches "Smooth: N hours" with captures: [3]
 * ```
 */
export function searchActions(
  query: string,
  actions: ActionRegistry,
  keymap?: Record<string, string | string[]>,
  /**
   * Live enabled check (e.g. the registry's `isActionEnabled`). Preferred over
   * `action.enabled`, which is only the registration-time value.
   */
  isEnabled?: (id: string) => boolean,
): ActionSearchResult[] {
  const actionBindings = keymap ? getActionBindings(keymap) : new Map<string, string[]>()
  const results: ActionSearchResult[] = []

  // Parse query for trailing numbers (e.g., "smooth 3" → text: "smooth", numbers: [3])
  const { text: queryText, numbers: queryNumbers } = parseQueryNumbers(query)

  for (const [id, action] of Object.entries(actions)) {
    // Skip disabled actions
    if (isEnabled ? !isEnabled(id) : action.enabled === false) continue

    const bindings = actionBindings.get(id) ?? []
    const hasPlaceholders = hasAnyPlaceholderBindings(bindings)

    // Try matching with the text part of the query
    // If query has numbers and action has placeholder bindings, use text-only query
    const effectiveQuery = (queryNumbers.length > 0 && hasPlaceholders) ? queryText : query

    // Special case: if query is just a number and action has placeholders, include it
    const isNumberOnlyQuery = queryNumbers.length > 0 && queryText === ''
    const includeForPlaceholder = isNumberOnlyQuery && hasPlaceholders

    const groupLabel = action.actionPair?.label ?? action.actionTriplet?.label
    const keywords = groupLabel ? [...(action.keywords ?? []), groupLabel] : action.keywords ?? []

    const rank = rankMatch(effectiveQuery, [
      { field: 'label', text: action.label, weight: 3 },
      ...(action.description ? [{ field: 'description' as const, text: action.description, weight: 1.5 }] : []),
      // Body text matches literally (tiers 1–3), never as scattered letters
      ...(action.searchText ? [{ field: 'searchText' as const, text: action.searchText, weight: 1.5, subsequence: false }] : []),
      // A pair/triplet's group label counts as a keyword, so "Previous / Next year" finds each member
      ...keywords.map(text => ({ field: 'keyword' as const, text, weight: 2 })),
      ...(action.group ? [{ field: 'group' as const, text: action.group, weight: 1 }] : []),
      // The id mostly repeats the label: it counts only as letters (tiers 4–5)
      { field: 'id', text: id, weight: 0.5, literal: false },
    ])
    const { matches } = rank
    const tier = rank.tier ?? 5
    const labelMatches = matches.find(m => m.field === 'label')?.ranges ?? []

    if (matches.length === 0 && !includeForPlaceholder) continue

    // Score within the tier: weighted sum over matched fields (label weighted highest), plus `priority`
    let score = matches.reduce((sum, m) => sum + m.weighted, 0) + (action.priority ?? 0)

    // Boost score for placeholder actions when query contains a number
    if (queryNumbers.length > 0 && hasPlaceholders) {
      score += 5 // Boost actions with placeholders when user provided a number
    }

    const result: ActionSearchResult = {
      id,
      action,
      bindings,
      score,
      tier,
      labelMatches,
      // An empty (number-only) query trivially "matches" every field; report none
      matches: effectiveQuery ? matches.map(({ weighted: _, ...m }) => m) : [],
      mode: action.mode,
    }

    // Include placeholder info and captures if applicable
    if (hasPlaceholders) {
      result.hasPlaceholders = true
      if (queryNumbers.length > 0) {
        result.captures = queryNumbers
      }
    }

    results.push(result)
  }

  // By tier (label words, words anywhere, substrings, word initials, scattered letters), then score
  results.sort((a, b) => (a.tier ?? 5) - (b.tier ?? 5) || b.score - a.score)

  return results
}
