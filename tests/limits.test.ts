import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { covers, decodeLimits, type Boundary } from '../src/limits'
import {
  byId,
  group,
  cityLabel,
  cities,
  areas,
  nations,
  empty,
  answer,
  challenge,
  start,
  review,
  score,
  accuracy,
} from '../src/game'
import { validate, serialize, base } from '../src/storage'
import { fit, project, invert } from '../src/geo'

const mapped = new Map<number, Boundary>()
for (const region of areas.slice(1)) {
  const raw = gunzipSync(readFileSync('public/geo/limits/' + region + '.bin'))
  for (const [id, shape] of decodeLimits(Uint8Array.from(raw).buffer)) {
    assert.equal(byId[id].r, Number(region))
    assert.ok(!mapped.has(id))
    mapped.set(id, shape)
  }
}

test('Only exact duplicates in the playable set receive the minimum qualifier', () => {
  for (const area of [...areas, ...nations])
    for (const level of [1, 2, 3]) {
      const pool = group(area, level)
      assert.equal(new Set(pool.map((c) => cityLabel(c, pool))).size, pool.length)
      for (const c of pool) {
        if (!pool.some((other) => other.id !== c.id && c.name === other.name))
          assert.equal(cityLabel(c, pool), c.name)
      }
    }
  for (const name of ['Basseterre', 'Basse-Terre', 'Georgetown', 'San José', 'San Jose']) {
    assert.equal(cityLabel(cities.find((c) => c.name === name)!, cities), name)
  }
  assert.equal(cityLabel(byId[4975802], cities), 'Portland, ME')
  assert.equal(cityLabel(byId[2643743], cities), 'London, United Kingdom')
  assert.equal(cityLabel(byId[2643743], group('4', 3)), 'London')
})

test('Every shipped boundary covers its GeoNames point and includes its edge at different scales', () => {
  assert.equal(mapped.size, 1522)
  for (const c of group('1', 3)) if (['US', 'CA'].includes(c.cc)) assert.ok(mapped.has(c.id), c.name)
  for (const [id, shape] of mapped) {
    const c = byId[id]
    assert.ok(covers(shape, c), c.name)
    const ring = shape.rings[0]
    assert.ok(covers(shape, { lon: (ring[0] + ring[2]) / 2e7, lat: (ring[1] + ring[3]) / 2e7 }), c.name)
    for (const [w, h, zoom] of [
      [390, 844, 1],
      [1440, 820, 20],
      [1920, 1000, 90],
    ]) {
      const view = fit([], w, h, true)
      view.k *= zoom
      assert.ok(covers(shape, invert(project(c, view, w), view)), c.name)
    }
  }
})

test('Pinpoint respects holes, edges, separate islands and points outside the polygon', () => {
  // Synthetic geometry exercises the predicate independently of geographic data.
  const box = (a: number, b: number) => Int32Array.from([a, a, a, b, b, b, b, a, a, a], (v) => v * 1e7)
  const shape = { id: 0, rings: [box(1, 5), box(2, 3), box(7, 8)] }
  for (const [lon, lat] of [
    [1, 1],
    [4, 4],
    [2, 2.5],
    [7.5, 7.5],
  ])
    assert.ok(covers(shape, { lon, lat }))
  for (const [lon, lat] of [
    [2.5, 2.5],
    [6, 6],
    [4, 7],
    [5.00001, 4],
  ])
    assert.ok(!covers(shape, { lon, lat }))
})

test('A distant pin in Ottawa is a bullseye including on resume, outside pins keep distance scoring', () => {
  const s = empty()
  const cfg = challenge({ area: 'CA', mode: 4, level: 1 }, s, 9, 1)
  const r = start(cfg, s)
  const boundary = mapped.get(6094817)!
  // Interior test point from the Overture Ottawa polygon, inset by 0.05 degrees.
  const pin = { lon: -76.26899183, lat: 45.40597391 }
  assert.equal(r.ids[0], boundary.id)
  const pending = answer(r, s, pin, 100, boundary).round
  assert.ok(pending.pending!.km! > 25)
  assert.equal(pending.pending!.bullseye, true)
  const saved = validate(serialize({ ...base, config: cfg, round: pending }))
  const result = answer(saved.round!, s, 'next', 100)
  assert.equal(score(result.round), 1000)
  assert.equal(accuracy(result.round), 100)
  assert.deepEqual(review(result.stats, cfg, 10), [])
  for (const other of [
    answer(r, s, pin, 100),
    answer(r, s, pin, 100, mapped.get(6167865)),
    answer(r, s, byId[6167865], 100, boundary),
  ]) {
    assert.equal(other.round.pending!.misses, 1)
    assert.ok(other.round.pending!.points! < 1000)
  }
})
