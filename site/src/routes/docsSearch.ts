/**
 * A stand-in for a full-text search engine (Pagefind, Algolia, a server's FTS) over a few docs pages, returning what
 * such engines do: per page, the matching sections with an HTML excerpt, hits wrapped in `<mark>` and text
 * entity-escaped.
 */

interface Section { heading: string; text: string }
interface Page { title: string; url: string; sections: Section[] }

export const DOCS: Page[] = [
  {
    title: 'Rotating API keys',
    url: '/docs/api-keys',
    sections: [
      { heading: 'When to rotate', text: 'Rotate API keys every 90 days, and right away if a key may have leaked.' },
      { heading: 'Revoking old keys', text: 'Revoke the old key once deploys use the new one; requests signed with it fail with 401 & a "key revoked" error.' },
    ],
  },
  {
    title: 'Webhooks',
    url: '/docs/webhooks',
    sections: [
      { heading: 'Signing', text: 'Each webhook request carries a signature header, computed with your signing secret (not your API keys).' },
      { heading: 'Retries', text: 'Failed deliveries are retried with exponential backoff for up to 3 days.' },
    ],
  },
  {
    title: 'Rate limits',
    url: '/docs/rate-limits',
    sections: [
      { heading: 'Limits', text: 'Each API key may make 100 requests per second; bursts above that get 429 responses.' },
    ],
  },
]

export interface SearchHit { title: string; url: string; sections: Array<{ heading: string; excerpt: string }> }

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Pages whose sections contain every query word (as word prefixes), with `<mark>`ed excerpts */
export function searchDocs(query: string): SearchHit[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu')
  return DOCS.flatMap(page => {
    const sections = page.sections
      .filter(s => terms.every(t => new RegExp(`(?<![\\p{L}\\p{N}])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu').test(s.text)))
      .map(s => ({ heading: s.heading, excerpt: s.text.split(re).map((part, i) => i % 2 ? `<mark>${escape(part)}</mark>` : escape(part)).join('') }))
    return sections.length ? [{ title: page.title, url: page.url, sections }] : []
  })
}
