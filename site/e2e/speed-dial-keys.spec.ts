import { test, expect, type Page } from '@playwright/test'

/**
 * The dial's menu, for a keyboard and a screen reader (MUI's speed dial
 * model): the chevron (or the tucked tab) is a menu button, its actions a
 * vertical `menu` whose items arrow keys move between, out of the Tab order.
 * On `/speed-dial`, in dark mode: the menu is Shortcuts, "Count", "Reset the
 * count", a link to `#bottom`, a link to GitHub, the theme cycler, then "Hide
 * button" (`movable`).
 */
const MENU = ['Shortcuts', 'Count', 'Reset the count', 'Jump to the bottom', 'View source on GitHub', 'Theme: System (dark)', 'Hide button']
const TUCKED_MENU = ['Open command palette', ...MENU]

const events = (page: Page) => page.getByTestId('events').locator('li').allTextContents()

/** The focused element: its `aria-label`, or its tag */
const focused = (page: Page) => page.evaluate(() => {
  const el = document.activeElement
  return el?.getAttribute('aria-label') ?? el?.tagName.toLowerCase() ?? null
})

/** The menu's ARIA, as a screen reader sees it: its trigger's attributes, and the menu's */
const aria = (page: Page, trigger: string) => page.evaluate(sel => {
  const btn = document.querySelector(sel)!
  const menu = document.querySelector('.kbd-speed-dial [role="menu"]') as HTMLElement
  return {
    trigger: Object.fromEntries(['aria-haspopup', 'aria-expanded'].map(a => [a, btn.getAttribute(a)])),
    controls: btn.getAttribute('aria-controls') === menu.id,
    menu: {
      label: menu.getAttribute('aria-label'),
      orientation: menu.getAttribute('aria-orientation'),
      hidden: menu.hidden,
    },
    items: [...menu.children].map(el => [el.getAttribute('role'), el.getAttribute('tabindex'), el.getAttribute('aria-label')]),
  }
}, trigger)

test.describe('SpeedDial: its menu, by keyboard', () => {
  test.use({ colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('the chevron is a menu button; its actions are a menu, out of the Tab order', async ({ page }) => {
    expect(await aria(page, '.kbd-speed-dial-chevron')).toEqual({
      trigger: { 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
      controls: true,
      menu: { label: 'Actions', orientation: 'vertical', hidden: true },
      items: [],
    })
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    expect(await aria(page, '.kbd-speed-dial-chevron')).toEqual({
      trigger: { 'aria-haspopup': 'menu', 'aria-expanded': 'true' },
      controls: true,
      menu: { label: 'Actions', orientation: 'vertical', hidden: false },
      items: MENU.map(label => ['menuitem', '-1', label]),
    })
    // Found by role, as a screen reader names them
    expect(await page.getByRole('menu', { name: 'Actions' }).getByRole('menuitem').evaluateAll(els => els.map(el => el.getAttribute('aria-label')))).toEqual(MENU)
  })

  test('Enter on the chevron opens it and focuses its first item; arrows move along it, Home and End to its ends', async ({ page }) => {
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    expect(await focused(page)).toBe('Shortcuts')
    const path: (string | null)[] = []
    for (const key of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'End', 'ArrowUp', 'Home', 'ArrowDown', 'ArrowDown']) {
      await page.keyboard.press(key)
      path.push(await focused(page))
    }
    expect(path).toEqual([
      'Count',
      'Reset the count',
      'Count',
      'Hide button',
      // Past the last item it stays
      'Hide button',
      'Shortcuts',
      // Back past the first item: the chevron, then the primary button
      'Collapse actions',
      'Open command palette',
    ])
    // Still open (pinned by the chevron)
    await expect(page.locator('.kbd-speed-dial-chevron')).toHaveAttribute('aria-expanded', 'true')
    expect(await events(page)).toEqual(['open (chevron)'])
  })

  test('an arrow key past the chevron opens it, focusing its first item', async ({ page }) => {
    await page.locator('.kbd-speed-dial-primary').focus()
    await page.keyboard.press('ArrowUp')
    expect(await focused(page)).toBe('Expand actions')
    await page.keyboard.press('ArrowUp')
    expect(await focused(page)).toBe('Shortcuts')
    expect(await events(page)).toEqual(['open (keyboard)'])
    // Escape closes it, focus back on the chevron
    await page.keyboard.press('Escape')
    expect(await focused(page)).toBe('Expand actions')
    expect(await events(page)).toEqual(['open (keyboard)', 'close (escape)'])
  })

  test('Tab leaves the menu, not stopping at each item', async ({ page }) => {
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Shift+Tab')
    expect(await focused(page)).toBe('Collapse actions')
    await page.keyboard.press('Tab')
    // Past the dial, not to its next item
    expect(await page.evaluate(() => !!document.activeElement?.closest('.kbd-speed-dial'))).toBe(false)
  })

  test('Enter on an item runs it; Space runs a link item too', async ({ page }) => {
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('count')).toHaveText('1')
    // Count keeps it open; to the link, and Space
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    expect(await focused(page)).toBe('Jump to the bottom')
    await page.keyboard.press(' ')
    await expect(page).toHaveURL(/\/speed-dial#bottom$/)
    expect(await events(page)).toEqual(['open (chevron)', 'action: count', 'action: bottom', 'close (action)'])
    // Focus went back to the chevron, then the jump took it: the browser
    // clears it, so Tab goes on from `#bottom`
    expect(await focused(page)).toBe('body')
  })

  test('keyboard focus shows an item\'s tooltip, with its hotkey', async ({ page }) => {
    const tip = page.locator('.kbd-speed-dial-tooltip')
    const read = () => tip.evaluate(el => [
      el.querySelector('.kbd-speed-dial-tooltip-label')?.textContent,
      el.querySelector('kbd')?.textContent ?? null,
    ])
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowUp')
    expect(await read()).toEqual(['Count', '='])
    await page.keyboard.press('ArrowUp')
    expect(await read()).toEqual(['Reset the count', null])
    await page.keyboard.press('Escape')
    expect(await read()).toEqual(['Expand actions', null])
  })

  test('in a top corner, it opens downward, so ArrowDown goes outward', async ({ page }) => {
    await page.getByTestId('home').selectOption('top-right')
    await page.locator('.kbd-speed-dial-primary').focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    expect(await focused(page)).toBe('Count')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    expect(await focused(page)).toBe('Collapse actions')
  })

  test('tucked, the tab is the menu button, and its menu leads with search', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Hide it' }).check()
    const tab = page.locator('.kbd-speed-dial-tab')
    expect(await aria(page, '.kbd-speed-dial-tab')).toEqual({
      trigger: { 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
      controls: true,
      menu: { label: 'Search and actions', orientation: 'vertical', hidden: true },
      items: [],
    })
    await tab.focus()
    await page.keyboard.press('Enter')
    expect(await focused(page)).toBe('Open command palette')
    expect((await aria(page, '.kbd-speed-dial-tab')).items).toEqual(TUCKED_MENU.map(label => ['menuitem', '-1', label]))
    await page.keyboard.press('ArrowDown')
    expect(await focused(page)).toBe('Search and actions')
  })
})
