import { useOmnibar } from './chunk-LJ7XLEED.js';
import { useOmnibarCloseKeys } from './chunk-N2QWPWMU.js';
import { ResultMain, BindingBadge, EntrySnippet } from './chunk-7GZPF6BW.js';
import { OmnibarResultRow, OmnibarNewTabHint } from './chunk-VZ6IEJOB.js';
import { useParamEntry } from './chunk-NH245BR3.js';
import { useCloseOnFocusLoss } from './chunk-DXACLWDU.js';
import './chunk-ZLK5R46A.js';
import { useMaybeHotkeysContext } from './chunk-C3UTAH72.js';
import './chunk-HMKZDVX3.js';
import './chunk-S3VUIQHV.js';
import './chunk-N2SEC7U2.js';
import './chunk-4PL7MSRB.js';
import './chunk-HGY4YRW2.js';
import './chunk-JDM5JXTI.js';
import './chunk-OG44HBST.js';
import './chunk-N742TDKS.js';
import { resolveHref } from './chunk-YA7LI725.js';
import { ACTION_MODE_PREFIX } from './chunk-5YFL4AHB.js';
import './chunk-LCY56F6V.js';
import './chunk-33N3GV67.js';
import { useRef, useCallback, useLayoutEffect, useEffect, useState, useMemo, Fragment as Fragment$1 } from 'react';
import { jsx, Fragment, jsxs } from 'react/jsx-runtime';

