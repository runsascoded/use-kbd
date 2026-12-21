# Built-in "this page on the other host" action (`g d`)

## Motivation

Apps with a prod and a dev deployment keep re-implementing the same omnibar action: open the current page on the other host. Two copies exist today:

- **disky** (`~/c/disky/site/src/SiteKbd.tsx`, helpers in `site/src/hosts.ts` + `hosts.test.ts`): `host:toggle` ("This page on dev: dev.example/scans?…", `g d`, with `href` so ⌘↵ opens a new tab) plus `host:toggle-tab` (`g ⇧d`, new tab). It predates ⌘↵ support.
- **380nwk** (`~/c/380nwk/budget/www/src/components/GlobalActions.tsx`, `EnvironmentAction`): "Toggle development / production", `g d`, no `href`, no keywords. Ryan searched the omnibar for "domain" and it didn't come up. "prod" found it.

Ryan: "Toggling between same page on prod/dev domains should be in use-kbd (`g d` usually?)". So: one implementation in the library, with the same binding, label shape and search terms everywhere.

## Design

`useHostToggle(hosts, options?)` registers one action. A `<HostToggle hosts={…} {...options} />` component wraps it for apps that register chrome as components (options as flat props).

```ts
interface HostPair {
  prod: string   // "380nwk.org"
  dev: string    // "dev.380nwk.org"
  /** Hosts that count as dev besides `dev` (local servers): exact names, or a predicate. Default `isLocalHost`: dotless names (localhost, a tailnet machine like m3), *.localhost, [::1], loopback and private IPv4. */
  local?: readonly string[] | ((hostname: string) => boolean)
}
interface HostToggleOptions {
  id?: string               // default "host:toggle"
  group?: string            // default "Pages" (disky's); 380nwk uses "Environment"
  bindings?: string[]       // default ["g d"]
  labels?: { prod?: string; dev?: string }   // the names in the label; default "prod" / "dev"
  keywords?: string[]       // added to the defaults below
  labelMax?: number         // default 54; the URL is cut from the middle to fit
  subscribe?: (onChange: () => void) => () => void   // the app's own URL-change signal, if the default misses some
}
```

