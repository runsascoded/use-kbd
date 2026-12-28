import { useEffect } from 'react';

// src/useCloseOnFocusLoss.ts
function useCloseOnFocusLoss(isOpen, containerRef, close, inputRef) {
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    let lastPointer = -Infinity;
    const onPointer = () => {
      lastPointer = performance.now();
    };
    const onFocusOut = (e) => {
      if (e.relatedTarget || performance.now() - lastPointer < 500) return;
      const from = e.target;
      if (from !== inputRef?.current && !containerRef.current?.contains(from)) return;
      setTimeout(() => {
        const focused = document.activeElement;
        if (!active || !document.hasFocus() || focused && focused !== document.body) return;
        close();
      });
    };
    document.addEventListener("pointerdown", onPointer, true);
    document.addEventListener("pointerup", onPointer, true);
    document.addEventListener("focusout", onFocusOut, true);
    return () => {
      active = false;
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("pointerup", onPointer, true);
      document.removeEventListener("focusout", onFocusOut, true);
    };
  }, [isOpen, containerRef, close, inputRef]);
}

export { useCloseOnFocusLoss };
//# sourceMappingURL=chunk-DXACLWDU.js.map
//# sourceMappingURL=chunk-DXACLWDU.js.map