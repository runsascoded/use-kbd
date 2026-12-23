import * as react from 'react';
import { ReactNode, CSSProperties, ComponentType, RefObject, MouseEvent as MouseEvent$1, KeyboardEvent as KeyboardEvent$1, SVGProps } from 'react';
import * as react_jsx_runtime from 'react/jsx-runtime';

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
    /** Omnibar ranking boost, added to the match score (see `ActionConfig.priority`) */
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
    /** Fuzzy match score (higher = better match) */
    score: number;
    /** Matched ranges in label for highlighting */
    labelMatches: Array<[number, number]>;
    /**
     * Every field the query matched, best (highest weighted score) first. Use
     * with `snippet()` to show why a result matched, e.g. a `searchText` hit.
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
     * the omnibar's fuzzy score; `'none'` keeps the order the endpoint returned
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

/**
 * Hotkey definition - maps key combinations/sequences to action names
 */
type HotkeyMap = Record<string, string | string[]>;
/**
 * Handler function type - can optionally receive captured values
 */
type HotkeyHandler = (e: KeyboardEvent, captures?: number[]) => void;
/**
 * Handler map - maps action names to handler functions
 */
type HandlerMap = Record<string, HotkeyHandler>;
interface UseHotkeysOptions {
    /** Whether hotkeys are enabled (default: true) */
    enabled?: boolean;
    /** Element to attach listeners to (default: window) */
    target?: HTMLElement | Window | null;
    /** Prevent default on matched hotkeys (default: true) */
    preventDefault?: boolean;
    /** Stop propagation on matched hotkeys (default: true) */
    stopPropagation?: boolean;
    /** Enable hotkeys even when focused on input/textarea/select (default: false) */
    enableOnFormTags?: boolean;
    /** Timeout in ms for sequences (default: Infinity, no timeout) */
    sequenceTimeout?: number;
    /** What happens on timeout: 'submit' executes current sequence, 'cancel' resets (default: 'submit') */
    onTimeout?: 'submit' | 'cancel';
    /** Called when sequence input starts */
    onSequenceStart?: (keys: HotkeySequence) => void;
    /** Called when sequence progresses (new key added) */
    onSequenceProgress?: (keys: HotkeySequence) => void;
    /** Called when sequence is cancelled (timeout with 'cancel' mode, or no match) */
    onSequenceCancel?: () => void;
    /**
     * Predicate for whether an action is currently enabled. Consulted *before*
     * `preventDefault`: a key whose only matching actions are disabled is neither
     * consumed nor treated as a sequence start, so it falls through to the browser
     * / other handlers. Defaults to "everything enabled" when omitted.
     */
    isActionEnabled?: (id: string) => boolean;
}
interface UseHotkeysResult {
    /** Keys pressed so far in current sequence */
    pendingKeys: HotkeySequence;
    /** Whether currently awaiting more keys in a sequence */
    isAwaitingSequence: boolean;
    /** Cancel the current sequence */
    cancelSequence: () => void;
    /** When the current sequence timeout started (null if not awaiting) */
    timeoutStartedAt: number | null;
    /** The sequence timeout duration in ms */
    sequenceTimeout: number;
}
/**
 * Hook to register keyboard shortcuts with sequence support.
 *
 * @example
 * ```tsx
 * // Single keys
 * const { pendingKeys } = useHotkeys(
 *   { 't': 'setTemp', 'ctrl+s': 'save' },
 *   { setTemp: () => setMetric('temp'), save: handleSave }
 * )
 *
 * // Sequences
 * const { pendingKeys, isAwaitingSequence } = useHotkeys(
 *   { '2 w': 'twoWeeks', '2 d': 'twoDays' },
 *   { twoWeeks: () => setRange('2w'), twoDays: () => setRange('2d') }
 * )
 * ```
 */
declare function useHotkeys(keymap: HotkeyMap, handlers: HandlerMap, options?: UseHotkeysOptions): UseHotkeysResult;

interface UseEditableHotkeysOptions extends UseHotkeysOptions {
    /** localStorage key for persistence (omit to disable persistence) */
    storageKey?: string;
    /** When true, keys with multiple actions bound are disabled (default: true) */
    disableConflicts?: boolean;
}
interface UseEditableHotkeysResult {
    /** Current keymap (defaults merged with user overrides) */
    keymap: HotkeyMap;
    /** Update a single keybinding */
    setBinding: (action: string, key: string) => void;
    /** Update multiple keybindings at once */
    setKeymap: (overrides: Partial<HotkeyMap>) => void;
    /** Reset all overrides to defaults */
    reset: () => void;
    /** User overrides only (for inspection/export) */
    overrides: Partial<HotkeyMap>;
    /** Map of key -> actions[] for keys with multiple actions bound */
    conflicts: Map<string, string[]>;
    /** Whether there are any conflicts in the current keymap */
    hasConflicts: boolean;
    /** Keys pressed so far in current sequence */
    pendingKeys: HotkeySequence;
    /** Whether currently awaiting more keys in a sequence */
    isAwaitingSequence: boolean;
    /** Cancel the current sequence */
    cancelSequence: () => void;
    /** When the current sequence timeout started (null if not awaiting) */
    timeoutStartedAt: number | null;
    /** The sequence timeout duration in ms */
    sequenceTimeout: number;
}
/**
 * Wraps useHotkeys with editable keybindings and optional persistence.
 *
 * @example
 * ```tsx
 * const { keymap, setBinding, reset } = useEditableHotkeys(
 *   { 't': 'setTemp', 'c': 'setCO2' },
 *   { setTemp: () => setMetric('temp'), setCO2: () => setMetric('co2') },
 *   { storageKey: 'app-hotkeys' }
 * )
 * ```
 */
declare function useEditableHotkeys(defaults: HotkeyMap, handlers: HandlerMap, options?: UseEditableHotkeysOptions): UseEditableHotkeysResult;

interface RegisteredEndpoint {
    id: string;
    /** Internal config is always async (useOmnibarEndpoint normalizes sync endpoints) */
    config: OmnibarEndpointAsyncConfig;
    registeredAt: number;
}
/**
 * Result from querying an endpoint
 */
interface EndpointQueryResult {
    endpointId: string;
    entries: OmnibarEntry[];
    /** Total count from endpoint (if provided) */
    total?: number;
    /** Whether endpoint has more results (if provided) */
    hasMore?: boolean;
    error?: Error;
}
interface OmnibarEndpointsRegistryValue {
    /** Register an endpoint. Called by useOmnibarEndpoint on mount. */
    register: (id: string, config: OmnibarEndpointAsyncConfig) => void;
    /** Unregister an endpoint. Called by useOmnibarEndpoint on unmount. */
    unregister: (id: string) => void;
    /** Currently registered endpoints */
    endpoints: Map<string, RegisteredEndpoint>;
    /** Query all registered endpoints (initial page) */
    queryAll: (query: string, signal: AbortSignal) => Promise<EndpointQueryResult[]>;
    /** Query a single endpoint with specific pagination (for load-more) */
    queryEndpoint: (endpointId: string, query: string, pagination: EndpointPagination, signal: AbortSignal) => Promise<EndpointQueryResult | null>;
}
declare const OmnibarEndpointsRegistryContext: react.Context<OmnibarEndpointsRegistryValue | null>;
/**
 * Hook to create an omnibar endpoints registry.
 * Used internally by HotkeysProvider.
 */
declare function useOmnibarEndpointsRegistry(): OmnibarEndpointsRegistryValue;

/** Native input event accepted by the headless palette's execute method. */
type OmnibarExecutionEvent = KeyboardEvent | MouseEvent;

/**
 * Result from remote endpoint, normalized for display
 */
interface RemoteOmnibarResult {
    /** Unique ID (prefixed with endpoint ID) */
    id: string;
    /** Entry data from endpoint */
    entry: OmnibarEntry;
    /** Endpoint ID this came from */
    endpointId: string;
    /** Priority from endpoint config */
    priority: number;
    /** Fuzzy match score */
    score: number;
    /** Matched ranges in label for highlighting */
    labelMatches: Array<[number, number]>;
    /** Every field the query matched (`label`, `description`, `keyword`), best first */
    matches: FieldMatch[];
}
/**
 * The omnibar's selected result: a local action, or an endpoint entry (e.g. for a preview pane)
 */
type OmnibarSelection = {
    type: 'local';
    result: ActionSearchResult;
} | {
    type: 'remote';
    result: RemoteOmnibarResult;
};
/**
 * Pagination info for an endpoint's results group
 */
interface EndpointPaginationInfo {
    endpointId: string;
    loaded: number;
    total?: number;
    hasMore: boolean;
    isLoading: boolean;
    mode: EndpointPaginationMode;
}
interface UseOmnibarOptions {
    /** Registry of available actions */
    actions: ActionRegistry;
    /** Handlers for actions (optional - if not provided, use onExecute callback) */
    handlers?: HandlerMap;
    /** Current keymap (to show bindings in results) */
    keymap?: HotkeyMap;
    /** Hotkey to open omnibar (default: 'meta+k') */
    openKey?: string;
    /** Whether omnibar hotkey is enabled (default: true) */
    enabled?: boolean;
    /** Called when an action is executed (if handlers not provided, or in addition to) */
    onExecute?: (actionId: string, captures?: number[], event?: KeyboardEvent) => void;
    /** Called when a remote entry is executed */
    onExecuteRemote?: (entry: OmnibarEntry, event?: OmnibarExecutionEvent) => void;
    /** Called when omnibar opens */
    onOpen?: () => void;
    /** Called when omnibar closes */
    onClose?: () => void;
    /** Hard cap on results. Omit for no limit (component handles pagination). */
    maxResults?: number;
    /** Remote endpoints registry (optional - enables remote search) */
    endpointsRegistry?: OmnibarEndpointsRegistryValue;
    /** Debounce time for remote queries in ms (default: 150) */
    debounceMs?: number;
    /** Recently executed action IDs to show first when query is empty */
    recentActionIds?: string[];
    /**
     * Live enabled check (e.g. the registry's `isActionEnabled`). `enabled` is
     * tracked out-of-band (toggling it doesn't bump the registry), so without this
     * results use the registration-time `actions[id].enabled` snapshot.
     */
    isEnabled?: (id: string) => boolean;
    /**
     * Local results recompute when this changes. Pass the omnibar's (externally
     * owned) open state, so a live `isEnabled` is re-read each time it opens —
     * `isEnabled` is ref-backed, so its changes don't otherwise trigger a recompute.
     */
    refreshKey?: unknown;
}
interface UseOmnibarResult {
    /** Whether omnibar is open */
    isOpen: boolean;
    /** Open the omnibar */
    open: () => void;
    /** Close the omnibar */
    close: () => void;
    /** Toggle the omnibar */
    toggle: () => void;
    /** Current search query */
    query: string;
    /** Set the search query */
    setQuery: (query: string) => void;
    /** Local action search results (filtered and sorted) */
    results: ActionSearchResult[];
    /** Remote endpoint results */
    remoteResults: RemoteOmnibarResult[];
    /** Whether any remote endpoint is loading (initial or more) */
    isLoadingRemote: boolean;
    /** Pagination info per endpoint */
    endpointPagination: Map<string, EndpointPaginationInfo>;
    /** Load more results for a specific endpoint */
    loadMore: (endpointId: string) => void;
    /** Currently selected result index (across local + remote) */
    selectedIndex: number;
    /** The selected result (`null` when there are none) */
    selected: OmnibarSelection | null;
    /** Total number of results (local + remote) */
    totalResults: number;
    /** Select the next result */
    selectNext: () => void;
    /** Select the previous result */
    selectPrev: () => void;
    /** Execute the selected action (or a specific action by ID, with optional captures) */
    execute: (actionId?: string, captures?: number[], event?: OmnibarExecutionEvent) => void;
    /** Reset selection to first result */
    resetSelection: () => void;
    /** Sequence completions based on pending keys */
    completions: SequenceCompletion[];
    /** Keys pressed so far in current sequence (from useHotkeys) */
    pendingKeys: HotkeySequence;
    /** Whether currently awaiting more keys in a sequence */
    isAwaitingSequence: boolean;
    /** Action ID pending parameter entry (null if not awaiting input) */
    pendingParamAction: string | null;
    /** Submit parameter value for pending action */
    submitParam: (value: number) => void;
    /** Cancel parameter entry */
    cancelParam: () => void;
}
/**
 * Hook for implementing an omnibar/command palette.
 *
 * @example
 * ```tsx
 * const ACTIONS: ActionRegistry = {
 *   'metric:temp': { label: 'Temperature', category: 'Metrics' },
 *   'metric:co2': { label: 'CO₂', category: 'Metrics' },
 *   'save': { label: 'Save', description: 'Save current settings' },
 * }
 *
 * function App() {
 *   const {
 *     isOpen, open, close,
 *     query, setQuery,
 *     results,
 *     selectedIndex, selectNext, selectPrev,
 *     execute,
 *   } = useOmnibar({
 *     actions: ACTIONS,
 *     handlers: HANDLERS,
 *     keymap: KEYMAP,
 *   })
 *
 *   return (
 *     <>
 *       {isOpen && (
 *         <div className="omnibar">
 *           <input
 *             value={query}
 *             onChange={e => setQuery(e.target.value)}
 *             onKeyDown={e => {
 *               if (e.key === 'ArrowDown') selectNext()
 *               if (e.key === 'ArrowUp') selectPrev()
 *               if (e.key === 'Enter') execute()
 *               if (e.key === 'Escape') close()
 *             }}
 *           />
 *           {results.map((result, i) => (
 *             <div
 *               key={result.id}
 *               className={i === selectedIndex ? 'selected' : ''}
 *               onClick={() => execute(result.id)}
 *             >
 *               {result.action.label}
 *               {result.bindings.length > 0 && (
 *                 <kbd>{result.bindings[0]}</kbd>
 *               )}
 *             </div>
 *           ))}
 *         </div>
 *       )}
 *     </>
 *   )
 * }
 * ```
 */
