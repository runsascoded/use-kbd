import { jsxs, jsx } from 'react/jsx-runtime';

// src/TwoColumnRenderer.tsx
function createTwoColumnRenderer(config) {
  const { headers, getRows } = config;
  const [labelHeader, leftHeader, rightHeader] = headers;
  return function TwoColumnRenderer({ group, renderCell }) {
    const bindingsMap = new Map(
      group.shortcuts.filter((s) => s.type === "action").map((s) => [s.actionId, s.bindings])
    );
    const rows = getRows(group);
    return /* @__PURE__ */ jsxs("table", { className: "kbd-table", children: [
      /* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { children: labelHeader }),
        /* @__PURE__ */ jsx("th", { children: leftHeader }),
        /* @__PURE__ */ jsx("th", { children: rightHeader })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: rows.map(({ label, leftAction, rightAction }, i) => {
        const leftBindings = bindingsMap.get(leftAction) ?? [];
        const rightBindings = bindingsMap.get(rightAction) ?? [];
        if (leftBindings.length === 0 && rightBindings.length === 0) return null;
        return /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("td", { children: label }),
          /* @__PURE__ */ jsx("td", { children: leftAction ? renderCell(leftAction, leftBindings) : "-" }),
          /* @__PURE__ */ jsx("td", { children: rightAction ? renderCell(rightAction, rightBindings) : "-" })
        ] }, i);
      }) })
    ] });
  };
}

export { createTwoColumnRenderer };
//# sourceMappingURL=chunk-EUF5DLNT.js.map
//# sourceMappingURL=chunk-EUF5DLNT.js.map