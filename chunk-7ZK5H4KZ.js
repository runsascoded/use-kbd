import { useActions } from './chunk-LKXVJDOR.js';
import { useMemo } from 'react';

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
  const actionConfigs = useMemo(() => {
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

export { useActionPair };
//# sourceMappingURL=chunk-7ZK5H4KZ.js.map
//# sourceMappingURL=chunk-7ZK5H4KZ.js.map