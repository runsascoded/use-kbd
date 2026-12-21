import { otherHostUrl, useHostToggle, useLocationHref } from 'use-kbd'
import type { HostPair } from 'use-kbd'

/** Placeholder hosts: this site has no dev deployment. */
const HOSTS: HostPair = { prod: 'app.example.com', dev: 'dev.app.example.com' }

/**
 * `useHostToggle`: "This page on prod/dev" (`g d`), whose label and target
 * follow the URL, including `history.replaceState` writes no router sees.
 * `?hosts=none` passes `null` (an app with no dev deployment configured).
 */
export function HostToggleDemo() {
  const configured = new URLSearchParams(location.search).get('hosts') !== 'none'
  useHostToggle(configured ? HOSTS : null)
  const href = useLocationHref()
  const setTab = (tab: string) => {
    const url = new URL(location.href)
    url.searchParams.set('tab', tab)
    history.replaceState(history.state, '', url)
  }
  return (
    <div style={{ padding: 24, maxWidth: 760 }}>
      <h1>Host toggle</h1>
      <p>
        <code>useHostToggle({'{'} prod, dev {'}'})</code> registers “This page on prod” (from <code>{HOSTS.dev}</code> or a local server) or “This page on dev” (from anywhere else), bound to <kbd>g</kbd> <kbd>d</kbd>. Path, query and hash carry over. Search the omnibar for “domain”, “env” or “staging”, and ⌘↵ opens it in a new tab.
      </p>
      <p>
        The query buttons below write the URL with <code>history.replaceState</code>, as <code>use-prms</code> does: the action's label follows.
      </p>
      <p>
        {['a', 'b'].map(tab => <button key={tab} onClick={() => setTab(tab)} style={{ marginRight: 8 }}>tab={tab}</button>)}
        <a href={configured ? '/host-toggle?hosts=none' : '/host-toggle'}>{configured ? 'Without hosts' : 'With hosts'}</a>
      </p>
      <dl>
        <dt>Hosts</dt>
        <dd>{configured ? `${HOSTS.prod} ↔ ${HOSTS.dev}` : 'null'}</dd>
        <dt>This page</dt>
        <dd><code>{href}</code></dd>
        <dt>Target</dt>
        <dd><code data-testid="target">{configured ? otherHostUrl(href, HOSTS) : 'none'}</code></dd>
      </dl>
    </div>
  )
}