var EMPTY_KEYMAP = {};
var customDetails = (node) => node === null || node === void 0 || node === false ? null : /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-details", children: node });
function OmnibarBody({
  actions: actionsProp,
  handlers: handlersProp,
  keymap: keymapProp,
  isOpen: isOpenProp,
  onOpen: onOpenProp,
  onClose: onCloseProp,
  onExecute: onExecuteProp,
  onExecuteRemote: onExecuteRemoteProp,
  maxResults,
  placeholder = "Type a command...",
  renderResult,
  renderRemoteResult,
  renderDetails,
  renderRemoteDetails,
  renderPreview,
  children,
  backdropClassName = "kbd-omnibar-backdrop",
  omnibarClassName = "kbd-omnibar",
  inline = false,
  initialQuery,
  initialFocus,
  initialSubmit
}) {
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const ctx = useMaybeHotkeysContext();
  const actions = actionsProp ?? ctx?.registry.actionRegistry ?? {};
  const keymap = keymapProp ?? ctx?.registry.keymap ?? EMPTY_KEYMAP;
  const handleExecute = useCallback((actionId, captures, event) => {
    if (onExecuteProp) {
      onExecuteProp(actionId, captures, event);
    } else if (ctx?.executeAction) {
      ctx.executeAction(actionId, captures, event);
    } else {
      const href = resolveHref(actions[actionId]?.href);
      if (href && !handlersProp?.[actionId]) window.location.assign(href);
    }
  }, [onExecuteProp, ctx, actions, handlersProp]);
  const handleClose = useCallback(() => {
    if (onCloseProp) {
      onCloseProp();
    } else if (ctx?.closeOmnibar) {
      ctx.closeOmnibar();
    }
  }, [onCloseProp, ctx]);
  const handleOpen = useCallback(() => {
    if (onOpenProp) {
      onOpenProp();
    } else if (ctx?.openOmnibar) {
      ctx.openOmnibar();
    }
  }, [onOpenProp, ctx]);
  const handleExecuteRemote = useCallback((entry, event) => {
    if (onExecuteRemoteProp) {
      onExecuteRemoteProp(entry, event);
    } else if ("href" in entry && entry.href) {
      window.location.href = entry.href;
    }
  }, [onExecuteRemoteProp]);
  const {
    isOpen: internalIsOpen,
    close,
    query,
    setQuery,
    results,
    remoteResults,
    isLoadingRemote,
    endpointPagination,
    loadMore,
    selectedIndex,
    selected,
    totalResults,
    selectNext,
    selectPrev,
    execute,
    completions,
    pendingKeys,
    isAwaitingSequence,
    pendingParamAction,
    submitParam,
    cancelParam
  } = useOmnibar({
    actions,
    handlers: handlersProp,
    keymap,
    openKey: "",
    // The trigger action is the shell's, not useOmnibar's
    enabled: false,
    onOpen: handleOpen,
    onClose: handleClose,
    onExecute: handleExecute,
    onExecuteRemote: handleExecuteRemote,
    maxResults,
    endpointsRegistry: ctx?.endpointsRegistry,
    recentActionIds: ctx?.recentActionIds,
    isEnabled: ctx?.registry.isActionEnabled,
    // Re-read live `enabled` state each time the (externally owned) omnibar opens
    refreshKey: isOpenProp ?? ctx?.isOmnibarOpen,
    initialQuery
  });
  const isOpen = isOpenProp ?? ctx?.isOmnibarOpen ?? internalIsOpen;
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || !initialQuery && !initialFocus) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, []);
  const submitted = useRef(false);
  useEffect(() => {
    if (!initialSubmit || submitted.current) return;
    submitted.current = true;
    execute(void 0, void 0, initialSubmit);
  }, []);
  const registerInlineOmnibar = ctx?.registerInlineOmnibar;
  useEffect(() => inline ? registerInlineOmnibar?.() : void 0, [inline, registerInlineOmnibar]);
  const wasOpenRef = useRef(isOpen);
  useEffect(() => {
    const active = document.activeElement;
    if (inline && wasOpenRef.current && !isOpen && active instanceof HTMLElement && containerRef.current?.contains(active)) {
      active.blur();
    }
    wasOpenRef.current = isOpen;
  }, [inline, isOpen]);
  const handleInlineBlur = useCallback((e) => {
    if (isOpen && !pendingParamAction && !containerRef.current?.contains(e.relatedTarget)) close();
  }, [isOpen, pendingParamAction, close]);
  const openOnInput = useCallback(() => {
    if (inline && !isOpen) handleOpen();
  }, [inline, isOpen, handleOpen]);
  const resultsContainerRef = useRef(null);
  const PAGE_SIZE = 25;
  const [renderedCount, setRenderedCount] = useState(PAGE_SIZE);
  const localSentinelRef = useRef(null);
  useEffect(() => {
    setRenderedCount(PAGE_SIZE);
  }, [query]);
  useEffect(() => {
    if (selectedIndex >= renderedCount - 5 && renderedCount < results.length) {
      setRenderedCount((prev) => Math.min(prev + PAGE_SIZE, results.length));
    }
  }, [selectedIndex, renderedCount, results.length]);
  const visibleResults = renderedCount < results.length ? results.slice(0, renderedCount) : results;
  const hasMoreLocal = renderedCount < results.length;
  const sentinelRefs = useRef(/* @__PURE__ */ new Map());
  const remoteResultsByEndpoint = useMemo(() => {
    const grouped = /* @__PURE__ */ new Map();
    for (const result of remoteResults) {
      const existing = grouped.get(result.endpointId) ?? [];
      existing.push(result);
      grouped.set(result.endpointId, existing);
    }
    return grouped;
  }, [remoteResults]);
  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }, [isOpen]);
  const handleParamSubmit = useCallback((actionId, captures) => {
    submitParam(captures[0]);
  }, [submitParam]);
  const handleParamCancel = useCallback(() => {
    cancelParam();
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [cancelParam]);
  const paramEntry = useParamEntry({
    onSubmit: handleParamSubmit,
    onCancel: handleParamCancel
  });
  useEffect(() => {
    if (pendingParamAction) {
      const label = results.find((r) => r.id === pendingParamAction)?.action.label ?? pendingParamAction;
      paramEntry.startParamEntry({ id: pendingParamAction, label });
    }
  }, [pendingParamAction]);
  useEffect(() => {
    if (!isOpen) return;
    const container = resultsContainerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const endpointId = entry.target.dataset.endpointId;
          if (!endpointId) continue;
          const paginationInfo = endpointPagination.get(endpointId);
          if (!paginationInfo) continue;
          if (paginationInfo.mode !== "scroll") continue;
          if (!paginationInfo.hasMore) continue;
          if (paginationInfo.isLoading) continue;
          loadMore(endpointId);
        }
      },
      {
        root: container,
        rootMargin: "100px",
        // Trigger slightly before sentinel is visible
        threshold: 0
      }
    );
    for (const [_endpointId, sentinel] of sentinelRefs.current) {
      if (sentinel) {
        observer.observe(sentinel);
      }
    }
    return () => observer.disconnect();
  }, [isOpen, endpointPagination, loadMore]);
  useEffect(() => {
    if (!isOpen || !hasMoreLocal) return;
    const container = resultsContainerRef.current;
    const sentinel = localSentinelRef.current;
    if (!container || !sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRenderedCount((prev) => Math.min(prev + PAGE_SIZE, results.length));
        }
      },
      { root: container, rootMargin: "100px", threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, hasMoreLocal, results.length]);
  useOmnibarCloseKeys(isOpen, keymap, close);
  useCloseOnFocusLoss(isOpen && !inline, containerRef, close, inputRef);
  const handleKeyDown = useCallback(
    (e) => {
      switch (e.key) {
        case "Escape":
          e.preventDefault();
          close();
          break;
        case "ArrowDown":
          e.preventDefault();
          selectNext();
          break;
        case "ArrowUp":
          e.preventDefault();
          selectPrev();
          break;
        case "Enter":
          e.preventDefault();
          execute(void 0, void 0, e.nativeEvent);
          break;
      }
    },
    [close, selectNext, selectPrev, execute]
  );
  const handleBackdropClick = useCallback(
    (e) => {
      if (e.target === e.currentTarget) {
        close();
      }
    },
    [close]
  );
  if (!isOpen && !inline) return null;
  if (children) {
    return /* @__PURE__ */ jsx(Fragment, { children: children({
      isOpen,
      open: handleOpen,
      query,
      setQuery,
      results,
      remoteResults,
      isLoadingRemote,
      endpointPagination,
      loadMore,
      selectedIndex,
      selected,
      totalResults,
      selectNext,
      selectPrev,
      execute,
      close,
      completions,
      pendingKeys,
      isAwaitingSequence,
      inputRef,
      pendingParamAction,
      submitParam,
      cancelParam
    }) });
  }
  const header = /* @__PURE__ */ jsxs("div", { className: "kbd-omnibar-header", children: [
    pendingParamAction ? (
      // Parameter entry mode
      /* @__PURE__ */ jsxs("div", { className: "kbd-omnibar-param-entry", children: [
        /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-param-label", children: paramEntry.pendingAction?.label ?? results.find((r) => r.id === pendingParamAction)?.action.label ?? pendingParamAction }),
        /* @__PURE__ */ jsx(
          "input",
          {
            ref: paramEntry.paramInputRef,
            type: "text",
            inputMode: "decimal",
            pattern: "[0-9.]*",
            className: "kbd-omnibar-param-input",
            value: paramEntry.paramValue,
            onChange: (e) => paramEntry.setParamValue(e.target.value),
            onKeyDown: paramEntry.handleParamKeyDown,
            placeholder: "Enter value...",
            autoComplete: "off",
            autoCorrect: "off",
            autoCapitalize: "off",
            spellCheck: false
          }
        ),
        /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-param-hint", children: "\u21B5 to confirm \xB7 Esc to cancel" })
      ] })
    ) : /* @__PURE__ */ jsx(
      "input",
      {
        ref: inputRef,
        type: "text",
        className: "kbd-omnibar-input",
        value: query,
        onChange: (e) => {
          setQuery(e.target.value);
          openOnInput();
        },
        onFocus: inline ? openOnInput : void 0,
        onKeyDown: handleKeyDown,
        placeholder,
        "aria-label": inline ? placeholder : void 0,
        autoComplete: "off",
        autoCorrect: "off",
        autoCapitalize: "off",
        spellCheck: false
      }
    ),
    isOpen && /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        className: "kbd-omnibar-close",
        onClick: close,
        "aria-label": "Close",
        children: "\xD7"
      }
    )
  ] });
  const keepInputFocus = inline ? (e) => e.preventDefault() : void 0;
  const resultsList = /* @__PURE__ */ jsx(
    "div",
    {
      className: "kbd-omnibar-results",
      ref: resultsContainerRef,
      onMouseDown: keepInputFocus,
      children: totalResults === 0 && !isLoadingRemote ? /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-no-results", children: query ? "No matching commands" : "Start typing to search commands..." }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        visibleResults.map((result, i) => {
          const modeId = result.mode;
          const modeInfo = modeId && ctx?.modes ? ctx.modes.get(modeId) : void 0;
          const isModeInactive = modeId && ctx?.activeMode !== modeId;
          if (result.id.startsWith(ACTION_MODE_PREFIX)) return null;
          return /* @__PURE__ */ jsx(
            OmnibarResultRow,
            {
              href: result.action.href,
              onNavigate: close,
              className: `kbd-omnibar-result ${i === selectedIndex ? "selected" : ""}${isModeInactive ? " kbd-mode-inactive" : ""}`,
              onExecute: (event) => execute(result.id, void 0, event),
              children: renderResult ? renderResult(result, { selected: i === selectedIndex, query }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx(
                  ResultMain,
                  {
                    label: result.action.label,
                    labelMatches: result.labelMatches,
                    matches: result.matches,
                    details: renderDetails ? customDetails(renderDetails(result, { selected: i === selectedIndex, query })) : void 0
                  }
                ),
                modeInfo && /* @__PURE__ */ jsx(
                  "span",
                  {
                    className: "kbd-mode-badge",
                    style: modeInfo.config.color ? { "--kbd-mode-color": modeInfo.config.color } : void 0,
                    children: modeInfo.config.label
                  }
                ),
                !modeInfo && result.action.group && /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-category", children: result.action.group }),
                result.bindings.length > 0 && /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-result-bindings", children: result.bindings.slice(0, 2).map((binding) => /* @__PURE__ */ jsx(BindingBadge, { binding }, binding)) })
              ] })
            },
            result.id
          );
        }),
        hasMoreLocal && /* @__PURE__ */ jsx(
          "div",
          {
            ref: localSentinelRef,
            className: "kbd-omnibar-pagination",
            children: /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-pagination-info", children: [
              visibleResults.length,
              " of ",
              results.length
            ] })
          }
        ),
        (() => {
          let remoteIndex = 0;
          return Array.from(remoteResultsByEndpoint.entries()).map(([endpointId, endpointResults]) => {
            const paginationInfo = endpointPagination.get(endpointId);
            const showPagination = paginationInfo?.mode === "scroll" && paginationInfo.total !== void 0;
            return /* @__PURE__ */ jsxs(Fragment$1, { children: [
              endpointResults.map((result) => {
                const absoluteIndex = results.length + remoteIndex;
                remoteIndex++;
                const details = renderRemoteDetails ? customDetails(renderRemoteDetails(result, { selected: absoluteIndex === selectedIndex, query })) : result.entry.snippet !== void 0 ? /* @__PURE__ */ jsx(EntrySnippet, { snippet: result.entry.snippet, query }) : void 0;
                return /* @__PURE__ */ jsx(
                  OmnibarResultRow,
                  {
                    href: result.entry.href,
                    onNavigate: close,
                    className: `kbd-omnibar-result ${absoluteIndex === selectedIndex ? "selected" : ""}`,
                    onExecute: (event) => execute(result.id, void 0, event),
                    children: renderRemoteResult ? renderRemoteResult(result, { selected: absoluteIndex === selectedIndex, query }) : /* @__PURE__ */ jsxs(Fragment, { children: [
                      /* @__PURE__ */ jsx(
                        ResultMain,
                        {
                          label: result.entry.label,
                          labelMatches: result.labelMatches,
                          matches: result.matches,
                          fields: ["keyword"],
                          details
                        }
                      ),
                      result.entry.group && /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-category", children: result.entry.group }),
                      result.entry.description && /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-result-description", children: result.entry.description })
                    ] })
                  },
                  result.id
                );
              }),
              paginationInfo?.mode === "scroll" && /* @__PURE__ */ jsx(
                "div",
                {
                  className: "kbd-omnibar-pagination",
                  ref: (el) => sentinelRefs.current.set(endpointId, el),
                  "data-endpoint-id": endpointId,
                  children: paginationInfo.isLoading ? /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-pagination-loading", children: "Loading more..." }) : showPagination ? /* @__PURE__ */ jsxs("span", { className: "kbd-omnibar-pagination-info", children: [
                    paginationInfo.loaded,
                    " of ",
                    paginationInfo.total
                  ] }) : paginationInfo.hasMore ? /* @__PURE__ */ jsx("span", { className: "kbd-omnibar-pagination-more", children: "Scroll for more..." }) : null
                }
              )
            ] }, endpointId);
          });
        })(),
        isLoadingRemote && remoteResults.length === 0 && /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-loading", children: "Searching..." })
      ] })
    }
  );
  const body = /* @__PURE__ */ jsxs(Fragment, { children: [
    isOpen && (renderPreview ? /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-body", children: /* @__PURE__ */ jsxs("div", { className: "kbd-omnibar-panes", children: [
      resultsList,
      totalResults > 0 && /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-preview", role: "region", "aria-label": "Preview", onMouseDown: keepInputFocus, children: selected && renderPreview(selected, { query }) })
    ] }) }) : resultsList),
    isOpen && !pendingParamAction && (selected?.type === "local" ? selected.result.action.href : selected?.result.entry.href) && /* @__PURE__ */ jsx(OmnibarNewTabHint, {})
  ] });
  if (inline) {
    return /* @__PURE__ */ jsxs(
      "div",
      {
        ref: containerRef,
        className: `${omnibarClassName} kbd-omnibar-inline${renderPreview ? " kbd-omnibar-with-preview" : ""}`,
        "data-open": isOpen || void 0,
        role: "search",
        onBlur: handleInlineBlur,
        children: [
          header,
          isOpen && /* @__PURE__ */ jsx("div", { className: "kbd-omnibar-dropdown", children: body })
        ]
      }
    );
  }
  return /* @__PURE__ */ jsx("div", { className: backdropClassName, onClick: handleBackdropClick, children: /* @__PURE__ */ jsxs("div", { ref: containerRef, className: `${omnibarClassName}${renderPreview ? " kbd-omnibar-with-preview" : ""}`, role: "dialog", "aria-modal": "true", "aria-label": "Command palette", children: [
    header,
    body
  ] }) });
}

export { OmnibarBody };
//# sourceMappingURL=Omnibar.js.map
//# sourceMappingURL=Omnibar.js.map