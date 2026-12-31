import { test, expect, type Page } from '@playwright/test'

/**
 * What Vimium's insert mode does with Escape in a text field: it blurs the field and swallows the key, so the page
 * never sees it (verified against Vimium 2.4.2). A palette that only listens for Escape stays open.
 */
async function swallowEscapeLikeVimium(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener('keydown', e => {
      const el = document.activeElement
      if (e.key === 'Escape' && el instanceof HTMLInputElement) {
        el.blur()
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    }, true)
  })
}

const palettes = [
  { name: 'modal omnibar', path: '/', open: '.kbd-omnibar-backdrop', input: '.kbd-omnibar-input' },
  { name: 'inline omnibar', path: '/search-box', open: '.kbd-omnibar-dropdown', input: '.kbd-omnibar-input' },
  { name: 'cmdk palette', path: '/cmdk', open: '.cmdk-palette', input: '[cmdk-input]' },
]

for (const { name, path, open, input } of palettes) {
  test.describe(`closing the ${name}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.clear())
    })

    const openPalette = async (page: Page) => {
      await page.goto(path)
      await page.locator('h1').click()
      await page.keyboard.press('Control+k')
      await expect(page.locator(open)).toBeVisible()
      await expect(page.locator(input)).toBeFocused()
      await page.keyboard.type('ca')
    }

    test('⌘K closes it', async ({ page }) => {
      await openPalette(page)
      await page.keyboard.press('Control+k')
      await expect(page.locator(open)).toHaveCount(0)
      // The modal palettes' input unmounts; the inline one's stays, blurred
      await expect(page.locator(`${input}:focus`)).toHaveCount(0)
      // ⌘K toggles: it opens again
      await page.keyboard.press('Control+k')
      await expect(page.locator(open)).toBeVisible()
    })

    test('Escape closes it, even when an extension swallows the key and blurs the input', async ({ page }) => {
      await swallowEscapeLikeVimium(page)
      await openPalette(page)
      await page.keyboard.press('Escape')
      await expect(page.locator(open)).toHaveCount(0)
    })
  })
}

test('clicking inside the modal omnibar, off the input, keeps it open', async ({ page }) => {
  await page.goto('/')
  await page.locator('h1').click()
  await page.keyboard.press('Control+k')
  await page.locator('.kbd-omnibar-input').fill('ca')
  // The footer hint: not a result row or an input
  await page.locator('.kbd-omnibar-new-tab-hint').click()
  await page.waitForTimeout(300)
  await expect(page.locator('.kbd-omnibar-backdrop')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.kbd-omnibar-backdrop')).toHaveCount(0)
})

test('LookupModal: Escape closes it, even when an extension swallows the key and blurs the input', async ({ page }) => {
  await swallowEscapeLikeVimium(page)
  await page.goto('/')
  await page.locator('h1').click()
  await page.keyboard.press('Control+Shift+k')
  await expect(page.locator('.kbd-lookup-input')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.kbd-lookup')).toHaveCount(0)
})
