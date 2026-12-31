import { test, expect, devices, type Locator, type Page } from '@playwright/test'

/**
 * `/speed-dial`'s "Staying out of the way", for the `'move'` policy and top
 * corners: elements registered to move the dial send it to the nearest corner
 * clear of everything it avoids (or tuck it, if none is), and it comes back
 * when they go. In a top corner, it opens downward.
 */

type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'

/** Where the dial is, from `:root`'s `data-speed-dial-corner` and `data-speed-dial-form` */
async function expectPlaced(page: Page, corner: Corner, form: 'fab' | 'tab') {
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-speed-dial-corner', corner)
  await expect(html).toHaveAttribute('data-speed-dial-form', form)
}

const rootVars = (page: Page, ...names: string[]) =>
  page.evaluate(ns => ns.map(n => document.documentElement.style.getPropertyValue(n)), names)

const container = (page: Page) => page.locator('.kbd-speed-dial')
const primary = (page: Page) => page.locator('.kbd-speed-dial-primary')
const chevron = (page: Page) => page.locator('.kbd-speed-dial-chevron')
const tab = (page: Page) => page.locator('.kbd-speed-dial-tab')
/** The menu's items' labels, nearest the FAB (or tab) first */
const items = (page: Page) => page.locator('.kbd-speed-dial-action').evaluateAll(els => els.map(el => el.getAttribute('aria-label')))

/** Wait for the dial's animations (moving, opening, its buttons' transitions) to finish */
const settled = (page: Page) => container(page).evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))

/** An element's distances from the two screen edges of `corner` (e.g. top, right) */
const fromEdges = (el: Locator, corner: Corner) => el.evaluate((el, corner) => {
  const r = el.getBoundingClientRect()
  const { clientWidth: vw, clientHeight: vh } = document.documentElement
  const [v, h] = corner.split('-')
  return [v === 'top' ? r.top : vh - r.bottom, h === 'left' ? r.left : vw - r.right]
}, corner)

/** Which way the chevron points */
const chevronPoints = (page: Page) => chevron(page).locator('path').evaluate(p => ({
  'M18 15l-6-6-6 6': 'up',
  'M6 9l6 6 6-6': 'down',
} as Record<string, string>)[p.getAttribute('d')!])

/** The dial's buttons' labels, top to bottom on screen */
const topToBottom = (page: Page) => container(page).locator('.kbd-speed-dial-primary, .kbd-speed-dial-chevron, .kbd-speed-dial-action').evaluateAll(els =>
  els.map(el => [el.getAttribute('aria-label'), el.getBoundingClientRect().top] as const)
    .sort(([, a], [, b]) => a - b)
    .map(([label]) => label))

/** Record each slide between corners: the `translate` keyframes animated on the dial */
const recordSlides = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { slides: unknown[] }
  w.slides = []
  const animate = Element.prototype.animate
  Element.prototype.animate = function (keyframes, options) {
    if (this.classList.contains('kbd-speed-dial')) w.slides.push((keyframes as Keyframe[]).map(k => k.translate))
    return animate.call(this, keyframes, options)
  }
})
const slides = (page: Page) => page.evaluate(() => (window as unknown as { slides: unknown[] }).slides)

/** Add a fixed element the dial avoids (plain DOM, `data-speed-dial-avoid`) */
const addAvoided = (page: Page, id: string, policy: '' | 'move', css: string) => page.evaluate(({ id, policy, css }) => {
  const el = document.createElement('div')
  el.id = id
  el.setAttribute('data-speed-dial-avoid', policy)
  el.style.cssText = `position: fixed; pointer-events: none; ${css}`
  document.body.append(el)
}, { id, policy, css })
const remove = (page: Page, id: string) => page.evaluate(id => document.getElementById(id)!.remove(), id)

const MENU = ['Shortcuts', 'Count', 'Reset the count', 'Jump to the bottom', 'View source on GitHub', 'Theme: System (dark)', 'Hide button']
const TUCKED_MENU = ['Open command palette', ...MENU]

