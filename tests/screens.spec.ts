import { test, expect } from '@playwright/test'
for (const [width, height] of [
  [1440, 900],
  [1920, 1080],
  [390, 844],
  [1366, 768],
]) {
  test('Rendered layout ' + width, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({
      viewport: { width, height },
      hasTouch: width < 600,
      isMobile: width < 600,
    })
    const page = await ctx.newPage()
    const errors: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.goto(baseURL!)
    await page.locator('.regionTile').first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('.mapNote')).toHaveCount(0)
    await page.waitForLoadState('networkidle')
    await page.screenshot({ path: 'screens/home-' + width + '.png' })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    await page.getByText('Start game').click()
    await page.locator('.target').waitFor()
    await expect(page.locator('.mapNote')).toHaveCount(0)
    await page.waitForLoadState('networkidle')
    await expect
      .poll(async () =>
        page.locator('.markers').evaluate((el: HTMLCanvasElement) => {
          const pixels = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
          return pixels.some((v, i) => i % 4 === 3 && v > 0)
        }),
      )
      .toBe(true)
    await page.screenshot({ path: 'screens/play-' + width + '.png' })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    expect(errors).toEqual([])
    await ctx.close()
  })
}
