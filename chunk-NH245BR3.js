import { useState, useRef, useCallback } from 'react';

// src/useParamEntry.ts
function useParamEntry({
  onSubmit,
  onCancel
}) {
  const [pendingAction, setPendingAction] = useState(null);
  const [paramValue, setParamValue] = useState("");
  const paramInputRef = useRef(null);
  const startParamEntry = useCallback((action) => {
    setPendingAction(action);
    setParamValue("");
    requestAnimationFrame(() => {
      paramInputRef.current?.focus();
    });
  }, []);
  const submitParam = useCallback(() => {
    if (!pendingAction || !paramValue) return;
    const num = parseFloat(paramValue);
    if (isNaN(num)) return;
    onSubmit(pendingAction.id, [num]);
    setPendingAction(null);
    setParamValue("");
  }, [pendingAction, paramValue, onSubmit]);
  const cancelParam = useCallback(() => {
    setPendingAction(null);
    setParamValue("");
    onCancel?.();
  }, [onCancel]);
  const handleParamKeyDown = useCallback((e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (paramValue) {
        submitParam();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelParam();
    }
  }, [paramValue, submitParam, cancelParam]);
  return {
    pendingAction,
    paramValue,
    setParamValue,
    paramInputRef,
    startParamEntry,
    submitParam,
    cancelParam,
    handleParamKeyDown,
    isEnteringParam: pendingAction !== null
  };
}

export { useParamEntry };
//# sourceMappingURL=chunk-NH245BR3.js.map
//# sourceMappingURL=chunk-NH245BR3.js.map