import { covers, type Boundary } from './limits'
import data from './data.json' with { type: 'json' }

export type Point = { lon: number; lat: number }
export type City = Point & {
  id: number
  name: string
  label?: string
  pop: number
  cc: string
  r: number
  t: number
  ct: number
}
export const cities: City[] = data.cities,
  countries: Record<string, string> = data.countries
export const { regions, version } = data
export const byId: Record<number, City> = Object.fromEntries(cities.map((c) => [c.id, c]))
export const areas = regions.map((_, i) => String(i))
export const nations = Object.keys(countries)
  .filter((cc) => cities.some((c) => c.cc === cc))
  .sort((a, b) => countries[a].localeCompare(countries[b], 'en'))
export const areaName = (id: string) => countries[id] || regions[Number(id)]
export const levels = ['Easy', 'Medium', 'Hard']
export const modes = ['Practice', 'Timed', 'Mastery', 'Review mistakes', 'Pinpoint'] as const
export const tips = [
  'Find every city at your own pace.',
  'Race the clock and beat your best time.',
  'One wrong answer ends your streak.',
  'Revisit missed cities, most frequent first.',
  'Drop a pin as close as you can to each city.',
]
export type Config = { area: string; level: number; mode: number }
export type Challenge = Config & { seed: number; count: number; list?: number[] }
export type RecordBook = {
  rounds: number
  best: number
  fastest: number
  perfect: number
  streak: number
  pinBest: number
  pinRounds: number
  reviewRounds: number
  reviewBest: number
  reviewLast: number
  reviewPrevious: number
}
export type Learn = { seen: number; pins: number; first: number; misses: number; needs: boolean }
export type Stats = { books: Record<string, RecordBook>; learn: Record<number, Learn> }
export type Answer = {
  id: number
  misses: number
  guess?: Point
  km?: number
  points?: number
  bullseye?: boolean
}
export type Round = {
  config: Challenge
  ids: number[]
  answers: Answer[]
  errors: number[]
  elapsed: number
  streak: number
  longest: number
  newMasters: number[]
  end: boolean
  pending?: Answer
  previous: RecordBook
}
export const empty = (): Stats => ({ books: {}, learn: {} })
export const blankRecord = (): RecordBook => ({
  rounds: 0,
  best: 0,
  fastest: 0,
  perfect: 0,
  streak: 0,
  pinBest: 0,
  pinRounds: 0,
  reviewRounds: 0,
  reviewBest: 0,
  reviewLast: 0,
  reviewPrevious: 0,
})
export const blankCity = (): Learn => ({ seen: 0, pins: 0, first: 0, misses: 0, needs: false })
export const bookKey = (c: Config) => c.area + '-' + c.level
export const record = (s: Stats, c: Config) => s.books[bookKey(c)] || blankRecord()
export const mastered = (s: Stats, id: number) => (s.learn[id]?.first || 0) >= 3
export const totalMastered = (s: Stats, set: City[]) =>
  set.reduce((n, c) => n + Number(mastered(s, c.id)), 0)
export const clock = (ms: number) =>
  [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60].map((n) => String(n).padStart(2, '0')).join(':')
export const precise = (ms: number) => clock(ms) + '.' + Math.floor((ms % 1000) / 100)
export const percent = (v: number, n: number) =>
  n ? Math.min(v < n ? 99 : 100, Math.round((v * 100) / n)) : 0
