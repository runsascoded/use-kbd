import { test, expect, devices, type Page } from '@playwright/test'

/**
 * `/speed-dial` logs the dial's `onOpenChange` calls ("open (hover)", "close
 * (action)", …) and `onAction` calls ("action: count") in order. Its actions:
 * "Count" (`keepOpen`; the registered action `demo:count`, bound to `=`, run
 * by `actionId`), "Reset the count", and a link to `#bottom`; then the site's
 * theme cycler (`keepOpen`, `actionId: 'global:theme'`).
 */
const events = (page: Page) => page.getByTestId('events').locator('li').allTextContents()

function dial(page: Page) {
  const action = (name: string) => page.getByRole('menuitem', { name, exact: true })
  return {
    primary: page.locator('.kbd-speed-dial-primary'),
    chevron: page.locator('.kbd-speed-dial-chevron'),
    count: action('Count'),
    reset: action('Reset the count'),
    bottom: page.getByRole('menuitem', { name: 'Jump to the bottom' }),
  }
}

/** Expect the dial open or closed, by its chevron's `aria-expanded` */
const expectOpen = (page: Page, open: boolean) =>
  expect(page.locator('.kbd-speed-dial-chevron')).toHaveAttribute('aria-expanded', `${open}`)

/** Move the mouse off the dial, to the page's top left */
const mouseAway = (page: Page) => page.mouse.move(5, 5)

test.describe('SpeedDial open state and events (mouse, keyboard)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('the chevron opens it; a keepOpen action leaves it open, any other closes it', async ({ page }) => {
    const { chevron, count, reset } = dial(page)
    // By keyboard, so no hover opens it first
    await chevron.focus()
    await page.keyboard.press('Enter')
    await expectOpen(page, true)
    await expect(chevron).toHaveAttribute('aria-label', 'Collapse actions')
    expect(await events(page)).toEqual(['open (chevron)'])

    await count.click()
    await count.click()
    await expect(page.getByTestId('count')).toHaveText('2')
    await expectOpen(page, true)

    await reset.click()
    await expect(page.getByTestId('count')).toHaveText('0')
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (chevron)', 'action: count', 'action: count', 'action: reset', 'close (action)'])
  })

  test('hovering opens it until the mouse leaves; clicking the chevron of a hover-opened dial pins it', async ({ page }) => {
    const { primary, chevron } = dial(page)
    await primary.hover()
    await expectOpen(page, true)
    await expect(chevron).toHaveAttribute('aria-label', 'Keep actions open')
    await mouseAway(page)
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (hover)', 'close (hover)'])

    await chevron.click()
    await expect(chevron).toHaveClass(/kbd-speed-dial-sticky/)
    await expect(chevron).toHaveAttribute('aria-label', 'Collapse actions')
    await mouseAway(page)
    await expectOpen(page, true)
    // Pinning doesn't change `open`
    expect(await events(page)).toEqual(['open (hover)', 'close (hover)', 'open (hover)'])

    // Clicking it again closes it, and the mouse, still over it, doesn't reopen it…
    await chevron.click()
    await expectOpen(page, false)
    await chevron.hover({ position: { x: 4, y: 4 } })
    await expectOpen(page, false)
    // …until it leaves and comes back
    await mouseAway(page)
    await primary.hover()
    await expectOpen(page, true)
    expect(await events(page)).toEqual(['open (hover)', 'close (hover)', 'open (hover)', 'close (chevron)', 'open (hover)'])
  })

  test('an action closes a hover-opened dial, which stays closed until the mouse leaves and comes back', async ({ page }) => {
    const { primary, reset } = dial(page)
    await primary.hover()
    await reset.click()
    await expectOpen(page, false)
    // The pointer hasn't moved since the click
    await page.waitForTimeout(200)
    await expectOpen(page, false)
    await mouseAway(page)
    await primary.hover()
    await expectOpen(page, true)
    expect(await events(page)).toEqual(['open (hover)', 'action: reset', 'close (action)', 'open (hover)'])
  })

  test('a link action is followed, then closes the dial', async ({ page }) => {
    const { primary, bottom } = dial(page)
    await primary.hover()
    await bottom.click()
    await expect(page).toHaveURL(/#bottom$/)
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (hover)', 'action: bottom', 'close (action)'])
  })

  test('with closeOnAction off, actions leave it open', async ({ page }) => {
    await page.getByLabel('closeOnAction').uncheck()
    const { chevron, count, reset } = dial(page)
    await chevron.focus()
    await page.keyboard.press('Enter')
    await count.click()
    await reset.click()
    await expectOpen(page, true)
    expect(await events(page)).toEqual(['open (chevron)', 'action: count', 'action: reset'])
  })

  test('Escape with focus in the dial closes it, and focus returns to the chevron', async ({ page }) => {
    const { chevron, count, reset } = dial(page)
    await chevron.focus()
    await page.keyboard.press('Enter')
    await count.focus()
    await page.keyboard.press('Escape')
    await expectOpen(page, false)
    await expect(chevron).toBeFocused()

    // Escape outside the dial is the page's
    await page.locator('h1').click()
    await page.keyboard.press('Escape')

    // An action run from the keyboard also hands focus back to the chevron
    await chevron.focus()
    await page.keyboard.press('Enter')
    await reset.focus()
    await page.keyboard.press('Enter')
    await expectOpen(page, false)
    await expect(chevron).toBeFocused()
    expect(await events(page)).toEqual(['open (chevron)', 'close (escape)', 'open (chevron)', 'action: reset', 'close (action)'])
  })

  test('an `actionId` action runs the registered action, as its hotkey does, and takes its label', async ({ page }) => {
    const { chevron, count } = dial(page)
    await page.keyboard.press('=')
    await expect(page.getByTestId('count')).toHaveText('1')
    await chevron.focus()
    await page.keyboard.press('Enter')
    // Found by the label of `demo:count`; the dial's action has none of its own
    await count.click()
    await expect(page.getByTestId('count')).toHaveText('2')
    await expectOpen(page, true)
    expect(await events(page)).toEqual(['open (chevron)', 'action: count'])
  })

  test('a pointer down outside closes it', async ({ page }) => {
    const { chevron } = dial(page)
    await chevron.focus()
    await page.keyboard.press('Enter')
    await page.locator('h1').click()
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (chevron)', 'close (outside)'])
  })

  test('controlled, ignoring its requests: it stays as the app holds it', async ({ page }) => {
    await page.getByLabel('The app holds open').check()
    await page.getByLabel('and grants its requests').uncheck()
    const { chevron, count } = dial(page)
    await chevron.click()
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (hover)', 'open (chevron)'])

    await page.getByRole('button', { name: 'Open it' }).click()
    await expectOpen(page, true)
    // An `open` the app set is pinned: the mouse leaving doesn't ask to close it
    await count.hover()
    await mouseAway(page)
    await count.click()
    await page.keyboard.press('Escape')
    await page.locator('h1').click()
    await expectOpen(page, true)
    expect(await events(page)).toEqual(['open (hover)', 'open (chevron)', 'action: count', 'close (escape)', 'close (outside)'])
  })

  test('controlled, granting its requests: it behaves as uncontrolled', async ({ page }) => {
    await page.getByLabel('The app holds open').check()
    const { primary, chevron, reset } = dial(page)
    await primary.hover()
    await expectOpen(page, true)
    await mouseAway(page)
    await expectOpen(page, false)

    // Controlled, a click that arrives before the app renders its grant of the
    // hover's request reads the dial as still closed, and asks to open it again
    await chevron.hover()
    await expectOpen(page, true)
    await chevron.click()
    await expect(chevron).toHaveClass(/kbd-speed-dial-sticky/)
    await mouseAway(page)
    await expectOpen(page, true)
    await reset.click()
    await expectOpen(page, false)
    await page.waitForTimeout(200)
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (hover)', 'close (hover)', 'open (hover)', 'action: reset', 'close (action)'])
  })
})

