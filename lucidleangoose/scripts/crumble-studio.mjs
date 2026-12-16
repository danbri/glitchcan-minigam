#!/usr/bin/env node
// Studio captures and field-pass cost for Crumble
// (docs/crumble-c-anatomy-20261215.md). The engine's own field pass (field-gpu.js)
// draws one Lucid field on a plaza slab, no page UI. Headless Chromium 1243,
// WebGPU on Dawn's SwiftShader adapter, ?offscreen readback.
//   node scripts/crumble-studio.mjs <jobs.json> --out <dir> [--size 512x640] [--root <checkout>]
// jobs.json: { "shots": [ { "name", "doc": "<path from the root>", "pose": {..} | null,
//   "target": [x,y,z], "dist", "az", "el", "fov", "time", "night": bool, "far": bool } ],
//   "cost": [ { "name", "doc", "sim", "target", "dist", "az", "el", "frames" } ],
//   "ab": [ { "name", "a": <spec>, "b": <spec>, "frames": 30, "block": 6, "drop": 2 } ] }
// "study": an optional name. Adds capture.json with frame hashes and queue counts.
// "position" in a shot translates the actor in metres, leaving the camera and slab fixed.
// "old": true in a spec draws without the character light, as the old Crumble was.
// A spec with "sim": { "time", "speed", "alert", "look" } runs the muscle-driven
// anatomy (src/worlds/crumble-c-body.js) from rest to that time at 60 Hz and sets
// the field's channels from it; cost frames step it on by 1/60 s each. "gpu": s in such a spec solves the
// soft layer (muscle bellies, fat) on the GPU for the last s seconds (soft-runner.js), as the live page does.
// A shot with "channels": { name: value } sets the document's channels (a pose computed outside the page).
// A spec with "jelly": { "seconds", "gpu": bool } draws the jellyfish (src/worlds/jellyfish.js) after that
// many seconds of swimming, solved on the CPU or the GPU, lifted by "lift" metres over the slab; "doc" (a path
// from the root) draws another scene file of it (an earlier commit's, for a before/after A/B).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}
const JOBS = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const OUT = resolve(arg('out', 'docs/crumble/makeover/run'))
const [W, H] = arg('size', JOBS.sizePx?.join('x') ?? '512x640').split('x').map(Number)
const ROOT = arg('root') ? new URL('file://' + resolve(arg('root')) + '/') : new URL('..', import.meta.url)
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'],
})
const types = { js: 'application/javascript', mjs: 'application/javascript', json: 'application/json' }
try {
  const page = await browser.newPage()
  const errors = []
  // printed as they come too: a shader that fails to compile can leave a frame pending for ever
  const fail = (t) => (errors.push(t), console.error(t))
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && fail(m.text()))
  page.on('pageerror', (e) => fail(String(e)))
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
      })
    // /lucid/core/: the shared Lucid physics (soft-model.js, xpbd-gpu.js), beside this app in the checkout
    const m = /^\/(src|scripts\/fields|public|docs|node_modules\/three|lucid\/core)\/[a-z0-9_./-]+\.(m?js|json)$/i.exec(path)
    if (!m) return route.abort()
    const body = await readFile(new URL((m[1] === 'lucid/core' ? '..' : '.') + path, ROOT))
    return route.fulfill({ contentType: types[m[2]], body })
  })
  await page.goto('https://lucid.test/?offscreen&gputime=split')
  await page.evaluate(
    async ({ W, H }) => {
      const { fieldStage } = await import('/src/engine/field-gpu.js')
      const { implicit } = await import('/src/engine/implicit.js')
      const body = await import('/src/worlds/crumble-c-body.js')
      const { softRunner } = await import('/src/engine/characters/soft-runner.js')
      const { createJellyfish } = await import('/src/worlds/jellyfish.js')
      let sim = null,
        runner = null
      // gpu: the last seconds of the run are solved on the GPU (frames drawn, so the field pass encodes them)
      const simulate = async (spec, a, gpu) => {
        if (!sim || sim.time > spec.time + 1e-6 || gpu || runner) {
          runner?.dispose()
          runner = null
          sim = body.createCrumbleC({ settle: 0 })
        }
        while (sim.time < spec.time - (gpu ?? 0) - 1e-6) sim.step(1 / 60, spec)
        if (gpu) {
          runner = softRunner(sim.xp, { onMode: (m) => (sim.softOn = m) })
          runner.attach(a.program)
          while (sim.time < spec.time - 1e-6) {
            sim.step(1 / 60, spec)
            runner.advance(1 / 60)
            a.setChannels(body.crumbleChannels(sim))
            await frame()
          }
        } else if (a.program.gpuSkin) delete a.program.gpuSkin
        return body.crumbleChannels(sim)
      }
      const { PerspectiveCamera, Scene, Group } = await import('three')
      const scene = new Scene()
      const slab = (z) => ({
        type: 'box',
        params: { size: [40, 0.02, 0.06] },
        material: { color: [0.27, 0.27, 0.28] },
        transform: { translate: [0, 0.005, z] },
      })
      const ground = implicit({
        title: 'Ground',
        version: '2.0',
        fieldVersion: 1,
        root: {
          type: 'union',
          children: [
            {
              type: 'box',
              params: { size: [80, 0.5, 80] },
              material: { color: [0.42, 0.41, 0.4] },
              transform: { translate: [0, -0.5, 0] },
            },
            ...Array.from({ length: 13 }, (_, i) => slab(-30 + 5 * i)),
          ],
        },
      })
      const root = new Group()
      scene.add(ground, root)
      const world = { scene, character: true, crumble: { yaw: 0 }, time: 0 }
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      let error
      const stage = await fieldStage(canvas, (e) => (error = e))
      if (!stage.readback) throw Error('Expected SwiftShader readback (?offscreen).')
      const camera = new PerspectiveCamera(30, W / H, 0.05, 2000)
      const docs = new Map()
      async function actor(path) {
        if (!docs.has(path)) docs.set(path, implicit(await (await fetch('/' + path)).json()))
        const a = docs.get(path)
        root.clear()
        root.add(a)
        return a
      }
      async function frame() {
        const t0 = performance.now()
        stage.render(world, camera)
        while (stage.pending) await new Promise((r) => setTimeout(r, 1))
        if (error) throw error
        return performance.now() - t0
      }
      function aim(spec) {
        const r = Math.PI / 180,
          { target, dist, az, el } = spec
        camera.fov = spec.fov ?? 30
        camera.updateProjectionMatrix()
        camera.position.set(
          target[0] + dist * Math.cos(el * r) * Math.sin(az * r),
          target[1] + dist * Math.sin(el * r),
          target[2] + dist * Math.cos(el * r) * Math.cos(az * r),
        )
        camera.lookAt(...target)
      }
      async function setup(spec) {
        // Optional root position in metres for walking past a stationary camera.
        root.position.fromArray(spec.position ?? [0, 0, 0])
        if (spec.jelly) {
          // jelly.doc: another scene file of the jellyfish (a path from the root), for a before/after A/B
          const j = spec.jelly.doc ? createJellyfish(await (await fetch('/' + spec.jelly.doc)).json()) : createJellyfish()
          root.clear()
          root.add(j)
          j.position.y = spec.lift ?? 4
          aim(spec)
          for (let t = 0; t < spec.jelly.seconds; t += 1 / 60) {
            j.step(1 / 60)
            if (spec.jelly.gpu) await frame()
          }
          if (!spec.jelly.gpu) j.program.gpuSkin = null
          world.crumble.fieldProgram = null
          world.time = spec.time ?? 0
          return j
        }
        const a = await actor(spec.doc)
        // The old Crumble had no character light (env 4); "old": true draws it so.
        world.crumble.fieldProgram = spec.old ? null : a.program
        world.crumble.height = spec.height ?? 24
        world.time = spec.time ?? 0
        world.crumble.yaw = spec.sunYaw ?? 0
        world.crumble.night = !!spec.night
        world.crumble.light = null
        aim(spec)
        if (spec.sim) a.setChannels(await simulate(spec.sim, a, spec.gpu))
        // channels: a pose given as channel values (any field document: Squibb's flight pose strips)
        if (spec.channels) a.setChannels(spec.channels)
        world.crumble.far = spec.far ? 1 : 0
        aim(spec)
        return a
      }
      window.capture = async ({ spec, measure }) => {
        const subject = await setup(spec)
        ground.visible = spec.ground !== false
        const jpeg = () => canvas.toDataURL('image/jpeg', 0.88)
        if (!measure) {
          await frame()
          return { url: jpeg() }
        }
        const ch = stage.timing.channel('page')
        ch.draws.reset()
        ch.triangles.reset()
        let uploadBytes = 0
        const write = GPUQueue.prototype.writeBuffer
        GPUQueue.prototype.writeBuffer = function (buffer, offset, data, start = 0, size) {
          const bytes = data.BYTES_PER_ELEMENT ?? 1
          uploadBytes += size == null ? data.byteLength - start * bytes : size * bytes
          return write.apply(this, arguments)
        }
        try {
          await frame()
          return {
            url: jpeg(), fieldMode: stage.fieldMode, regions: subject.program.visibleGroups.length,
            draws: ch.draws.summary().max, triangles: ch.triangles.summary().max, uploadBytes,
            eyeM: camera.position.toArray(), targetM: spec.target, positionM: root.position.toArray(),
          }
        } finally {
          GPUQueue.prototype.writeBuffer = write
        }
      }
      // Interleaved A/B: blocks of `block` frames per arm, the first `drop` after
      // each switch left out, until each arm has `frames` kept frames (the method
      // of scripts/bench.mjs --ab). Wall time per frame includes the readback.
      window.costAB = async ({ a: A, b: B, frames = 30, block = 6, drop = 2 }) => {
        const arms = [A, B].map((spec) => ({ spec, wall: [], cpu: [], shapes: 0 }))
        ground.visible = false
        let k = 0
        while (arms.some((x) => x.wall.length < frames)) {
          const arm = arms[k++ % 2]
          const a = await setup(arm.spec)
          arm.shapes = a.program.count
          for (let i = 0; i < block; i++) {
            if (arm.spec.sim) {
              const t0 = performance.now()
              sim.step(1 / 60, arm.spec.sim)
              a.setChannels(body.crumbleChannels(sim))
              if (i >= drop) arm.cpu.push(performance.now() - t0)
            }
            const ms = await frame()
            if (i >= drop) arm.wall.push(ms)
          }
        }
        ground.visible = true
        const stat = (v) => {
          if (!v.length) return null
          v.sort((x, y) => x - y)
          return { median: +v[v.length >> 1].toFixed(3), p95: +v[Math.floor(v.length * 0.95)].toFixed(3), n: v.length }
        }
        const [ra, rb] = arms.map((x) => ({ shapes: x.shapes, wall: stat(x.wall), cpu: stat(x.cpu) }))
        return { a: ra, b: rb, ratio: +(rb.wall.median / ra.wall.median).toFixed(2) }
      }
      window.cost = async (spec) => {
        const a = await setup(spec)
        ground.visible = false
        stage.timing.reset()
        const wall = [],
          cpu = []
        for (let i = 0; i < (spec.frames ?? 9); i++) {
          if (spec.sim) {
            const t0 = performance.now()
            sim.step(1 / 60, spec.sim)
            a.setChannels(body.crumbleChannels(sim))
            cpu.push(performance.now() - t0)
          }
          wall.push(await frame())
        }
        cpu.sort((x, y) => x - y)
        wall.sort((x, y) => x - y)
        await new Promise((r) => setTimeout(r, 200))
        ground.visible = true
        return {
          shapes: a.program.count,
          groups: a.program.groups.length,
          wallMedianMs: +wall[wall.length >> 1].toFixed(1),
          cpuMedianMs: cpu.length ? +cpu[cpu.length >> 1].toFixed(3) : null,
          timing: stage.timing.lines(),
          mode: stage.fieldMode,
        }
      }
    },
    { W, H },
  )
  const frames = []
  for (const shot of JOBS.shots ?? []) {
    const { url, ...info } = await page.evaluate((s) => window.capture(s), { spec: shot, measure: !!JOBS.study })
    const jpeg = Buffer.from(url.split(',')[1], 'base64')
    writeFileSync(join(OUT, shot.name + '.jpg'), jpeg)
    if (JOBS.study) frames.push({ name: shot.name, ...info, sha256: createHash('sha256').update(jpeg).digest('hex') })
  }
  if (JOBS.study) {
    const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
    const record = {
      study: JOBS.study, revision: git('rev-parse', 'HEAD'),
      changes: git('status', '--porcelain', '--', 'src', 'scripts/crumble-*.mjs', 'public/wildlife'),
      browser: browser.version(), sizePx: [W, H], frames, errors,
    }
    writeFileSync(join(OUT, 'capture.json'), JSON.stringify(record, null, 2) + '\n')
  }
  const cost = {}
  for (const c of JOBS.cost ?? []) cost[c.name] = await page.evaluate((s) => window.cost(s), c)
  for (const c of JOBS.ab ?? []) {
    cost[c.name] = await page.evaluate((s) => window.costAB(s), c)
    console.log(c.name, JSON.stringify(cost[c.name]))
  }
  if (JOBS.cost?.length || JOBS.ab?.length) {
    const out = { size: [W, H], adapter: 'Dawn SwiftShader (CPU), Chromium 1243 headless shell', cost, errors }
    writeFileSync(join(OUT, 'cost.json'), JSON.stringify(out, null, 2) + '\n')
    console.log(JSON.stringify(out, null, 2))
  }
  if (errors.length) console.error('page errors:', errors)
} finally {
  await browser.close()
}
