import { useLocationHref } from './chunk-XGQWJG7R.js';
import { useActions } from './chunk-4PL7MSRB.js';

// src/hostToggle.ts
var LOCAL_IPV4 = /^(127|10)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./;
function isLocalHost(hostname) {
  return !hostname.includes(".") || hostname.endsWith(".localhost") || hostname === "[::1]" || LOCAL_IPV4.test(hostname);
}
function isDevHost(hostname, hosts) {
  if (hostname === hosts.dev) return true;
  const { local = isLocalHost } = hosts;
  return typeof local === "function" ? local(hostname) : local.includes(hostname);
}
function otherHostUrl(href, hosts) {
  const url = new URL(href);
  url.hostname = isDevHost(url.hostname, hosts) ? hosts.prod : hosts.dev;
  url.protocol = "https:";
  url.port = "";
  return url.toString();
}
function urlLabel(href, max = 48) {
  const { host, pathname, search, hash } = new URL(href);
  const s = host + (pathname === "/" ? "" : pathname) + search + hash;
  return s.length <= max ? s : s.slice(0, max - 13) + "\u2026" + s.slice(-12);
}
var HOST_TOGGLE_KEYWORDS = [
  "domain",
  "host",
  "environment",
  "env",
  "deployment",
  "dev",
  "development",
  "prod",
  "production",
  "staging",
  "switch",
  "toggle"
];
function useHostToggle(hosts, options = {}) {
  const {
    id = "host:toggle",
    group = "Pages",
    bindings = ["g d"],
    labels,
    keywords = [],
    labelMax = 54,
    subscribe
  } = options;
  const href = useLocationHref(subscribe);
  const actions = {};
  if (hosts && href) {
    const toProd = isDevHost(new URL(href).hostname, hosts);
    const prefix = `This page on ${toProd ? labels?.prod ?? "prod" : labels?.dev ?? "dev"}: `;
    actions[id] = {
      label: prefix + urlLabel(otherHostUrl(href, hosts), labelMax - prefix.length),
      group,
      keywords: [...HOST_TOGGLE_KEYWORDS, hosts.prod, hosts.dev, ...keywords],
      defaultBindings: bindings,
      // Read at execution, in case the URL changed after the last render
      href: () => otherHostUrl(location.href, hosts)
    };
  }
  useActions(actions);
}
function HostToggle({ hosts, ...options }) {
  useHostToggle(hosts, options);
  return null;
}

export { HOST_TOGGLE_KEYWORDS, HostToggle, isDevHost, isLocalHost, otherHostUrl, urlLabel, useHostToggle };
//# sourceMappingURL=chunk-7CSNJCGB.js.map
//# sourceMappingURL=chunk-7CSNJCGB.js.map