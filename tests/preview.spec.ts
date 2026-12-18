import { expect, test } from '@playwright/test'
import { areaName, areas, group, levels } from '../src/game'
import { fit, project } from '../src/geo'

test('preview draws the selected difficulty for regions, the world and countries', async ({ page }) => {
  await page.goto('./')
  const preview = page.locator('.overview .markers')
  await expect(preview).toBeVisible()
  await expect(page.locator('.mapNote')).toHaveCount(0)

  for (const area of [...areas.slice(1), '0', 'CA']) {
    const name = areaName(area)
    if (area === 'CA') await page.getByRole('button', { name: 'Countries', exact: true }).click()
    if (area !== '1') await page.locator('.regionTile').getByText(name, { exact: true }).click()
    await expect(page.locator('.areaName')).toHaveText(name)
    const { width, height } = await preview.evaluate((el) => ({
      width: el.clientWidth,
      height: el.clientHeight,
    }))
    const view = fit([], width, height, true)
    const positions = (level: number) => group(area, level).map((city) => project(city, view, width))
    const hard = positions(3)
    for (const level of [1, 2, 3, 1]) {
      const difficulty = levels[level - 1]
      await page.getByRole('button', { name: difficulty, exact: true }).click()
      const included = positions(level)
      // Only check for absent dots where a nearby selected city cannot cover the same pixel.
      const excluded =
        level === 3
          ? []
          : hard.filter(([x, y]) => included.every(([a, b]) => (x - a) ** 2 + (y - b) ** 2 > 6 ** 2))
      await expect(page.locator('.area p')).toContainText(
        included.length.toLocaleString('en') + ' cities',
      )
      await expect
        .poll(
          () =>
            preview.evaluate(
              (el: HTMLCanvasElement, { included, excluded }) => {
                const pixels = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
                const hasDot = ([x, y]: number[]) => {
                  const col = Math.floor((x * el.width) / el.clientWidth)
                  const row = Math.floor((y * el.height) / el.clientHeight)
                  return pixels[4 * (row * el.width + col) + 3] > 0
                }
                return { visible: included.filter(hasDot).length, extra: excluded.filter(hasDot).length }
              },
              { included, excluded },
            ),
          { message: name + ' ' + difficulty },
        )
        .toEqual({ visible: included.length, extra: 0 })
      if (area === '1' || (area === '0' && level === 3))
        await preview.screenshot({ path: 'screens/preview-' + area + '-' + difficulty + '.png' })
    }
  }
})
