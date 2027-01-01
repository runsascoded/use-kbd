import { test, expect, type Page } from '@playwright/test'

/**
 * The omnibar's selection as endpoints answer one after another for the same
 * query (`/many-actions?lateProbe`): "Parcels" answers at once, "Addresses"
 * about half a second later, above it. Until the user moves the selection, it
 * stays on the first result, wherever that comes from; once they've moved it,
 * a late answer leaves it on the row they picked.
 */

/** Each result row: [group, label], with the selected one marked */
const rows = (page: Page) => page.locator('.kbd-omnibar-result').evaluateAll(els => els.map(el => [
  el.querySelector('.kbd-omnibar-result-category')?.textContent ?? null,
  el.querySelector('.kbd-omnibar-result-label')!.textContent,
  ...el.classList.contains('selected') ? ['selected'] : [],
]))

const PARCELS_FIRST = [
  ['Parcels', 'LIBERTY AVE 638-678', 'selected'],
  ['Parcels', 'LIBERTY AVE 680-700'],
]

test.describe('omnibar: a late endpoint answer and the selection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/many-actions?lateProbe&n=5')
    await page.waitForSelector('#demo', { timeout: 5000 })
    await page.locator('body').click({ position: { x: 5, y: 5 } })
    await page.keyboard.press('Control+k')
    await page.locator('.kbd-omnibar-input').fill('liberty')
    // "Parcels" has answered, "Addresses" hasn't yet
    await expect.poll(() => rows(page)).toEqual(PARCELS_FIRST)
  })

  test('not moved by the user, it goes to the first result when an answer lands above it', async ({ page }) => {
    await expect.poll(() => rows(page)).toEqual([
      ['Addresses', '638 LIBERTY AVE.', 'selected'],
      ['Parcels', 'LIBERTY AVE 638-678'],
      ['Parcels', 'LIBERTY AVE 680-700'],
    ])
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('late-picked')).toHaveText('Addresses: 638 LIBERTY AVE.')
  })

  test('moved by the user, it stays on their row when an answer lands above it', async ({ page }) => {
    await page.keyboard.press('ArrowDown')
    expect(await rows(page)).toEqual([
      ['Parcels', 'LIBERTY AVE 638-678'],
      ['Parcels', 'LIBERTY AVE 680-700', 'selected'],
    ])
    await expect.poll(() => rows(page)).toEqual([
      ['Addresses', '638 LIBERTY AVE.'],
      ['Parcels', 'LIBERTY AVE 638-678'],
      ['Parcels', 'LIBERTY AVE 680-700', 'selected'],
    ])
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('late-picked')).toHaveText('Parcels: LIBERTY AVE 680-700')
  })
})
