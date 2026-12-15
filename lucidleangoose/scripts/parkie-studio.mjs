#!/usr/bin/env node
// Studio captures and SDF fields-pass cost of the parking bot (docs/parkie-20261215.md),
// and of the old Crumble for comparison. The engine's own field pass (field-gpu.js)
// draws the bot as a field fleet of one (field-fleet.js: env 5, hard surfaces with the
// 'rust' finish, the world's sun) on a grey ground slab, with no page UI.
// Headless Chromium headless shell, WebGPU on Dawn's SwiftShader adapter, ?offscreen readback.
//   node scripts/parkie-studio.mjs --out <dir> --views a,b,c [--size 480x480] [--night]
//        writes <id>-front|side|threeq|back|pose|phone.jpg for each document
//   node scripts/parkie-studio.mjs --out <dir> --cost [--size 960x600] [--samples 9]
//        writes cost.json: median of the SDF fields pass (?gputime=split) for the bot and the
//        old Crumble at near, mid and far (by screen height), and Crumble at 30, 80 and 250 m
// Documents: a, b, c are docs/parkie/concepts/<id>.json (posed by parkie-pose.js when they
// have channels); bot is public/characters/parkie.json. SOFTWARE RENDERER: relative numbers only.
import { mkdirSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}
const OUT = resolve(arg('out', 'docs/parkie/captures/run'))
const COST = process.argv.includes('--cost')
const [W, H] = arg('size', COST ? '960x600' : '480x480').split('x').map(Number)
const SAMPLES = Number(arg('samples', 9))
const NIGHT = process.argv.includes('--night')
const ROOT = new URL('..', import.meta.url)
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
})
const types = { js: 'application/javascript', mjs: 'application/javascript', json: 'application/json' }
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
      })
    const m = /^\/(src|public|docs\/parkie|node_modules\/three)\/[a-z0-9_./-]+\.(m?js|json)$/i.exec(path)
    if (!m) return route.abort()
    return route.fulfill({ contentType: types[m[2]], body: await readFile(new URL('.' + path, ROOT)) })
  })
  await page.goto('https://lucid.test/?offscreen&gputime=split')
  const info = await page.evaluate(
    async ({ W, H, NIGHT }) => {
      const { fieldStage } = await import('/src/engine/field-gpu.js')
      const { implicit } = await import('/src/engine/implicit.js')
      const { compileField } = await import('/src/engine/field-program.js')
      const { fleetObject, DAY_LIGHT } = await import('/src/engine/field-fleet.js')
      const { parkiePose } = await import('/src/worlds/parkie-pose.js')
      const { crumblePose } = await import('/src/worlds/crumble-pose.js')
      const { PerspectiveCamera, Scene, Group, Quaternion, Vector3 } = await import('three')
      const scene = new Scene()
      const ground = implicit({
        title: 'Ground',
        version: '2.0',
        fieldVersion: 1,
        root: { type: 'box', params: { size: [40, 0.5, 40] }, material: { color: [0.34, 0.34, 0.33] }, transform: { translate: [0, -0.5, 0] } },
      })
      scene.add(ground)
      const docs = {}
      for (const id of ['a', 'b', 'c']) docs[id] = await (await fetch('/docs/parkie/concepts/' + id + '.json')).json().catch(() => null)
      docs.bot = await (await fetch('/public/characters/parkie.json')).json()
      const night = { sun: [-0.3, 0.5, 0.4], key: [0.05, 0.065, 0.1], ambient: 0.12, zenith: [0.02, 0.03, 0.06] }
      const fleets = {}
      for (const [id, doc] of Object.entries(docs)) {
        if (!doc) continue
        const program = compileField(doc)
        const object = fleetObject(program, 1, 'studio ' + id)
        object.fieldFleet.count = 1
        object.fieldFleet.light = NIGHT ? night : DAY_LIGHT
        object.fieldFleet.lights[0] = NIGHT ? 1 : 0.4
        object.fieldFleet.lights[1] = doc.params?.wear?.value ?? 0
        object.visible = false
        scene.add(object)
        fleets[id] = { doc, program, object }
      }
      const crumbleDoc = await (await fetch('/public/wildlife/crumble.json')).json()
      const giant = implicit(crumbleDoc)
      const giantRoot = new Group()
      giantRoot.add(giant)
      giantRoot.visible = false
      scene.add(giantRoot)
      const world = { scene, character: true, time: 0 }
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      let error
      const stage = await fieldStage(canvas, (e) => (error = e))
      if (!stage.readback) throw Error('Expected SwiftShader readback (?offscreen).')
      const camera = new PerspectiveCamera(34, W / H, 0.05, 900)
      async function frame() {
        const t0 = performance.now()
        stage.render(world, camera)
        while (stage.pending) await new Promise((r) => setTimeout(r, 1))
        if (error) throw error
        return performance.now() - t0
      }
      function aim(target, dist, az, el) {
        const r = Math.PI / 180
        camera.position.set(
          target[0] + dist * Math.cos(el * r) * Math.sin(az * r),
          target[1] + dist * Math.sin(el * r),
          target[2] + dist * Math.cos(el * r) * Math.cos(az * r),
        )
        camera.lookAt(...target)
      }
      function show(id, pose) {
        for (const [k, f] of Object.entries(fleets)) {
          f.object.visible = k === id
          if (k === id && f.doc.channels) f.program.update({ ...f.doc.channels, ...parkiePose(pose ?? { time: 1.2 }) })
        }
        giantRoot.visible = id === 'crumble'
        delete world.crumble
        if (id === 'crumble') {
          world.crumble = { yaw: 0 }
          giant.setChannels(crumblePose(pose ?? { time: 1.2 }))
        }
      }
      window.capture = async (spec) => {
        show(spec.id, spec.pose)
        camera.fov = spec.fov ?? 34
        camera.aspect = W / H
        camera.updateProjectionMatrix()
        aim(spec.target, spec.dist, spec.az, spec.el)
        await frame()
        return canvas.toDataURL('image/jpeg', 0.9)
      }
      window.cost = async (spec, n) => {
        show(spec.id, spec.pose)
        ground.visible = false
        camera.fov = 60
        camera.aspect = W / H
        camera.updateProjectionMatrix()
        aim(spec.target, spec.dist, spec.az, spec.el)
        stage.timing.reset()
        const wall = []
        for (let i = 0; i < n; i++) {
          if (spec.id === 'crumble') giant.setChannels(crumblePose({ ...spec.pose, time: i * 0.05 }))
          else fleets[spec.id].program.update({ ...fleets[spec.id].doc.channels, ...parkiePose({ ...spec.pose, time: i * 0.05 }) })
          wall.push(await frame())
        }
        wall.sort((a, b) => a - b)
        await new Promise((r) => setTimeout(r, 200))
        ground.visible = true
        return { wallMedianMs: +wall[n >> 1].toFixed(1), timing: stage.timing.lines() }
      }
      const counts = {}
      for (const [k, f] of Object.entries(fleets)) counts[k] = { primitives: f.program.count, regions: f.program.groups.length }
      counts.crumble = { primitives: giant.program.count, regions: giant.program.groups.length }
      return { mode: stage.fieldMode, counts }
    },
    { W, H, NIGHT },
  )
  const save = async (name, spec) => {
    const url = await page.evaluate((s) => window.capture(s), spec)
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'))
  }
  if (process.argv.includes('--poses')) {
    const target = [0, 1.05, 0]
    const tag = NIGHT ? '-night' : ''
    const poses = {
      rest: { time: 1.2 },
      'walk-1': { distance: 0.1, speed: 0.45, time: 1 },
      'walk-2': { distance: 0.26, speed: 0.45, time: 1 },
      'walk-3': { distance: 0.42, speed: 0.45, time: 1 },
      'walk-4': { distance: 0.56, speed: 0.45, time: 1 },
      wave: { time: 2.0, wave: 1, scowl: 0.7 },
      block: { time: 2.0, block: 1, scowl: 1 },
      'whack-wind': { time: 2.0, whack: 0.48, scowl: 1 },
      'whack-hit': { time: 2.0, whack: 0.74, scowl: 1 },
      grumble: { time: 2.03, grumble: 1, scowl: 1 },
      startle: { time: 2.0, startle: 1 },
      'flicker-off': { time: 2.0, flicker: 0.05, scowl: 0.9 },
    }
    for (const [name, pose] of Object.entries(poses)) await save('bot-' + name + tag, { id: 'bot', target, dist: 4.6, az: name.startsWith('walk') ? 90 : 30, el: 8, pose })
    await save('bot-close' + tag, { id: 'bot', target: [0, 1.65, 0], dist: 1.6, az: 20, el: 4, pose: { time: 1.2, scowl: 0.8 } })
  } else if (!COST) {
    const ids = arg('views', 'a,b,c').split(',')
    const target = [0, 1.15, 0]
    for (const id of ids) {
      const tag = NIGHT ? '-night' : ''
      await save(id + '-front' + tag, { id, target, dist: 5.2, az: 0, el: 6 })
      await save(id + '-side' + tag, { id, target, dist: 5.2, az: 90, el: 6 })
      await save(id + '-threeq' + tag, { id, target, dist: 5.2, az: 38, el: 12 })
      await save(id + '-back' + tag, { id, target, dist: 5.2, az: 200, el: 10 })
      await save(id + '-pose' + tag, { id, target, dist: 5.2, az: 25, el: 8, pose: { time: 2.0, wave: 1, scowl: 1, grumble: 0 } })
      // phone size: the bot about 30% of a phone's height (the same frame, scaled down later)
      await save(id + '-phone' + tag, { id, target: [0, 1.1, 0], dist: 6.5, az: 30, el: 10, fov: 50 })
    }
  } else {
    const fov = 60,
      k = H / (2 * Math.tan(((fov / 2) * Math.PI) / 180))
    // distance at which an object `h` metres tall fills `f` of the screen height
    const at = (h, f) => +(h / (f * H) * k).toFixed(2)
    const BOT = 2.0,
      GIANT = 24
    const rows = []
    const run = async (label, spec) => {
      const r = await page.evaluate(([s, n]) => window.cost(s, n), [spec, SAMPLES])
      const line = r.timing.find((l) => /SDF fields pass/.test(l)) ?? ''
      rows.push({ label, dist: spec.dist, wallMedianMs: r.wallMedianMs, fields: line })
      console.log(label, spec.dist, r.wallMedianMs, line)
    }
    for (const [name, f] of [['near', 0.3], ['mid', 0.1], ['far', 0.03]]) {
      await run('bot ' + name, { id: 'bot', target: [0, 1.0, 0], dist: at(BOT, f), az: 45, el: 12, pose: { distance: 3, speed: 0.55, wave: 0 } })
      await run('crumble ' + name, { id: 'crumble', target: [0, 12.5, 0], dist: at(GIANT, f), az: 45, el: 12, pose: { distance: 42, speed: 3.8 } })
    }
    for (const d of [30, 80, 250]) await run('crumble at ' + d + ' m', { id: 'crumble', target: [0, 12.5, 0], dist: d, az: 45, el: 12, pose: { distance: 42, speed: 3.8 } })
    for (const d of [30, 80, 250]) await run('bot at ' + d + ' m', { id: 'bot', target: [0, 1.0, 0], dist: d, az: 45, el: 12, pose: { distance: 3, speed: 0.55 } })
    writeFileSync(join(OUT, 'cost.json'), JSON.stringify({ size: [W, H], fov, samples: SAMPLES, ...info, rows, errors }, null, 2) + '\n')
  }
  console.log(JSON.stringify({ ...info, errors }, null, 2))
} finally {
  await browser.close()
}
