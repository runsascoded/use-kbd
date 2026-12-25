/**
 * Modifier keys state
 */
interface Modifiers {
    ctrl: boolean;
    alt: boolean;
    shift: boolean;
    meta: boolean;
}
/**
 * Represents a single key press (possibly with modifiers)
 */
interface KeyCombination {
    /** The main key (lowercase, e.g., 'k', 'enter', 'arrowup') */
    key: string;
    /** Modifier keys pressed */
    modifiers: Modifiers;
}
/**
 * Represents a hotkey - either a single key or a sequence of keys.
 * Single key: [{ key: 'k', modifiers: {...} }]
 * Sequence: [{ key: '2', ... }, { key: 'w', ... }]
 */
type HotkeySequence = KeyCombination[];
/**
 * A single element in a key sequence (sum type).
 * - 'key': exact key match (with optional modifiers)
 * - 'digit': matches any single digit 0-9 (\d)
 * - 'digits': matches one or more digits (\d+)
 */
type SeqElem = {
    type: 'key';
    key: string;
    modifiers: Modifiers;
} | {
    type: 'digit';
} | {
    type: 'digits';
} | {
    type: 'float';
};
/**
 * A key sequence pattern (array of sequence elements)
 */
type KeySeq = SeqElem[];
/**
 * Sequence element with match state (for tracking during input).
 * - 'key': has `matched` flag
 * - 'digit': has captured `value`
 * - 'digits': has captured `value` or in-progress `partial` string
 */
type SeqElemState = {
    type: 'key';
    key: string;
    modifiers: Modifiers;
    matched?: true;
} | {
    type: 'digit';
    value?: number;
} | {
    type: 'digits';
    value?: number;
    partial?: string;
} | {
    type: 'float';
    value?: number;
    partial?: string;
};
/**
 * Sequence match state - tracks progress through a sequence with captures
 */
type SeqMatchState = SeqElemState[];
/**
 * Extract captured values from a completed sequence match
 */
declare function extractCaptures(state: SeqMatchState): number[];
/**
 * Check if a SeqElem is a digit placeholder
 */
declare function isDigitPlaceholder(elem: SeqElem): elem is {
    type: 'digit';
} | {
    type: 'digits';
} | {
    type: 'float';
};
/**
 * Count digit placeholders in a sequence
 */
declare function countPlaceholders(seq: KeySeq): number;
/**
 * Platform-aware display format for a key combination or sequence
 */
interface KeyCombinationDisplay {
    /** Human-readable string (e.g., "⌘⇧K" on Mac, "Ctrl+Shift+K" elsewhere, "2 W" for sequence) */
    display: string;
    /** Canonical ID for storage/comparison (e.g., "ctrl+shift+k", "2 w" for sequence) */
    id: string;
    /** Whether this is a sequence (multiple keys pressed in order) */
    isSequence: boolean;
}
/**
 * Result from the useRecordHotkey hook
 */
interface RecordHotkeyResult {
    /** Whether currently recording */
    isRecording: boolean;
    /** Start recording - returns cancel function */
    startRecording: () => () => void;
    /** Cancel recording */
    cancel: () => void;
    /** Commit pending keys immediately (if any), otherwise cancel */
    commit: () => void;
    /** The captured sequence (null until complete) */
    sequence: HotkeySequence | null;
    /** Display strings for the sequence */
    display: KeyCombinationDisplay | null;
    /** Keys captured so far during recording (for live UI feedback) */
    pendingKeys: HotkeySequence;
    /** The key currently being held (for live UI feedback during recording) */
    activeKeys: KeyCombination | null;
    /** The timeout duration for sequences (ms) */
    sequenceTimeout: number;
}
/**
 * Options for useRecordHotkey
 */
