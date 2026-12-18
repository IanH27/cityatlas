import type { Point } from './game'
export type View = { x: number; y: number; k: number }
export type XY = [number, number]
const radians = Math.PI / 180
export const wrap = (lon: number) => lon - 360 * Math.floor((lon + 180) / 360)
// Miller cylindrical in degree units, positive y downward.
export const north = (lat: number) => -Math.asinh(Math.tan(0.8 * radians * lat)) / (0.8 * radians)
export const latitude = (y: number) => Math.atan(Math.sinh(-0.8 * radians * y)) / (0.8 * radians)
export function project(c: Point, v: View, w: number): XY {
  const mid = (w / 2 - v.x) / v.k
  return [w / 2 + wrap(c.lon - mid) * v.k, v.y + north(c.lat) * v.k]
}
export function invert([x, y]: XY, v: View): Point {
  return { lon: wrap((x - v.x) / v.k), lat: latitude((y - v.y) / v.k) }
}
export function fit(cities: Point[], w: number, h: number, world = false, pad = 54): View {
  if (world || !cities.length) {
    const k = Math.min(w / 365, h / 185)
    return { x: w / 2 - 4 * k, y: h / 2 + 19 * k, k }
  }
  const xs = cities.map((c) => c.lon).sort((a, b) => a - b)
  const ys = cities.map((c) => north(c.lat))
  let gap = -1,
    west = xs[0]
  xs.forEach((x, i) => {
    const next = xs[i + 1] ?? xs[0] + 360
    if (next - x > gap) {
      gap = next - x
      west = wrap(next)
    }
  })
  const span = 360 - gap
  const lo = Math.min(...ys),
    hi = Math.max(...ys)
  const k = Math.min(
    (w - Math.min(w * 0.34, pad * 2)) / Math.max(11, span),
    (h - Math.min(h * 0.34, pad * 2)) / Math.max(11, hi - lo),
    90,
  )
  return { k, x: w / 2 - (west + span / 2) * k, y: h / 2 - ((lo + hi) / 2) * k }
}
export type Hit = { id: number; x: number; y: number }
export function hit(markers: Hit[], [x, y]: XY, radius: number) {
  const nearby = markers.filter((m) => (m.x - x) ** 2 + (m.y - y) ** 2 <= radius ** 2)
  return nearby.length > 1 ? 'zoom' : nearby[0]?.id
}
