import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'node:fs'
const logo = readFileSync('public/logo.svg', 'utf8')
for (const size of [180, 192, 512]) {
  const source = logo.replace('0 0 40 40', '-4 -4 48 48')
  const image = new Resvg(source, { background: '#fff', fitTo: { mode: 'width', value: size } })
    .render()
    .asPng()
  writeFileSync('public/' + (size === 180 ? 'apple-touch-icon' : 'icon-' + size) + '.png', image)
}
