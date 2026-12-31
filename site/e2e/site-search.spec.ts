import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createSearchIndex, markdownSections, type SearchDoc } from 'use-kbd/search'

const MD = `Intro before any heading is dropped.

# Guide

Install with \`pnpm add guide\`, then read on.

## Setup <a id="setup"></a>

- Run [the installer][inst] once.
- See **docs** at [the site](https://x.dev).

[inst]: https://x.dev/install

\`\`\`sh
# not a heading
pnpm add guide
\`\`\`

## Setup

| Key | Action |
|-----|--------|
| \`<Esc>\` | Close &amp; return |

### Rotating keys

> Rotate keys every 90 days.

Revoke old keys after deploys.

## The \`<Omnibar>\` box

Press ⌘K.
`

test.describe('markdownSections', () => {
  test("one document per heading: plain text, explicit or GitHub anchors, parent headings", () => {
    expect(markdownSections(MD, { url: '/g', group: 'Guide' })).toEqual([
      { id: '/g#guide', title: 'Guide', url: '/g#guide', text: 'Install with pnpm add guide, then read on.', group: 'Guide' },
      {
        id: '/g#setup',
        title: 'Setup',
        url: '/g#setup',
        text: 'Run the installer once.\nSee docs at the site.\n\n# not a heading\npnpm add guide',
        group: 'Guide',
      },
      // A repeated anchor is numbered, as GitHub does
      { id: '/g#setup-1', title: 'Setup', url: '/g#setup-1', text: 'Key Action\n<Esc> Close & return', group: 'Guide' },
      {
        id: '/g#rotating-keys',
        title: 'Rotating keys',
        url: '/g#rotating-keys',
        text: 'Rotate keys every 90 days.\n\nRevoke old keys after deploys.',
        description: 'Setup',
        group: 'Guide',
      },
      { id: '/g#the-omnibar-box', title: 'The <Omnibar> box', url: '/g#the-omnibar-box', text: 'Press ⌘K.', group: 'Guide' },
    ])
  })
})

const DOCS: SearchDoc[] = [
  { id: 'a', title: 'Rotating API keys', url: '/a', text: 'Rotate API keys every 90 days.\n\nRevoke an old key once deploys use the new one.' },
  { id: 'b', title: 'Webhooks', url: '/b', text: 'Each webhook carries a signature, made with your signing secret (not your API keys).\n\nRetries back off for 3 days.' },
  { id: 'c', title: 'Rate limits', url: '/c', text: 'Each key may make 100 requests per second.', description: 'Reference', group: 'API' },
  { id: 'd', title: 'Keyboard shortcuts', url: '/d', text: 'Press ? to see them.' },
]

test.describe('createSearchIndex', () => {
  const index = createSearchIndex(DOCS)
  /** Each hit's id and passages (scores are checked by their order) */
  const search = (q: string) => index.search(q).map(h => ({ id: h.doc.id, passages: h.passages }))

  test('words match as prefixes; a title hit outranks text hits', () => {
    expect(search('key')).toEqual([
      { id: 'a', passages: [
        { text: 'Rotate API keys every 90 days.', ranges: [[11, 14]] },
        { text: 'Revoke an old key once deploys use the new one.', ranges: [[14, 17]] },
      ] },
      // "Keyboard" in the title; no passage has the word, so its first passage is the context
      { id: 'd', passages: [{ text: 'Press ? to see them.', ranges: [] }] },
      { id: 'b', passages: [{ text: 'Each webhook carries a signature, made with your signing secret (not your API keys).', ranges: [[78, 81]] }] },
      { id: 'c', passages: [{ text: 'Each key may make 100 requests per second.', ranges: [[5, 8]] }] },
    ])
  })

  test('every word must match; passages with more of them come first', () => {
    expect(search('api key')).toEqual([
      { id: 'a', passages: [
        { text: 'Rotate API keys every 90 days.', ranges: [[7, 10], [11, 14]] },
        { text: 'Revoke an old key once deploys use the new one.', ranges: [[14, 17]] },
      ] },
      { id: 'b', passages: [{ text: 'Each webhook carries a signature, made with your signing secret (not your API keys).', ranges: [[74, 77], [78, 81]] }] },
    ])
  })

  test('a query abbreviating a title matches it, after word matches; no match, no hits', () => {
    expect(search('rak')).toEqual([{ id: 'a', passages: [{ text: 'Rotate API keys every 90 days.', ranges: [] }] }])
    expect(search('rapi').map(h => h.id)).toEqual(['a'])
    expect(search('ks').map(h => h.id)).toEqual(['d'])
    // "ra" starts a word of "Rate limits", and abbreviates "Rotating API keys"
    expect(search('ra').map(h => h.id)).toEqual(['c', 'a'])
    expect(search('zzz')).toEqual([])
    expect(search('  ')).toEqual([])
  })

  test('as an endpoint: pages of entries, in its order, with passages as snippets', () => {
    expect(index.sort).toBe('none')
    expect(index.filter('key', { offset: 2, limit: 2 })).toEqual({
      entries: [
        { id: 'b', label: 'Webhooks', href: '/b', snippet: [{ text: 'Each webhook carries a signature, made with your signing secret (not your API keys).', ranges: [[78, 81]] }] },
        { id: 'c', label: 'Rate limits', href: '/c', description: 'Reference', group: 'API', snippet: [{ text: 'Each key may make 100 requests per second.', ranges: [[5, 8]] }] },
      ],
      total: 4,
      hasMore: false,
    })
  })
})

