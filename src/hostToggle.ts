import { useActions } from './useAction'
import type { ActionConfig } from './useAction'
import { useLocationHref } from './useLocationHref'

/** An app's production and development hosts (hostnames, no scheme or port). */
export interface HostPair {
  /** e.g. `"380nwk.org"` */
  prod: string
  /** e.g. `"dev.380nwk.org"` */
  dev: string
  /**
   * Hosts that count as dev besides `dev` (local servers), so their toggle goes
   * to prod: exact hostnames, or a predicate. Default: `isLocalHost`. Pass `[]`
   * to send local servers to dev instead.
   */
  local?: readonly string[] | ((hostname: string) => boolean)
}

/** Loopback and private (RFC 1918) IPv4 addresses */
const LOCAL_IPV4 = /^(127|10)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./

/**
 * Hosts of local servers: names without a dot (`localhost`, a LAN or tailnet
 * machine like `m3`), `*.localhost`, `[::1]`, and loopback or private IPv4
 * addresses.
 */
export function isLocalHost(hostname: string): boolean {
  return !hostname.includes('.') || hostname.endsWith('.localhost') || hostname === '[::1]' || LOCAL_IPV4.test(hostname)
}

/** Whether `hostname` is `hosts.dev` or one of its `local` hosts. */
export function isDevHost(hostname: string, hosts: HostPair): boolean {
  if (hostname === hosts.dev) return true
  const { local = isLocalHost } = hosts
  return typeof local === 'function' ? local(hostname) : local.includes(hostname)
}

/**
 * The same page on the other host: from the dev host or a local server to
 * prod, from anywhere else to dev. Path, query and hash carry over; the scheme
 * becomes `https:`, and any port is dropped.
 */
export function otherHostUrl(href: string, hosts: HostPair): string {
  const url = new URL(href)
  url.hostname = isDevHost(url.hostname, hosts) ? hosts.prod : hosts.dev
  url.protocol = 'https:'
  url.port = ''
  return url.toString()
}

/**
 * A URL as a short label: host, path, query and hash, without the scheme or a
 * bare `/`, cut from the middle (keeping the host and the tail) past `max`
 * characters.
 */
export function urlLabel(href: string, max = 48): string {
  const { host, pathname, search, hash } = new URL(href)
  const s = host + (pathname === '/' ? '' : pathname) + search + hash
  return s.length <= max ? s : s.slice(0, max - 13) + '…' + s.slice(-12)
}

/** Keywords every host toggle is found by, besides both hostnames. */
export const HOST_TOGGLE_KEYWORDS = [
  'domain', 'host', 'environment', 'env', 'deployment',
  'dev', 'development', 'prod', 'production', 'staging', 'switch', 'toggle',
]

export interface HostToggleOptions {
  /** Action id (default `"host:toggle"`) */
  id?: string
  /** Default `"Pages"` */
  group?: string
  /** Default `["g d"]` */
  bindings?: string[]
  /** The hosts' names in the label (default `"prod"` / `"dev"`): "This page on <name>: <url>" */
  labels?: { prod?: string; dev?: string }
  /** Added to `HOST_TOGGLE_KEYWORDS` and both hostnames */
  keywords?: string[]
  /** Maximum label length; the target URL is cut from the middle to fit (default 54) */
  labelMax?: number
  /**
   * The app's own signal for URL changes, if `useLocationHref`'s default
   * (`subscribeLocation`) misses some; must be stable across renders.
   */
  subscribe?: (onChange: () => void) => () => void
}

/**
 * Register "This page on prod" / "This page on dev" (`g d`): the current page
 * on the other host of `hosts` (see `otherHostUrl`). Its label shows where it
 * goes and follows the URL, including `history.replaceState` writes. It has an
 * `href`, so ⌘↵ in the omnibar opens it in a new tab. Searchable by host,
 * environment and deployment terms (`HOST_TOGGLE_KEYWORDS`) and both hostnames.
 *
 * `hosts` null or undefined registers nothing (e.g. a deployment with no dev
 * host configured).
 *
 * @example
 * ```tsx
 * useHostToggle({ prod: '380nwk.org', dev: 'dev.380nwk.org' }, { group: 'Environment' })
 * ```
 */
export function useHostToggle(hosts: HostPair | null | undefined, options: HostToggleOptions = {}): void {
  const {
    id = 'host:toggle',
    group = 'Pages',
    bindings = ['g d'],
    labels,
    keywords = [],
    labelMax = 54,
    subscribe,
  } = options
  const href = useLocationHref(subscribe)
  const actions: Record<string, ActionConfig> = {}
  if (hosts && href) {
    const toProd = isDevHost(new URL(href).hostname, hosts)
    const prefix = `This page on ${toProd ? labels?.prod ?? 'prod' : labels?.dev ?? 'dev'}: `
    actions[id] = {
      label: prefix + urlLabel(otherHostUrl(href, hosts), labelMax - prefix.length),
      group,
      keywords: [...HOST_TOGGLE_KEYWORDS, hosts.prod, hosts.dev, ...keywords],
      defaultBindings: bindings,
      // Read at execution, in case the URL changed after the last render
      href: () => otherHostUrl(location.href, hosts),
    }
  }
  useActions(actions)
}

export interface HostToggleProps extends HostToggleOptions {
  hosts: HostPair | null | undefined
}

/** `useHostToggle` as a component, for apps that register chrome as components. */
export function HostToggle({ hosts, ...options }: HostToggleProps): null {
  useHostToggle(hosts, options)
  return null
}