test.describe('SpeedDial: moving to a clear corner, and top corners (mouse)', () => {
  test.use({ colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(primary(page)).toBeVisible()
  })

  test('in a top corner, it opens downward: the primary button stays put, the chevron and menu below it', async ({ page }) => {
    await page.getByTestId('home').selectOption('top-right')
    await expectPlaced(page, 'top-right', 'fab')
    await settled(page)
    expect(await fromEdges(primary(page), 'top-right')).toEqual([20, 20])
    expect(await chevronPoints(page)).toBe('down')
    // Offset 20 + primary 48 + gap 8 + chevron 40, + 8 clearance; offset 20 + 48, + 8
    expect(await rootVars(page, '--speed-dial-clear-top', '--speed-dial-clear-right', '--speed-dial-clear-bottom')).toEqual(['124px', '76px', ''])

    await chevron(page).click()
    expect(await items(page)).toEqual(MENU)
    await settled(page)
    expect(await fromEdges(primary(page), 'top-right')).toEqual([20, 20])
    expect(await topToBottom(page)).toEqual(['Open command palette', 'Collapse actions', ...MENU])
    expect(await chevronPoints(page)).toBe('up')
  })

  test('an element registered to move it sends it to the nearest clear corner, sliding; it comes back after', async ({ page }) => {
    await recordSlides(page)
    await page.getByTestId('widget').selectOption('moved')
    // Landscape: the top right is nearer than the bottom left
    await expectPlaced(page, 'top-right', 'fab')
    await settled(page)
    expect(await fromEdges(primary(page), 'top-right')).toEqual([20, 20])
    expect(await rootVars(page, '--speed-dial-clear-top', '--speed-dial-clear-right', '--speed-dial-clear-bottom')).toEqual(['124px', '76px', ''])

    await page.getByTestId('widget').selectOption('none')
    await expectPlaced(page, 'bottom-right', 'fab')
    await settled(page)
    expect(await fromEdges(primary(page), 'bottom-right')).toEqual([20, 20])
    // From its footprint's top in the bottom corner (offset 20, 96 tall) to the top corner's (20), and back
    const vh = await page.evaluate(() => document.documentElement.clientHeight)
    const dy = vh - 20 - 96 - 20
    expect(await slides(page)).toEqual([[`0px ${dy}px`, '0 0'], [`0px ${-dy}px`, '0 0']])
  })

  test('a resize while it\'s moved doesn\'t send it home and back', async ({ page }) => {
    await recordSlides(page)
    await page.getByTestId('widget').selectOption('moved')
    await expectPlaced(page, 'top-right', 'fab')
    await settled(page)
    const vh = await page.evaluate(() => document.documentElement.clientHeight)
    // Each corner it's in, as it changes (the clearance effect re-sets the same corner as the footprint changes)
    await page.evaluate(() => {
      const w = window as unknown as { corners: (string | undefined)[] }
      w.corners = []
      new MutationObserver(() => w.corners.push(document.documentElement.dataset.speedDialCorner))
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-speed-dial-corner'] })
    })
    await page.setViewportSize({ width: 1200, height: 700 })
    await expectPlaced(page, 'top-right', 'fab')
    await page.waitForTimeout(500)
    const corners = await page.evaluate(() => (window as unknown as { corners: string[] }).corners)
    expect([...new Set(corners)]).toEqual(['top-right'])
    // Only the first move slid
    expect(await slides(page)).toEqual([[`0px ${vh - 136}px`, '0 0']])
    expect(await fromEdges(primary(page), 'top-right')).toEqual([20, 20])
  })

  test('it skips corners where other things it avoids are', async ({ page }) => {
    await addAvoided(page, 'top-right-thing', '', 'top: 0; right: 0; width: 200px; height: 200px')
    await expectPlaced(page, 'bottom-right', 'fab')
    await page.getByTestId('widget').selectOption('moved')
    await expectPlaced(page, 'bottom-left', 'fab')
    await settled(page)
    expect(await fromEdges(primary(page), 'bottom-left')).toEqual([20, 20])
    expect(await rootVars(page, '--speed-dial-clear-bottom', '--speed-dial-clear-left', '--speed-dial-clear-right')).toEqual(['124px', '76px', ''])

    await remove(page, 'top-right-thing')
    // The top right is clear again, and nearer
    await expectPlaced(page, 'top-right', 'fab')
  })

  test('with no corner clear, it tucks at home', async ({ page }) => {
    await addAvoided(page, 'overlay', 'move', 'inset: 0')
    await expectPlaced(page, 'bottom-right', 'tab')
    await remove(page, 'overlay')
    await expectPlaced(page, 'bottom-right', 'fab')
  })

  test('something to tuck for at home tucks it, even with something to move for there too', async ({ page }) => {
    await page.getByTestId('widget').selectOption('moved')
    await expectPlaced(page, 'top-right', 'fab')
    await page.getByRole('button', { name: 'Open the panel' }).click()
    await expectPlaced(page, 'bottom-right', 'tab')
  })

  test('with reduced motion, it moves without sliding', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await recordSlides(page)
    await page.getByTestId('widget').selectOption('moved')
    await expectPlaced(page, 'top-right', 'fab')
    expect(await fromEdges(primary(page), 'top-right')).toEqual([20, 20])
    expect(await slides(page)).toEqual([])
  })

  test("tucked in a top corner, its tab's menu opens below the tab", async ({ page }) => {
    await page.getByTestId('home').selectOption('top-right')
    await addAvoided(page, 'top-right-thing', '', 'top: 0; right: 0; width: 200px; height: 200px')
    await expectPlaced(page, 'top-right', 'tab')
    await settled(page)
    await tab(page).click()
    expect(await items(page)).toEqual(TUCKED_MENU)
    await settled(page)
    const t = (await tab(page).boundingBox())!
    // Centered on where the primary button was: offset 20, + (48 - 44) / 2
    expect(t.y).toBe(22)
    const first = (await page.locator('.kbd-speed-dial-action').first().boundingBox())!
    // The menu starts a gap (8px) below the tab
    expect(first.y - (t.y + t.height)).toBe(8)
  })
})

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']

test.describe('SpeedDial: moving to a clear corner (touch)', () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(primary(page)).toBeVisible()
  })

  test('portrait: a corner widget that moves it sends it to the bottom left', async ({ page }) => {
    await page.getByTestId('widget').selectOption('moved')
    await expectPlaced(page, 'bottom-left', 'fab')
    await settled(page)
    expect(await fromEdges(primary(page), 'bottom-left')).toEqual([20, 20])
  })

  test('a panel across the bottom that moves it sends it to the top right, where it opens downward', async ({ page }) => {
    await page.getByTestId('panel-policy').selectOption('move')
    await page.getByRole('button', { name: 'Open the panel' }).tap()
    await expectPlaced(page, 'top-right', 'fab')
    await settled(page)
    expect(await fromEdges(primary(page), 'top-right')).toEqual([20, 20])

    await chevron(page).tap()
    expect(await items(page)).toEqual(MENU)
    await settled(page)
    expect(await topToBottom(page)).toEqual(['Open command palette', 'Collapse actions', ...MENU])
    await page.locator('h1').tap()
    expect(await items(page)).toEqual([])

    await page.getByTestId('panel').getByRole('button', { name: 'Close the panel' }).tap()
    await expectPlaced(page, 'bottom-right', 'fab')
  })
})