interface RecordHotkeyOptions {
    /** Called when a sequence is captured (timeout or Enter) */
    onCapture?: (sequence: HotkeySequence, display: KeyCombinationDisplay) => void;
    /** Called when recording is cancelled */
    onCancel?: () => void;
    /** Called when Tab is pressed during recording (for advancing to next field) */
    onTab?: () => void;
    /** Called when Shift+Tab is pressed during recording (for going to previous field) */
    onShiftTab?: () => void;
    /** Prevent default on captured keys (default: true) */
    preventDefault?: boolean;
    /** Timeout in ms before sequence is submitted (default: Infinity, no timeout).
     * Set to 0 for immediate submit (no sequences - first key press is captured).
     * Set to a finite number for auto-submit after that duration. */
    sequenceTimeout?: number;
    /** When true, pause the auto-submit timeout (useful for conflict warnings). Default: false */
    pauseTimeout?: boolean;
}
/** Membership of an action in a pair (two inverse actions, one ShortcutsModal row) */
interface ActionPairMeta {
    pairId: string;
    index: 0 | 1;
    /**
     * The pair's collapsed-row label in ShortcutsModal (e.g. "Previous / Next
     * year"); also searchable in the omnibar. The member's own `label` is what the
     * omnibar shows. Absent → ShortcutsModal strips an " a" / " b" suffix from the
     * first member's label.
     */
    label?: string;
}
/** Membership of an action in a triplet (three related actions, one ShortcutsModal row) */
interface ActionTripletMeta {
    tripletId: string;
    index: 0 | 1 | 2;
    /** The triplet's collapsed-row label; see `ActionPairMeta.label`. */
    label?: string;
}
/** A fixed or lazily computed navigation target. */
type ActionHref = string | (() => string);
/** Definition of an action that can be triggered by hotkeys or omnibar. */
interface ActionDefinition {
    /** Display label for the action */
    label: string;
    /** Navigation target, optionally resolved lazily at execution time. */
    href?: ActionHref;
    /** Longer description (shown in omnibar, tooltips) */
    description?: string;
    /** Group for organizing in shortcuts modal (e.g., "Metrics", "Time Range") */
    group?: string;
    /** The library that registered this action (absent: the app); see `ActionConfig.owner` */
    owner?: string;
    /** Mode ID this action belongs to (only active when mode is active) */
    mode?: string;
    /** Additional search keywords */
    keywords?: string[];
    /**
     * Long body text that the omnibar searches but never displays as-is (e.g. a
     * slide's or page's text). Matched strictly: each query term must occur as a
     * substring (no scattered subsequences). A matching result shows a snippet.
     */
    searchText?: string;
    /** Omnibar ranking boost, added to the match score within its tier (see `ActionConfig.priority`) */
    priority?: number;
    /** Icon identifier (user provides rendering) */
    icon?: string;
    /**
     * Whether the action is enabled (default: true). In a registry's
     * `actionRegistry` snapshot this is only the *registration-time* value —
     * later `enabled` changes are tracked out-of-band (no re-register), so read
     * live state via the registry's `isActionEnabled`.
     */
    enabled?: boolean;
    /** Hide from ShortcutsModal (still searchable in omnibar) */
    hideFromModal?: boolean;
    /** Protect bindings from removal (user can still add more, but not remove existing) */
    protected?: boolean;
    /** Arrow group metadata (set by useArrowGroup) */
    arrowGroup?: {
        groupId: string;
        direction: Direction;
    };
    /** Action pair metadata (set by useActionPair) */
    actionPair?: ActionPairMeta;
    /** Action triplet metadata (set by useActionTriplet) */
    actionTriplet?: ActionTripletMeta;
    /** Sort order within group in ShortcutsModal (default: 0, lower = earlier; registration order breaks ties) */
    sortOrder?: number;
}
/** Cardinal direction for arrow key groups */
type Direction = 'left' | 'right' | 'up' | 'down';
/** Modifier key name */
type ModifierName = 'ctrl' | 'alt' | 'shift' | 'meta';
/**
 * Registry of all available actions
 */
