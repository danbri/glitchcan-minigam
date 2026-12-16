// The in-page measurement runner: ?bench=<scenario> plays a fixed camera path
// (src/bench/scenarios.json) and collects per-frame numbers. Works with no
// devtools (Quest Browser): the results show in a panel with "Copy results".
// How to run it and what the numbers mean: docs/bench-20261214.md.
import catalogue from './scenarios.json'
import { HARNESS_VERSION, governorSummary, summarize, summaryText } from './stats.js'
import { peekGovernor } from '../engine/governor.js'
import { Frustum, Matrix4 } from 'three'
import { abToggle, listToggles } from '../engine/ab-toggles.js'

/** Frames a scenario needs (?benchframes=), and the most seconds it may measure (?benchcap=). */
export const MIN_FRAMES = 30
export const CAP_S = 900
// Interleaved A/B (?benchab=<switch>): frames per block, and how many after each switch are dropped.
export const AB_BLOCK = 6
export const AB_SETTLE = 2

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const now = () => performance.now()

/** Wait until the camera's flight has ended (get_flight: not moving), at most max_s. A go_to's duration_s is a
 *  minimum (the flight system lengthens a flight that would break its comfort limits: docs/flight-20261215.md),
 *  so a step that holds only for duration_s could start while the camera still moves. -> seconds waited. */
