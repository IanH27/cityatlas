import { test, expect } from '@playwright/test'
import { challenge, empty, order, toLink, group, byId, areas, areaName, levels } from '../src/game'
import { project, fit } from '../src/geo'
import { key } from '../src/storage'
test('48 production boards, real canvas marker positions and a scored click on each', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  for (const a of areas)
    for (const level of [1, 2, 3]) {
      const area = String(a)
      const all = group(area, level)
      const v = fit(all, 1440, 820, area === '0', 68)
      const pts = all.map((c) => project(c, v, 1440))
      let seed = 10
      let c = challenge({ area, level, mode: 0 }, empty(), seed)
      function distinct(id: number) {
        const [x, y] = project(byId[id], v, 1440)
        return (x > 90 || y < 640) && pts.filter(([a, b]) => Math.hypot(x - a, y - b) < 16).length === 1
      }
      while (!distinct(order(c)[0]) && seed < 2000)
        c = challenge({ area, level, mode: 0 }, empty(), ++seed)
      expect(seed).toBeLessThan(2000)
      await page.goto(toLink(c, baseURL!))
      await page.getByRole('button', { name: 'Play challenge' }).click()
      if (await page.getByRole('button', { name: 'Start new round' }).count())
        await page.getByRole('button', { name: 'Start new round' }).click()
      const marker = page.locator('.game .markers')
      await expect(page.locator('.gameArea strong')).toHaveText(areaName(area))
      await expect(page.locator('.gameArea small')).toContainText(levels[level - 1])
      await expect(marker).toBeVisible()
      await expect(page.locator('.mapNote')).toHaveCount(0)
      const b = (await marker.boundingBox())!
      const view = fit(all, b.width, b.height, area === '0', 68)
      const dots = all.map((c) => project(c, view, b.width))
      const missed = await marker.evaluate((el: HTMLCanvasElement, dots) => {
        const ctx = el.getContext('2d')!
        const data = ctx.getImageData(0, 0, el.width, el.height).data
        return dots.filter(([x, y]) => data[(Math.round(y) * el.width + Math.round(x)) * 4 + 3] < 170)
      }, dots)
      expect(missed, 'Area ' + area + ' level ' + level).toEqual([])
      const first = order(c)[0]
      const [x, y] = project(byId[first], view, b.width)
      await page.mouse.click(b.x + x, b.y + y)
      await expect
        .poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).round.answers[0]?.id, key))
        .toBe(first)
    }
  expect(errors).toEqual([])
})
