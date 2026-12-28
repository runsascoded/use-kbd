// src/types.ts
function extractCaptures(state) {
  return state.filter(
    (e) => (e.type === "digit" || e.type === "digits" || e.type === "float") && e.value !== void 0
  ).map((e) => e.value);
}
function isDigitPlaceholder(elem) {
  return elem.type === "digit" || elem.type === "digits" || elem.type === "float";
}
function countPlaceholders(seq) {
  return seq.filter(isDigitPlaceholder).length;
}
var EMPTY_MODE_CUSTOMIZATIONS = {
  additions: {},
  removals: {},
  userModes: {}
};

export { EMPTY_MODE_CUSTOMIZATIONS, countPlaceholders, extractCaptures, isDigitPlaceholder };
//# sourceMappingURL=chunk-N742TDKS.js.map
//# sourceMappingURL=chunk-N742TDKS.js.map