type ActionRegistry = Record<string, ActionDefinition>;
/**
 * How a query matched a result; results rank by tier, then score (see `rankMatch`): 1, the label's words; 2, words
 * anywhere; 3, substrings; 4, word initials; 5, scattered letters
 */
type MatchTier = 1 | 2 | 3 | 4 | 5;
/** A searchable field of an action or omnibar entry */
type MatchField = 'label' | 'description' | 'searchText' | 'keyword' | 'group' | 'id';
/** Where (and how well) a query matched one field */
interface FieldMatch {
    field: MatchField;
    /** The field's full text (for `keyword`, the matched keyword) */
    text: string;
    /** Matched character ranges in `text`, `[start, end)` */
    ranges: Array<[number, number]>;
    /** Match score for this field, before field weighting */
    score: number;
    /**
     * The field holds only some of the query's terms; the rest are in other fields (a literal match in ranking tiers
     * 2–3, e.g. "mass bridge" with "Bridge" in the label and "mass" in the `searchText`)
     */
    partial?: boolean;
}
/**
 * An action with its current keybinding(s) and search match info
 */
interface ActionSearchResult {
    /** Action ID */
    id: string;
    /** Action definition */
    action: ActionDefinition;
    /** Current keybindings for this action */
    bindings: string[];
    /** Match score within its `tier` (higher = better match) */
    score: number;
    /**
     * How the query matched (results rank by tier, then score): 1, every term starts a word of the label (in any
     * order); 2, every term starts a word of some field; 3, every term occurs in some field, some inside a word; 4,
     * the query spells the starts of words ("mtb"); 5, the query is a subsequence. Unset on results that didn't come
     * from a query (e.g. recents).
     */
    tier?: MatchTier;
    /** Matched ranges in label for highlighting */
    labelMatches: Array<[number, number]>;
    /**
     * Every field the query matched, best (highest weighted score) first. Use
     * with `snippet()` to show why a result matched, e.g. a `searchText` hit.
     * Only the result's tier's kind of match (e.g. in tiers 1–3, the terms' literal matches).
     */
    matches: FieldMatch[];
    /** Whether this action has bindings with digit placeholders (\d or \d+) */
    hasPlaceholders?: boolean;
    /** Captured digit values from query (e.g., "smooth 3" → [3]) */
    captures?: number[];
    /** Mode ID this action belongs to (if any) */
    mode?: string;
}
/**
 * A possible completion for a partially-typed sequence
 */
interface SequenceCompletion {
    /** The next key(s) needed to complete this sequence (empty string if complete) */
    nextKeys: string;
    /** Structured next keys for rendering with icons (undefined if complete) */
    nextKeySeq?: KeySeq;
    /** The full hotkey string */
    fullSequence: string;
    /** Display format for the full sequence */
    display: KeyCombinationDisplay;
    /** Actions triggered by this sequence */
    actions: string[];
    /** Whether the sequence is already complete (can be executed now with Enter) */
    isComplete: boolean;
    /** Captured digit values from \d and \d+ placeholders */
    captures?: number[];
}
/**
 * Configuration for a keyboard mode (sticky shortcut scope).
 */
interface ModeConfig {
    /** Display label for the mode */
    label: string;
    /** Accent color for mode indicator and UI highlights */
    color?: string;
    /** Default key bindings to activate the mode (e.g., ['g n']) */
    defaultBindings?: string[];
    /** Whether the activation binding also deactivates (default: true) */
    toggle?: boolean;
    /** Whether Escape exits the mode (default: true) */
    escapeExits?: boolean;
    /** Whether global shortcuts pass through when mode is active (default: true) */
    passthrough?: boolean;
    /** Called when mode is activated */
    onActivate?: () => void;
    /** Called when mode is deactivated */
    onDeactivate?: () => void;
}
/**
 * Internal registered mode state
 */
interface RegisteredMode {
    config: ModeConfig;
    registeredAt: number;
}
/**
 * Return value from useMode hook
 */