const README_URL = 'https://github.com/runsascoded/use-kbd'
const input = (page: Page) => page.locator('.kbd-omnibar .kbd-omnibar-input')

/** Rows of a result group: label, snippet, and link */
const rows = (page: Page, group: string) => page.locator('.kbd-omnibar .kbd-omnibar-result').evaluateAll((els, group) => els
  .filter(el => el.querySelector('.kbd-omnibar-result-category')?.textContent === group)
  .map(el => ({
    label: el.querySelector('.kbd-omnibar-result-label')!.textContent,
    snippet: el.querySelector('.kbd-omnibar-result-snippet')?.textContent ?? null,
    href: el.getAttribute('href'),
  })), group)

async function openPalette(page: Page) {
  await page.goto('/site-search')
  await expect(page.locator('h1')).toHaveText('Site search')
  await page.keyboard.press('Control+k')
  await expect(input(page)).toBeFocused()
}

test.describe('/site-search demo', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
  })

  test("README sections: the index's hits, linking to their headings on GitHub", async ({ page }) => {
    const index = createSearchIndex(markdownSections(readFileSync('../README.md', 'utf8'), { url: README_URL }))
    const expected = index.search('url param').slice(0, 10).map(h => ({ label: h.doc.title, href: h.doc.url }))
    expect(expected[0]).toEqual({ label: 'URL parameters (with use-prms)', href: `${README_URL}#url-parameters-with-use-prms` })
    await openPalette(page)
    await input(page).fill('url param')
    await expect.poll(async () => (await rows(page, 'README')).map(({ label, href }) => ({ label, href }))).toEqual(expected)
    // The preview pane follows the selection to a README section
    const first = page.locator('.kbd-omnibar-result', { hasText: expected[0].label })
    const index0 = await page.locator('.kbd-omnibar-result').evaluateAll((els, label) => els.findIndex(el => el.querySelector('.kbd-omnibar-result-label')?.textContent === label), expected[0].label)
    for (let i = 0; i < index0; i++) await page.keyboard.press('ArrowDown')
    await expect(first).toHaveClass(/selected/)
    await expect(page.locator('.kbd-omnibar-preview-title')).toHaveText(expected[0].label)
    await expect(page.locator('.kbd-omnibar-preview-url')).toHaveText(expected[0].href)
  })

  test('this page: each block with the words, under its heading; picking one scrolls to it and highlights them', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 500 })
    await openPalette(page)
    await input(page).fill('glacier')
    await expect.poll(() => rows(page, 'On this page')).toEqual([
      { label: 'Searching this page', snippet: 'Try “glacier”: it appears only on this page, in the list below.', href: null },
      { label: 'Field notes', snippet: 'A glacier moves a few centimeters a day, and faster in summer.', href: null },
      { label: 'Field notes', snippet: 'Meltwater under the glacier carries ground stone, which turns the lake below a milky turquoise.', href: null },
    ])
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)
    const highlighted = () => page.evaluate(() => {
      const h = CSS.highlights.get('kbd-search-hit')
      return h ? [...h].map(r => {
        const { top, bottom } = (r as Range).getBoundingClientRect()
        return { text: r.toString(), inView: top >= 0 && bottom <= innerHeight, block: (r as Range).startContainer.parentElement!.textContent }
      }) : null
    })
    await expect.poll(highlighted).toEqual([{
      text: 'glacier',
      inView: true,
      block: 'Meltwater under the glacier carries ground stone, which turns the lake below a milky turquoise.',
    }])
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
    // The next key press clears it
    await page.keyboard.press('Shift')
    await expect.poll(highlighted).toBe(null)
  })

  test("the palette's own text isn't searched", async ({ page }) => {
    await openPalette(page)
    await input(page).fill('turquoise')
    // Only the paragraph, not the input or this row (the row windows the snippet around the hit)
    await expect.poll(() => rows(page, 'On this page')).toEqual([
      { label: 'Field notes', snippet: '…under the glacier carries ground stone, which turns the lake below a milky turquoise.', href: null },
    ])
  })
})
