import type { Point } from './game'

export type Boundary = { id: number; rings: Int32Array[] }
export type LimitState = Boundary | 'loading' | 'error' | undefined
const scale = 1e7

// Region files contain GeoNames IDs followed by closed rings of delta-coded lon/lat pairs.
export function decodeLimits(bytes: ArrayBuffer) {
  const data = new Int32Array(bytes)
  const result = new Map<number, Boundary>()
  let offset = 0
  while (offset < data.length) {
    const id = data[offset++],
      count = data[offset++]
    if (!id || !count || count < 0 || result.has(id)) throw Error('Invalid boundary index')
    const rings: Int32Array[] = []
    for (let i = 0; i < count; i++) {
      const size = data[offset++] * 2
      if (!(size >= 8 && size <= data.length - offset)) throw Error('Invalid boundary ring')
      const ring = data.subarray(offset, offset + size)
      for (let j = 2; j < size; j++) ring[j] += ring[j - 2]
      rings.push(ring)
      offset += size
    }
    result.set(id, { id, rings })
  }
  return result
}

const files = new Map<number, Promise<Map<number, Boundary>>>()
export function loadLimits(region: number) {
  if (!files.has(region)) {
    const read = async () => {
      const response = await fetch('./geo/limits/' + region + '.bin')
      if (!response.ok || !response.body) throw Error('Boundary file unavailable')
      const raw = response.body.pipeThrough(new DecompressionStream('gzip'))
      return decodeLimits(await new Response(raw).arrayBuffer())
    }
    files.set(
      region,
      read().catch((err) => {
        files.delete(region)
        throw err
      }),
    )
  }
  return files.get(region)!
}

// Valid, disjoint polygon interiors let even-odd crossings handle both holes and islands.
// Work in geographic space so the result is independent of viewport, zoom and pixel density.
export function covers(boundary: Boundary, pin: Point) {
  const x = pin.lon * scale,
    y = pin.lat * scale
  let inside = false
  for (const ring of boundary.rings) {
    for (let i = 2; i < ring.length; i += 2) {
      const ax = ring[i - 2],
        ay = ring[i - 1],
        bx = ring[i],
        by = ring[i + 1]
      const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax)
      // Include the line itself, allowing for floating-point projection round trips.
      const eps = 0.00001
      if (
        Math.abs(cross) <= eps * (Math.abs(bx - ax) + Math.abs(by - ay)) &&
        x >= Math.min(ax, bx) - eps &&
        x <= Math.max(ax, bx) + eps &&
        y >= Math.min(ay, by) - eps &&
        y <= Math.max(ay, by) + eps
      )
        return true
      const straddles = ay > y !== by > y
      if (straddles && (by > ay ? cross < 0 : cross > 0)) inside = !inside
    }
  }
  return inside
}
