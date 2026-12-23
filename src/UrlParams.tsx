import { isValidElement, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { ACTION_URL_PARAMS, DEFAULT_BUILTIN_GROUP } from './constants'
import { useMaybeHotkeysContext } from './HotkeysProvider'
import { useAction } from './useAction'
import { useHotkeys } from './useHotkeys'
import { useOmnibarEndpoint } from './useOmnibarEndpoint'
import type { OmnibarEntry } from './types'

// The parts of use-prms' reflection handle (`ReflectionHandle`, version 1)
// read here, typed structurally: use-kbd doesn't depend on use-prms.

type Strategy = 'query' | 'hash'

/** One registered URL param, as use-prms' `reflectParams` reports it. */
export interface ReflectedParam {
  key: string
  strategy: Strategy
  label?: string
  /** A string, or a ReactNode the app passed */
  description?: unknown
  values?: Record<string, string>
  multi: boolean
  state: 'absent' | 'canonical' | 'stale' | 'malformed'
  raw?: string
  canonical?: string
  value: unknown
  valueLabel?: string
  valueLabels?: (string | undefined)[]
  /** An absent param's default as a URL value (use-prms ≥ `5410079`), when it has one */
  defaultRaw?: string
  /** `values[defaultRaw]` */
  defaultLabel?: string
  /** The library that registered it (use-prms ≥ 0.6; absent: the app) */
  owner?: string
  /** URL keys it shares with another owner's param (use-prms ≥ 0.6); `null` is the app */
  conflicts?: { key: string; owners: (string | null)[] }[]
}

/** A URL key no param registered. */
export interface UnknownParam {
  key: string
  raw: string
  strategy: Strategy
}

interface ReflectionHandle {
  version: 1
  reflectParams(opts: { strategy: Strategy }): ReflectedParam[]
  reflectUnknown(opts: { strategy: Strategy }): { key: string; raw: string }[]
  onReflectionChange(cb: () => void): () => void
}

const HANDLE_KEY = Symbol.for('use-prms.reflection')

/** use-prms' reflection handle, when a compatible version (1) is loaded. */
export function getReflectionHandle(): ReflectionHandle | undefined {
  const handle = (globalThis as { [HANDLE_KEY]?: { version?: unknown } })[HANDLE_KEY]
  return handle?.version === 1 ? handle as ReflectionHandle : undefined
}

interface Reflection {
  query: ReflectedParam[]
  hash: ReflectedParam[]
  unknown: UnknownParam[]
}

/**
 * Both strategies' params, each list with params in the URL first. Hash rows
 * (including unknown hash keys) only when some param is registered under the
 * hash strategy: otherwise a plain `#section` fragment isn't a param.
 */
function reflect(handle: ReflectionHandle): Reflection {
  const present = (params: ReflectedParam[]) => [
    ...params.filter(p => p.state !== 'absent'),
    ...params.filter(p => p.state === 'absent'),
  ]
  const hash = handle.reflectParams({ strategy: 'hash' })
  const unknown = (strategy: Strategy) => handle.reflectUnknown({ strategy }).map(u => ({ ...u, strategy }))
  return {
    query: present(handle.reflectParams({ strategy: 'query' })),
    hash: present(hash),
    unknown: [...unknown('query'), ...(hash.length ? unknown('hash') : [])],
  }
}

/** The current reflection, re-read on every registry or URL change. */
function useReflection(handle: ReflectionHandle): Reflection {
  const [reflection, setReflection] = useState(() => reflect(handle))
  useEffect(() => {
    setReflection(reflect(handle))
    return handle.onReflectionChange(() => setReflection(reflect(handle)))
  }, [handle])
  return reflection
}

/** `key=value` as it appears in the URL; a multi param repeats its key. */
function assignment(key: string, raw: string, multi: boolean): string {
  return multi ? raw.split(',').map(v => `${key}=${v}`).join('&') : `${key}=${raw}`
}

function formatValue(value: unknown): string {
  if (value === undefined || value === null) return 'not set'
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join(', ') : 'none'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

/** What the row says about the value: its label(s), or an absent param's default. */
function valueText(p: ReflectedParam): string | undefined {
  if (p.state === 'absent') {
    // An empty default (`stringParam('')`) reads as no value, not as "default: "
    if (p.defaultRaw !== undefined && p.defaultRaw !== '') return `default: ${p.defaultLabel ? `${p.defaultRaw} · ${p.defaultLabel}` : p.defaultRaw}`
    return p.value === undefined || p.value === null || p.value === '' ? 'not set' : `default: ${formatValue(p.value)}`
  }
  if (p.valueLabels) return p.raw!.split(',').map((v, i) => p.valueLabels![i] ?? v).join(', ')
  return p.valueLabel
}

const ownerName = (owner: string | null | undefined) => owner == null ? 'the app' : owner

/** "?q= is read by the app and file-tree, which share its value" */
function conflictText({ key, owners }: { key: string; owners: (string | null)[] }, strategy: Strategy): string {
  return `${strategy === 'hash' ? '#' : '?'}${key}= is read by ${owners.map(ownerName).join(' and ')}, which share its value`
}

const descriptionNode = (d: unknown): ReactNode =>
  typeof d === 'string' || typeof d === 'number' || isValidElement(d) ? d as ReactNode : undefined

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])
  return (
    <button
      className="kbd-url-param-copy"
      title={`Copy ${text}`}
      onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true)) }}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function ParamRow({ param: p, focused }: { param: ReflectedParam; focused: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (focused) ref.current?.scrollIntoView({ block: 'nearest' }) }, [focused])
  const value = p.raw === undefined ? p.key : assignment(p.key, p.raw, p.multi)
  const text = valueText(p)
  const description = descriptionNode(p.description)
  return (
    <div ref={ref} className="kbd-url-param" data-key={p.key} data-state={p.state} data-focused={focused || undefined}>
      <div className="kbd-url-param-head">
        <span className="kbd-url-param-label">{p.label ?? p.key}</span>
        <code className="kbd-url-param-value">{value}</code>
        {text !== undefined && <span className="kbd-url-param-value-label">{text}</span>}
        {(p.state === 'stale' || p.state === 'malformed') && (
          <span className="kbd-url-param-canonical" title="What this value normalizes to">
            {p.canonical === undefined ? 'default' : assignment(p.key, p.canonical, p.multi)}
          </span>
        )}
        {p.raw !== undefined && <CopyButton text={value} />}
      </div>
      {description !== undefined && <div className="kbd-url-param-description">{description}</div>}
      {p.conflicts?.map(c => (
        <div key={c.key} className="kbd-url-param-conflict">{conflictText(c, p.strategy)}</div>
      ))}
    </div>
  )
}

