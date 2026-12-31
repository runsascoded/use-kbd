import { test, expect, type Locator, type Page } from '@playwright/test'

/**
 * The dial stands out on a dark page by default: path's page (#1a1a2e) hid
 * its outline (#4b5563, about 2.2:1), and hbt and njt enlarged and filled in
 * its badge chevron themselves. A button's outline should reach 3:1 against
 * the page (WCAG's non-text contrast), at its resting opacity.
 */
const PAGE_BG = [0x1a, 0x1a, 0x2e]

/** WCAG relative luminance of an sRGB color (0–255 channels) */
const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map(c => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
const parseRgb = (css: string) => css.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number)

/** A button's resting style: its border, fill and opacity, and its size */
const style = (el: Locator) => el.evaluate(async e => {
  await Promise.all(e.getAnimations().map(a => a.finished))
  const cs = getComputedStyle(e)
  return { border: cs.borderTopColor, fill: cs.backgroundColor, opacity: cs.opacity, size: [e.offsetWidth, e.offsetHeight] }
})

/** Its outline's contrast against the page, blended at its opacity */
const outlineContrast = ({ border, opacity }: { border: string; opacity: string }) => {
  const a = Number(opacity)
  const blended = parseRgb(border).map((c, i) => a * c + (1 - a) * PAGE_BG[i])
  return contrast(blended, PAGE_BG)
}

async function goto(page: Page, chevronMode: 'separate' | 'badge') {
  await page.goto('/speed-dial')
  await expect(page.locator('.kbd-speed-dial-primary')).toBeVisible()
  await page.getByTestId('chevron-mode').selectOption(chevronMode)
  await page.evaluate(bg => { document.body.style.background = `rgb(${bg.join(',')})` }, PAGE_BG)
  // Off the dial, so nothing is hovered
  await page.mouse.move(5, 5)
}

test.describe('SpeedDial: default contrast, on a dark page', () => {
  test.use({ colorScheme: 'dark' })

  test('the primary button and chevron are outlined at 3:1 or more', async ({ page }) => {
    await goto(page, 'separate')
    const primary = await style(page.locator('.kbd-speed-dial-primary'))
    const chevron = await style(page.locator('.kbd-speed-dial-chevron'))
    expect({ primary, chevron }).toEqual({
      primary: { border: 'rgb(107, 114, 128)', fill: 'rgb(31, 41, 55)', opacity: '0.9', size: [48, 48] },
      // Filled, not see-through: it reads over a map or plot
      chevron: { border: 'rgb(107, 114, 128)', fill: 'rgb(31, 41, 55)', opacity: '0.9', size: [40, 40] },
    })
    expect(outlineContrast(primary)).toBeGreaterThanOrEqual(3)
    expect(outlineContrast(chevron)).toBeGreaterThanOrEqual(3)
  })

  test('the badge chevron is filled like the primary button, and as large as hbt and njt made theirs', async ({ page }) => {
    await goto(page, 'badge')
    const badge = await style(page.locator('.kbd-speed-dial-chevron'))
    expect(badge).toEqual({ border: 'rgb(107, 114, 128)', fill: 'rgb(31, 41, 55)', opacity: '0.9', size: [26, 26] })
    expect(outlineContrast(badge)).toBeGreaterThanOrEqual(3)
  })

  test('its menu\'s items are outlined at 3:1 or more', async ({ page }) => {
    await goto(page, 'separate')
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    await page.locator('.kbd-speed-dial-chevron').focus()
    const items = await page.locator('.kbd-speed-dial-action').evaluateAll(els => els.map(e => getComputedStyle(e).borderTopColor))
    expect([...new Set(items)]).toEqual(['rgb(107, 114, 128)'])
    expect(outlineContrast({ border: items[0], opacity: '1' })).toBeGreaterThanOrEqual(3)
  })
})

/**
 * An app's theme (`data-theme`, or the `.dark` / `.light` class) wins over the
 * OS's: path's dark theme on a light-mode OS drew the dial's light outline,
 * as the dial's own defaults came after the dark preset in the stylesheet.
 */
test.describe('SpeedDial: the app\'s theme, not the OS\'s, picks its outline', () => {
  /** The primary button's outline, with the site's theme set to `theme` (its
   *  fill is the site's own `--kbd-bg`) */
  const themed = async (page: Page, theme: 'light' | 'dark') => {
    await page.addInitScript(t => localStorage.setItem('use-kbd-demo-theme', t), theme)
    await page.goto('/speed-dial')
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    return (await style(page.locator('.kbd-speed-dial-primary'))).border
  }

  test.describe('a light OS', () => {
    test.use({ colorScheme: 'light' })
    test('dark theme', async ({ page }) => {
      expect(await themed(page, 'dark')).toBe('rgb(107, 114, 128)')
    })
  })

  test.describe('a dark OS', () => {
    test.use({ colorScheme: 'dark' })
    test('light theme', async ({ page }) => {
      expect(await themed(page, 'light')).toBe('rgb(209, 213, 219)')
    })
  })
})

/**
 * Hidden by the reader, the dial is only its tab, so the tab's default pill
 * handle must be easy to find: filled (not just outlined) at 3:1 or more
 * against the page, as a bottom sheet's grabber is.
 */
test.describe('SpeedDial: the hidden dial\'s pill handle stands out', () => {
  /** The pill's fill and opacity, and its contrast against a `bg` page */
  const pill = async (page: Page, bg: number[]) => {
    await page.goto('/speed-dial')
    await page.evaluate(bg => { document.body.style.background = `rgb(${bg.join(',')})` }, bg)
    await page.locator('.kbd-speed-dial-chevron').focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menuitem', { name: 'Hide button' }).click()
    await page.mouse.move(5, 5)
    const { fill, opacity } = await style(page.locator('.kbd-speed-dial-tab-pill'))
    const a = Number(opacity)
    const blended = parseRgb(fill).map((c, i) => a * c + (1 - a) * bg[i])
    return { fill, opacity, contrast: contrast(blended, bg) >= 3 }
  }

  test.describe('dark', () => {
    test.use({ colorScheme: 'dark' })
    test('on path\'s page', async ({ page }) => {
      // `--kbd-text-secondary`, #9ca3af in dark mode
      expect(await pill(page, PAGE_BG)).toEqual({ fill: 'rgb(156, 163, 175)', opacity: '1', contrast: true })
    })
  })

  test.describe('light', () => {
    test.use({ colorScheme: 'light' })
    test('on white', async ({ page }) => {
      expect(await pill(page, [255, 255, 255])).toEqual({ fill: 'rgb(107, 114, 128)', opacity: '1', contrast: true })
    })
  })
})
