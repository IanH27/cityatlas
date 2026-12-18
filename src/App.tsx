import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Play,
  ChartNoAxesColumn,
  Settings,
  Sun,
  Moon,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  Timer,
  MapPin,
  Target,
  Share2,
  RotateCcw,
  Globe2,
  Flame,
  ChevronRight,
  BookOpen,
  Home,
  Medal,
  CheckCircle2,
  Compass,
} from 'lucide-react'
import {
  type Round,
  type Config,
  type Challenge,
  type Point,
  levels,
  modes,
  tips,
  cities,
  byId,
  countries,
  group,
  cityLabel,
  areaName,
  challenge,
  fromLink,
  start,
  answer,
  target,
  clock,
  precise,
  accuracy,
  percent,
  formatDistance,
  complete,
  score,
  mistakes,
  wrong,
  totalMastered,
  review,
  seed,
} from './game'
import { key, serialize, load, type Save } from './storage'
import {
  Directory,
  Modal,
  Statistics,
  Preferences,
  Levels,
  icons,
  ModeList,
  Share,
  Badges,
} from './Controls'
import Atlas from './Atlas'
import { useLimits } from './useLimits'

const init = load()
let audio: AudioContext | undefined
function sound(good: boolean) {
  try {
    audio ??= new AudioContext()
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime
    osc.frequency.value = good ? 587 : 235
    osc.frequency.exponentialRampToValueAtTime(good ? 880 : 180, t + 0.085)
    gain.gain.setValueAtTime(0.04, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17)
    osc.connect(gain).connect(audio.destination)
    osc.start()
    osc.stop(t + 0.18)
  } catch {
    /* Audio may be disabled. */
  }
}
function Stopwatch({ elapsed, active, since }: { elapsed: number; active: boolean; since: number }) {
  const [, refresh] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => refresh((n) => n + 1), 200)
    return () => clearInterval(id)
  }, [active])
  return <>{clock(active ? elapsed + Math.max(0, Date.now() - since) : elapsed)}</>
}
type Panel = 'statistics' | 'settings' | 'region' | 'mode' | 'share' | 'invitation' | 'replace' | ''
const descriptor = (c: Config) => areaName(c.area) + ' · ' + levels[c.level - 1]
const plain = (c: Config) => ({ area: c.area, mode: c.mode, level: c.level })
export default function App() {
  const [save, set] = useState<Save>(init.save),
    { config: c, settings: p, round: r, stats: s } = save
  const [page, navigate] = useState<'home' | 'round' | 'result'>('home')
  const [panel, modal] = useState<Panel>('')
  const [proposal, propose] = useState<Challenge>()
  const [feedback, flash] = useState<{ id: number; good: boolean }>()
  const [notice, warn] = useState(init.problem)
  const [visible, visibility] = useState(!document.hidden)
  const since = useRef(Date.now()),
    timeout = useRef(0),
    protectedSave = useRef(!!init.problem)
  const targetCity = r && !r.end ? target(r) : undefined
  const resp = r?.pending
  const pin = r?.config.mode === 4
  const limits = useLimits(pin && page === 'round' ? targetCity : undefined)
  const loading = typeof limits === 'string'
  const active = page === 'round' && visible && !panel && !resp && !loading
  useEffect(() => {
    if (pin && !loading) since.current = Date.now()
  }, [pin, loading])
  const stamp = () => Math.max(0, Date.now() - since.current)
  useEffect(() => {
    document.documentElement.dataset.theme = p.dark ? 'dark' : 'light'
  }, [p.dark])
  useEffect(() => {
    if (protectedSave.current) return
    try {
      localStorage.setItem(key, serialize(save))
    } catch {
      warn('Unable to save locally. Export progress in Settings.')
    }
  }, [save])
  useEffect(() => {
    function hash() {
      try {
        const link = fromLink(location.hash)
        if (link) {
          propose(link)
          modal('invitation')
        }
      } catch (err) {
        warn((err as Error).message)
      }
      if (location.hash.startsWith('#play?'))
        history.replaceState(null, '', location.pathname + location.search)
    }
    hash()
    window.addEventListener('hashchange', hash)
    return () => window.removeEventListener('hashchange', hash)
  }, [])
  useEffect(() => {
    const change = () => {
      if (document.hidden && active && r) {
        const next = { ...save, round: { ...r, elapsed: r.elapsed + stamp() } }
        set(next)
        try {
          if (!protectedSave.current) localStorage.setItem(key, serialize(next))
        } catch {
          /* handled by effect */
        }
      }
      since.current = Date.now()
      visibility(!document.hidden)
    }
    const leave = () => {
      if (!active || !r || protectedSave.current) return
      try {
        localStorage.setItem(key, serialize({ ...save, round: { ...r, elapsed: r.elapsed + stamp() } }))
      } catch {
        /* last answer is still stored */
      }
    }
    document.addEventListener('visibilitychange', change)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('visibilitychange', change)
      window.removeEventListener('pagehide', leave)
    }
  }, [active, save, r])
  const setConfig = (change: Partial<Config>) => set({ ...save, config: { ...c, ...change } })
  const close = () => {
    since.current = Date.now()
    modal('')
  }
  function pause() {
    if (r && active) set({ ...save, round: { ...r, elapsed: r.elapsed + stamp() } })
    since.current = Date.now()
  }
  function home(pick = false) {
    pause()
    navigate('home')
    flash(undefined)
    modal(pick ? 'region' : '')
    window.scrollTo(0, 0)
  }
  function launch(cfg: Challenge, confirmed = false) {
    if (r && !r.end && !confirmed) {
      propose(cfg)
      modal('replace')
      return
    }
    const next = start(cfg, s)
    set({ ...save, config: plain(cfg), round: next })
    close()
    navigate('round')
    flash(undefined)
    window.scrollTo(0, 0)
  }
  const begin = (cfg: Config) => launch(challenge(cfg, s))
  const citiesInRound = useMemo(() => r?.ids.map((id) => byId[id]) || [], [r?.ids])
  function guess(input: Point | number | 'next') {
    if (!r || panel || page !== 'round') return
    if (typeof limits === 'string') return
    const { round, stats } = answer(r, s, input, r.elapsed + (active ? stamp() : 0), limits)
    if (round === r) return
    since.current = Date.now()
    set({ ...save, round, stats })
    clearTimeout(timeout.current)
    if (typeof input === 'number') {
      const good = input === target(r).id
      if (p.sound) sound(good)
      flash({ id: input, good })
      timeout.current = window.setTimeout(() => flash(undefined), good ? 380 : 980)
    }
    if (round.end) {
      navigate('result')
      flash(undefined)
    }
  }
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (
        !panel &&
        page === 'round' &&
        r?.pending &&
        e.key === 'Enter' &&
        !(e.target instanceof HTMLButtonElement)
      )
        guess('next')
      if (!panel && e.key === 'Escape' && page !== 'home') home()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  const total = totalMastered(s, cities)
  const mastery = percent(total, cities.length)
  const settings = (
    <button
      className="icon"
      aria-label="Settings"
      title="Settings"
      onClick={() => {
        pause()
        modal('settings')
      }}
    >
      <Settings />
    </button>
  )
  const choose = (area: string) => {
    setConfig({ area })
    close()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const setCities = group(c.area, c.level)
  const local = totalMastered(s, setCities)
  const count = c.mode === 3 ? review(s, c, 0).length : setCities.length
  const Mode = icons[c.mode]
  const isResult = page === 'result'
  function share() {
    propose(isResult && r ? r.config : challenge(c, s))
    modal('share')
  }
  return (
    <>
      {notice && (
        <button className="warning" onClick={() => warn('')}>
          {notice} ×
        </button>
      )}
      {page === 'home' && (
        <>
          <nav className="navbar">
            <div className="wrap bar">
              <div className="brand">
                <img src="./logo.svg" alt="" />
                CityAtlas
              </div>
              <div className="navigation">
                <button className="current" onClick={() => window.scrollTo(0, 0)}>
                  <Compass />
                  Play
                </button>
                <button aria-label="Statistics" onClick={() => modal('statistics')}>
                  <ChartNoAxesColumn />
                  Statistics
                </button>
              </div>
              <div className="utilities">
                <button
                  className="mastery"
                  onClick={() => modal('statistics')}
                  title={total + ' of ' + cities.length + ' cities mastered'}
                >
                  <span
                    style={{
                      background: 'conic-gradient(var(--accent) ' + mastery + '%,var(--track) 0)',
                    }}
                  />
                  {mastery}% <span>mastered</span>
                </button>
                <button
                  className="icon"
                  title="Toggle theme"
                  aria-label={p.dark ? 'Light mode' : 'Dark mode'}
                  onClick={() => set({ ...save, settings: { ...p, dark: !p.dark } })}
                >
                  {p.dark ? <Sun /> : <Moon />}
                </button>
                {settings}
              </div>
            </div>
          </nav>
          <main className="wrap home">
            {r && !r.end && (
              <button
                className="resume"
                onClick={() => {
                  since.current = Date.now()
                  navigate('round')
                }}
              >
                <Play fill="currentColor" />
                <strong>Continue round</strong>
                <span>
                  {descriptor(r.config)} · {r.answers.length}/{r.ids.length}
                </span>
                <ChevronRight />
              </button>
            )}
            <section className="hero">
              <Atlas dark={p.dark} home area={c.area} cities={setCities} onSelect={choose} />
              <aside className="options">
                <div className="area">
                  <span className="eyebrow">
                    <MapPin />
                    {countries[c.area] ? 'Country' : 'Region'}
                  </span>
                  <button className="areaName" aria-label="Choose area" onClick={() => modal('region')}>
                    <h1>{areaName(c.area)}</h1>
                    <ChevronDown />
                  </button>
                  <p>
                    {setCities.length.toLocaleString('en')} {setCities.length === 1 ? 'city' : 'cities'}
                    <i /> {local} mastered
                  </p>
                </div>
                <div className="setup">
                  <h3>Difficulty</h3>
                  <Levels level={c.level} onChange={(level) => setConfig({ level })} />
                </div>
                <div className="setup">
                  <h3>Game mode</h3>
                  <button className="mode field" onClick={() => modal('mode')}>
                    <Mode />
                    {modes[c.mode]}
                    <ChevronDown />
                  </button>
                  <small>{count ? tips[c.mode] : 'No misses to review in this set yet.'}</small>
                </div>
                <div className="launch">
                  <button className="primary" disabled={!count} onClick={() => begin(c)}>
                    <Play fill="currentColor" />
                    Start game{c.mode === 3 && count > 0 ? ' · ' + count : ''}
                  </button>
                  <button className="shareButton" disabled={!count} onClick={share}>
                    <Share2 />
                    Share challenge
                  </button>
                </div>
              </aside>
            </section>
            <Directory config={c} stats={s} choose={choose} />
            <footer>
              CityAtlas <span>Map data from Natural Earth · Cities from GeoNames</span>
              <button onClick={() => modal('settings')}>Settings & credits</button>
            </footer>
          </main>
        </>
      )}
      {page === 'round' && r && targetCity && (
        <main className="game">
          <header className="gameBar">
            <div className="gameArea">
              <button className="icon" aria-label="Back to home" onClick={() => home()}>
                <ArrowLeft />
              </button>
              <div>
                <strong>{areaName(r.config.area)}</strong>
                <small>
                  {levels[r.config.level - 1]} · {modes[r.config.mode]}
                </small>
              </div>
            </div>
            <div className="metrics">
              <span title="Progress">
                <MapPin />
                {r.answers.length}
                <b>/{r.ids.length}</b>
              </span>
              <span title={pin ? 'Score' : 'Accuracy'}>
                <Target />
                {pin
                  ? score(r) + (resp?.points || 0) + ' pts'
                  : r.answers.length || r.errors.length
                    ? accuracy(r) + '%'
                    : '—'}
              </span>
              {r.config.mode === 2 && (
                <span title="Streak">
                  <Flame />
                  {r.streak}
                </span>
              )}
              <span title="Stopwatch">
                <Timer />
                <Stopwatch since={since.current} elapsed={r.elapsed} active={active} />
              </span>
              {settings}
            </div>
            <div className="target" aria-live="polite">
              <h1>
                <span>{pin ? 'Pin' : 'Find'}</span> {cityLabel(targetCity, citiesInRound)}
              </h1>
              {resp ? (
                <div className="pinFeedback">
                  {resp.bullseye ? 'Bullseye' : formatDistance(resp.km!, p.miles)} · +
                  {resp.points!.toLocaleString('en')} pts{' '}
                  <button onClick={() => guess('next')}>
                    {r.answers.length + 1 === r.ids.length ? 'Finish' : 'Next'}
                    <ArrowRight />
                  </button>
                </div>
              ) : r.errors.length > 0 ? (
                <small className="negative">
                  {r.errors.length >= 3
                    ? 'Look for the gold ring'
                    : cityLabel(byId[r.errors.at(-1)!], citiesInRound) + ' · Try again'}
                </small>
              ) : null}
            </div>
            <div className="progress">
              <i style={{ width: (100 * r.answers.length) / r.ids.length + '%' }} />
            </div>
          </header>
          <Atlas
            area={r.config.area}
            dark={p.dark}
            round={r}
            cities={citiesInRound}
            feedback={feedback}
            labels={p.labels}
            limits={limits}
            onGuess={guess}
          />
        </main>
      )}
      {isResult && r && (
        <main className="results">
          <header className="gameBar">
            <button className="icon" aria-label="Return home" onClick={() => home()}>
              <Home />
            </button>
            <strong>
              {descriptor(r.config)} · {modes[r.config.mode]}
            </strong>
            <div style={{ marginLeft: 'auto' }}>{settings}</div>
          </header>
          <div className="wrap finish">
            <section className="resultPanel">
              <span className="eyebrow">
                {complete(r) ? <CheckCircle2 /> : <Flame />}
                {complete(r) ? 'Round complete' : 'Streak ended'}
              </span>
              <h1>
                {accuracy(r)}% <span>accuracy</span>
              </h1>
              <Comparison round={r} />
              <div className="numbers">
                <div>
                  <strong>{precise(r.elapsed)}</strong>
                  <small>Time</small>
                </div>
                <div>
                  <strong>
                    {pin ? score(r) : r.answers.length - wrong(r).length}
                    {!pin && '/' + r.ids.length}
                  </strong>
                  <small>{pin ? 'Points' : 'First try'}</small>
                </div>
                <div>
                  <strong>{mistakes(r)}</strong>
                  <small>{pin ? 'Missed' : 'Mistakes'}</small>
                </div>
              </div>
              {r.newMasters.length > 0 && (
                <p className="positive">
                  <Medal /> Newly mastered · {r.newMasters.map((id) => byId[id].name).join(', ')}
                </p>
              )}
              {!pin && <Badges s={s} c={r.config} />}
              <button
                className="primary"
                onClick={() =>
                  r.config.mode === 3 ? launch(r.config) : launch({ ...r.config, seed: seed() })
                }
              >
                <RotateCcw />
                Play again
              </button>
              <div className="actions">
                {review(s, r.config, 0).length > 0 && (
                  <button className="secondary" onClick={() => begin({ ...r.config, mode: 3 })}>
                    <BookOpen />
                    Review mistakes
                  </button>
                )}
                {r.config.level < 3 && (
                  <button
                    className="secondary"
                    onClick={() =>
                      begin({
                        ...r.config,
                        level: r.config.level + 1,
                        mode: r.config.mode === 3 ? 0 : r.config.mode,
                      })
                    }
                  >
                    Try {levels[r.config.level]}
                    <ArrowRight />
                  </button>
                )}
              </div>
              <div className="actions">
                <button onClick={() => home(true)}>
                  <Globe2 />
                  Change region
                </button>
                <button onClick={share}>
                  <Share2 />
                  Share results
                </button>
              </div>
            </section>
            <div className="resultsMap">
              <Atlas results dark={p.dark} area={r.config.area} cities={citiesInRound} round={r} />
              <div className="legend">
                <span>{pin ? 'On target' : 'First try'}</span>
                <span>Missed</span>
              </div>
              {wrong(r).length > 0 && (
                <div className="missedList">
                  {wrong(r).map((a) => (
                    <span key={a.id}>
                      {cityLabel(byId[a.id], citiesInRound)}
                      {pin ? ' · ' + formatDistance(a.km!, p.miles) : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      )}
      {panel === 'statistics' && (
        <Modal title="Statistics" close={close} wide>
          <Statistics config={c} s={s} />
        </Modal>
      )}
      {panel === 'settings' && (
        <Modal title="Settings" close={close}>
          <Preferences
            save={save}
            change={(settings) => set({ ...save, settings })}
            restore={(v) => {
              protectedSave.current = false
              set(v)
              close()
              navigate('home')
              warn('Progress restored')
            }}
          />
        </Modal>
      )}
      {panel === 'region' && (
        <Modal title="Choose an area" close={close} wide>
          <Directory compact stats={s} config={c} choose={choose} />
        </Modal>
      )}
      {panel === 'mode' && (
        <Modal title="Game mode" close={close}>
          <ModeList
            mode={c.mode}
            change={(mode) => {
              setConfig({ mode })
              close()
            }}
          />
        </Modal>
      )}
      {proposal && (panel === 'share' || panel === 'invitation') && (
        <Modal
          title={
            panel === 'invitation' ? 'City challenge' : isResult ? 'Share results' : 'Share challenge'
          }
          close={close}
        >
          <Share
            preset={proposal}
            received={panel === 'invitation'}
            result={isResult && panel === 'share' ? r : undefined}
            stats={s}
            play={(cfg) => launch(cfg)}
          />
        </Modal>
      )}
      {panel === 'replace' && proposal && (
        <Modal title="Start a new round?" close={close}>
          <p>Your current round will end. Your city progress stays saved.</p>
          <div className="actions">
            <button className="secondary" onClick={close}>
              Cancel
            </button>
            <button className="primary" onClick={() => launch(proposal, true)}>
              Start new round
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
function Comparison({ round: r }: { round: Round }) {
  const b = r.previous,
    mode = r.config.mode
  if (!complete(r))
    return (
      <p>
        Streak of {r.longest} · Previous best {b.streak}
      </p>
    )
  if (mode !== 3 && r.ids.length !== group(r.config.area, r.config.level).length)
    return <p>Short challenge · Full rounds earn personal records.</p>
  const best = mode === 3 ? b.reviewBest : mode === 4 ? b.pinBest : b.best
  if (mode === 1)
    return (
      <p>
        {!b.fastest
          ? 'First timed finish'
          : b.fastest > r.elapsed
            ? 'New fastest time'
            : 'Best time ' + precise(b.fastest)}
        {b.fastest
          ? ' · ' +
            (Math.abs(b.fastest - r.elapsed) / 1000).toFixed(1) +
            's ' +
            (b.fastest >= r.elapsed ? 'faster' : 'slower')
          : ''}
      </p>
    )
  return (
    <p>
      {!best
        ? 'First finish'
        : accuracy(r) > best
          ? 'Personal best · Previously ' + best + '%'
          : 'Previous best ' + best + '%'}
    </p>
  )
}
