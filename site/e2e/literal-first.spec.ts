import { test, expect, type Page } from '@playwright/test'
import { contextMatch, searchActions } from 'use-kbd'
import type { ActionRegistry, ActionSearchResult } from 'use-kbd'

/**
 * Ranking tiers (`specs/done/omnibar-literal-first.md`): every term starts a word of the label (in any order), then
 * every term starts a word of some field, then every term occurs inside words, then the query spells words' initials,
 * then other subsequences. Modelled on EPC's palette: one action per page section, its title as `label`, its blurb as
 * `searchText`.
 */
const FULOP = 'Mayor Steven Fulop was the Featured Speaker at Coalition Annual Members Meeting'
const LAND_BLURB = 'Carbon-negative mass timber bridges carry the trail over each street.'
const SECTIONS: ActionRegistry = {
  'section:block-1': { label: 'Block 1: Mass Timber Bridge', searchText: 'A mass timber bridge spans the rail cut, linking the two halves of the embankment.' },
  'news:fulop': { label: FULOP, searchText: 'The mayor spoke about the embankment.' },
  'section:land-bridges': { label: 'Land Bridges', searchText: LAND_BLURB },
  'section:block-1-design': { label: 'Block 1 Design', searchText: 'The design calls for the first mass timber pedestrian bridge.' },
}

const ranked = (query: string, registry: ActionRegistry = SECTIONS) =>
  searchActions(query, registry).map(r => [r.tier, r.id])
const result = (query: string, id: string, registry: ActionRegistry = SECTIONS) =>
  searchActions(query, registry).find(r => r.id === id)!
const fields = (r: ActionSearchResult) => r.matches.map(({ field, text, ranges, partial }) => ({ field, text, ranges, ...(partial && { partial }) }))

test.describe('searchActions: literal words before subsequences', () => {
  test('label words, then words anywhere, then scattered letters', () => {
    expect(ranked('mass timber')).toEqual([
      [1, 'section:block-1'],
      [2, 'section:land-bridges'],
      [2, 'section:block-1-design'],
      [5, 'news:fulop'],
    ])
  })

  test('label words, words anywhere, substrings, word initials, scattered letters', () => {
    const registry: ActionRegistry = {
      scattered: { label: 'Tax Itemization' },
      initials: { label: 'The Inner Mile' },
      substring: { label: 'Ultimate Frisbee' },
      blurb: { label: 'Other', searchText: 'A timber deck' },
      label: { label: 'Timber Yard' },
    }
    expect(ranked('tim', registry)).toEqual([[1, 'label'], [2, 'blurb'], [3, 'substring'], [4, 'initials'], [5, 'scattered']])
    expect(searchActions('tim', registry).map(r => r.labelMatches)).toEqual([
      [[0, 3]],
      [],
      [[2, 5]],
      [[0, 1], [4, 5], [10, 11]],
      [[0, 1], [4, 5], [7, 8]],
    ])
  })

  test('label words count in any order', () => {
    expect(ranked('timber mass')).toEqual([
      [1, 'section:block-1'],
      [2, 'section:land-bridges'],
      [2, 'section:block-1-design'],
    ])
    expect(result('timber mass', 'section:block-1').labelMatches).toEqual([[9, 13], [14, 20]])
  })

  test('literal rows highlight the words (a phrase as one range); only subsequence rows highlight scattered letters', () => {
    expect(result('mass timber', 'section:block-1').labelMatches).toEqual([[9, 20]])
    expect(result('mass timber', 'news:fulop').labelMatches).toEqual([[0, 2], [6, 7], [21, 24], [51, 52], [64, 65], [67, 70]])
    expect(fields(result('mass timber', 'section:land-bridges'))).toEqual([
      { field: 'searchText', text: LAND_BLURB, ranges: [[16, 27]] },
    ])
  })

  test('abbreviations and typos still match, as subsequences: word initials first', () => {
    expect(ranked('mtb')).toEqual([[4, 'section:block-1'], [5, 'news:fulop']])
    // The initials of "Mass Timber Bridge" (not the "b" inside "Timber"), preferring longer pieces
    expect(result('mtb', 'section:block-1').labelMatches).toEqual([[9, 10], [14, 15], [21, 22]])
    expect(result('matib', 'section:block-1').labelMatches).toEqual([[9, 11], [14, 16], [21, 22]])
    // A typo: "Mass Tim… Br…" still spells word starts
    expect(ranked('mass timbr')).toEqual([[4, 'section:block-1'], [5, 'news:fulop']])
  })

  test('terms split across fields: tier 2, the snippet coming from a field the label lacks', () => {
    expect(ranked('mass bridge')).toEqual([
      [1, 'section:block-1'],
      [2, 'section:land-bridges'],
      [2, 'section:block-1-design'],
    ])
    // The blurb holds both words, and outranks the label's one
    const land = result('mass bridge', 'section:land-bridges')
    expect(fields(land)).toEqual([
      { field: 'searchText', text: LAND_BLURB, ranges: [[16, 20], [28, 34]] },
      { field: 'label', text: 'Land Bridges', ranges: [[5, 11]], partial: true },
    ])
    expect(contextMatch(land.matches)?.field).toBe('searchText')
    // No field holds both: the label's word ranks first, but the row still explains the other one
    const split = result('land carbon', 'section:land-bridges')
    expect(fields(split)).toEqual([
      { field: 'label', text: 'Land Bridges', ranges: [[0, 4]], partial: true },
      { field: 'searchText', text: LAND_BLURB, ranges: [[0, 6]], partial: true },
    ])
    expect(contextMatch(split.matches)?.field).toBe('searchText')
  })

  test('words must start a word: a substring inside one ranks below', () => {
    // "imber" is inside "Timber" (tier 3, though in the label), and starts "Imbert Street" in the other row's blurb (tier 2)
    expect(ranked('imber', { inside: { label: 'Mass Timber' }, start: { label: 'Other', searchText: 'Imbert Street' } })).toEqual([
      [2, 'start'],
      [3, 'inside'],
    ])
  })

  test('an empty query lists every action', () => {
    expect(ranked('')).toEqual([
      [1, 'section:block-1'],
      [1, 'news:fulop'],
      [1, 'section:land-bridges'],
      [1, 'section:block-1-design'],
    ])
  })

  test('priority orders results within a tier, never across tiers', () => {
    const registry: ActionRegistry = {
      scattered: { label: FULOP, priority: 1000 },
      blurb: { label: 'Land Bridges', searchText: LAND_BLURB },
      title: { label: 'Mass Timber' },
      boosted: { label: 'Mass Timber', priority: 1 },
    }
    expect(ranked('mass timber', registry)).toEqual([[1, 'boosted'], [1, 'title'], [2, 'blurb'], [5, 'scattered']])
  })
})

