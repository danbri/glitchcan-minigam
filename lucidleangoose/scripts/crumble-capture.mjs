#!/usr/bin/env node
// Studio captures and SDF pass cost of Crumble and Bramble, for the model
// review in docs/crumble-20261214.md. The engine's own field pass
// (field-gpu.js) draws the two actors on a ground slab, with no page UI.
// Headless Chromium 1243, WebGPU on Dawn's SwiftShader adapter, ?offscreen
// readback (docs/floating-origin-20261214.md, "Headless render check").
//   node scripts/crumble-capture.mjs --out docs/crumble/captures/<label> [--size 640x480] [--samples 9]
//        [--root <checkout>] [--cost-only]
// Writes view-01..06 (Crumble, six fixed angles, standing), walk-01..08
// (side view, one stride; the actor moves over
// a striped ground and the camera stays still), stomp-01..04, bramble-01..06, bramble-walk-01..08,
// pair-01, and cost.json (wall ms per frame on SwiftShader, GPU timestamps
// of the SDF pass when the adapter has them; the actor alone, no ground). Names carry no subject words.
import { mkdirSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1]
}
const OUT = resolve(arg('out', 'docs/crumble/captures/run'))
const [W, H] = arg('size', '640x480').split('x').map(Number)
const SAMPLES = Number(arg('samples', 9))
const COST_ONLY = process.argv.includes('--cost-only')
// --root serves the engine and model sources from another checkout (a git
// worktree of an older commit), for before/after pairs from one harness.
const ROOT = arg('root') ? new URL('file://' + resolve(arg('root')) + '/') : new URL('..', import.meta.url)
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM ||
    '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  args: [
    '--enable-unsafe-webgpu',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
  ],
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
    const m = /^\/(src|scripts\/fields|public|node_modules\/three)\/[a-z0-9_./-]+\.(m?js|json)$/i.exec(path)
    if (!m) return route.abort()
    const body = await readFile(new URL('.' + path, ROOT))
    return route.fulfill({ contentType: types[m[2]], body })
  })
  await page.goto('https://lucid.test/?offscreen&gputime=split')
  const info = await page.evaluate(
    async ({ W, H }) => {
      const { fieldStage } = await import('/src/engine/field-gpu.js')
      const { implicit } = await import('/src/engine/implicit.js')
      const { crumblePose, crumbleStride } = await import('/src/worlds/crumble-pose.js')
      const { streetBody, streetPose } = await import('/src/worlds/bramble-body.js')
      const { bramble } = await import('/src/worlds/donkey.js')
      const crumbleDoc = await (await fetch('/public/wildlife/crumble.json')).json()
      const { PerspectiveCamera, Scene, Group } = await import('three')
      const scene = new Scene()
      // A slab with dark stripes every 2.5 m across the walking direction
      // (+Z): a planted sole holds still against a stripe.
      const stripe = (z) => ({
        type: 'box',
        params: { size: [24, 0.02, 0.12] },
        material: { color: [0.2, 0.2, 0.2] },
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
              params: { size: [60, 0.5, 60] },
              material: { color: [0.36, 0.35, 0.33] },
              transform: { translate: [0, -0.5, 0] },
            },
            ...Array.from({ length: 17 }, (_, i) => stripe(-20 + 2.5 * i)),
          ],
        },
      })
      const giant = implicit(crumbleDoc)
      const donkey = implicit(streetBody(bramble))
      const giantRoot = new Group(),
        donkeyRoot = new Group()
      giantRoot.add(giant)
      donkeyRoot.add(donkey)
      scene.add(ground, giantRoot, donkeyRoot)
      const world = { scene, character: true, crumble: { yaw: 0 }, bramble: {}, time: 0 }
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      let error
      const stage = await fieldStage(canvas, (e) => (error = e))
      if (!stage.readback) throw Error('Expected SwiftShader readback (?offscreen).')
      const camera = new PerspectiveCamera(34, W / H, 0.05, 900)
      const show = (a, b) => {
        giantRoot.visible = a
        donkeyRoot.visible = b
      }
      async function frame() {
        const t0 = performance.now()
        stage.render(world, camera)
        while (stage.pending) await new Promise((r) => setTimeout(r, 1))
        if (error) throw error
        return performance.now() - t0
      }
      // Orbit about a target: azimuth from +Z (front) towards +X, elevation up.
      function aim(target, dist, az, el) {
        const r = Math.PI / 180
        camera.position.set(
          target[0] + dist * Math.cos(el * r) * Math.sin(az * r),
          target[1] + dist * Math.sin(el * r),
          target[2] + dist * Math.cos(el * r) * Math.cos(az * r),
        )
        camera.lookAt(...target)
      }
      // The furnace light, as src/worlds/crumble.js sets it (ignored by older engines).
      const light = (s) => {
        giant.fieldLight = [s.chest[0], s.chest[1] + 0.1, s.chest[2] + 4.6, 5.5 * s.flame]
      }
      window.capture = async (spec) => {
        show(spec.giant, spec.donkey)
        world.time = spec.time ?? 0
        giantRoot.position.set(0, 0, spec.giantZ ?? 0)
        if (spec.giant) light(giant.setChannels(crumblePose(spec.pose ?? {})).signals)
        if (spec.donkey) {
          donkeyRoot.position.set(...(spec.donkeyAt ?? [0, 0, spec.donkeyZ ?? 0]))
          donkey.setChannels(streetPose(spec.donkeyPose ?? {}))
        }
        aim(spec.target, spec.dist, spec.az, spec.el)
        await frame()
        return canvas.toDataURL('image/jpeg', 0.9)
      }
      window.cost = async (spec, n) => {
        show(spec.giant, spec.donkey)
        ground.visible = false
        donkeyRoot.position.set(0, 0, 0)
        giantRoot.position.set(0, 0, 0)
        aim(spec.target, spec.dist, spec.az, spec.el)
        stage.timing.reset()
        const wall = []
        for (let i = 0; i < n; i++) {
          if (spec.giant) light(giant.setChannels(crumblePose({ ...spec.pose, time: i * 0.05 })).signals)
          wall.push(await frame())
        }
        wall.sort((a, b) => a - b)
        await new Promise((r) => setTimeout(r, 200))
        ground.visible = true
        return {
          wallMedianMs: +wall[n >> 1].toFixed(1),
          timing: stage.timing.lines(),
        }
      }
      return {
        stride: crumbleStride,
        mode: stage.fieldMode,
        software: stage.software ?? null,
        giant: { shapes: giant.program.count, groups: giant.program.groups.length },
        donkey: { shapes: donkey.program.count, groups: donkey.program.groups.length },
      }
    },
    { W, H },
  )
  const save = async (name, spec) => {
    if (COST_ONLY) return
    const url = await page.evaluate((s) => window.capture(s), spec)
    writeFileSync(join(OUT, name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'))
  }
  const giantView = { giant: true, donkey: false, target: [0, 12.5, 0], dist: 56 }
  const angles = [
    [0, 8],
    [45, 12],
    [90, 4],
    [150, 10],
    [200, 6],
    [320, 38],
  ]
  for (const [i, [az, el]] of angles.entries())
    await save('view-0' + (i + 1), { ...giantView, az, el, pose: { time: 1.2 } })
  // One full stride (both feet) at walking speed, seen from the side.
  const stride = info.stride
  for (let i = 0; i < 8; i++) {
    const distance = 4 * stride + (i * stride) / 8
    await save('walk-0' + (i + 1), {
      ...giantView,
      giantZ: distance - 4.5 * stride,
      target: [0, 12.5, 0],
      az: 90,
      el: 3,
      time: distance / 3.8,
      pose: { time: distance / 3.8, distance, speed: 3.8 },
    })
  }
  // The stomp in four beats: crouch, rise, the held top, the slam a moment
  // after impact (the left foot down, the shell still wobbling).
  const beats = [
    { alert: 0.35, speed: 1.2 },
    { alert: 0.7, speed: 0.3 },
    { alert: 1, speed: 0 },
    { alert: 0, speed: 0, shock: 0.18 },
  ]
  for (const [i, b] of beats.entries()) {
    await save('stomp-0' + (i + 1), {
      ...giantView,
      target: [0, 14, 0],
      dist: 60,
      az: 30,
      el: 8,
      pose: { time: 3 + i * 0.3, distance: 4 * stride + 2, ...b },
    })
  }
  const donkeyView = { giant: false, donkey: true, target: [0, 1.05, 0], dist: 6.4 }
  for (const [i, [az, el]] of angles.entries())
    await save('bramble-0' + (i + 1), { ...donkeyView, az, el, time: 1.2, donkeyPose: { time: 1.2 } })
  for (let i = 0; i < 8; i++) {
    const distance = 8 + (i * 2.04) / 8
    await save('bramble-walk-0' + (i + 1), {
      ...donkeyView,
      donkeyZ: distance - 9,
      az: 90,
      el: 3,
      time: distance / 3.8,
      donkeyPose: { time: distance / 3.8, distance, speed: 3.8 },
    })
  }
  await save('pair-01', {
    giant: true,
    donkey: true,
    donkeyAt: [9, 0, 3],
    target: [2, 9, 2],
    dist: 58,
    az: 35,
    el: 10,
    time: 2,
    pose: { time: 2, distance: 42, speed: 3.8 },
    donkeyPose: { time: 2, distance: 9, speed: 3.8 },
  })
  const cost = {
    size: [W, H],
    samples: SAMPLES,
    adapter: 'Dawn SwiftShader (CPU), Chromium 1243 headless shell',
    ...info,
    crumble: await page.evaluate(
      ([s, n]) => window.cost(s, n),
      [{ ...giantView, az: 45, el: 12, pose: { distance: 42, speed: 3.8 } }, SAMPLES],
    ),
    bramble: await page.evaluate(
      ([s, n]) => window.cost(s, n),
      [{ ...donkeyView, az: 45, el: 12 }, SAMPLES],
    ),
    errors,
  }
  writeFileSync(join(OUT, 'cost.json'), JSON.stringify(cost, null, 2) + '\n')
  console.log(JSON.stringify(cost, null, 2))
} finally {
  await browser.close()
}