export async function flightEnd(tools, max_s = 120) {
  const t0 = now()
  for (;;) {
    let f = null
    try {
      f = await tools.call('get_flight', {})
    } catch {
      return 0
    }
    if (f?.status !== 'moving' || now() - t0 > max_s * 1000) return (now() - t0) / 1000
    await sleep(100)
  }
}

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
function timingTap(timing, target, active) {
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
      const samples = active() && target()
      if (samples && Number.isFinite(v) && v >= 0) samples[key].push(v)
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
      await flightEnd(tools)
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

  const emptySamples = () => ({
    frame_ms: [],
    work_ms: [],
    gpu_submit_ms: [],
    gpu_scene_ms: [],
    gpu_fields_ms: [],
    gpu_after_ms: [],
    queue_ms: [],
    draws: [],
    vertices: [],
  })
  // A minimum frame count: each step holds until its share of benchframes is
  // reached (or the cap), so a slow machine gives a count, not 0-3 frames.
  const minFrames = Math.max(0, Math.round(Number(q.get('benchframes') ?? MIN_FRAMES) || 0))
  const cap = Math.max(1, Number(q.get('benchcap')) || CAP_S)
  // Interleaved A/B in one page: the switch flips every `block` frames, so A
  // and B share the machine's load; the first `settle` frames (and GPU
  // results) after a flip are dropped.
  const abName = q.get('benchab')
  const toggle = abName ? abToggle(abName) : null
  if (abName && !toggle) {
    state.status = 'error'
    state.error =
      'Unknown A/B switch ' + JSON.stringify(abName) + '. Known: ' + (listToggles().map((t) => t.name).join(', ') || 'none in this world')
    status('Bench ' + id + ': ' + state.error)
    return null
  }
  const block = Math.max(2, Number(q.get('benchblock')) || AB_BLOCK)
  const settle = Math.min(block - 1, AB_SETTLE)
  const arms = toggle ? { a: emptySamples(), b: emptySamples() } : { main: emptySamples() }
  const initialSwitch = toggle?.get()
  let arm = toggle ? 'a' : 'main',
    inBlock = 0,
    gpuSince = 0
  toggle?.set(false)
  let measuring = false,
    last = null,
    economyFrames = 0,
    width = 0,
    height = 0
  const sizes = new Set()
  const counter = drawCounter()
  if (!counter.available) notes.push('GPURenderPassEncoder not found: no draw counts')
  const timing = player.stage?.timing
  const untap = timingTap(
    timing,
    () => (toggle && gpuSince++ < settle ? null : arms[arm]),
    () => measuring,
  )
  const kept = () => Math.min(...Object.values(arms).map((a) => a.work_ms.length))
  const previous = player.afterFrame
  player.afterFrame = (dt, p) => {
    previous?.(dt, p)
    if (!measuring) return
    const t = now()
    const keep = !toggle || inBlock >= settle
    const samples = arms[arm]
    if (keep) {
      if (last != null) samples.frame_ms.push(t - last)
      samples.work_ms.push(p.workMs)
      samples.draws.push(counter.counts.draws)
      samples.vertices.push(counter.counts.vertices)
      if (p.economy) economyFrames++
    }
    last = t
    counter.counts.draws = counter.counts.vertices = 0
    width = p.outputCanvas.width
    height = p.outputCanvas.height
    sizes.add(width + '×' + height)
    if (toggle && ++inBlock >= block) {
      arm = arm === 'a' ? 'b' : 'a'
      toggle.set(arm === 'b')
      inBlock = 0
      gpuSince = 0
    }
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
  let extended = 0
  const ticker = setInterval(
    () =>
      status(
        'Bench ' +
          id +
          ': measuring ' +
          ((now() - started) / 1000).toFixed(0) +
          ' / ' +
          total +
          ' s · ' +
          kept() +
          ' / ' +
          minFrames +
          ' frames' +
          (toggle ? ' each of A and B (' + abName + ')' : ''),
      ),
    1000,
  )
  try {
    for (const [i, step] of scenario.steps.entries()) {
      const hold = step.hold_s ?? step.wait_s ?? 0
      const t0 = now()
      const need = total ? Math.ceil((minFrames * hold) / total) : 0
      const before = kept()
      try {
        // a step's hold starts with its go_to and lasts until the flight has arrived, at least
        if (step.go_to) {
          await tools.call('go_to', step.go_to)
          await flightEnd(tools)
        } else if (step.set_time) await tools.call('set_time', step.set_time)
        else if (step.orbit) await orbit(tools, step.orbit, hold, notes)
      } catch (e) {
        notes.push('step ' + (i + 1) + ': ' + (e?.message ?? e))
      }
      await sleep(Math.max(0, t0 + hold * 1000 - now()))
      // Hold the step's view until its share of frames is in, within its share of the cap.
      const until = t0 + Math.max(hold, (cap * hold) / Math.max(total, 1e-9)) * 1000
      const held = now()
      while (kept() - before < need && now() < until) await sleep(100)
      extended += now() - held
    }
  } finally {
    measuring = false
    clearInterval(ticker)
    player.afterFrame = previous
    counter.restore()
    untap()
    if (toggle) toggle.set(!!initialSwitch)
  }
  // GPU results arrive after the GPU finishes: give the last ones a moment.
  await sleep(300)
  const frames = kept()
  const tooFew = frames < minFrames
  if (tooFew)
    notes.push('TOO FEW FRAMES: ' + frames + ' of ' + minFrames + ' in the ' + cap + ' s cap; the times are not a result')
  if (sizes.size > 1) notes.push('render size changed during the run: ' + [...sizes].join(', '))
  if (counter.counts.indirect) notes.push('indirect draws counted without vertices')
  const summarizeAll = (samples) =>
    Object.fromEntries(
      Object.entries(samples)
        .map(([k, v]) => [k, summarize(v)])
        .filter(([, s]) => s),
    )
  const all = toggle ? emptySamples() : arms.main
  if (toggle) for (const a of Object.values(arms)) for (const k of Object.keys(all)) all[k].push(...a[k])
  const totalFrames = all.work_ms.length
  const result = {
    harness: HARNESS_VERSION,
    scenario: id,
    variant,
    route: scenario.route,
    url: location.href,
    started: startedAt,
    duration_s: Math.round(now() - started) / 1000,
    extended_s: Math.round(extended) / 1000,
    frames,
    min_frames: minFrames,
    too_few: tooFew,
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
    render: { width, height, economy: totalFrames ? Math.round((economyFrames / totalFrames) * 100) / 100 : 0 },
    metrics: summarizeAll(all),
    governor: governorSummary(gov?.stats?.()),
    notes,
  }
  if (toggle)
    result.ab = {
      toggle: abName,
      block,
      settle,
      a: { on: false, metrics: summarizeAll(arms.a) },
      b: { on: true, metrics: summarizeAll(arms.b) },
    }
  if (keepSamples)
    result.samples = Object.fromEntries(
      Object.entries(toggle ? arms : arms.main).map(([k, v]) =>
        toggle
          ? [k, Object.fromEntries(Object.entries(v).map(([m, x]) => [m, x.map((y) => Math.round(y * 100) / 100)]))]
          : [k, v.map((x) => Math.round(x * 100) / 100)],
      ),
    )
  state.result = result
  state.text = summaryText(result)
  state.status = 'done'
  showResult(result)
  return result
}

/**
 * Device-independent counts of this page's current frame state, for the census
 * and the performance gate (scripts/bench.mjs --census / --gate, src/engine/budgets.js).
 * GPU pass and draw counts come from the bench script's instrumentation
 * (window.__census, installed before the page loads); this adds what only the
 * page knows: the governor's memory, the SDF field batches, the world's systems and
 * layers, the JS heap. With `profile`, one frame of field march counters
 * (stage.fieldOptions.profile) is read: fragments, steps and shape evaluations per region.
 */
export async function census(player, { profile = true, frames = 4 } = {}) {
  const stage = player.stage
  const world = player.world
  // Frames drawn (player.afterFrame), not the timing summary: its count stops at its window.
  let drawn = 0
  const previous = player.afterFrame
  player.afterFrame = (dt, p) => {
    previous?.(dt, p)
    drawn++
  }
  const waitFrames = async (n, until = () => true, ms = 300000) => {
    const start = drawn
    const end = now() + ms
    while ((drawn < start + n || !until()) && now() < end) await sleep(100)
  }
  let field = null
  if (profile && stage?.fieldOptions) {
    stage.fieldOptions.profile = true
    const before = stage.fieldProfile().map((b) => b.frames)
    // the counters are read back a frame or more later: wait for a new reading (a batch with no region on screen
    // draws nothing and gets none), then two frames more for the others
    await waitFrames(frames, () => {
      const current = stage.fieldProfile()
      return !current.some(b => b.active) || current.some((b, i) => b.frames > (before[i] ?? 0))
    }, 120000)
    await waitFrames(2)
    const batches = stage.fieldProfile()
    stage.fieldOptions.profile = false
    let invoked = 0,
      hidden = 0,
      missed = 0,
      hit = 0,
      steps = 0,
      evals = 0,
      regions = 0
    for (const b of batches)
      for (const r of b.regions ?? []) {
        regions++
        invoked += r.invoked
        hidden += r.hidden
        missed += r.missed
        hit += r.hit
        steps += r.steps
        evals += r.steps * Math.max(1, r.shapes)
      }
    field = {
      batches: batches.length,
      instances: batches.reduce((t, b) => t + (b.instances ?? 0), 0),
      programs: batches.map((b) => ({
        name: b.name, primitives: b.primitives, instances: b.instances, active: b.active,
        regions: b.regions?.length ?? 0, steps: (b.regions ?? []).reduce((t, r) => t + r.steps, 0),
      })),
      regions,
      invoked,
      hidden,
      missed,
      hit,
      steps,
      shape_evals: evals,
    }
  }
  // Layers: objects hidden but still in the scene, and the visible mesh count.
  let meshes = 0,
    visibleMeshes = 0,
    instanced = 0,
    lucidFields = 0,
    lucidVisible = 0
  world?.scene?.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine) return
    meshes++
    let v = true
    for (let p = o; p; p = p.parent) if (!p.visible) v = false
    if (v) visibleMeshes++
    if (o.isInstancedMesh) instanced += o.count ?? 0
    // A Lucid field mesh: gpu-lucid.js draws each visible one as a full-screen triangle (no frustum cull)
    if (o.isMesh && !o.program && (o.lucidDocument || (o.distanceLocal && o.toGraph))) {
      lucidFields++
      if (v && o.material?.visible) lucidVisible++
    }
  })
  // Per layer: objects, visible objects, and the triangles of its visible meshes whose bounds are in the camera's
  // frustum (an upper bound of what the layer draws: merged batches and index ranges draw less).
  const layers = {}
  const cam = player.camera
  const frustum = cam && new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
  for (const [name, set] of world?.layers ?? []) {
    let on = 0,
      triangles = 0
    for (const o of set) {
      if (!o.visible) continue
      on++
      o.traverseVisible?.((m) => {
        if (!m.isMesh || !m.geometry?.attributes?.position) return
        if (frustum && m.frustumCulled && !m.isInstancedMesh && !frustum.intersectsObject(m)) return
        const g = m.geometry
        const n = Math.min(g.index ? g.index.count : g.attributes.position.count, g.drawRange?.count ?? Infinity)
        triangles += Math.floor(n / 3) * (m.isInstancedMesh ? m.count : 1)
      })
    }
    layers[name] = { objects: set.size, visible: on, triangles }
  }
  player.afterFrame = previous
  const mem = performance.memory
  return {
    tier: peekGovernor()?.stats().tier ?? null,
    canvas: [player.outputCanvas?.width ?? 0, player.outputCanvas?.height ?? 0],
    economy: !!player.economy,
    half_fields: !!stage?.halfFields,
    field_mode: stage?.fieldMode ?? null,
    field,
    field_characters: world?.fieldCharacters?.length ?? 0,
    lucid_fields: { meshes: lucidFields, visible: lucidVisible },
    systems: world?.systems?.length ?? 0,
    physics_bodies: world?.physics?.bodies?.length ?? world?.physics?.world?.bodies?.length ?? null,
    meshes,
    visible_meshes: visibleMeshes,
    instances: instanced,
    layers,
    governor: governorSummary(peekGovernor()?.stats?.()),
    drawn: peekGovernor()?.stats?.().drawn ?? null,
    heap_mb: mem ? Math.round((mem.usedJSHeapSize / 1048576) * 10) / 10 : null,
  }
}