// A Pixel 7, less its `defaultBrowserType` (which can't be set per describe)
const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']

test.describe('SpeedDial open state and events (touch)', () => {
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })

  test.beforeEach(async ({ page }) => {
    await page.goto('/speed-dial')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  })

  test('a long-press of the search button opens it; tapping an action closes it', async ({ page }) => {
    const { primary, reset } = dial(page)
    const box = (await primary.boundingBox())!
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await page.waitForTimeout(600)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expectOpen(page, true)
    // The long-press doesn't also open the omnibar
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)

    await reset.tap()
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (long-press)', 'action: reset', 'close (action)'])
  })

  test('tapping an `actionId` action runs it, though hotkeys are off on touch', async ({ page }) => {
    const { chevron, count } = dial(page)
    // Without hover, hotkeys are off: the action's key does nothing
    await page.keyboard.press('=')
    await chevron.tap()
    await expectOpen(page, true)
    await count.tap()
    await count.tap()
    await expect(page.getByTestId('count')).toHaveText('2')

    const theme = page.getByRole('menuitem', { name: /^Theme: / })
    await expect(theme).toHaveAccessibleName(/^Theme: System \((light|dark)\)$/)
    await theme.tap()
    await expect(theme).toHaveAccessibleName('Theme: Light')
    await expectOpen(page, true)
    expect(await events(page)).toEqual(['open (chevron)', 'action: count', 'action: count', 'action: theme'])
  })

  test('tapping the chevron opens it; tapping outside closes it', async ({ page }) => {
    const { chevron } = dial(page)
    await chevron.tap()
    await expectOpen(page, true)
    await page.locator('h1').tap()
    await expectOpen(page, false)
    expect(await events(page)).toEqual(['open (chevron)', 'close (outside)'])
  })
})