interface ModeState {
    /** Mode ID */
    id: string;
    /** Whether this mode is currently active */
    active: boolean;
    /** Display label */
    label: string;
    /** Accent color */
    color?: string;
    /** Programmatically activate this mode */
    activate: () => void;
    /** Programmatically deactivate this mode */
    deactivate: () => void;
    /** Toggle this mode on/off */
    toggle: () => void;
}
/**
 * Base fields for all omnibar entries
 */
interface OmnibarEntryBase {
    /** Unique identifier for this entry */
    id: string;
    /** Display label */
    label: string;
    /** Optional description (shown right of the label) */
    description?: string;
    /**
     * Where the query hit, with context, e.g. from a full-text or vector search. The default row shows the first one
     * on a second line, highlighted (see `markedSnippet` for engines' `<mark>` excerpts). Several, e.g. one per
     * matching section, are for `renderRemoteDetails` (`<ResultContext>`).
     */
    snippet?: OmnibarEntrySnippet;
    /** Group name for organizing results */
    group?: string;
    /** Additional search keywords */
    keywords?: string[];
}
/** A passage of an endpoint entry's text, e.g. a search engine's excerpt */
interface OmnibarSnippet {
    text: string;
    /** Matched ranges in `text`, `[start, end)`. Omitted: the query's words are highlighted (`termRanges`). */
    ranges?: Array<[number, number]>;
    /** Where the passage is from, e.g. its section heading */
    heading?: string;
}
type OmnibarEntrySnippet = string | OmnibarSnippet | OmnibarSnippet[];
/**
 * Omnibar entry that navigates to a URL when selected
 */
interface OmnibarLinkEntry extends OmnibarEntryBase {
    /** URL to navigate to */
    href: string;
    handler?: never;
}
/**
 * Omnibar entry that executes a handler when selected
 */
interface OmnibarActionEntry extends OmnibarEntryBase {
    /** Handler to execute (can close over data) */
    handler: () => void;
    href?: never;
}
/**
 * An entry returned from a remote omnibar endpoint.
 * Must have either `href` (for navigation) or `handler` (for custom action).
 */
type OmnibarEntry = OmnibarLinkEntry | OmnibarActionEntry;
/**
 * Pagination parameters passed to endpoint fetch function
 */
interface EndpointPagination {
    /** Starting offset (0-indexed) */
    offset: number;
    /** Maximum number of entries to return */
    limit: number;
}
/**
 * Response from an endpoint fetch, including pagination metadata
 */
interface EndpointResponse {
    /** Entries for this page */
    entries: OmnibarEntry[];
    /** Total count if known (enables "X of Y" display) */
    total?: number;
    /** Whether more results exist (fallback when total is expensive to compute) */
    hasMore?: boolean;
}
/**
 * Pagination mode for an endpoint
 * - 'scroll': Fetch more when scrolling near bottom (IntersectionObserver)
 * - 'buttons': Show pagination controls at bottom of endpoint's group
 * - 'none': Single page, no pagination (default)
 */
type EndpointPaginationMode = 'scroll' | 'buttons' | 'none';
/**
 * Base configuration shared by async and sync endpoints
 */
interface OmnibarEndpointConfigBase {
    /** Default group for entries from this endpoint */
    group?: string;
    /** Priority for result ordering (higher = shown first, default: 0, local actions: 100) */
    priority?: number;
    /** Minimum query length before fetching (default: 2) */
    minQueryLength?: number;
    /** Whether this endpoint is enabled (default: true) */
    enabled?: boolean;
    /** Number of results per page (default: 10) */
    pageSize?: number;
    /** Pagination mode (default: 'none') */
    pagination?: EndpointPaginationMode;
    /**
     * How to order this endpoint's entries: `'score'` (default) re-ranks them by
     * the omnibar's match tier and score, as for actions (`searchActions`);
     * `'none'` keeps the order the endpoint returned
     * (e.g. it already ranks server-side). Either way, entries are never filtered
     * by score, and endpoints are still ordered by `priority`.
     */
    sort?: EndpointSortMode;
}
/** See `OmnibarEndpointConfigBase.sort` */
type EndpointSortMode = 'score' | 'none';
/**
 * Configuration for an async omnibar endpoint (remote API calls)
 */