function UnknownRow({ param: u, focused }: { param: UnknownParam; focused: boolean }) {
  const value = `${u.strategy === 'hash' ? '#' : ''}${u.key}=${u.raw}`
  return (
    <div className="kbd-url-param" data-key={u.key} data-state="unknown" data-focused={focused || undefined}>
      <div className="kbd-url-param-head">
        <code className="kbd-url-param-value">{value}</code>
        <CopyButton text={`${u.key}=${u.raw}`} />
      </div>
    </div>
  )
}

/** Params split by owner: the app's first, then each library's, by name (order kept within each). */
function byOwner(params: ReflectedParam[]): [string | undefined, ReflectedParam[]][] {
  const groups = new Map<string | undefined, ReflectedParam[]>([[undefined, []]])
  for (const p of params) {
    const group = groups.get(p.owner) ?? []
    group.push(p)
    groups.set(p.owner, group)
  }
  const [app, ...libraries] = [...groups]
  return [app, ...libraries.sort(([a], [b]) => a!.localeCompare(b!))]
}

export interface UrlParamsModalProps {
  handle: ReflectionHandle
  /** Key of the row to scroll to and highlight */
  focusKey?: string
  onClose: () => void
}

/**
 * Lists the page's URL params (use-prms' reflection registry): each param's
 * label, key, current value with its label, and description; absent params
 * with their default; keys nothing registered in their own group.
 */
export function UrlParamsModal({ handle, focusKey, onClose }: UrlParamsModalProps) {
  const { query, hash, unknown } = useReflection(handle)
  const modalRef = useRef<HTMLDivElement>(null)
  useEffect(() => { modalRef.current?.focus() }, [])
  useHotkeys({ escape: 'close' }, { close: onClose })
  const onBackdrop = useCallback((e: MouseEvent) => { if (e.target === e.currentTarget) onClose() }, [onClose])
  const rows = (params: ReflectedParam[]) => params.map(p => <ParamRow key={p.key} param={p} focused={p.key === focusKey} />)
  const groups: [string, ReactNode[]][] = [
    ...byOwner(query).map(([owner, params]): [string, ReactNode[]] =>
      [owner === undefined ? 'Parameters' : `${owner} parameters`, rows(params)]),
    ...byOwner(hash).map(([owner, params]): [string, ReactNode[]] =>
      [owner === undefined ? 'Hash parameters' : `${owner} hash parameters`, rows(params)]),
    ['Unrecognized', unknown.map(u => <UnknownRow key={`${u.strategy}:${u.key}`} param={u} focused={u.key === focusKey} />)],
  ]
  const shown = groups.filter(([, rows]) => rows.length)
  return (
    <div className="kbd-backdrop" onClick={onBackdrop}>
      <div ref={modalRef} className="kbd-modal kbd-url-params" role="dialog" aria-modal="true" aria-label="URL parameters" tabIndex={-1}>
        <div className="kbd-modal-header">
          <h2 className="kbd-modal-title">URL parameters</h2>
          <button className="kbd-modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        {shown.length
          ? shown.map(([title, rows]) => (
            <div key={title} className="kbd-group">
              <h3 className="kbd-group-title">{title}</h3>
              {rows}
            </div>
          ))
          : <p className="kbd-hint">This page reads no URL parameters.</p>}
      </div>
    </div>
  )
}

