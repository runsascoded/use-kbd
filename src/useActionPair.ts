import { useMemo } from 'react'
import type { ActionConfig, ActionHandler } from './useAction'
import { useActions } from './useAction'

export interface ActionPairEntry {
  /**
   * This member's own label, shown in the omnibar (e.g. "Next year"). Absent →
   * `` `${pair.label} a|b` ``. The pair's `label` labels the ShortcutsModal row.
   */
  label?: string
  defaultBindings?: string[]
  handler: ActionHandler
  keywords?: string[]
  enabled?: boolean
}

export interface ActionPairConfig {
  label: string
  group?: string
  /** The library registering these actions (see `ActionConfig.owner`) */
  owner?: string
  mode?: string
  description?: string
  actions: [ActionPairEntry, ActionPairEntry]
  enabled?: boolean
  keywords?: string[]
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
export function useActionPair(id: string, config: ActionPairConfig): void {
  const {
    label,
    group,
    owner,
    mode,
    description,
    actions: [actionA, actionB],
    enabled,
    keywords,
  } = config

  const actionConfigs = useMemo(() => {
    const result: Record<string, ActionConfig> = {}

    const makeConfig = (entry: ActionPairEntry, index: 0 | 1): ActionConfig => ({
      label: entry.label ?? `${label} ${index === 0 ? 'a' : 'b'}`,
      group,
      owner,
      mode,
      description,
      defaultBindings: entry.defaultBindings,
      keywords: [
        ...(keywords ?? []),
        ...(entry.keywords ?? []),
      ],
      handler: entry.handler,
      enabled: entry.enabled ?? enabled,
      actionPair: { pairId: id, index, label },
    })

    result[`${id}-a`] = makeConfig(actionA, 0)
    result[`${id}-b`] = makeConfig(actionB, 1)

    return result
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
    enabled,
    // handlers and enabled excluded — patched below to avoid stale closures
  ])

  actionConfigs[`${id}-a`].handler = actionA.handler
  actionConfigs[`${id}-b`].handler = actionB.handler
  actionConfigs[`${id}-a`].enabled = actionA.enabled ?? enabled
  actionConfigs[`${id}-b`].enabled = actionB.enabled ?? enabled

  useActions(actionConfigs)
}
