import { useActions } from './chunk-4PL7MSRB.js';
import { useMemo } from 'react';

var DIRECTIONS = ["left", "right", "up", "down"];
var ARROW_KEYS = {
  left: "arrowleft",
  right: "arrowright",
  up: "arrowup",
  down: "arrowdown"
};
function useArrowGroup(id, config) {
  const {
    label,
    group,
    owner,
    mode,
    description,
    defaultModifiers,
    handlers,
    enabled,
    keywords,
    extraBindings
  } = config;
  const actions = useMemo(() => {
    const modPrefix = defaultModifiers.length > 0 ? defaultModifiers.join("+") + "+" : "";
    const result = {};
    for (const dir of DIRECTIONS) {
      const arrowBinding = `${modPrefix}${ARROW_KEYS[dir]}`;
      const extra = extraBindings?.[dir] ?? [];
      const allBindings = [arrowBinding, ...extra];
      result[`${id}-${dir}`] = {
        label: `${label} ${dir}`,
        group,
        owner,
        mode,
        description,
        defaultBindings: allBindings,
        keywords: keywords ? [...keywords, dir] : [dir],
        handler: handlers[dir],
        enabled,
        arrowGroup: { groupId: id, direction: dir }
      };
    }
    return result;
  }, [
    id,
    label,
    group,
    owner,
    mode,
    description,
    JSON.stringify(defaultModifiers),
    JSON.stringify(extraBindings),
    JSON.stringify(keywords),
    enabled
    // handlers excluded — refs handle staleness in useActions
  ]);
  useActions(actions);
}

export { useArrowGroup };
//# sourceMappingURL=chunk-4SLZRM3Y.js.map
//# sourceMappingURL=chunk-4SLZRM3Y.js.map