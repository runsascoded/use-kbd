import { test, expect, type Page } from '@playwright/test'

// The modals' bodies are separate files of use-kbd's ESM build, loaded on
// demand (`HotkeysConfig.preload`); the site picks `preload` from `?preload=`.
const BODY = /\/dist\/(LookupModal|Omnibar|ShortcutsModal)\.js$/
// Matched against the whole URL: the dev server adds `?t=…` to modules it reloaded
const OMNIBAR_BODY = /\/dist\/Omnibar\.js(\?.*)?$/

/** Returns the names of the modal bodies' chunks requested so far, sorted */
function trackBodies(page: Page): () => string[] {
  const requested = new Set<string>()
  page.on('request', r => {
    const m = new URL(r.url()).pathname.match(BODY)
    if (m) requested.add(m[1])
  })
  return () => [...requested].sort()
}

/** Hold the omnibar body's chunk until `release()`, to type while it's loading */
async function holdOmnibarBody(page: Page): Promise<() => void> {
  let release!: () => void
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route(OMNIBAR_BODY, async route => {
    await held
    await route.continue()
  })
  return release
}

const omnibarInput = (page: Page) => page.locator('.kbd-omnibar-input')
const omnibarLabels = (page: Page) => page.locator('.kbd-omnibar-result-label')

