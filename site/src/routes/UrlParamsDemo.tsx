import { ACTION_URL_PARAMS, useHotkeysContext } from 'use-kbd'
import { codeParam, intParam, multiStringParam, useMultiUrlState, useUrlState } from 'use-prms'
import { intParam as hashIntParam, useUrlState as useHashUrlState } from 'use-prms/hash'

type Chart = 'bar' | 'line' | 'area'
const CHARTS: Chart[] = ['bar', 'line', 'area']
const TAGS = ['red', 'blue', 'green']

/**
 * The built-in "URL parameters" action: `HotkeysProvider` registers it when
 * use-prms is loaded, and it explains each param of the page's URL from
 * use-prms' reflection registry (labels, value labels, descriptions). This
 * page reads three query params and one hash param; the site's theme param
 * (`?theme=`) is registered on every page.
 */
export function UrlParamsDemo() {
  const ctx = useHotkeysContext()
  const [chart, setChart] = useUrlState('v', codeParam<Chart>('bar', { bar: 'b', line: 'l', area: 'a' }), {
    describe: { label: 'Chart', description: 'Which chart the page shows', values: { b: 'Bar chart', l: 'Line chart', a: 'Area chart' } },
  })
  const [rows, setRows] = useUrlState('n', intParam(10), {
    describe: { label: 'Rows', description: 'Rows per page', examples: ['20', '50'] },
  })
  const [tags, setTags] = useMultiUrlState('t', multiStringParam(), {
    describe: { label: 'Tags', values: { red: 'Red team', blue: 'Blue team' } },
  })
  const [zoom, setZoom] = useHashUrlState('z', hashIntParam(1), { describe: { label: 'Zoom' } })
  const toggleTag = (tag: string) => setTags(tags.includes(tag) ? tags.filter(t => t !== tag) : [...tags, tag])

  return (
    <div style={{ padding: 24, maxWidth: 760 }}>
      <h1>URL parameters</h1>
      <p>
        With <a href="https://github.com/runsascoded/use-prms">use-prms</a> loaded, every app gets a “URL parameters” action: search the omnibar for “params”, or for a param's key, label or value (“rows”, “line”, “v=l”). Its modal lists each parameter the page reads, what its current value means, and any keys nothing reads.
      </p>
      <p>
        <button onClick={() => ctx.executeAction(ACTION_URL_PARAMS)}>Show URL parameters</button>
        {' '}
        <a href="/url-params?v=l&n=020&t=red&t=green&utm_source=x#z=3&foo=1">Example URL</a> (a stale <code>n</code>, an unlabeled tag, unrecognized keys)
      </p>
      <dl>
        <dt>Chart (<code>v</code>)</dt>
        <dd>{CHARTS.map(c => <button key={c} onClick={() => setChart(c)} disabled={c === chart} style={{ marginRight: 4 }}>{c}</button>)}</dd>
        <dt>Rows (<code>n</code>)</dt>
        <dd>{[10, 20, 50].map(n => <button key={n} onClick={() => setRows(n)} disabled={n === rows} style={{ marginRight: 4 }}>{n}</button>)}</dd>
        <dt>Tags (<code>t</code>, repeated)</dt>
        <dd>{TAGS.map(t => <label key={t} style={{ marginRight: 8 }}><input type="checkbox" checked={tags.includes(t)} onChange={() => toggleTag(t)} /> {t}</label>)}</dd>
        <dt>Zoom (<code>#z</code>, hash)</dt>
        <dd><button onClick={() => setZoom(Math.max(1, zoom - 1))}>−</button> {zoom} <button onClick={() => setZoom(zoom + 1)}>+</button></dd>
      </dl>
    </div>
  )
}
