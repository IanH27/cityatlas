import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  countries,
  cities,
  areas,
  nations,
  byId,
  group,
  empty,
  order,
  challenge,
  start,
  answer,
  km,
  points,
  accuracy,
  record,
  target,
  mastered,
  totalMastered,
  review,
  complete,
  fromLink,
  toLink,
  version,
  blankCity,
  type Stats,
  type Challenge,
} from '../src/game'
import { base, serialize, validate } from '../src/storage'
import { fit, invert, project, hit, wrap } from '../src/geo'
const config = { area: '1', level: 1, mode: 0 }
const url = 'https://player.github.io/cityatlas/'
function play(c: Challenge, s = empty()) {
  let r = start(c, s)
  for (const id of r.ids) {
    assert.equal(id, target(r).id)
    const at = (r.answers.length + 1) * 800
    if (c.mode === 4) r = answer(r, s, byId[id], at).round
    ;({ round: r, stats: s } = answer(r, s, c.mode === 4 ? 'next' : id, at))
  }
  assert.ok(complete(r))
  assert.equal(accuracy(r), 100)
  return { r, s }
}
test('Catalogue IDs, territory coverage, cumulative levels, exact set union and deterministic order', () => {
  assert.equal(Object.keys(countries).length, 250)
  assert.equal(nations.length, 243)
  assert.equal(new Set(cities.map((x) => x.id)).size, cities.length)
  assert.equal(new Set(cities.map((x) => x.label || x.name)).size, cities.length)
  for (const a of [...areas, ...nations]) {
    let prev: number[] = []
    for (const level of [1, 2, 3]) {
      const c = challenge({ area: a, level, mode: 0 }, empty(), 230420)
      const ids = order(c)
      assert.equal(ids.length, new Set(ids).size)
      assert.equal(ids.length, group(a, level).length)
      assert.ok(ids.length > 0 && prev.every((i) => ids.includes(i)))
      const link = new URL(toLink(c, url))
      assert.equal(link.pathname, '/cityatlas/')
      assert.deepEqual(order(fromLink(link.hash)!), ids)
      prev = ids
    }
  }
  const sorted = (v: number[]) => v.sort((a, b) => a - b)
  for (const level of [1, 2, 3]) {
    assert.deepEqual(
      sorted(areas.slice(1).flatMap((a) => group(a, level).map((c) => c.id))),
      group('0', level).map((c) => c.id),
    )
  }
  assert.deepEqual(
    sorted(nations.flatMap((a) => group(a, 3).map((c) => c.id))),
    cities.map((c) => c.id),
  )
})
for (const area of areas)
  test('Full rounds and replay in ' + area + ' all difficulties and modes', () => {
    for (const level of [1, 2, 3]) {
      const s: Stats = empty()
      for (const x of group(area, level).slice(0, 10))
        s.learn[x.id] = { ...blankCity(), needs: true, misses: 1 }
      for (const mode of [0, 1, 2, 3, 4]) {
        const c = challenge({ area, mode, level }, s, 123)
        const result = play(c, s)
        assert.deepEqual(order(fromLink(new URL(toLink(c, url)).hash)!), result.r.ids)
        const b = record(result.s, c)
        if (mode < 3) assert.equal(b.perfect, c.count * 800)
        if (mode === 1) assert.equal(b.fastest, b.perfect)
        if (mode === 3) assert.equal(b.reviewBest, 100)
        if (mode === 4) assert.equal(b.pinBest, 100)
      }
    }
  })
