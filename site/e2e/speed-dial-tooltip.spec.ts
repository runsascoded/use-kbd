import { test, expect, type Locator } from '@playwright/test'

const centerY = async (locator: Locator) => {
  const box = (await locator.boundingBox())!
  return box.y + box.height / 2
}

/**
 * The site's `SpeedDial` takes a floating-ui `TooltipRenderer`, which keeps
 * the first anchor it gets: each button needs a renderer of its own. Each
 * `hover()` moves straight from one button into the next, as a pointer
 * crossing the dial's touching circles does.
 */
test('each SpeedDial tooltip sits beside its own button', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
  await page.goto('/')
  const primary = page.locator('.kbd-speed-dial-primary')
  await primary.hover()
  const actions = await page.locator('.kbd-speed-dial-action').all()
  // Bottom to top: the primary button, the chevron, then each action
  const buttons = [primary, page.locator('.kbd-speed-dial-chevron'), ...actions.reverse()]
  const tooltip = page.getByRole('tooltip')
  const kbd = tooltip.locator('kbd')
  const seen: [string, string | null][] = []
  for (const button of buttons) {
    await button.hover()
    const label = (await button.getAttribute('aria-label'))!
    await expect(tooltip.locator('.speed-dial-tooltip-label')).toHaveText(label)
    await expect.poll(async () => Math.round(Math.abs(await centerY(tooltip) - await centerY(button))), { message: label }).toBe(0)
    seen.push([label, await kbd.count() ? await kbd.textContent() : null])
  }
  // With the hotkey of the action each runs ("Desktop Chrome" has a Windows user agent)
  expect(seen).toEqual([
    ['Open command palette', 'Ctrl+K'],
    // Hover-opened: clicking it pins the dial open
    ['Keep actions open', null],
    ['Hide button', null],
    ['Theme: System (light)', 'Shift+T'],
    ['View source on GitHub', null],
    ['Shortcuts', '?'],
  ])
})
