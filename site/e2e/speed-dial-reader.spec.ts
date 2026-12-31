import { test, expect, devices, type Locator, type Page } from '@playwright/test'

/**
 * The reader moves or hides the dial (`movable`, on by default): dragged past
 * 8px, it snaps to the corner of the screen's quarter it's let go in; Shift+
 * arrow keys move it a corner at a time; "Hide button" tucks it into its tab
 * until "Show button" or a drag of the tab brings it back. Both persist in
 * `localStorage`, and putting it back in the app's corner forgets that one.
 */

type Corner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'

const KEY = 'use-kbd-speed-dial'
const stored = (page: Page) => page.evaluate(k => localStorage.getItem(k), KEY)

/** Where the dial is, from `:root`'s `data-speed-dial-corner` and `data-speed-dial-form` */
async function expectPlaced(page: Page, corner: Corner, form: 'fab' | 'tab') {
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-speed-dial-corner', corner)
  await expect(html).toHaveAttribute('data-speed-dial-form', form)
}

const container = (page: Page) => page.locator('.kbd-speed-dial')
const primary = (page: Page) => page.locator('.kbd-speed-dial-primary')
const chevron = (page: Page) => page.locator('.kbd-speed-dial-chevron')
const tab = (page: Page) => page.locator('.kbd-speed-dial-tab')
const omnibars = (page: Page) => page.locator('.kbd-omnibar')
/** The menu's items' labels, nearest the FAB (or tab) first */
const items = (page: Page) => page.locator('.kbd-speed-dial-action').evaluateAll(els => els.map(el => el.getAttribute('aria-label')))
const events = (page: Page) => page.getByTestId('events').locator('li').allTextContents()
/** The corners' footprints shown while dragging, and which is marked as where it would go */
const drops = (page: Page) => page.locator('.kbd-speed-dial-drop').evaluateAll(els =>
  Object.fromEntries(els.map(el => [(el as HTMLElement).dataset.corner, el.classList.contains('kbd-speed-dial-drop-target')])))

/** Wait for the dial's animations (sliding, its buttons' transitions) to finish */
const settled = (page: Page) => page.locator('.kbd-speed-dial').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))

/** An element's distances from the two screen edges of `corner` (e.g. top, right) */
const fromEdges = (el: Locator, corner: Corner) => el.evaluate((el, corner) => {
  const r = el.getBoundingClientRect()
  const { clientWidth: vw, clientHeight: vh } = document.documentElement
  const [v, h] = corner.split('-')
  return [v === 'top' ? r.top : vh - r.bottom, h === 'left' ? r.left : vw - r.right]
}, corner)

const center = async (el: Locator) => {
  const b = (await el.boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** Drag with the mouse from `el`'s center by (dx, dy); `during` runs before letting go */
async function mouseDrag(page: Page, el: Locator, dx: number, dy: number, during?: () => Promise<void>) {
  const { x, y } = await center(el)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 8 })
  await during?.()
  await page.mouse.up()
}

/** Record the `translate` keyframes animated on the dial (its slides) */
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

const MENU = ['Shortcuts', 'Count', 'Reset the count', 'Jump to the bottom', 'View source on GitHub', 'Theme: System (dark)']

