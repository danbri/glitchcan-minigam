// Where the draw calls come from: runs bench scenarios headless (as
// scripts/bench.mjs does) and attributes every draw of the measured frames to
// a source: a mesh of the scene (by its world object: terrain, moglobCells,
// london parts, characters, ...) or another pass (sky, water, SDF fields,
// splats), by the pipeline label. Main pass and planar reflection apart.
// Counts only; SOFTWARE RENDERER, the times are not read.
//
//   node scripts/draw-breakdown.mjs --only moglob-street,moglob-aerial [--dist <build>] [--out <file.json>]
//
// Needs the hook in src/engine/gpu-mesh.js (world.drawLog). Docs: docs/draw-calls-20261214.md.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/bench/scenarios.json'), 'utf8'))

const o = { _: [] }
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i]
  if (a.startsWith('--')) o[a.slice(2)] = process.argv[++i]
  else o._.push(a)
}

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  if (fs.existsSync(base))
    for (const d of fs.readdirSync(base).sort().reverse()) {
      const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
      if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
    }
  return undefined
}

function serve(page, dist) {
  const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
  const londat = process.env.LONDAT_DIR || '/home/user/londat'
  return page.route('**/*', (route) => {
    const u = new URL(route.request().url())
    let file = null
    const p = decodeURIComponent(u.pathname)
    if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/'))
      file = path.join(londat, p.slice('/londat/'.length))
    else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
    else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return route.fulfill({ status: 404, body: '' })
    return route.fulfill({ path: file })
  })
}

// Runs in the page before its scripts.
function instrument() {
  const L = (window.__draws = { frames: [], cur: {}, tag: null, mirrored: false, on: false })
  const P = GPURenderPassEncoder.prototype
  const setPipeline = P.setPipeline
  P.setPipeline = function (p) {
    this.__label = p?.label || '?'
    return setPipeline.call(this, p)
  }
  const add = (pass, verts) => {
    if (!L.on) return
    const key = L.tag ?? 'pass › ' + String(pass.__label).replace(/\d+/g, '#')
    const e = (L.cur[key] ??= { draws: 0, vertices: 0 })
    e.draws++
    e.vertices += verts
    L.tag = null
  }
  for (const name of ['draw', 'drawIndexed']) {
    const f = P[name]
    P[name] = function (count, instances = 1, ...rest) {
      add(this, count * instances)
      return f.call(this, count, instances, ...rest)
    }
  }
  for (const name of ['drawIndirect', 'drawIndexedIndirect']) {
    const f = P[name]
    P[name] = function (...a) {
      add(this, 0)
      return f.apply(this, a)
    }
  }
  // Batch updates (mesh-batch.js): the time of each update that changed a chunk.
  L.batch = { cells: [], terrain: [] }
  const seen = {}
  const submit = GPUQueue.prototype.submit
  GPUQueue.prototype.submit = function (list) {
    const b = window.lucidGoose?.world?.moglob?.batches
    if (L.on && b)
      for (const k of ['cells', 'terrain']) {
        const st = b[k]?.stats
        if (st && st.rebuilds !== seen[k]) L.batch[k].push(st.buildMs)
        seen[k] = st?.rebuilds
      }
    if (L.on && Object.keys(L.cur).length) L.frames.push(L.cur)
    L.cur = {}
    return submit.call(this, list)
  }
  const names = new WeakMap()
  function classify(mesh, world) {
    let label = names.get(mesh)
    if (label) return label
    const ids = new Map([...world.objects].map(([id, obj]) => [obj, id]))
    let o = mesh,
      id = null,
      named = null
    while (o) {
      if (!named && o.name && !/^\d|^[0-9a-f-]{8,}$/i.test(o.name)) named = o.name
      if (ids.has(o)) {
        id = ids.get(o)
        break
      }
      o = o.parent
    }
    const kind = mesh.isInstancedMesh ? 'instanced' : 'mesh'
    label = (id ?? 'scene') + ' › ' + String(named ?? kind).replace(/\d+/g, '#').slice(0, 60)
    names.set(mesh, label)
    return label
  }
  setInterval(() => {
    const w = window.lucidGoose?.world
    if (w && !w.drawLog)
      w.drawLog = (mesh, mirrored) => {
        L.tag = classify(mesh, w) + (mirrored ? ' [reflection]' : '')
      }
    const s = window.lucidGoose?.bench?.status
    L.on = s === 'measuring'
  }, 200)
}

