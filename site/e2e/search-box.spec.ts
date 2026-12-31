import { test, expect, type Page } from '@playwright/test'

const box = (page: Page) => page.locator('.kbd-omnibar-inline')
const input = (page: Page) => box(page).locator('.kbd-omnibar-input')
const dropdown = (page: Page) => box(page).locator('.kbd-omnibar-dropdown')
const labels = (page: Page) => dropdown(page).locator('.kbd-omnibar-result-label')
const mod = 'Control' // the default binding is `mod+k`: Ctrl+K off a Mac, as the project's device ("Desktop Chrome") has a Windows user agent

test.describe('Inline omnibar (search box)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/search-box')
    // The inline box replaces the modal: there's no global <Omnibar> here
    await expect(input(page)).toBeVisible()
  })

  test('is always visible; results drop down only while it is active', async ({ page }) => {
    await expect(dropdown(page)).toHaveCount(0)
    await input(page).click()
    await expect(dropdown(page)).toBeVisible()
    await expect(page.locator('.kbd-omnibar-backdrop')).toHaveCount(0)
    await input(page).fill('increment')
    await expect(labels(page)).toHaveText(['Increment'])
  })

  test('Enter runs the selected result and hands the keyboard back to the page', async ({ page }) => {
    await input(page).click()
    await input(page).fill('increment')
    await expect(labels(page)).toHaveText(['Increment'])
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('count')).toHaveText('1')
    await expect(dropdown(page)).toHaveCount(0)
    await expect(input(page)).not.toBeFocused()
    // Page hotkeys work again (`+` is Increment's binding)
    await page.keyboard.press('+')
    await expect(page.getByTestId('count')).toHaveText('2')
  })

  test('clicking an endpoint result runs it', async ({ page }) => {
    await input(page).click()
    await input(page).fill('fruit-03')
    await dropdown(page).locator('.kbd-omnibar-result', { hasText: 'Fruit-03' }).click()
    await expect(page.getByTestId('picked')).toHaveText('Fruit-03')
    await expect(dropdown(page)).toHaveCount(0)
  })

  test(`${mod}+K focuses it`, async ({ page }) => {
    await page.locator('h1').click()
    await page.keyboard.press(`${mod}+k`)
    await expect(input(page)).toBeFocused()
    await expect(dropdown(page)).toBeVisible()
  })

  test("the SpeedDial's search button focuses it", async ({ page }) => {
    await page.locator('.kbd-speed-dial-primary').click()
    await expect(input(page)).toBeFocused()
    await expect(dropdown(page)).toBeVisible()
  })

  test('Escape closes it and blurs the input', async ({ page }) => {
    await input(page).click()
    await input(page).fill('fruit')
    await expect(dropdown(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dropdown(page)).toHaveCount(0)
    await expect(input(page)).not.toBeFocused()
    await expect(input(page)).toHaveValue('')
    await page.keyboard.press('+')
    await expect(page.getByTestId('count')).toHaveText('1')
  })

  test('a click elsewhere closes it', async ({ page }) => {
    await input(page).click()
    await expect(dropdown(page)).toBeVisible()
    await page.locator('h1').click()
    await expect(dropdown(page)).toHaveCount(0)
    await expect(input(page)).not.toBeFocused()
  })
})

test.describe('Inline omnibar on a touch device', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 412, height: 915 } })

  test("doesn't push back-button history (it isn't a modal)", async ({ page }) => {
    await page.goto('/search-box')
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true)
    const before = await page.evaluate(() => history.length)
    await input(page).tap()
    await expect(dropdown(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dropdown(page)).toHaveCount(0)
    expect(await page.evaluate(() => [history.length, history.state?.kbdActiveModal ?? null])).toEqual([before, null])
  })
})