test.describe('Modal bodies load on demand', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.clear())
  })

  test("`preload: 'none'`: no body loads with the page; each loads when its modal first opens", async ({ page }) => {
    const bodies = trackBodies(page)
    await page.goto('/?preload=none')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(bodies()).toEqual([])

    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('?')
    await expect(page.locator('.kbd-modal')).toBeVisible()
    expect(bodies()).toEqual(['ShortcutsModal'])
    await page.keyboard.press('Escape')
    await expect(page.locator('.kbd-modal')).toHaveCount(0)

    await page.keyboard.press('Control+k')
    await expect(page.locator('.kbd-omnibar')).toBeVisible()
    expect(bodies()).toEqual(['Omnibar', 'ShortcutsModal'])
    await page.keyboard.press('Escape')
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)

    await page.keyboard.press('Control+Shift+k')
    await expect(page.locator('.kbd-lookup')).toBeVisible()
    expect(bodies()).toEqual(['LookupModal', 'Omnibar', 'ShortcutsModal'])
  })

  test("`preload: 'none'`: the SpeedDial opens the omnibar on the first click", async ({ page }) => {
    const bodies = trackBodies(page)
    await page.goto('/?preload=none')
    await page.locator('.kbd-speed-dial-primary').click()
    await expect(page.locator('.kbd-omnibar')).toBeVisible()
    expect(bodies()).toEqual(['Omnibar'])
  })

  test("`preload: 'idle'` (the default): the bodies load without any modal opening", async ({ page }) => {
    const bodies = trackBodies(page)
    await page.goto('/')
    await expect.poll(bodies).toEqual(['LookupModal', 'Omnibar', 'ShortcutsModal'])
    await expect(page.locator('.kbd-modal, .kbd-omnibar, .kbd-lookup')).toHaveCount(0)
  })

  test("`preload: 'intent'`: hovering the SpeedDial loads the bodies", async ({ page }) => {
    const bodies = trackBodies(page)
    await page.goto('/?preload=intent')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(bodies()).toEqual([])
    await page.locator('.kbd-speed-dial-primary').hover()
    await expect.poll(bodies).toEqual(['LookupModal', 'Omnibar', 'ShortcutsModal'])
  })

  test("`preload: 'intent'`: a binding's first key loads that modal's body (`Control`, off a Mac: the omnibar's and lookup's, not `?`'s)", async ({ page }) => {
    const bodies = trackBodies(page)
    await page.goto('/?preload=intent')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.down('Control')
    await expect.poll(bodies).toEqual(['LookupModal', 'Omnibar'])
    await page.keyboard.up('Control')
    await expect(page.locator('.kbd-omnibar, .kbd-lookup')).toHaveCount(0)
  })

  test('the omnibar keeps what was typed before and while its body loaded', async ({ page }) => {
    const release = await holdOmnibarBody(page)
    await page.goto('/?preload=none')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('Control+k')
    await page.keyboard.type('cycle')
    // The shell's placeholder input took the keys; no results until the body loads
    await expect(omnibarInput(page)).toHaveValue('cycle')
    await expect(page.locator('.kbd-omnibar-result')).toHaveCount(0)
    // Keep typing as the body arrives: no key may fall between the placeholder and the body's input
    release()
    await page.keyboard.type(' theme')
    await expect(omnibarLabels(page).first()).toHaveText('Cycle theme')
    await expect(omnibarInput(page)).toHaveValue('cycle theme')
    await expect(omnibarInput(page)).toBeFocused()
  })

  test('Enter pressed before the omnibar body loads runs the top result once it does', async ({ page }) => {
    const release = await holdOmnibarBody(page)
    await page.goto('/?preload=none')
    await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
    await page.locator('body').click({ position: { x: 10, y: 10 } })
    await page.keyboard.press('Control+k')
    await page.keyboard.type('canvas')
    await page.keyboard.press('Enter')
    await expect(omnibarInput(page)).toHaveValue('canvas')
    release()
    await expect(page).toHaveURL('/canvas')
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)
  })

  test("…with its modifiers: ⌘Enter opens the top result in a new tab", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'userAgentData', { value: { platform: 'macOS' }, configurable: true })
      // Record new-tab links instead of following them
      const opened: string[][] = []
      Object.assign(window, { __opened: opened })
      document.addEventListener('click', event => {
        const link = event.target
        if (link instanceof HTMLAnchorElement && link.target === '_blank') {
          opened.push([link.getAttribute('href') ?? '', link.target, link.rel])
          event.preventDefault()
        }
      }, true)
    })
    const release = await holdOmnibarBody(page)
    await page.goto('/omnibar-links?preload=none')
    await page.getByRole('button', { name: 'Open palette' }).click()
    await page.keyboard.type('Link without handler')
    await page.keyboard.press('Meta+Enter')
    release()
    await expect(page.locator('.kbd-omnibar')).toHaveCount(0)
    expect(await page.evaluate(() => Reflect.get(window, '__opened'))).toEqual([
      ['/omnibar-links?arrived=1', '_blank', 'noopener'],
    ])
  })

  for (const [how, close] of [
    ['Ctrl+K', (page: Page) => page.keyboard.press('Control+k')],
    ['Escape', (page: Page) => page.keyboard.press('Escape')],
    // What Vimium does with Escape in a text field: blur it and swallow the key
    ['an extension swallowing Escape', (page: Page) => page.locator('.kbd-omnibar-input').evaluate(el => (el as HTMLElement).blur())],
  ] as const) {
    test(`the omnibar closes before its body loads: ${how}`, async ({ page }) => {
      const release = await holdOmnibarBody(page)
      await page.goto('/?preload=none')
      await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.keyboard.press('Control+k')
      await expect(omnibarInput(page)).toBeFocused()
      await page.keyboard.type('ca')
      await close(page)
      await expect(page.locator('.kbd-omnibar-backdrop')).toHaveCount(0)
      // Once the body loads, the next open starts empty
      release()
      await page.keyboard.press('Control+k')
      await expect(omnibarLabels(page).first()).toBeVisible()
      await expect(omnibarInput(page)).toHaveValue('')
    })
  }

  test('an inline omnibar shows its input before its body loads, and keeps what was typed there', async ({ page }) => {
    const release = await holdOmnibarBody(page)
    await page.goto('/search-box?preload=none')
    const box = page.locator('.kbd-omnibar-inline')
    await expect(box.locator('.kbd-omnibar-input')).toBeVisible()
    await box.locator('.kbd-omnibar-input').click()
    await page.keyboard.type('increment')
    await expect(box.locator('.kbd-omnibar-dropdown')).toHaveCount(0)
    release()
    await expect(box.locator('.kbd-omnibar-dropdown .kbd-omnibar-result-label')).toHaveText(['Increment'])
    await expect(box.locator('.kbd-omnibar-input')).toHaveValue('increment')
    await expect(box.locator('.kbd-omnibar-input')).toBeFocused()
  })

  test('a shortcuts modal left open (restored from sessionStorage) opens on page load', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('use-kbd-demo-modal-open', 'true'))
    await page.goto('/?preload=none')
    await expect(page.locator('.kbd-modal')).toBeVisible()
  })
})
