// The in-page measurement runner: ?bench=<scenario> plays a fixed camera path
// (src/bench/scenarios.json) and collects per-frame numbers. Works with no
// devtools (Quest Browser): the results show in a panel with "Copy results".
// How to run it and what the numbers mean: docs/bench-20261214.md.
import catalogue from './scenarios.json'
import { HARNESS_VERSION, governorSummary, summarize, summaryText } from './stats.js'
import { peekGovernor } from '../engine/governor.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const now = () => performance.now()

export function listScenarios() {
  return catalogue.scenarios.map(({ id, route, about, warmup_s, steps }) => ({
    id,
    route,
    about,
    warmup_s,
    duration_s: steps.reduce((t, s) => t + (s.hold_s ?? s.wait_s ?? 0), 0),
  }))
}

export function findScenario(id) {
  return catalogue.scenarios.find((s) => s.id === id) ?? null
}

/** The page address of a scenario: ?bench=<id>[&gputime=split]#<route>. Other query parameters stay. */
export function scenarioUrl(id, variant = '', href = location.href) {
  const s = findScenario(id)
  if (!s) throw Error('Unknown bench scenario ' + JSON.stringify(id))
  const url = new URL(href)
  url.searchParams.set('bench', id)
  url.searchParams.delete('gputime')
  for (const [k, v] of new URLSearchParams(variant)) url.searchParams.set(k, v)
  url.hash = s.route
  return url.href
}

function currentVariant() {
  const q = new URLSearchParams(location.search)
  return q.get('gputime') === 'split' ? 'gputime=split' : ''
}

function go(url) {
  const same = url.split('#')[0] === location.href.split('#')[0]
  location.assign(url)
  if (same) location.reload()
}

// Counts draw calls and the vertices they ask for (vertexCount or indexCount
// times instances). Indirect draws count as draws; their vertices are not known.
function drawCounter() {
  const proto = globalThis.GPURenderPassEncoder?.prototype
  const counts = { draws: 0, vertices: 0, indirect: 0 }
  if (!proto) return { counts, restore() {}, available: false }
  const saved = {}
  const wrap = (name, f) => {
    const original = proto[name]
    if (typeof original !== 'function') return
    saved[name] = original
    proto[name] = function (...args) {
      f(args)
      return original.apply(this, args)
    }
  }
  wrap('draw', ([v = 0, i = 1]) => {
    counts.draws++
    counts.vertices += v * (i ?? 1)
  })
  wrap('drawIndexed', ([v = 0, i = 1]) => {
    counts.draws++
    counts.vertices += v * (i ?? 1)
  })
  wrap('drawIndirect', () => {
    counts.draws++
    counts.indirect++
  })
  wrap('drawIndexedIndirect', () => {
    counts.draws++
    counts.indirect++
  })
  return {
    counts,
    available: true,
    restore() {
      for (const [name, f] of Object.entries(saved)) proto[name] = f
    },
  }
}

// Copies of the GPU timing values (gpu-timing.js keeps only the last 300).
function timingTap(timing, samples, active) {
  if (!timing) return () => {}
  const c = timing.channel('page')
  const pairs = [
    ['submit', 'gpu_submit_ms'],
    ['scene', 'gpu_scene_ms'],
    ['fields', 'gpu_fields_ms'],
    ['after', 'gpu_after_ms'],
    ['queue', 'queue_ms'],
  ]
  const undo = []
  for (const [name, key] of pairs) {
    const r = c[name]
    if (!r) continue
    const add = r.add
    r.add = (v) => {
      add(v)
      if (active() && Number.isFinite(v) && v >= 0) samples[key].push(v)
    }
    undo.push(() => (r.add = add))
  }
  return () => undo.forEach((f) => f())
}

async function waitReady(player, seconds = 180) {
  const deadline = now() + seconds * 1000
  while (now() < deadline) {
    const loading = document.getElementById('loading')
    if (window.ready && player.world && player.stage && (!loading || loading.hidden)) return true
    await sleep(200)
  }
  return false
}

async function orbit(tools, o, seconds, notes) {
  const v = await tools.call('get_view', { crs: 'local' })
  const t = v.target
  const point = [t.x, t.y, t.z]
  const h0 = v.camera?.heading_deg ?? 0
  const segments = Math.max(2, o.segments ?? 8)
  const each = seconds / segments
  for (let i = 1; i <= segments; i++) {
    const heading = (((h0 + (360 * (o.turns ?? 1) * i) / segments) % 360) + 360) % 360
    const started = now()
    try {
      await tools.call('go_to', {
        point,
        heading_deg: heading,
        ...(o.pitch_deg != null && { pitch_deg: o.pitch_deg }),
        ...(o.range != null && { range_m: o.range }),
        duration_s: each,
        crs: 'local',
      })
    } catch (e) {
      notes.push('orbit step ' + i + ': ' + (e?.message ?? e))
    }
    await sleep(Math.max(0, started + each * 1000 - now()))
  }
}

