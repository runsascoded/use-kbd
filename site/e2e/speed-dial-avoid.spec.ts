import { test, expect, devices, type Locator, type Page } from '@playwright/test'

/**
 * `/speed-dial`'s "Staying out of the way" section: a bottom panel registered
 * with `useSpeedDialAvoid`, a plain-DOM banner marked `data-speed-dial-avoid`,
 * a corner widget (lifted by the clearance variables, or avoided by `avoid`
 * selectors), `useSpeedDialHidden`, and the tab's handle.
 */

/** Which form the dial is in, from `:root`'s `data-speed-dial-form` */
const expectForm = (page: Page, form: 'fab' | 'tab') =>
  expect(page.locator('html')).toHaveAttribute('data-speed-dial-form', form)

const rootVar = (page: Page, name: string) =>
  page.evaluate(n => document.documentElement.style.getPropertyValue(n), name)

function dial(page: Page) {
  return {
    primary: page.locator('.kbd-speed-dial-primary'),
    chevron: page.locator('.kbd-speed-dial-chevron'),
    tab: page.locator('.kbd-speed-dial-tab'),
    handle: page.locator('.kbd-speed-dial-tab-handle'),
    /** The menu's items' labels, nearest the FAB (or tab) first */
    items: () => page.locator('.kbd-speed-dial-action').evaluateAll(els => els.map(el => el.getAttribute('aria-label'))),
  }
}

/** Wait for the tab's slide-in (and its handle's transitions) to finish */
const settled = (tab: Locator) => tab.evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))

/** What a tap at a point would land on: the dial's tab, the dial's other parts, or the page element's `data-testid` (else its tag) */
const whatsAt = (page: Page, point: { x: number; y: number }) => page.evaluate(({ x, y }) => {
  const el = document.elementFromPoint(x, y)
  if (!el) return null
  if (el.closest('.kbd-speed-dial-tab')) return 'tab'
  if (el.closest('.kbd-speed-dial')) return 'dial'
  return el.closest('[data-testid]')?.getAttribute('data-testid') ?? el.tagName.toLowerCase()
}, point)

const events = (page: Page) => page.getByTestId('events').locator('li').allTextContents()
const openPanel = (page: Page) => page.getByRole('button', { name: 'Open the panel' }).click()

/** The tucked menu: search first, then the FAB's menu */
const TUCKED_MENU = ['Open command palette', 'Shortcuts', 'Count', 'Reset the count', 'Jump to the bottom', 'View source on GitHub', 'Theme: System (dark)', 'Hide button']

