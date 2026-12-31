import { createContext, useCallback, useMemo, useRef, useState } from 'react'
import { dbg } from './debug'
import { ACTION_MODE_PREFIX } from './constants'
import type { ActionRegistry, BindingsExport, ModeCustomizations, UserModeConfig } from './types'
import { EMPTY_MODE_CUSTOMIZATIONS } from './types'
import type { ActionConfig } from './useAction'
import type { HotkeyMap } from './useHotkeys'
import { resolveHref } from './omnibarNavigation'
import { bindingsCollide, resolveModifiers } from './utils'

/** Current version for export format */
const EXPORT_VERSION = '0.8.0'

export interface RegisteredAction {
  config: ActionConfig
  /** When it registered (`Date.now()`) */
  registeredAt: number
  /** Its place in registration order: unlike `registeredAt`, never tied */
  seq: number
}

/** One `register` call; several can share an id (e.g. a component mounted twice). */
interface Registration extends RegisteredAction {
  /** The object passed to `register`, which identifies this registration */
  source: ActionConfig
  /** Live enabled state set by `setActionEnabled` (else `config.enabled`) */
  enabled?: boolean
}

const registrationEnabled = (r: Registration) => (r.enabled ?? r.config.enabled) !== false

export interface ActionsRegistryValue {
  /**
   * Register an action. Called by useAction on mount. Registrations of one id
   * (a component mounted twice) stack: the latest one is listed and shown, and
   * the latest enabled one runs.
   */
  register: (id: string, config: ActionConfig) => void
  /**
   * Unregister an action. Called by useAction on unmount. Pass the object given
   * to `register` to remove just that registration; without it, the latest goes.
   */
  unregister: (id: string, config?: ActionConfig) => void
  /** Execute an action by ID, optionally with captured digit values */
  execute: (id: string, captures?: number[], event?: KeyboardEvent) => void
  /** Check if an action is enabled (defaults to true if not set or not found) */
  isActionEnabled: (id: string) => boolean
  /**
   * Update an action's live enabled state without re-registering it (so toggling
   * `enabled` never bumps the registry version / re-renders consumers). Read back
   * by `isActionEnabled`, which the keydown path consults before consuming a key.
   * `config` picks the registration, as in `unregister`.
   */
  setActionEnabled: (id: string, enabled: boolean, config?: ActionConfig) => void
  /** Stable API subset (register/unregister/setActionEnabled) for pure registrants */
  api: ActionsRegistryApi
  /** Currently registered actions */
  actions: Map<string, RegisteredAction>
  /** Computed keymap from registered actions + user overrides */
  keymap: HotkeyMap
  /** Action registry for omnibar search */
  actionRegistry: ActionRegistry
  /** Get all bindings for an action (defaults + overrides) */
  getBindingsForAction: (id: string) => string[]
  /** Get the first binding for an action (convenience for display) */
  getFirstBindingForAction: (id: string) => string | undefined
  /** User's binding overrides */
  overrides: Record<string, string | string[]>
  /** Default bindings that have been removed (per action) */
  removedDefaults: Record<string, string[]>
  /** Set a user override for a binding */
  setBinding: (actionId: string, key: string) => void
  /** Remove a binding for a specific action */
  removeBinding: (actionId: string, key: string) => void
  /** Reset all overrides */
  resetOverrides: () => void
  /** Export current binding customizations as JSON */
  exportBindings: () => BindingsExport
  /** Import binding customizations from JSON (replaces current customizations) */
  importBindings: (data: BindingsExport) => void
  /** Mode customizations (user edits to mode membership) */
  modeCustomizations: ModeCustomizations
  /** Set mode customizations (persisted) */
  setModeCustomizations: (update: ModeCustomizations | ((prev: ModeCustomizations) => ModeCustomizations)) => void
  /** Get the effective mode for an action (considering customizations) */
  getEffectiveMode: (actionId: string) => string | undefined
  /** Add an action to a mode */
  addActionToMode: (actionId: string, modeId: string) => void
  /** Remove an action from its mode */
  removeActionFromMode: (actionId: string, modeId: string) => void
  /**
   * Create (or replace) a user-defined mode. `HotkeysProvider` registers user
   * modes like `useMode` does (activation action, Escape exits, toggle).
   */
  createUserMode: (id: string, config: UserModeConfig) => void
  /**
   * Delete a user-defined mode. Its actions become global (they were already
   * recorded as removed from any developer-default mode when added to it), and
   * binding overrides for its activation action are dropped.
   */
  deleteUserMode: (id: string) => void
  /** Update a user-defined mode's config (label, color, bindings, actions) */
  updateUserMode: (id: string, config: Partial<UserModeConfig>) => void
}

