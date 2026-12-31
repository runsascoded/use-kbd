import { test, expect, type Page } from '@playwright/test'

/**
 * `/library-actions`: a stand-in library (`owner: 'demo-lib'`) whose pagers
 * register `n` / `p` / `r`, inside an app that binds `n` itself and, in
 * `App.tsx`'s provider config, rebinds the library's "Reset" to `⇧R` and drops
 * its "Log pager state".
 */
const DEMO = '/library-actions'

/** A shortcuts-modal row: its label, and each binding's key text (`⇧` marks a modifier icon). */
const modalGroup = (page: Page, title: string) => page.locator('.kbd-modal .kbd-group').evaluateAll((groups, title) => {
  const group = groups.find(g => g.querySelector('.kbd-group-title')?.textContent === title)
  return group && [...group.querySelectorAll('.kbd-action')].map(row => [
    row.querySelector('.kbd-action-label')?.textContent ?? null,
    [...row.querySelectorAll('.kbd-kbd > span')].map(key => `${'⇧'.repeat(key.querySelectorAll('.kbd-modifier-icon').length)}${key.textContent}`),
  ])
}, title)

const items = async (page: Page) => Object.fromEntries(await page.locator('[data-testid^="item-"]').evaluateAll(els => els.map(el => [el.dataset.testid!.slice(5), el.textContent])))

/** Press keys with focus on the page body (not the search input). */
const press = async (page: Page, ...keys: string[]) => {
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  for (const key of keys) await page.keyboard.press(key)
}

test.describe('libraries\' actions', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
  })

  test('a library\'s default gives way to the app\'s key; the app rebinds and drops its actions', async ({ page }) => {
    await page.goto(`${DEMO}?i=3`)
    await expect(page.getByTestId('item-A')).toHaveText('3')

    // `n` is the app's "New note", not the library's "Next item"; `p` is free
    await press(page, 'n', 'p')
    expect([await page.getByTestId('notes').textContent(), await items(page)]).toEqual(['1', { A: '2' }])

    // "Reset" is `⇧R` now, not `r`
    await press(page, 'r')
    await expect(page.getByTestId('item-A')).toHaveText('2')
    await press(page, 'Shift+R')
    await expect(page.getByTestId('item-A')).toHaveText('0')

    await press(page, '?')
    await expect(page.locator('.kbd-modal')).toBeVisible()
    // Grouped by owner, in registration order; "Next item" lost its `n`; "Log pager state" is gone
    expect([await modalGroup(page, 'demo-lib'), await modalGroup(page, 'Notes')]).toEqual([
      [
        ['Next item', []],
        ['Previous item', ['P']],
        ['Reset pager', ['⇧R']],
      ],
      [['New note', ['N']]],
    ])
  })

  // Registrations in one millisecond, or spread over several (a loaded machine)
  for (const [clock, script] of [
    ['frozen', 'const t = Date.now(); Date.now = () => t'],
    ['ticking', 'let t = Date.now(); Date.now = () => ++t'],
  ] as const) {
    test(`a group's rows keep registration order, with the clock ${clock}`, async ({ page }) => {
      await page.addInitScript(script)
      await page.goto(DEMO)
      await press(page, '?')
      await expect(page.locator('.kbd-modal')).toBeVisible()
      expect((await modalGroup(page, 'demo-lib'))?.map(([label]) => label)).toEqual(['Next item', 'Previous item', 'Reset pager'])
    })
  }

  test('a dropped action isn\'t searchable; the rest show their owner', async ({ page }) => {
    await page.goto(DEMO)
    await press(page, 'Control+k')
    await page.locator('.kbd-omnibar-input').fill('pager')
    const results = () => page.locator('.kbd-omnibar-result').evaluateAll(rows => rows.map(r => [
      r.querySelector('.kbd-omnibar-result-label')?.textContent ?? null,
      r.querySelector('.kbd-omnibar-result-category')?.textContent ?? null,
    ]))
    await expect.poll(results).toEqual([
      ['Reset pager', 'demo-lib'],
      ['Pager A item: i (default: 0)', 'URL parameters'],
    ])
  })

  test('mounted twice: the latest enabled pager runs, and unmounting one keeps the other\'s actions', async ({ page }) => {
    await page.goto(`${DEMO}?i=3&j=5`)
    await page.getByLabel('Mount a second pager').check()
    await expect(page.getByTestId('item-B')).toHaveText('5')

    await press(page, 'p')  // B (active, mounted last)
    await expect.poll(() => items(page)).toEqual({ A: '3', B: '4' })

    await page.getByLabel('A active').check()
    await press(page, 'p')
    await expect.poll(() => items(page)).toEqual({ A: '2', B: '4' })

    // Unmount B, the latest registration: A's actions stay registered
    await page.getByLabel('B active').check()
    await page.getByLabel('Mount a second pager').uncheck()
    await press(page, 'p')
    await expect.poll(() => items(page)).toEqual({ A: '1' })
  })

  test('without a provider, a library\'s actions register nothing and throw nothing', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    await page.goto(`${DEMO}?k=7`)
    await page.getByLabel('Render a pager with no provider').check()
    await expect(page.getByTestId('item-island')).toHaveText('7')
    // Its `p` isn't registered anywhere: A (at 0) is the only pager that runs
    await press(page, 'p')
    expect([await items(page), errors]).toEqual([{ A: '0', island: '7' }, []])
  })

  test('one id registered by two owners warns once', async ({ page }) => {
    const warnings: string[] = []
    page.on('console', m => { if (m.type() === 'warning' && m.text().startsWith('[use-kbd]')) warnings.push(m.text()) })
    await page.goto(DEMO)
    await page.getByLabel(/The app also registers/).check()
    await expect.poll(() => warnings).toEqual([
      '[use-kbd] action "demo-lib:prev" is registered by demo-lib and the app; give one of them another id',
    ])
  })

  test('URL parameters: grouped by owner, with a conflict between owners', async ({ page }) => {
    await page.goto(`${DEMO}?i=2`)
    await page.getByLabel(/The library also reads/).check()
    await page.getByRole('button', { name: 'URL parameters' }).click()
    await expect(page.locator('.kbd-url-params')).toBeVisible()
    const groups = await page.locator('.kbd-url-params .kbd-group').evaluateAll(groups => groups.map(group => [
      group.querySelector('.kbd-group-title')?.textContent ?? null,
      [...group.querySelectorAll<HTMLElement>('.kbd-url-param')].map(el => [
        el.dataset.key,
        el.querySelector('.kbd-url-param-value-label')?.textContent ?? null,
        [...el.querySelectorAll('.kbd-url-param-conflict')].map(c => c.textContent),
      ]),
    ]))
    expect(groups).toEqual([
      ['Parameters', [
        // An empty default (`stringParam('')`) reads "not set", not "default: "
        ['q', 'not set', ['?q= is read by the app and demo-lib, which share its value']],
        ['theme', 'not set', []],
      ]],
      ['demo-lib parameters', [['i', null, []]]],
    ])
  })
})