declare function useOmnibar(options: UseOmnibarOptions): UseOmnibarResult;

interface KeybindingEditorProps {
    /** Current keymap */
    keymap: HotkeyMap;
    /** Default keymap (for reset functionality) */
    defaults: HotkeyMap;
    /** Descriptions for actions */
    descriptions?: Record<string, string>;
    /** Called when a binding changes */
    onChange: (action: string, key: string) => void;
    /** Called when reset is requested */
    onReset?: () => void;
    /** CSS class for the container */
    className?: string;
    /** Custom render function */
    children?: (props: KeybindingEditorRenderProps) => ReactNode;
}
interface KeybindingEditorRenderProps {
    bindings: BindingInfo[];
    editingAction: string | null;
    /** Keys already pressed and released (waiting for timeout or more keys) */
    pendingKeys: HotkeySequence;
    /** Keys currently being held down */
    activeKeys: KeyCombination | null;
    startEditing: (action: string) => void;
    cancelEditing: () => void;
    reset: () => void;
    conflicts: Map<string, string[]>;
}
interface BindingInfo {
    action: string;
    key: string;
    display: KeyCombinationDisplay;
    description: string;
    isDefault: boolean;
    hasConflict: boolean;
}
/**
 * UI component for editing keybindings.
 *
 * @example
 * ```tsx
 * <KeybindingEditor
 *   keymap={keymap}
 *   defaults={DEFAULT_KEYMAP}
 *   descriptions={{ save: 'Save document' }}
 *   onChange={(action, key) => setBinding(action, key)}
 *   onReset={() => reset()}
 * />
 * ```
 */
declare function KeybindingEditor({ keymap, defaults, descriptions, onChange, onReset, className, children, }: KeybindingEditorProps): react_jsx_runtime.JSX.Element;