function panel() {
  let box = document.getElementById('bench-panel')
  if (box) return box
  box = document.createElement('section')
  box.id = 'bench-panel'
  box.setAttribute('aria-live', 'polite')
  box.style.cssText =
    'position:fixed;z-index:9999;top:8px;left:50%;transform:translateX(-50%);max-width:min(96vw,760px);max-height:80vh;overflow:auto;' +
    'background:rgba(8,12,22,.92);color:#e8eef8;font:13px/1.4 ui-monospace,monospace;padding:10px 12px;border-radius:8px;' +
    'box-shadow:0 2px 12px rgba(0,0,0,.5)'
  document.body.append(box)
  return box
}

function status(text) {
  const box = panel()
  box.replaceChildren(Object.assign(document.createElement('div'), { textContent: text }))
}

function button(label, onclick) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.style.cssText =
    'font:inherit;margin:6px 6px 0 0;padding:8px 12px;border-radius:6px;border:1px solid #5a6b8c;background:#1b2740;color:#fff'
  b.onclick = onclick
  return b
}

export function resultReport(result) {
  return summaryText(result) + '\n\n' + JSON.stringify({ ...result, samples: undefined })
}

function showResult(result) {
  const box = panel()
  const pre = document.createElement('pre')
  pre.style.cssText = 'white-space:pre-wrap;margin:0'
  pre.textContent = summaryText(result)
  const area = document.createElement('textarea')
  area.hidden = true
  area.style.cssText = 'width:100%;height:8em;margin-top:6px'
  const copy = button('Copy results', async () => {
    const text = resultReport(result)
    try {
      await navigator.clipboard.writeText(text)
      copy.textContent = 'Copied'
    } catch {
      area.value = text
      area.hidden = false
      area.select()
      copy.textContent = 'Select and copy the text below'
    }
  })
  const again = button('Run again', () => location.reload())
  const close = button('Close', () => box.remove())
  const nav = document.createElement('details')
  nav.style.marginTop = '6px'
  const sum = document.createElement('summary')
  sum.textContent = 'Other scenarios'
  nav.append(sum)
  for (const s of catalogue.scenarios)
    for (const variant of catalogue.variants) {
      const a = document.createElement('a')
      a.href = scenarioUrl(s.id, variant)
      a.textContent = s.id + (variant ? ' (' + variant + ')' : '')
      a.style.cssText = 'display:block;color:#9cc4ff;padding:4px 0'
      a.onclick = (e) => {
        e.preventDefault()
        go(a.href)
      }
      nav.append(a)
    }
  box.replaceChildren(pre, copy, again, close, area, nav)
}

/**
 * Run one scenario in this page. If the page is not on the scenario's route
 * (or variant), it moves there and the run starts after the reload.
 * state: the API's { status, result, text } object, updated as it goes.
 */
