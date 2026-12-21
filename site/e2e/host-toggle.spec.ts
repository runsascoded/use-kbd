import { test, expect, type Page } from '@playwright/test'
import { otherHostUrl, urlLabel, type HostPair } from 'use-kbd'

const hosts: HostPair = { prod: 'gcs.oa.dev', dev: 'dev.gcs.oa.dev' }

test.describe('otherHostUrl', () => {
  test('prod → dev, keeping path, query and hash', () => {
    expect(otherHostUrl('https://gcs.oa.dev/staged?q=hedy&s=-b#x', hosts)).toBe('https://dev.gcs.oa.dev/staged?q=hedy&s=-b#x')
  })

  test('dev → prod', () => {
    expect(otherHostUrl('https://dev.gcs.oa.dev/?path=marin-us-east5%2Fcheckpoints', hosts)).toBe('https://gcs.oa.dev/?path=marin-us-east5%2Fcheckpoints')
  })

  test('a local server counts as dev: → prod over https, port dropped', () => {
    expect([
      otherHostUrl('http://localhost:5173/users?x=1#h', hosts),
      otherHostUrl('http://m3:3752/users', hosts),
      otherHostUrl('http://app.localhost:3000/a', hosts),
      otherHostUrl('http://[::1]:3000/a', hosts),
      otherHostUrl('http://127.0.0.1:3000/', hosts),
      otherHostUrl('http://192.168.1.20:3000/', hosts),
      otherHostUrl('http://10.0.0.5:3000/', hosts),
      otherHostUrl('http://172.31.255.1:3000/', hosts),
    ]).toEqual([
      'https://gcs.oa.dev/users?x=1#h',
      'https://gcs.oa.dev/users',
      'https://gcs.oa.dev/a',
      'https://gcs.oa.dev/a',
      'https://gcs.oa.dev/',
      'https://gcs.oa.dev/',
      'https://gcs.oa.dev/',
      'https://gcs.oa.dev/',
    ])
  })

  test('`local` replaces the default local hosts', () => {
    expect([
      // No local hosts: a local server goes to dev, like any non-dev host
      otherHostUrl('http://localhost:3253/users', { ...hosts, local: [] }),
      otherHostUrl('http://devbox.corp.example:3253/users', { ...hosts, local: ['devbox.corp.example'] }),
      otherHostUrl('https://m3.tail1234.ts.net/users', { ...hosts, local: hostname => hostname.endsWith('.ts.net') }),
      otherHostUrl('http://localhost:3253/users', { ...hosts, local: ['devbox.corp.example'] }),
    ]).toEqual([
      'https://dev.gcs.oa.dev/users',
      'https://gcs.oa.dev/users',
      'https://gcs.oa.dev/users',
      'https://dev.gcs.oa.dev/users',
    ])
  })

  test('any other host (a preview deploy, a public IP) → dev', () => {
    expect([
      otherHostUrl('https://abc123.gcs-preview.pages.dev/scans', hosts),
      otherHostUrl('http://172.32.0.1/scans', hosts),
    ]).toEqual([
      'https://dev.gcs.oa.dev/scans',
      'https://dev.gcs.oa.dev/scans',
    ])
  })
})

test.describe('urlLabel', () => {
  test('drops the scheme and a bare root', () => {
    expect([urlLabel('https://cw.oa.dev/'), urlLabel('https://cw.oa.dev/staged')]).toEqual(['cw.oa.dev', 'cw.oa.dev/staged'])
  })

  test('keeps the query and hash when they fit', () => {
    expect(urlLabel('https://dev.cw.oa.dev/scans?s=-t#runs')).toBe('dev.cw.oa.dev/scans?s=-t#runs')
  })

  test('cuts long ones from the middle, keeping the host and tail', () => {
    const label = urlLabel('https://gcs.oa.dev/user/chi-heem-wong?p=marin-us-central2%2Fcheckpoints&c=age&u=iec')
    expect(label).toBe('gcs.oa.dev/user/chi-heem-wong?p=mar…&c=age&u=iec')
    expect(label.length).toBe(48)
  })
})

const PROD = 'https://app.example.com'

const search = async (page: Page, query: string) => {
  const input = page.locator('.kbd-omnibar-input')
  if (!await input.isVisible()) await page.locator('.kbd-speed-dial-primary').click()
  await input.fill(query)
}

for (const navigationApi of [true, false]) {
  test.describe(`useHostToggle (${navigationApi ? 'Navigation API' : 'patched history'})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.clear())
      if (!navigationApi) {
        await page.addInitScript(() => Object.defineProperty(window, 'navigation', { value: undefined, configurable: true }))
      }
      await page.goto('/host-toggle')
      expect(await page.evaluate(() => typeof Reflect.get(window, 'navigation'))).toBe(navigationApi ? 'object' : 'undefined')
    })

    test('omnibar searches for the host, environment or URL find it, labelled with its target', async ({ page }) => {
      const rows = page.locator('.kbd-omnibar-result')
      for (const query of ['domain', 'environment', 'staging', 'app.example', 'this page on prod']) {
        await search(page, query)
        await expect(rows.locator('.kbd-omnibar-result-label'), query).toHaveText(['This page on prod: app.example.com/host-toggle'])
        await expect(rows, query).toHaveAttribute('href', `${PROD}/host-toggle`)
      }
    })

    test('label and href follow replaceState and hash changes', async ({ page }) => {
      await search(page, 'domain')
      const row = page.locator('.kbd-omnibar-result')
      await page.evaluate(() => history.replaceState(history.state, '', '/host-toggle?tab=b'))
      await expect(row.locator('.kbd-omnibar-result-label')).toHaveText('This page on prod: app.example.com/host-toggle?tab=b')
      await expect(row).toHaveAttribute('href', `${PROD}/host-toggle?tab=b`)
      await page.evaluate(() => history.pushState(history.state, '', '/host-toggle?tab=c'))
      await expect(row).toHaveAttribute('href', `${PROD}/host-toggle?tab=c`)
      await page.evaluate(() => history.back())
      await expect(row).toHaveAttribute('href', `${PROD}/host-toggle?tab=b`)
      await page.evaluate(() => { location.hash = 'x' })
      await expect(row).toHaveAttribute('href', `${PROD}/host-toggle?tab=b#x`)
    })

    test('`g d` goes to the target, read when it runs', async ({ page }) => {
      await page.route(`${PROD}/**`, route => route.fulfill({ contentType: 'text/html', body: '<title>prod</title>' }))
      await page.getByRole('button', { name: 'tab=b' }).click()
      await expect(page.getByTestId('target')).toHaveText(`${PROD}/host-toggle?tab=b`)
      await page.keyboard.press('g')
      await page.keyboard.press('d')
      await expect(page).toHaveURL(`${PROD}/host-toggle?tab=b`)
    })
  })
}

test('no hosts: nothing is registered', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear())
  await page.goto('/host-toggle?hosts=none')
  await expect(page.getByTestId('target')).toHaveText('none')
  await search(page, 'this page on')
  await expect(page.locator('.kbd-omnibar-result')).toHaveCount(0)
})
