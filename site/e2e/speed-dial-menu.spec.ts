import { test, expect, devices, type Locator, type Page } from '@playwright/test'

/**
 * `/speed-dial`'s dial: its tooltips name the hotkey of the action each button
 * runs, and its links open in a new tab only when they leave the site.
 */

/** How bindings display: with modifier names, as "Desktop Chrome" (the project's device) has a Windows user agent */
const keys = { omnibar: 'Ctrl+K', theme: 'Shift+T' }

/** Hover each button in turn (nearest the FAB first), and read its tooltip: [label, hotkey] */
async function tooltips(page: Page, buttons: Locator) {
  const tip = page.locator('.kbd-speed-dial-tooltip')
  const label = tip.locator('.kbd-speed-dial-tooltip-label')
  const kbd = tip.locator('kbd')
  const read: [string, string | null][] = []
  for (const button of await buttons.all()) {
    await button.hover()
    await expect(label).toHaveText((await button.getAttribute('aria-label'))!)
    read.push([(await label.textContent())!, await kbd.count() ? await kbd.textContent() : null])
  }
  return read
}

test.describe('SpeedDial: its menu', () => {
  test.use({ colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test("tooltips show the hotkey of the action each button runs", async ({ page }) => {
    expect(await tooltips(page, page.locator('.kbd-speed-dial-primary'))).toEqual([
      ['Open command palette', keys.omnibar],
    ])
    // Hovering the primary button opened it
    expect(await tooltips(page, page.locator('.kbd-speed-dial-action'))).toEqual([
      ['Shortcuts', '?'],
      ['Count', '='],
      ['Reset the count', null],
      ['Jump to the bottom', null],
      ['View source on GitHub', null],
      ['Theme: System (dark)', keys.theme],
      ['Hide button', null],
    ])
  })

  test("an action keyed `_kbd_shortcuts` places the Shortcuts button, with its own label and icon", async ({ page }) => {
    await page.getByRole('checkbox', { name: /^The Shortcuts button goes after the page's actions/ }).check()
    await page.locator('.kbd-speed-dial-primary').hover()
    expect(await tooltips(page, page.locator('.kbd-speed-dial-action'))).toEqual([
      ['Count', '='],
      ['Reset the count', null],
      ['Jump to the bottom', null],
      // Its hotkey, as the built-in's
      ['Keyboard shortcuts', '?'],
      ['View source on GitHub', null],
      ['Theme: System (dark)', keys.theme],
      ['Hide button', null],
    ])
    const item = page.getByRole('menuitem', { name: 'Keyboard shortcuts', exact: true })
    await expect(item.getByTestId('own-shortcuts-icon')).toHaveCount(1)
    await item.click()
    await expect(page.locator('.kbd-modal')).toBeVisible()
    expect(await page.getByTestId('events').locator('li').allTextContents()).toEqual([
      'open (hover)', 'action: _kbd_shortcuts', 'close (action)',
    ])
  })

  test("an open tooltip follows its button's label as a click changes it", async ({ page }) => {
    const tip = page.locator('.kbd-speed-dial-tooltip')
    const read = async () => [await tip.locator('.kbd-speed-dial-tooltip-label').textContent(), await tip.locator('kbd').count() ? await tip.locator('kbd').textContent() : null]
    const chevron = page.locator('.kbd-speed-dial-chevron')
    // Hovering opened it, so the chevron would keep it open
    await chevron.hover()
    await expect(chevron).toHaveAttribute('aria-label', 'Keep actions open')
    expect(await read()).toEqual(['Keep actions open', null])
    await chevron.click()
    await expect(chevron).toHaveAttribute('aria-label', 'Collapse actions')
    expect(await read()).toEqual(['Collapse actions', null])

    // The theme cycler stays open (`keepOpen`), and its label names the theme
    const theme = page.getByRole('menuitem', { name: /^Theme: / })
    await theme.hover()
    expect(await read()).toEqual(['Theme: System (dark)', keys.theme])
    await theme.click()
    await expect(theme).toHaveAttribute('aria-label', 'Theme: Light')
    expect(await read()).toEqual(['Theme: Light', keys.theme])
  })

  test('a link opens in a new tab only when it leaves the site', async ({ page }) => {
    const chevron = page.locator('.kbd-speed-dial-chevron')
    await chevron.focus()
    await page.keyboard.press('Enter')
    const links = page.locator('a.kbd-speed-dial-action')
    expect(await links.evaluateAll(els => els.map(a => [a.getAttribute('aria-label'), a.getAttribute('target'), a.getAttribute('rel')]))).toEqual([
      ['Jump to the bottom', null, null],
      ['View source on GitHub', '_blank', 'noopener noreferrer'],
    ])

    const opened: Page[] = []
    page.context().on('page', p => opened.push(p))
    await page.getByRole('menuitem', { name: 'Jump to the bottom' }).click()
    await expect(page).toHaveURL(/\/speed-dial#bottom$/)
    expect(opened).toEqual([])
  })
})

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']

test.describe('SpeedDial: its menu (touch)', () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, colorScheme: 'dark' })

  // A tap fires a compatibility mouseenter, and no mouseleave until something else is touched
  test("a tap leaves no tooltip open: on the chevron, an action, or the tab", async ({ page }) => {
    await page.goto('/speed-dial')
    const tip = page.locator('.kbd-speed-dial-tooltip')
    const dial = page.locator('.kbd-speed-dial')

    await page.locator('.kbd-speed-dial-chevron').tap()
    await expect(dial).toHaveClass(/kbd-speed-dial-expanded/)
    await expect(tip).toHaveCount(0)

    await page.getByRole('menuitem', { name: 'Count', exact: true }).tap()
    await expect(page.getByTestId('count')).toHaveText('1')
    await expect(tip).toHaveCount(0)

    // Close it first: the logged "close (outside)" moves the page's buttons down mid-tap
    await page.getByRole('heading', { name: 'Speed dial events' }).tap()
    await expect(dial).not.toHaveClass(/kbd-speed-dial-expanded/)

    // Tucked: the tab opens the menu
    await page.getByRole('button', { name: 'Open the panel' }).tap()
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-form', 'tab')
    await page.locator('.kbd-speed-dial-tab').tap()
    await expect(page.locator('.kbd-speed-dial-tab')).toHaveAttribute('aria-expanded', 'true')
    await expect(tip).toHaveCount(0)
  })
})
