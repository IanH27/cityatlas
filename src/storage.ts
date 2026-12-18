import {
  byId,
  empty,
  blankRecord,
  checkConfig,
  version,
  valid,
  order,
  areas,
  nations,
  type Round,
  type Config,
  type Stats,
} from './game'
export type Settings = { dark: boolean; miles: boolean; labels: boolean; sound: boolean }
export type Save = { settings: Settings; config: Config; stats: Stats; round?: Round }
export const key = 'cityatlas.1'
export const base: Save = {
  settings: { dark: false, miles: false, labels: true, sound: false },
  config: { area: '1', mode: 0, level: 1 },
  stats: empty(),
}
const int = (n: number) => Number.isSafeInteger(n) && n >= 0
export function validate(raw: string): Save {
  const obj = JSON.parse(raw)
  if (!obj || obj.dataset !== version || obj.format !== 1)
    throw Error('Use a CityAtlas export from this dataset version.')
  const { settings, config, stats, round: r } = obj as Save
  const fail = () => {
    throw Error('That save file is incomplete or damaged.')
  }
  if (
    !checkConfig(config) ||
    !settings ||
    !Object.values(settings).every((x) => typeof x === 'boolean') ||
    !Object.keys(base.settings).every((k) => Object.hasOwn(settings, k))
  )
    fail()
  if (
    !stats?.books ||
    !stats.learn ||
    Array.isArray(stats.books) ||
    Array.isArray(stats.learn) ||
    typeof stats.books !== 'object' ||
    typeof stats.learn !== 'object'
  )
    fail()
  for (const [id, row] of Object.entries(stats.learn)) {
    if (
      !Object.hasOwn(byId, id) ||
      ![row.seen, row.first, row.pins, row.misses].every(int) ||
      row.first > row.seen ||
      typeof row.needs !== 'boolean'
    )
      fail()
  }
  for (const [k, b] of Object.entries(stats.books)) {
    const parts = k.split('-')
    if (
      parts.length !== 2 ||
      ![...areas, ...nations].includes(parts[0]) ||
      !['1', '2', '3'].includes(parts[1])
    )
      fail()
    for (const field of Object.keys(blankRecord()) as (keyof typeof b)[]) {
      if (!int(b[field]) || (/best|last|previous/i.test(field) && b[field] > 100)) fail()
    }
  }
  if (r !== undefined) {
    if (
      !valid(r.config) ||
      JSON.stringify(order(r.config)) !== JSON.stringify(r.ids) ||
      typeof r.end !== 'boolean' ||
      !int(r.elapsed) ||
      !Array.isArray(r.answers) ||
      r.answers.length > r.ids.length ||
      (!r.end && r.answers.length === r.ids.length) ||
      !r.previous ||
      !Array.isArray(r.newMasters) ||
      !r.newMasters.every((i) => r.ids.includes(i)) ||
      ![r.streak, r.longest].every(int) ||
      !Array.isArray(r.errors) ||
      !r.errors.every((i) => r.ids.includes(i))
    )
      fail()
    const answers = r.pending ? [...r.answers, r.pending] : r.answers
    if (r.pending && (r.end || r.config.mode !== 4)) fail()
    answers.forEach((a, i) => {
      if (a.id !== r.ids[i] || !int(a.misses)) fail()
      if (
        r.config.mode === 4 &&
        (!a.guess ||
          !Number.isFinite(a.km) ||
          !int(a.points!) ||
          !Number.isFinite(a.guess.lon) ||
          !Number.isFinite(a.guess.lat))
      )
        fail()
    })
  }
  return { settings, config, stats, round: r }
}
export const serialize = (s: Save) => JSON.stringify({ ...s, format: 1, dataset: version })
export function load() {
  try {
    const txt = localStorage.getItem(key)
    return { save: txt ? validate(txt) : base, problem: '' }
  } catch {
    return { save: base, problem: 'Local progress unavailable. You can still play and export a backup.' }
  }
}
export function backup(s: Save) {
  const a = document.createElement('a')
  a.download = 'CityAtlas-' + new Date().toISOString().slice(0, 10) + '.json'
  a.href = URL.createObjectURL(new Blob([serialize(s)], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