- **Target**: from `dev` or a `local` host, go to `prod`; from anywhere else, go to `dev`. Path, query and hash carry over. Protocol `https:`, port dropped (disky's `otherHostUrl`, which is tested).
- **Label**: `This page on <name>: <urlLabel(target)>`, where `urlLabel` is disky's middle-elided host+path+query (`hosts.ts`). It shows where you'll land; the URL in the label is also searchable.
- **`href`**: the target, read lazily (`() => …` from `location.href` at execute time, since apps change the query with `history.replaceState`). ↵ / binding: `location.assign`. ⌘↵, ⌘⇧↵ and ⇧↵ follow `omnibar-mod-enter-new-tab.md`. That replaces disky's separate `host:toggle-tab` action; an app that wants a new-tab hotkey can still add one (`g ⇧d`).
- **Default keywords**: `domain`, `host`, `environment`, `env`, `deployment`, `dev`, `development`, `prod`, `production`, `staging`, `switch`, `toggle`, plus both hostnames.
- **Live label**: the label and `href` follow the current URL (use-prms writes the query with `replaceState`, which routers don't see). disky's `useHref` (`useSyncExternalStore` over `queryStrategy.subscribe` → `location.href`) is the pattern. In the library, subscribe to `popstate` plus a patched or observed `replaceState`/`pushState`, or take an optional `subscribe` from the app.
- **Hidden when unconfigured**: `hosts` null or undefined registers nothing (disky's `hostPair` returns null when either env var is unset).

Exports: `useHostToggle`, `HostToggle`, `otherHostUrl`, `urlLabel`, `type HostPair`. Move disky's `hosts.test.ts` cases for those two with them.

### Peers (optional, phase 2)

disky also registers "This page on <peer>" for sibling deployments, with app-specific path mapping (`peerUrl`: which routes exist on the peer, which query params are local). That mapping stays app-side. The library could take `peers?: { label: string; url: (href: string) => string }[]` and register one action per peer with the same label shape, keywords and `href` handling. Only do it if it falls out cheaply.

## Adopters

- **380nwk**: replace `EnvironmentAction` with `<HostToggle hosts={{ prod: "380nwk.org", dev: "dev.380nwk.org" }} options={{ group: "Environment", labels: { prod: "production", dev: "development" } }} />`. 380nwk pins use-kbd at `56f967dc`, which predates `ActionConfig.href`, so this also bumps it. Meanwhile 380nwk adds the keywords to its own action.
- **disky**: replace `host:toggle` / `host:toggle-tab` with the hook. Keep its `peers` (or move them to phase 2's API).

## Tests

- `otherHostUrl`: dev → prod, prod → dev, local servers (localhost:5173, m3:3752, 192.168.x, …) → prod (port dropped, https), `local` replacing the defaults (`[]` → dev), other hosts → dev, with path, query and hash kept.
- `urlLabel`: elision at `max`, a bare `/` dropped.
- The registered action: label and `href` change after a `replaceState`; a search for "domain" (and "env", "staging") returns it; with no `hosts`, nothing is registered; `g d` runs `location.assign` with the target.

## Implementation

- `src/hostToggle.ts`: `HostPair`, `isLocalHost`, `isDevHost`, `otherHostUrl`, `urlLabel`, `HOST_TOGGLE_KEYWORDS`, `useHostToggle`, `<HostToggle>` (flat props: `<HostToggle hosts={…} group="Environment" />`). The action has no handler, only a lazy `href` (`() => otherHostUrl(location.href, hosts)`), so `g d` and ↵ run `location.assign`, and ⌘↵ / ⌘⇧↵ / ⇧↵ open it in a new tab or window. Registered via `useActions`, with `{}` when `hosts` is null.
- `src/useLocationHref.ts`: `useLocationHref(subscribe?)` (`useSyncExternalStore` over `location.href`, `''` on the server) and `subscribeLocation`. It uses the Navigation API's `currententrychange` (fired by `pushState` / `replaceState`, back/forward and hash changes) where available; elsewhere it wraps `pushState` / `replaceState` once, app-wide, and listens for `popstate` and `hashchange`. Notifications are deferred a microtask, in case a write happens during a render.
- **Local servers go to prod** (the Design section, and 380nwk's `onDev`), not dev (disky's current `otherHostUrl`, and this spec's original Tests line). disky keeps its behavior with `local: []`, or adopts the default.
- **`isLocalHost` covers dotless hostnames** and private IPv4, beyond the spec's list: dev servers are often reached by a tailnet or LAN name (`m3:3752`), which would otherwise toggle to dev.
- **Peers (phase 2): not done.** `useLocationHref` and `urlLabel` are exported, so disky can register its peer actions with the same label shape and live URL without its `queryStrategy` subscription.
- Demo: `/host-toggle` (placeholder hosts `app.example.com` ↔ `dev.app.example.com`; `?hosts=none` passes `null`).
- Tests: `site/e2e/host-toggle.spec.ts`: `otherHostUrl` and `urlLabel` cases (disky's, plus local-host and `local` cases); the action found by "domain", "environment", "staging", the host and the label, with its `href`; label and `href` following `replaceState`, `pushState`, back and hash changes; `g d` navigating to the target read at execution; with and without the Navigation API (the fallback mutation-checked: a no-op subscription fails both); no hosts → nothing registered.

### Adopters, updated

- **380nwk**: `<HostToggle hosts={{ prod: "380nwk.org", dev: "dev.380nwk.org" }} group="Environment" labels={{ prod: "production", dev: "development" }} />`, after bumping use-kbd past this commit.
- **disky**: `useHostToggle(HOSTS)` (or `HOSTS && { ...HOSTS, local: [] }`) replaces `host:toggle` / `host:toggle-tab`; its peers can use `useLocationHref` + `urlLabel`.
