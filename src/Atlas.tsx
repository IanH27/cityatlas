import { useLayoutEffect, useRef, useState } from 'react'
import { select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent } from 'd3-zoom'
import 'd3-transition'
import { Expand, Minus, Plus, Shrink, Scan, RotateCcw, Globe2 } from 'lucide-react'
import type { LimitState } from './limits'
import { group, byId, regions, countries, type City, type Round, type Point } from './game'
import { fit, project, hit, invert, type Hit, type View, type XY } from './geo'
import { draw, loadEarth, regionAt, type Tile, type Land } from './earth'

type Options = {
  dark: boolean
  area: string
  cities: City[]
  home?: boolean
  results?: boolean
  round?: Round
  feedback?: { id: number; good: boolean }
  labels?: boolean
  limits?: LimitState
  onSelect?: (area: string) => void
  onGuess?: (id: number | Point) => void
}
const blue = '#2463dc',
  green = '#119963',
  red = '#df484b'
const motion = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 225)
const transform = (v: View) => zoomIdentity.translate(v.x, v.y).scale(v.k)
const night = '#142a3c'
function dot(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke = 'white',
  width = 1.8,
) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fillStyle = fill
  g.fill()
  g.lineWidth = width
  g.strokeStyle = stroke
  g.stroke()
}
function tag(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  name: string,
  color: string,
  w: number,
  h: number,
) {
  g.font = '600 13px Inter Variable, sans-serif'
  const width = g.measureText(name).width + 20
  const X = Math.max(3, Math.min(w - width - 3, x - width / 2)),
    Y = y < 48 ? Math.min(h - 32, y + 16) : y - 45
  g.fillStyle = color
  g.beginPath()
  g.roundRect(X, Y, width, 29, 7)
  g.fill()
  g.fillStyle = 'white'
  g.fillText(name, X + 10, Y + 19)
}
function markers(
  g: CanvasRenderingContext2D,
  o: Options,
  v: View,
  w: number,
  h: number,
  dpr: number,
  hot: number,
  time: number,
) {
  const { round: r, dark, home, results, cities } = o
  g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  g.save()
  g.scale(dpr, dpr)
  const seen = new Map(r?.answers.map((a) => [a.id, a]))
  const hint = r && r.errors.length >= 3 ? r.ids[r.answers.length] : null
  const hits: Hit[] = [],
    labels: Hit[] = [],
    later: Hit[] = []
  const pinpoint = r?.config.mode === 4
  const points = pinpoint && !results ? [] : cities
  // Keep dense previews legible without dropping or moving any of the selected cities.
  const previewRadius = cities.length > 200 ? 1.8 : cities.length > 75 ? 2.5 : 3.1
  for (const c of points) {
    const [x, y] = project(c, v, w)
    if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue
    const id = c.id,
      done = seen.get(id)
    if (home) {
      dot(g, x, y, previewRadius, '#fff', '#1551b0', previewRadius < 3 ? 0.8 : 1.1)
    } else if (results || done) {
      if (results && !done) continue
      const missed = !!(results && done?.misses)
      dot(g, x, y, missed ? 6 : 4.8, missed ? red : green)
      if (results) hits.push({ id, x, y })
      labels.push({ id, x, y })
    } else {
      hits.push({ id, x, y })
      later.push({ id, x, y })
    }
  }
  if ((o.labels || results) && !home) {
    g.font = '550 12px Inter Variable, sans-serif'
    const reserved = [...later, ...labels].map(({ x, y }) => [x - 8, y - 8, x + 8, y + 8])
    for (const m of labels) {
      const text = byId[m.id].name
      const size = g.measureText(text).width
      const x = m.x + 10 + size < w ? m.x + 10 : m.x - size - 10,
        y = m.y
      if (
        x < 3 ||
        y < 10 ||
        y > h - 10 ||
        reserved.some((a) => a[2] > x - 2 && a[0] < x + size + 2 && a[3] > y - 8 && a[1] < y + 8)
      )
        continue
      reserved.push([x - 3, y - 9, x + size + 3, y + 9])
      g.strokeStyle = dark ? night : '#fffcf4'
      g.lineWidth = 3
      g.lineJoin = 'round'
      g.strokeText(text, x, y + 4)
      g.fillStyle = dark ? '#d6ece0' : '#345c54'
      g.fillText(text, x, y + 4)
    }
  }
  for (const { id, x, y } of later) {
    const focus = id === hint,
      hover = id === hot
    if (focus || hover)
      dot(g, x, y, 12, focus ? '#ffb8206b' : '#2368db40', focus ? '#ea9100' : blue, 1.3)
    dot(g, x, y, focus || hover ? 7.7 : 6.2, focus ? '#f29e0a' : blue, dark ? '#d3e5fa' : 'white', 2)
  }
  if (pinpoint && r?.pending) {
    const answer = r.pending
    const [x, y] = project(byId[answer.id], v, w)
    const [a, b] = project(answer.guess!, v, w)
    if (o.limits && typeof o.limits !== 'string' && o.limits.id === answer.id) {
      // Reveal the scoring area only after the player commits the pin.
      g.beginPath()
      for (const ring of o.limits.rings) {
        for (let i = 0; i < ring.length; i += 2) {
          const [px, py] = project({ lon: ring[i] / 1e7, lat: ring[i + 1] / 1e7 }, v, w)
          const wrapped = px + Math.round((x - px) / (360 * v.k)) * 360 * v.k
          if (i === 0) g.moveTo(wrapped, py)
          else g.lineTo(wrapped, py)
        }
        g.closePath()
      }
      g.fillStyle = '#11996333'
      g.fill('evenodd')
      g.lineWidth = 1.35
      g.strokeStyle = dark ? '#55d4a5' : '#138156'
      g.stroke()
    }
    let end = x
    if (Math.abs(x - a) > 180 * v.k) end = x + Math.sign(a - x) * 360 * v.k
    g.strokeStyle = dark ? '#f2f7ff' : '#354a68'
    g.lineWidth = 2
    g.setLineDash([6, 4])
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(end, y)
    if (end !== x) {
      g.moveTo(a + x - end, b)
      g.lineTo(x, y)
    }
    g.stroke()
    g.setLineDash([])
    dot(g, a, b, 6.5, blue)
    dot(g, x, y, 7, green)
    tag(g, x, y, byId[answer.id].name, green, w, h)
  }
  if (o.feedback && !home) {
    const { good, id } = o.feedback
    const [x, y] = project(byId[id], v, w),
      color = good ? green : red
    dot(g, x, y, 7, color)
    if (time < 350 && motion()) {
      g.globalAlpha = 1 - time / 350
      dot(g, x, y, 8 + time / 17, 'transparent', color, 2)
      g.globalAlpha = 1
    }
    if (!good) tag(g, x, y, byId[id].name, red, w, h)
  } else if (results && hot) {
    const [x, y] = project(byId[hot], v, w)
    tag(g, x, y, byId[hot].name, night, w, h)
  }
  g.restore()
  return hits
}