export const ActionsRegistryContext = createContext<ActionsRegistryValue | null>(null)

/**
 * The stable subset of the registry that `useAction`/`useActions` need. Its
 * value never changes identity after mount (all three methods are stable), so
 * pure registrants that consume it don't re-render when the registry version
 * bumps (i.e. when *any* action registers/unregisters). Display consumers that
 * need the live `actions`/`keymap`/`conflicts` keep using the full context.
 */
export interface ActionsRegistryApi {
  register: (id: string, config: ActionConfig) => void
  unregister: (id: string, config?: ActionConfig) => void
  setActionEnabled: (id: string, enabled: boolean, config?: ActionConfig) => void
}

export const ActionsRegistryApiContext = createContext<ActionsRegistryApi | null>(null)

/**
 * An app's changes to an action registered elsewhere (usually by a library):
 * these fields replace the registrant's. `defaultBindings` replaces its default
 * bindings (`[]`: none), so users' changes apply on top of it, and resetting
 * returns to it.
 */
export type ActionPatch = Pick<
  ActionConfig,
  'label' | 'description' | 'group' | 'defaultBindings' | 'keywords' | 'priority' | 'hideFromModal' | 'sortOrder' | 'mode' | 'protected'
>

/** Actions' patches by id; `false` drops the action (no bindings, not listed or searchable) */
export type ActionPatches = Record<string, ActionPatch | false>

export interface UseActionsRegistryOptions {
  /** localStorage key for persisting user overrides */
  storageKey?: string
  /** App-level changes to registered actions, by id (see {@link ActionPatch}) */
  actions?: ActionPatches
}

const ownerName = (owner: string | undefined) => owner === undefined ? 'the app' : owner

/**
 * Hook to create an actions registry.
 * Used internally by HotkeysProvider.
 */
