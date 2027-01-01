import { test, expect, type Page } from '@playwright/test'

/**
 * The command palette's default hotkey is `mod+k`: ⌘K on a Mac, Ctrl+K
 * elsewhere. Off a Mac, `meta` is the Windows or Super key, whose combinations
 * the OS or desktop takes (Win+K opens Windows' Cast panel), so a `meta+k`
 * default never reached the page there.
 */

const MAC_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const backdrop = (page: Page) => page.locator('.kbd-omnibar-backdrop')

/** The speed dial's search button's tooltip: [label, hotkey] */
async function searchTip(page: Page) {
  await page.locator('.kbd-speed-dial-primary').hover()
  const tip = page.locator('.kbd-speed-dial-tooltip')
  await expect(tip).toBeVisible()
  return [await tip.locator('.kbd-speed-dial-tooltip-label').textContent(), await tip.locator('kbd').textContent()]
}

const PLATFORMS = [
  // The project's device ("Desktop Chrome") has a Windows user agent
  { platform: 'off a Mac', userAgent: undefined, opens: 'Control+k', other: 'Meta+k', shown: 'Ctrl+K' },
  { platform: 'on a Mac', userAgent: MAC_UA, opens: 'Meta+k', other: 'Control+k', shown: '⌘K' },
]

for (const { platform, userAgent, opens, other, shown } of PLATFORMS) {
  test.describe(`The command palette's hotkey, ${platform}`, () => {
    if (userAgent) test.use({ userAgent })

    test(`is ${shown}`, async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
      expect(await searchTip(page)).toEqual(['Open command palette', shown])

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      // The other platform's key does nothing (opening shows the backdrop within a frame or two)
      await page.keyboard.press(other)
      await page.waitForTimeout(300)
      await expect(backdrop(page)).toHaveCount(0)

      await page.keyboard.press(opens)
      await expect(page.locator('.kbd-omnibar-input')).toBeFocused()
      // It toggles closed too
      await page.keyboard.press(opens)
      await expect(backdrop(page)).toHaveCount(0)
    })
  })
}
