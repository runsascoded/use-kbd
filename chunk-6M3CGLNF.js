import { combinationsMatch, eventToCombination } from './chunk-ZIR3XWBO.js';
import { ACTION_OMNIBAR } from './chunk-5YFL4AHB.js';
import { getActionBindings, isSequence, parseHotkeyString } from './chunk-QYUWLIQT.js';
import { useMemo, useEffect } from 'react';

function useOmnibarCloseKeys(isOpen, keymap, close) {
  const closeCombos = useMemo(() => (getActionBindings(keymap).get(ACTION_OMNIBAR) ?? []).filter((b) => !isSequence(b)).map((b) => parseHotkeyString(b)[0]).filter((c) => c.modifiers.ctrl || c.modifiers.meta), [keymap]);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape" || closeCombos.some((c) => combinationsMatch(eventToCombination(e), c))) {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen, close, closeCombos]);
}

export { useOmnibarCloseKeys };
//# sourceMappingURL=chunk-6M3CGLNF.js.map
//# sourceMappingURL=chunk-6M3CGLNF.js.map