export function useActionsRegistry(options: UseActionsRegistryOptions = {}): ActionsRegistryValue {
  const { storageKey } = options

  // Registered actions (mutable for perf, state for re-renders): each id's
  // latest registration, and every registration of it, oldest first.
  const actionsRef = useRef<Map<string, RegisteredAction>>(new Map())
  const registrationsRef = useRef<Map<string, Registration[]>>(new Map())
  /** Counts registrations, for `RegisteredAction.seq` */
  const seqRef = useRef(0)
  const [actionsVersion, setActionsVersion] = useState(0)

  // The app's patches. Compared by value: they're plain data, often written
  // inline in the provider's `config`.
  const patchesRef = useRef(options.actions)
  patchesRef.current = options.actions
  const patchesKey = JSON.stringify(options.actions ?? {})

  /** A registration's config with the app's patch applied (`false`: dropped),
   *  and `mod` in its default bindings resolved to the platform's modifier
   *  (`mod+k`: `meta+k` on a Mac, `ctrl+k` elsewhere), so the keymap, removed
   *  defaults and users' own bindings all name the key it is. */
  const patched = (id: string, source: ActionConfig): ActionConfig | false => {
    const patch = patchesRef.current?.[id]
    if (patch === false) return false
    const bindings = (patch && patch.defaultBindings) ?? source.defaultBindings
    const resolved = bindings?.map(resolveModifiers)
    const changed = !!bindings && resolved!.some((b, i) => b !== bindings[i])
    if (!patch && !changed) return source
    // Copy property descriptors, not values: registrants define lazy getters (`href`)
    const config = Object.defineProperties({}, Object.getOwnPropertyDescriptors(source)) as ActionConfig
    return Object.assign(config, patch, changed ? { defaultBindings: resolved } : {})
  }

  /** Point `actionsRef` at `id`'s latest registration, unless none or dropped. */
  const syncAction = (id: string) => {
    const registrations = registrationsRef.current.get(id)
    if (registrations?.length && patchesRef.current?.[id] !== false) {
      actionsRef.current.set(id, registrations[registrations.length - 1])
    } else {
      actionsRef.current.delete(id)
    }
  }

  // Re-apply patches when they change. Mutates refs during render, idempotently,
  // so the memos below (keyed on `patchesKey`) see them in the same render.
  const appliedPatchesKeyRef = useRef(patchesKey)
  if (appliedPatchesKeyRef.current !== patchesKey) {
    appliedPatchesKeyRef.current = patchesKey
    for (const [id, registrations] of registrationsRef.current) {
      for (const r of registrations) {
        const config = patched(id, r.source)
        r.config = config === false ? r.source : config
      }
      syncAction(id)
    }
  }

  const warnedIdsRef = useRef(new Set<string>())

  // User overrides (persisted)
  // Format: { bindings: { key: action }, removedDefaults: { action: [keys] } }
  const [overrides, setOverrides] = useState<Record<string, string | string[]>>(() => {
    if (!storageKey || typeof window === 'undefined') return {}
    try {
      const stored = localStorage.getItem(storageKey)
      return stored ? JSON.parse(stored) : {}
    } catch {
      return {}
    }
  })

  // Track which default bindings have been removed from specific actions
  const [removedDefaults, setRemovedDefaults] = useState<Record<string, string[]>>(() => {
    if (!storageKey || typeof window === 'undefined') return {}
    try {
      const stored = localStorage.getItem(`${storageKey}-removed`)
      return stored ? JSON.parse(stored) : {}
    } catch {
      return {}
    }
  })

  // Mode customizations (persisted)
  const [modeCustomizations, setModeCustomizationsRaw] = useState<ModeCustomizations>(() => {
    if (!storageKey || typeof window === 'undefined') return EMPTY_MODE_CUSTOMIZATIONS
    try {
      const stored = localStorage.getItem(`${storageKey}-modes`)
      return stored ? JSON.parse(stored) : EMPTY_MODE_CUSTOMIZATIONS
    } catch {
      return EMPTY_MODE_CUSTOMIZATIONS
    }
  })

  const setModeCustomizations = useCallback((update: ModeCustomizations | ((prev: ModeCustomizations) => ModeCustomizations)) => {
    setModeCustomizationsRaw(prev => {
      const next = typeof update === 'function' ? update(prev) : update
      if (storageKey && typeof window !== 'undefined') {
        try {
          const key = `${storageKey}-modes`
          const isEmpty = Object.keys(next.additions).length === 0 &&
            Object.keys(next.removals).length === 0 &&
            Object.keys(next.userModes).length === 0
          if (isEmpty) {
            localStorage.removeItem(key)
          } else {
            localStorage.setItem(key, JSON.stringify(next))
          }
        } catch {
          // Ignore storage errors
        }
      }
      return next
    })
  }, [storageKey])

  // Get the effective mode for an action (considering customizations)
  const getEffectiveMode = useCallback((actionId: string): string | undefined => {
    // 1. Check removals: if removed from its default mode, it's global
    for (const [modeId, actionIds] of Object.entries(modeCustomizations.removals)) {
      if (actionIds.includes(actionId)) return undefined
    }
    // 2. Check additions: user moved into a mode
    for (const [modeId, actionIds] of Object.entries(modeCustomizations.additions)) {
      if (actionIds.includes(actionId)) return modeId
    }
    // 3. Check user-created modes
    for (const [modeId, config] of Object.entries(modeCustomizations.userModes)) {
      if (config.actions.includes(actionId)) return modeId
    }
    // 4. Fall back to developer-defined mode
    const action = actionsRef.current.get(actionId)
    return action?.config.mode
  }, [modeCustomizations])

  // Add an action to a mode (handles arrow groups and action pairs atomically)
  const addActionToMode = useCallback((actionId: string, modeId: string) => {
    // Collect all action IDs to move (arrow group = all 4, action pair = both)
    const action = actionsRef.current.get(actionId)
    const groupId = action?.config.arrowGroup?.groupId
    const pairId = action?.config.actionPair?.pairId
    const tripletId = action?.config.actionTriplet?.tripletId
    const actionIds = groupId
      ? Array.from(actionsRef.current.entries())
        .filter(([, a]) => a.config.arrowGroup?.groupId === groupId)
        .map(([id]) => id)
      : pairId
        ? Array.from(actionsRef.current.entries())
          .filter(([, a]) => a.config.actionPair?.pairId === pairId)
          .map(([id]) => id)
        : tripletId
          ? Array.from(actionsRef.current.entries())
            .filter(([, a]) => a.config.actionTriplet?.tripletId === tripletId)
            .map(([id]) => id)
          : [actionId]

    setModeCustomizations(prev => {
      const next = { ...prev, additions: { ...prev.additions }, removals: { ...prev.removals }, userModes: { ...prev.userModes } }

      for (const id of actionIds) {
        const defaultMode = actionsRef.current.get(id)?.config.mode

        // Remove from any other mode's additions
        for (const [mid, ids] of Object.entries(next.additions)) {
          if (mid !== modeId && ids.includes(id)) {
            next.additions[mid] = ids.filter(a => a !== id)
            if (next.additions[mid].length === 0) delete next.additions[mid]
          }
        }
        // Remove from any user mode's actions
        for (const [mid, config] of Object.entries(next.userModes)) {
          if (mid !== modeId && config.actions.includes(id)) {
            next.userModes[mid] = { ...config, actions: config.actions.filter(a => a !== id) }
          }
        }

        if (modeId === defaultMode) {
          // Moving back to default mode — remove from removals
          const removals = next.removals[modeId]
          if (removals?.includes(id)) {
            next.removals[modeId] = removals.filter(a => a !== id)
            if (next.removals[modeId].length === 0) delete next.removals[modeId]
          }
        } else if (next.userModes[modeId]) {
          // Adding to a user-created mode
          if (!next.userModes[modeId].actions.includes(id)) {
            next.userModes[modeId] = { ...next.userModes[modeId], actions: [...next.userModes[modeId].actions, id] }
          }
          // If removing from its default mode, record that
          if (defaultMode) {
            next.removals[defaultMode] = [...(next.removals[defaultMode] ?? []), id]
          }
        } else {
          // Adding to a developer-defined mode (not the default)
          if (!next.additions[modeId]?.includes(id)) {
            next.additions[modeId] = [...(next.additions[modeId] ?? []), id]
          }
          // If removing from its default mode, record that
          if (defaultMode && defaultMode !== modeId) {
            next.removals[defaultMode] = [...(next.removals[defaultMode] ?? []), id]
          }
        }
      }
      return next
    })
  }, [setModeCustomizations])

  // Remove an action from its mode (handles arrow groups and action pairs atomically)
  const removeActionFromMode = useCallback((actionId: string, modeId: string) => {
    const action = actionsRef.current.get(actionId)
    const groupId = action?.config.arrowGroup?.groupId
    const pairId = action?.config.actionPair?.pairId
    const tripletId = action?.config.actionTriplet?.tripletId
    const actionIds = groupId
      ? Array.from(actionsRef.current.entries())
        .filter(([, a]) => a.config.arrowGroup?.groupId === groupId)
        .map(([id]) => id)
      : pairId
        ? Array.from(actionsRef.current.entries())
          .filter(([, a]) => a.config.actionPair?.pairId === pairId)
          .map(([id]) => id)
        : tripletId
          ? Array.from(actionsRef.current.entries())
            .filter(([, a]) => a.config.actionTriplet?.tripletId === tripletId)
            .map(([id]) => id)
          : [actionId]

    setModeCustomizations(prev => {
      const next = { ...prev, additions: { ...prev.additions }, removals: { ...prev.removals }, userModes: { ...prev.userModes } }

      for (const id of actionIds) {
        const defaultMode = actionsRef.current.get(id)?.config.mode

        if (defaultMode === modeId) {
          // Removing from default mode → record in removals
          if (!next.removals[modeId]?.includes(id)) {
            next.removals[modeId] = [...(next.removals[modeId] ?? []), id]
          }
        } else if (next.additions[modeId]?.includes(id)) {
          // Removing from a user-added assignment
          next.additions[modeId] = next.additions[modeId].filter(a => a !== id)
          if (next.additions[modeId].length === 0) delete next.additions[modeId]
        } else if (next.userModes[modeId]?.actions.includes(id)) {
          // Removing from a user-created mode
          next.userModes[modeId] = { ...next.userModes[modeId], actions: next.userModes[modeId].actions.filter(a => a !== id) }
        }
      }
      return next
    })
  }, [setModeCustomizations])

  // Helper to check if a key→action matches a default binding
  const isDefaultBinding = useCallback((key: string, actionId: string): boolean => {
    const action = actionsRef.current.get(actionId)
    return action?.config.defaultBindings?.includes(key) ?? false
  }, [])

  // Filter overrides to remove redundant entries (entries that match defaults)
  const filterRedundantOverrides = useCallback((overrides: Record<string, string | string[]>): Record<string, string | string[]> => {
    const filtered: Record<string, string | string[]> = {}
    for (const [key, actionOrActions] of Object.entries(overrides)) {
      if (actionOrActions === '') {
        // Legacy empty marker - skip (now handled by removedDefaults)
      } else if (Array.isArray(actionOrActions)) {
        // For arrays, keep if any action is not default
        const nonDefaultActions = actionOrActions.filter(a => !isDefaultBinding(key, a))
        if (nonDefaultActions.length > 0) {
          filtered[key] = nonDefaultActions.length === 1 ? nonDefaultActions[0] : nonDefaultActions
        }
      } else {
        // Single action - keep if not default
        if (!isDefaultBinding(key, actionOrActions)) {
          filtered[key] = actionOrActions
        }
      }
    }
    return filtered
  }, [isDefaultBinding])

  // Persist overrides - accepts either a value or an updater function
  type OverridesUpdate = Record<string, string | string[]> | ((prev: Record<string, string | string[]>) => Record<string, string | string[]>)
  const updateOverrides = useCallback((update: OverridesUpdate) => {
    setOverrides((prev) => {
      const newOverrides = typeof update === 'function' ? update(prev) : update
      // Filter out redundant overrides before persisting
      const filteredOverrides = filterRedundantOverrides(newOverrides)
      if (storageKey && typeof window !== 'undefined') {
        try {
          if (Object.keys(filteredOverrides).length === 0) {
            localStorage.removeItem(storageKey)
          } else {
            localStorage.setItem(storageKey, JSON.stringify(filteredOverrides))
          }
        } catch {
          // Ignore storage errors
        }
      }
      return filteredOverrides
    })
  }, [storageKey, filterRedundantOverrides])

  // Persist removedDefaults
  type RemovedDefaultsUpdate = Record<string, string[]> | ((prev: Record<string, string[]>) => Record<string, string[]>)
  const updateRemovedDefaults = useCallback((update: RemovedDefaultsUpdate) => {
    setRemovedDefaults((prev) => {
      const newRemoved = typeof update === 'function' ? update(prev) : update
      // Filter out empty arrays
      const filtered: Record<string, string[]> = {}
      for (const [action, keys] of Object.entries(newRemoved)) {
        if (keys.length > 0) {
          filtered[action] = keys
        }
      }
      if (storageKey && typeof window !== 'undefined') {
        try {
          const key = `${storageKey}-removed`
          if (Object.keys(filtered).length === 0) {
            localStorage.removeItem(key)
          } else {
            localStorage.setItem(key, JSON.stringify(filtered))
          }
        } catch {
          // Ignore storage errors
        }
      }
      return filtered
    })
  }, [storageKey])

  const register = useCallback((id: string, config: ActionConfig) => {
    dbg.registry('register: %s (bindings: %o, group: %s)', id, config.defaultBindings, config.group)
    const registrations = [
      ...registrationsRef.current.get(id) ?? [],
      { config: patched(id, config) || config, source: config, registeredAt: Date.now(), seq: ++seqRef.current },
    ]
    registrationsRef.current.set(id, registrations)
    syncAction(id)
    // One id registered by two owners: the latest registration wins, which is
    // rarely what either meant. Mounting one owner's component twice is fine.
    const owners = [...new Set(registrations.map(r => r.source.owner))]
    if (owners.length > 1 && !warnedIdsRef.current.has(id)) {
      warnedIdsRef.current.add(id)
      console.warn(`[use-kbd] action "${id}" is registered by ${owners.map(ownerName).join(' and ')}; give one of them another id`)
    }
    setActionsVersion(v => v + 1)
  }, [])

  /** The registration `config` names, else the latest; undefined if none. */
  const findRegistration = (id: string, config?: ActionConfig): Registration | undefined => {
    const registrations = registrationsRef.current.get(id)
    if (!registrations) return undefined
    return config ? registrations.find(r => r.source === config) : registrations[registrations.length - 1]
  }

  const unregister = useCallback((id: string, config?: ActionConfig) => {
    dbg.registry('unregister: %s', id)
    const registration = findRegistration(id, config)
    if (!registration) return
    const rest = registrationsRef.current.get(id)!.filter(r => r !== registration)
    if (rest.length) registrationsRef.current.set(id, rest)
    else registrationsRef.current.delete(id)
    syncAction(id)
    setActionsVersion(v => v + 1)
  }, [])

  /** The latest enabled registration of `id`, which runs when it executes. */
  const runnable = (id: string): Registration | undefined => {
    if (!actionsRef.current.has(id)) return undefined
    const registrations = registrationsRef.current.get(id) ?? []
    for (let i = registrations.length - 1; i >= 0; i--) {
      if (registrationEnabled(registrations[i])) return registrations[i]
    }
    return undefined
  }

  const isActionEnabled = useCallback((id: string) => {
    // Unregistered ids count as enabled (see the interface docs)
    if (!actionsRef.current.has(id)) return true
    return runnable(id) !== undefined
  }, [])

  const setActionEnabled = useCallback((id: string, enabled: boolean, config?: ActionConfig) => {
    const registration = findRegistration(id, config)
    if (registration) registration.enabled = enabled
  }, [])

  const execute = useCallback((id: string, captures?: number[], event?: KeyboardEvent) => {
    const action = runnable(id)
    if (action) {
      dbg.registry('execute: %s (captures: %o)', id, captures)
      if (action.config.handler) action.config.handler(event, captures)
      else {
        const href = resolveHref(action.config.href)
        if (href) window.location.assign(href)
      }
    }
  }, [])

  // Compute keymap from registered actions + overrides
  const keymap = useMemo(() => {
    const map: HotkeyMap = {}

    // Helper to add an action to a key (merging with existing)
    const addToKey = (key: string, actionId: string) => {
      const existing = map[key]
      if (existing) {
        // Multiple actions on same key - creates a conflict
        const existingArray = Array.isArray(existing) ? existing : [existing]
        if (!existingArray.includes(actionId)) {
          map[key] = [...existingArray, actionId]
        }
      } else {
        map[key] = actionId
      }
    }

    // Every binding: registrants' defaults (unless a user removed them), then
    // users' own. A library's defaults are kept apart, as they can yield.
    const strong: { key: string; id: string }[] = []
    const libraryDefaults: { key: string; id: string }[] = []
    for (const [id, { config }] of actionsRef.current) {
      const removedForAction = removedDefaults[id] ?? []
      for (const binding of config.defaultBindings ?? []) {
        if (removedForAction.includes(binding)) continue
        ;(config.owner === undefined ? strong : libraryDefaults).push({ key: binding, id })
      }
    }
    for (const [key, actionOrActions] of Object.entries(overrides)) {
      if (actionOrActions === '') continue  // Legacy empty marker
      for (const id of Array.isArray(actionOrActions) ? actionOrActions : [actionOrActions]) {
        strong.push({ key, id })
      }
    }

    // A library's default binding gives way to an app action's binding, or any
    // binding a user set, that collides with it in the same mode scope.
    const yielded = libraryDefaults.filter(({ key, id }) => strong.some(other =>
      other.id !== id &&
      getEffectiveMode(other.id) === getEffectiveMode(id) &&
      bindingsCollide(key, other.key)
    ))
    if (yielded.length) dbg.registry('library defaults yielding to app/user bindings: %o', yielded)

    // Defaults first, as before (the first enabled action on a key runs)
    const isDefault = (b: { key: string; id: string }) =>
      actionsRef.current.get(b.id)?.config.defaultBindings?.includes(b.key) ?? false
    for (const b of strong.filter(isDefault)) addToKey(b.key, b.id)
    for (const b of libraryDefaults) if (!yielded.includes(b)) addToKey(b.key, b.id)
    for (const b of strong.filter(b => !isDefault(b))) addToKey(b.key, b.id)

    dbg.registry('keymap recomputed: %d bindings, %d actions', Object.keys(map).length, actionsRef.current.size)
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionsVersion, patchesKey, overrides, removedDefaults, getEffectiveMode])

  // Build action registry for omnibar
  const actionRegistry = useMemo(() => {
    const registry: ActionRegistry = {}
    for (const [id, { config }] of actionsRef.current) {
      registry[id] = {
        label: config.label,
        get href() { return config.href },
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
        sortOrder: config.sortOrder,
      }
    }
    return registry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionsVersion, patchesKey])

  const getBindingsForAction = useCallback((actionId: string) => {
    const bindings: string[] = []

    // Get from keymap (includes defaults and overrides)
    for (const [key, action] of Object.entries(keymap)) {
      const actions = Array.isArray(action) ? action : [action]
      if (actions.includes(actionId)) {
        bindings.push(key)
      }
    }

    return bindings
  }, [keymap])

  const getFirstBindingForAction = useCallback((actionId: string) => {
    return getBindingsForAction(actionId)[0]
  }, [getBindingsForAction])

  const setBinding = useCallback((actionId: string, key: string) => {
    dbg.registry('setBinding: %s → %s', key, actionId)
    // If this binding is a default for this action, just remove it from removedDefaults
    // (no need to store in overrides since it will come from defaults)
    if (isDefaultBinding(key, actionId)) {
      updateRemovedDefaults((prev) => {
        const existing = prev[actionId] ?? []
        if (existing.includes(key)) {
          const filtered = existing.filter(k => k !== key)
          if (filtered.length === 0) {
            const { [actionId]: _, ...rest } = prev
            return rest
          }
          return { ...prev, [actionId]: filtered }
        }
        return prev
      })
    } else {
      // Non-default binding - add to overrides
      updateOverrides((prev) => ({
        ...prev,
        [key]: actionId,
      }))
    }
  }, [updateOverrides, updateRemovedDefaults, isDefaultBinding])

  const removeBinding = useCallback((actionId: string, key: string) => {
    dbg.registry('removeBinding: %s from %s', key, actionId)
    // Check if this is a default binding for this specific action
    const action = actionsRef.current.get(actionId)
    const isDefault = action?.config.defaultBindings?.includes(key)

    if (isDefault) {
      // Mark as removed for this specific action only
      updateRemovedDefaults((prev) => {
        const existing = prev[actionId] ?? []
        if (existing.includes(key)) return prev
        return { ...prev, [actionId]: [...existing, key] }
      })
    }

    // Also remove from overrides if this key was bound to this action
    updateOverrides((prev) => {
      const boundAction = prev[key]
      // Only remove if bound to this specific action (or array containing it)
      if (boundAction === actionId) {
        const { [key]: _, ...rest } = prev
        return rest
      }
      if (Array.isArray(boundAction) && boundAction.includes(actionId)) {
        const newActions = boundAction.filter(a => a !== actionId)
        if (newActions.length === 0) {
          const { [key]: _, ...rest } = prev
          return rest
        }
        return { ...prev, [key]: newActions.length === 1 ? newActions[0] : newActions }
      }
      return prev
    })
  }, [updateOverrides, updateRemovedDefaults])

  const createUserMode = useCallback((id: string, config: UserModeConfig) => {
    setModeCustomizations(prev => ({ ...prev, userModes: { ...prev.userModes, [id]: config } }))
  }, [setModeCustomizations])

  const updateUserMode = useCallback((id: string, config: Partial<UserModeConfig>) => {
    setModeCustomizations(prev => {
      const existing = prev.userModes[id]
      if (!existing) return prev
      return { ...prev, userModes: { ...prev.userModes, [id]: { ...existing, ...config } } }
    })
  }, [setModeCustomizations])

  const deleteUserMode = useCallback((id: string) => {
    setModeCustomizations(prev => {
      if (!prev.userModes[id]) return prev
      const { [id]: _deleted, ...userModes } = prev.userModes
      return { ...prev, userModes }
    })
    // Drop user bindings for the deleted mode's activation action
    const activationId = `${ACTION_MODE_PREFIX}${id}`
    updateOverrides(prev => {
      const next: Record<string, string | string[]> = {}
      for (const [key, target] of Object.entries(prev)) {
        const kept = (Array.isArray(target) ? target : [target]).filter(a => a !== activationId)
        if (kept.length === 1) next[key] = kept[0]
        else if (kept.length > 1) next[key] = kept
      }
      return next
    })
  }, [setModeCustomizations, updateOverrides])

  const resetOverrides = useCallback(() => {
    updateOverrides({})
    updateRemovedDefaults({})
    setModeCustomizations(EMPTY_MODE_CUSTOMIZATIONS)
  }, [updateOverrides, updateRemovedDefaults, setModeCustomizations])

  const exportBindings = useCallback((): BindingsExport => {
    const hasModeCusts = Object.keys(modeCustomizations.additions).length > 0 ||
      Object.keys(modeCustomizations.removals).length > 0 ||
      Object.keys(modeCustomizations.userModes).length > 0
    return {
      version: EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      origin: typeof window !== 'undefined' ? window.location.origin : undefined,
      overrides,
      removedDefaults,
      ...(hasModeCusts ? { modeCustomizations } : {}),
    }
  }, [overrides, removedDefaults, modeCustomizations])

  const importBindings = useCallback((data: BindingsExport) => {
    // Validate basic structure
    if (!data || typeof data !== 'object') {
      throw new Error('Invalid import data: expected an object')
    }
    if (typeof data.overrides !== 'object' || data.overrides === null) {
      throw new Error('Invalid import data: missing or invalid overrides')
    }
    if (typeof data.removedDefaults !== 'object' || data.removedDefaults === null) {
      throw new Error('Invalid import data: missing or invalid removedDefaults')
    }

    // Validate overrides values
    for (const [key, value] of Object.entries(data.overrides)) {
      if (typeof value !== 'string' && !Array.isArray(value)) {
        throw new Error(`Invalid override for key "${key}": expected string or array`)
      }
      if (Array.isArray(value) && !value.every(v => typeof v === 'string')) {
        throw new Error(`Invalid override for key "${key}": array must contain only strings`)
      }
    }

    // Validate removedDefaults values
    for (const [action, keys] of Object.entries(data.removedDefaults)) {
      if (!Array.isArray(keys) || !keys.every(k => typeof k === 'string')) {
        throw new Error(`Invalid removedDefaults for action "${action}": expected array of strings`)
      }
    }

    // Apply the imported data (replace mode)
    updateOverrides(data.overrides)
    updateRemovedDefaults(data.removedDefaults)
    if (data.modeCustomizations) {
      setModeCustomizations(data.modeCustomizations)
    } else {
      setModeCustomizations(EMPTY_MODE_CUSTOMIZATIONS)
    }
  }, [updateOverrides, updateRemovedDefaults, setModeCustomizations])

  // Create a snapshot of the map for consumers
  const actions = useMemo(() => {
    return new Map(actionsRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionsVersion, patchesKey])

  // Stable API subset for pure registrants (never changes identity after mount).
  const api = useMemo<ActionsRegistryApi>(() => ({
    register,
    unregister,
    setActionEnabled,
  }), [register, unregister, setActionEnabled])

  // Memoize return object to minimize context changes
  return useMemo(() => ({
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
    updateUserMode,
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
    updateUserMode,
  ])
}
