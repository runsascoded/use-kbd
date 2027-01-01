import { test, expect, devices, type Locator, type Page } from '@playwright/test'

/**
 * `rest="tab"`: the dial rests as a tab, mid-edge on its side, for full-screen
 * apps where a corner FAB always covers something. Tapping the tab opens the
 * menu (search first) beside it as a drawer, centered on it and kept on
 * screen, clear of its tap target. The reader drags it
 * along its edge or to the other one, or moves it with Shift+arrow keys; the
 * spot persists, and putting it back near the app's forgets it.
 */

const KEY = 'use-kbd-speed-dial'
const stored = (page: Page) => page.evaluate(k => localStorage.getItem(k), KEY)

const tab = (page: Page) => page.locator('.kbd-speed-dial-tab')
const items = (page: Page) => page.locator('.kbd-speed-dial-action').evaluateAll(els => els.map(el => el.getAttribute('aria-label')))
const events = (page: Page) => page.getByTestId('events').locator('li').allTextContents()
/** Wait for the dial's animations (its tab sliding in, a slide after a drop) to finish */
const settled = (page: Page) => page.locator('.kbd-speed-dial').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)))

/** The tab's visible handle: which edge, its center's height, and its distance from that edge */
const handle = async (page: Page) => {
  await settled(page)
  return page.locator('.kbd-speed-dial-tab-handle').evaluate(el => {
    const r = el.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const edge = r.left + r.width / 2 < vw / 2 ? 'left' : 'right'
    return { edge, y: Math.round(r.top + r.height / 2), fromEdge: Math.round(edge === 'left' ? r.left : vw - r.right) }
  })
}
/** Where the open menu is against the tab: which side, its gap from the
 *  tab's 44px target, its center's offset from the tab's, and its top */
const menuPlace = (page: Page) => page.locator('.kbd-speed-dial-menu').evaluate(el => {
  const m = el.getBoundingClientRect()
  const t = document.querySelector('.kbd-speed-dial-tab')!.getBoundingClientRect()
  const side = m.right <= t.left ? 'left' : m.left >= t.right ? 'right' : 'over'
  return {
    side,
    gap: Math.round(side === 'left' ? t.left - m.right : m.left - t.right),
    dy: Math.round(m.top + m.height / 2 - (t.top + t.height / 2)),
    top: Math.round(m.top),
  }
})
/** While dragging, where it would go: each marker's edge and center height */
const drops = (page: Page) => page.locator('.kbd-speed-dial-drop').evaluateAll(els => els.map(el => {
  const r = el.getBoundingClientRect()
  return { edge: (el as HTMLElement).dataset.edge, y: Math.round(r.top + r.height / 2), target: el.classList.contains('kbd-speed-dial-drop-target') }
}))

const center = async (el: Locator) => {
  const b = (await el.boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** Drag with the mouse from `el`'s center to (x, y); `during` runs before letting go */
async function mouseDragTo(page: Page, el: Locator, x: number, y: number, during?: () => Promise<void>) {
  const from = await center(el)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 8 })
  await during?.()
  await page.mouse.up()
}

const MENU = ['Shortcuts', 'Count', 'Reset the count', 'Jump to the bottom', 'View source on GitHub', 'Theme: System (dark)']

