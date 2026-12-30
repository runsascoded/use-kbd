import { useRecordHotkey } from './chunk-JIU3TKRG.js';
import { renderModifierIcons, renderKeyContent } from './chunk-PZVR3HCN.js';
import './chunk-XK3M6E6R.js';
import { ArrowsDouble, ArrowsDpad, ArrowsMove, Down, Up, Right, Left } from './chunk-TDRBX75N.js';
import { useMaybeHotkeysContext } from './chunk-HETXQNFF.js';
import './chunk-HMKZDVX3.js';
import './chunk-YD37KDQU.js';
import { useHotkeys } from './chunk-ZIR3XWBO.js';
import './chunk-SYAYHN7W.js';
import './chunk-HGY4YRW2.js';
import './chunk-JDM5JXTI.js';
import './chunk-3TRNLIS3.js';
import './chunk-N742TDKS.js';
import './chunk-BXJO5I2N.js';
import { DEFAULT_SEQUENCE_TIMEOUT, ACTION_MODE_PREFIX } from './chunk-5YFL4AHB.js';
import { dbg } from './chunk-LCY56F6V.js';
import { findConflicts, getActionBindings, parseHotkeyString, formatCombination, parseKeySeq, formatBinding } from './chunk-QYUWLIQT.js';
import { createContext, useMemo, useState, useEffect, useRef, useCallback, Fragment, useContext } from 'react';
import { jsx, jsxs, Fragment as Fragment$1 } from 'react/jsx-runtime';