const rowMarks = (page: Page, i: number, part: 'label' | 'snippet') =>
  page.locator('.kbd-omnibar-result').nth(i).locator(`.kbd-omnibar-result-${part} mark`)

test.describe('Omnibar rows', () => {
  test('words out of order find the label; a label holding only some of them gets a snippet', async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/slide-search')
    await page.getByRole('button', { name: 'Search slides' }).click()
    await page.locator('.kbd-omnibar-input').fill('credits bill')
    const rows = page.locator('.kbd-omnibar-result')
    await expect(rows.locator('.kbd-omnibar-result-label')).toHaveText(['3. GCS bill: net of credits', '3. GCS bill'])
    await expect(rowMarks(page, 0, 'label')).toHaveText(['bill', 'credits'])
    await expect(rows.nth(0).locator('.kbd-omnibar-result-snippet')).toHaveCount(0)
    await expect(rowMarks(page, 1, 'label')).toHaveText(['bill'])
    await expect(rows.nth(1).locator('.kbd-omnibar-result-snippet')).toHaveText('…to $58k gross, but the bill net of credits was $41k after the committed-use…')
    await expect(rowMarks(page, 1, 'snippet')).toHaveText(['bill', 'credits'])
  })

  test('endpoint entries rank the same way, unless they keep their own order', async ({ page }) => {
    await page.goto('/many-actions?sortProbe&n=5')
    await page.waitForSelector('#demo', { timeout: 5000 })
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('Control+k')
    await page.locator('.kbd-omnibar-input').fill('st kennedy')
    const group = (name: string) => page.locator('.kbd-omnibar-result', { has: page.locator('.kbd-omnibar-result-category', { hasText: name }) })
    // "Kennedy St" holds both words, out of order; "ROUTE 501" (keyword "Kennedy Blvd") only one
    await expect(group('Scored').locator('.kbd-omnibar-result-label')).toHaveText(['Kennedy St', 'ROUTE 501'])
    await expect(group('Scored').first().locator('.kbd-omnibar-result-label mark')).toHaveText(['Kennedy', 'St'])
    await expect(group('Ranked').locator('.kbd-omnibar-result-label')).toHaveText(['ROUTE 501', 'Kennedy St'])
  })
})
