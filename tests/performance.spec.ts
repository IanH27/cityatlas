import { test, expect } from '@playwright/test'
import { challenge, empty, toLink } from '../src/game'
test('Measure desktop map pan frame cadence and confirm no remote map requests', async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  const outside: string[] = []
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL!)) outside.push(r.url())
  })
  const cfg = challenge({ area: '5', level: 3, mode: 0 }, empty(), 33)
  await page.goto(toLink(cfg, baseURL!))
  await page.getByText('Play challenge', { exact: true }).click()
  await expect(page.locator('.markers')).toHaveAttribute('data-detail', '2')
  await page.mouse.move(970, 575)
  await page.mouse.down()
  const timings = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const stamps: number[] = []
        const next = (t: number) => {
          stamps.push(t)
          if (t - stamps[0] < 1200) requestAnimationFrame(next)
          else resolve(stamps)
        }
        requestAnimationFrame(next)
      }),
  )
  for (let i = 1; i <= 95; i++) await page.mouse.move(970 + i * 2, 575 + i)
  await page.mouse.up()
  const times = await timings
  const gaps = times
    .slice(1)
    .map((t, i) => t - times[i])
    .sort((a, b) => a - b)
  console.log(
    'Animation frame callbacks per second:',
    Math.round((1000 * gaps.length) / (times.at(-1)! - times[0])),
    'p95 interval ms:',
    gaps[Math.floor(0.95 * gaps.length)].toFixed(1),
  )
  expect(outside).toEqual([])
})
