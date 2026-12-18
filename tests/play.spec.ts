import { test, expect, type Page } from '@playwright/test'
import { fit, project } from '../src/geo'
import { challenge, empty, order, toLink, byId, group, type Challenge } from '../src/game'
import { key, type Save } from '../src/storage'
const defaults = { area: '1', mode: 0, level: 1 }
const state = async (p: Page): Promise<Save> =>
  p.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
const waitMap = async (p: Page) => {
  await expect(p.locator('canvas.markers')).toBeVisible()
  await expect(p.locator('.mapNote')).toHaveCount(0)
  await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
}
const invite = async (p: Page, c: Challenge) => {
  await p.goto('./')
  await p.goto(toLink(c, p.url()))
  await p.getByText('Play challenge', { exact: true }).click()
  if (await p.getByText('Start new round', { exact: true }).isVisible())
    await p.getByText('Start new round', { exact: true }).click()
  await waitMap(p)
}
const position = async (p: Page, id: number) => {
  const r = (await state(p)).round!
  const b = (await p.locator('.markers').boundingBox())!
  const cfg = r.config
  const view = fit(
    cfg.mode === 3 || cfg.mode === 4 || r.ids.length === 1
      ? group(cfg.area, cfg.level)
      : r.ids.map((i) => byId[i]),
    b.width,
    b.height,
    cfg.area === '0',
    b.width < 650 ? 38 : 68,
  )
  const [x, y] = project(byId[id], view, b.width)
  return { x: b.x + x, y: b.y + y }
}
const click = async (p: Page, id: number) => {
  const { x, y } = await position(p, id)
  await p.mouse.click(x, y)
  await p.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
}
test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  Object.assign(page, { errors })
})
test.afterEach(async ({ page }) => expect((page as Page & { errors: string[] }).errors).toEqual([]))
test('Live practice, labels, three wrong, reload, resume, export and import', async ({ page }) => {
  await page.goto('./')
  await waitMap(page)
  await page.getByText('Start game').click()
  await waitMap(page)
  const [x, y, z] = (await state(page)).round!.ids
  await click(page, x)
  await expect(page.locator('.target')).toContainText(byId[y].name)
  for (let i = 0; i < 3; i++) await click(page, z)
  await expect(page.locator('.target')).toContainText('gold ring')
  await page.screenshot({ path: 'screens/hint.png' })
  await page.reload()
  await page.getByText('Continue round').click()
  await waitMap(page)
  await expect(page.locator('.target')).toContainText('gold ring')
  await page.getByLabel('Reset map').click()
  await page.waitForTimeout(380)
  await click(page, y)
  expect((await state(page)).round?.answers.length).toBe(2)
  await page.getByLabel('Back to home').click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByText('Export', { exact: true }).click()
  const file = await (await download).path()
  await page.getByText('Dark mode', { exact: true }).click()
  await page.locator('input[type=file]').setInputFiles(file!)
  await page.getByText('Restore backup').click()
  expect((await state(page)).settings.dark).toBe(false)
  await page.getByRole('button', { name: 'Statistics' }).click()
  await expect(page.locator('tbody tr:first-child')).toContainText(byId[y].name)
  await page.screenshot({ path: 'screens/statistics.png' })
})
test('Timed record and same-seed Share Results', async ({ page }) => {
  const c = challenge({ ...defaults, mode: 1 }, empty(), 812)
  await invite(page, c)
  for (const id of order(c)) await click(page, id)
  await expect(page.getByText('Round complete')).toBeVisible()
  const saved = await state(page)
  expect(saved.stats.books['1-1'].fastest).toBeGreaterThan(0)
  await page.screenshot({ path: 'screens/results.png' })
  await page.getByText('Share results').click()
  const text = await page.locator('textarea').inputValue()
  expect(text).toContain(toLink(c, page.url()))
  await page.getByText('Replay challenge').click()
  expect((await state(page)).round!.ids).toEqual(order(c))
})
test('Mastery loss and immediate review', async ({ page }) => {
  const c = challenge({ ...defaults, mode: 2 }, empty(), 18)
  await invite(page, c)
  const [x, y, z] = order(c)
  await click(page, x)
  await click(page, z)
  await expect(page.getByText('Streak ended')).toBeVisible()
  await page.getByText('Review mistakes').click()
  await waitMap(page)
  expect((await state(page)).round?.ids).toEqual([y])
  await click(page, y)
  await expect(page.getByText('Round complete')).toBeVisible()
  expect((await state(page)).stats.learn[y].needs).toBe(false)
})
test('Pinpoint hides markers, shows line, score, units, finishes', async ({ page }) => {
  const c = challenge({ ...defaults, mode: 4 }, empty(), 23, 1)
  await invite(page, c)
  expect(
    await page.locator('.markers').evaluate((el: HTMLCanvasElement) =>
      el
        .getContext('2d')!
        .getImageData(0, 0, el.width, el.height)
        .data.some((v) => v > 0),
    ),
  ).toBe(false)
  await page.mouse.click(730, 391)
  await expect(page.locator('.pinFeedback')).toContainText('km')
  await page.getByLabel('Settings', { exact: true }).click()
  await page.getByText('Use miles in Pinpoint').click()
  await page.getByLabel('Close', { exact: true }).click()
  await expect(page.locator('.pinFeedback')).toContainText('mi')
  await page.screenshot({ path: 'screens/pinpoint.png' })
  await page.getByText('Finish', { exact: true }).click()
  await expect(page.getByText('Round complete')).toBeVisible()
})
test('Country practice, region map, sharing, dark mode, install and offline', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await waitMap(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  const b = (await page.locator('.markers').boundingBox())!
  const [x, y] = project(
    group('3', 1).find((c) => c.name === 'Brasília')!,
    fit([], b.width, b.height, true),
    b.width,
  )
  await page.mouse.click(b.x + x, b.y + y)
  await expect(page.locator('h1')).toHaveText('South America')
  await page.getByText('Countries', { exact: true }).click()
  await page.getByPlaceholder('Search countries').fill('Japan')
  await page.locator('.regionTile').first().click()
  await expect(page.locator('h1')).toHaveText('Japan')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await page.waitForTimeout(250)
  await expect(page.locator('.areaName')).toHaveCSS('color', 'rgb(236, 243, 249)')
  await page.screenshot({ path: 'screens/dark.png' })
  await page.getByText('Share challenge').click()
  const link = await page.locator('textarea').inputValue()
  expect(link).toContain('region=JP')
  await context.setOffline(true)
  await page.reload()
  await waitMap(page)
  await page.getByText('Start game').click()
  await waitMap(page)
  expect((await state(page)).round?.ids.every((i) => byId[i].cc === 'JP')).toBeTruthy()
  await expect(page.locator('.markers')).toHaveAttribute('data-detail', '2')
  await page.screenshot({ path: 'screens/japan.png' })
  await context.setOffline(false)
})
test('Dense Europe and East Asia zoom without penalty, wheel, drag and reset', async ({ page }) => {
  for (const area of ['5', '13']) {
    const c = challenge({ ...defaults, area, level: 3 }, empty(), 3)
    await invite(page, c)
    const pool = group(area, 3)
    const b = (await page.locator('.markers').boundingBox())!
    const v = fit(pool, b.width, b.height, false, 68)
    const pts = pool.map((x) => project(x, v, b.width))
    const t = pts.find(([x, y], i) => pts.some(([a, b], j) => i !== j && Math.hypot(x - a, y - b) < 10))!
    expect(t).toBeDefined()
    await page.mouse.click(b.x + t[0], b.y + t[1])
    await expect(page.locator('.mapNote')).toContainText('Zoomed in')
    await page.waitForTimeout(300)
    await page.mouse.move(700, 410)
    await page.mouse.wheel(0, -250)
    await page.mouse.down()
    await page.mouse.move(860, 570, { steps: 8 })
    await page.mouse.up()
    expect((await state(page)).round?.errors).toHaveLength(0)
    await page.getByLabel('Reset map').click()
    await page.waitForTimeout(400)
    await page.screenshot({ path: 'screens/dense-' + area + '.png' })
    await page.getByLabel('Back to home').click()
  }
})
test('Touch answer and two-finger zoom on mobile', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const p = await context.newPage()
  await p.goto(baseURL!)
  await waitMap(p)
  let seed = 0
  while (byId[order(challenge(defaults, empty(), seed))[0]].name !== 'Denver') seed++
  const mobile = challenge(defaults, empty(), seed)
  await p.goto(toLink(mobile, p.url()))
  await p.getByText('Play challenge', { exact: true }).tap()
  await waitMap(p)
  const r = (await state(p)).round!
  const pt = await position(p, r.ids[0])
  await p.touchscreen.tap(pt.x, pt.y)
  await p.waitForTimeout(420)
  expect((await state(p)).round!.answers[0].id).toBe(r.ids[0])
  const scale = async () => Number(await p.locator('.markers').getAttribute('data-scale'))
  const original = await scale()
  const session = await context.newCDPSession(p)
  const before = await p.locator('.markers').evaluate((el: HTMLCanvasElement) => el.toDataURL())
  const two = (n: number) => [
    { x: 195 - n, y: 428, id: 0 },
    { x: 195 + n, y: 428, id: 1 },
  ]
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: two(35) })
  for (const d of [50, 70, 95, 120])
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: two(d) })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.waitForTimeout(400)
  expect(await p.locator('.markers').evaluate((el: HTMLCanvasElement) => el.toDataURL())).not.toEqual(
    before,
  )
  expect((await state(p)).round?.errors).toHaveLength(0)
  expect(await scale()).toBeGreaterThan(original * 1.5)
  await p.screenshot({ path: 'screens/touch.png' })
  await p.getByLabel('Reset map').tap()
  await p.waitForTimeout(450)
  await p.touchscreen.tap(220, 260)
  await p.touchscreen.tap(220, 260)
  await p.waitForTimeout(420)
  expect(await scale()).toBeGreaterThan(original * 1.5)
  await context.close()
})