interface KeyIconProps {
    className?: string;
    style?: CSSProperties;
}
/** Arrow Up icon (↑) */
declare function Up({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Arrow Down icon (↓) */
declare function Down({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Arrow Left icon (←) */
declare function Left({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Arrow Right icon (→) */
declare function Right({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Enter/Return icon (↵) */
declare function Enter({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Backspace icon (⌫) */
declare function Backspace({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Compact 4-way move icon (cross shape with arrow points) */
declare function ArrowsMove({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Compact D-pad icon (four filled triangular arrowheads) */
declare function ArrowsDpad({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
/** Compact double-headed arrows icon (horizontal + vertical) */
declare function ArrowsDouble({ className, style }: KeyIconProps): react_jsx_runtime.JSX.Element;
type KeyIconType = 'arrowup' | 'arrowdown' | 'arrowleft' | 'arrowright' | 'enter' | 'backspace' | 'tab';
/** Get the icon component for a key, or null if no icon exists */
declare function getKeyIcon(key: string): ComponentType<KeyIconProps> | null;

/**
 * Props for a tooltip wrapper component.
 * Compatible with MUI Tooltip and similar libraries.
 */
interface TooltipProps {
    title: string;
    children: ReactNode;
}
/**
 * A component that wraps children with a tooltip.
 * Default uses native title attribute; can be replaced with MUI Tooltip etc.
 */
type TooltipComponent = ComponentType<TooltipProps>;
/** A regular action shortcut entry */
interface ActionShortcut {
    type: 'action';
    actionId: string;
    label: string;
    description?: string;
    bindings: string[];
}
/** An arrow group shortcut entry (collapsed from 4 directional actions) */
interface ArrowGroupShortcut {
    type: 'arrowGroup';
    groupId: string;
    label: string;
    description?: string;
    /** Action IDs for each direction */
    actionIds: Record<Direction, string>;
    /** Current modifier prefix for the arrow bindings */
    modifierPrefix: string;
    /** Extra per-direction bindings (non-arrow, e.g., vim keys) */
    extraBindings: Partial<Record<Direction, string[]>>;
}
/** An action pair shortcut entry (collapsed from 2 inverse actions) */
interface ActionPairShortcut {
    type: 'actionPair';
    pairId: string;
    label: string;
    description?: string;
    actionIds: [string, string];
    bindings: [string[], string[]];
}
/** An action triplet shortcut entry (collapsed from 3 related actions) */
interface ActionTripletShortcut {
    type: 'actionTriplet';
    tripletId: string;
    label: string;
    description?: string;
    actionIds: [string, string, string];
    bindings: [string[], string[], string[]];
}
type ShortcutEntry = ActionShortcut | ArrowGroupShortcut | ActionPairShortcut | ActionTripletShortcut;
interface ShortcutGroup {
    name: string;
    shortcuts: ShortcutEntry[];
    /** Mode metadata (if this group represents a mode's actions) */
    mode?: {
        id: string;
        color?: string;
        active: boolean;
        /** Key bindings to activate this mode (e.g., ['g v']) */
        activationBindings: string[];
    };
}
/**
 * Props passed to custom group renderers
 */
interface GroupRendererProps {
    /** The group being rendered */
    group: ShortcutGroup;
    /** Render a cell for an action (handles editing state, kbd styling) */
    renderCell: (actionId: string, keys: string[]) => ReactNode;
    /** Render a single editable kbd element */
    renderEditableKbd: (actionId: string, key: string, showRemove?: boolean) => ReactNode;
    /** Render the add button for an action */
    renderAddButton: (actionId: string) => ReactNode;
    /** Start editing a specific binding */
    startEditing: (actionId: string, key: string) => void;
    /** Start adding a new binding to an action */
    startAdding: (actionId: string) => void;
    /** Remove a binding */
    removeBinding: (actionId: string, key: string) => void;
    /** Whether currently recording a hotkey */
    isRecording: boolean;
    /** Action currently being edited */
    editingAction: string | null;
    /** Key currently being edited */
    editingKey: string | null;
    /** Action currently being added to */
    addingAction: string | null;
}
/**
 * Custom renderer for a group. Return null to use default rendering.
 */
type GroupRenderer = (props: GroupRendererProps) => ReactNode;
interface ShortcutsModalProps {
    /**
     * The hotkey map to display.
     * If not provided, uses keymap from HotkeysContext.
     */
    keymap?: HotkeyMap;
    /**
     * Default keymap (for showing reset indicators).
     * If not provided, uses defaults from HotkeysContext.
     */
    defaults?: HotkeyMap;
    /** Labels for actions (action ID -> label). Falls back to action.label from context. */
    labels?: Record<string, string>;
    /** Descriptions for actions (action ID -> description). Falls back to action.description from context. */
    descriptions?: Record<string, string>;
    /** Group definitions: action prefix -> display name (e.g., { metric: 'Metrics' }). Falls back to action.group from context. */
    groups?: Record<string, string>;
    /** Ordered list of group names (if omitted, groups are sorted alphabetically) */
    groupOrder?: string[];
    /**
     * Custom renderers for specific groups.
     * Key is the group name, value is a render function.
     * Groups without custom renderers use the default single-column layout.
     */
    groupRenderers?: Record<string, GroupRenderer>;
    /**
     * Control visibility externally.
     * If not provided, uses isModalOpen from HotkeysContext.
     */
    isOpen?: boolean;
    /**
     * Called when modal should close.
     * If not provided, uses closeModal from HotkeysContext.
     */
    onClose?: () => void;
    /**
     * Default keybinding to open shortcuts modal (default: '?').
     * Users can override this in the shortcuts modal.
     * Set to empty string to disable.
     */
    defaultBinding?: string;
    /** Enable editing mode */
    editable?: boolean;
    /**
     * Whether (when `editable`) users can create their own modes via "+ New mode"
     * in the Modes section. Default: only if the app has modes (developer- or
     * user-defined); `true` shows it even in apps with none, `false` never does.
     */
    userModes?: boolean;
    /** Called when a binding changes (required if editable) */
    onBindingChange?: (action: string, oldKey: string | null, newKey: string) => void;
    /** Called when a binding is added (required if editable) */
    onBindingAdd?: (action: string, key: string) => void;
    /** Called when a binding is removed */
    onBindingRemove?: (action: string, key: string) => void;
    /** Called when reset is requested */
    onReset?: () => void;
    /** Called when bindings are exported */
    onExport?: () => void;
    /** Called when bindings are imported (with import data) */
    onImport?: (file: File) => Promise<void>;
    /** Whether to allow multiple bindings per action (default: true) */
    multipleBindings?: boolean;
    /** Custom render function for the modal content */
    children?: (props: ShortcutsModalRenderProps) => ReactNode;
    /** CSS class for the backdrop */
    backdropClassName?: string;
    /** CSS class for the modal container */
    modalClassName?: string;
    /** Modal title (default: "Keyboard Shortcuts") */
    title?: string;
    /** Hint text shown below title (e.g., "Click any key to customize") */
    hint?: string;
    /** Whether to show actions with no bindings (default: true in editable mode, false otherwise) */
    showUnbound?: boolean;
    /**
     * Custom tooltip component for digit placeholders.
     * Should accept { title: string, children: ReactNode } props.
     * Default uses native title attribute. Can be MUI Tooltip, etc.
     */
    TooltipComponent?: TooltipComponent;
    /**
     * Compact arrow icon for arrow group rows.
     * Built-in options: 'move' (default), 'dpad', 'double'.
     * Or pass a custom component with KeyIconProps.
     */
    arrowIcon?: 'move' | 'dpad' | 'double' | ComponentType<KeyIconProps>;
    /**
     * Custom footer content. Return `null` to hide the default footer.
     * Receives default footer actions for composition.
     */
    footerContent?: (actions: {
        exportBindings: (() => void) | undefined;
        importBindings: (() => void) | undefined;
        resetBindings: (() => void) | undefined;
        importInputRef: React.RefObject<HTMLInputElement>;
        handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    }) => ReactNode;
}
interface ShortcutsModalRenderProps {
    groups: ShortcutGroup[];
    close: () => void;
    editable: boolean;
    editingAction: string | null;
    editingBindingIndex: number | null;
    pendingKeys: HotkeySequence;
    activeKeys: KeyCombination | null;
    conflicts: Map<string, string[]>;
    startEditing: (action: string, bindingIndex?: number) => void;
    cancelEditing: () => void;
    removeBinding: (action: string, key: string) => void;
    reset: () => void;
}
declare function ShortcutsModal({ keymap: keymapProp, defaults: defaultsProp, labels: labelsProp, descriptions: descriptionsProp, groups: groupNamesProp, groupOrder, groupRenderers, isOpen: isOpenProp, onClose: onCloseProp, defaultBinding, editable: editableProp, userModes: userModesProp, onBindingChange, onBindingAdd, onBindingRemove, onReset, onExport, onImport, multipleBindings, children, backdropClassName, modalClassName, title, hint, showUnbound, TooltipComponent: TooltipComponentProp, arrowIcon: arrowIconProp, footerContent, }: ShortcutsModalProps): react_jsx_runtime.JSX.Element | null;

/**
 * Configuration for a row in a two-column table
 */
interface TwoColumnRow {
    /** Label for the row (first column) */
    label: ReactNode;
    /** Action ID for the left/first column */
    leftAction: string;
    /** Action ID for the right/second column */
    rightAction: string;
}
/**
 * Configuration for creating a two-column group renderer
 */
interface TwoColumnConfig {
    /** Column headers: [label, left, right] */
    headers: [string, string, string];
    /**
     * Extract rows from the group's shortcuts.
     * Return array of { label, leftAction, rightAction }.
     */
    getRows: (group: ShortcutGroup) => TwoColumnRow[];
}
/**
 * Create a GroupRenderer that displays shortcuts in a two-column table.
 *
 * @example
 * ```tsx
 * // Pair actions by suffix (left:temp/right:temp)
 * const YAxisRenderer = createTwoColumnRenderer({
 *   headers: ['Metric', 'Left', 'Right'],
 *   getRows: (group) => {
 *     const metrics = ['temp', 'co2', 'humid']
 *     return metrics.map(m => ({
 *       label: m,
 *       leftAction: `left:${m}`,
 *       rightAction: `right:${m}`,
 *     }))
 *   },
 * })
 *
 * // Explicit pairs
 * const NavRenderer = createTwoColumnRenderer({
 *   headers: ['Navigation', 'Back', 'Forward'],
 *   getRows: () => [
 *     { label: 'Page', leftAction: 'nav:prev', rightAction: 'nav:next' },
 *   ],
 * })
 * ```
 */
declare function createTwoColumnRenderer(config: TwoColumnConfig): ({ group, renderCell }: GroupRendererProps) => ReactNode;

interface OmnibarProps {
    /**
     * Registry of available actions.
     * If not provided, uses actions from HotkeysContext.
     */
    actions?: ActionRegistry;
    /**
     * Handlers for actions.
     * If not provided, uses handlers from HotkeysContext, falling back to executeAction.
     */
    handlers?: HandlerMap;
    /**
     * Current keymap (to show bindings in results).
     * If not provided, uses keymap from HotkeysContext.
     */
    keymap?: HotkeyMap;
    /**
     * Default keybinding to open omnibar (default: 'meta+k').
     * Users can override this in the shortcuts modal.
     * Set to empty string to disable.
     */
    defaultBinding?: string;
    /**
     * Control visibility externally.
     * If not provided, uses isOmnibarOpen from HotkeysContext.
     */
    isOpen?: boolean;
    /** Called when omnibar opens */
    onOpen?: () => void;
    /**
     * Called when omnibar closes.
     * If not provided, uses closeOmnibar from HotkeysContext.
     */
    onClose?: () => void;
    /**
     * Called when a local action is executed.
     * If not provided, uses executeAction from HotkeysContext.
     */
    onExecute?: (actionId: string, captures?: number[], event?: globalThis.KeyboardEvent) => void;
    /**
     * Called when a remote omnibar entry is executed.
     * Use this to handle navigation for entries with `href`.
     */
    onExecuteRemote?: (entry: OmnibarEntry, event?: OmnibarExecutionEvent) => void;
    /** Hard cap on results. Omit for infinite scroll (default, renders 25 at a time). */
    maxResults?: number;
    /** Placeholder text for input (default: 'Type a command...') */
    placeholder?: string;
    /**
     * Replace a local action result's row content, keeping the default chrome
     * (input, list, keyboard handling, row click / link behavior). Default: the
     * highlighted label, a snippet line when the match isn't in the label (see
     * `ActionSearchResult.matches`), the group, and bindings.
     */
    renderResult?: (result: ActionSearchResult, state: OmnibarResultRenderState) => ReactNode;
    /** Like `renderResult`, for endpoint (remote) results. */
    renderRemoteResult?: (result: RemoteOmnibarResult, state: OmnibarResultRenderState) => ReactNode;
    /**
     * Replace only a local result's details line (under its label), keeping the rest of the default row. Default: a
     * snippet of the field that matched, when it wasn't the label (`<ResultSnippet>`). Return `null` for no line.
     */
    renderDetails?: (result: ActionSearchResult, state: OmnibarResultRenderState) => ReactNode;
    /**
     * Like `renderDetails`, for endpoint results. Default: the entry's first `snippet` (`<EntrySnippet>`), else a
     * snippet of a matching keyword. E.g. `<ResultContext hits={entrySnippets(r.entry.snippet, query)} />` for every
     * matching section.
     */
    renderRemoteDetails?: (result: RemoteOmnibarResult, state: OmnibarResultRenderState) => ReactNode;
    /**
     * Render a preview of the selected result (local or endpoint) in a pane beside the results: more context than a
     * row has room for, like Raycast's or Alfred's. Off by default; `<ResultPreview>` is a reference implementation.
     * The pane is shown while there are results (empty when this returns `null`), stacks under them when the palette
     * is narrow, and is hidden on touch-only devices, where nothing moves the selection.
     *
     * @example
     * ```tsx
     * <Omnibar renderPreview={(selected, { query }) => <ResultPreview selected={selected} query={query} />} />
     * ```
     */
    renderPreview?: (selected: OmnibarSelection, state: OmnibarPreviewState) => ReactNode;
    /** Custom render function, replacing the whole UI (see `useOmnibar` for a fully headless API) */
    children?: (props: OmnibarRenderProps) => ReactNode;
    /** CSS class for the backdrop */
    backdropClassName?: string;
    /** CSS class for the omnibar container */
    omnibarClassName?: string;
    /**
     * Render in the page flow (e.g. a search box in a top nav) instead of as a
     * modal: the input is always visible, and results drop down below it while
     * it's active. It shares the provider's open state, so ⌘K, `SpeedDial` and
     * `SearchTrigger` focus it. Mount it instead of the modal `<Omnibar>`, not
     * alongside it. With `children`, the render function is called even while
     * closed (check `isOpen`).
     */
    inline?: boolean;
}
interface OmnibarResultRenderState {
    /** Whether this row is the keyboard selection */
    selected: boolean;
    query: string;
}
interface OmnibarPreviewState {
    query: string;
}
interface OmnibarRenderProps {
    /** Whether the palette is open. Always true unless `inline`: a modal palette renders only while open. */
    isOpen: boolean;
    /** Open the palette */
    open: () => void;
    query: string;
    setQuery: (query: string) => void;
    /** Local action search results */
    results: ActionSearchResult[];
    /** Remote endpoint results */
    remoteResults: RemoteOmnibarResult[];
    /** Whether remote endpoints are being queried */
    isLoadingRemote: boolean;
    /** Pagination info per endpoint */
    endpointPagination: Map<string, EndpointPaginationInfo>;
    /** Load more results for a specific endpoint */
    loadMore: (endpointId: string) => void;
    /** Currently selected index (across local + remote) */
    selectedIndex: number;
    /** The selected result, e.g. for a preview pane (`null` when there are none) */
    selected: OmnibarSelection | null;
    /** Total number of results (local + remote) */
    totalResults: number;
    selectNext: () => void;
    selectPrev: () => void;
    execute: (actionId?: string, captures?: number[], event?: OmnibarExecutionEvent) => void;
    close: () => void;
    completions: SequenceCompletion[];
    pendingKeys: HotkeySequence;
    isAwaitingSequence: boolean;
    inputRef: RefObject<HTMLInputElement | null>;
    /** Action ID pending parameter entry */
    pendingParamAction: string | null;
    /** Submit parameter value */
    submitParam: (value: number) => void;
    /** Cancel parameter entry */
    cancelParam: () => void;
}
/**
 * Command palette for searching and executing actions by name.
 *
 * Opens by default with `⌘K` (macOS) or `Ctrl+K` (Windows/Linux). Type to search
 * across all registered actions by label, then press Enter to execute.
 *
 * Features:
 * - **Fuzzy search**: Matches action labels (e.g., "nav tab" finds "Navigate to Table")
 * - **Keyboard navigation**: Arrow keys to select, Enter to execute, Escape to close
 * - **Binding display**: Shows keyboard shortcuts next to each result
 * - **Sequence support**: Can also match and execute key sequences
 *
 * Unlike ShortcutsModal (shows all shortcuts organized by group) or LookupModal
 * (type keys to filter by binding), Omnibar is search-first by action name/label.
 *
 * Styled via CSS custom properties: --kbd-bg, --kbd-text, --kbd-accent, etc.
 *
 * @example
 * ```tsx
 * // Basic usage with HotkeysProvider (recommended)
 * <HotkeysProvider>
 *   <App />
 *   <Omnibar />
 * </HotkeysProvider>
 *
 * // Standalone with explicit props
 * <Omnibar
 *   actions={ACTIONS}
 *   handlers={HANDLERS}
 *   keymap={KEYMAP}
 *   onExecute={(id) => console.log('Executed:', id)}
 * />
 * ```
 */
declare function Omnibar({ actions: actionsProp, handlers: handlersProp, keymap: keymapProp, defaultBinding, isOpen: isOpenProp, onOpen: onOpenProp, onClose: onCloseProp, onExecute: onExecuteProp, onExecuteRemote: onExecuteRemoteProp, maxResults, placeholder, renderResult, renderRemoteResult, renderDetails, renderRemoteDetails, renderPreview, children, backdropClassName, omnibarClassName, inline, }: OmnibarProps): react_jsx_runtime.JSX.Element | null;

/**
 * Check if a key is a shifted symbol (requires Shift on US keyboard).
 * For these keys, shift modifier should be implicit, not shown separately.
 */
declare function isShiftedSymbol(key: string): boolean;
/**
 * Detect if running on macOS/iOS
 */
declare function isMac(): boolean;
/**
 * Normalize a key name to a canonical form.
 * Handles browser event key names (ArrowUp) and user-friendly aliases (up, left).
 */
declare function normalizeKey(key: string): string;
/**
 * Format a key for display (platform-aware)
 */
declare function formatKeyForDisplay(key: string): string;
/**
 * Sentinel values for digit placeholders in KeyCombination.key
 * These are used during recording to represent placeholder patterns.
 */
declare const DIGIT_PLACEHOLDER = "__DIGIT__";
declare const DIGITS_PLACEHOLDER = "__DIGITS__";
declare const FLOAT_PLACEHOLDER = "__FLOAT__";
/**
 * Check if a key string is a digit placeholder sentinel value.
 * Used during recording to identify placeholder keys.
 */
declare function isPlaceholderSentinel(key: string): boolean;
/**
 * Convert a KeyCombination or HotkeySequence to display format
 */
declare function formatCombination(combo: KeyCombination): KeyCombinationDisplay;
declare function formatCombination(sequence: HotkeySequence): KeyCombinationDisplay;
/**
 * Format a binding string for display.
 * Takes a binding like "meta+k" or "2 w" and returns a display string like "⌘K" or "2 W".
 *
 * @example
 * formatBinding('meta+k') // "⌘K" on Mac, "Ctrl+K" on Windows
 * formatBinding('2 w')    // "2 W"
 * formatBinding('?')      // "?"
 */
declare function formatBinding(binding: string): string;
/**
 * Check if a key is a modifier key
 */
declare function isModifierKey(key: string): boolean;
/**
 * Check if a hotkey string represents a sequence (space-separated keys)
 */
declare function isSequence(hotkeyStr: string): boolean;
/**
 * Parse a hotkey string to a HotkeySequence.
 * Handles both single keys ("ctrl+k") and sequences ("2 w", "ctrl+k ctrl+c")
 */
declare function parseHotkeyString(hotkeyStr: string): HotkeySequence;
/**
 * Parse a hotkey string to a KeySeq (new sequence type with digit placeholders).
 * Handles both single keys ("ctrl+k") and sequences ("2 w", "\\d+ d")
 *
 * @example
 * parseKeySeq('\\d+ d')  // [{ type: 'digits' }, { type: 'key', key: 'd', ... }]
 * parseKeySeq('ctrl+k')  // [{ type: 'key', key: 'k', modifiers: { ctrl: true, ... } }]
 */
declare function parseKeySeq(hotkeyStr: string): KeySeq;
/**
 * Format a KeySeq to display format
 */
declare function formatKeySeq(seq: KeySeq): KeyCombinationDisplay;
/**
 * Check if a KeySeq contains any digit placeholders
 */
declare function hasDigitPlaceholders(seq: KeySeq): boolean;
/**
 * Convert a KeySeq to HotkeySequence (for backwards compatibility).
 * Note: Digit placeholders become literal '\d' or '\d+' keys.
 * This is only useful for legacy code paths.
 */
declare function keySeqToHotkeySequence(seq: KeySeq): HotkeySequence;
/**
 * Convert a HotkeySequence to KeySeq (for migration).
 * Note: This does NOT detect digit patterns - use parseKeySeq for that.
 */
declare function hotkeySequenceToKeySeq(seq: HotkeySequence): KeySeq;
/**
 * Conflict detection result
 */
interface KeyConflict {
    /** The key combination that has a conflict */
    key: string;
    /** Actions bound to this key */
    actions: string[];
    /** Type of conflict */
    type: 'duplicate' | 'prefix';
}
/**
 * Whether two bindings can't both work as bound: the same key, patterns that
 * can match the same input (`\d d` and `5 d`), or one a prefix of the other
 * (`g` and `g t`). The pairwise test `findConflicts` applies across a keymap.
 */
declare function bindingsCollide(a: string, b: string): boolean;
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
declare function findConflicts(keymap: Record<string, string | string[]>, getEffectiveMode?: (actionId: string) => string | undefined): Map<string, string[]>;
/**
 * Check if a keymap has any conflicts
 */
declare function hasConflicts(keymap: Record<string, string | string[]>): boolean;
/**
 * Get conflicts as an array of KeyConflict objects
 */
declare function getConflictsArray(keymap: Record<string, string | string[]>): KeyConflict[];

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
declare function getSequenceCompletions(pendingKeys: HotkeySequence, keymap: Record<string, string | string[]>, actionRegistry?: ActionRegistry, 
/**
 * Live enabled check (e.g. the registry's `isActionEnabled`). Preferred over
 * `actionRegistry[id].enabled`, which is only the registration-time value.
 */
isEnabled?: (id: string) => boolean): SequenceCompletion[];
/**
 * Build a map of action -> keys[] from a keymap
 */
declare function getActionBindings(keymap: Record<string, string | string[]>): Map<string, string[]>;
/**
 * Fuzzy match result
 */
interface FuzzyMatchResult {
    /** Whether the pattern matched */
    matched: boolean;
    /** Match score (higher = better) */
    score: number;
    /** Matched character ranges for highlighting [start, end] */
    ranges: Array<[number, number]>;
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
declare function fuzzyMatch(pattern: string, text: string): FuzzyMatchResult;
/**
 * Strict matching, for long body text (`ActionConfig.searchText`): every
 * whitespace-separated query term must occur in `text` as a contiguous,
 * case-insensitive substring. Scattered subsequences never match. Each term's
 * best occurrence (preferring a word start, then a whole word, then the
 * earliest) is reported in `ranges`.
 */
declare function strictMatch(query: string, text: string): FuzzyMatchResult;
interface SnippetOptions {
    /** Characters of context on each side of the best range (default: 40) */
    radius?: number;
    /** Marks truncation at either end (default: '…') */
    ellipsis?: string;
}
interface Snippet {
    text: string;
    /** Match ranges re-based onto `text` (ranges outside the window are dropped, partial ones clipped) */
    ranges: Array<[number, number]>;
}
/**
 * Cut a window of `text` around its best (longest, then earliest) match range,
 * for rendering e.g. "…the July bill net of **credits** was…". The window is
 * `radius` characters each side, shrunk to word boundaries, with `ellipsis`
 * marking truncated ends; `ranges` are re-based onto the returned text.
 */
declare function snippet(text: string, ranges: Array<[number, number]>, { radius, ellipsis }?: SnippetOptions): Snippet;
/**
 * Turn an excerpt with highlight tags into plain text plus match ranges, e.g. Pagefind's `excerpt`
 * (`…the <mark>fox</mark> jumps…`) or Algolia's `_snippetResult` (`tag: 'em'` by default there). Other tags are
 * dropped and HTML entities decoded. Nothing is parsed as HTML, so an excerpt can't inject markup.
 */
declare function markedSnippet(html: string, { tag }?: {
    tag?: string;
}): Snippet;
/**
 * Where `query`'s words start words of `text` (case-insensitive), e.g. to highlight a vector-search hit, which comes
 * without highlights: `termRanges('Rotate API keys', 'key rot')` → `[[0, 3], [11, 14]]`.
 */
declare function termRanges(text: string, query: string): Array<[number, number]>;
/**
 * Check if a binding string contains digit placeholders (\d or \d+)
 */
declare function bindingHasPlaceholders(binding: string): boolean;
/**
 * Check if any bindings have digit placeholders
 */
declare function hasAnyPlaceholderBindings(bindings: string[]): boolean;
/**
 * Parse a query to extract numbers for placeholder matching.
 * Supports multiple formats:
 * - "smooth 3" → { text: "smooth", numbers: [3] }
 * - "3 smooth" → { text: "smooth", numbers: [3] }
 * - "3" → { text: "", numbers: [3] }
 * - "smooth" → { text: "smooth", numbers: [] }
 */
declare function parseQueryNumbers(query: string): {
    text: string;
    numbers: number[];
};
/**
 * Search actions by query with fuzzy matching.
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
declare function searchActions(query: string, actions: ActionRegistry, keymap?: Record<string, string | string[]>, 
/**
 * Live enabled check (e.g. the registry's `isActionEnabled`). Preferred over
 * `action.enabled`, which is only the registration-time value.
 */
isEnabled?: (id: string) => boolean): ActionSearchResult[];

/**
 * Handler function for actions.
 * Optionally receives captured values from digit placeholders in bindings.
 *
 * @example
 * ```tsx
 * // Simple handler (no captures)
 * handler: () => setPage(1)
 *
 * // Handler with captures (e.g., for binding "\d+ j")
 * handler: (e, captures) => {
 *   const n = captures?.[0] ?? 1
 *   setRow(row + n)
 * }
 * ```
 */
type ActionHandler = (e?: KeyboardEvent, captures?: number[]) => void;
interface ActionConfig {
    /** Handler, optional when `href` is supplied. Provide at least one of the two. */
    handler?: ActionHandler;
    /** Navigation target, resolved again when the action executes. */
    href?: ActionHref;
    /** Human-readable label for omnibar/modal */
    label: string;
    /** Longer description (shown in tooltips, omnibar) */
    description?: string;
    /** Group name for organizing in modal (default: `owner`, else the id's prefix) */
    group?: string;
    /**
     * The library that registers this action, e.g. `'file-tree'` (absent: the
     * app). A library's default bindings give way to the app's: one that collides
     * with an app action's binding, or any binding a user set, in the same mode
     * scope, is dropped. Without a `HotkeysProvider`, owned actions register
     * nothing, where the app's throw, so a library can use use-kbd without
     * requiring it of apps.
     */
    owner?: string;
    /** Mode ID this action belongs to (only active when mode is active) */
    mode?: string;
    /** Default key bindings (user can override) */
    defaultBindings?: string[];
    /** Search keywords for omnibar */
    keywords?: string[];
    /**
     * Long body text searched by the omnibar but never displayed as-is (e.g. a
     * slide's text). Matched strictly: each query term must occur as a substring,
     * never as a scattered subsequence. Results matched here show a snippet.
     */
    searchText?: string;
    /** Whether action is currently enabled (default: true) */
    enabled?: boolean;
    /**
     * Omnibar ranking boost (default: 0), added to the match score. Match scores
     * for short labels run roughly 10–60, so 1–5 breaks ties between similar
     * matches (e.g. rank a deck's controls above its slide jumps), while 100+
     * puts this action above every non-boosted match.
     */
    priority?: number;
    /** Hide from ShortcutsModal (still searchable in omnibar) */
    hideFromModal?: boolean;
    /** Protect bindings from removal (user can still add more, but not remove existing) */
    protected?: boolean;
    /** Arrow group metadata (set by useArrowGroup) */
    arrowGroup?: {
        groupId: string;
        direction: Direction;
    };
    /** Action pair metadata (set by useActionPair, or pass manually) */
    actionPair?: ActionPairMeta;
    /** Action triplet metadata (set by useActionTriplet, or pass manually) */
    actionTriplet?: ActionTripletMeta;
    /** Sort order within group in ShortcutsModal (default: 0, lower = earlier; registration order breaks ties) */
    sortOrder?: number;
}
/**
 * Register an action with the hotkeys system.
 *
 * Actions are automatically unregistered when the component unmounts,
 * making this ideal for colocating actions with their handlers.
 *
 * @example
 * ```tsx
 * function DataTable() {
 *   const { prevPage, nextPage } = usePagination()
 *
 *   useAction('table:prev-page', {
 *     label: 'Previous page',
 *     group: 'Table Navigation',
 *     defaultBindings: [','],
 *     handler: prevPage,
 *   })
 *
 *   useAction('table:next-page', {
 *     label: 'Next page',
 *     group: 'Table Navigation',
 *     defaultBindings: ['.'],
 *     handler: nextPage,
 *   })
 * }
 * ```
 */
declare function useAction(id: string, config: ActionConfig & {
    handler: ActionHandler;
}): void;
declare function useAction(id: string, config: ActionConfig): void;
/**
 * Register multiple actions at once.
 * Useful when you have several related actions in one component.
 *
 * @example
 * ```tsx
 * useActions({
 *   'left:temp': { label: 'Temperature', defaultBindings: ['t'], handler: () => setMetric('temp') },
 *   'left:co2': { label: 'CO₂', defaultBindings: ['c'], handler: () => setMetric('co2') },
 * })
 * ```
 */
declare function useActions(actions: Record<string, ActionConfig & {
    handler: ActionHandler;
}>): void;
declare function useActions(actions: Record<string, ActionConfig>): void;

interface RegisteredAction {
    config: ActionConfig;
    registeredAt: number;
}
interface ActionsRegistryValue {
    /**
     * Register an action. Called by useAction on mount. Registrations of one id
     * (a component mounted twice) stack: the latest one is listed and shown, and
     * the latest enabled one runs.
     */
    register: (id: string, config: ActionConfig) => void;
    /**
     * Unregister an action. Called by useAction on unmount. Pass the object given
     * to `register` to remove just that registration; without it, the latest goes.
     */
    unregister: (id: string, config?: ActionConfig) => void;
    /** Execute an action by ID, optionally with captured digit values */
    execute: (id: string, captures?: number[], event?: KeyboardEvent) => void;
    /** Check if an action is enabled (defaults to true if not set or not found) */
    isActionEnabled: (id: string) => boolean;
    /**
     * Update an action's live enabled state without re-registering it (so toggling
     * `enabled` never bumps the registry version / re-renders consumers). Read back
     * by `isActionEnabled`, which the keydown path consults before consuming a key.
     * `config` picks the registration, as in `unregister`.
     */
    setActionEnabled: (id: string, enabled: boolean, config?: ActionConfig) => void;
    /** Stable API subset (register/unregister/setActionEnabled) for pure registrants */
    api: ActionsRegistryApi;
    /** Currently registered actions */
    actions: Map<string, RegisteredAction>;
    /** Computed keymap from registered actions + user overrides */
    keymap: HotkeyMap;
    /** Action registry for omnibar search */
    actionRegistry: ActionRegistry;
    /** Get all bindings for an action (defaults + overrides) */
    getBindingsForAction: (id: string) => string[];
    /** Get the first binding for an action (convenience for display) */
    getFirstBindingForAction: (id: string) => string | undefined;
    /** User's binding overrides */
    overrides: Record<string, string | string[]>;
    /** Default bindings that have been removed (per action) */
    removedDefaults: Record<string, string[]>;
    /** Set a user override for a binding */
    setBinding: (actionId: string, key: string) => void;
    /** Remove a binding for a specific action */
    removeBinding: (actionId: string, key: string) => void;
    /** Reset all overrides */
    resetOverrides: () => void;
    /** Export current binding customizations as JSON */
    exportBindings: () => BindingsExport;
    /** Import binding customizations from JSON (replaces current customizations) */
    importBindings: (data: BindingsExport) => void;
    /** Mode customizations (user edits to mode membership) */
    modeCustomizations: ModeCustomizations;
    /** Set mode customizations (persisted) */
    setModeCustomizations: (update: ModeCustomizations | ((prev: ModeCustomizations) => ModeCustomizations)) => void;
    /** Get the effective mode for an action (considering customizations) */
    getEffectiveMode: (actionId: string) => string | undefined;
    /** Add an action to a mode */
    addActionToMode: (actionId: string, modeId: string) => void;
    /** Remove an action from its mode */
    removeActionFromMode: (actionId: string, modeId: string) => void;
    /**
     * Create (or replace) a user-defined mode. `HotkeysProvider` registers user
     * modes like `useMode` does (activation action, Escape exits, toggle).
     */
    createUserMode: (id: string, config: UserModeConfig) => void;
    /**
     * Delete a user-defined mode. Its actions become global (they were already
     * recorded as removed from any developer-default mode when added to it), and
     * binding overrides for its activation action are dropped.
     */
    deleteUserMode: (id: string) => void;
    /** Update a user-defined mode's config (label, color, bindings, actions) */
    updateUserMode: (id: string, config: Partial<UserModeConfig>) => void;
}
declare const ActionsRegistryContext: react.Context<ActionsRegistryValue | null>;
/**
 * The stable subset of the registry that `useAction`/`useActions` need. Its
 * value never changes identity after mount (all three methods are stable), so
 * pure registrants that consume it don't re-render when the registry version
 * bumps (i.e. when *any* action registers/unregisters). Display consumers that
 * need the live `actions`/`keymap`/`conflicts` keep using the full context.
 */
interface ActionsRegistryApi {
    register: (id: string, config: ActionConfig) => void;
    unregister: (id: string, config?: ActionConfig) => void;
    setActionEnabled: (id: string, enabled: boolean, config?: ActionConfig) => void;
}
/**
 * An app's changes to an action registered elsewhere (usually by a library):
 * these fields replace the registrant's. `defaultBindings` replaces its default
 * bindings (`[]`: none), so users' changes apply on top of it, and resetting
 * returns to it.
 */
type ActionPatch = Pick<ActionConfig, 'label' | 'description' | 'group' | 'defaultBindings' | 'keywords' | 'priority' | 'hideFromModal' | 'sortOrder' | 'mode' | 'protected'>;
/** Actions' patches by id; `false` drops the action (no bindings, not listed or searchable) */
type ActionPatches = Record<string, ActionPatch | false>;
interface UseActionsRegistryOptions {
    /** localStorage key for persisting user overrides */
    storageKey?: string;
    /** App-level changes to registered actions, by id (see {@link ActionPatch}) */
    actions?: ActionPatches;
}
/**
 * Hook to create an actions registry.
 * Used internally by HotkeysProvider.
 */
declare function useActionsRegistry(options?: UseActionsRegistryOptions): ActionsRegistryValue;

interface ModesRegistryValue {
    /** Register a mode. Called by useMode on mount. */
    register: (id: string, config: ModeConfig) => void;
    /** Unregister a mode. Called by useMode on unmount. */
    unregister: (id: string) => void;
    /** Currently registered modes */
    modes: Map<string, RegisteredMode>;
    /** Currently active mode ID (null if none) */
    activeMode: string | null;
    /** Activate a mode by ID */
    activateMode: (id: string) => void;
    /** Deactivate the current mode */
    deactivateMode: () => void;
    /** Toggle a mode: deactivate if active, activate otherwise */
    toggleMode: (id: string) => void;
}
declare const ModesRegistryContext: react.Context<ModesRegistryValue | null>;
/**
 * Hook to create a modes registry.
 * Used internally by HotkeysProvider.
 */
declare function useModesRegistry(): ModesRegistryValue;

/**
 * Configuration for the HotkeysProvider.
 */
interface HotkeysConfig {
    /** Storage key for persisting user binding overrides */
    storageKey?: string;
    /** Timeout in ms before a sequence auto-submits (default: Infinity, no timeout) */
    sequenceTimeout?: number;
    /** Group name for built-in actions: shortcuts modal, omnibar, key lookup (default: "Meta") */
    builtinGroup?: string;
    /** When true, keys with conflicts are disabled (default: false — SeqM disambiguates) */
    disableConflicts?: boolean;
    /** Minimum viewport width to enable hotkeys (default: false = no viewport restriction) */
    minViewportWidth?: number | false;
    /** Whether to show hotkey UI on touch-only devices (default: false) */
    enableOnTouch?: boolean;
    /**
     * Register a built-in "URL parameters" action (omnibar search, plus a modal
     * explaining each param of the page's URL) when use-prms' reflection handle
     * is loaded (default: true). No use-prms dependency: without it, nothing is
     * registered.
     */
    urlParams?: boolean;
    /**
     * Changes to actions registered elsewhere, usually by libraries, by action id:
     * e.g. `{ 'file-tree:next-page': { defaultBindings: ['n'], group: 'Tree' } }`.
     * Fields replace the registrant's; `defaultBindings` replaces its defaults
     * (users' changes still apply on top); `false` drops the action.
     */
    actions?: ActionPatches;
}
/**
 * Context value for hotkeys.
 */
interface HotkeysContextValue {
    /** Storage key used for persisting bindings (useful for export filename) */
    storageKey: string;
    /** Group name for built-in actions (shortcuts modal, omnibar, key lookup) */
    builtinGroup: string;
    /** The actions registry */
    registry: ActionsRegistryValue;
    /** The omnibar endpoints registry */
    endpointsRegistry: OmnibarEndpointsRegistryValue;
    /** Whether hotkeys are enabled (based on viewport/touch) */
    isEnabled: boolean;
    /** Modal open state */
    isModalOpen: boolean;
    /** Open the shortcuts modal */
    openModal: () => void;
    /** Close the shortcuts modal */
    closeModal: () => void;
    /** Toggle the shortcuts modal */
    toggleModal: () => void;
    /** Omnibar open state */
    isOmnibarOpen: boolean;
    /** Open the omnibar */
    openOmnibar: () => void;
    /** Close the omnibar */
    closeOmnibar: () => void;
    /** Toggle the omnibar */
    toggleOmnibar: () => void;
    /**
     * Called by `<Omnibar inline>` while it's mounted; returns an unregister
     * function. An inline palette isn't a modal, so while one is mounted the
     * provider doesn't push back-button history when the omnibar opens.
     */
    registerInlineOmnibar?: () => () => void;
    /** Whether currently editing a binding in ShortcutsModal */
    isEditingBinding: boolean;
    /** Set editing state (called by ShortcutsModal) */
    setIsEditingBinding: (value: boolean) => void;
    /** Lookup modal open state */
    isLookupOpen: boolean;
    /** Initial keys to pre-fill when lookup modal opens */
    lookupInitialKeys: HotkeySequence;
    /** Open the lookup modal, optionally with pre-filled keys */
    openLookup: (initialKeys?: HotkeySequence) => void;
    /** Close the lookup modal */
    closeLookup: () => void;
    /** Toggle the lookup modal */
    toggleLookup: () => void;
    /** Execute an action by ID */
    executeAction: (id: string, captures?: number[], event?: KeyboardEvent) => void;
    /** Recently executed action IDs (most recent first) */
    recentActionIds: string[];
    /** Map of key -> actions[] for keys with multiple actions bound */
    conflicts: Map<string, string[]>;
    /** Whether there are any conflicts */
    hasConflicts: boolean;
    /** Search actions by query */
    searchActions: (query: string) => ReturnType<typeof searchActions>;
    /** Get sequence completions for pending keys */
    getCompletions: (pendingKeys: HotkeySequence) => ReturnType<typeof getSequenceCompletions>;
    /** Currently active mode ID (null if none) */
    activeMode: string | null;
    /** All registered modes */
    modes: Map<string, RegisteredMode>;
    /** The modes registry */
    modesRegistry: ModesRegistryValue;
    /** Activate a mode by ID */
    activateMode: (id: string) => void;
    /** Deactivate the current mode */
    deactivateMode: () => void;
}
/**
 * The in-progress key-sequence state. Kept in its own context (separate from
 * {@link HotkeysContextValue}) because it changes on every keystroke of a
 * multi-key sequence — isolating it means only components that render the
 * sequence (e.g. SequenceModal) re-render on sequence input, not every hotkeys
 * consumer (Omnibar, SpeedDial, Kbd, …).
 */
interface SequenceStateValue {
    /** Sequence state: pending key combinations */
    pendingKeys: HotkeySequence;
    /** Sequence state: whether waiting for more keys */
    isAwaitingSequence: boolean;
    /** Sequence state: when the timeout started */
    sequenceTimeoutStartedAt: number | null;
    /** Sequence state: timeout duration in ms */
    sequenceTimeout: number;
    /** Cancel the current sequence */
    cancelSequence: () => void;
}
interface HotkeysProviderProps {
    config?: HotkeysConfig;
    children: ReactNode;
}
/**
 * Provider for hotkey registration via useAction.
 *
 * Components register their own actions using the useAction hook.
 *
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <HotkeysProvider config={{ storageKey: 'my-app' }}>
 *       <Dashboard />
 *       <ShortcutsModal />
 *       <Omnibar />
 *       <SequenceModal />
 *     </HotkeysProvider>
 *   )
 * }
 *
 * function Dashboard() {
 *   const { save } = useDocument()
 *
 *   useAction('doc:save', {
 *     label: 'Save document',
 *     group: 'Document',
 *     defaultBindings: ['meta+s'],
 *     handler: save,
 *   })
 *
 *   return <Editor />
 * }
 * ```
 */
declare function HotkeysProvider({ config: configProp, children, }: HotkeysProviderProps): react_jsx_runtime.JSX.Element;
/**
 * Hook to access the hotkeys context.
 * Must be used within a HotkeysProvider.
 */
declare function useHotkeysContext(): HotkeysContextValue;
/**
 * Hook to optionally access hotkeys context.
 */
declare function useMaybeHotkeysContext(): HotkeysContextValue | null;
/**
 * Hook to access the in-progress key-sequence state (pending keys, timeout, …).
 * Subscribe to this — rather than {@link useHotkeysContext} — when you render
 * the current sequence, so you re-render on keystrokes without dragging in every
 * other hotkeys consumer. Must be used within a HotkeysProvider.
 */
declare function useSequenceState(): SequenceStateValue;
/**
 * Hook to optionally access the in-progress key-sequence state.
 */
declare function useMaybeSequenceState(): SequenceStateValue | null;

interface ArrowGroupConfig {
    label: string;
    group?: string;
    /** The library registering these actions (see `ActionConfig.owner`) */
    owner?: string;
    mode?: string;
    description?: string;
    defaultModifiers: ModifierName[];
    handlers: Record<Direction, ActionHandler>;
    enabled?: boolean;
    keywords?: string[];
    /** Additional per-direction bindings (e.g., { left: ['h'], right: ['l'] }) */
    extraBindings?: Partial<Record<Direction, string[]>>;
}
/**
 * Register four directional arrow-key actions as a group.
 *
 * Creates actions `{id}-left`, `{id}-right`, `{id}-up`, `{id}-down`,
 * each bound to `{modifiers}+arrow{dir}`. The group is displayed as a
 * single compact row in ShortcutsModal.
 *
 * @example
 * ```tsx
 * useArrowGroup('nav:pan', {
 *   label: 'Pan',
 *   group: 'Camera',
 *   defaultModifiers: ['shift'],
 *   handlers: {
 *     left:  () => pan(-1, 0),
 *     right: () => pan(1, 0),
 *     up:    () => pan(0, -1),
 *     down:  () => pan(0, 1),
 *   },
 * })
 * ```
 */
declare function useArrowGroup(id: string, config: ArrowGroupConfig): void;

interface ActionPairEntry {
    /**
     * This member's own label, shown in the omnibar (e.g. "Next year"). Absent →
     * `` `${pair.label} a|b` ``. The pair's `label` labels the ShortcutsModal row.
     */
    label?: string;
    defaultBindings?: string[];
    handler: ActionHandler;
    keywords?: string[];
    enabled?: boolean;
}
interface ActionPairConfig {
    label: string;
    group?: string;
    /** The library registering these actions (see `ActionConfig.owner`) */
    owner?: string;
    mode?: string;
    description?: string;
    actions: [ActionPairEntry, ActionPairEntry];
    enabled?: boolean;
    keywords?: string[];
}
/**
 * Register two inverse actions as a pair, displayed as a single compact row
 * in ShortcutsModal.
 *
 * Creates actions `{id}-a` and `{id}-b`, each with their own bindings and
 * handler. The pair is collapsed into a single row with a `/` separator
 * between the two binding groups.
 *
 * @example
 * ```tsx
 * useActionPair('view:zoom', {
 *   label: 'Zoom in / out',
 *   group: '3D: View',
 *   actions: [
 *     { defaultBindings: ['='], handler: zoomIn },
 *     { defaultBindings: ['-'], handler: zoomOut },
 *   ],
 * })
 * ```
 */
declare function useActionPair(id: string, config: ActionPairConfig): void;

/**
 * A cursor move target: a signed delta (rows to move, e.g. `-1`, `+5`),
 * or one of the sentinels `'first'` / `'last'`.
 */
type MoveTarget = number | 'first' | 'last';
/** Internal anchor/cursor/pinned tuple. Exported for testing the pure transitions. */
interface RowSelectionState {
    /** Moving end of the active range (index into the current rows), or -1 for none. */
    cursor: number;
    /** Fixed end of the active range (index into the current rows), or -1 for none. */
    anchor: number;
    /** Keys carried over from prior selections, preserved while extending a range. */
    pinned: Set<string>;
}
interface UseRowSelectionOptions {
    /** Initial cursor/anchor index. Default `-1` (nothing selected). */
    initialCursor?: number;
    /** Called whenever the resolved selection changes. */
    onSelectionChange?: (selected: Set<string>) => void;
    /** Class applied to the cursor row by `rowProps` (default `'cursor'`). */
    cursorClassName?: string;
    /** Class applied to selected rows by `rowProps` (default `'selected'`). */
    selectedClassName?: string;
    /**
     * When the set of `key(row)` over `rows` changes (a page turn, re-sort, or
     * filter), freeze the active range into `pinned` and reset the cursor, so the
     * selection persists by identity instead of the index range silently landing
     * on whatever rows moved into those positions. Default `true`.
     *
     * To also position the cursor on the new rows (e.g. "jump to this row on
     * another page"), call `select` / `setCursor` *after* the change settles —
     * from an effect keyed on the page — not in the same update that changes
     * `rows`, which this freeze would otherwise supersede.
     */
    commitOnRowsChange?: boolean;
}
/** Props to spread onto a row element for the zero-dependency mouse layer. */
interface RowSelectionRowProps {
    className: string;
    onClick: (e: MouseEvent$1) => void;
    onMouseDown: (e: MouseEvent$1) => void;
    onMouseEnter: () => void;
    onMouseLeave: () => void;
}
interface UseRowSelectionResult<T> {
    /** Resolved selection: `pinned ∪ keys of [min(anchor,cursor)…max(anchor,cursor)]`. */
    selected: Set<string>;
    /** `selected.size`. */
    count: number;
    /** Whether a given row is currently selected. */
    isSelected: (row: T) => boolean;
    /**
     * Rows (in order) that are currently selected — only those present in `rows`.
     * Selected keys for rows not passed in (see `setKeys`) are in `selected`.
     */
    selectedRows: () => T[];
    /** Moving end of the active range (index), or -1. */
    cursor: number;
    /** Fixed end of the active range (index), or -1. */
    anchor: number;
    /** Props for the mouse layer (click / shift-click / meta-click, hover tracking). */
    rowProps: (index: number) => RowSelectionRowProps;
    /** Single-select the row at `index` (clears pinned; plain click). */
    select: (index: number) => void;
    /** Extend the active range to `index`, keeping the anchor (shift-click). */
    extendTo: (index: number) => void;
    /** Toggle the row at `index` in/out of the selection (meta/ctrl-click). */
    toggle: (index: number) => void;
    /** Move the cursor by a delta (or to first/last); `extend` keeps the anchor. */
    moveCursor: (target: MoveTarget, extend?: boolean) => void;
    /** Select every row currently passed in (e.g. ⌃A over the visible page). */
    selectPage: () => void;
    /** Freeze the resolved selection into `pinned` and drop the active range. */
    commit: () => void;
    /**
     * Select (`on = true`) or deselect (`on = false`) rows by key, whether or not
     * they're in `rows` (e.g. every row of a collapsed or paginated group). Freezes
     * the active range into `pinned` first (as `commit` does), then adds / removes
     * `keys`; the cursor and anchor drop (call `setCursor` after to restore one).
     */
    setKeys: (keys: Iterable<string>, on: boolean) => void;
    /** Place the cursor and anchor at `index`, keeping `pinned` (e.g. restore a cursor after paging). */
    setCursor: (index: number) => void;
    /** Clear the entire selection. */
    clear: () => void;
}
/** Resolve `state` against the current `rows` into a set of selected keys. Pure. */
declare function computeSelected<T>(state: RowSelectionState, rows: readonly T[], key: (row: T) => string): Set<string>;
/**
 * Headless, table-agnostic multi-row selection over an ordered list.
 *
 * Owns one small state machine — an `anchor`, a `cursor`, and a `pinned` set —
 * from which the selection is derived: `pinned ∪ [min(anchor,cursor)…max]`. It
 * ships a zero-dependency mouse layer (`rowProps`) and imperative methods that a
 * keyboard skin (see {@link useRowSelectionKeys}) or custom actions drive. The
 * hook itself imports nothing from the rest of use-kbd, so mouse-only consumers
 * pay no keyboard cost.
 *
 * `rows` is whatever slice the caller renders (e.g. the current page); indices
 * are relative to it, while the selection is tracked by stable `key(row)` so it
 * survives re-render. `pinned` keys persist even for rows not currently present.
 *
 * @example
 * ```tsx
 * const sel = useRowSelection(pageRows, r => String(r.id))
 * useRowSelectionKeys(sel) // optional keyboard layer
 * return rows.map((r, i) => <tr key={r.id} {...sel.rowProps(i)}>…</tr>)
 * ```
 */
declare function useRowSelection<T>(rows: readonly T[], key: (row: T) => string, options?: UseRowSelectionOptions): UseRowSelectionResult<T>;

/** The set of actions {@link useRowSelectionKeys} can register (id suffixes). */
type RowSelectionKeyAction = 'up' | 'down' | 'extend-up' | 'extend-down' | 'up-n' | 'down-n' | 'extend-up-n' | 'extend-down-n' | 'first' | 'last' | 'extend-first' | 'extend-last' | 'all' | 'clear';
interface UseRowSelectionKeysOptions {
    /** Whether the bindings are active (default `true`). */
    enabled?: boolean;
    /** Register the numeric-prefixed variants (`3j`, `5⇧k`, …). Default `true`. */
    numeric?: boolean;
    /** Prefix for the registered action ids (default `'select'` → `select:up`, …). */
    idPrefix?: string;
    /** Group for the move/extend actions in the ShortcutsModal (default `'Selection'`). */
    group?: string;
    /** Group for select-all / clear (defaults to `group`). */
    selectionGroup?: string;
    /** Override the label of any action. */
    labels?: Partial<Record<RowSelectionKeyAction, string>>;
    /** Override the bindings of any action, or `false` to not register it. */
    bindings?: Partial<Record<RowSelectionKeyAction, string[] | false>>;
    /** Hide the registered actions from the ShortcutsModal (still searchable). */
    hideFromModal?: boolean;
}
/**
 * Optional keyboard layer for a {@link useRowSelection} instance.
 *
 * Registers move / extend / select-all / clear actions (plus numeric-prefixed
 * variants) through `useActions`, so the bindings appear in the ShortcutsModal
 * and stay user-editable, exactly like any other use-kbd action. Delegates
 * entirely to the passed selection's methods — the mouse layer and this share
 * one state machine. Consumers that only want mouse selection simply don't call
 * this hook.
 *
 * Must be used within a `HotkeysProvider`.
 *
 * @example
 * ```tsx
 * const sel = useRowSelection(rows, r => r.id)
 * useRowSelectionKeys(sel, { group: 'Rows' })
 * ```
 */
declare function useRowSelectionKeys<T>(sel: UseRowSelectionResult<T>, options?: UseRowSelectionKeysOptions): void;

interface ActionTripletEntry {
    /**
     * This member's own label, shown in the omnibar (e.g. "Slice along X").
     * Absent → `` `${triplet.label} a|b|c` ``. The triplet's `label` labels the
     * ShortcutsModal row.
     */
    label?: string;
    defaultBindings?: string[];
    handler: ActionHandler;
    keywords?: string[];
    enabled?: boolean;
}
interface ActionTripletConfig {
    label: string;
    group?: string;
    /** The library registering these actions (see `ActionConfig.owner`) */
    owner?: string;
    mode?: string;
    description?: string;
    actions: [ActionTripletEntry, ActionTripletEntry, ActionTripletEntry];
    enabled?: boolean;
    keywords?: string[];
}
/**
 * Register three related actions as a triplet, displayed as a single compact
 * row in ShortcutsModal.
 *
 * Creates actions `{id}-a`, `{id}-b`, and `{id}-c`, each with their own
 * bindings and handler. The triplet is collapsed into a single row with `/`
 * separators between the three binding groups.
 *
 * @example
 * ```tsx
 * useActionTriplet('slice', {
 *   label: 'Slice along X / Y / Z',
 *   group: '3D: Edit',
 *   actions: [
 *     { defaultBindings: ['x'], handler: sliceX },
 *     { defaultBindings: ['y'], handler: sliceY },
 *     { defaultBindings: ['z'], handler: sliceZ },
 *   ],
 * })
 * ```
 */
declare function useActionTriplet(id: string, config: ActionTripletConfig): void;

/**
 * Register a keyboard mode (sticky shortcut scope).
 *
 * Modes create a context where short single-key bindings become active.
 * Enter a mode via a sequence (e.g., `g n`), then use short keys (`o`, `p`)
 * that only exist while the mode is active. Escape exits the mode.
 *
 * @example
 * ```tsx
 * const navMode = useMode('nav:3d', {
 *   label: '3D Navigation',
 *   color: '#4fc3f7',
 *   defaultBindings: ['g n'],
 * })
 *
 * useAction('nav:orbit', {
 *   label: 'Orbit',
 *   mode: 'nav:3d',
 *   defaultBindings: ['o'],
 *   handler: () => setNavType('orbit'),
 * })
 * ```
 */
declare function useMode(id: string, config: ModeConfig): ModeState;

/**
 * Register an omnibar endpoint for dynamic search results.
 *
 * Supports both async (remote API) and sync (in-memory) endpoints:
 * - Use `fetch` for async operations that need AbortSignal support
 * - Use `filter` for sync in-memory filtering (skips debouncing for instant results)
 *
 * Endpoints are automatically unregistered when the component unmounts,
 * making this ideal for colocating search providers with their data context.
 *
 * @example Async endpoint (remote API)
 * ```tsx
 * useOmnibarEndpoint('users', {
 *   fetch: async (query, signal, pagination) => {
 *     const res = await fetch(`/api/users?q=${query}`, { signal })
 *     const { users, total } = await res.json()
 *     return {
 *       entries: users.map(u => ({
 *         id: `user:${u.id}`,
 *         label: u.name,
 *         handler: () => navigate(`/users/${u.id}`),
 *       })),
 *       total,
 *       hasMore: pagination.offset + users.length < total,
 *     }
 *   },
 *   group: 'Users',
 * })
 * ```
 *
 * @example Sync endpoint (in-memory filtering)
 * ```tsx
 * useOmnibarEndpoint('stations', {
 *   filter: (query, pagination) => {
 *     const matches = stations.filter(s => s.name.includes(query))
 *     return {
 *       entries: matches.slice(pagination.offset, pagination.offset + pagination.limit)
 *         .map(s => ({ id: s.id, label: s.name, handler: () => select(s) })),
 *       total: matches.length,
 *       hasMore: pagination.offset + pagination.limit < matches.length,
 *     }
 *   },
 *   group: 'Stations',
 *   minQueryLength: 0,
 * })
 * ```
 */
declare function useOmnibarEndpoint(id: string, config: OmnibarEndpointConfig): void;

/**
 * Hook to record a keyboard shortcut (single key or sequence) from user input.
 *
 * Recording behavior:
 * - Each key press (after modifiers released) adds to the sequence
 * - Enter key submits the current sequence
 * - Timeout submits the current sequence (configurable)
 * - Escape cancels recording
 *
 * @example
 * ```tsx
 * function KeybindingEditor() {
 *   const { isRecording, startRecording, sequence, display, pendingKeys, activeKeys } = useRecordHotkey({
 *     onCapture: (sequence, display) => {
 *       console.log('Captured:', display.display) // "2 W" or "⌘K"
 *       saveKeybinding(display.id) // "2 w" or "meta+k"
 *     },
 *     sequenceTimeout: 800, // custom timeout
 *   })
 *
 *   return (
 *     <button onClick={() => startRecording()}>
 *       {isRecording
 *         ? (pendingKeys.length > 0
 *             ? formatCombination(pendingKeys).display + '...'
 *             : 'Press keys...')
 *         : (display?.display ?? 'Click to set')}
 *     </button>
 *   )
 * }
 * ```
 */
declare function useRecordHotkey(options?: RecordHotkeyOptions): RecordHotkeyResult;

interface PendingAction {
    id: string;
    label: string;
}
interface UseParamEntryOptions {
    /** Called when parameter is submitted */
    onSubmit: (actionId: string, captures: number[]) => void;
    /** Called when parameter entry is cancelled */
    onCancel?: () => void;
}
interface UseParamEntryReturn {
    /** Currently pending action awaiting parameter, or null */
    pendingAction: PendingAction | null;
    /** Current parameter value */
    paramValue: string;
    /** Set the parameter value */
    setParamValue: (value: string) => void;
    /** Ref for the parameter input element */
    paramInputRef: React.RefObject<HTMLInputElement>;
    /** Start parameter entry for an action */
    startParamEntry: (action: PendingAction) => void;
    /** Submit the current parameter value */
    submitParam: () => void;
    /** Cancel parameter entry */
    cancelParam: () => void;
    /** Keyboard handler for the parameter input */
    handleParamKeyDown: (e: KeyboardEvent$1<HTMLInputElement>) => void;
    /** Whether currently in parameter entry mode */
    isEnteringParam: boolean;
}
/**
 * Hook for managing parameter entry state for actions with digit placeholders.
 *
 * @example
 * ```tsx
 * const paramEntry = useParamEntry({
 *   onSubmit: (actionId, captures) => executeAction(actionId, captures),
 *   onCancel: () => inputRef.current?.focus(),
 * })
 *
 * // Start param entry when selecting an action with digit placeholder
 * if (hasDigitPlaceholder(keySeq)) {
 *   paramEntry.startParamEntry({ id: 'nav:down-n', label: 'Down N rows' })
 * }
 *
 * // Render param input
 * {paramEntry.isEnteringParam && (
 *   <input
 *     ref={paramEntry.paramInputRef}
 *     value={paramEntry.paramValue}
 *     onChange={e => paramEntry.setParamValue(e.target.value)}
 *     onKeyDown={paramEntry.handleParamKeyDown}
 *   />
 * )}
 * ```
 */
declare function useParamEntry({ onSubmit, onCancel, }: UseParamEntryOptions): UseParamEntryReturn;

/**
 * Subscribe to every change of `location.href`: navigations, back/forward,
 * hash changes, and `history.pushState` / `replaceState` writes that no router
 * sees (e.g. use-prms' query writes). Uses the Navigation API's
 * `currententrychange` where available; elsewhere it wraps `pushState` /
 * `replaceState` (once, app-wide) and listens for `popstate` and `hashchange`.
 * Returns an unsubscribe function.
 */
declare function subscribeLocation(onChange: () => void): () => void;
/**
 * The current `location.href`, re-rendering when it changes (see
 * `subscribeLocation`). Pass `subscribe` to use the app's own change signal
 * instead (e.g. a query-param store's); it must be stable across renders.
 * Returns `''` during server rendering.
 */
declare function useLocationHref(subscribe?: (onChange: () => void) => () => void): string;

/** An app's production and development hosts (hostnames, no scheme or port). */
interface HostPair {
    /** e.g. `"380nwk.org"` */
    prod: string;
    /** e.g. `"dev.380nwk.org"` */
    dev: string;
    /**
     * Hosts that count as dev besides `dev` (local servers), so their toggle goes
     * to prod: exact hostnames, or a predicate. Default: `isLocalHost`. Pass `[]`
     * to send local servers to dev instead.
     */
    local?: readonly string[] | ((hostname: string) => boolean);
}
/**
 * Hosts of local servers: names without a dot (`localhost`, a LAN or tailnet
 * machine like `m3`), `*.localhost`, `[::1]`, and loopback or private IPv4
 * addresses.
 */
declare function isLocalHost(hostname: string): boolean;
/** Whether `hostname` is `hosts.dev` or one of its `local` hosts. */
declare function isDevHost(hostname: string, hosts: HostPair): boolean;
/**
 * The same page on the other host: from the dev host or a local server to
 * prod, from anywhere else to dev. Path, query and hash carry over; the scheme
 * becomes `https:`, and any port is dropped.
 */
declare function otherHostUrl(href: string, hosts: HostPair): string;
/**
 * A URL as a short label: host, path, query and hash, without the scheme or a
 * bare `/`, cut from the middle (keeping the host and the tail) past `max`
 * characters.
 */
declare function urlLabel(href: string, max?: number): string;
/** Keywords every host toggle is found by, besides both hostnames. */
declare const HOST_TOGGLE_KEYWORDS: string[];
interface HostToggleOptions {
    /** Action id (default `"host:toggle"`) */
    id?: string;
    /** Default `"Pages"` */
    group?: string;
    /** Default `["g d"]` */
    bindings?: string[];
    /** The hosts' names in the label (default `"prod"` / `"dev"`): "This page on <name>: <url>" */
    labels?: {
        prod?: string;
        dev?: string;
    };
    /** Added to `HOST_TOGGLE_KEYWORDS` and both hostnames */
    keywords?: string[];
    /** Maximum label length; the target URL is cut from the middle to fit (default 54) */
    labelMax?: number;
    /**
     * The app's own signal for URL changes, if `useLocationHref`'s default
     * (`subscribeLocation`) misses some; must be stable across renders.
     */
    subscribe?: (onChange: () => void) => () => void;
}
/**
 * Register "This page on prod" / "This page on dev" (`g d`): the current page
 * on the other host of `hosts` (see `otherHostUrl`). Its label shows where it
 * goes and follows the URL, including `history.replaceState` writes. It has an
 * `href`, so ⌘↵ in the omnibar opens it in a new tab. Searchable by host,
 * environment and deployment terms (`HOST_TOGGLE_KEYWORDS`) and both hostnames.
 *
 * `hosts` null or undefined registers nothing (e.g. a deployment with no dev
 * host configured).
 *
 * @example
 * ```tsx
 * useHostToggle({ prod: '380nwk.org', dev: 'dev.380nwk.org' }, { group: 'Environment' })
 * ```
 */
declare function useHostToggle(hosts: HostPair | null | undefined, options?: HostToggleOptions): void;
interface HostToggleProps extends HostToggleOptions {
    hosts: HostPair | null | undefined;
}
/** `useHostToggle` as a component, for apps that register chrome as components. */
declare function HostToggle({ hosts, ...options }: HostToggleProps): null;

interface KbdProps {
    /** Action ID to display binding(s) for */
    action: string;
    /** Separator between multiple bindings (default: " / ") */
    separator?: string;
    /** Show all bindings instead of just the first (default: false, shows only first) */
    all?: boolean;
    /** Fallback content when no bindings exist */
    fallback?: React.ReactNode;
    /** Additional className */
    className?: string;
    /** Make the kbd clickable to trigger the action */
    clickable?: boolean;
}
/**
 * Display the current binding(s) for an action (clickable by default).
 *
 * Automatically updates when users customize their bindings.
 * Uses SVG icons for modifiers (⌘, ⌥, ⇧, ⌃) and special keys (arrows, enter, etc.)
 *
 * @example
 * ```tsx
 * // Clickable kbd that triggers the action (default)
 * <p>Press <Kbd action="help" /> to see shortcuts</p>
 *
 * // Non-clickable for pure display (use Key alias or clickable={false})
 * <p>Navigate with <Key action="next" /> to go to next item</p>
 *
 * // Show all bindings (not just the first)
 * <p>Navigate with <Kbd action="next" all separator=" or " /></p>
 *
 * // With fallback when no binding exists
 * <Kbd action="customAction" fallback="(unbound)" />
 * ```
 */
declare function Kbd({ action, separator, all, fallback, className, clickable, }: KbdProps): react_jsx_runtime.JSX.Element | null;
/**
 * Non-clickable variant of Kbd for pure display/documentation purposes.
 * Alias for `<Kbd clickable={false} ... />`
 */
declare function Key(props: Omit<KbdProps, 'clickable'>): react_jsx_runtime.JSX.Element;
/**
 * Display all bindings for an action (shows multiple if they exist).
 * Alias for `<Kbd all ... />`
 *
 * @example
 * ```tsx
 * <p>Navigate with <Kbds action="next" separator=" or " /></p>
 * ```
 */
declare function Kbds(props: Omit<KbdProps, 'all'>): react_jsx_runtime.JSX.Element;
type BuiltinKbdProps = Omit<KbdProps, 'action'>;
/**
 * Kbd for the ShortcutsModal trigger (default: `?`).
 * @example <KbdModal /> // Shows "?" or user's custom binding
 */
declare function KbdModal(props: BuiltinKbdProps): react_jsx_runtime.JSX.Element;
/**
 * Kbd for the Omnibar trigger (default: `⌘K`).
 * @example <KbdOmnibar /> // Shows "⌘K" or user's custom binding
 */
declare function KbdOmnibar(props: BuiltinKbdProps): react_jsx_runtime.JSX.Element;
/**
 * Kbd for the LookupModal trigger (default: `⌘⇧K`).
 * @example <KbdLookup /> // Shows "⌘⇧K" or user's custom binding
 */
declare function KbdLookup(props: BuiltinKbdProps): react_jsx_runtime.JSX.Element;

interface LookupModalProps {
    /**
     * Default keybinding to open lookup modal (default: 'meta+shift+k').
     * Users can override this in the shortcuts modal.
     * Set to empty string to disable.
     */
    defaultBinding?: string;
}
/**
 * Modal for browsing and looking up keyboard shortcuts by typing key sequences.
 *
 * Unlike SequenceModal (which auto-executes when a complete sequence is entered),
 * LookupModal lets you browse all available shortcuts and select one to execute.
 *
 * - Press keys to filter to matching sequences
 * - Use arrow keys to navigate results
 * - Press Enter to execute selected action
 * - Press Escape to close or clear filter
 * - Press Backspace to remove last key from filter
 */
declare function LookupModal({ defaultBinding }?: LookupModalProps): react_jsx_runtime.JSX.Element | null;

type ModeIndicatorPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
interface ModeIndicatorProps {
    /** Position on screen (default: 'bottom-right') */
    position?: ModeIndicatorPosition;
    /** Additional CSS class */
    className?: string;
}
/**
 * Optional UI component that shows the currently active mode as a fixed pill.
 *
 * Displays the mode label with its accent color and a dismiss button.
 * Automatically hides when no mode is active.
 *
 * @example
 * ```tsx
 * <HotkeysProvider>
 *   <App />
 *   <ModeIndicator position="bottom-right" />
 * </HotkeysProvider>
 * ```
 */
declare function ModeIndicator({ position, className, }: ModeIndicatorProps): react_jsx_runtime.JSX.Element | null;

/**
 * @deprecated Use {@link SpeedDialProps} from `SpeedDial` instead.
 */
interface MobileFABProps {
    /**
     * Which modal to open when tapped.
     * - 'omnibar': Opens the command palette (default)
     * - 'lookup': Opens the key lookup modal
     */
    target?: 'omnibar' | 'lookup';
    /**
     * Whether to show the FAB.
     * - 'auto': Show on mobile/touch devices only (default)
     * - 'always': Always show
     * - 'never': Never show (useful for conditional rendering)
     */
    visibility?: 'auto' | 'always' | 'never';
    /**
     * Hide the FAB while scrolling (default: true)
     */
    hideOnScroll?: boolean;
    /**
     * Delay in ms before showing FAB after scroll stops (default: 800)
     */
    scrollIdleDelay?: number;
    /** Custom CSS class for the FAB button */
    className?: string;
    /** Accessible label for the button */
    ariaLabel?: string;
    /** Custom icon (defaults to search icon) */
    icon?: React.ReactNode;
}
/**
 * @deprecated Use `SpeedDial` instead, which supports expandable secondary actions,
 * hover-peek + click-to-pin, and cross-device support.
 *
 * Floating Action Button for triggering omnibar/lookup on mobile devices.
 *
 * On mobile, keyboard shortcuts aren't available, but users can still benefit
 * from the omnibar's fuzzy search to discover and execute actions quickly.
 *
 * By default, the FAB only appears on mobile/touch devices (viewport < 640px
 * or no hover capability). Set `visibility="always"` to show it everywhere.
 *
 * The FAB hides while scrolling and reappears after the user stops scrolling.
 *
 * @example
 * ```tsx
 * // Basic usage - shows on mobile, opens omnibar
 * <MobileFAB />
 *
 * // Open lookup modal instead
 * <MobileFAB target="lookup" />
 *
 * // Always visible (desktop + mobile)
 * <MobileFAB visibility="always" />
 *
 * // Disable hide-on-scroll
 * <MobileFAB hideOnScroll={false} />
 * ```
 */
declare function MobileFAB({ target, visibility, hideOnScroll, scrollIdleDelay, className, ariaLabel, icon, }: MobileFABProps): react_jsx_runtime.JSX.Element | null;

interface SpeedDialTooltipProps {
    /** Tooltip text */
    title: string;
    /** The anchor element to position relative to */
    anchor: HTMLElement;
}
interface SpeedDialAction {
    /** Unique key for React rendering */
    key: string;
    /** Accessible label */
    label: string;
    /** Icon element */
    icon: React.ReactNode;
    /** Click handler (for button actions) */
    onClick?: () => void;
    /** Link href (renders as <a> instead of <button>) */
    href?: string;
    /** Open link in new tab (defaults to true for links) */
    external?: boolean;
}
interface SpeedDialProps {
    /** Extra actions rendered above the built-in shortcuts action */
    actions?: SpeedDialAction[];
    /** Whether to show the built-in "Shortcuts" action that opens the omnibar (default: true) */
    showShortcuts?: boolean;
    /** Position offset from viewport edges */
    position?: {
        top?: number;
        bottom?: number;
        left?: number;
        right?: number;
    };
    /** Duration in ms for long-press to toggle sticky (default: 400) */
    longPressDuration?: number;
    /** Custom icon for the primary button (defaults to SearchIcon) */
    primaryIcon?: React.ReactNode;
    /** Accessible label for the primary button */
    ariaLabel?: string;
    /** Custom CSS class for the container */
    className?: string;
    /**
     * How to display the expand/collapse chevron:
     * - 'separate' (default): standalone button above the primary button
     * - 'badge': small overlapping badge on the primary button's top edge
     * - 'none': no chevron; expand via hover/long-press only
     */
    chevronMode?: 'separate' | 'badge' | 'none';
    /** Custom tooltip renderer for action buttons.
     *  Renders a positioned overlay anchored to the hovered button.
     *  Recommended placement: opposite the SD's viewport edge (typically 'left').
     *  use-kbd manages hover detection internally. It mounts once per hovered
     *  button: moving straight from one button into the next mounts a fresh
     *  renderer with the new `anchor`, so a renderer may keep its first one
     *  (as `@floating-ui/react`'s `useFloating({ elements: { reference } })`
     *  does). */
    TooltipRenderer?: ComponentType<SpeedDialTooltipProps>;
}
declare function SpeedDial({ actions, showShortcuts, position, longPressDuration, primaryIcon, ariaLabel, className, chevronMode, TooltipRenderer, }: SpeedDialProps): react_jsx_runtime.JSX.Element | null;

interface SearchTriggerProps {
    /**
     * Which modal to open when clicked.
     * - 'omnibar': Opens the command palette (default)
     * - 'lookup': Opens the key lookup modal
     */
    target?: 'omnibar' | 'lookup';
    /** Custom CSS class */
    className?: string;
    /** Accessible label for the button */
    ariaLabel?: string;
    /** Custom children (defaults to search icon) */
    children?: React.ReactNode;
}
/**
 * Search icon SVG
 */
declare function SearchIcon({ className }: {
    className?: string;
}): react_jsx_runtime.JSX.Element;
/**
 * A simple button to trigger the omnibar or lookup modal.
 *
 * Use this to integrate search into your existing UI (FABs, menus, toolbars).
 * For a standalone floating action button, use `SpeedDial` instead.
 *
 * @example
 * ```tsx
 * // In a custom FAB or menu
 * <SearchTrigger className="my-menu-item" />
 *
 * // Open lookup instead of omnibar
 * <SearchTrigger target="lookup" />
 *
 * // Custom content
 * <SearchTrigger>
 *   <MyCustomIcon /> Search
 * </SearchTrigger>
 * ```
 */
declare function SearchTrigger({ target, className, ariaLabel, children, }: SearchTriggerProps): react_jsx_runtime.JSX.Element | null;

/**
 * Render `text` with its matched `ranges` wrapped in `<mark>` (class
 * `kbd-omnibar-match`), e.g. a result's `labelMatches`, or a `FieldMatch`.
 */
declare function Highlight({ text, ranges, className }: {
    text: string;
    ranges?: Array<[number, number]>;
    className?: string;
}): react_jsx_runtime.JSX.Element;
/** Fields whose matches the default rows explain with a snippet line. */
declare const SNIPPET_FIELDS: MatchField[];
/**
 * The match a result row should explain: its best match, when that isn't in
 * the label (a label match is already visible, highlighted) and is in one of
 * `fields`.
 */
declare function contextMatch(matches: FieldMatch[], fields?: MatchField[]): FieldMatch | undefined;
/**
 * The default row's second line: a highlighted snippet of the field that
 * matched, when the label didn't (e.g. "…net of **credits** was $41k…").
 */
declare function ResultSnippet({ matches, fields, radius }: {
    matches: FieldMatch[];
    fields?: MatchField[];
    radius?: number;
}): react_jsx_runtime.JSX.Element | null;
/**
 * An endpoint entry's `snippet` as a list, each with ranges: its own, or else where the query's words start words
 * (`termRanges`).
 */
declare function entrySnippets(s: OmnibarEntrySnippet | undefined, query: string): Array<OmnibarSnippet & {
    ranges: Array<[number, number]>;
}>;
/**
 * An endpoint result's default details line: the first of its entry's `snippet`s, cut to a window around the match
 * and highlighted (up to 2 lines).
 */
declare function EntrySnippet({ snippet: s, query, radius }: {
    snippet: OmnibarEntrySnippet | undefined;
    query: string;
    radius?: number;
}): react_jsx_runtime.JSX.Element | null;
interface ResultContextHit {
    text: string;
    ranges?: Array<[number, number]>;
    heading?: ReactNode;
}
/**
 * Several hits, each a highlighted window under an optional heading, e.g. the sections of a page that matched (an
 * entry's `snippet` list, via `entrySnippets`). For `renderRemoteDetails` / `renderDetails`, or a preview pane.
 */
declare function ResultContext({ hits, max, radius }: {
    hits: ResultContextHit[];
    /** Most hits to show (default 3) */
    max?: number;
    /** Characters of context each side of a hit's match (default 60) */
    radius?: number;
}): react_jsx_runtime.JSX.Element | null;
/**
 * Render a key binding with modifier icons and digit placeholders
 */
declare function BindingBadge({ binding }: {
    binding: string;
}): react_jsx_runtime.JSX.Element;
/**
 * A preview of the selected result, for `<Omnibar renderPreview>`: its title, group, URL, description, an action's
 * bindings, and its hits with more context than a row has room for (an entry's `snippet`s, under their headings, or
 * an action's matching text).
 *
 * @example
 * ```tsx
 * <Omnibar renderPreview={(selected, { query }) => <ResultPreview selected={selected} query={query} />} />
 * ```
 */
declare function ResultPreview({ selected, query, max, radius }: {
    selected: OmnibarSelection;
    query: string;
    /** Most hits to show (default 5) */
    max?: number;
    /** Characters of context each side of a hit's match (default 160) */
    radius?: number;
}): react_jsx_runtime.JSX.Element;

/**
 * Modal that appears during multi-key sequence input (e.g., `g t` for "go to table").
 *
 * When a user presses a key that starts a sequence, this modal appears showing:
 * - The keys pressed so far
 * - Available completions (what keys can come next)
 * - A timeout indicator (only shown when exactly one completion exists)
 *
 * Features:
 * - Arrow keys navigate between completions (cancels auto-timeout)
 * - Enter executes the selected completion (even for digit patterns - handler gets undefined captures)
 * - Escape cancels the sequence
 *
 * Unlike LookupModal (which requires explicit activation and lets you browse/search),
 * SequenceModal appears automatically when you start typing a sequence.
 *
 * @example
 * ```tsx
 * // Include in your app (no props needed - uses HotkeysContext)
 * <HotkeysProvider>
 *   <App />
 *   <SequenceModal />
 * </HotkeysProvider>
 * ```
 */
declare function SequenceModal(): react_jsx_runtime.JSX.Element | null;

interface ModifierIconProps extends SVGProps<SVGSVGElement> {
    className?: string;
    style?: CSSProperties;
}
/** Command/Meta key icon (⌘) */
declare const Command: react.ForwardRefExoticComponent<Omit<ModifierIconProps, "ref"> & react.RefAttributes<SVGSVGElement>>;
/** Control key icon (^) - chevron/caret */
declare const Ctrl: react.ForwardRefExoticComponent<Omit<ModifierIconProps, "ref"> & react.RefAttributes<SVGSVGElement>>;
/** Shift key icon (⇧) - hollow arrow */
declare const Shift: react.ForwardRefExoticComponent<Omit<ModifierIconProps, "ref"> & react.RefAttributes<SVGSVGElement>>;
/** Option key icon (⌥) - macOS style */
declare const Option: react.ForwardRefExoticComponent<Omit<ModifierIconProps, "ref"> & react.RefAttributes<SVGSVGElement>>;
/** Alt key icon (⎇) - Windows style, though "Alt" text is more common on Windows */
declare const Alt: react.ForwardRefExoticComponent<Omit<ModifierIconProps, "ref"> & react.RefAttributes<SVGSVGElement>>;
type ModifierType = 'meta' | 'ctrl' | 'shift' | 'alt' | 'opt';
/** Get the appropriate icon component for a modifier key */
declare function getModifierIcon(modifier: ModifierType): typeof Command;
/** Render a modifier icon by name */
declare const ModifierIcon: react.ForwardRefExoticComponent<Omit<ModifierIconProps & {
    modifier: ModifierType;
}, "ref"> & react.RefAttributes<SVGSVGElement>>;

/**
 * Default timeout for key sequences (no timeout).
 * Set to a finite number (ms) to auto-submit sequences after that duration.
 */
declare const DEFAULT_SEQUENCE_TIMEOUT: number;
/**
 * Reserved action IDs for built-in UI components.
 * These are registered automatically by their respective components.
 */
declare const ACTION_MODAL = "__hotkeys:modal";
declare const ACTION_OMNIBAR = "__hotkeys:omnibar";
declare const ACTION_LOOKUP = "__hotkeys:lookup";
/** "URL parameters": registered by `HotkeysProvider` when use-prms' reflection handle is loaded */
declare const ACTION_URL_PARAMS = "__hotkeys:url-params";
/**
 * Default group name for built-in actions (shortcuts modal, omnibar, lookup).
 * Override via `builtinGroup` in HotkeysConfig.
 */
declare const DEFAULT_BUILTIN_GROUP = "Meta";
/**
 * Prefix for mode activation actions.
 * Mode activation actions are registered with ID `__mode:{modeId}`.
 */
declare const ACTION_MODE_PREFIX = "__mode:";

export { ACTION_LOOKUP, ACTION_MODAL, ACTION_MODE_PREFIX, ACTION_OMNIBAR, ACTION_URL_PARAMS, type ActionConfig, type ActionDefinition, type ActionHandler, type ActionHref, type ActionPairConfig, type ActionPairEntry, type ActionPairMeta, type ActionPairShortcut, type ActionPatch, type ActionPatches, type ActionRegistry, type ActionSearchResult, type ActionShortcut, type ActionTripletConfig, type ActionTripletEntry, type ActionTripletMeta, type ActionTripletShortcut, ActionsRegistryContext, type ActionsRegistryValue, Alt, type ArrowGroupConfig, type ArrowGroupShortcut, ArrowsDouble, ArrowsDpad, ArrowsMove, Backspace, BindingBadge, type BindingInfo, type BindingsExport, Command, Ctrl, DEFAULT_BUILTIN_GROUP, DEFAULT_SEQUENCE_TIMEOUT, DIGITS_PLACEHOLDER, DIGIT_PLACEHOLDER, type Direction, Down, type EndpointPagination, type EndpointPaginationInfo, type EndpointPaginationMode, type EndpointQueryResult, type EndpointResponse, type EndpointSortMode, Enter, EntrySnippet, FLOAT_PLACEHOLDER, type FieldMatch, type FuzzyMatchResult, type GroupRenderer, type GroupRendererProps, HOST_TOGGLE_KEYWORDS, type HandlerMap, Highlight, type HostPair, HostToggle, type HostToggleOptions, type HostToggleProps, type HotkeyHandler, type HotkeyMap, type HotkeySequence, type HotkeysConfig, type HotkeysContextValue, HotkeysProvider, type HotkeysProviderProps, Kbd, KbdLookup, KbdModal, KbdOmnibar, type KbdProps, Kbds, Key, type KeyCombination, type KeyCombinationDisplay, type KeyConflict, type KeyIconProps, type KeyIconType, type KeySeq, KeybindingEditor, type KeybindingEditorProps, type KeybindingEditorRenderProps, Left, LookupModal, type MatchField, MobileFAB, type MobileFABProps, type ModeConfig, type ModeCustomizations, ModeIndicator, type ModeIndicatorPosition, type ModeIndicatorProps, type ModeState, ModesRegistryContext, type ModesRegistryValue, ModifierIcon, type ModifierIconProps, type ModifierName, type ModifierType, type Modifiers, type MoveTarget, Omnibar, type OmnibarActionEntry, type OmnibarEndpointAsyncConfig, type OmnibarEndpointConfig, type OmnibarEndpointConfigBase, type OmnibarEndpointSyncConfig, OmnibarEndpointsRegistryContext, type OmnibarEndpointsRegistryValue, type OmnibarEntry, type OmnibarEntryBase, type OmnibarEntrySnippet, type OmnibarExecutionEvent, type OmnibarLinkEntry, type OmnibarPreviewState, type OmnibarProps, type OmnibarRenderProps, type OmnibarResultRenderState, type OmnibarSelection, type OmnibarSnippet, Option, type PendingAction, type RecordHotkeyOptions, type RecordHotkeyResult, type RegisteredAction, type RegisteredEndpoint, type RegisteredMode, type RemoteOmnibarResult, ResultContext, type ResultContextHit, ResultPreview, ResultSnippet, Right, type RowSelectionKeyAction, type RowSelectionRowProps, type RowSelectionState, SNIPPET_FIELDS, SearchIcon, SearchTrigger, type SearchTriggerProps, type SeqElem, type SeqElemState, type SeqMatchState, type SequenceCompletion, SequenceModal, type SequenceStateValue, Shift, type ShortcutEntry, type ShortcutGroup, ShortcutsModal, type ShortcutsModalProps, type ShortcutsModalRenderProps, type Snippet, type SnippetOptions, SpeedDial, type SpeedDialAction, type SpeedDialProps, type SpeedDialTooltipProps, type TooltipComponent, type TooltipProps, type TwoColumnConfig, type TwoColumnRow, Up, type UseActionsRegistryOptions, type UseEditableHotkeysOptions, type UseEditableHotkeysResult, type UseHotkeysOptions, type UseHotkeysResult, type UseOmnibarOptions, type UseOmnibarResult, type UseParamEntryOptions, type UseParamEntryReturn, type UseRowSelectionKeysOptions, type UseRowSelectionOptions, type UseRowSelectionResult, type UserModeConfig, bindingHasPlaceholders, bindingsCollide, computeSelected, contextMatch, countPlaceholders, createTwoColumnRenderer, entrySnippets, extractCaptures, findConflicts, formatBinding, formatCombination, formatKeyForDisplay, formatKeySeq, fuzzyMatch, getActionBindings, getConflictsArray, getKeyIcon, getModifierIcon, getSequenceCompletions, hasAnyPlaceholderBindings, hasConflicts, hasDigitPlaceholders, hotkeySequenceToKeySeq, isDevHost, isDigitPlaceholder, isLocalHost, isMac, isModifierKey, isPlaceholderSentinel, isSequence, isShiftedSymbol, keySeqToHotkeySequence, markedSnippet, normalizeKey, otherHostUrl, parseHotkeyString, parseKeySeq, parseQueryNumbers, searchActions, snippet, strictMatch, subscribeLocation, termRanges, urlLabel, useAction, useActionPair, useActionTriplet, useActions, useActionsRegistry, useArrowGroup, useEditableHotkeys, useHostToggle, useHotkeys, useHotkeysContext, useLocationHref, useMaybeHotkeysContext, useMaybeSequenceState, useMode, useModesRegistry, useOmnibar, useOmnibarEndpoint, useOmnibarEndpointsRegistry, useParamEntry, useRecordHotkey, useRowSelection, useRowSelectionKeys, useSequenceState };
