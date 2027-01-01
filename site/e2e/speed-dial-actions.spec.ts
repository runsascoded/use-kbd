import { test, expect, type Page } from '@playwright/test'

/**
 * `useSpeedDialActions`: a page adds its own actions to the app's one dial
 * while it's mounted. `/canvas` adds Undo, Redo and Clear canvas (its
 * registered actions, by `actionId`), after Shortcuts and before the app's
 * own (GitHub, theme); leaving the page takes them away.
 */

/** The open menu's items' labels, nearest the FAB first */
async function menu(page: Page) {
  const chevron = page.locator('.kbd-speed-dial-chevron')
  if (await chevron.getAttribute('aria-expanded') !== 'true') await chevron.click()
  return page.locator('.kbd-speed-dial-action').evaluateAll(els => els.map(el => el.getAttribute('aria-label')))
}
const closeMenu = (page: Page) => page.locator('.kbd-speed-dial-chevron').click()

const APP = ['View source on GitHub', 'Theme: System (light)', 'Hide button']
const CANVAS = ['Undo', 'Redo', 'Clear canvas']

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
})

test('a page\'s actions join the dial while it\'s mounted, in the same place either way', async ({ page }) => {
  await page.goto('/')
  expect(await menu(page)).toEqual(['Shortcuts', ...APP])
  await closeMenu(page)

  await page.getByRole('link', { name: 'Canvas' }).first().click()
  await expect(page).toHaveURL('/canvas')
  expect(await menu(page)).toEqual(['Shortcuts', ...CANVAS, ...APP])
  await closeMenu(page)

  await page.getByRole('link', { name: 'Home' }).first().click()
  await expect(page).toHaveURL('/')
  expect(await menu(page)).toEqual(['Shortcuts', ...APP])

  // Loaded there directly, the page's actions are in the same place
  await page.goto('/canvas')
  expect(await menu(page)).toEqual(['Shortcuts', ...CANVAS, ...APP])
})

test('they run the page\'s registered actions, and show their hotkeys', async ({ page }) => {
  await page.goto('/canvas')
  const strokes = page.getByText(/^Strokes: \d+$/)
  const canvas = page.locator('canvas')
  const b = (await canvas.boundingBox())!
  await page.mouse.move(b.x + 40, b.y + 40)
  await page.mouse.down()
  await page.mouse.move(b.x + 140, b.y + 90, { steps: 5 })
  await page.mouse.up()
  await expect(strokes).toHaveText('Strokes: 1')

  await menu(page)
  const undo = page.getByRole('menuitem', { name: 'Undo', exact: true })
  const redo = page.getByRole('menuitem', { name: 'Redo', exact: true })
  // Their hotkeys describe them ("Desktop Chrome" has a Windows user agent)
  await expect(undo).toHaveAccessibleDescription('Z')
  await expect(redo).toHaveAccessibleDescription('Shift+Z')
  await undo.click()
  await expect(strokes).toHaveText('Strokes: 0')
  // `keepOpen`: used several times in a row, they leave the menu open
  await redo.click()
  await expect(strokes).toHaveText('Strokes: 1')
  await page.getByRole('menuitem', { name: 'Clear canvas', exact: true }).click()
  await expect(strokes).toHaveText('Strokes: 0')
  await expect(page.locator('.kbd-speed-dial-chevron')).toHaveAttribute('aria-expanded', 'false')
})
