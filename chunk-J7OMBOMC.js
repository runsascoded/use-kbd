import { useActions } from './chunk-LKXVJDOR.js';
import { useMemo } from 'react';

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
  const actionConfigs = useMemo(() => {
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

export { useActionTriplet };
//# sourceMappingURL=chunk-J7OMBOMC.js.map
//# sourceMappingURL=chunk-J7OMBOMC.js.map