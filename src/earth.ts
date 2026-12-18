import { north, type View, type XY } from './geo'
export const colors = [
  '#3377eb',
  '#3d80e9',
  '#f0aa73',
  '#7fbea0',
  '#98b8e3',
  '#b7acd9',
  '#eca09a',
  '#a2b0d9',
  '#eac285',
  '#df9c79',
  '#adbf88',
  '#e3ad90',
  '#e4c974',
  '#d9979e',
  '#78bdb5',
  '#99a7df',
]
type Shape = {
  path: Path2D
  region: number
  cc: string
  layer: number
  rank: number
  west: number
  east: number
  top: number
  bottom: number
}
export type Land = Shape[]
const memory = new Map<string, Promise<Land>>()
export function loadEarth(name: string) {
  if (!memory.has(name))
    memory.set(
      name,
      decode(name).catch((e) => {
        memory.delete(name)
        throw e
      }),
    )
  return memory.get(name)!
}
async function decode(name: string) {
  const response = await fetch('./geo/' + name + '.bin')
  if (!response.ok || !response.body) throw Error('Map unavailable')
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const dv = new DataView(bytes),
    shapes: Land = []
  let offset = 0
  let last = performance.now()
  while (offset < dv.byteLength) {
    const layer = dv.getUint8(offset),
      region = dv.getUint8(offset + 1),
      rank = dv.getUint8(offset + 2)
    const cc = String.fromCharCode(dv.getUint8(offset + 3), dv.getUint8(offset + 4))
    const n = dv.getUint16(offset + 6, true)
    offset += 8
    let west = Infinity,
      east = -Infinity,
      top = Infinity,
      bottom = -Infinity
    const path = new Path2D()
    for (let j = 0; j < n; j++) {
      const size = dv.getUint32(offset, true)
      offset += 4
      let lon = 0,
        lat = 0
      for (let i = 0; i < size; i++) {
        lon += dv.getInt32(offset, true)
        lat += dv.getInt32(offset + 4, true)
        offset += 8
        const x = lon / 1e6,
          y = north(lat / 1e6)
        if (i === 0) path.moveTo(x, y)
        else path.lineTo(x, y)
        west = Math.min(x, west)
        east = Math.max(x, east)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
      if (layer < 2 || (layer >= 4 && layer < 10)) path.closePath()
    }
    shapes.push({ layer, region, cc, rank, path, west, east, top, bottom })
    if (shapes.length % 100 === 0 && performance.now() - last > 8) {
      await new Promise((resolve) => setTimeout(resolve, 1))
      last = performance.now()
    }
  }
  if (name === 'earth') {
    const supplemental = await loadEarth('shore')
    // Land and lakes first. The detailed cells replace both physical layers.
    return [
      ...shapes.filter((s) => s.layer < 2 || s.layer === 4),
      ...supplemental,
      ...shapes.filter((s) => s.layer === 2 || s.layer === 3),
    ]
  }
  return shapes
}
export type Tile = { s: Shape; dx: number }
export function regionAt(ctx: CanvasRenderingContext2D, tiles: Tile[], v: View, [x, y]: XY) {
  for (let i = tiles.length - 1; i >= 0; i--) {
    const { s, dx } = tiles[i]
    const lon = (x - v.x) / v.k - dx,
      lat = (y - v.y) / v.k
    if (
      lon >= s.west &&
      lon <= s.east &&
      lat >= s.top &&
      lat <= s.bottom &&
      ctx.isPointInPath(s.path, lon, lat, 'evenodd')
    )
      return s
  }
}
const oceanLabels: [number, number, string][] = [
  [-146, 5, 'Pacific'],
  [-34, 12, 'Atlantic'],
  [76, -18, 'Indian'],
  [157, 8, 'Pacific'],
]
export function draw(
  ctx: CanvasRenderingContext2D,
  shapes: Land,
  v: View,
  w: number,
  h: number,
  dpr: number,
  home: boolean,
  area: string,
  dark: boolean,
) {
  const water = dark ? '#152f45' : home ? '#d5e9f5' : '#c7e0ef'
  const bg = dark ? '#334855' : '#f6f4ea'
  const hover: Tile[] = []
  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.fillStyle = water
  ctx.fillRect(0, 0, w, h)
  const { x, y, k } = v
  const X = -x / k,
    Y = -y / k,
    R = (w - x) / k,
    B = (h - y) / k
  const zoom = Math.log2((k * 360) / 256)
  // Draw only the intersecting world copies. Keep the ocean outside the poles.
  const first = Math.floor((X + 180) / 360),
    last = Math.floor((R + 180) / 360)
  const step = k < 6 ? 20 : k < 12 ? 10 : k < 35 ? 5 : k < 100 ? 2 : k < 200 ? 1 : 0.5
  ctx.beginPath()
  for (let lng = Math.ceil(X / step) * step; lng <= R; lng += step) {
    ctx.moveTo(x + lng * k, 0)
    ctx.lineTo(x + lng * k, h)
  }
  for (let l = -90; l <= 90; l += step) {
    const line = y + north(l) * k
    ctx.moveTo(0, line)
    ctx.lineTo(w, line)
  }
  ctx.lineWidth = 0.8
  ctx.strokeStyle = dark ? '#ffffff12' : home ? '#779fbb32' : '#739ab52a'
  ctx.stroke()
  for (let i = first; i <= last; i++) {
    const dx = 360 * i
    ctx.save()
    ctx.translate(x + dx * k, y)
    ctx.scale(k, k)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    for (const s of shapes) {
      if (s.east + dx < X || s.west + dx > R || s.top > B || s.bottom < Y) continue
      if (s.layer <= 1) {
        if (s.layer === 1 && !home) continue
        if (home && s.region && s.cc !== 'AQ') hover.push({ s, dx })
        const active = area === '0' || s.cc === area || s.region === Number(area)
        const shade = s.region === 1 ? '#85b8cd' : colors[s.region]
        ctx.fillStyle =
          home && s.cc !== 'AQ' && s.region ? (active ? (dark ? '#4286f3' : '#397fea') : shade) : bg
        ctx.globalAlpha = home && dark && !active ? 0.66 : 1
        ctx.fill(s.path, 'evenodd')
        ctx.globalAlpha = 1
        ctx.strokeStyle = home ? (dark ? '#273d56' : '#f6fafb') : dark ? '#758995' : '#9faeaf'
        ctx.lineWidth = (home ? 0.8 : 0.88) / k
        ctx.stroke(s.path)
      } else if (s.layer >= 5) {
        if (home || k < 45) continue
        if (s.layer < 10) {
          ctx.fillStyle = s.layer % 2 ? water : bg
          ctx.fill(s.path, 'evenodd')
        } else {
          ctx.strokeStyle = dark ? '#758995' : '#9faeaf'
          ctx.lineWidth = (s.layer === 10 ? 1 : 0.65) / k
          ctx.stroke(s.path)
        }
      } else if (s.layer === 4) {
        if (s.rank > (zoom + 1.4) * 10) continue
        ctx.fillStyle = water
        ctx.fill(s.path, 'evenodd')
        if (!home) {
          ctx.lineWidth = 0.5 / k
          ctx.strokeStyle = dark ? '#698898' : '#9ebbc9'
          ctx.stroke(s.path)
        }
      } else if (s.layer === 2) {
        if (home || s.rank > (zoom + 1.2) * 10) continue
        ctx.strokeStyle = dark ? '#61737e' : '#c9cdca'
        ctx.lineWidth = 0.64 / k
        ctx.stroke(s.path)
      } else {
        if (home || s.rank > (zoom + 0.7) * 10) continue
        ctx.lineWidth = (s.rank < 30 ? 1.1 : 0.75) / k
        ctx.strokeStyle = dark ? '#407394' : '#a3cee5'
        ctx.stroke(s.path)
      }
    }
    ctx.restore()
  }
  if (home && w > 540 && k < 4.8) {
    ctx.textAlign = 'center'
    ctx.fillStyle = dark ? '#96b5cc' : '#668fa9'
    ctx.font = 'italic ' + Math.max(11, Math.min(15, w / 66)) + 'px Georgia, serif'
    for (const [lon, lat, name] of oceanLabels) {
      const mid = (w * 0.5 - x) / k
      const px = x + (lon + 360 * Math.round((mid - lon) / 360)) * k,
        py = y + north(lat) * k
      ctx.fillText(name, px, py)
      ctx.fillText('Ocean', px, py + 16)
    }
  }
  ctx.restore()
  return hover
}
