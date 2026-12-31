import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * `/speed-dial`'s dial: its tooltips name the hotkey of the action each button
 * runs, and its links open in a new tab only when they leave the site.
 */

/** How bindings display: with modifier names, as "Desktop Chrome" (the project's device) has a Windows user agent */
const keys = { omnibar: 'Win+K', theme: 'Shift+T' }

/** Hover each button in turn (nearest the FAB first), and read its tooltip: [label, hotkey] */
async function tooltips(page: Page, buttons: Locator) {
  const tip = page.locator('.speed-dial-tooltip')
  const label = tip.locator('.speed-dial-tooltip-label')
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
    ])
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
    await page.getByRole('link', { name: 'Jump to the bottom' }).click()
    await expect(page).toHaveURL(/\/speed-dial#bottom$/)
    expect(opened).toEqual([])
  })
})
