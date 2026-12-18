import { useState, useEffect, useRef, type ReactNode } from 'react'
import {
  X,
  Check,
  Search,
  Globe2,
  MapPin,
  ChevronDown,
  BookOpen,
  Timer,
  Flame,
  RotateCcw,
  LocateFixed,
  Copy,
  Share2,
  Play,
  Download,
  Upload,
  Moon,
  Sun,
  Volume2,
  Tags,
  Ruler,
  Medal,
  CheckCircle2,
  Trophy,
  Target,
  ArrowRight,
} from 'lucide-react'
import {
  type Challenge,
  type Config,
  type Stats,
  type Round,
  challenge,
  areas,
  nations,
  areaName,
  countries,
  levels,
  modes,
  tips,
  group,
  cityLabel,
  mastered,
  totalMastered,
  record,
  blankCity,
  percent,
  accuracy,
  precise,
  toLink,
  version,
  score,
  complete,
} from './game'
import { backup, validate, type Save, type Settings } from './storage'
import swatches from './swatches.json'
import { colors } from './earth'
export const icons = [BookOpen, Timer, Flame, RotateCcw, LocateFixed]
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={wide ? 'wide' : ''}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="dialogBody">
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
export function Levels({ level, onChange }: { level: number; onChange: (n: number) => void }) {
  return (
    <div className="segments">
      {levels.map((l, i) => (
        <button key={l} aria-pressed={i + 1 === level} onClick={() => onChange(i + 1)}>
          {l}
        </button>
      ))}
    </div>
  )
}
export function ModeList({ mode, change }: { mode: number; change: (mode: number) => void }) {
  return (
    <div className="modeList">
      {modes.map((m, i) => {
        const Icon = icons[i]
        return (
          <button key={m} aria-pressed={i === mode} onClick={() => change(i)}>
            <Icon />
            <span>
              {m}
              <small>{tips[i]}</small>
            </span>
            {i === mode && <Check />}
          </button>
        )
      })}
    </div>
  )
}
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export function Directory({
  config,
  stats,
  choose,
  compact = false,
}: {
  config: Config
  stats: Stats
  choose: (id: string) => void
  compact?: boolean
}) {
  const [country, setCountry] = useState(!!countries[config.area])
  const [search, setSearch] = useState('')
  const list = (
    country
      ? nations
      : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '0']
  ).filter(
    (id) =>
      norm(areaName(id)).includes(norm(search.trim())) ||
      (country && id.toLowerCase() === search.trim().toLowerCase()),
  )
  return (
    <section className={'directory' + (compact ? ' compact' : '')}>
      <div className="browse">
        <div className="tabs">
          {['Regions', 'Countries'].map((v, i) => (
            <button
              key={v}
              aria-pressed={country === !!i}
              onClick={() => {
                setCountry(!!i)
                setSearch('')
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <label className="search">
          <Search />
          <input
            type="search"
            value={search}
            placeholder={country ? 'Search countries' : 'Search regions'}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div className="tiles">
        {list.map((id) => {
          const set = group(id, config.level),
            n = totalMastered(stats, set),
            active = config.area === id
          const tint = colors[country ? set[0].r : +id]
          return (
            <button key={id} aria-pressed={active} className="regionTile" onClick={() => choose(id)}>
              <span className="silhouette" style={{ color: tint }}>
                {country ? (
                  <span className="iso">{id}</span>
                ) : id === '0' ? (
                  <Globe2 />
                ) : (
                  <svg viewBox="0 0 52 42" aria-hidden>
                    <path fill="currentColor" d={swatches[id as keyof typeof swatches]} />
                  </svg>
                )}
              </span>
              <span className="regionInfo">
                <strong>{areaName(id)}</strong>
                <span className="proportion">
                  <i>
                    <b style={{ width: percent(n, set.length) + '%' }} />
                  </i>
                  {n}/{set.length}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {!list.length && <p>No matches. Try another name.</p>}
    </section>
  )
}
export function AreaSelect({ value, onChange }: { value: string; onChange: (area: string) => void }) {
  return (
    <label className="field">
      <MapPin />
      <select aria-label="Statistics area" value={value} onChange={(e) => onChange(e.target.value)}>
        {[areas, nations].map((arr, i) => (
          <optgroup key={i} label={i ? 'Countries' : 'Regions'}>
            {arr.map((a) => (
              <option key={a} value={a}>
                {areaName(a)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown />
    </label>
  )
}
export function Badges({ s, c }: { s: Stats; c: Config }) {
  const b = record(s, c),
    set = group(c.area, 3)
  return (
    <div className="badges">
      {[CheckCircle2, Target, Trophy, Medal].map((Icon, i) => (
        <div
          key={i}
          className={
            [b.rounds > 0, b.best >= 90, b.best === 100, set.every((x) => mastered(s, x.id))][i]
              ? 'earned'
              : ''
          }
        >
          <Icon />
          {['First round', '90% accuracy', 'Perfect', 'Full mastery'][i]}
        </div>
      ))}
    </div>
  )
}
export function Statistics({ s, config }: { s: Stats; config: Config }) {
  const [c, set] = useState(config),
    [q, search] = useState('')
  const b = record(s, c),
    pool = group(c.area, c.level)
  const seen = pool.filter((x) => s.learn[x.id]).length
  const list = pool
    .filter((x) => norm(cityLabel(x, pool)).includes(norm(q)))
    .sort(
      (a, b) =>
        (s.learn[b.id]?.misses || 0) - (s.learn[a.id]?.misses || 0) || a.name.localeCompare(b.name),
    )
  return (
    <div className="statistics">
      <AreaSelect value={c.area} onChange={(area) => set({ ...c, area })} />
      <Levels level={c.level} onChange={(level) => set({ ...c, level })} />
      <div className="numbers">
        {[
          ['Best accuracy', b.rounds ? b.best + '%' : '—'],
          ['Fastest perfect', b.perfect ? precise(b.perfect) : '—'],
          ['Full rounds', b.rounds],
          ['Best streak', b.streak],
          ['Encountered', seen + '/' + pool.length],
          ['Mastered', totalMastered(s, pool) + '/' + pool.length],
          ['Best timed', b.fastest ? precise(b.fastest) : '—'],
          ['Best pinpoint', b.pinRounds ? b.pinBest + '%' : '—'],
          ['Reviews', b.reviewRounds],
        ].map(([k, v]) => (
          <div key={k}>
            <strong>{v}</strong>
            <small>{k}</small>
          </div>
        ))}
      </div>
      <Badges s={s} c={c} />
      {b.reviewRounds > 0 && (
        <p>
          Latest review {b.reviewLast}%{' '}
          {b.reviewRounds > 1 ? ' · Previously ' + b.reviewPrevious + '%' : ''}
        </p>
      )}
      <h3>City accuracy</h3>
      <small>
        Sorted by misses. Three first-try finds in separate rounds earn mastery. City history is shared
        across levels.
      </small>
      <label className="search">
        <Search />
        <input placeholder="Search cities" value={q} onChange={(e) => search(e.target.value)} />
      </label>
      <div className="cityList">
        <table>
          <thead>
            <tr>
              <th>City</th>
              <th>Missed</th>
              <th>First try</th>
              <th>Mastery</th>
            </tr>
          </thead>
          <tbody>
            {list.map((x) => {
              const a = s.learn[x.id] || blankCity()
              return (
                <tr key={x.id}>
                  <td>{cityLabel(x, pool)}</td>
                  <td>{a.misses}</td>
                  <td>{a.seen ? percent(a.first, a.seen) + '%' : '—'}</td>
                  <td>{a.first >= 3 ? <Medal /> : a.first + '/3'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
export function Preferences({
  save,
  change,
  restore,
}: {
  save: Save
  change: (p: Settings) => void
  restore: (s: Save) => void
}) {
  const s = save.settings
  const [incoming, ask] = useState<Save>(),
    [problem, report] = useState('')
  const input = useRef<HTMLInputElement>(null)
  function toggle(k: keyof Settings, name: string, icon: ReactNode) {
    return (
      <button className="setting" aria-pressed={s[k]} onClick={() => change({ ...s, [k]: !s[k] })}>
        {icon}
        {name}
        <span className="toggle" />
      </button>
    )
  }
  return (
    <div className="prefs">
      {toggle('dark', 'Dark mode', s.dark ? <Moon /> : <Sun />)}
      {toggle('labels', 'Label solved cities', <Tags />)}
      {toggle('sound', 'Answer sounds', <Volume2 />)}
      {toggle('miles', 'Use miles in Pinpoint', <Ruler />)}
      <h3>Your progress</h3>
      <p>Saved in this browser. Export a copy before switching devices or clearing site data.</p>
      <div className="actions">
        <button className="secondary" onClick={() => backup(save)}>
          <Download />
          Export
        </button>
        <button className="secondary" onClick={() => input.current?.click()}>
          <Upload />
          Import
        </button>
      </div>
      <input
        type="file"
        hidden
        ref={input}
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try {
            if (f.size > 6000000) throw Error()
            ask(validate(await f.text()))
            report('')
          } catch {
            report('Choose a valid CityAtlas backup for this dataset.')
          }
        }}
      />
      {problem && <p role="alert">{problem}</p>}
      {incoming && (
        <>
          <p>Replace local settings, current round and progress with this backup?</p>
          <div className="actions">
            <button onClick={() => ask(undefined)}>Cancel</button>
            <button className="primary" onClick={() => restore(incoming)}>
              Restore backup
            </button>
          </div>
        </>
      )}
      <details>
        <summary>How to play</summary>
        <p>
          Click a blue dot. A wrong guess reveals its name. After three misses, the gold ring marks your
          target. If dots overlap, click to zoom in without penalty.
        </p>
        <p>
          Scroll or pinch to zoom. Drag to pan. Double-click or double-tap to zoom. Keyboard shortcuts
          include +, −, 0 and the arrow keys.
        </p>
        <p>
          Accuracy is the share found on the first try. Full-length rounds count for records. Find a city
          first try three times to master it. One clean answer clears it from review.
        </p>
        <p>
          In Pinpoint, land inside the mapped city limits for a 1,000-point bullseye. The green outline
          appears after your guess. Outside the outline or where no boundary is available, points
          decrease with distance from the center. Miss by more than 25 km and the city goes into review.
          Pins do not earn marker mastery.
        </p>
      </details>
      <details>
        <summary>Map & data credits</summary>
        <p>
          City positions and populations from{' '}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>{' '}
          under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Selected and
          adapted by CityAtlas. Map data from{' '}
          <a href="https://www.naturalearthdata.com/">Natural Earth</a> 1:10m, public domain. Reference
          checks with Wikidata (CC0). Detailed shoreline cells from Wessel and Smith, University of
          Hawaiʻi and NOAA, GSHHG 2.3.7.{' '}
          <a href="./credits/shoreline.txt" target="_blank" rel="noreferrer">
            Sources and licenses
          </a>
          .
        </p>
        <p>
          Pinpoint boundaries © OpenStreetMap contributors and Overture Maps Foundation.{' '}
          <a href="./credits/limits.txt" target="_blank" rel="noreferrer">
            Data sources and ODbL license
          </a>
        </p>
        <small>
          Dataset {version}. Generalized coastlines and boundaries may differ from city reference points.
        </small>
      </details>
    </div>
  )
}
export function Share({
  preset,
  result,
  stats,
  play,
  received,
}: {
  preset: Challenge
  result?: Round
  stats: Stats
  play: (c: Challenge) => void
  received?: boolean
}) {
  const [count, setCount] = useState(preset.count)
  const [copied, setCopied] = useState(false)
  const c = count === preset.count ? preset : challenge(preset, stats, preset.seed, count)
  const link = toLink(c),
    heading = areaName(c.area) + ' · ' + levels[c.level - 1] + ' · ' + modes[c.mode]
  const summary = result
    ? (complete(result)
        ? 'I scored ' +
          accuracy(result) +
          '% in ' +
          precise(result.elapsed) +
          (c.mode === 4 ? ' (' + score(result) + ' pts)' : '')
        : 'My streak was ' + result.longest) + ' on CityAtlas. '
    : ''
  const text =
    summary + heading + ' · ' + count + ' ' + (count === 1 ? 'city' : 'cities') + '. Can you beat me?'
  const field = useRef<HTMLTextAreaElement>(null)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result ? text + '\n' + link : link)
      setCopied(true)
    } catch {
      field.current?.focus()
      field.current?.select()
    }
  }
  const native = async () => {
    if (!navigator.share) return copy()
    try {
      await navigator.share({ title: 'CityAtlas', text, url: link })
    } catch (err) {
      if ((err as Error).name !== 'AbortError') await copy()
    }
  }
  return (
    <div className="share">
      <h3>{heading}</h3>
      {!result && !received ? (
        <label className="field">
          Questions
          <select
            aria-label="Questions"
            value={count}
            onChange={(e) => {
              setCopied(false)
              setCount(+e.target.value)
            }}
          >
            {[...new Set([5, 10, 20, 50, 100, preset.count])]
              .filter((n) => n <= preset.count)
              .map((n) => (
                <option key={n} value={n}>
                  {n}
                  {n === preset.count ? ' · All cities' : ''}
                </option>
              ))}
          </select>
          <ChevronDown />
        </label>
      ) : (
        <p>
          {count} {count === 1 ? 'city' : 'cities'} ·{' '}
          {result ? accuracy(result) + '% · ' + precise(result.elapsed) : tips[c.mode]}
        </p>
      )}
      {!received && (
        <>
          <p>Everyone gets the same cities in the same order.</p>
          <textarea
            ref={field}
            readOnly
            onClick={(e) => e.currentTarget.select()}
            value={result ? text + '\n' + link : link}
          />
          <div className="actions">
            <button className="secondary" onClick={copy}>
              {copied ? <Check /> : <Copy />}
              {copied ? 'Copied' : result ? 'Copy results' : 'Copy link'}
            </button>
            <button className="secondary" onClick={native}>
              <Share2 />
              Share
            </button>
          </div>
        </>
      )}
      {!result && (
        <button className="primary" onClick={() => play(c)}>
          {received ? <Play /> : <ArrowRight />}Play challenge
        </button>
      )}
      {result && (
        <button className="primary" onClick={() => play(c)}>
          Replay challenge
        </button>
      )}
    </div>
  )
}