export const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const cache = new Map<string, City[]>()
export function group(area: string, level: number) {
  const key = area + '-' + level
  if (!cache.has(key))
    cache.set(
      key,
      cities.filter((c) =>
        countries[area]
          ? c.cc === area && c.ct <= level
          : (area === '0' || +area === c.r) && c.t <= level,
      ),
    )
  return cache.get(key)!
}
// Only add location hints when the displayed name is ambiguous in this playable set.
export function cityLabel(city: City, pool: City[]) {
  if (!city.label) return city.name
  const matches = pool.filter((other) => other.id !== city.id && other.name === city.name)
  if (!matches.length) return city.name
  if (!matches.some((other) => other.cc === city.cc)) return city.name + ', ' + countries[city.cc]
  // A state/province is sufficient for same-country namesakes.
  return city.label.slice(0, -(countries[city.cc].length + 2))
}
// Stable Mulberry32 and Fisher-Yates over records sorted by numerical GeoNames ID.
export function shuffled<T>(values: T[], s: number) {
  const v = values.slice()
  for (let i = v.length - 1; i > 0; i--) {
    s = (s + 0x6d2b79f5) | 0
    let x = Math.imul(s ^ (s >>> 15), 1 | s)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    const j = Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * (i + 1))
    ;[v[i], v[j]] = [v[j], v[i]]
  }
  return v
}
export function review(s: Stats, c: Config, random: number) {
  return shuffled(
    group(c.area, c.level).filter((x) => s.learn[x.id]?.needs),
    random,
  )
    .sort((a, b) => s.learn[b.id].misses - s.learn[a.id].misses)
    .map((x) => x.id)
}
export function challenge(c: Config, s: Stats, random = seed(), limit = Infinity): Challenge {
  const list = c.mode === 3 ? review(s, c, random).slice(0, limit) : undefined
  return {
    area: c.area,
    level: c.level,
    mode: c.mode,
    seed: random,
    count: Math.min(limit, list?.length ?? group(c.area, c.level).length),
    list,
  }
}
export function order(c: Challenge) {
  return (
    c.list ||
    shuffled(
      group(c.area, c.level).map((x) => x.id),
      c.seed,
    ).slice(0, c.count)
  )
}
export function checkConfig(c: Config) {
  return (
    !!c &&
    [...areas, ...nations].includes(c.area) &&
    [1, 2, 3].includes(c.level) &&
    Number.isInteger(c.mode) &&
    !!modes[c.mode]
  )
}
export function valid(c: Challenge) {
  if (!checkConfig(c) || !Number.isInteger(c.seed) || c.seed < 0 || c.seed > 0xffffffff) return false
  const all = group(c.area, c.level)
  if (!Number.isInteger(c.count) || c.count < 1 || c.count > all.length) return false
  if (c.mode !== 3) return c.list === undefined
  const allowed = new Set(all.map((a) => a.id))
  return (
    Array.isArray(c.list) &&
    c.list.length === c.count &&
    new Set(c.list).size === c.count &&
    c.list.every((id) => allowed.has(id))
  )
}
export function toLink(c: Challenge, base = location.href) {
  const url = new URL(base)
  url.search = ''
  const q = new URLSearchParams({
    region: c.area,
    difficulty: levels[c.level - 1],
    mode: modes[c.mode],
    count: String(c.count),
    v: version,
    seed: String(c.seed),
  })
  if (c.list) q.set('cities', c.list.map((id) => cities.indexOf(byId[id]).toString(36)).join('.'))
  url.hash = 'play?' + q
  return url.href
}
export function fromLink(hash: string): Challenge | undefined {
  if (!hash.startsWith('#play?')) return
  const q = new URLSearchParams(hash.slice(6))
  if (q.get('v') !== version)
    throw Error('This challenge uses a different city dataset. Ask for a new link.')
  const c: Challenge = {
    area: q.get('region') || '',
    level: levels.indexOf(q.get('difficulty')!) + 1,
    mode: modes.findIndex((m) => m === q.get('mode')),
    count: Number(q.get('count')),
    seed: Number(q.get('seed')),
    list: q
      .get('cities')
      ?.split('.')
      .map((x) => cities[parseInt(x, 36)]?.id),
  }
  if (!/^\d+$/.test(q.get('seed') || '') || !valid(c))
    throw Error('This challenge link is incomplete or invalid.')
  return c
}
export function start(c: Challenge, s: Stats): Round {
  if (!valid(c)) throw Error('Choose a set with at least one city.')
  return {
    config: c,
    ids: order(c),
    answers: [],
    errors: [],
    streak: 0,
    longest: 0,
    elapsed: 0,
    newMasters: [],
    end: false,
    previous: record(s, c),
  }
}
export const target = (r: Round) => byId[r.ids[r.answers.length]]
export function km(a: Point, b: Point) {
  const d = Math.PI / 180
  return (
    12742.0176 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((a.lat - b.lat) * d) / 2) ** 2 +
            Math.cos(a.lat * d) * Math.cos(b.lat * d) * Math.sin(((a.lon - b.lon) * d) / 2) ** 2,
        ),
      ),
    )
  )
}
export const points = (distance: number) => Math.round(1000 * Math.exp(-distance / 250))
export const formatDistance = (d: number, miles: boolean) =>
  (d * (miles ? 0.621371192 : 1)).toLocaleString('en', { maximumFractionDigits: d < 10 ? 1 : 0 }) +
  (miles ? ' mi' : ' km')
