// Types
export type {
  ActionDefinition,
  ActionHref,
  ActionPairMeta,
  ActionRegistry,
  ActionSearchResult,
  FieldMatch,
  MatchField,
  MatchTier,
  ActionTripletMeta,
  BindingsExport,
  EndpointPagination,
  EndpointPaginationMode,
  EndpointSortMode,
  EndpointResponse,
  HotkeySequence,
  KeyCombination,
  KeyCombinationDisplay,
  KeySeq,
  ModeConfig,
  ModeCustomizations,
  ModeState,
  Modifiers,
  OmnibarActionEntry,
  OmnibarEndpointAsyncConfig,
  OmnibarEndpointConfig,
  OmnibarEndpointConfigBase,
  OmnibarEndpointSyncConfig,
  OmnibarEntry,
  OmnibarEntryBase,
  OmnibarEntrySnippet,
  OmnibarSnippet,
  OmnibarLinkEntry,
  RecordHotkeyOptions,
  RecordHotkeyResult,
  RegisteredMode,
  SeqElem,
  UserModeConfig,
  SeqElemState,
  SeqMatchState,
  SequenceCompletion,
  Direction,
  ModifierName,
} from './types'

// Sequence type utilities
export { countPlaceholders, extractCaptures, isDigitPlaceholder } from './types'

export type { HandlerMap, HotkeyHandler, HotkeyMap, UseHotkeysOptions, UseHotkeysResult } from './useHotkeys'
export type { UseEditableHotkeysOptions, UseEditableHotkeysResult } from './useEditableHotkeys'
export type { EndpointPaginationInfo, OmnibarSelection, RemoteOmnibarResult, UseOmnibarOptions, UseOmnibarResult } from './useOmnibar'
export type {
  BindingInfo,
  KeybindingEditorProps,
  KeybindingEditorRenderProps,
} from './KeybindingEditor'
export type { ActionPairShortcut, ActionShortcut, ActionTripletShortcut, ArrowGroupShortcut, GroupRenderer, GroupRendererProps, ShortcutEntry, ShortcutGroup, ShortcutsModalProps, ShortcutsModalRenderProps, TooltipComponent, TooltipProps } from './ShortcutsModal'
export type { TwoColumnConfig, TwoColumnRow } from './TwoColumnRenderer'
export { createTwoColumnRenderer } from './TwoColumnRenderer'
export type { OmnibarPreviewState, OmnibarProps, OmnibarRenderProps, OmnibarResultRenderState } from './Omnibar'
export type { LookupModalProps } from './LookupModal'

// HotkeysProvider (high-level integration with dynamic action registration)
export type { HotkeysConfig, HotkeysContextValue, HotkeysProviderProps, ModalPreload, SequenceStateValue } from './HotkeysProvider'
export { HotkeysProvider, useHotkeysContext, useMaybeHotkeysContext, useSequenceState, useMaybeSequenceState } from './HotkeysProvider'

// Action registration
export type { ActionConfig, ActionHandler } from './useAction'
export { useAction, useActions } from './useAction'
export type { ArrowGroupConfig } from './useArrowGroup'
export { useArrowGroup } from './useArrowGroup'
export type { ActionPairConfig, ActionPairEntry } from './useActionPair'
export { useActionPair } from './useActionPair'
export type {
  MoveTarget,
  RowSelectionState,
  RowSelectionRowProps,
  UseRowSelectionOptions,
  UseRowSelectionResult,
} from './useRowSelection'
export { computeSelected, useRowSelection } from './useRowSelection'
export type { RowSelectionKeyAction, UseRowSelectionKeysOptions } from './useRowSelectionKeys'
export { useRowSelectionKeys } from './useRowSelectionKeys'
export type { ActionTripletConfig, ActionTripletEntry } from './useActionTriplet'
export { useActionTriplet } from './useActionTriplet'
export type { ActionPatch, ActionPatches, ActionsRegistryValue, RegisteredAction, UseActionsRegistryOptions } from './ActionsRegistry'
export { ActionsRegistryContext, useActionsRegistry } from './ActionsRegistry'

// Mode registration
export { useMode } from './useMode'
export type { ModesRegistryValue } from './ModesRegistry'
export { ModesRegistryContext, useModesRegistry } from './ModesRegistry'

// Omnibar endpoint registration
export type { EndpointQueryResult, OmnibarEndpointsRegistryValue, RegisteredEndpoint } from './OmnibarEndpointsRegistry'
export { OmnibarEndpointsRegistryContext, useOmnibarEndpointsRegistry } from './OmnibarEndpointsRegistry'
export { useOmnibarEndpoint } from './useOmnibarEndpoint'

