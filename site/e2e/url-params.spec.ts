import { test, expect, type Page } from '@playwright/test'

/** A modal row, as rendered: absent fields are `null`. */
interface Row {
  key: string
  state: string
  label: string | null
  value: string | null
  valueLabel: string | null
  canonical: string | null
  description: string | null
}

const DEMO = '/url-params?v=l&n=020&t=red&t=green&utm_source=x#z=3&foo=1'

const row = (key: string, state: string, fields: Partial<Omit<Row, 'key' | 'state'>> = {}): Row => ({
  key, state, label: null, value: null, valueLabel: null, canonical: null, description: null, ...fields,
})

const THEME = row('theme', 'absent', { label: 'Theme', value: 'theme', valueLabel: 'not set', description: 'Color scheme override, for screenshots' })

/** The modal's groups, each with its rows. */
const modalGroups = (page: Page) => page.locator('.kbd-url-params .kbd-group').evaluateAll(groups => groups.map(group => ({
  title: group.querySelector('.kbd-group-title')?.textContent ?? null,
  rows: [...group.querySelectorAll<HTMLElement>('.kbd-url-param')].map(el => {
    const text = (cls: string) => el.querySelector(`.kbd-url-param-${cls}`)?.textContent ?? null
    return {
      key: el.dataset.key!,
      state: el.dataset.state!,
      label: text('label'),
      value: text('value'),
      valueLabel: text('value-label'),
      canonical: text('canonical'),
      description: text('description'),
    }
  }),
})))

const search = async (page: Page, query: string) => {
  const input = page.locator('.kbd-omnibar-input')
  if (!await input.isVisible()) await page.locator('.kbd-speed-dial-primary').click()
  await input.fill(query)
}

/** The omnibar rows from the URL parameters endpoint: [label, description]. */
const paramResults = (page: Page) => page.locator('.kbd-omnibar-result').evaluateAll(rows => rows
  .filter(r => r.querySelector('.kbd-omnibar-result-category')?.textContent === 'URL parameters')
  .map(r => [
    r.querySelector('.kbd-omnibar-result-label')?.textContent ?? null,
    r.querySelector('.kbd-omnibar-result-description')?.textContent ?? null,
  ]))

