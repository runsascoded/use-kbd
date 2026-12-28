import { renderModifierIcons, renderKeyContent, renderKeySeq } from './chunk-PZVR3HCN.js';
import { useHotkeysContext, useSequenceState } from './chunk-ECPGD6ME.js';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { jsxs, jsx } from 'react/jsx-runtime';

function SequenceModal() {
  const {
    getCompletions,
    registry,
    executeAction
  } = useHotkeysContext();
  const {
    pendingKeys,
    isAwaitingSequence,
    cancelSequence,
    sequenceTimeoutStartedAt: timeoutStartedAt,
    sequenceTimeout
  } = useSequenceState();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const completions = useMemo(() => {
    if (pendingKeys.length === 0) return [];
    return getCompletions(pendingKeys);
  }, [getCompletions, pendingKeys]);
  const flatCompletions = useMemo(() => {
    const items = [];
    for (const c of completions) {
      for (const action of c.actions) {
        const displayKey = c.isComplete ? "\u21B5" : c.nextKeys;
        items.push({
          completion: c,
          action,
          displayKey,
          isComplete: c.isComplete
        });
      }
    }
    return items;
  }, [completions]);
  const itemCount = flatCompletions.length;
  const shouldShowTimeout = timeoutStartedAt !== null && completions.length === 1 && !hasInteracted;
  useEffect(() => {
    setSelectedIndex(0);
    setHasInteracted(false);
  }, [pendingKeys]);
  const executeSelected = useCallback(() => {
    if (selectedIndex >= 0 && selectedIndex < flatCompletions.length) {
      const item = flatCompletions[selectedIndex];
      executeAction(item.action, item.completion.captures);
      cancelSequence();
    }
  }, [selectedIndex, flatCompletions, executeAction, cancelSequence]);
  useEffect(() => {
    if (!isAwaitingSequence || pendingKeys.length === 0) return;
    const handleKeyDown = (e) => {
      if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          e.stopPropagation();
          setSelectedIndex((prev) => Math.min(prev + 1, itemCount - 1));
          setHasInteracted(true);
          break;
        case "ArrowUp":
          e.preventDefault();
          e.stopPropagation();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          setHasInteracted(true);
          break;
        case "Enter":
          e.preventDefault();
          e.stopPropagation();
          executeSelected();
          break;
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [isAwaitingSequence, pendingKeys.length, itemCount, executeSelected]);
  const renderKey = useCallback((combo, index) => {
    const { key, modifiers } = combo;
    return /* @__PURE__ */ jsxs("kbd", { className: "kbd-kbd", children: [
      renderModifierIcons(modifiers),
      renderKeyContent(key)
    ] }, index);
  }, []);
  const getActionLabel = (actionId, captures) => {
    const action = registry.actions.get(actionId);
    let label = action?.config.label || actionId;
    if (captures && captures.length > 0) {
      let captureIdx = 0;
      label = label.replace(/\bN\b/g, () => {
        if (captureIdx < captures.length) {
          return String(captures[captureIdx++]);
        }
        return "N";
      });
    }
    return label;
  };
  if (!isAwaitingSequence || pendingKeys.length === 0) {
    return null;
  }
  return /* @__PURE__ */ jsx("div", { className: "kbd-sequence-backdrop", onClick: cancelSequence, children: /* @__PURE__ */ jsxs("div", { className: "kbd-sequence", onClick: (e) => e.stopPropagation(), children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-sequence-current", children: [
      /* @__PURE__ */ jsx("div", { className: "kbd-sequence-keys", children: pendingKeys.map((combo, i) => renderKey(combo, i)) }),
      /* @__PURE__ */ jsx("span", { className: "kbd-sequence-ellipsis", children: "\u2026" })
    ] }),
    shouldShowTimeout && /* @__PURE__ */ jsx(
      "div",
      {
        className: "kbd-sequence-timeout",
        style: { animationDuration: `${sequenceTimeout}ms` }
      },
      timeoutStartedAt
    ),
    flatCompletions.length > 0 && /* @__PURE__ */ jsx("div", { className: "kbd-sequence-completions", children: flatCompletions.map((item, index) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: `kbd-sequence-completion ${index === selectedIndex ? "selected" : ""} ${item.isComplete ? "complete" : ""}`,
        children: [
          item.isComplete ? /* @__PURE__ */ jsx("kbd", { className: "kbd-kbd", children: "\u21B5" }) : item.completion.nextKeySeq ? renderKeySeq(item.completion.nextKeySeq) : /* @__PURE__ */ jsx("kbd", { className: "kbd-kbd", children: item.displayKey }),
          /* @__PURE__ */ jsx("span", { className: "kbd-sequence-arrow", children: "\u2192" }),
          /* @__PURE__ */ jsx("span", { className: "kbd-sequence-actions", children: getActionLabel(item.action, item.completion.captures) })
        ]
      },
      `${item.completion.fullSequence}-${item.action}`
    )) }),
    flatCompletions.length === 0 && /* @__PURE__ */ jsx("div", { className: "kbd-sequence-empty", children: "No matching shortcuts" })
  ] }) });
}

export { SequenceModal };
//# sourceMappingURL=chunk-OYMBNHUW.js.map
//# sourceMappingURL=chunk-OYMBNHUW.js.map