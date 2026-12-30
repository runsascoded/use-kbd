import { test, expect, type Page } from '@playwright/test'
import { createRequire } from 'node:module'
import { ResultPreview, type OmnibarSelection } from 'use-kbd'

// Server-render with the React that use-kbd resolves: it's linked from the repo root, whose React (a dev dependency)
// isn't the site's, and one copy's elements aren't valid children for the other's renderer
const kbdRequire = createRequire(import.meta.resolve('use-kbd'))
const { createElement } = kbdRequire('react') as typeof import('react')
const { renderToStaticMarkup } = kbdRequire('react-dom/server') as typeof import('react-dom/server')

const input = (page: Page) => page.locator('.kbd-omnibar-inline .kbd-omnibar-input')
const selectedLabel = (page: Page) => page.locator('.kbd-omnibar-dropdown .kbd-omnibar-result.selected .kbd-omnibar-result-label')

/** The preview pane's `<ResultPreview>`, parsed: each part's text, and its `<mark>`ed parts */
const preview = (page: Page) => page.locator('.kbd-omnibar-preview').evaluate(el => {
  const c = el.querySelector('.kbd-omnibar-preview-content')
  if (!c) return null
  const text = (sel: string) => c.querySelector(sel)?.textContent ?? null
  const marked = (e: Element | null) => e && { text: e.textContent, marks: [...e.querySelectorAll('mark')].map(m => m.textContent) }
  return {
    title: marked(c.querySelector('.kbd-omnibar-preview-title')),
    group: text('.kbd-omnibar-preview-group'),
    url: text('.kbd-omnibar-preview-url'),
    description: marked(c.querySelector('.kbd-omnibar-preview-description')),
    bindings: [...c.querySelectorAll('.kbd-omnibar-preview-bindings .kbd-kbd')].map(k => k.textContent),
    hits: [...c.querySelectorAll('.kbd-omnibar-result-context-hit')].map(h => ({
      heading: h.querySelector('.kbd-omnibar-result-context-heading')?.textContent ?? null,
      ...marked(h.querySelector('.kbd-omnibar-result-context-text'))!,
    })),
  }
})

const box = (page: Page, sel: string) => page.locator(`.kbd-omnibar-dropdown ${sel}`).boundingBox()

test.describe('preview pane (`renderPreview` + `<ResultPreview>`) in the search box', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
  })

  test('follows the selection: an endpoint entry, with every matching section', async ({ page }) => {
    await page.goto('/search-box?preview')
    await input(page).click()
    await input(page).fill('key')
    await expect(selectedLabel(page)).toHaveText('Key lookup')
    // The docs endpoint's results arrive after the actions'; wait for them, or the arrows count from a shorter list
    await expect(page.locator('.kbd-omnibar-dropdown .kbd-omnibar-result-label', { hasText: 'Rotating API keys' })).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(selectedLabel(page)).toHaveText('Rotating API keys')
    expect(await preview(page)).toEqual({
      title: { text: 'Rotating API keys', marks: ['key'] },
      group: 'Docs',
      url: null,
      description: null,
      bindings: [],
      hits: [
        { heading: 'When to rotate', text: 'Rotate API keys every 90 days, and right away if a key may have leaked.', marks: ['key', 'key'] },
        { heading: 'Revoking old keys', text: 'Revoke the old key once deploys use the new one; requests signed with it fail with 401 & a "key revoked" error.', marks: ['key', 'key'] },
      ],
    })
    await page.keyboard.press('ArrowDown')
    await expect(selectedLabel(page)).toHaveText('Webhooks')
    expect(await preview(page)).toEqual({
      title: { text: 'Webhooks', marks: [] },
      group: 'Docs',
      url: null,
      description: null,
      bindings: [],
      hits: [
        { heading: 'Signing', text: 'Each webhook request carries a signature header, computed with your signing secret (not your API keys).', marks: ['key'] },
      ],
    })
  })

  test("a local action: its group and bindings", async ({ page }) => {
    await page.goto('/search-box?preview')
    await input(page).click()
    await input(page).fill('increment')
    await expect(selectedLabel(page)).toHaveText('Increment')
    expect(await preview(page)).toEqual({
      title: { text: 'Increment', marks: ['Increment'] },
      group: 'Counter',
      url: null,
      description: null,
      bindings: ['+'],
      hits: [],
    })
  })

  test('no results, no pane; off without `renderPreview`', async ({ page }) => {
    await page.goto('/search-box?preview')
    await input(page).click()
    await input(page).fill('zzqqxx')
    await expect(page.locator('.kbd-omnibar-no-results')).toHaveText('No matching commands')
    await expect(page.locator('.kbd-omnibar-preview')).toHaveCount(0)
    await page.goto('/search-box')
    await input(page).click()
    await input(page).fill('key')
    await expect(selectedLabel(page)).toHaveText('Key lookup')
    await expect(page.locator('.kbd-omnibar-preview')).toHaveCount(0)
  })

  test("the selection stays put when an endpoint answers; a new query resets it", async ({ page }) => {
    await page.goto('/search-box?preview')
    await input(page).click()
    await input(page).fill('key')
    await expect(selectedLabel(page)).toHaveText('Key lookup')
    await page.keyboard.press('ArrowDown')
    await expect(selectedLabel(page)).toHaveText('Command palette')
    // The async "fruits" endpoint answers (with nothing) after its 150ms debounce and 60ms fetch; nothing visible
    // changes, so wait past it
    await page.waitForTimeout(500)
    await expect(selectedLabel(page)).toHaveText('Command palette')
    await expect(page.locator('.kbd-omnibar-preview-title')).toHaveText('Command palette')
    await input(page).fill('lookup')
    await expect(selectedLabel(page)).toHaveText('Key lookup')
  })

  for (const { width, layout } of [{ width: 1100, layout: 'beside' }, { width: 560, layout: 'under' }]) {
    test(`${width}px wide: the pane is ${layout} the results`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/search-box?preview')
      await input(page).click()
      await input(page).fill('key')
      await expect(page.locator('.kbd-omnibar-preview-content')).toBeVisible()
      const results = (await box(page, '.kbd-omnibar-results'))!
      const pane = (await box(page, '.kbd-omnibar-preview'))!
      expect(layout === 'beside'
        ? { left: pane.x >= results.x + results.width - 1, top: pane.y }
        : { top: pane.y >= results.y + results.height - 1, left: pane.x },
      ).toEqual(layout === 'beside' ? { left: true, top: results.y } : { top: true, left: results.x })
    })
  }
})

