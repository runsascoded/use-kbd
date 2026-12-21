# Built-in "this page on the other host" action (`g d`)

## Motivation

Apps with a prod and a dev deployment keep re-implementing the same omnibar action: open the current page on the other host. Two copies exist today:

- **disky** (`~/c/disky/site/src/SiteKbd.tsx`, helpers in `site/src/hosts.ts` + `hosts.test.ts`): `host:toggle` ("This page on dev: dev.example/scans?…", `g d`, with `href` so ⌘↵ opens a new tab) plus `host:toggle-tab` (`g ⇧d`, new tab). It predates ⌘↵ support.
- **380nwk** (`~/c/380nwk/budget/www/src/components/GlobalActions.tsx`, `EnvironmentAction`): "Toggle development / production", `g d`, no `href`, no keywords. Ryan searched the omnibar for "domain" and it didn't come up. "prod" found it.

Ryan: "Toggling between same page on prod/dev domains should be in use-kbd (`g d` usually?)". So: one implementation in the library, with the same binding, label shape and search terms everywhere.

## Design

`useHostToggle(hosts, options?)` registers one action. A `<HostToggle hosts={…} />` component wraps it for apps that register chrome as components.

```ts
interface HostPair {
  prod: string   // "380nwk.org"
  dev: string    // "dev.380nwk.org"
  /** Hosts that count as dev besides `dev` (local servers): exact names, or a predicate. Default: localhost, 127.0.0.1, [::1], *.localhost. */
  local?: readonly string[] | ((hostname: string) => boolean)
}
interface HostToggleOptions {
  id?: string               // default "host:toggle"
  group?: string            // default "Pages" (disky's); 380nwk uses "Environment"
  bindings?: string[]       // default ["g d"]
  labels?: { prod?: string; dev?: string }   // the names in the label; default "prod" / "dev"
  keywords?: string[]       // added to the defaults below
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

- `otherHostUrl`: dev → prod, prod → dev, localhost:5173 → dev (port dropped, https), with path, query and hash kept.
- `urlLabel`: elision at `max`, a bare `/` dropped.
- The registered action: label and `href` change after a `replaceState`; a search for "domain" (and "env", "staging") returns it; with no `hosts`, nothing is registered; `g d` runs `location.assign` with the target.
