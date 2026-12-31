import { isMac } from './chunk-33N3GV67.js';

// src/omnibarNavigation.ts
function resolveHref(href) {
  return typeof href === "function" ? href() : href;
}
function opensNewContext(event) {
  return !!event && (event.shiftKey || "button" in event && event.button === 1 || (isMac() ? event.metaKey : event.ctrlKey));
}
function isModifiedLinkClick(event) {
  return event.button === 1 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}
function openHref(href, event) {
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener";
  document.body.append(link);
  const middle = !!event && "button" in event && event.button === 1;
  link.dispatchEvent(new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    view: window,
    metaKey: event?.metaKey || middle && isMac(),
    ctrlKey: event?.ctrlKey || middle && !isMac(),
    shiftKey: event?.shiftKey,
    altKey: event?.altKey
  }));
  link.remove();
}
function executionKeyEvent(event) {
  return event instanceof KeyboardEvent ? event : new KeyboardEvent("keydown", {
    key: "Enter",
    metaKey: event?.metaKey,
    ctrlKey: event?.ctrlKey,
    shiftKey: event?.shiftKey,
    altKey: event?.altKey
  });
}

export { executionKeyEvent, isModifiedLinkClick, openHref, opensNewContext, resolveHref };
//# sourceMappingURL=chunk-YA7LI725.js.map
//# sourceMappingURL=chunk-YA7LI725.js.map