export default function Atlas(props: Options) {
  const base = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props),
    command = useRef<(n: number) => void>(() => {}),
    refresh = useRef<(b: boolean) => void>(() => {})
  const [enlarged, enlarge] = useState(false),
    [error, setError] = useState(false),
    [loaded, setLoaded] = useState(false)
  const [tip, show] = useState<{ x: number; y: number; label: string } | null>(null)
  const [note, setNote] = useState('')
  const { home, area, dark, cities } = props
  const identity = home ? 'home' : cities.map((c) => c.id).join(',')
  useLayoutEffect(() => {
    latest.current = props
    const canvas = base.current!,
      top = overlay.current!,
      host = canvas.parentElement!
    const ctx = canvas.getContext('2d')!,
      g = top.getContext('2d')!
    const surface = select(top)
    setLoaded(false)
    const maps: Land[] = []
    let land: Land | undefined,
      level = -1,
      tiles: Tile[] = [],
      hits: Hit[] = []
    let hot = 0,
      w = 0,
      h = 0,
      dpr = 1,
      view: View = { x: 0, y: 0, k: 1 },
      initial = view
    let raf = 0,
      flash = 0,
      dirty = true,
      stop = false,
      painted = false
    let timer = 0,
      single = 0,
      lastTap = -Infinity
    const requested = new Set<number>()
    const request = (index: number) => {
      if (requested.has(index)) return
      requested.add(index)
      loadEarth(['atlas', 'detail', 'earth'][index])
        .then((shapes) => {
          if (stop) return
          maps[index] = shapes
          level = Math.max(level, index)
          land = maps[level]
          setError(false)
          queue(true)
        })
        .catch(() => {
          if (!stop) {
            requested.delete(index)
            setError(true)
          }
        })
    }
    const paint = () => {
      raf = 0
      if (!land || !w) return
      if (dirty) {
        const chosen =
          view.k > 15 && maps[2] ? maps[2] : view.k > 3.5 && maps[1] ? maps[1] : maps[0] || land
        tiles = draw(ctx, chosen, view, w, h, dpr, !!home, latest.current.area, latest.current.dark)
        dirty = false
      }
      const diff = performance.now() - flash
      hits = markers(g, latest.current, view, w, h, dpr, hot, diff)
      top.dataset.scale = String(view.k)
      top.dataset.detail = String(view.k > 15 && maps[2] ? 2 : view.k > 3.5 && maps[1] ? 1 : 0)
      if (!painted) {
        painted = true
        setLoaded(true)
      }
      if (latest.current.feedback && diff < 360 && motion()) queue(false)
    }
    const queue = (background = false) => {
      if (stop) return
      dirty ||= background
      if (!raf) raf = requestAnimationFrame(paint)
    }
    const behavior = zoom<HTMLCanvasElement, unknown>()
      .clickDistance(5)
      .duration(motion())
      .wheelDelta((e) => -e.deltaY * (e.deltaMode === 1 ? 0.053 : e.ctrlKey ? 0.009 : 0.0024))
      .on('zoom', (e: D3ZoomEvent<HTMLCanvasElement, unknown>) => {
        view = e.transform
        hot = 0
        show(null)
        queue(true)
      })
      .on('end', () => {
        if (view.k > 3.5) request(1)
        if (view.k > 15) request(2)
      })
    surface.call(behavior)
    const move = (v: View, animate = true) => {
      surface.interrupt()
      if (animate && motion())
        surface.transition().duration(motion()).call(behavior.transform, transform(v))
      else surface.call(behavior.transform, transform(v))
    }
    const center = (pt: XY, k: number) => {
      k = Math.min(k, behavior.scaleExtent()[1])
      move({ x: w / 2 - ((pt[0] - view.x) * k) / view.k, y: h / 2 - ((pt[1] - view.y) * k) / view.k, k })
    }
    const resize = () => {
      if (
        w === host.clientWidth &&
        h === host.clientHeight &&
        dpr === Math.min(3, window.devicePixelRatio || 1)
      )
        return
      // Pin feedback can change the header height. Keep the player's zoom and map center.
      const keepPinView = w === host.clientWidth && !!h && latest.current.round?.config.mode === 4
      const oldHeight = h
      w = host.clientWidth
      h = host.clientHeight
      if (!w || !h) return
      dpr = Math.min(3, window.devicePixelRatio || 1)
      for (const el of [canvas, top]) {
        el.width = Math.round(w * dpr)
        el.height = Math.round(h * dpr)
      }
      const o = latest.current
      const cfg = o.round?.config
      const frame =
        cfg && !o.results && (cfg.mode === 4 || cfg.mode === 3 || o.cities.length === 1)
          ? group(cfg.area, cfg.level)
          : o.cities
      initial = fit(frame, w, h, home || (!o.results && area === '0'), w < 650 ? 38 : 68)
      behavior.scaleExtent([Math.min(initial.k, Math.min(w / 360, h / 190)), 2200])
      move(keepPinView ? { ...view, y: view.y + (h - oldHeight) / 2 } : initial, false)
      dirty = true
      if (land) {
        cancelAnimationFrame(raf)
        paint()
      } else queue(true)
    }
    command.current = (n) => {
      if (n === 0) move(initial)
      else surface.interrupt().transition().duration(motion()).call(behavior.scaleBy, n)
    }
    let oldHint = 0,
      oldPin = 0
    refresh.current = (background) => {
      const { round: r, feedback } = latest.current
      if (feedback) flash = performance.now()
      const hint = r && r.errors.length >= 3 ? r.ids[r.answers.length] : 0
      if (hint && oldHint !== hint) {
        const pt = project(byId[hint], view, w)
        center(pt, Math.max(initial.k * 2, view.k))
      }
      oldHint = hint
      if (r?.pending && oldPin !== r.pending.id) {
        const pts = [byId[r.pending.id], r.pending.guess!].map((c) => project(c, view, w))
        if (pts.some(([x, y]) => x < 20 || x > w - 20 || y < 45 || y > h - 20))
          move(fit([byId[r.pending.id], r.pending.guess!], w, h))
      }
      if (!r?.pending && oldPin) move(initial)
      oldPin = r?.pending?.id || 0
      hot = 0
      queue(background)
    }
    const local = (e: PointerEvent | MouseEvent): XY => {
      const b = top.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }
    const hover = (e: PointerEvent) => {
      if (e.buttons || e.pointerType === 'touch') return
      const pt = local(e)
      if (home) {
        const s = regionAt(ctx, tiles, view, pt)
        show(
          s && s.cc !== 'AQ'
            ? {
                x: pt[0],
                y: pt[1],
                label:
                  countries[latest.current.area] && group(s.cc, 3).length
                    ? countries[s.cc]
                    : regions[s.region],
              }
            : null,
        )
        top.style.cursor = s ? 'pointer' : 'grab'
      } else {
        const id = hit(hits, pt, 11)
        const next = typeof id === 'number' ? id : 0
        top.style.cursor =
          latest.current.round?.config.mode === 4
            ? 'crosshair'
            : id === 'zoom'
              ? 'zoom-in'
              : id
                ? 'pointer'
                : 'grab'
        if (hot !== next) {
          hot = next
          queue()
        }
      }
    }
    const leave = () => {
      hot = 0
      show(null)
      queue()
    }
    let touch = false,
      blocked = false,
      start: XY = [0, 0]
    const down = (e: PointerEvent) => {
      touch = e.pointerType !== 'mouse'
      blocked = !e.isPrimary
      start = local(e)
      if (!e.isPrimary) clearTimeout(single)
      leave()
    }
    const drag = (e: PointerEvent) => {
      if (e.buttons || e.pointerType === 'touch') {
        const pt = local(e)
        if (Math.hypot(pt[0] - start[0], pt[1] - start[1]) > 6) blocked = true
      }
    }
    const press = (e: MouseEvent) => {
      if (blocked || !painted || e.defaultPrevented) return
      const pt = local(e),
        o = latest.current
      if (home) {
        const s = regionAt(ctx, tiles, view, pt)
        if (s && s.cc !== 'AQ') {
          o.onSelect?.(
            countries[o.area] && countries[s.cc] && group(s.cc, 3).length ? s.cc : String(s.region),
          )
          enlarge(false)
          show(null)
        }
        return
      }
      if (o.round?.config.mode === 4 && !o.results) {
        if (o.round.pending || typeof o.limits === 'string') return
        const guess = invert(pt, view)
        if (Math.abs(guess.lat) > 90) return
        const now = performance.now()
        clearTimeout(single)
        if (now - lastTap > 310)
          single = window.setTimeout(() => {
            if (latest.current.round === o.round) latest.current.onGuess?.(guess)
          }, 310)
        lastTap = now
        return
      }
      const id = hit(hits, pt, touch ? 20 : 12)
      if (id === 'zoom') {
        center(pt, view.k * 2.5)
        setNote('Zoomed in · choose a marker')
        clearTimeout(timer)
        timer = window.setTimeout(() => setNote(''), 1300)
      } else if (id) {
        if (o.results) {
          hot = id
          queue()
        } else o.onGuess?.(id)
      }
    }
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement) return
      const delta: Record<string, XY> = {
        ArrowLeft: [80, 0],
        ArrowRight: [-80, 0],
        ArrowUp: [0, 80],
        ArrowDown: [0, -80],
      }
      if (delta[e.key]) {
        e.preventDefault()
        const [x, y] = delta[e.key]
        move({ k: view.k, x: view.x + x, y: view.y + y })
      }
      if (['+', '=', '-', '0'].includes(e.key))
        command.current(e.key === '0' ? 0 : e.key === '-' ? 0.5 : 2)
      if (e.key === 'Escape') enlarge(false)
    }
    top.addEventListener('pointermove', hover)
    top.addEventListener('pointermove', drag)
    top.addEventListener('pointerdown', down)
    top.addEventListener('pointerleave', leave)
    top.addEventListener('click', press)
    window.addEventListener('keydown', key)
    const observer = new ResizeObserver(resize)
    request(0)
    resize()
    observer.observe(host)
    return () => {
      stop = true
      observer.disconnect()
      surface.interrupt().on('.zoom', null)
      clearTimeout(timer)
      clearTimeout(single)
      cancelAnimationFrame(raf)
      top.removeEventListener('pointermove', hover)
      top.removeEventListener('pointermove', drag)
      top.removeEventListener('pointerdown', down)
      top.removeEventListener('pointerleave', leave)
      top.removeEventListener('click', press)
      window.removeEventListener('keydown', key)
    }
  }, [identity, home])
  useLayoutEffect(() => {
    const prev = latest.current
    latest.current = props
    refresh.current(dark !== prev.dark || area !== prev.area)
  }, [props, area, dark])
  return (
    <div className={'atlas' + (enlarged ? ' expanded' : '') + (home ? ' overview' : '')}>
      <canvas ref={base} aria-hidden />
      <canvas
        ref={overlay}
        className="markers"
        aria-label={home ? 'Select a region on the map' : 'Game map'}
        tabIndex={0}
      />
      <div className="zoomTools">
        <button aria-label="Zoom in" title="Zoom in (+)" onClick={() => command.current(2)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" title="Zoom out (−)" onClick={() => command.current(0.5)}>
          <Minus />
        </button>
        <button aria-label="Reset map" title="Reset map (0)" onClick={() => command.current(0)}>
          {home ? <Scan /> : <RotateCcw />}
        </button>
      </div>
      {home && (
        <button
          className="enlarge"
          title="Expand map"
          aria-label={enlarged ? 'Close expanded map' : 'Expand map'}
          onClick={() => enlarge(!enlarged)}
        >
          {enlarged ? <Shrink /> : <Expand />}
        </button>
      )}
      {home && (
        <button
          className="mapKey"
          aria-pressed={area === '0'}
          onClick={() => {
            props.onSelect?.('0')
            enlarge(false)
            command.current(0)
          }}
        >
          <Globe2 /> Whole World
        </button>
      )}
      {tip && (
        <div
          className="mapTip"
          style={{
            top: Math.max(8, tip.y - 44),
            left: Math.max(98, Math.min(tip.x, (overlay.current?.clientWidth || 0) - 98)),
          }}
        >
          {tip.label}
        </div>
      )}
      {(error || note || !loaded || typeof props.limits === 'string') && (
        <div className="mapNote">
          {error || props.limits === 'error' ? (
            <button onClick={() => location.reload()}>Map download interrupted · Retry</button>
          ) : (
            note || (props.limits === 'loading' ? 'Loading city limits…' : 'Loading atlas…')
          )}
        </div>
      )}
    </div>
  )
}