export async function run(
  player,
  state,
  id,
  { variant = currentVariant(), samples: keepSamples = false, auto = false } = {},
) {
  const scenario = findScenario(id)
  if (!scenario) {
    state.status = 'error'
    state.error =
      'Unknown bench scenario ' +
      JSON.stringify(id) +
      '. Known: ' +
      catalogue.scenarios.map((s) => s.id).join(', ')
    status(state.error)
    return null
  }
  const target = scenarioUrl(id, variant)
  const here = new URL(location.href)
  const there = new URL(target)
  const sameQuery = ['bench', 'gputime'].every(
    (k) => here.searchParams.get(k) === there.searchParams.get(k),
  )
  if (decodeURIComponent(here.hash) !== scenario.route || !sameQuery) {
    // One reload at most: the governor tier and ?gputime are read at load.
    const tries = Number(sessionStorage.getItem('bench-moves') || 0)
    if (tries < 1) {
      sessionStorage.setItem('bench-moves', String(tries + 1))
      state.status = 'moving'
      go(target)
      return { moving: target }
    }
  }
  sessionStorage.removeItem('bench-moves')
  const q = new URLSearchParams(location.search)
  const notes = []
  state.status = 'loading'
  state.result = null
  status('Bench ' + id + ': loading the world')
  if (!(await waitReady(player))) {
    state.status = 'error'
    state.error = 'The world did not load in 180 s.'
    status('Bench ' + id + ': ' + state.error)
    return null
  }
  const scale = q.get('benchscale')
  if (scale) {
    const select = document.getElementById('resolution')
    if (select && [...select.options].some((o) => o.value === scale)) {
      select.value = scale
      select.dispatchEvent(new Event('change'))
    } else notes.push('benchscale ' + scale + ' is not a Rendering option; Adaptive kept')
  }
  const tools = window.lucidGoose?.tools
  const warm = Number(q.get('benchwarm')) || scenario.warmup_s || 5
  state.status = 'warmup'
  for (let t = warm; t > 0; t--) {
    status('Bench ' + id + ': warming up, ' + t + ' s')
    await sleep(1000)
  }

  const samples = {
    frame_ms: [],
    work_ms: [],
    gpu_submit_ms: [],
    gpu_scene_ms: [],
    gpu_fields_ms: [],
    gpu_after_ms: [],
    queue_ms: [],
    draws: [],
    vertices: [],
  }
  let measuring = false,
    last = null,
    economyFrames = 0,
    width = 0,
    height = 0
  const sizes = new Set()
  const counter = drawCounter()
  if (!counter.available) notes.push('GPURenderPassEncoder not found: no draw counts')
  const timing = player.stage?.timing
  const untap = timingTap(timing, samples, () => measuring)
  const previous = player.afterFrame
  player.afterFrame = (dt, p) => {
    previous?.(dt, p)
    if (!measuring) return
    const t = now()
    if (last != null) samples.frame_ms.push(t - last)
    last = t
    samples.work_ms.push(p.workMs)
    samples.draws.push(counter.counts.draws)
    samples.vertices.push(counter.counts.vertices)
    counter.counts.draws = counter.counts.vertices = 0
    if (p.economy) economyFrames++
    width = p.outputCanvas.width
    height = p.outputCanvas.height
    sizes.add(width + '×' + height)
  }
  const gov = peekGovernor()
  const missed0 = player.missedFrames
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced) notes.push('reduced motion is on: go_to jumps instead of gliding')
  const total = scenario.steps.reduce((t, s) => t + (s.hold_s ?? s.wait_s ?? 0), 0)
  const started = now()
  const startedAt = new Date().toISOString()
  counter.counts.draws = counter.counts.vertices = 0
  measuring = true
  state.status = 'measuring'
  const ticker = setInterval(
    () =>
      status(
        'Bench ' + id + ': measuring ' + ((now() - started) / 1000).toFixed(0) + ' / ' + total + ' s',
      ),
    1000,
  )
  try {
    for (const [i, step] of scenario.steps.entries()) {
      const hold = step.hold_s ?? step.wait_s ?? 0
      const t0 = now()
      try {
        if (step.go_to) await tools.call('go_to', step.go_to)
        else if (step.set_time) await tools.call('set_time', step.set_time)
        else if (step.orbit) await orbit(tools, step.orbit, hold, notes)
      } catch (e) {
        notes.push('step ' + (i + 1) + ': ' + (e?.message ?? e))
      }
      await sleep(Math.max(0, t0 + hold * 1000 - now()))
    }
  } finally {
    measuring = false
    clearInterval(ticker)
    player.afterFrame = previous
    counter.restore()
    untap()
  }
  // GPU results arrive after the GPU finishes: give the last ones a moment.
  await sleep(300)
  const frames = samples.work_ms.length
  if (sizes.size > 1) notes.push('render size changed during the run: ' + [...sizes].join(', '))
  if (counter.counts.indirect) notes.push('indirect draws counted without vertices')
  const result = {
    harness: HARNESS_VERSION,
    scenario: id,
    variant,
    route: scenario.route,
    url: location.href,
    started: startedAt,
    duration_s: Math.round(now() - started) / 1000,
    frames,
    missed: player.missedFrames - missed0,
    env: {
      userAgent: navigator.userAgent,
      adapter: player.stage?.adapter ?? null,
      software: !!player.stage?.software,
      readback: !!player.stage?.readback,
      timestamps: !!timing?.gpu,
      split: !!timing?.split,
      fieldMode: player.stage?.fieldMode ?? null,
      dpr: devicePixelRatio,
      viewport: [innerWidth, innerHeight],
      rendering: document.getElementById('resolution')?.value ?? null,
      target_hz: player.quality?.target ?? null,
      reducedMotion: !!reduced,
    },
    render: { width, height, economy: frames ? Math.round((economyFrames / frames) * 100) / 100 : 0 },
    metrics: Object.fromEntries(
      Object.entries(samples)
        .map(([k, v]) => [k, summarize(v)])
        .filter(([, s]) => s),
    ),
    governor: governorSummary(gov?.stats?.()),
    notes,
  }
  if (keepSamples)
    result.samples = Object.fromEntries(
      Object.entries(samples).map(([k, v]) => [k, v.map((x) => Math.round(x * 100) / 100)]),
    )
  state.result = result
  state.text = summaryText(result)
  state.status = 'done'
  showResult(result)
  return result
}