// Hooks
export { useHotkeys } from './useHotkeys'
export { useRecordHotkey } from './useRecordHotkey'
export { useEditableHotkeys } from './useEditableHotkeys'
export { useOmnibar } from './useOmnibar'
export type { OmnibarExecutionEvent } from './omnibarNavigation'
export { useParamEntry } from './useParamEntry'
export type { PendingAction, UseParamEntryOptions, UseParamEntryReturn } from './useParamEntry'
export { subscribeLocation, useLocationHref } from './useLocationHref'

// Built-in actions
export type { HostPair, HostToggleOptions, HostToggleProps } from './hostToggle'
export { HOST_TOGGLE_KEYWORDS, HostToggle, isDevHost, isLocalHost, otherHostUrl, urlLabel, useHostToggle } from './hostToggle'

// Components
export { Kbd, Kbds, Key, KbdModal, KbdOmnibar, KbdLookup } from './Kbd'
export type { KbdProps } from './Kbd'
export { KeybindingEditor } from './KeybindingEditor'
export { LookupModal, Omnibar, ShortcutsModal } from './lazyModals'
export { ModeIndicator } from './ModeIndicator'
export type { ModeIndicatorPosition, ModeIndicatorProps } from './ModeIndicator'
export { MobileFAB } from './MobileFAB'
export type { MobileFABProps } from './MobileFAB'
export { SpeedDial } from './SpeedDial'
export type { SpeedDialAction, SpeedDialProps } from './SpeedDial'
export { SpeedDialCore } from './SpeedDialCore'
export type { SpeedDialCoreAction, SpeedDialCoreProps, SpeedDialOpenReason, SpeedDialPrimary, SpeedDialTabHandle, SpeedDialTooltipProps } from './SpeedDialCore'
export { SPEED_DIAL_AVOID_ATTR, useSpeedDialAvoid, useSpeedDialHidden } from './speedDialAvoid'
export { useSpeedDialActions } from './speedDialActions'
export type { SpeedDialAvoid, SpeedDialAvoidPolicy, SpeedDialCorner } from './speedDialAvoid'
export { SearchTrigger, SearchIcon } from './SearchTrigger'
export type { SearchTriggerProps } from './SearchTrigger'
export { BindingBadge, Highlight, ResultSnippet, EntrySnippet, ResultContext, ResultPreview, contextMatch, entrySnippets, SNIPPET_FIELDS } from './OmnibarResultContent'
export type { ResultContextHit } from './OmnibarResultContent'
export { SequenceModal } from './SequenceModal'
export {
  Command,
  Ctrl,
  Shift,
  Option,
  Alt,
  ModifierIcon,
  getModifierIcon,
} from './ModifierIcons'
export type { ModifierIconProps, ModifierType } from './ModifierIcons'
export {
  Up,
  Down,
  Left,
  Right,
  Enter,
  Backspace,
  ArrowsMove,
  ArrowsDpad,
  ArrowsDouble,
  getKeyIcon,
} from './KeyIcons'
export type { KeyIconProps, KeyIconType } from './KeyIcons'

// Utilities
export {
  bindingHasPlaceholders,
  bindingsCollide,
  findConflicts,
  formatBinding,
  formatCombination,
  formatKeyForDisplay,
  formatKeySeq,
  fuzzyMatch,
  strictMatch,
  snippet,
  markedSnippet,
  termRanges,
  getActionBindings,
  getConflictsArray,
  getSequenceCompletions,
  hasAnyPlaceholderBindings,
  hasConflicts,
  hasDigitPlaceholders,
  hotkeySequenceToKeySeq,
  isMac,
  isModifierKey,
  isSequence,
  isPlaceholderSentinel,
  isShiftedSymbol,
  DIGIT_PLACEHOLDER,
  DIGITS_PLACEHOLDER,
  FLOAT_PLACEHOLDER,
  keySeqToHotkeySequence,
  modModifier,
  normalizeKey,
  parseHotkeyString,
  parseKeySeq,
  parseQueryNumbers,
  resolveModifiers,
  searchActions,
} from './utils'

export type { FuzzyMatchResult, KeyConflict, Snippet, SnippetOptions } from './utils'

// Constants
export {
  ACTION_LOOKUP,
  ACTION_MODAL,
  ACTION_MODE_PREFIX,
  ACTION_OMNIBAR,
  ACTION_URL_PARAMS,
  DEFAULT_BUILTIN_GROUP,
  DEFAULT_SEQUENCE_TIMEOUT,
} from './constants'