test.describe('SpeedDial: the reader moves or hides it (mouse, keyboard)', () => {
  test.use({ colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expectPlaced(page, 'bottom-right', 'fab')
  })

  test('dragged, it snaps to the corner of the quarter it\'s let go in; the release isn\'t a click; it persists', async ({ page }) => {
    await mouseDrag(page, primary(page), -900, -500, async () => {
      // Each corner's footprint, the top left marked
      expect(await drops(page)).toEqual({ 'bottom-right': false, 'bottom-left': false, 'top-right': false, 'top-left': true })
    })
    await expectPlaced(page, 'top-left', 'fab')
    await settled(page)
    // The container: pressing the primary button focused it, which scales it
    expect(await fromEdges(container(page), 'top-left')).toEqual([20, 20])
    expect(await drops(page)).toEqual({})
    // Pressed and let go on the search button, it didn't open search; the
    // menu that hovering opened closed as the drag began
    await expect(omnibars(page)).toHaveCount(0)
    await expect(chevron(page)).toHaveAttribute('aria-expanded', 'false')
    expect(await events(page)).toEqual(['open (hover)', 'close (hover)'])
    expect(await stored(page)).toBe('{"corner":"top-left"}')

    await page.reload()
    await expectPlaced(page, 'top-left', 'fab')

    // Back in the app's corner, it forgets the reader's
    await mouseDrag(page, chevron(page), 900, 500)
    await expectPlaced(page, 'bottom-right', 'fab')
    expect(await stored(page)).toBe(null)
  })

  test('a press that moves less than 8px is a click', async ({ page }) => {
    await mouseDrag(page, primary(page), 5, 0)
    await expect(omnibars(page)).toHaveCount(1)
    await expectPlaced(page, 'bottom-right', 'fab')
    expect(await stored(page)).toBe(null)
  })

  test('let go in its own corner, it slides back from where it was dropped', async ({ page }) => {
    await recordSlides(page)
    await mouseDrag(page, primary(page), -200, -100)
    await expectPlaced(page, 'bottom-right', 'fab')
    expect(await slides(page)).toEqual([['-200px -100px', '0 0']])
    expect(await stored(page)).toBe(null)
  })

  test('"Hide button" tucks it, through a reload; "Show button" brings it back', async ({ page }) => {
    await chevron(page).focus()
    await page.keyboard.press('Enter')
    expect(await items(page)).toEqual([...MENU, 'Hide button'])
    await page.getByRole('menuitem', { name: 'Hide button' }).click()
    await expectPlaced(page, 'bottom-right', 'tab')
    expect(await stored(page)).toBe('{"hidden":true}')

    await page.reload()
    await expectPlaced(page, 'bottom-right', 'tab')
    await tab(page).click()
    expect(await items(page)).toEqual(['Open command palette', ...MENU, 'Show button'])
    await page.getByRole('menuitem', { name: 'Show button' }).click()
    await expectPlaced(page, 'bottom-right', 'fab')
    expect(await stored(page)).toBe(null)
    expect(await events(page)).toEqual(['open (tab)', 'action: _show', 'close (action)'])
  })

  test('`hideLabel` and `showLabel` name its Hide and Show items', async ({ page }) => {
    await page.getByRole('textbox', { name: 'Its Hide item (hideLabel)' }).fill('Hide these controls')
    await page.getByRole('textbox', { name: 'Its Show item (showLabel)' }).fill('Show these controls')
    await chevron(page).focus()
    await page.keyboard.press('Enter')
    expect(await items(page)).toEqual([...MENU, 'Hide these controls'])
    await page.getByRole('menuitem', { name: 'Hide these controls', exact: true }).click()
    await expectPlaced(page, 'bottom-right', 'tab')
    await tab(page).click()
    expect(await items(page)).toEqual(['Open command palette', ...MENU, 'Show these controls'])
    await page.getByRole('menuitem', { name: 'Show these controls', exact: true }).click()
    await expectPlaced(page, 'bottom-right', 'fab')
    expect(await events(page)).toEqual([
      'open (chevron)', 'action: _hide', 'close (action)',
      'open (tab)', 'action: _show', 'close (action)',
    ])
  })

  test('hidden, dragging its tab out shows it', async ({ page }) => {
    await chevron(page).focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menuitem', { name: 'Hide button' }).click()
    await expectPlaced(page, 'bottom-right', 'tab')
    // Its slide-in done, so its center is where it rests
    await settled(page)
    await mouseDrag(page, tab(page), -80, 0)
    await expectPlaced(page, 'bottom-right', 'fab')
    // Neither the release, nor sliding back under the pointer, opened it
    await expect(chevron(page)).toHaveAttribute('aria-expanded', 'false')
    expect(await events(page)).toEqual(['open (chevron)', 'action: _hide', 'close (action)'])
    expect(await stored(page)).toBe(null)
  })

  test('Shift+arrow keys on it move it a corner at a time; focus stays on it', async ({ page }) => {
    await primary(page).focus()
    const placed: string[] = []
    for (const key of ['Shift+ArrowLeft', 'Shift+ArrowUp', 'Shift+ArrowUp', 'Shift+ArrowRight', 'Shift+ArrowDown']) {
      await page.keyboard.press(key)
      placed.push((await page.locator('html').getAttribute('data-speed-dial-corner'))!)
      if (key === 'Shift+ArrowUp') expect(await stored(page)).toBe('{"corner":"top-left"}')
    }
    // Up from the top stays put
    expect(placed).toEqual(['bottom-left', 'top-left', 'top-left', 'top-right', 'bottom-right'])
    await expect(primary(page)).toBeFocused()
    expect(await stored(page)).toBe(null)
  })

  test('`movable` off: no "Hide button", and a drag doesn\'t move it', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'The reader can drag it to another corner' }).uncheck()
    await chevron(page).focus()
    await page.keyboard.press('Enter')
    expect(await items(page)).toEqual(MENU)
    await page.keyboard.press('Escape')
    await mouseDrag(page, primary(page), -900, -500, async () => {
      expect(await drops(page)).toEqual({})
    })
    await expectPlaced(page, 'bottom-right', 'fab')
    expect(await stored(page)).toBe(null)
  })
})

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']

/** A touch from `from` to `to` (CDP touch events, which Playwright's touchscreen only taps), held `holdMs` first */
async function touchDrag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, holdMs = 0) {
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: string, x?: number, y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: x === undefined ? [] : [{ x, y: y! }] })
  await touch('touchStart', from.x, from.y)
  if (holdMs) await page.waitForTimeout(holdMs)
  const steps = 8
  for (let i = 1; i <= steps; i++) {
    await touch('touchMove', from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps)
  }
  await touch('touchEnd')
}

test.describe('SpeedDial: the reader moves it (touch)', () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expectPlaced(page, 'bottom-right', 'fab')
  })

  test('a touch drag snaps it to a corner, opening nothing', async ({ page }) => {
    await touchDrag(page, await center(primary(page)), { x: 60, y: 100 })
    await expectPlaced(page, 'top-left', 'fab')
    await settled(page)
    expect(await fromEdges(container(page), 'top-left')).toEqual([20, 20])
    await expect(omnibars(page)).toHaveCount(0)
    await expect(chevron(page)).toHaveAttribute('aria-expanded', 'false')
    expect(await stored(page)).toBe('{"corner":"top-left"}')
  })

  test('a long press that then moves opens the menu, and doesn\'t drag', async ({ page }) => {
    await touchDrag(page, await center(primary(page)), { x: 60, y: 100 }, 600)
    await expectPlaced(page, 'bottom-right', 'fab')
    await expect(chevron(page)).toHaveAttribute('aria-expanded', 'true')
    expect(await events(page)).toEqual(['open (long-press)'])
    expect(await stored(page)).toBe(null)
  })
})