var DefaultTooltip = ({ title, children }) => /* @__PURE__ */ jsx("span", { title, style: { display: "contents" }, children });
var DownloadIcon = () => /* @__PURE__ */ jsxs("svg", { className: "kbd-footer-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
  /* @__PURE__ */ jsx("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
  /* @__PURE__ */ jsx("polyline", { points: "7 10 12 15 17 10" }),
  /* @__PURE__ */ jsx("line", { x1: "12", y1: "15", x2: "12", y2: "3" })
] });
var UploadIcon = () => /* @__PURE__ */ jsxs("svg", { className: "kbd-footer-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
  /* @__PURE__ */ jsx("path", { d: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" }),
  /* @__PURE__ */ jsx("polyline", { points: "17 8 12 3 7 8" }),
  /* @__PURE__ */ jsx("line", { x1: "12", y1: "3", x2: "12", y2: "15" })
] });
var ResetIcon = () => /* @__PURE__ */ jsxs("svg", { className: "kbd-footer-icon", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [
  /* @__PURE__ */ jsx("path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }),
  /* @__PURE__ */ jsx("path", { d: "M3 3v5h5" })
] });
var TooltipContext = createContext(DefaultTooltip);
function parseActionId(actionId) {
  const colonIndex = actionId.indexOf(":");
  if (colonIndex > 0) {
    return { group: actionId.slice(0, colonIndex), name: actionId.slice(colonIndex + 1) };
  }
  return { group: "General", name: actionId };
}
function organizeShortcuts(keymap, labels, descriptions, groupNames, groupOrder, actionRegistry, showUnbound = true, modesMap, activeMode, getEffectiveMode, registeredActions) {
  const actionBindings = getActionBindings(keymap);
  const groupMap = /* @__PURE__ */ new Map();
  const includedActions = /* @__PURE__ */ new Set();
  const getGroupName = (actionId) => {
    let groupKey;
    const actionMode = getEffectiveMode ? getEffectiveMode(actionId) : actionRegistry?.[actionId]?.mode;
    if (actionMode && modesMap) {
      const mode = modesMap.get(actionMode);
      if (mode) return mode.config.label;
    }
    const registeredGroup = actionRegistry?.[actionId]?.group;
    if (registeredGroup) {
      groupKey = registeredGroup;
    } else {
      groupKey = parseActionId(actionId).group;
    }
    return groupNames?.[groupKey] ?? groupKey;
  };
  const getModeForAction = (actionId) => {
    const actionMode = getEffectiveMode ? getEffectiveMode(actionId) : actionRegistry?.[actionId]?.mode;
    if (!actionMode || !modesMap) return void 0;
    const mode = modesMap.get(actionMode);
    if (!mode) return void 0;
    const activationActionId = `${ACTION_MODE_PREFIX}${actionMode}`;
    const activationBindings = actionBindings.get(activationActionId) ?? [];
    return {
      id: actionMode,
      color: mode.config.color,
      active: activeMode === actionMode,
      activationBindings
    };
  };
  for (const [actionId, bindings] of actionBindings) {
    if (actionRegistry?.[actionId]?.hideFromModal) continue;
    includedActions.add(actionId);
    const { name } = parseActionId(actionId);
    const groupName = getGroupName(actionId);
    if (!groupMap.has(groupName)) {
      groupMap.set(groupName, { name: groupName, shortcuts: [], mode: getModeForAction(actionId) });
    }
    groupMap.get(groupName).shortcuts.push({
      type: "action",
      actionId,
      label: labels?.[actionId] ?? actionRegistry?.[actionId]?.label ?? name,
      description: descriptions?.[actionId] ?? actionRegistry?.[actionId]?.description,
      bindings
    });
  }
  if (actionRegistry && showUnbound) {
    for (const [actionId, action] of Object.entries(actionRegistry)) {
      if (includedActions.has(actionId)) continue;
      if (action.hideFromModal) continue;
      const { name } = parseActionId(actionId);
      const groupName = getGroupName(actionId);
      if (!groupMap.has(groupName)) {
        groupMap.set(groupName, { name: groupName, shortcuts: [], mode: getModeForAction(actionId) });
      }
      groupMap.get(groupName).shortcuts.push({
        type: "action",
        actionId,
        label: labels?.[actionId] ?? action.label ?? name,
        description: descriptions?.[actionId] ?? action.description,
        bindings: []
        // No bindings
      });
    }
  }
  const getSortKey = (entry) => {
    const actionId = entry.type === "action" ? entry.actionId : entry.type === "arrowGroup" ? entry.actionIds.left : entry.actionIds[0];
    const order = actionRegistry?.[actionId]?.sortOrder ?? 0;
    const registeredAt = registeredActions?.get(actionId)?.registeredAt ?? 0;
    return { order, registeredAt };
  };
  for (const group of groupMap.values()) {
    group.shortcuts.sort((a, b) => {
      const ak = getSortKey(a);
      const bk = getSortKey(b);
      if (ak.order !== bk.order) return ak.order - bk.order;
      return ak.registeredAt - bk.registeredAt;
    });
  }
  if (actionRegistry) {
    for (const group of groupMap.values()) {
      const arrowGroups = /* @__PURE__ */ new Map();
      for (const entry of group.shortcuts) {
        if (entry.type !== "action") continue;
        const ag = actionRegistry[entry.actionId]?.arrowGroup;
        if (!ag) continue;
        if (!arrowGroups.has(ag.groupId)) {
          arrowGroups.set(ag.groupId, { entries: [], directions: /* @__PURE__ */ new Set() });
        }
        const g = arrowGroups.get(ag.groupId);
        g.entries.push(entry);
        g.directions.add(ag.direction);
      }
      const toRemove = /* @__PURE__ */ new Set();
      const toInsert = [];
      for (const [groupId, { entries, directions }] of arrowGroups) {
        if (directions.size !== 4) continue;
        const firstEntry = entries[0];
        const label = firstEntry.label.replace(/\s+(left|right|up|down)$/i, "");
        const actionIds = {};
        const extraBindings = {};
        let modifierPrefix = "";
        for (const entry of entries) {
          const ag = actionRegistry[entry.actionId].arrowGroup;
          actionIds[ag.direction] = entry.actionId;
          const arrowKey = `arrow${ag.direction}`;
          const extras = [];
          for (const b of entry.bindings) {
            if (b.endsWith(arrowKey)) {
              const prefix = b.slice(0, b.length - arrowKey.length);
              if (ag.direction === "left") {
                modifierPrefix = prefix;
              }
            } else {
              extras.push(b);
            }
          }
          if (extras.length > 0) {
            extraBindings[ag.direction] = extras;
          }
          toRemove.add(entry.actionId);
        }
        const firstIndex = group.shortcuts.findIndex(
          (s) => s.type === "action" && s.actionId === entries[0].actionId
        );
        toInsert.push({
          index: firstIndex,
          entry: {
            type: "arrowGroup",
            groupId,
            label,
            description: firstEntry.description,
            actionIds,
            modifierPrefix,
            extraBindings
          }
        });
      }
      if (toRemove.size > 0) {
        group.shortcuts = group.shortcuts.filter(
          (s) => s.type !== "action" || !toRemove.has(s.actionId)
        );
        toInsert.sort((a, b) => b.index - a.index);
        for (const { entry } of toInsert) {
          let insertIdx = group.shortcuts.findIndex((s) => {
            const sId = s.type === "action" ? s.actionId : s.type === "arrowGroup" ? s.groupId : s.type === "actionPair" ? s.pairId : s.tripletId;
            return sId.localeCompare(entry.groupId) > 0;
          });
          if (insertIdx === -1) insertIdx = group.shortcuts.length;
          group.shortcuts.splice(insertIdx, 0, entry);
        }
      }
    }
    for (const group of groupMap.values()) {
      const pairs = /* @__PURE__ */ new Map();
      for (const entry of group.shortcuts) {
        if (entry.type !== "action") continue;
        const ap = actionRegistry[entry.actionId]?.actionPair;
        if (!ap) continue;
        if (!pairs.has(ap.pairId)) {
          pairs.set(ap.pairId, { entries: [], indices: /* @__PURE__ */ new Set() });
        }
        const p = pairs.get(ap.pairId);
        p.entries.push(entry);
        p.indices.add(ap.index);
      }
      const toRemovePair = /* @__PURE__ */ new Set();
      const toInsertPair = [];
      for (const [pairId, { entries, indices }] of pairs) {
        if (indices.size !== 2) continue;
        entries.sort((a, b) => {
          const ai = actionRegistry[a.actionId].actionPair.index;
          const bi = actionRegistry[b.actionId].actionPair.index;
          return ai - bi;
        });
        const label = actionRegistry[entries[0].actionId].actionPair.label ?? entries[0].label.replace(/\s+[ab]$/i, "");
        toInsertPair.push({
          type: "actionPair",
          pairId,
          label,
          description: entries[0].description,
          actionIds: [entries[0].actionId, entries[1].actionId],
          bindings: [entries[0].bindings, entries[1].bindings]
        });
        for (const entry of entries) {
          toRemovePair.add(entry.actionId);
        }
      }
      if (toRemovePair.size > 0) {
        group.shortcuts = group.shortcuts.filter(
          (s) => s.type !== "action" || !toRemovePair.has(s.actionId)
        );
        for (const entry of toInsertPair) {
          let insertIdx = group.shortcuts.findIndex((s) => {
            const sId = s.type === "action" ? s.actionId : s.type === "arrowGroup" ? s.groupId : s.type === "actionPair" ? s.pairId : s.tripletId;
            return sId.localeCompare(entry.pairId) > 0;
          });
          if (insertIdx === -1) insertIdx = group.shortcuts.length;
          group.shortcuts.splice(insertIdx, 0, entry);
        }
      }
    }
    for (const group of groupMap.values()) {
      const triplets = /* @__PURE__ */ new Map();
      for (const entry of group.shortcuts) {
        if (entry.type !== "action") continue;
        const at = actionRegistry[entry.actionId]?.actionTriplet;
        if (!at) continue;
        if (!triplets.has(at.tripletId)) {
          triplets.set(at.tripletId, { entries: [], indices: /* @__PURE__ */ new Set() });
        }
        const t = triplets.get(at.tripletId);
        t.entries.push(entry);
        t.indices.add(at.index);
      }
      const toRemoveTriplet = /* @__PURE__ */ new Set();
      const toInsertTriplet = [];
      for (const [tripletId, { entries, indices }] of triplets) {
        if (indices.size !== 3) continue;
        entries.sort((a, b) => {
          const ai = actionRegistry[a.actionId].actionTriplet.index;
          const bi = actionRegistry[b.actionId].actionTriplet.index;
          return ai - bi;
        });
        const label = actionRegistry[entries[0].actionId].actionTriplet.label ?? entries[0].label.replace(/\s+[abc]$/i, "");
        toInsertTriplet.push({
          type: "actionTriplet",
          tripletId,
          label,
          description: entries[0].description,
          actionIds: [entries[0].actionId, entries[1].actionId, entries[2].actionId],
          bindings: [entries[0].bindings, entries[1].bindings, entries[2].bindings]
        });
        for (const entry of entries) {
          toRemoveTriplet.add(entry.actionId);
        }
      }
      if (toRemoveTriplet.size > 0) {
        group.shortcuts = group.shortcuts.filter(
          (s) => s.type !== "action" || !toRemoveTriplet.has(s.actionId)
        );
        for (const entry of toInsertTriplet) {
          let insertIdx = group.shortcuts.findIndex((s) => {
            const sId = s.type === "action" ? s.actionId : s.type === "arrowGroup" ? s.groupId : s.type === "actionPair" ? s.pairId : s.tripletId;
            return sId.localeCompare(entry.tripletId) > 0;
          });
          if (insertIdx === -1) insertIdx = group.shortcuts.length;
          group.shortcuts.splice(insertIdx, 0, entry);
        }
      }
    }
  }
  const groups = Array.from(groupMap.values());
  if (groupOrder) {
    groups.sort((a, b) => {
      const aIdx = groupOrder.indexOf(a.name);
      const bIdx = groupOrder.indexOf(b.name);
      if (aIdx === -1 && bIdx === -1) return a.name.localeCompare(b.name);
      if (aIdx === -1) return 1;
      if (bIdx === -1) return -1;
      return aIdx - bIdx;
    });
  } else {
    groups.sort((a, b) => {
      if (a.name === "General") return 1;
      if (b.name === "General") return -1;
      if (a.mode && !b.mode) return 1;
      if (!a.mode && b.mode) return -1;
      return a.name.localeCompare(b.name);
    });
  }
  return groups;
}
function KeyDisplay({
  combo,
  className
}) {
  return /* @__PURE__ */ jsxs("span", { className, children: [
    renderModifierIcons(combo.modifiers),
    renderKeyContent(combo.key)
  ] });
}
function SeqElemDisplay({ elem, className }) {
  const Tooltip = useContext(TooltipContext);
  if (elem.type === "digit") {
    return /* @__PURE__ */ jsx(Tooltip, { title: "Any single digit (0-9)", children: /* @__PURE__ */ jsx("span", { className: `kbd-placeholder ${className || ""}`, children: "#" }) });
  }
  if (elem.type === "digits") {
    return /* @__PURE__ */ jsx(Tooltip, { title: "One or more digits (0-9)", children: /* @__PURE__ */ jsx("span", { className: `kbd-placeholder ${className || ""}`, children: "##" }) });
  }
  if (elem.type === "float") {
    return /* @__PURE__ */ jsx(Tooltip, { title: "A number (integer or decimal)", children: /* @__PURE__ */ jsx("span", { className: `kbd-placeholder ${className || ""}`, children: "#.#" }) });
  }
  return /* @__PURE__ */ jsx(KeyDisplay, { combo: { key: elem.key, modifiers: elem.modifiers }, className });
}
var CONFLICT_RELATIONS = [
  ["conflicts with: ", "also matches"],
  ["has prefix: ", "shares a prefix with"],
  ["prefix of: ", "is a prefix of"]
];
function conflictLines(actionId, conflictActions, keymap, actionRegistry) {
  const nameOf = (id) => {
    const action = actionRegistry?.[id];
    if (!action?.label) return void 0;
    return action.owner ? `${action.label} \xB7 ${action.owner}` : action.label;
  };
  const labelFor = (key) => {
    const a = keymap[key];
    const ids = Array.isArray(a) ? a : a != null ? [a] : [];
    const labels = ids.map(nameOf).filter((l) => !!l);
    return labels.length ? ` (${labels.join(", ")})` : "";
  };
  const lines = [];
  const seen = /* @__PURE__ */ new Set();
  const alsoTriggers = [];
  for (const entry of conflictActions) {
    const relation = CONFLICT_RELATIONS.find(([prefix]) => entry.startsWith(prefix));
    if (relation) {
      const otherKey = entry.slice(relation[0].length);
      const line = `${relation[1]} ${formatBinding(otherKey)}${labelFor(otherKey)}`;
      if (!seen.has(line)) {
        seen.add(line);
        lines.push(line);
      }
    } else if (entry !== actionId) {
      const label = nameOf(entry);
      if (label && !alsoTriggers.includes(label)) alsoTriggers.push(label);
    }
  }
  if (alsoTriggers.length) lines.unshift(`also triggers ${alsoTriggers.join(", ")}`);
  return lines;
}
function formatConflictTitle(lines) {
  if (!lines.length) return "";
  return `Binding conflict:
${lines.map((l) => `\u2022 ${l}`).join("\n")}`;
}
function buildConflictTitle(actionId, conflictActions, keymap, actionRegistry) {
  return formatConflictTitle(conflictLines(actionId, conflictActions, keymap, actionRegistry));
}
function BindingDisplay({
  binding,
  className,
  editable,
  isEditing,
  isConflict,
  conflictDetails,
  isPendingConflict,
  isDefault,
  onEdit,
  onRemove,
  onAdd,
  pendingKeys,
  activeKeys,
  timeoutDuration = DEFAULT_SEQUENCE_TIMEOUT
}) {
  const Tooltip = useContext(TooltipContext);
  const sequence = parseHotkeyString(binding);
  const keySeq = parseKeySeq(binding);
  let kbdClassName = "kbd-kbd";
  if (editable && !isEditing) kbdClassName += " editable";
  if (isEditing) kbdClassName += " editing";
  if (isConflict) kbdClassName += " conflict";
  if (isPendingConflict) kbdClassName += " pending-conflict";
  if (isDefault) kbdClassName += " default-binding";
  if (className) kbdClassName += " " + className;
  const handleClick = editable && onEdit ? onEdit : void 0;
  if (isEditing) {
    let content;
    if (pendingKeys && pendingKeys.length > 0) {
      content = /* @__PURE__ */ jsxs(Fragment$1, { children: [
        pendingKeys.map((combo, i) => /* @__PURE__ */ jsxs(Fragment, { children: [
          i > 0 && /* @__PURE__ */ jsx("span", { className: "kbd-sequence-sep", children: " " }),
          /* @__PURE__ */ jsx(KeyDisplay, { combo })
        ] }, i)),
        activeKeys && activeKeys.key && /* @__PURE__ */ jsxs(Fragment$1, { children: [
          /* @__PURE__ */ jsx("span", { className: "kbd-sequence-sep", children: " \u2192 " }),
          /* @__PURE__ */ jsx(KeyDisplay, { combo: activeKeys })
        ] }),
        /* @__PURE__ */ jsx("span", { children: "..." })
      ] });
    } else if (activeKeys && activeKeys.key) {
      content = /* @__PURE__ */ jsxs(Fragment$1, { children: [
        /* @__PURE__ */ jsx(KeyDisplay, { combo: activeKeys }),
        /* @__PURE__ */ jsx("span", { children: "..." })
      ] });
    } else {
      content = "...";
    }
    return /* @__PURE__ */ jsxs("kbd", { className: kbdClassName, tabIndex: editable ? 0 : void 0, children: [
      content,
      pendingKeys && pendingKeys.length > 0 && Number.isFinite(timeoutDuration) && /* @__PURE__ */ jsx(
        "span",
        {
          className: "kbd-timeout-bar",
          style: { animationDuration: `${timeoutDuration}ms` }
        },
        pendingKeys.length
      )
    ] });
  }
  const kbdEl = /* @__PURE__ */ jsxs("kbd", { className: kbdClassName, onClick: handleClick, tabIndex: editable ? 0 : void 0, onKeyDown: editable && onEdit ? (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onEdit();
    }
  } : void 0, children: [
    keySeq.length > 1 ? keySeq.map((elem, i) => /* @__PURE__ */ jsxs(Fragment, { children: [
      i > 0 && /* @__PURE__ */ jsx("span", { className: "kbd-sequence-sep", children: " " }),
      /* @__PURE__ */ jsx(SeqElemDisplay, { elem })
    ] }, i)) : keySeq.length === 1 ? /* @__PURE__ */ jsx(SeqElemDisplay, { elem: keySeq[0] }) : (
      // Fallback for legacy parsing
      /* @__PURE__ */ jsx(KeyDisplay, { combo: sequence[0] })
    ),
    editable && onRemove && /* @__PURE__ */ jsx(
      "button",
      {
        className: "kbd-remove-btn",
        onClick: (e) => {
          e.stopPropagation();
          onRemove();
        },
        "aria-label": "Remove binding",
        children: "\xD7"
      }
    ),
    editable && onAdd && /* @__PURE__ */ jsx(
      "button",
      {
        className: "kbd-add-inline-btn",
        onClick: (e) => {
          e.stopPropagation();
          onAdd();
        },
        "aria-label": "Add binding",
        children: "+"
      }
    )
  ] });
  return isConflict && conflictDetails ? /* @__PURE__ */ jsx(Tooltip, { title: conflictDetails, children: kbdEl }) : kbdEl;
}
function parseModifierPrefix(prefix) {
  const p = prefix.toLowerCase();
  return {
    ctrl: p.includes("ctrl"),
    alt: p.includes("alt"),
    shift: p.includes("shift"),
    meta: p.includes("meta")
  };
}
var DIRECTION_ICONS = { left: Left, right: Right, up: Up, down: Down };
var DIRECTION_ORDER = ["left", "right", "up", "down"];
function ArrowGroupRow({
  entry,
  editable,
  TooltipComponent: Tooltip,
  onStartEditing,
  renderExtraBindings,
  arrowGroupEditState,
  arrowGroupActiveKeys,
  conflicts,
  keymap,
  actionRegistry,
  ArrowIconComponent
}) {
  const isEditing = arrowGroupEditState?.groupId === entry.groupId;
  const modifiers = parseModifierPrefix(entry.modifierPrefix);
  const hasModifiers = modifiers.ctrl || modifiers.alt || modifiers.shift || modifiers.meta;
  const arrowKeys = {
    left: "arrowleft",
    right: "arrowright",
    up: "arrowup",
    down: "arrowdown"
  };
  const hasConflict = DIRECTION_ORDER.some((dir) => {
    const binding = `${entry.modifierPrefix}${arrowKeys[dir]}`;
    return conflicts.has(binding);
  });
  const conflictDetails = (() => {
    if (!hasConflict) return void 0;
    const lines = [];
    const seen = /* @__PURE__ */ new Set();
    for (const dir of DIRECTION_ORDER) {
      const binding = `${entry.modifierPrefix}${arrowKeys[dir]}`;
      const conflictActions = conflicts.get(binding);
      if (conflictActions && conflictActions.length > 1) {
        for (const line of conflictLines(entry.actionIds[dir], conflictActions, keymap, actionRegistry)) {
          if (!seen.has(line)) {
            seen.add(line);
            lines.push(line);
          }
        }
      }
    }
    return formatConflictTitle(lines) || void 0;
  })();
  const hasExtras = DIRECTION_ORDER.some((d) => (entry.extraBindings[d]?.length ?? 0) > 0);
  const renderArrows = () => {
    if (ArrowIconComponent) {
      return /* @__PURE__ */ jsx(ArrowIconComponent, { className: "kbd-key-icon kbd-arrow-group-compact" });
    }
    return /* @__PURE__ */ jsx("span", { className: "kbd-arrow-group-arrows", children: DIRECTION_ORDER.map((dir) => {
      const Icon = DIRECTION_ICONS[dir];
      return /* @__PURE__ */ jsx(Icon, { className: "kbd-key-icon" }, dir);
    }) });
  };
  const kbdEl = /* @__PURE__ */ jsx(
    "kbd",
    {
      className: `kbd-kbd kbd-arrow-group-binding${editable ? " editable" : ""}${isEditing ? " editing" : ""}${hasConflict ? " conflict" : ""}`,
      onClick: editable ? () => onStartEditing(entry.groupId) : void 0,
      tabIndex: editable ? 0 : void 0,
      onKeyDown: editable ? (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onStartEditing(entry.groupId);
        }
      } : void 0,
      children: isEditing ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
        arrowGroupActiveKeys && (arrowGroupActiveKeys.modifiers.ctrl || arrowGroupActiveKeys.modifiers.alt || arrowGroupActiveKeys.modifiers.shift || arrowGroupActiveKeys.modifiers.meta) ? /* @__PURE__ */ jsx(Fragment$1, { children: renderModifierIcons(arrowGroupActiveKeys.modifiers) }) : null,
        renderArrows(),
        /* @__PURE__ */ jsx("span", { children: "..." })
      ] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
        hasModifiers && /* @__PURE__ */ jsx(Fragment$1, { children: renderModifierIcons(modifiers) }),
        renderArrows()
      ] })
    }
  );
  return /* @__PURE__ */ jsxs("div", { className: "kbd-action kbd-arrow-group-row", "data-arrow-group": entry.groupId, children: [
    entry.description ? /* @__PURE__ */ jsx(Tooltip, { title: entry.description, children: /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: entry.label }) }) : /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: entry.label }),
    /* @__PURE__ */ jsxs("span", { className: "kbd-action-bindings", children: [
      hasConflict && conflictDetails ? /* @__PURE__ */ jsx(Tooltip, { title: conflictDetails, children: kbdEl }) : kbdEl,
      hasExtras && DIRECTION_ORDER.map((dir) => {
        const extras = entry.extraBindings[dir];
        if (!extras || extras.length === 0) return null;
        return /* @__PURE__ */ jsx(Fragment, { children: renderExtraBindings(entry.actionIds[dir], extras) }, dir);
      })
    ] })
  ] });
}
function ActionPairRow({
  entry,
  renderCell,
  TooltipComponent: Tooltip
}) {
  return /* @__PURE__ */ jsxs("div", { className: "kbd-action kbd-action-pair-row", "data-action-pair": entry.pairId, children: [
    entry.description ? /* @__PURE__ */ jsx(Tooltip, { title: entry.description, children: /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: entry.label }) }) : /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: entry.label }),
    /* @__PURE__ */ jsxs("span", { className: "kbd-action-bindings", children: [
      renderCell(entry.actionIds[0], entry.bindings[0]),
      /* @__PURE__ */ jsx("span", { className: "kbd-action-pair-sep", children: "/" }),
      renderCell(entry.actionIds[1], entry.bindings[1])
    ] })
  ] });
}
function ActionTripletRow({
  entry,
  renderCell,
  TooltipComponent: Tooltip
}) {
  return /* @__PURE__ */ jsxs("div", { className: "kbd-action kbd-action-triplet-row", "data-action-triplet": entry.tripletId, children: [
    entry.description ? /* @__PURE__ */ jsx(Tooltip, { title: entry.description, children: /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: entry.label }) }) : /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: entry.label }),
    /* @__PURE__ */ jsxs("span", { className: "kbd-action-bindings", children: [
      renderCell(entry.actionIds[0], entry.bindings[0]),
      /* @__PURE__ */ jsx("span", { className: "kbd-action-pair-sep", children: "/" }),
      renderCell(entry.actionIds[1], entry.bindings[1]),
      /* @__PURE__ */ jsx("span", { className: "kbd-action-pair-sep", children: "/" }),
      renderCell(entry.actionIds[2], entry.bindings[2])
    ] })
  ] });
}
var USER_MODE_COLORS = ["#ff9800", "#ab47bc", "#26a69a", "#ef5350", "#5c6bc0", "#9ccc65"];
function ModesSection({ modeGroups, modes, editable, allowNewModes, registry, actionRegistry, renderShortcutEntry, renderCell }) {
  const [addingToMode, setAddingToMode] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [form, setForm] = useState(null);
  const searchInputRef = useRef(null);
  const {
    getEffectiveMode,
    addActionToMode,
    removeActionFromMode,
    getBindingsForAction,
    modeCustomizations,
    createUserMode,
    updateUserMode,
    deleteUserMode
  } = registry;
  const userModes = modeCustomizations.userModes;
  const modeEntries = useMemo(() => {
    const grouped = new Set(modeGroups.map((g) => g.mode.id));
    const empty = [];
    for (const [id, mode] of modes) {
      if (grouped.has(id)) continue;
      empty.push({
        name: mode.config.label,
        shortcuts: [],
        mode: {
          id,
          color: mode.config.color,
          active: false,
          activationBindings: getBindingsForAction(`${ACTION_MODE_PREFIX}${id}`)
        }
      });
    }
    return [...modeGroups, ...empty];
  }, [modeGroups, modes, getBindingsForAction]);
  const submitForm = useCallback(() => {
    if (!form) return;
    const label = form.label.trim();
    if (!label) return;
    if (form.modeId) {
      updateUserMode(form.modeId, { label, color: form.color });
    } else {
      const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "mode";
      let id = `user:${slug}`;
      for (let n = 2; modes.has(id) || userModes[id]; n++) id = `user:${slug}-${n}`;
      createUserMode(id, { label, color: form.color, actions: [] });
    }
    setForm(null);
  }, [form, modes, userModes, createUserMode, updateUserMode]);
  const renderForm = () => form && /* @__PURE__ */ jsxs(
    "form",
    {
      className: "kbd-modes-form",
      onSubmit: (e) => {
        e.preventDefault();
        submitForm();
      },
      children: [
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "color",
            className: "kbd-modes-form-color",
            "aria-label": "Mode color",
            value: form.color,
            onChange: (e) => setForm({ ...form, color: e.target.value })
          }
        ),
        /* @__PURE__ */ jsx(
          "input",
          {
            type: "text",
            className: "kbd-modes-form-label",
            placeholder: "Mode name",
            "aria-label": "Mode name",
            autoFocus: true,
            value: form.label,
            onChange: (e) => setForm({ ...form, label: e.target.value }),
            onKeyDown: (e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setForm(null);
              }
            }
          }
        ),
        /* @__PURE__ */ jsx("button", { type: "submit", className: "kbd-modes-form-save", disabled: !form.label.trim(), children: form.modeId ? "Save" : "Create" }),
        /* @__PURE__ */ jsx("button", { type: "button", className: "kbd-modes-form-cancel", onClick: () => setForm(null), children: "Cancel" })
      ]
    }
  );
  useEffect(() => {
    if (addingToMode && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [addingToMode]);
  const globalActions = useMemo(() => {
    return Object.entries(actionRegistry).filter(([id, action]) => {
      if (id.startsWith(ACTION_MODE_PREFIX)) return false;
      if (action.hideFromModal) return false;
      return !getEffectiveMode(id);
    }).map(([id, action]) => ({ id, label: action.label }));
  }, [actionRegistry, getEffectiveMode]);
  const filteredGlobalActions = useMemo(() => {
    if (!searchQuery) return globalActions;
    const q = searchQuery.toLowerCase();
    return globalActions.filter(
      (a) => a.id.toLowerCase().includes(q) || a.label.toLowerCase().includes(q)
    );
  }, [globalActions, searchQuery]);
  useEffect(() => {
    setSelectedIndex(-1);
  }, [filteredGlobalActions]);
  const addAction = useCallback((actionId, modeId) => {
    addActionToMode(actionId, modeId);
    setAddingToMode(null);
    setSearchQuery("");
    setSelectedIndex(-1);
  }, [addActionToMode]);
  return /* @__PURE__ */ jsxs("div", { className: "kbd-modes-section", children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-modes-title-row", children: [
      /* @__PURE__ */ jsx("h3", { className: "kbd-modes-title", children: "Modes" }),
      editable && allowNewModes && !form && /* @__PURE__ */ jsx(
        "button",
        {
          className: "kbd-modes-new-btn",
          onClick: () => setForm({
            modeId: null,
            label: "",
            color: USER_MODE_COLORS[Object.keys(userModes).length % USER_MODE_COLORS.length]
          }),
          children: "+ New mode"
        }
      )
    ] }),
    form?.modeId === null && renderForm(),
    modeEntries.map((group) => {
      const mode = group.mode;
      const isUserMode = !!userModes[mode.id];
      return /* @__PURE__ */ jsxs(
        "div",
        {
          className: "kbd-modes-entry",
          "data-mode-id": mode.id,
          style: mode.color ? { "--kbd-mode-color": mode.color } : void 0,
          children: [
            form?.modeId === mode.id ? renderForm() : /* @__PURE__ */ jsxs("div", { className: "kbd-modes-header", children: [
              /* @__PURE__ */ jsx("span", { className: "kbd-modes-label", style: mode.color ? { color: mode.color } : void 0, children: group.name }),
              editable ? (
                // Activation bindings, editable like any other binding
                /* @__PURE__ */ jsx("span", { className: "kbd-modes-binding kbd-modes-activation", children: renderCell(`${ACTION_MODE_PREFIX}${mode.id}`, mode.activationBindings) })
              ) : mode.activationBindings.map((binding) => /* @__PURE__ */ jsx("kbd", { className: "kbd-kbd kbd-modes-binding", children: parseKeySeq(binding).map((elem, i) => /* @__PURE__ */ jsxs(Fragment, { children: [
                i > 0 && /* @__PURE__ */ jsx("span", { className: "kbd-sequence-sep", children: " " }),
                /* @__PURE__ */ jsx(SeqElemDisplay, { elem })
              ] }, i)) }, binding)),
              mode.color && /* @__PURE__ */ jsx("span", { className: "kbd-modes-color", style: { backgroundColor: mode.color } }),
              editable && isUserMode && /* @__PURE__ */ jsxs("span", { className: "kbd-modes-user-actions", children: [
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    className: "kbd-modes-edit",
                    onClick: () => setForm({ modeId: mode.id, label: group.name, color: mode.color ?? USER_MODE_COLORS[0] }),
                    "aria-label": `Edit ${group.name} mode`,
                    children: "Edit"
                  }
                ),
                /* @__PURE__ */ jsx(
                  "button",
                  {
                    className: "kbd-modes-delete",
                    onClick: () => deleteUserMode(mode.id),
                    "aria-label": `Delete ${group.name} mode`,
                    children: "Delete"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "kbd-modes-shortcuts", children: [
              group.shortcuts.map((entry) => {
                const entryKey = entry.type === "action" ? entry.actionId : entry.type === "arrowGroup" ? entry.groupId : entry.type === "actionPair" ? entry.pairId : entry.tripletId;
                const actionIdForRemove = entry.type === "action" ? entry.actionId : entry.type === "arrowGroup" ? entry.actionIds.left : entry.actionIds[0];
                const entryLabel = entry.label;
                return /* @__PURE__ */ jsxs("div", { className: "kbd-modes-action-row", children: [
                  renderShortcutEntry(entry),
                  editable && /* @__PURE__ */ jsx(
                    "button",
                    {
                      className: "kbd-modes-remove",
                      onClick: () => removeActionFromMode(actionIdForRemove, mode.id),
                      "aria-label": `Remove ${entryLabel} from ${group.name}`,
                      title: "Remove from mode",
                      children: "\xD7"
                    }
                  )
                ] }, entryKey);
              }),
              group.shortcuts.length === 0 && /* @__PURE__ */ jsx("div", { className: "kbd-modes-empty", children: "No actions" })
            ] }),
            editable && (addingToMode === mode.id ? /* @__PURE__ */ jsxs("div", { className: "kbd-modes-add-panel", children: [
              /* @__PURE__ */ jsx(
                "input",
                {
                  ref: searchInputRef,
                  type: "text",
                  className: "kbd-modes-search",
                  placeholder: "Search actions...",
                  value: searchQuery,
                  onChange: (e) => setSearchQuery(e.target.value),
                  onKeyDown: (e) => {
                    const items = filteredGlobalActions.slice(0, 8);
                    if (e.key === "Escape") {
                      setAddingToMode(null);
                      setSearchQuery("");
                      setSelectedIndex(-1);
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1));
                    } else if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setSelectedIndex((prev) => Math.max(prev - 1, -1));
                    } else if (e.key === "Enter" && selectedIndex >= 0 && selectedIndex < items.length) {
                      e.preventDefault();
                      addAction(items[selectedIndex].id, mode.id);
                    }
                  }
                }
              ),
              /* @__PURE__ */ jsxs("ul", { className: "kbd-modes-search-results", children: [
                filteredGlobalActions.slice(0, 8).map((action, i) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(
                  "button",
                  {
                    className: `kbd-modes-search-item${i === selectedIndex ? " selected" : ""}`,
                    onClick: () => addAction(action.id, mode.id),
                    children: action.label
                  }
                ) }, action.id)),
                filteredGlobalActions.length === 0 && /* @__PURE__ */ jsx("li", { className: "kbd-modes-no-results", children: "No global actions found" })
              ] })
            ] }) : /* @__PURE__ */ jsx(
              "button",
              {
                className: "kbd-modes-add-btn",
                onClick: () => {
                  setAddingToMode(mode.id);
                  setSearchQuery("");
                  setSelectedIndex(-1);
                },
                children: "+ Add action..."
              }
            ))
          ]
        },
        mode.id
      );
    })
  ] });
}
function ShortcutsModalBody({
  keymap: keymapProp,
  defaults: defaultsProp,
  labels: labelsProp,
  descriptions: descriptionsProp,
  groups: groupNamesProp,
  groupOrder,
  groupRenderers,
  isOpen,
  onClose,
  editable: editableProp = false,
  userModes: userModesProp,
  onBindingChange,
  onBindingAdd,
  onBindingRemove,
  onReset,
  onExport,
  onImport,
  multipleBindings = true,
  children,
  backdropClassName = "kbd-backdrop",
  modalClassName = "kbd-modal",
  title = "Keyboard Shortcuts",
  hint,
  showUnbound,
  TooltipComponent: TooltipComponentProp = DefaultTooltip,
  arrowIcon: arrowIconProp,
  footerContent
}) {
  const ctx = useMaybeHotkeysContext();
  const ArrowIconComponent = useMemo(() => {
    if (!arrowIconProp) return null;
    if (typeof arrowIconProp === "string") {
      switch (arrowIconProp) {
        case "move":
          return ArrowsMove;
        case "dpad":
          return ArrowsDpad;
        case "double":
          return ArrowsDouble;
        default:
          return null;
      }
    }
    return arrowIconProp;
  }, [arrowIconProp]);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasHover = window.matchMedia("(hover: hover)").matches;
    setIsTouchDevice(!hasHover);
  }, []);
  const editable = editableProp && !isTouchDevice;
  const contextLabels = useMemo(() => {
    const registry = ctx?.registry.actionRegistry;
    if (!registry) return void 0;
    const labels2 = {};
    for (const [id, action] of Object.entries(registry)) {
      labels2[id] = action.label;
    }
    return labels2;
  }, [ctx?.registry.actionRegistry]);
  const contextDescriptions = useMemo(() => {
    const registry = ctx?.registry.actionRegistry;
    if (!registry) return void 0;
    const descriptions2 = {};
    for (const [id, action] of Object.entries(registry)) {
      if (action.description) descriptions2[id] = action.description;
    }
    return descriptions2;
  }, [ctx?.registry.actionRegistry]);
  const contextGroups = useMemo(() => {
    const registry = ctx?.registry.actionRegistry;
    if (!registry) return void 0;
    const groups = {};
    for (const action of Object.values(registry)) {
      if (action.group) {
        const prefix = action.group.toLowerCase().replace(/[\s-]/g, "");
        groups[prefix] = action.group;
      }
    }
    return groups;
  }, [ctx?.registry.actionRegistry]);
  const keymap = keymapProp ?? ctx?.registry.keymap ?? {};
  const defaults = defaultsProp;
  const labels = labelsProp ?? contextLabels;
  const descriptions = descriptionsProp ?? contextDescriptions;
  const groupNames = groupNamesProp ?? contextGroups;
  const handleBindingChange = onBindingChange ?? (ctx ? (action, oldKey, newKey) => {
    if (oldKey) ctx.registry.removeBinding(action, oldKey);
    ctx.registry.setBinding(action, newKey);
  } : void 0);
  const handleBindingAdd = onBindingAdd ?? (ctx ? (action, key) => {
    ctx.registry.setBinding(action, key);
  } : void 0);
  const handleBindingRemove = onBindingRemove ?? (ctx ? (action, key) => {
    ctx.registry.removeBinding(action, key);
  } : void 0);
  const handleReset = onReset ?? (ctx ? () => {
    ctx.registry.resetOverrides();
  } : void 0);
  const modalRef = useRef(null);
  const importInputRef = useRef(null);
  const [importError, setImportError] = useState(null);
  const modeCusts = ctx?.registry.modeCustomizations;
  const hasCustomizations = ctx ? Object.keys(ctx.registry.overrides).length > 0 || Object.keys(ctx.registry.removedDefaults).length > 0 || modeCusts && (Object.keys(modeCusts.additions).length > 0 || Object.keys(modeCusts.removals).length > 0 || Object.keys(modeCusts.userModes).length > 0) : false;
  const handleExport = onExport ?? (ctx ? () => {
    const data = ctx.registry.exportBindings();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const appName = ctx.storageKey.replace(/[^a-zA-Z0-9-_]/g, "-");
    a.download = `${appName}-shortcuts-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } : void 0);
  const handleImport = onImport ?? (ctx ? async (file) => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      ctx.registry.importBindings(data);
      setImportError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to import bindings";
      setImportError(message);
    }
  } : void 0);
  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file && handleImport) {
      handleImport(file);
    }
    if (importInputRef.current) {
      importInputRef.current.value = "";
    }
  }, [handleImport]);
  const [editingAction, setEditingAction] = useState(null);
  const [editingKey, setEditingKey] = useState(null);
  const [addingAction, setAddingAction] = useState(null);
  const [addAfterKey, setAddAfterKey] = useState(null);
  const [pendingConflict, setPendingConflict] = useState(null);
  const [hasPendingConflictState, setHasPendingConflictState] = useState(false);
  const [arrowGroupEditState, setArrowGroupEditState] = useState(null);
  const [arrowGroupActiveKeys, setArrowGroupActiveKeys] = useState(null);
  const arrowGroupEditRef = useRef(null);
  const editingActionRef = useRef(null);
  const editingKeyRef = useRef(null);
  const addingActionRef = useRef(null);
  const addAfterKeyRef = useRef(null);
  const setIsEditingBindingRef = useRef(ctx?.setIsEditingBinding);
  setIsEditingBindingRef.current = ctx?.setIsEditingBinding;
  const conflicts = useMemo(() => findConflicts(keymap, ctx?.registry.getEffectiveMode), [keymap, ctx?.registry.getEffectiveMode]);
  const actionBindings = useMemo(() => getActionBindings(keymap), [keymap]);
  const close = useCallback(() => {
    setEditingAction(null);
    setEditingKey(null);
    setAddingAction(null);
    setAddAfterKey(null);
    editingActionRef.current = null;
    editingKeyRef.current = null;
    addingActionRef.current = null;
    addAfterKeyRef.current = null;
    setPendingConflict(null);
    arrowGroupEditRef.current = null;
    setArrowGroupEditState(null);
    setArrowGroupActiveKeys(null);
    onClose();
  }, [onClose]);
  const checkConflict = useCallback((newKey, forAction) => {
    const existingActions = keymap[newKey];
    if (!existingActions) return null;
    const actions = Array.isArray(existingActions) ? existingActions : [existingActions];
    const conflicts2 = actions.filter((a) => a !== forAction);
    return conflicts2.length > 0 ? conflicts2 : null;
  }, [keymap]);
  const combinationsEqual = useCallback((a, b) => {
    return a.key === b.key && a.modifiers.ctrl === b.modifiers.ctrl && a.modifiers.alt === b.modifiers.alt && a.modifiers.shift === b.modifiers.shift && a.modifiers.meta === b.modifiers.meta;
  }, []);
  const isSequencePrefix = useCallback((a, b) => {
    if (a.length >= b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!combinationsEqual(a[i], b[i])) return false;
    }
    return true;
  }, [combinationsEqual]);
  const sequencesEqual = useCallback((a, b) => {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!combinationsEqual(a[i], b[i])) return false;
    }
    return true;
  }, [combinationsEqual]);
  const { isRecording, startRecording, cancel, pendingKeys, activeKeys, sequenceTimeout } = useRecordHotkey({
    onCapture: useCallback(
      (_sequence, display) => {
        const currentAddingAction = addingActionRef.current;
        const currentEditingAction = editingActionRef.current;
        const currentEditingKey = editingKeyRef.current;
        const actionToUpdate = currentAddingAction || currentEditingAction;
        if (!actionToUpdate) return;
        const conflictActions = checkConflict(display.id, actionToUpdate);
        if (conflictActions && conflictActions.length > 0) {
          setPendingConflict({
            action: actionToUpdate,
            key: display.id,
            conflictsWith: conflictActions
          });
          return;
        }
        if (currentAddingAction) {
          handleBindingAdd?.(currentAddingAction, display.id);
        } else if (currentEditingAction && currentEditingKey) {
          handleBindingChange?.(currentEditingAction, currentEditingKey, display.id);
        }
        editingActionRef.current = null;
        editingKeyRef.current = null;
        addingActionRef.current = null;
        addAfterKeyRef.current = null;
        setEditingAction(null);
        setEditingKey(null);
        setAddingAction(null);
        setAddAfterKey(null);
        setIsEditingBindingRef.current?.(false);
      },
      [checkConflict, handleBindingChange, handleBindingAdd]
    ),
    onCancel: useCallback(() => {
      editingActionRef.current = null;
      editingKeyRef.current = null;
      addingActionRef.current = null;
      addAfterKeyRef.current = null;
      setEditingAction(null);
      setEditingKey(null);
      setAddingAction(null);
      setAddAfterKey(null);
      setPendingConflict(null);
      setIsEditingBindingRef.current?.(false);
    }, []),
    // Tab to next/prev editable kbd and start editing
    onTab: useCallback(() => {
      const editables = Array.from(document.querySelectorAll(".kbd-kbd.editable, .kbd-kbd.editing"));
      const current = document.querySelector(".kbd-kbd.editing");
      const currentIndex = current ? editables.indexOf(current) : -1;
      const nextIndex = (currentIndex + 1) % editables.length;
      const next = editables[nextIndex];
      if (next) {
        next.focus();
        next.click();
      }
    }, []),
    onShiftTab: useCallback(() => {
      const editables = Array.from(document.querySelectorAll(".kbd-kbd.editable, .kbd-kbd.editing"));
      const current = document.querySelector(".kbd-kbd.editing");
      const currentIndex = current ? editables.indexOf(current) : -1;
      const prevIndex = currentIndex <= 0 ? editables.length - 1 : currentIndex - 1;
      const prev = editables[prevIndex];
      if (prev) {
        prev.focus();
        prev.click();
      }
    }, []),
    pauseTimeout: pendingConflict !== null || hasPendingConflictState
  });
  const startEditingBinding = useCallback(
    (action, key) => {
      addingActionRef.current = null;
      editingActionRef.current = action;
      editingKeyRef.current = key;
      setAddingAction(null);
      setEditingAction(action);
      setEditingKey(key);
      setPendingConflict(null);
      ctx?.setIsEditingBinding(true);
      startRecording();
    },
    [startRecording, ctx?.setIsEditingBinding]
  );
  const startAddingBinding = useCallback(
    (action) => {
      editingActionRef.current = null;
      editingKeyRef.current = null;
      addingActionRef.current = action;
      addAfterKeyRef.current = null;
      setEditingAction(null);
      setEditingKey(null);
      setAddingAction(action);
      setAddAfterKey(null);
      setPendingConflict(null);
      ctx?.setIsEditingBinding(true);
      startRecording();
    },
    [startRecording, ctx?.setIsEditingBinding]
  );
  const startAddingAfter = useCallback(
    (action, afterKey) => {
      editingActionRef.current = null;
      editingKeyRef.current = null;
      addingActionRef.current = action;
      addAfterKeyRef.current = afterKey;
      setEditingAction(null);
      setEditingKey(null);
      setAddingAction(action);
      setAddAfterKey(afterKey);
      setPendingConflict(null);
      ctx?.setIsEditingBinding(true);
      startRecording();
    },
    [startRecording, ctx?.setIsEditingBinding]
  );
  const startEditing = useCallback(
    (action, bindingIndex) => {
      const bindings = actionBindings.get(action) ?? [];
      if (bindingIndex !== void 0 && bindings[bindingIndex]) {
        startEditingBinding(action, bindings[bindingIndex]);
      } else {
        startAddingBinding(action);
      }
    },
    [actionBindings, startEditingBinding, startAddingBinding]
  );
  const cancelEditing = useCallback(() => {
    cancel();
    editingActionRef.current = null;
    editingKeyRef.current = null;
    addingActionRef.current = null;
    addAfterKeyRef.current = null;
    setEditingAction(null);
    setEditingKey(null);
    setAddingAction(null);
    setAddAfterKey(null);
    setPendingConflict(null);
    ctx?.setIsEditingBinding(false);
  }, [cancel, ctx?.setIsEditingBinding]);
  const startArrowGroupEditing = useCallback((groupId) => {
    dbg.recording("arrow group edit start: %s", groupId);
    cancelEditing();
    arrowGroupEditRef.current = { groupId };
    setArrowGroupEditState({ groupId });
    setArrowGroupActiveKeys(null);
    ctx?.setIsEditingBinding(true);
  }, [cancelEditing, ctx?.setIsEditingBinding]);
  const cancelArrowGroupEditing = useCallback(() => {
    dbg.recording("arrow group edit cancel");
    arrowGroupEditRef.current = null;
    setArrowGroupEditState(null);
    setArrowGroupActiveKeys(null);
    ctx?.setIsEditingBinding(false);
  }, [ctx?.setIsEditingBinding]);
  const removeBinding = useCallback(
    (action, key) => {
      handleBindingRemove?.(action, key);
    },
    [handleBindingRemove]
  );
  const reset = useCallback(() => {
    handleReset?.();
  }, [handleReset]);
  const pendingConflictInfo = useMemo(() => {
    if (!isRecording || pendingKeys.length === 0) {
      return { hasConflict: false, conflictingKeys: /* @__PURE__ */ new Set() };
    }
    const conflictingKeys = /* @__PURE__ */ new Set();
    for (const key of Object.keys(keymap)) {
      if (editingKey && key.toLowerCase() === editingKey.toLowerCase()) continue;
      const keySequence = parseHotkeyString(key);
      if (sequencesEqual(pendingKeys, keySequence)) {
        conflictingKeys.add(key);
        continue;
      }
      if (isSequencePrefix(pendingKeys, keySequence)) {
        conflictingKeys.add(key);
        continue;
      }
      if (isSequencePrefix(keySequence, pendingKeys)) {
        conflictingKeys.add(key);
      }
    }
    return { hasConflict: conflictingKeys.size > 0, conflictingKeys };
  }, [isRecording, pendingKeys, keymap, editingKey, sequencesEqual, isSequencePrefix]);
  useEffect(() => {
    setHasPendingConflictState(pendingConflictInfo.hasConflict);
  }, [pendingConflictInfo.hasConflict]);
  const renderEditableKbd = useCallback(
    (actionId, key, showRemove = false) => {
      const isEditingThis = editingAction === actionId && editingKey === key && !addingAction;
      const conflictActions = conflicts.get(key);
      const isConflict = conflictActions && conflictActions.length > 1;
      const conflictDetails = isConflict ? buildConflictTitle(actionId, conflictActions, keymap, ctx?.registry.actionRegistry) : void 0;
      const isDefault = defaults ? (() => {
        const defaultAction = defaults[key];
        if (!defaultAction) return false;
        const defaultActions = Array.isArray(defaultAction) ? defaultAction : [defaultAction];
        return defaultActions.includes(actionId);
      })() : true;
      const isPendingConflict = pendingConflictInfo.conflictingKeys.has(key);
      const isProtected = ctx?.registry.actionRegistry?.[actionId]?.protected ?? false;
      return /* @__PURE__ */ jsx(
        BindingDisplay,
        {
          binding: key,
          editable,
          isEditing: isEditingThis,
          isConflict,
          conflictDetails,
          isPendingConflict,
          isDefault,
          onEdit: () => {
            if (isRecording && !(editingAction === actionId && editingKey === key)) {
              if (pendingKeys.length > 0) {
                const display = formatCombination(pendingKeys);
                const currentAddingAction = addingActionRef.current;
                const currentEditingAction = editingActionRef.current;
                const currentEditingKey = editingKeyRef.current;
                if (currentAddingAction) {
                  handleBindingAdd?.(currentAddingAction, display.id);
                } else if (currentEditingAction && currentEditingKey) {
                  handleBindingChange?.(currentEditingAction, currentEditingKey, display.id);
                }
              }
              cancel();
            }
            startEditingBinding(actionId, key);
          },
          onRemove: editable && showRemove && !isProtected ? () => removeBinding(actionId, key) : void 0,
          onAdd: editable && multipleBindings ? () => startAddingAfter(actionId, key) : void 0,
          pendingKeys,
          activeKeys,
          timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
        },
        key
      );
    },
    [editingAction, editingKey, addingAction, conflicts, keymap, defaults, editable, startEditingBinding, startAddingAfter, removeBinding, pendingKeys, activeKeys, isRecording, cancel, handleBindingAdd, handleBindingChange, sequenceTimeout, pendingConflictInfo, multipleBindings, ctx?.registry.actionRegistry]
  );
  const renderAddButton = useCallback(
    (actionId) => {
      const isAddingThis = addingAction === actionId;
      if (isAddingThis) {
        return /* @__PURE__ */ jsx(
          BindingDisplay,
          {
            binding: "",
            isEditing: true,
            isPendingConflict: pendingConflictInfo.hasConflict,
            pendingKeys,
            activeKeys,
            timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
          }
        );
      }
      return /* @__PURE__ */ jsx(
        "button",
        {
          className: "kbd-add-btn",
          onClick: () => {
            if (isRecording && !isAddingThis) {
              if (pendingKeys.length > 0) {
                const display = formatCombination(pendingKeys);
                const currentAddingAction = addingActionRef.current;
                const currentEditingAction = editingActionRef.current;
                const currentEditingKey = editingKeyRef.current;
                if (currentAddingAction) {
                  handleBindingAdd?.(currentAddingAction, display.id);
                } else if (currentEditingAction && currentEditingKey) {
                  handleBindingChange?.(currentEditingAction, currentEditingKey, display.id);
                }
              }
              cancel();
            }
            startAddingBinding(actionId);
          },
          children: "+"
        }
      );
    },
    [addingAction, pendingKeys, activeKeys, startAddingBinding, isRecording, cancel, handleBindingAdd, handleBindingChange, sequenceTimeout, pendingConflictInfo]
  );
  const renderCell = useCallback(
    (actionId, keys) => {
      const isAddingThis = addingAction === actionId;
      const showStandaloneAdd = editable && keys.length === 0;
      return /* @__PURE__ */ jsxs("span", { className: "kbd-action-bindings", children: [
        keys.map((key) => /* @__PURE__ */ jsxs(Fragment, { children: [
          renderEditableKbd(actionId, key, true),
          isAddingThis && addAfterKey === key && /* @__PURE__ */ jsx(
            BindingDisplay,
            {
              binding: "",
              isEditing: true,
              isPendingConflict: pendingConflictInfo.hasConflict,
              pendingKeys,
              activeKeys,
              timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
            }
          )
        ] }, key)),
        isAddingThis && addAfterKey === null && /* @__PURE__ */ jsx(
          BindingDisplay,
          {
            binding: "",
            isEditing: true,
            isPendingConflict: pendingConflictInfo.hasConflict,
            pendingKeys,
            activeKeys,
            timeoutDuration: pendingConflictInfo.hasConflict ? Infinity : sequenceTimeout
          }
        ),
        showStandaloneAdd && !isAddingThis && renderAddButton(actionId)
      ] });
    },
    [renderEditableKbd, renderAddButton, editable, addingAction, addAfterKey, pendingKeys, activeKeys, sequenceTimeout, pendingConflictInfo]
  );
  const groupRendererProps = useMemo(() => ({
    renderCell,
    renderEditableKbd,
    renderAddButton,
    startEditing: startEditingBinding,
    startAdding: startAddingBinding,
    removeBinding,
    isRecording,
    editingAction,
    editingKey,
    addingAction
  }), [renderCell, renderEditableKbd, renderAddButton, startEditingBinding, startAddingBinding, removeBinding, isRecording, editingAction, editingKey, addingAction]);
  useHotkeys(
    { escape: "closeShortcuts" },
    { closeShortcuts: close },
    { enabled: isOpen }
  );
  useEffect(() => {
    if (!isOpen || !editingAction && !addingAction) return;
    const handleEscape = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelEditing();
      }
    };
    window.addEventListener("keydown", handleEscape, true);
    return () => window.removeEventListener("keydown", handleEscape, true);
  }, [isOpen, editingAction, addingAction, cancelEditing]);
  useEffect(() => {
    if (!isOpen || !ctx) return;
    const handleMetaK = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        e.stopPropagation();
        close();
        ctx.openOmnibar();
      }
    };
    window.addEventListener("keydown", handleMetaK, true);
    return () => window.removeEventListener("keydown", handleMetaK, true);
  }, [isOpen, ctx, close]);
  useEffect(() => {
    if (isOpen) modalRef.current?.focus();
  }, [isOpen]);
  const handleBackdropClick = useCallback(
    (e) => {
      if (e.target === e.currentTarget) {
        close();
      }
    },
    [close]
  );
  const handleModalClick = useCallback(
    (e) => {
      if (arrowGroupEditState) {
        const target2 = e.target;
        if (!target2.closest(".kbd-arrow-group-binding")) {
          cancelArrowGroupEditing();
        }
        return;
      }
      if (!editingAction && !addingAction) return;
      const target = e.target;
      if (target.closest(".kbd-kbd.editing")) return;
      if (target.closest(".kbd-kbd.editable")) return;
      if (target.closest(".kbd-add-btn")) return;
      if (target.closest(".kbd-add-inline-btn")) return;
      cancelEditing();
    },
    [editingAction, addingAction, cancelEditing, arrowGroupEditState, cancelArrowGroupEditing]
  );
  const effectiveShowUnbound = showUnbound ?? editable;
  const shortcutGroups = useMemo(
    () => organizeShortcuts(keymap, labels, descriptions, groupNames, groupOrder, ctx?.registry.actionRegistry, effectiveShowUnbound, ctx?.modes, ctx?.activeMode, ctx?.registry.getEffectiveMode, ctx?.registry.actions),
    [keymap, labels, descriptions, groupNames, groupOrder, ctx?.registry.actionRegistry, effectiveShowUnbound, ctx?.modes, ctx?.activeMode, ctx?.registry.getEffectiveMode, ctx?.registry.actions]
  );
  useEffect(() => {
    if (!arrowGroupEditState) return;
    const handleKeyDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        cancelArrowGroupEditing();
        return;
      }
      const isArrow = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key);
      if (isArrow || e.key === "Enter") {
        const currentRef = arrowGroupEditRef.current;
        if (!currentRef) return;
        dbg.recording("arrow group confirm: %s (key: %s)", currentRef.groupId, e.key);
        const mods = [];
        if (e.ctrlKey) mods.push("ctrl");
        if (e.altKey) mods.push("alt");
        if (e.shiftKey) mods.push("shift");
        if (e.metaKey) mods.push("meta");
        const modPrefix = mods.length > 0 ? mods.join("+") + "+" : "";
        for (const group of shortcutGroups) {
          for (const entry of group.shortcuts) {
            if (entry.type === "arrowGroup" && entry.groupId === currentRef.groupId) {
              const arrowKeys = {
                left: "arrowleft",
                right: "arrowright",
                up: "arrowup",
                down: "arrowdown"
              };
              for (const dir of DIRECTION_ORDER) {
                const actionId = entry.actionIds[dir];
                const oldArrowBinding = `${entry.modifierPrefix}${arrowKeys[dir]}`;
                const newArrowBinding = `${modPrefix}${arrowKeys[dir]}`;
                if (oldArrowBinding !== newArrowBinding) {
                  handleBindingChange?.(actionId, oldArrowBinding, newArrowBinding);
                }
              }
              break;
            }
          }
        }
        cancelArrowGroupEditing();
        return;
      }
      if (!["Control", "Alt", "Shift", "Meta"].includes(e.key)) {
        cancelArrowGroupEditing();
        return;
      }
      dbg.recording("arrow group modifier update: ctrl=%s alt=%s shift=%s meta=%s", e.ctrlKey, e.altKey, e.shiftKey, e.metaKey);
      setArrowGroupActiveKeys({
        key: "",
        modifiers: {
          ctrl: e.ctrlKey,
          alt: e.altKey,
          shift: e.shiftKey,
          meta: e.metaKey
        }
      });
    };
    const handleKeyUp = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (["Control", "Alt", "Shift", "Meta"].includes(e.key)) {
        setArrowGroupActiveKeys({
          key: "",
          modifiers: {
            ctrl: e.ctrlKey,
            alt: e.altKey,
            shift: e.shiftKey,
            meta: e.metaKey
          }
        });
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("keyup", handleKeyUp, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("keyup", handleKeyUp, true);
    };
  }, [arrowGroupEditState, shortcutGroups, handleBindingChange, cancelArrowGroupEditing]);
  if (!isOpen) return null;
  if (children) {
    return /* @__PURE__ */ jsx(Fragment$1, { children: children({
      groups: shortcutGroups,
      close,
      editable,
      editingAction,
      editingBindingIndex: null,
      // deprecated, use editingKey
      pendingKeys,
      activeKeys,
      conflicts,
      startEditing,
      cancelEditing,
      removeBinding,
      reset
    }) });
  }
  const renderShortcutEntry = (entry) => {
    if (entry.type === "arrowGroup") {
      return /* @__PURE__ */ jsx(
        ArrowGroupRow,
        {
          entry,
          editable,
          TooltipComponent: TooltipComponentProp,
          onStartEditing: startArrowGroupEditing,
          renderExtraBindings: (actionId2, bindings2) => /* @__PURE__ */ jsx(Fragment$1, { children: bindings2.map((key) => renderEditableKbd(actionId2, key, true)) }),
          arrowGroupEditState,
          arrowGroupActiveKeys,
          conflicts,
          keymap,
          actionRegistry: ctx?.registry.actionRegistry,
          ArrowIconComponent
        },
        entry.groupId
      );
    }
    if (entry.type === "actionPair") {
      return /* @__PURE__ */ jsx(
        ActionPairRow,
        {
          entry,
          renderCell,
          TooltipComponent: TooltipComponentProp
        },
        entry.pairId
      );
    }
    if (entry.type === "actionTriplet") {
      return /* @__PURE__ */ jsx(
        ActionTripletRow,
        {
          entry,
          renderCell,
          TooltipComponent: TooltipComponentProp
        },
        entry.tripletId
      );
    }
    const { actionId, label, description, bindings } = entry;
    return /* @__PURE__ */ jsxs("div", { className: "kbd-action", children: [
      description ? /* @__PURE__ */ jsx(TooltipComponentProp, { title: description, children: /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: label }) }) : /* @__PURE__ */ jsx("span", { className: "kbd-action-label", children: label }),
      renderCell(actionId, bindings)
    ] }, actionId);
  };
  const renderGroup = (group) => {
    const customRenderer = groupRenderers?.[group.name];
    if (customRenderer) {
      return customRenderer({ group, ...groupRendererProps });
    }
    return group.shortcuts.map(renderShortcutEntry);
  };
  return /* @__PURE__ */ jsx(TooltipContext.Provider, { value: TooltipComponentProp, children: /* @__PURE__ */ jsx("div", { className: backdropClassName, onClick: handleBackdropClick, children: /* @__PURE__ */ jsxs("div", { ref: modalRef, className: modalClassName, role: "dialog", "aria-modal": "true", "aria-label": "Keyboard shortcuts", tabIndex: -1, onClick: handleModalClick, children: [
    /* @__PURE__ */ jsxs("div", { className: "kbd-modal-header", children: [
      /* @__PURE__ */ jsx("h2", { className: "kbd-modal-title", children: title }),
      /* @__PURE__ */ jsx("button", { className: "kbd-modal-close", onClick: close, "aria-label": "Close", children: "\xD7" })
    ] }),
    hint && /* @__PURE__ */ jsx("p", { className: "kbd-hint", children: hint }),
    importError && /* @__PURE__ */ jsxs("div", { className: "kbd-import-error", children: [
      /* @__PURE__ */ jsx("span", { children: importError }),
      /* @__PURE__ */ jsx("button", { onClick: () => setImportError(null), "aria-label": "Dismiss error", children: "\xD7" })
    ] }),
    shortcutGroups.filter((g) => !g.mode).map((group) => /* @__PURE__ */ jsxs(
      "div",
      {
        className: "kbd-group",
        children: [
          /* @__PURE__ */ jsx("h3", { className: "kbd-group-title", children: group.name }),
          renderGroup(group)
        ]
      },
      group.name
    )),
    ctx && (() => {
      const allowNewModes = userModesProp ?? ctx.modes.size > 0;
      if (ctx.modes.size === 0 && !(editable && allowNewModes)) return null;
      return /* @__PURE__ */ jsx(
        ModesSection,
        {
          modeGroups: shortcutGroups.filter((g) => g.mode),
          modes: ctx.modes,
          editable,
          allowNewModes,
          registry: ctx.registry,
          actionRegistry: ctx.registry.actionRegistry,
          renderShortcutEntry,
          renderCell
        }
      );
    })(),
    editable && (handleExport || handleImport || handleReset) && (footerContent !== null && (footerContent ? footerContent({
      exportBindings: hasCustomizations ? handleExport : void 0,
      importBindings: handleImport ? () => importInputRef.current?.click() : void 0,
      resetBindings: hasCustomizations ? reset : void 0,
      importInputRef,
      handleFileChange
    }) : /* @__PURE__ */ jsxs("div", { className: "kbd-modal-footer", children: [
      handleExport && /* @__PURE__ */ jsx(TooltipComponentProp, { title: hasCustomizations ? "Export bindings" : "No customizations to export", children: /* @__PURE__ */ jsxs(
        "button",
        {
          className: "kbd-footer-btn",
          onClick: handleExport,
          disabled: !hasCustomizations,
          children: [
            /* @__PURE__ */ jsx(DownloadIcon, {}),
            /* @__PURE__ */ jsx("span", { children: "Export" })
          ]
        }
      ) }),
      handleImport && /* @__PURE__ */ jsx(TooltipComponentProp, { title: "Import bindings", children: /* @__PURE__ */ jsxs("button", { className: "kbd-footer-btn", onClick: () => importInputRef.current?.click(), children: [
        /* @__PURE__ */ jsx(UploadIcon, {}),
        /* @__PURE__ */ jsx("span", { children: "Import" })
      ] }) }),
      handleReset && /* @__PURE__ */ jsx(TooltipComponentProp, { title: hasCustomizations ? "Reset to defaults" : "No customizations to reset", children: /* @__PURE__ */ jsxs(
        "button",
        {
          className: "kbd-footer-btn",
          onClick: reset,
          disabled: !hasCustomizations,
          children: [
            /* @__PURE__ */ jsx(ResetIcon, {}),
            /* @__PURE__ */ jsx("span", { children: "Reset" })
          ]
        }
      ) })
    ] }))),
    handleImport && /* @__PURE__ */ jsx(
      "input",
      {
        type: "file",
        accept: ".json,application/json",
        ref: importInputRef,
        onChange: handleFileChange,
        style: { display: "none" }
      }
    ),
    pendingConflict && /* @__PURE__ */ jsxs("div", { className: "kbd-conflict-warning", style: {
      padding: "12px",
      marginTop: "16px",
      backgroundColor: "var(--kbd-warning-bg)",
      borderRadius: "var(--kbd-radius-sm)",
      border: "1px solid var(--kbd-warning)"
    }, children: [
      /* @__PURE__ */ jsxs("p", { style: { margin: "0 0 8px", color: "var(--kbd-warning)" }, children: [
        "This key is already bound to: ",
        pendingConflict.conflictsWith.join(", ")
      ] }),
      /* @__PURE__ */ jsxs("div", { style: { display: "flex", gap: "8px" }, children: [
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => {
              if (addingActionRef.current) {
                handleBindingAdd?.(pendingConflict.action, pendingConflict.key);
              } else if (editingKeyRef.current) {
                handleBindingChange?.(pendingConflict.action, editingKeyRef.current, pendingConflict.key);
              }
              editingActionRef.current = null;
              editingKeyRef.current = null;
              addingActionRef.current = null;
              setEditingAction(null);
              setEditingKey(null);
              setAddingAction(null);
              setPendingConflict(null);
            },
            style: {
              padding: "4px 12px",
              backgroundColor: "var(--kbd-accent)",
              color: "white",
              border: "none",
              borderRadius: "var(--kbd-radius-sm)",
              cursor: "pointer"
            },
            children: "Override"
          }
        ),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: cancelEditing,
            style: {
              padding: "4px 12px",
              backgroundColor: "var(--kbd-bg-secondary)",
              border: "1px solid var(--kbd-border)",
              borderRadius: "var(--kbd-radius-sm)",
              cursor: "pointer"
            },
            children: "Cancel"
          }
        )
      ] })
    ] })
  ] }) }) });
}

export { ShortcutsModalBody };
//# sourceMappingURL=ShortcutsModal.js.map
//# sourceMappingURL=ShortcutsModal.js.map