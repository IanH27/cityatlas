import { expect, test } from '@playwright/test'
import { challenge, empty, group, toLink } from '../src/game'
import { fit, project } from '../src/geo'
import { key } from '../src/storage'

test('Basseterre and Portland show only the necessary information', async ({ page, baseURL }) => {
  for (const [area, seed, title] of [
    ['2', 41, 'Find Basseterre'],
    ['1', 107, 'Find Portland, ME'],
  ] as const) {
    const c = challenge({ area, level: 3, mode: 0 }, empty(), seed)
    await page.goto(toLink(c, baseURL!))
    await page.getByRole('button', { name: 'Play challenge' }).click()
    if (await page.getByText('Start new round', { exact: true }).isVisible())
      await page.getByText('Start new round', { exact: true }).click()
    await expect(page.locator('.target h1')).toHaveText(title)
    await page.locator('.gameBar').screenshot({ path: 'screens/prompt-' + area + '.png' })
  }
})

test('Real Ottawa pin over 25 km from center scores 1,000 offline', async ({
  page,
  baseURL,
  context,
}) => {
  const c = challenge({ area: 'CA', level: 1, mode: 4 }, empty(), 9, 1)
  await page.goto(toLink(c, baseURL!))
  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Play challenge' }).click()
  await expect(page.locator('.target h1')).toHaveText('Pin Ottawa')
  await expect(page.locator('.mapNote')).toHaveCount(0)
  const b = (await page.locator('.game .markers').boundingBox())!
  const view = fit(group('CA', 1), b.width, b.height, false, b.width < 650 ? 38 : 68)
  const [x, y] = project({ lon: -76.26899183, lat: 45.40597391 }, view, b.width)
  await page.mouse.click(b.x + x, b.y + y)
  await expect(page.locator('.pinFeedback')).toContainText('Bullseye · +1,000 pts')
  const pin = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).round.pending, key)
  expect(pin.km).toBeGreaterThan(25)
  expect(pin.misses).toBe(0)
  await page.screenshot({ path: 'screens/bullseye.png' })
  await page.getByText('Finish', { exact: true }).click()
  await expect(page.locator('.resultPanel h1')).toContainText('100%')
})