export const wrong = (r: Round) => r.answers.filter((a) => a.misses > 0)
export const mistakes = (r: Round) => r.errors.length + r.answers.reduce((n, a) => n + a.misses, 0)
export const score = (r: Round) => r.answers.reduce((n, a) => n + (a.points || 0), 0)
export const accuracy = (r: Round) =>
  r.config.mode === 4
    ? percent(score(r), r.answers.length * 1000)
    : percent(r.answers.length - wrong(r).length, r.answers.length + Number(!!r.errors.length))
export const complete = (r: Round) => r.end && !(r.config.mode === 2 && wrong(r).length)
export function answer(
  round: Round,
  stats: Stats,
  input: number | Point | 'next',
  elapsed: number,
  boundary?: Boundary,
) {
  if (round.end || !!round.pending !== (input === 'next')) return { round, stats }
  const r = { ...round, elapsed }
  const c = target(r),
    id = c.id,
    mode = r.config.mode
  const s = { ...stats, books: { ...stats.books } }
  const b = { ...record(s, r.config) }
  s.books[bookKey(r.config)] = b
  const learn = { ...(s.learn[id] || blankCity()) }
  if (mode === 4) {
    if (input !== 'next') {
      if (typeof input === 'number') return { round, stats }
      const d = km(input, c)
      const bullseye = d < 1e-6 || (boundary?.id === id && covers(boundary, input))
      r.pending = {
        id,
        km: d,
        bullseye,
        points: bullseye ? 1000 : points(d),
        guess: input,
        misses: Number(!bullseye && d > 25),
      }
      return { round: r, stats }
    }
    r.answers = r.answers.concat(r.pending!)
    delete r.pending
    learn.pins++
    if (r.answers.at(-1)!.misses) {
      learn.needs = true
      learn.misses++
    }
  } else {
    if (typeof input !== 'number' || !r.ids.includes(input) || r.answers.some((a) => a.id === input))
      return { round, stats }
    if (!r.errors.length) learn.seen++
    if (input !== id) {
      if (!r.errors.length) learn.misses++
      learn.needs = true
      r.errors = [...r.errors, input]
      r.streak = 0
      s.learn = { ...s.learn, [id]: learn }
      if (mode !== 2) return { round: r, stats: s }
    }
    if (!r.errors.length) {
      learn.first++
      if (learn.first === 3) r.newMasters = [...r.newMasters, id]
      learn.needs = false
      r.streak++
      r.longest = Math.max(r.longest, r.streak)
      b.streak = Math.max(b.streak, r.streak)
    }
    r.answers = r.answers.concat({ id, misses: r.errors.length })
    r.errors = []
  }
  s.learn = { ...s.learn, [id]: learn }
  r.end = r.answers.length === r.ids.length || (mode === 2 && input !== id)
  if (complete(r)) {
    const full = r.ids.length === group(r.config.area, r.config.level).length
    const pct = accuracy(r)
    if (mode === 3) {
      b.reviewPrevious = b.reviewLast
      b.reviewLast = pct
      b.reviewRounds++
      b.reviewBest = Math.max(b.reviewBest, pct)
    } else if (mode === 4) {
      b.pinRounds++
      if (full) b.pinBest = Math.max(b.pinBest, pct)
    } else if (full) {
      b.rounds++
      b.best = Math.max(b.best, pct)
      if (pct === 100) b.perfect = Math.min(b.perfect || Infinity, elapsed)
      if (mode === 1) b.fastest = Math.min(b.fastest || Infinity, elapsed)
    }
  }
  return { round: r, stats: s }
}
