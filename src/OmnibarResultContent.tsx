import { Fragment, type ReactNode } from 'react'
import { snippet, termRanges } from './utils'
import type { FieldMatch, MatchField, OmnibarEntrySnippet, OmnibarSnippet } from './types'

/**
 * Render `text` with its matched `ranges` wrapped in `<mark>` (class
 * `kbd-omnibar-match`), e.g. a result's `labelMatches`, or a `FieldMatch`.
 */
export function Highlight({ text, ranges, className = 'kbd-omnibar-match' }: {
  text: string
  ranges?: Array<[number, number]>
  className?: string
}) {
  if (!ranges?.length) return <>{text}</>
  const parts: ReactNode[] = []
  let pos = 0
  for (const [start, end] of ranges) {
    if (start > pos) parts.push(text.slice(pos, start))
    parts.push(<mark key={start} className={className}>{text.slice(start, end)}</mark>)
    pos = end
  }
  if (pos < text.length) parts.push(text.slice(pos))
  return <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>
}

/** Fields whose matches the default rows explain with a snippet line. */
export const SNIPPET_FIELDS: MatchField[] = ['searchText', 'description', 'keyword']

/**
 * The match a result row should explain: its best match, when that isn't in
 * the label (a label match is already visible, highlighted) and is in one of
 * `fields`.
 */
export function contextMatch(matches: FieldMatch[], fields: MatchField[] = SNIPPET_FIELDS): FieldMatch | undefined {
  // `matches` is best first: a weaker label match (e.g. scattered letters) doesn't explain the row
  if (!matches.length || matches[0].field === 'label') return undefined
  return matches.find(m => fields.includes(m.field))
}

/**
 * The default row's second line: a highlighted snippet of the field that
 * matched, when the label didn't (e.g. "…net of **credits** was $41k…").
 */
export function ResultSnippet({ matches, fields, radius }: {
  matches: FieldMatch[]
  fields?: MatchField[]
  radius?: number
}) {
  const match = contextMatch(matches, fields)
  if (!match) return null
  const s = snippet(match.text, match.ranges, { radius })
  return (
    <span className="kbd-omnibar-result-snippet" data-field={match.field}>
      <Highlight text={s.text} ranges={s.ranges} />
    </span>
  )
}

/**
 * An endpoint entry's `snippet` as a list, each with ranges: its own, or else where the query's words start words
 * (`termRanges`).
 */
export function entrySnippets(s: OmnibarEntrySnippet | undefined, query: string): Array<OmnibarSnippet & { ranges: Array<[number, number]> }> {
  if (s === undefined) return []
  const list = typeof s === 'string' ? [{ text: s }] : Array.isArray(s) ? s : [s]
  return list.map(h => ({ ...h, ranges: h.ranges ?? termRanges(h.text, query) }))
}

/**
 * An endpoint result's default details line: the first of its entry's `snippet`s, cut to a window around the match
 * and highlighted (up to 2 lines).
 */
export function EntrySnippet({ snippet: s, query, radius = 80 }: {
  snippet: OmnibarEntrySnippet | undefined
  query: string
  radius?: number
}) {
  const [first] = entrySnippets(s, query)
  if (!first) return null
  const w = snippet(first.text, first.ranges, { radius })
  return (
    <span className="kbd-omnibar-result-snippet" data-field="snippet">
      <Highlight text={w.text} ranges={w.ranges} />
    </span>
  )
}

export interface ResultContextHit {
  text: string
  ranges?: Array<[number, number]>
  heading?: ReactNode
}

/**
 * Several hits, each a highlighted window under an optional heading, e.g. the sections of a page that matched (an
 * entry's `snippet` list, via `entrySnippets`). For `renderRemoteDetails` / `renderDetails`, or a preview pane.
 */
export function ResultContext({ hits, max = 3, radius = 60 }: {
  hits: ResultContextHit[]
  /** Most hits to show (default 3) */
  max?: number
  /** Characters of context each side of a hit's match (default 60) */
  radius?: number
}) {
  if (!hits.length) return null
  return (
    <span className="kbd-omnibar-result-context">
      {hits.slice(0, max).map((h, i) => {
        const w = snippet(h.text, h.ranges ?? [], { radius })
        return (
          <span key={i} className="kbd-omnibar-result-context-hit">
            {h.heading && <span className="kbd-omnibar-result-context-heading">{h.heading}</span>}
            <span className="kbd-omnibar-result-context-text"><Highlight text={w.text} ranges={w.ranges} /></span>
          </span>
        )
      })}
    </span>
  )
}

/**
 * Default row content: highlighted label, plus a details line: `details` when given, else a snippet for non-label
 * matches.
 */
export function ResultMain({ label, labelMatches, matches, fields, details }: {
  label: string
  labelMatches: Array<[number, number]>
  matches: FieldMatch[]
  fields?: MatchField[]
  details?: ReactNode
}) {
  return (
    <span className="kbd-omnibar-result-main">
      <span className="kbd-omnibar-result-label"><Highlight text={label} ranges={labelMatches} /></span>
      {details === undefined ? <ResultSnippet matches={matches} fields={fields} /> : details}
    </span>
  )
}
