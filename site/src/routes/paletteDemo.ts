import { useMemo, useState } from 'react'
import { markedSnippet, useAction, useOmnibarEndpoint } from 'use-kbd'
import type { EndpointPagination, EndpointResponse } from 'use-kbd'
import { searchDocs } from './docsSearch'

// 40 synthetic "fruits", so the endpoint paginates (8 per page, on scroll)
const FRUITS = Array.from({ length: 40 }, (_, i) => `Fruit-${String(i + 1).padStart(2, '0')}`)

/**
 * What the custom-palette demos (`/search-box`, `/cmdk`) search: counter
 * actions with bindings, an async, paginated endpoint, and a full-text "Docs"
 * endpoint whose entries carry snippets.
 */
export function usePaletteDemo() {
  const [count, setCount] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)

  useAction('palette:inc', { label: 'Increment', group: 'Counter', defaultBindings: ['+'], handler: () => setCount(c => c + 1) })
  useAction('palette:dec', { label: 'Decrement', group: 'Counter', defaultBindings: ['-'], handler: () => setCount(c => c - 1) })
  useAction('palette:reset', { label: 'Reset counter', group: 'Counter', defaultBindings: ['0'], handler: () => setCount(0) })

  useOmnibarEndpoint('fruits', useMemo(() => ({
    fetch: async (query: string, _signal: AbortSignal, pagination: EndpointPagination): Promise<EndpointResponse> => {
      await new Promise(r => setTimeout(r, 60))
      const q = query.toLowerCase()
      const matches = FRUITS.filter(f => f.toLowerCase().includes(q))
      return {
        entries: matches.slice(pagination.offset, pagination.offset + pagination.limit).map(f => ({
          id: `fruit-${f}`, label: f, group: 'Fruits', handler: () => setPicked(f),
        })),
        total: matches.length,
        hasMore: pagination.offset + pagination.limit < matches.length,
      }
    },
    group: 'Fruits',
    minQueryLength: 0,
    pageSize: 8,
    pagination: 'scroll',
  }), []))

  useOmnibarEndpoint('docs', useMemo(() => ({
    // An engine's excerpts → entries: one per page, a snippet per matching section
    filter: (query: string): EndpointResponse => ({
      entries: searchDocs(query).map(hit => ({
        id: `doc-${hit.url}`,
        label: hit.title,
        group: 'Docs',
        snippet: hit.sections.map(s => ({ heading: s.heading, ...markedSnippet(s.excerpt) })),
        handler: () => setPicked(hit.title),
      })),
    }),
    group: 'Docs',
    minQueryLength: 2,
    sort: 'none' as const,
  }), []))

  return { count, picked }
}
