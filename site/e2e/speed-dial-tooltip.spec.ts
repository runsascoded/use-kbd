import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * The dial's built-in tooltip: beside the hovered (or keyboard-focused)
 * button, on the side facing the middle of the screen, with the hotkey of the
 * action it runs. `TooltipRenderer` replaces it. No button has a native
 * `title`; a hotkey is each button's accessible description instead.
 */

const tip = (page: Page) => page.locator('.kbd-speed-dial-tooltip')
/** Wait for the dial's animations (sliding to a corner, or into its tab) to finish */
const settled = (page: Page) => page.locator('.kbd-speed-dial').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))

/** The tooltip against `button`: which side of it, its center's vertical
 *  offset from the button's, and its gap from the button's layout box (not
 *  the box its hover `transform` scales). The tab's is its visible handle's. */
const placement = (button: Locator) => button.evaluate(b => {
  const t = document.querySelector('.kbd-speed-dial-tooltip')!.getBoundingClientRect()
  const el = (b.querySelector('.kbd-speed-dial-tab-handle') ?? b) as HTMLElement
  const r = el.getBoundingClientRect()
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, half = el.offsetWidth / 2
  const side = t.right <= cx ? 'left' : 'right'
  /** To the px, and 0 rather than -0 */
  const px = (n: number) => Math.round(n) || 0
  return {
    side,
    dy: px(t.top + t.height / 2 - cy),
    gap: px(side === 'left' ? cx - half - t.right : t.left - (cx + half)),
  }
})

/** Hover each of `buttons` in turn, straight from one into the next as a
 *  pointer crossing the dial's touching circles does, reading its tooltip */
async function hoverEach(page: Page, buttons: Locator[]) {
  const label = tip(page).locator('.kbd-speed-dial-tooltip-label')
  const kbd = tip(page).locator('kbd')
  const seen: { label: string; hotkey: string | null; at: Awaited<ReturnType<typeof placement>> }[] = []
  for (const button of buttons) {
    await button.hover()
    const name = (await button.getAttribute('aria-label'))!
    await expect(label).toHaveText(name)
    // Its hover transitions done (the tab's handle widens)
    await settled(page)
    seen.push({ label: name, hotkey: await kbd.count() ? await kbd.textContent() : null, at: await placement(button) })
  }
  return seen
}

const LEFT = { side: 'left', dy: 0, gap: 10 }
const RIGHT = { side: 'right', dy: 0, gap: 10 }

test('each tooltip sits left of its own button, with its hotkey', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
  await page.goto('/')
  const primary = page.locator('.kbd-speed-dial-primary')
  await primary.hover()
  const actions = await page.locator('.kbd-speed-dial-action').all()
  // Bottom to top: the primary button, the chevron, then each action
  const seen = await hoverEach(page, [primary, page.locator('.kbd-speed-dial-chevron'), ...actions.reverse()])
  // With the hotkey of the action each runs ("Desktop Chrome" has a Windows user agent)
  expect(seen).toEqual([
    { label: 'Open command palette', hotkey: 'Ctrl+K', at: LEFT },
    // Hover-opened: clicking it pins the dial open
    { label: 'Keep actions open', hotkey: null, at: LEFT },
    { label: 'Hide button', hotkey: null, at: LEFT },
    { label: 'Theme: System (light)', hotkey: 'Shift+T', at: LEFT },
    { label: 'View source on GitHub', hotkey: null, at: LEFT },
    { label: 'Shortcuts', hotkey: '?', at: LEFT },
  ])
  await page.mouse.move(10, 10)
  await expect(tip(page)).toHaveCount(0)
})

test('no native `title`s; a hotkey is its button\'s accessible description', async ({ page }) => {
  await page.goto('/')
  await page.locator('.kbd-speed-dial-chevron').click()
  const buttons = page.locator('.kbd-speed-dial button, .kbd-speed-dial a')
  expect(await buttons.evaluateAll(els => els.filter(el => el.hasAttribute('title')).length)).toBe(0)
  await expect(page.locator('.kbd-speed-dial-primary')).toHaveAccessibleDescription('Ctrl+K')
  await expect(page.getByRole('menuitem', { name: 'Shortcuts' })).toHaveAccessibleDescription('?')
  await expect(page.getByRole('menuitem', { name: 'View source on GitHub' })).toHaveAccessibleDescription('')
})

test.describe('/speed-dial', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/speed-dial')
  })

  test('in a left corner, it sits right of its button', async ({ page }) => {
    await page.getByTestId('home').selectOption('bottom-left')
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-corner', 'bottom-left')
    // Slid there: hovered on the way, it would leave the pointer behind
    await settled(page)
    const primary = page.locator('.kbd-speed-dial-primary')
    expect(await hoverEach(page, [primary, page.locator('.kbd-speed-dial-chevron')])).toEqual([
      { label: 'Open command palette', hotkey: 'Ctrl+K', at: RIGHT },
      { label: 'Keep actions open', hotkey: null, at: RIGHT },
    ])
  })

  test('the hidden dial\'s tab: beside its handle', async ({ page }) => {
    await page.locator('.kbd-speed-dial-chevron').click()
    await page.getByRole('menuitem', { name: 'Hide button', exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-form', 'tab')
    // Its slide-in done
    await settled(page)
    expect(await hoverEach(page, [page.locator('.kbd-speed-dial-tab')])).toEqual([
      { label: 'Search and actions', hotkey: null, at: LEFT },
    ])
  })

  test('`TooltipRenderer` replaces it', async ({ page }) => {
    await page.getByTestId('tooltips').selectOption('custom')
    await page.locator('.kbd-speed-dial-primary').hover()
    const custom = page.getByRole('tooltip')
    await expect(custom.locator('.speed-dial-tooltip-label')).toHaveText('Open command palette')
    await expect(custom.locator('kbd')).toHaveText('Ctrl+K')
    await expect(tip(page)).toHaveCount(0)
  })
})