async function runOne(browser, dist, scenario) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
  const page = await context.newPage()
  await page.addInitScript(instrument)
  await serve(page, dist)
  const url = 'https://goose.test/?offscreen&benchscale=0.5&bench=' + scenario.id + scenario.route
  const duration = scenario.steps.reduce((t, s) => t + (s.hold_s ?? s.wait_s ?? 0), 0)
  await page.goto(url)
  await page.waitForFunction(() => ['done', 'error'].includes(window.lucidGoose?.bench?.status), null, {
    timeout: (300 + duration) * 1000,
    polling: 1000,
  })
  const frames = await page.evaluate(() => window.__draws.frames)
  const gov = await page.evaluate(() => window.lucidGoose.world?.moglob?.governor?.stats?.().vertices ?? null)
  const batch = await page.evaluate(() => {
    const b = window.lucidGoose.world?.moglob?.batches
    const pick = (st) =>
      st && { chunks: st.chunks, meshes: st.meshes, items: st.items, rebuilds: st.rebuilds, barriers: st.barriers, pending: st.pending, maxBuildMs: st.maxBuildMs, uploadMB: st.writtenTotal / 1e6 }
    return b ? { cells: pick(b.cells?.stats), terrain: pick(b.terrain?.stats), times: window.__draws.batch } : null
  })
  await context.close()
  return { scenario: scenario.id, frames, governorVertices: gov, batch }
}

// Per source: mean draws and vertices per frame over the measured frames.
export function summarise({ scenario, frames }) {
  const sum = {}
  for (const f of frames)
    for (const [k, v] of Object.entries(f)) {
      const e = (sum[k] ??= { draws: 0, vertices: 0 })
      e.draws += v.draws
      e.vertices += v.vertices
    }
  const n = frames.length || 1
  const rows = Object.entries(sum)
    .map(([source, v]) => ({ source, draws: v.draws / n, vertices: v.vertices / n }))
    .sort((a, b) => b.draws - a.draws)
  const totals = frames.map((f) => Object.values(f).reduce((t, v) => t + v.draws, 0)).sort((a, b) => a - b)
  // The main pass alone (no planar reflection): what one eye draws in stereo, where economy drops the reflection.
  const main = (f, field) => Object.entries(f).reduce((t, [k, v]) => t + (k.includes('[reflection]') ? 0 : v[field]), 0)
  const p95 = (list) => list.sort((a, b) => a - b)[Math.max(0, Math.ceil(0.95 * list.length) - 1)] ?? 0
  return {
    scenario,
    frames: frames.length,
    medianDraws: totals[Math.floor(totals.length / 2)] ?? 0,
    mainDrawsP95: p95(frames.map((f) => main(f, 'draws'))),
    mainVerticesP95: p95(frames.map((f) => main(f, 'vertices'))),
    rows,
  }
}

export function table(s) {
  const lines = [
    '### ' + s.scenario + ' (' + s.frames + ' frames, median ' + s.medianDraws + ' draws a frame; main pass p95 ' +
      s.mainDrawsP95 + ' draws, ' + Math.round(s.mainVerticesP95).toLocaleString('en-GB') + ' vertices)',
    '',
    '| Source | Draws a frame (mean) | Vertices a frame (mean) |',
    '| --- | --- | --- |',
  ]
  for (const r of s.rows)
    if (r.draws >= 0.05)
      lines.push('| ' + r.source + ' | ' + r.draws.toFixed(1) + ' | ' + Math.round(r.vertices).toLocaleString('en-GB') + ' |')
  return lines.join('\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const only = (o.only ?? 'moglob-street,moglob-street-quest,moglob-aerial,moglob-aerial-quest').split(',')
  let dist = o.dist
  if (!dist) {
    dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-draws-'))
    console.log('Building into ' + dist)
    execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], {
      cwd: ROOT,
      stdio: 'inherit',
    })
  }
  const browser = await chromium.launch({
    executablePath: findChromium(),
    args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
  })
  const out = []
  try {
    for (const id of only) {
      const scenario = catalogue.scenarios.find((s) => s.id === id)
      if (!scenario) throw Error('No scenario ' + id)
      process.stdout.write(id + ' ... ')
      const r = await runOne(browser, dist, scenario)
      const s = summarise(r)
      s.governorVertices = r.governorVertices
      if (r.batch) {
        // Batch update times in the measured frames: count, p95 and max (ms; software renderer, relative only).
        const t = (list) => {
          const v = [...list].sort((a, b) => a - b)
          return { n: v.length, p95: v[Math.max(0, Math.ceil(0.95 * v.length) - 1)] ?? 0, max: v[v.length - 1] ?? 0 }
        }
        s.batch = { cells: r.batch.cells, terrain: r.batch.terrain, cellTimes: t(r.batch.times.cells), terrainTimes: t(r.batch.times.terrain) }
      }
      out.push(s)
      console.log(s.frames + ' frames\n\n' + table(s) + '\n' + (s.batch ? '\nBatch: ' + JSON.stringify(s.batch) + '\n' : ''))
    }
  } finally {
    await browser.close()
  }
  if (o.out) fs.writeFileSync(o.out, JSON.stringify(out, null, 1) + '\n')
}