/** Words for search: lowercase runs of letters and digits. */
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** Each word of `query` begins some word of `texts`. */
function wordPrefixMatch(query: string, texts: (string | undefined)[]): boolean {
  const haystack = texts.flatMap(t => t ? words(t) : [])
  const terms = words(query)
  return terms.length > 0 && terms.every(term => haystack.some(w => w.startsWith(term)))
}

/** The omnibar entries matching `query`: one per param or unknown key. */
function searchReflection(query: string, { query: q, hash, unknown }: Reflection, open: (key: string) => void): OmnibarEntry[] {
  const entries: OmnibarEntry[] = []
  for (const p of [...q, ...hash]) {
    const description = typeof p.description === 'string' ? p.description : undefined
    const valueLabels = Object.values(p.values ?? {})
    if (!wordPrefixMatch(query, [p.key, p.label, p.raw, description, p.owner, ...valueLabels])) continue
    const value = p.raw === undefined ? p.key : assignment(p.key, p.raw, p.multi)
    const text = valueText(p)
    const label = `${p.label ? `${p.label}: ` : ''}${value}${text === undefined ? '' : ` (${text})`}`
    entries.push({
      id: `${p.strategy}:${p.key}`,
      label,
      description,
      keywords: [p.key, ...p.owner ? [p.owner] : [], ...valueLabels],
      handler: () => open(p.key),
    })
  }
  for (const u of unknown) {
    if (!wordPrefixMatch(query, [u.key, u.raw])) continue
    entries.push({
      id: `unknown:${u.strategy}:${u.key}`,
      label: `${u.key}=${u.raw}`,
      description: 'Unrecognized',
      keywords: [u.key],
      handler: () => open(u.key),
    })
  }
  return entries
}

/** The "URL parameters" action, its omnibar entries, and its modal. */
function UrlParamsRegistration({ handle }: { handle: ReflectionHandle }) {
  const ctx = useMaybeHotkeysContext()
  const [open, setOpen] = useState<{ focusKey?: string } | null>(null)
  const close = useCallback(() => setOpen(null), [])

  useAction(ACTION_URL_PARAMS, {
    label: 'URL parameters',
    group: ctx?.builtinGroup ?? DEFAULT_BUILTIN_GROUP,
    keywords: ['url', 'params', 'parameters', 'query', 'querystring', 'link', 'address'],
    sortOrder: 3,
    handler: useCallback(() => setOpen(prev => prev ? null : {}), []),
  })

  const filter = useCallback((query: string) => {
    const entries = searchReflection(query, reflect(handle), focusKey => setOpen({ focusKey }))
    return { entries, total: entries.length }
  }, [handle])
  useOmnibarEndpoint(ACTION_URL_PARAMS, useMemo(() => ({
    group: 'URL parameters',
    minQueryLength: 1,
    pageSize: 20,
    filter,
  }), [filter]))

  return open ? <UrlParamsModal handle={handle} focusKey={open.focusKey} onClose={close} /> : null
}

/**
 * Registers "URL parameters" when use-prms' reflection handle is loaded
 * (re-checked when the omnibar or shortcuts modal opens, for a lazily
 * loaded use-prms). Rendered by `HotkeysProvider` unless `urlParams: false`.
 */
export function UrlParamsBuiltin() {
  const ctx = useMaybeHotkeysContext()
  const [handle, setHandle] = useState(getReflectionHandle)
  const isOmnibarOpen = ctx?.isOmnibarOpen
  const isModalOpen = ctx?.isModalOpen
  useEffect(() => {
    if (!handle) setHandle(getReflectionHandle())
  }, [handle, isOmnibarOpen, isModalOpen])
  return handle ? <UrlParamsRegistration handle={handle} /> : null
}
