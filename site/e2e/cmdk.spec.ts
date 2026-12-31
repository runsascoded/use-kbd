import { test, expect, type Page } from '@playwright/test'

const palette = (page: Page) => page.locator('.cmdk-palette')
const items = (page: Page) => palette(page).locator('[cmdk-item]')
const mod = 'Control' // the default binding is `mod+k`: Ctrl+K off a Mac, as the project's device ("Desktop Chrome") has a Windows user agent

/** `/cmdk`: a cmdk palette rendered through `<Omnibar>`'s render function (`CmdkPalette.tsx`). */
test.describe('cmdk palette on use-kbd', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/cmdk')
    await page.locator('h1').click()
    await page.keyboard.press(`${mod}+k`)
    await expect(palette(page).locator('[cmdk-input]')).toBeFocused()
  })

  test('lists use-kbd actions and endpoint results, in groups', async ({ page }) => {
    await page.keyboard.type('fruit-0')
    await expect(palette(page).locator('[cmdk-group-heading]')).toHaveText(['Fruits'])
    await expect(items(page)).toHaveText(['Fruit-01', 'Fruit-02', 'Fruit-03', 'Fruit-04', 'Fruit-05', 'Fruit-06', 'Fruit-07', 'Fruit-08'])
  })

  test("ranks with use-kbd's matching, and Enter runs the selected action", async ({ page }) => {
    await page.keyboard.type('increment')
    await expect(items(page)).toHaveText([/^Increment/])
    await expect(palette(page).locator('[cmdk-item][data-selected="true"]')).toHaveText(/^Increment/)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('count')).toHaveText('1')
    await expect(palette(page)).toHaveCount(0)
  })

  test('arrow keys move the selection', async ({ page }) => {
    await page.keyboard.type('fruit-0')
    await expect(items(page)).toHaveCount(8)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(palette(page).locator('[cmdk-item][data-selected="true"]')).toHaveText('Fruit-03')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('picked')).toHaveText('Fruit-03')
  })

  test('Escape and a backdrop click close it', async ({ page }) => {
    await page.keyboard.press('Escape')
    await expect(palette(page)).toHaveCount(0)
    await page.keyboard.press(`${mod}+k`)
    await expect(palette(page)).toBeVisible()
    await page.locator('.cmdk-backdrop').click({ position: { x: 5, y: 5 } })
    await expect(palette(page)).toHaveCount(0)
  })
})