interface OmnibarEndpointAsyncConfig extends OmnibarEndpointConfigBase {
    /** Async fetch function for remote data sources */
    fetch: (query: string, signal: AbortSignal, pagination: EndpointPagination) => Promise<EndpointResponse>;
    filter?: never;
    /** Internal: true if this was originally a sync endpoint (skip debouncing) */
    isSync?: boolean;
}
/**
 * Configuration for a sync omnibar endpoint (in-memory filtering)
 *
 * Sync endpoints skip debouncing for instant results.
 */
interface OmnibarEndpointSyncConfig extends OmnibarEndpointConfigBase {
    /** Sync filter function for in-memory data sources */
    filter: (query: string, pagination: EndpointPagination) => EndpointResponse;
    fetch?: never;
}
/**
 * Configuration for an omnibar endpoint (async or sync)
 */
type OmnibarEndpointConfig = OmnibarEndpointAsyncConfig | OmnibarEndpointSyncConfig;
/**
 * User customizations to mode membership (stored as deltas from developer defaults).
 */
interface ModeCustomizations {
    /** Actions added to modes by the user (not part of developer defaults) */
    additions: Record<string, string[]>;
    /** Actions removed from their default mode by the user */
    removals: Record<string, string[]>;
    /** User-created modes */
    userModes: Record<string, UserModeConfig>;
}
/**
 * Configuration for a user-created mode.
 */
interface UserModeConfig {
    /** Display label */
    label: string;
    /** Accent color */
    color?: string;
    /** Activation binding(s) for this mode */
    bindings?: string[];
    /** Actions assigned to this mode */
    actions: string[];
}
/**
 * Exported bindings format for import/export functionality.
 * Contains user customizations (overrides and removed defaults).
 */
interface BindingsExport {
    /** Version of the export format / library */
    version: string;
    /** ISO timestamp of when the export was created */
    exportedAt: string;
    /** Origin URL where the export was created (for reference) */
    origin?: string;
    /** User binding overrides: key → action (e.g., "ctrl+s" → "doc:save") */
    overrides: Record<string, string | string[]>;
    /** Default bindings that were removed: action → keys (e.g., "nav:goto" → ["g"]) */
    removedDefaults: Record<string, string[]>;
    /** Mode membership customizations (additions, removals, user-created modes) */
    modeCustomizations?: ModeCustomizations;
}

export { type ActionSearchResult as A, type BindingsExport as B, type OmnibarLinkEntry as C, type Direction as D, type EndpointPagination as E, type FieldMatch as F, type SeqElem as G, type HotkeySequence as H, type SeqElemState as I, type SeqMatchState as J, type KeyCombinationDisplay as K, countPlaceholders as L, type MatchTier as M, extractCaptures as N, type OmnibarEndpointAsyncConfig as O, isDigitPlaceholder as P, type RegisteredMode as R, type SequenceCompletion as S, type UserModeConfig as U, type OmnibarEntry as a, type EndpointPaginationMode as b, type ActionRegistry as c, type KeyCombination as d, type KeySeq as e, type ActionHref as f, type ActionPairMeta as g, type ActionTripletMeta as h, type ModeCustomizations as i, type ModeConfig as j, type ModifierName as k, type ModeState as l, type OmnibarEndpointConfig as m, type RecordHotkeyOptions as n, type RecordHotkeyResult as o, type MatchField as p, type OmnibarEntrySnippet as q, type OmnibarSnippet as r, type ActionDefinition as s, type EndpointSortMode as t, type EndpointResponse as u, type Modifiers as v, type OmnibarActionEntry as w, type OmnibarEndpointConfigBase as x, type OmnibarEndpointSyncConfig as y, type OmnibarEntryBase as z };
