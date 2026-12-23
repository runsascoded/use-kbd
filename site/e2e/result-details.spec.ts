import { test, expect, type Page } from '@playwright/test'
import { entrySnippets, markedSnippet, termRanges } from 'use-kbd'

test.describe('markedSnippet: an engine excerpt → text + ranges', () => {
  test('Pagefind-style `<mark>`s, with entities decoded', () => {
    expect(markedSnippet('Rotate <mark>API</mark> <mark>keys</mark> every 90 days &amp; revoke')).toEqual({
      text: 'Rotate API keys every 90 days & revoke',
      ranges: [[7, 10], [11, 15]],
    })
  })

  test("another engine's tag (Algolia's `<em>`); tag names are case-insensitive", () => {
    expect(markedSnippet('the <em>fox</em> jumps', { tag: 'em' })).toEqual({ text: 'the fox jumps', ranges: [[4, 7]] })
    expect(markedSnippet('the <MARK>fox</MARK> jumps')).toEqual({ text: 'the fox jumps', ranges: [[4, 7]] })
  })

  test('other tags are dropped; named and numeric entities decoded; unknown ones kept', () => {
    expect(markedSnippet('<b>bold</b> &lt;tag&gt; &#39;q&#39; &#x2014; <mark>hit</mark>')).toEqual({
      text: "bold <tag> 'q' — hit",
      ranges: [[17, 20]],
    })
    expect(markedSnippet('a &bogus; b')).toEqual({ text: 'a &bogus; b', ranges: [] })
  })

  test('adjacent marks merge; an unclosed mark runs to the end', () => {
    expect(markedSnippet('<mark>a</mark><mark>b</mark>c')).toEqual({ text: 'abc', ranges: [[0, 2]] })
    expect(markedSnippet('x <mark>y z')).toEqual({ text: 'x y z', ranges: [[2, 5]] })
  })
})

test.describe("termRanges: where a query's words start words of a text", () => {
  test('case-insensitive, at word starts only', () => {
    expect(termRanges('Rotate API keys', 'key rot')).toEqual([[0, 3], [11, 14]])
    expect(termRanges('monkey keys', 'key')).toEqual([[7, 10]])
    expect(termRanges('Key, key; KEY', 'key')).toEqual([[0, 3], [5, 8], [10, 13]])
  })

  test('punctuation starts a word; overlapping terms merge; an empty query has none', () => {
    expect(termRanges('(api) "keys"', 'api keys')).toEqual([[1, 4], [7, 11]])
    expect(termRanges('webhooks', 'web webhook')).toEqual([[0, 7]])
    expect(termRanges('anything', '  ')).toEqual([])
  })
})

test('entrySnippets normalizes an entry\'s `snippet` to a list with ranges', () => {
  expect(entrySnippets(undefined, 'x')).toEqual([])
  expect(entrySnippets('Rotate API keys', 'api')).toEqual([{ text: 'Rotate API keys', ranges: [[7, 10]] }])
  // Its own ranges win over the query's words
  expect(entrySnippets({ text: 'abc', ranges: [[0, 1]], heading: 'H' }, 'zzz')).toEqual([{ text: 'abc', ranges: [[0, 1]], heading: 'H' }])
  expect(entrySnippets([{ text: 'one key' }, { text: 'two', ranges: [] }], 'key')).toEqual([
    { text: 'one key', ranges: [[4, 7]] },
    { text: 'two', ranges: [] },
  ])
})

const input = (page: Page) => page.locator('.kbd-omnibar-inline .kbd-omnibar-input')

/** Each result row's label and details: its lines' text and `<mark>`ed parts */
const rows = (page: Page, group?: string) => page.locator('.kbd-omnibar-dropdown .kbd-omnibar-result').evaluateAll((els, group) => els
  .filter(el => group === undefined || el.querySelector('.kbd-omnibar-result-category')?.textContent === group)
  .map(el => {
    const lines = [...el.querySelectorAll('.kbd-omnibar-result-snippet, .kbd-omnibar-result-details > :not(.kbd-omnibar-result-context), .kbd-omnibar-result-context-hit')]
    const details = el.querySelector('.kbd-omnibar-result-details')
    return {
      label: el.querySelector('.kbd-omnibar-result-label')!.textContent,
      details: lines.length ? lines.map(l => ({
        heading: l.querySelector('.kbd-omnibar-result-context-heading')?.textContent ?? null,
        text: (l.querySelector('.kbd-omnibar-result-context-text') ?? l).textContent,
        marks: [...l.querySelectorAll('mark')].map(m => m.textContent),
      })) : details?.textContent ?? null,
    }
  }), group)

test.describe('result details in the search box', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
  })

  test("default: an endpoint entry's first snippet, windowed and highlighted", async ({ page }) => {
    await page.goto('/search-box')
    await input(page).click()
    await input(page).fill('api keys')
    await expect.poll(() => rows(page, 'Docs')).toEqual([
      {
        label: 'Rotating API keys',
        details: [{ heading: null, text: 'Rotate API keys every 90 days, and right away if a key may have leaked.', marks: ['API', 'keys'] }],
      },
      {
        label: 'Webhooks',
        details: [{ heading: null, text: '…carries a signature header, computed with your signing secret (not your API keys).', marks: ['API', 'keys'] }],
      },
    ])
  })

  test('`renderRemoteDetails` with `<ResultContext>`: every matching section, under its heading', async ({ page }) => {
    await page.goto('/search-box?details=context')
    await input(page).click()
    await input(page).fill('key')
    await expect.poll(() => rows(page, 'Docs')).toEqual([
      {
        label: 'Rotating API keys',
        details: [
          { heading: 'When to rotate', text: 'Rotate API keys every 90 days, and right away if a key may have leaked.', marks: ['key', 'key'] },
          { heading: 'Revoking old keys', text: 'Revoke the old key once deploys use the new one; requests signed with it fail…', marks: ['key'] },
        ],
      },
      { label: 'Webhooks', details: [{ heading: 'Signing', text: '…header, computed with your signing secret (not your API keys).', marks: ['key'] }] },
      { label: 'Rate limits', details: [{ heading: 'Limits', text: 'Each API key may make 100 requests per second; bursts above that get…', marks: ['key'] }] },
    ])
  })

  test("`renderDetails` replaces a local action's details line; `null` leaves none", async ({ page }) => {
    await page.goto('/search-box?details=context')
    await input(page).click()
    await input(page).fill('increment')
    await expect.poll(() => rows(page, 'Counter')).toEqual([{ label: 'Increment', details: 'Shortcut: +' }])
    await input(page).fill('url parameters')
    await expect.poll(async () => (await rows(page)).find(r => r.label === 'URL parameters')).toEqual({ label: 'URL parameters', details: null })
  })

  test('picking a docs result runs its handler', async ({ page }) => {
    await page.goto('/search-box')
    await input(page).click()
    await input(page).fill('retried')
    await page.locator('.kbd-omnibar-dropdown .kbd-omnibar-result', { hasText: 'Webhooks' }).click()
    await expect(page.getByTestId('picked')).toHaveText('Webhooks')
  })
})