test.describe('touch-only device', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } })

  test('no pane: nothing moves the selection', async ({ page }) => {
    await page.goto('/search-box?preview')
    await input(page).tap()
    await input(page).fill('key')
    await expect(selectedLabel(page)).toHaveText('Key lookup')
    await expect(page.locator('.kbd-omnibar-preview')).toBeHidden()
  })
})

test.describe('<ResultPreview> markup', () => {
  const render = (selected: OmnibarSelection, query: string) => renderToStaticMarkup(createElement(ResultPreview, { selected, query }))

  test('a local action: URL, highlighted description, bindings, and keyword hits', () => {
    expect(render({
      type: 'local',
      result: {
        id: 'help:docs',
        action: { label: 'Open docs', group: 'Help', description: 'Read the guide online', href: () => '/docs?v=2', keywords: ['manual'] },
        bindings: ['g d'],
        score: 1,
        labelMatches: [],
        matches: [
          { field: 'keyword', text: 'manual', ranges: [[0, 3]], score: 1 },
          { field: 'description', text: 'Read the guide online', ranges: [[9, 14]], score: 0.5 },
        ],
      },
    }, 'man')).toBe([
      '<div class="kbd-omnibar-preview-content" data-type="local">',
      '<div class="kbd-omnibar-preview-header"><span class="kbd-omnibar-preview-title">Open docs</span><span class="kbd-omnibar-preview-group">Help</span></div>',
      '<div class="kbd-omnibar-preview-url">/docs?v=2</div>',
      '<p class="kbd-omnibar-preview-description">Read the <mark class="kbd-omnibar-match">guide</mark> online</p>',
      '<div class="kbd-omnibar-preview-bindings"><kbd class="kbd-kbd"><span>G</span><span class="kbd-sequence-sep"> </span><span>D</span></kbd></div>',
      '<span class="kbd-omnibar-result-context"><span class="kbd-omnibar-result-context-hit"><span class="kbd-omnibar-result-context-heading">Keyword</span><span class="kbd-omnibar-result-context-text"><mark class="kbd-omnibar-match">man</mark>ual</span></span></span>',
      '</div>',
    ].join(''))
  })

  test("an endpoint entry: its URL, and its snippets (the query's words highlighted where they have no ranges)", () => {
    expect(render({
      type: 'remote',
      result: {
        id: 'docs:/guide',
        endpointId: 'docs',
        priority: 0,
        score: 1,
        entry: {
          id: '/guide',
          label: 'Guide',
          href: '/guide',
          snippet: [{ heading: 'Install', text: 'Install with pnpm.' }, { text: 'Then import it.', ranges: [[5, 11]] }],
        },
        labelMatches: [],
        matches: [],
      },
    }, 'pnpm')).toBe([
      '<div class="kbd-omnibar-preview-content" data-type="remote">',
      '<div class="kbd-omnibar-preview-header"><span class="kbd-omnibar-preview-title">Guide</span></div>',
      '<div class="kbd-omnibar-preview-url">/guide</div>',
      '<span class="kbd-omnibar-result-context">',
      '<span class="kbd-omnibar-result-context-hit"><span class="kbd-omnibar-result-context-heading">Install</span><span class="kbd-omnibar-result-context-text">Install with <mark class="kbd-omnibar-match">pnpm</mark>.</span></span>',
      '<span class="kbd-omnibar-result-context-hit"><span class="kbd-omnibar-result-context-text">Then <mark class="kbd-omnibar-match">import</mark> it.</span></span>',
      '</span>',
      '</div>',
    ].join(''))
  })
})