test.describe('SpeedDial rest="tab" (mouse, keyboard)', () => {
  test.use({ colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem('kept')) localStorage.clear() })
    await page.goto('/speed-dial')
    await page.getByTestId('rest').selectOption('tab')
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-form', 'tab')
    // Its tab slid in, so its center is where it rests
    await settled(page)
  })

  test('it rests mid-edge; its menu opens beside it, search first', async ({ page }) => {
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-speed-dial-edge', 'right')
    // No FAB: no corner, and no clearance for one
    await expect(html).not.toHaveAttribute('data-speed-dial-corner', /.*/)
    expect(await html.evaluate(el => el.style.getPropertyValue('--speed-dial-clear-bottom'))).toBe('')
    expect(await handle(page)).toEqual({ edge: 'right', y: 360, fromEdge: 0 })
    await tab(page).click()
    // Nothing to hide it into: no "Hide button"
    expect(await items(page)).toEqual(['Open command palette', ...MENU])
    // 7 items of 40px, 8px apart: 328px, centered on the tab
    expect(await menuPlace(page)).toEqual({ side: 'left', gap: 8, dy: 0, top: 196 })
    expect(await events(page)).toEqual(['open (tab)'])
  })

  test('dragged, it snaps to the nearer edge at the pointer\'s height, through a reload; back near the app\'s spot, it forgets', async ({ page }) => {
    await mouseDragTo(page, tab(page), 100, 180, async () => {
      expect(await drops(page)).toEqual([{ edge: 'left', y: 180, target: true }])
    })
    expect(await handle(page)).toEqual({ edge: 'left', y: 180, fromEdge: 0 })
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-edge', 'left')
    expect(await stored(page)).toBe('{"edge":"left","at":0.25}')
    // The release isn't a click
    await expect(tab(page)).toHaveAttribute('aria-expanded', 'false')

    await page.evaluate(() => sessionStorage.setItem('kept', '1'))
    await page.reload()
    await page.getByTestId('rest').selectOption('tab')
    expect(await handle(page)).toEqual({ edge: 'left', y: 180, fromEdge: 0 })
    await settled(page)
    // On the left edge, its menu opens right of it
    await tab(page).click()
    expect(await menuPlace(page)).toEqual({ side: 'right', gap: 8, dy: 0, top: 16 })
    await tab(page).click()

    // Within 4% of the app's spot (mid-right): there, and forgotten
    const vw = await page.evaluate(() => document.documentElement.clientWidth)
    await mouseDragTo(page, tab(page), vw - 60, 380)
    expect(await handle(page)).toEqual({ edge: 'right', y: 360, fromEdge: 0 })
    expect(await stored(page)).toBe(null)
  })

  test('Shift+arrow keys on the tab move it along its edge, or to the other; focus stays', async ({ page }) => {
    await tab(page).focus()
    const seen: [string, number, string | null][] = []
    for (const key of ['Shift+ArrowUp', 'Shift+ArrowLeft', 'Shift+ArrowRight', 'Shift+ArrowDown']) {
      await page.keyboard.press(key)
      const { edge, y } = await handle(page)
      seen.push([edge, y, await stored(page)])
    }
    expect(seen).toEqual([
      ['right', 288, '{"at":0.4}'],
      ['left', 288, '{"edge":"left","at":0.4}'],
      ['right', 288, '{"at":0.4}'],
      ['right', 360, null],
    ])
    await expect(tab(page)).toBeFocused()
  })

  test('near the top, its menu stays on screen', async ({ page }) => {
    await tab(page).focus()
    for (let i = 0; i < 5; i++) await page.keyboard.press('Shift+ArrowUp')
    expect(await handle(page)).toEqual({ edge: 'right', y: 30, fromEdge: 0 })
    expect(await stored(page)).toBe('{"at":0}')
    await page.keyboard.press('Enter')
    // 8px from the top, not centered on the tab (which would put it at -134)
    expect(await menuPlace(page)).toEqual({ side: 'left', gap: 8, dy: 142, top: 8 })
    await expect(page.getByRole('menuitem', { name: 'Open command palette' })).toBeFocused()
  })

  test('`movable` off: a drag doesn\'t move it', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'The reader can drag it to another corner' }).uncheck()
    await mouseDragTo(page, tab(page), 100, 180, async () => {
      expect(await drops(page)).toEqual([])
    })
    expect(await handle(page)).toEqual({ edge: 'right', y: 360, fromEdge: 0 })
    expect(await stored(page)).toBe(null)
  })
})

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']

/** A touch from `from` to `to` (CDP touch events, which Playwright's touchscreen only taps) */
async function touchDrag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: string, x?: number, y?: number) =>
    cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: x === undefined ? [] : [{ x, y: y! }] })
  await touch('touchStart', from.x, from.y)
  const steps = 8
  for (let i = 1; i <= steps; i++) {
    await touch('touchMove', from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps)
  }
  await touch('touchEnd')
}

test.describe('SpeedDial rest="tab" (touch)', () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, colorScheme: 'dark' })

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/speed-dial')
    await page.getByTestId('rest').selectOption('tab')
    await expect(page.locator('html')).toHaveAttribute('data-speed-dial-form', 'tab')
    // Its tab slid in, so its center is where it rests
    await settled(page)
  })

  test('a 44px tap target; a tap opens its menu, a drag along the edge moves it', async ({ page }) => {
    const box = (await tab(page).boundingBox())!
    expect([box.width, box.height]).toEqual([44, 44])
    await touchDrag(page, await center(tab(page)), { x: 400, y: 200 })
    expect(await handle(page)).toEqual({ edge: 'right', y: 200, fromEdge: 0 })
    await expect(tab(page)).toHaveAttribute('aria-expanded', 'false')
    await tab(page).tap()
    expect(await items(page)).toEqual(['Open command palette', ...MENU])
    expect(await menuPlace(page)).toEqual({ side: 'left', gap: 8, dy: 0, top: 43 })
    expect(await events(page)).toEqual(['open (tab)'])
  })
})