test.describe('SpeedDial: staying out of the way (mouse, keyboard)', () => {
  test.use({ colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(dial(page).primary).toBeVisible()
  })

  test('publishes its FAB footprint as clearance variables, for an app to lift what shares its corner', async ({ page }) => {
    await expectForm(page, 'fab')
    // Offset 20 + primary 48 + gap 8 + chevron 40, + 8 clearance; offset 20 + 48, + 8
    expect([await rootVar(page, '--speed-dial-clear-bottom'), await rootVar(page, '--speed-dial-clear-right')]).toEqual(['124px', '76px'])
    expect([await rootVar(page, '--speed-dial-clear-top'), await rootVar(page, '--speed-dial-clear-left')]).toEqual(['', ''])

    await page.getByTestId('widget').selectOption('lifted')
    const widget = page.getByTestId('corner-widget')
    const vh = page.viewportSize()!.height
    const box = (await widget.boundingBox())!
    expect(vh - (box.y + box.height)).toBe(124)
    // Lifted clear of it, the widget doesn't tuck it
    await expectForm(page, 'fab')
  })

  test('a registered element that overlaps it tucks it into a tab; its menu leads with search; it comes back after', async ({ page }) => {
    const { primary, chevron, tab, handle, items } = dial(page)
    await openPanel(page)
    await expectForm(page, 'tab')
    await expect(tab).toBeVisible()
    await expect(tab).toHaveAttribute('aria-expanded', 'false')
    // The FAB is off-screen, out of the focus order and the accessibility tree
    for (const el of [primary, chevron]) {
      await expect(el).toHaveAttribute('aria-hidden', 'true')
      await expect(el).toHaveAttribute('tabindex', '-1')
    }
    // The clearance variables still describe the FAB
    expect(await rootVar(page, '--speed-dial-clear-bottom')).toBe('124px')

    // The tab: a 44px target at the screen edge, its handle 8px wide
    const vw = page.viewportSize()!.width
    await settled(tab)
    const t = (await tab.boundingBox())!
    const h = (await handle.boundingBox())!
    expect([t.width, t.height, t.x + t.width]).toEqual([44, 44, vw])
    expect([h.width, h.height, h.x + h.width]).toEqual([8, 36, vw])

    await tab.click()
    await expect(tab).toHaveAttribute('aria-expanded', 'true')
    expect(await items()).toEqual(TUCKED_MENU)
    await page.getByRole('menuitem', { name: 'Open command palette', exact: true }).click()
    await expect(page.locator('.kbd-omnibar')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)

    await page.getByTestId('panel').getByRole('button', { name: 'Close the panel' }).click()
    await expectForm(page, 'fab')
    await expect(tab).toHaveCount(0)
    await expect(primary).not.toHaveAttribute('aria-hidden')
    expect(await events(page)).toEqual(['open (tab)', 'action: _kbd_search', 'close (action)'])
  })

  test('a mouse over the tab doesn\'t open the menu; a click does', async ({ page }) => {
    const { tab, items } = dial(page)
    await openPanel(page)
    await tab.hover()
    await page.waitForTimeout(300)
    expect(await items()).toEqual([])
    await tab.click()
    expect(await items()).toEqual(TUCKED_MENU)
    expect(await events(page)).toEqual(['open (tab)'])
  })

  test('plain DOM marked data-speed-dial-avoid tucks it while it overlaps', async ({ page }) => {
    await page.getByRole('button', { name: 'Add a banner' }).click()
    await expectForm(page, 'tab')
    await page.locator('.demo-banner').click()
    await expect(page.locator('.demo-banner')).toHaveCount(0)
    await expectForm(page, 'fab')
  })

  test('an element matching an `avoid` selector tucks it', async ({ page }) => {
    await page.getByTestId('widget').selectOption('avoided')
    await expectForm(page, 'tab')
    await page.getByTestId('widget').selectOption('none')
    await expectForm(page, 'fab')
  })

  test('useSpeedDialHidden tucks it, wherever things are', async ({ page }) => {
    const hide = page.getByRole('checkbox', { name: 'Hide it' })
    await hide.check()
    await expectForm(page, 'tab')
    await hide.uncheck()
    await expectForm(page, 'fab')
  })

  test('focus on the FAB as it tucks moves to the tab; Escape in its menu returns there', async ({ page }) => {
    const { primary, tab, items } = dial(page)
    await primary.focus()
    // Tuck it without moving focus
    await page.getByRole('checkbox', { name: 'Hide it' }).evaluate((el: HTMLInputElement) => el.click())
    await expectForm(page, 'tab')
    await expect(tab).toBeFocused()
    // Opened by keyboard, focus goes to its first item
    await page.keyboard.press('Enter')
    expect(await items()).toEqual(TUCKED_MENU)
    await expect(page.getByRole('menuitem', { name: 'Open command palette', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    expect(await items()).toEqual([])
    await expect(tab).toBeFocused()
    expect(await events(page)).toEqual(['open (tab)', 'close (escape)'])
  })

  test('the handle can be a caret or dots', async ({ page }) => {
    const { handle } = dial(page)
    await openPanel(page)
    for (const [kind, width] of [['caret', 20], ['dots', 14], ['pill', 8]] as const) {
      await page.getByTestId('tab-handle').selectOption(kind)
      await expect(handle).toHaveClass(`kbd-speed-dial-tab-handle kbd-speed-dial-tab-${kind}`)
      await settled(dial(page).tab)
      expect((await handle.boundingBox())!.width).toBe(width)
    }
  })

  test('with reduced motion, it tucks without sliding', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const { primary, tab } = dial(page)
    await openPanel(page)
    await expectForm(page, 'tab')
    expect(await tab.evaluate(el => getComputedStyle(el).animationName)).toBe('none')
    expect(await primary.evaluate(el => getComputedStyle(el).transitionProperty)).toBe('none')
  })
})

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']

test.describe('SpeedDial: staying out of the way (touch)', () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(dial(page).primary).toBeVisible()
  })

  test('a panel across the bottom tucks it, uncovering the slider\'s end; the tab opens the menu', async ({ page }) => {
    const { tab, items } = dial(page)
    await page.getByRole('button', { name: 'Open the panel' }).tap()
    await expectForm(page, 'tab')

    // A point on the Hue slider, inside the FAB's footprint, gets the tap, not the dial
    const { width: vw, height: vh } = page.viewportSize()!
    const hue = (await page.getByTestId('hue').boundingBox())!
    const point = { x: hue.x + hue.width - 24, y: hue.y + hue.height / 2 }
    // Offset 20 + 44 wide; 20 + 44 + 8 + 38 tall (phone sizes)
    expect(point.x).toBeGreaterThan(vw - 64)
    expect(point.y).toBeGreaterThan(vh - 110)
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('data-testid'), point)).toBe('hue')

    await settled(tab)
    const t = (await tab.boundingBox())!
    expect([t.width, t.height]).toEqual([44, 44])
    await tab.tap()
    expect(await items()).toEqual(TUCKED_MENU)
    await page.locator('h1').tap()
    expect(await items()).toEqual([])

    await page.getByTestId('panel').getByRole('button', { name: 'Close the panel' }).tap()
    await expectForm(page, 'fab')
    expect(await events(page)).toEqual(['open (tab)', 'close (outside)'])
  })
  test("tucked, only the tab takes taps: not the rest of where the FAB was", async ({ page }) => {
    const { tab } = dial(page)
    await page.getByRole('button', { name: 'Open the panel' }).tap()
    await expectForm(page, 'tab')
    await settled(tab)
    const c = (await page.locator('.kbd-speed-dial').boundingBox())!
    const t = (await tab.boundingBox())!
    // Left of the tab, in the dial's box (where the primary button was), over the panel
    const point = { x: c.x + 2, y: t.y + t.height / 2 }
    expect(point.x).toBeLessThan(t.x)
    expect(await whatsAt(page, point)).toBe('panel')
    expect(await whatsAt(page, { x: t.x + t.width / 2, y: point.y })).toBe('tab')
  })

  test("the menu opened from the tab clears the tab's square, so tapping the tab again closes it", async ({ page }) => {
    const { tab, items } = dial(page)
    await page.getByRole('button', { name: 'Open the panel' }).tap()
    await expectForm(page, 'tab')
    await tab.tap()
    expect(await items()).toEqual(TUCKED_MENU)
    await settled(page.locator('.kbd-speed-dial'))
    const t = (await tab.boundingBox())!
    const first = (await page.locator('.kbd-speed-dial-action').first().boundingBox())!
    // The menu starts a gap (8px) above the tab
    expect(t.y - (first.y + first.height)).toBe(8)
    // Every corner of the tab's square, and its center, is the tab's
    const { x, y, width: w, height: h } = t
    const points = [[x + 1, y + 1], [x + w - 1, y + 1], [x + 1, y + h - 1], [x + w - 1, y + h - 1], [x + w / 2, y + h / 2]]
    expect(await Promise.all(points.map(([px, py]) => whatsAt(page, { x: px, y: py })))).toEqual(['tab', 'tab', 'tab', 'tab', 'tab'])

    await tab.tap()
    await expect(tab).toHaveAttribute('aria-expanded', 'false')
    expect(await items()).toEqual([])
    expect(await events(page)).toEqual(['open (tab)', 'close (tab)'])
  })
})

test.describe("ModeIndicator, in the dial's corner", () => {
  test('sits beside the dial, at its clearance, not under it', async ({ page }) => {
    await page.goto('/canvas')
    const { primary } = dial(page)
    await expect(primary).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-corner', 'bottom-right')
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('g')
    await page.keyboard.press('v')
    const indicator = page.locator('.kbd-mode-indicator')
    await expect(indicator).toBeVisible()
    await settled(indicator)

    const vw = page.viewportSize()!.width
    const i = (await indicator.boundingBox())!
    const p = (await primary.boundingBox())!
    // Its right edge at `--speed-dial-clear-right` (76px), left of the primary button (68px in)
    expect([await rootVar(page, '--speed-dial-clear-right'), vw - (i.x + i.width), vw - p.x]).toEqual(['76px', 76, 68])
  })
})