test('Three misses, review persistence, mastery failure and cross-level progress', () => {
  let stats = empty()
  const c = challenge(config, stats, 128)
  let round = start(c, stats)
  const [x, y] = round.ids
  for (let i = 1; i <= 3; i++) {
    ;({ round, stats } = answer(round, stats, y, 100 * i))
    assert.equal(round.errors.length, i)
    assert.equal(target(round).id, x)
  }
  ;({ round, stats } = answer(round, stats, x, 500))
  assert.equal(accuracy(round), 0)
  assert.deepEqual(review(stats, c, 123), [x])
  const save = { ...base, round, stats }
  assert.deepEqual(validate(serialize(save)), JSON.parse(JSON.stringify(save)))
  const reviewRound = play(challenge({ ...config, mode: 3 }, stats), stats)
  assert.deepEqual(review(reviewRound.s, c, 123), [])
  const mastery = answer(start({ ...c, mode: 2 }, stats), stats, y, 100)
  assert.ok(mastery.round.end && !complete(mastery.round))
  stats = reviewRound.s
  for (const level of [2, 3]) stats = play(challenge({ ...config, level }, stats), stats).s
  assert.equal(totalMastered(stats, cities), 1)
  assert.ok(mastered(stats, x))
  assert.equal(record(stats, config).rounds, 0)
  assert.equal(record(stats, { ...config, level: 2 }).rounds, 1)
})
test('Challenges reject stale datasets, duplicate reviews, invalid values and corrupted saves', () => {
  const c = challenge(config, empty(), 12345, 5)
  const link = new URL(toLink(c, url))
  assert.throws(() => fromLink(link.hash.replace(version, 'wrong')))
  assert.throws(() => fromLink(link.hash.replace('count=5', 'count=888888')))
  assert.throws(() => fromLink(link.hash.replace('seed=12345', 'seed=-1')))
  assert.throws(() => start({ ...c, mode: 3, list: Array(5).fill(cities[0].id) }, empty()))
  assert.throws(() => validate(serialize({ ...base, config: { ...config, area: '__proto__' } })))
  assert.throws(() => validate('{}'))
  assert.notDeepEqual(order(c), order({ ...c, seed: 1 }))
})
test('Projection and inverse for every point at desktop and phone sizes across zoom scales', () => {
  for (const [w, h] of [
    [1440, 820],
    [1920, 1000],
    [390, 745],
    [360, 575],
    [1024, 670],
  ]) {
    for (const area of [...areas, ...nations]) {
      for (const level of [1, 2, 3]) {
        const set = group(area, level)
        const view = fit(set, w, h, area === '0', w < 650 ? 38 : 68)
        for (const c of set) {
          const [x, y] = project(c, view, w)
          assert.ok(
            x >= 0 && x <= w && y >= 0 && y <= h,
            c.name + ' ' + area + ' ' + w + ' ' + x + ' ' + y,
          )
          for (const factor of [1, 1.125, 1.5, 2, 4, 8, 16, 64, 128, 512, 2048]) {
            const v = { ...view, k: view.k * factor }
            assert.ok(km(invert(project(c, v, w), v), c) < 1e-6)
          }
        }
      }
    }
  }
  assert.equal(wrap(181), -179)
  const across = fit(
    [
      { lat: 0, lon: 179 },
      { lat: 0, lon: -179 },
    ],
    900,
    700,
  )
  assert.ok(across.k > 20)
  assert.ok(Math.abs(km({ lat: 0, lon: 179 }, { lat: 0, lon: -179 }) - 222.39) < 0.01)
  assert.deepEqual([0, 250, 500].map(points), [1000, 368, 135])
})
test('Ambiguous clicks only zoom. Every city is selectable when magnified', () => {
  for (const a of ['5', '13', '0']) {
    const list = group(a, 3)
    const v = fit(list, 1440, 820, a === '0')
    const dots = list.map((c) => {
      const [x, y] = project(c, v, 1440)
      return { x, y, id: c.id }
    })
    let dense = 0
    for (const d of dots) {
      const selected = hit(dots, [d.x, d.y], 20)
      if (selected === 'zoom') dense++
      else assert.equal(selected, d.id)
      const c = byId[d.id]
      for (const other of list) {
        if (other.id === c.id) continue
        if (Math.abs(other.lat - c.lat) > 0.02) continue
        assert.ok(
          Math.hypot(wrap(other.lon - c.lon), other.lat - c.lat) * 2200 > 20,
          c.name + ' and ' + other.name,
        )
      }
    }
    assert.ok(dense > 0)
  }
})