test.describe('URL parameters (use-prms reflection)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto(DEMO)
  })

  test('"params" finds the built-in action, whose modal explains the URL', async ({ page }) => {
    await search(page, 'params')
    await expect(page.locator('.kbd-omnibar-result').first().locator('.kbd-omnibar-result-label')).toHaveText('URL parameters')
    await page.keyboard.press('Enter')
    await expect(page.locator('.kbd-url-params')).toBeVisible()
    expect(await modalGroups(page)).toEqual([
      {
        title: 'Parameters',
        rows: [
          row('v', 'canonical', { label: 'Chart', value: 'v=l', valueLabel: 'Line chart', description: 'Which chart the page shows' }),
          row('n', 'stale', { label: 'Rows', value: 'n=020', canonical: 'n=20', description: 'Rows per page' }),
          row('t', 'canonical', { label: 'Tags', value: 't=red&t=green', valueLabel: 'Red team, green' }),
          THEME,
        ],
      },
      {
        title: 'Hash parameters',
        rows: [row('z', 'canonical', { label: 'Zoom', value: 'z=3' })],
      },
      {
        title: 'Unrecognized',
        rows: [
          row('utm_source', 'unknown', { value: 'utm_source=x' }),
          row('foo', 'unknown', { value: '#foo=1' }),
        ],
      },
    ])
    await page.keyboard.press('Escape')
    await expect(page.locator('.kbd-url-params')).toHaveCount(0)
  })

  test('rows follow the URL while open: absent params show their default, malformed their canonical form', async ({ page }) => {
    await page.getByRole('button', { name: 'Show URL parameters' }).click()
    await expect(page.locator('.kbd-url-param')).toHaveCount(7)
    await page.evaluate(() => {
      history.pushState(null, '', '/url-params?v=a&n=abc')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await expect(page.locator('.kbd-url-param[data-key="v"] .kbd-url-param-value-label')).toHaveText('Area chart')
    expect((await modalGroups(page))[0]).toEqual({
      title: 'Parameters',
      rows: [
        row('v', 'canonical', { label: 'Chart', value: 'v=a', valueLabel: 'Area chart', description: 'Which chart the page shows' }),
        row('n', 'malformed', { label: 'Rows', value: 'n=abc', canonical: 'default', description: 'Rows per page' }),
        row('t', 'absent', { label: 'Tags', value: 't', valueLabel: 'default: none' }),
        THEME,
      ],
    })
  })

  test('absent params show their default as its URL code and label', async ({ page }) => {
    await page.goto('/url-params')
    await page.getByRole('button', { name: 'Show URL parameters' }).click()
    expect(await modalGroups(page)).toEqual([
      {
        title: 'Parameters',
        rows: [
          row('v', 'absent', { label: 'Chart', value: 'v', valueLabel: 'default: b · Bar chart', description: 'Which chart the page shows' }),
          row('n', 'absent', { label: 'Rows', value: 'n', valueLabel: 'default: 10', description: 'Rows per page' }),
          row('t', 'absent', { label: 'Tags', value: 't', valueLabel: 'default: none' }),
          THEME,
        ],
      },
      { title: 'Hash parameters', rows: [row('z', 'absent', { label: 'Zoom', value: 'z', valueLabel: 'default: 1' })] },
    ])
  })

  test('copy puts a row\'s key=value on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.getByRole('button', { name: 'Show URL parameters' }).click()
    const copy = page.locator('.kbd-url-param[data-key="t"] .kbd-url-param-copy')
    await copy.click()
    await expect(copy).toHaveText('Copied')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('t=red&t=green')
  })

  test('the omnibar finds params by key, label and value label; picking one opens the modal at its row', async ({ page }) => {
    const cases: [string, (string | null)[][]][] = [
      ['line', [['Chart: v=l (Line chart)', 'Which chart the page shows']]],
      // A value label the URL doesn't hold
      ['area', [['Chart: v=l (Line chart)', 'Which chart the page shows']]],
      ['rows', [['Rows: n=020', 'Rows per page']]],
      ['v=l', [['Chart: v=l (Line chart)', 'Which chart the page shows']]],
      ['red', [['Tags: t=red&t=green (Red team, green)', null]]],
      ['zoom', [['Zoom: z=3', null]]],
      ['utm', [['utm_source=x', 'Unrecognized']]],
      ['theme', [['Theme: theme (not set)', 'Color scheme override, for screenshots']]],
    ]
    for (const [query, expected] of cases) {
      await search(page, query)
      await expect.poll(() => paramResults(page), { message: query }).toEqual(expected)
    }
    // A value label explains the row when it matches better than the label's scattered letters
    await search(page, 'area')
    await expect(page.locator('.kbd-omnibar-result', { hasText: 'Chart: v=l' }).locator('.kbd-omnibar-result-snippet')).toHaveText('Area chart')
    await search(page, 'rows')
    await page.locator('.kbd-omnibar-result', { hasText: 'Rows: n=020' }).click()
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)
    await expect(page.locator('.kbd-url-param[data-focused="true"]')).toHaveAttribute('data-key', 'n')
  })
})

test('no compatible use-prms handle: nothing is registered', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear()
    Reflect.set(globalThis, Symbol.for('use-prms.reflection'), { version: 2 })
  })
  await page.goto(DEMO)
  await search(page, 'url')
  await expect(page.locator('.kbd-omnibar-no-results')).toHaveText('No matching commands')
  // With a handle, "rows" also lists "Rows: n=020"
  await search(page, 'rows')
  await expect(page.locator('.kbd-omnibar-result-label')).toHaveText(['Data Table'])
})
