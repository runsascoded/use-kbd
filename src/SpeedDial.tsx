import { ACTION_MODAL, ACTION_OMNIBAR } from './constants'
import { useMaybeHotkeysContext } from './HotkeysProvider'
import { preloadModals } from './lazyModals'
import { SearchIcon } from './SearchTrigger'
import { useContributedSpeedDialActions } from './speedDialActions'
import { type SpeedDialCoreAction, type SpeedDialCoreProps, SpeedDialCore } from './SpeedDialCore'
import { formatBinding } from './utils'

export type { SpeedDialOpenReason, SpeedDialTabHandle, SpeedDialTooltipProps } from './SpeedDialCore'

export interface SpeedDialAction extends Omit<SpeedDialCoreAction, 'label' | 'binding'> {
  /** Accessible label (default: the label of `actionId`'s action) */
  label?: string
  /** Run this registered action (`useAction`) when clicked, through
   *  `executeAction`, as its hotkey would. Unlike dispatching its key, this
   *  works where hotkeys are off, e.g. on touch screens (without
   *  `enableOnTouch`). `onClick`, if also given, runs after it. Its tooltip
   *  shows the action's hotkey. */
  actionId?: string
}

export interface SpeedDialProps extends Omit<SpeedDialCoreProps, 'primary' | 'actions' | 'tabLabel' | 'onWarm'> {
  /** Extra actions rendered above the built-in shortcuts action, and above
   *  those pages add with `useSpeedDialActions` */
  actions?: SpeedDialAction[]
  /** Whether to show the built-in "Shortcuts" action (key `_kbd_shortcuts`),
   *  which opens the shortcuts modal (default: true) */
  showShortcuts?: boolean
  /** Custom icon for the primary button (defaults to SearchIcon) */
  primaryIcon?: React.ReactNode
  /** Accessible label for the primary button, which opens the omnibar (key
   *  `_kbd_search` in the tucked menu) */
  ariaLabel?: string
}

function KeyboardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: '1em', height: '1em' }}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M6 12h.01M10 12h.01M14 12h.01M18 12h.01M8 16h8" />
    </svg>
  )
}

/**
 * A floating action button for use-kbd apps: its primary button opens the
 * omnibar, and its menu has a Shortcuts button and the app's actions, which
 * can run registered actions by id. Renders nothing outside a
 * `HotkeysProvider`. The mechanics are `SpeedDialCore`'s.
 */
export function SpeedDial({
  actions,
  showShortcuts = true,
  primaryIcon,
  ariaLabel = 'Open command palette',
  ...props
}: SpeedDialProps) {
  const ctx = useMaybeHotkeysContext()
  const contributed = useContributedSpeedDialActions()
  if (!ctx) return null

  /** The display form of `actionId`'s first hotkey, if it has one */
  const bindingOf = (actionId: string | undefined) => {
    const binding = actionId && ctx.registry.getFirstBindingForAction(actionId)
    return binding ? formatBinding(binding) : undefined
  }

  const menu: SpeedDialCoreAction[] = []
  if (showShortcuts) {
    menu.push({
      key: '_kbd_shortcuts',
      label: 'Shortcuts',
      icon: <KeyboardIcon />,
      onClick: () => ctx.openModal(),
      binding: bindingOf(ACTION_MODAL),
    })
  }
  const keys = new Set(menu.map(action => action.key))
  for (const { actionId, label, onClick, ...action } of [...contributed, ...actions ?? []]) {
    // Of actions sharing a key, the first in the menu stays
    if (keys.has(action.key)) continue
    keys.add(action.key)
    menu.push({
      ...action,
      label: label ?? (actionId && ctx.registry.actions.get(actionId)?.config.label) ?? action.key,
      binding: bindingOf(actionId),
      onClick: actionId ? () => { ctx.executeAction(actionId); onClick?.() } : onClick,
    })
  }

  return (
    <SpeedDialCore
      {...props}
      primary={{
        key: '_kbd_search',
        label: ariaLabel,
        icon: primaryIcon ?? <SearchIcon className="kbd-speed-dial-icon" />,
        onClick: () => ctx.openOmnibar(),
        binding: bindingOf(ACTION_OMNIBAR),
      }}
      actions={menu}
      tabLabel="Search and actions"
      onWarm={preloadModals}
    />
  )
}
