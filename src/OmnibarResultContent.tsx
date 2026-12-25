import { Fragment, type ReactNode } from 'react'
import { ModifierIcon } from './ModifierIcons'
import { resolveHref } from './omnibarNavigation'
import { formatKeyForDisplay, parseKeySeq, snippet, termRanges } from './utils'
import type { FieldMatch, MatchField, OmnibarEntrySnippet, OmnibarSnippet, SeqElem } from './types'
import type { OmnibarSelection } from './useOmnibar'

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
 * The match a result row should explain: its best match in one of `fields`
 * (preferring one holding every query term), unless the label's match, already
 * visible and highlighted, is the best and holds every term.
 */
export function contextMatch(matches: FieldMatch[], fields: MatchField[] = SNIPPET_FIELDS): FieldMatch | undefined {
  // `matches` is best first: a weaker label match (e.g. scattered letters) doesn't explain the row, nor does one
  // with only some of the terms (the rest are elsewhere, e.g. in the `searchText`)
  if (!matches.length || (matches[0].field === 'label' && !matches[0].partial)) return undefined
  const candidates = matches.filter(m => fields.includes(m.field))
  return candidates.find(m => !m.partial) ?? candidates[0]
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

/**
 * Render a single sequence element
 */
function SeqElemBadge({ elem }: { elem: SeqElem }) {
  if (elem.type === 'digit') {
    return <span className="kbd-placeholder" title="Any single digit (0-9)">#</span>
  }
  if (elem.type === 'digits') {
    return <span className="kbd-placeholder" title="One or more digits (0-9)">##</span>
  }
  if (elem.type === 'float') {
    return <span className="kbd-placeholder" title="A number (integer or decimal)">#.#</span>
  }
  // Regular key with modifiers
  return (
    <>
      {elem.modifiers.meta && <ModifierIcon modifier="meta" className="kbd-modifier-icon" />}
      {elem.modifiers.ctrl && <ModifierIcon modifier="ctrl" className="kbd-modifier-icon" />}
      {elem.modifiers.alt && <ModifierIcon modifier="alt" className="kbd-modifier-icon" />}
      {elem.modifiers.shift && <ModifierIcon modifier="shift" className="kbd-modifier-icon" />}
      <span>{formatKeyForDisplay(elem.key)}</span>
    </>
  )
}

/**
 * Render a key binding with modifier icons and digit placeholders
 */
export function BindingBadge({ binding }: { binding: string }) {
  const keySeq = parseKeySeq(binding)

  return (
    <kbd className="kbd-kbd">
      {keySeq.map((elem, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="kbd-sequence-sep"> </span>}
          <SeqElemBadge elem={elem} />
        </Fragment>
      ))}
    </kbd>
  )
}

/** Field matches a preview lists as hits: text found outside the label and description */
const previewFieldHits = (matches: FieldMatch[]): ResultContextHit[] => matches
  .filter(m => m.field === 'searchText' || m.field === 'keyword')
  .map(m => ({ text: m.text, ranges: m.ranges, heading: m.field === 'keyword' ? 'Keyword' : undefined }))

/**
 * A preview of the selected result, for `<Omnibar renderPreview>`: its title, group, URL, description, an action's
 * bindings, and its hits with more context than a row has room for (an entry's `snippet`s, under their headings, or
 * an action's matching text).
 *
 * @example
 * ```tsx
 * <Omnibar renderPreview={(selected, { query }) => <ResultPreview selected={selected} query={query} />} />
 * ```
 */
export function ResultPreview({ selected, query, max = 5, radius = 160 }: {
  selected: OmnibarSelection
  query: string
  /** Most hits to show (default 5) */
  max?: number
  /** Characters of context each side of a hit's match (default 160) */
  radius?: number
}) {
  const { result } = selected
  const item = selected.type === 'local' ? selected.result.action : selected.result.entry
  const href = resolveHref(item.href)
  const descriptionMatch = result.matches.find(m => m.field === 'description')
  const bindings = selected.type === 'local' ? selected.result.bindings : []
  const hits = [
    ...(selected.type === 'remote' ? entrySnippets(selected.result.entry.snippet, query) : []),
    ...previewFieldHits(result.matches),
  ]
  return (
    <div className="kbd-omnibar-preview-content" data-type={selected.type}>
      <div className="kbd-omnibar-preview-header">
        <span className="kbd-omnibar-preview-title"><Highlight text={item.label} ranges={result.labelMatches} /></span>
        {item.group && <span className="kbd-omnibar-preview-group">{item.group}</span>}
      </div>
      {href && <div className="kbd-omnibar-preview-url">{href}</div>}
      {item.description && (
        <p className="kbd-omnibar-preview-description">
          <Highlight text={item.description} ranges={descriptionMatch?.ranges} />
        </p>
      )}
      {bindings.length > 0 && (
        <div className="kbd-omnibar-preview-bindings">
          {bindings.map(b => <BindingBadge key={b} binding={b} />)}
        </div>
      )}
      <ResultContext hits={hits} max={max} radius={radius} />
    </div>
  )
}
