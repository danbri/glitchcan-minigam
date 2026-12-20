// One full stride of a lone walker (everyone else hidden), seen from the side or the front at phone size, as a strip
// of 8 crops: the drawn figure of the near people on the shared body engine (docs/people-body-20261216.md), after
// scripts/stride-strip-browser.mjs. The world is paused and stepped by an eighth of the walker's cycle between frames.
//   --view side|front|quarter, --scale 1|2 (deviceScaleFactor), --kind casual|coat|... (the walker's outfit, if one walks)
//   --surface also checks the live near field of an Earth walker and records shoulder tilt and vertical responses
// vite build into a scratch folder (never app/), Chromium headless shell with WebGPU on Dawn's SwiftShader.
//   node scripts/people-body-browser.mjs --dist <built app> --out <file.jpg> [--hash '#titancity?place=market_1&tier=phone']
//        [--dist2 <built app> --label before,after] [--side 2.6] (m from the walker; 9 shows the middle level)
// SOFTWARE RENDERER: looks only. Skill: goose-crowds.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const arg = (n, d = null) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : d
}
const dists = [arg('dist'), arg('dist2')].filter(Boolean)
const out = arg('out', 'stride.jpg')
const hash = arg('hash', '#titancity?place=market_1&tier=phone')
const side = Number(arg('side', '2.6'))
const view = arg('view', 'side')
const dpr = Number(arg('scale', '1'))
const kind = arg('kind', null)
const surface = process.argv.includes('--surface')
const labels = (arg('label', '') || '').split(',')
const N = 8
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const rows = []
for (const dist of dists) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr })
  const page = await context.newPage()
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    const file = u.hostname === 'goose.test' ? path.join(dist, p === '/' ? 'index.html' : p) : null
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file })
  })
  await page.goto('https://goose.test/?offscreen' + hash, { timeout: 600000, waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools && window.lucidGoose.world.characterSystem, null, { timeout: 600000, polling: 500 })
  await page.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important } canvas { visibility: visible !important }' })
  await page.waitForTimeout(15000)
  const frame = () =>
    page.evaluate(async () => {
      const ch = window.player.stage.timing.channel('page')
      const n0 = ch.submit.summary()?.n ?? 0
      const end = performance.now() + 600000
      while (performance.now() < end && (ch.submit.summary()?.n ?? 0) < n0 + 2) {
        window.player.stillFrame = null
        window.lucidGoose.world.revision++
        await new Promise((f) => setTimeout(f, 100))
      }
    })
  // a walker near the eye, walking steadily (the district is built over frames: wait for its people)
  await page.waitForFunction(() => (window.lucidGoose.world.characterSystem.system?.people ?? []).some((p) => !p.indoors && p.activity === 'walk' && p.speed > 0.7 && !p.carry && p.lod !== 'hidden'), null, { timeout: 600000, polling: 1000 })
  const id = await page.evaluate((KIND) => {
    const cs = window.lucidGoose.world.characterSystem
    const sys = cs.system ?? cs.facade?.system
    let all = (sys?.people ?? []).filter((p) => !p.indoors && p.activity === 'walk' && p.speed > 0.7 && !p.carry && p.lod !== 'hidden')
    if (KIND && all.some((p) => p.dress?.outfit === KIND)) all = all.filter((p) => p.dress?.outfit === KIND)
    all.sort((a, b) => (b.px ?? 0) - (a.px ?? 0))
    return all[0]?.id ?? cs.characters(8).find((c) => c.activity === 'walk')?.id ?? null
  }, kind)
  if (!id) throw new Error('no walker')
  await page.evaluate(
    ({ id, side, view }) => {
      const w = window.lucidGoose.world, cs = w.characterSystem
      window.player.paused = true
      // nothing else moves the camera (a controller left on put it over the walker's head)
      if (window.player.controls) {
        window.player.controls.enabled = false
        window.player.controls.update = () => false
      }
      // everyone else hidden (the goose-crowds skill, "The close-up of one figure"); the district's system can be
      // rebuilt round the eye, so the person and the system are looked up again each time
      const wrap = () => {
        const sys = cs.system ?? cs.facade?.system
        if (!sys || sys.__lone) return
        sys.__lone = true
        // the software renderer's CPU is 20 to 60 times slower than a device's: the LOD budget would shrink the near
        // ring round the eye and the walker would be drawn at the middle level (capture only)
        sys.lod.budgetMs = 1e3
        const up = sys.update
        sys.update = (...a) => {
          up(...a)
          for (const q of sys.people) if (q.id !== id) q.lod = 'hidden'
        }
      }
      wrap()
      // a point of the people's frame in the world, through the facade's head()
      const W = (x, y, z) => {
        const p = cs.find(id)
        const s = [p.x, p.y, p.z]
        p.x = x
        p.y = y - p.body.H * 0.93
        p.z = z
        const r = cs.head(id)
        ;[p.x, p.y, p.z] = s
        return r
      }
      window.__aim = () => {
        wrap()
        const p = cs.find(id)
        const cam = window.player.camera, tg = window.player.controls?.target
        const a0 = view === 'front' ? 0 : view === 'quarter' ? Math.PI / 4 : Math.PI / 2
        const lx = Math.sin(p.heading + a0), lz = Math.cos(p.heading + a0)
        const e = W(p.x + lx * side, p.y + 0.95, p.z + lz * side), a = W(p.x, p.y + 0.85, p.z)
        const u0 = W(p.x, p.y, p.z), u1 = W(p.x, p.y + 1, p.z)
        cam.up.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]).normalize()
        cam.position.set(e[0], e[1], e[2])
        if (tg) tg.set(a[0], a[1], a[2])
        cam.lookAt(a[0], a[1], a[2])
        cam.updateMatrixWorld()
      }
      window.__step = (s) => {
        for (let t = 0; t < s - 1e-6; t += 1 / 60) w.step(Math.min(1 / 60, s - t))
        window.__aim()
      }
    },
    { id, side, view },
  )
  // settle the cross-fade with the eye at its place, then one stride in N steps
  for (let i = 0; i < 12; i++) await page.evaluate(() => window.__step(0.1))
  await frame()
  const T = await page.evaluate((id) => {
    const p = window.lucidGoose.world.characterSystem.find(id)
    return { T: Math.min(1.6, Math.max(0.6, (p.body.stride * p.body.leg) / Math.max(0.5, p.speed))), speed: p.speed, lod: p.lod, kind: p.dress?.outfit }
  }, id)
  console.error(dist, id, JSON.stringify(T))
  if (process.env.DEBUG_SHOT) {
    await page.screenshot({ path: process.env.DEBUG_SHOT + '-' + rows.length + '.jpg', type: 'jpeg' })
    console.error(await page.evaluate((id) => { const cs = window.lucidGoose.world.characterSystem; const p = cs.find(id); return JSON.stringify({ cam: window.player.camera.position.toArray(), head: cs.head(id), p: [p.x, p.y, p.z, p.heading, p.lod, p.activity, p.body.H] }) }, id))
  }
  const crops = []
  const samples = []
  for (let k = 0; k < N; k++) {
    await page.evaluate((s) => window.__step(s), T.T / N)
    await frame()
    if (surface) samples.push(await page.evaluate((id) => {
      const cs = window.lucidGoose.world.characterSystem
      const p = cs.find(id), state = p.nearBody?.surface
      if (!state || p.sdf.near < 0) throw Error('Expected a solved near walker with a live field')
      const { signals, visibleGroups } = cs.bodies.programs.near
      const prefix = 'p' + p.sdf.near + '_'
      const pelvis = signals[prefix + 'pelvisAt']
      // The flat cut starts the jacket at the waist. Old releases used
      // the same fixed rise above the pelvis for every walking outfit.
      const jacket = p.dress.outfit === 'coat' && visibleGroups.some(g =>
        g.shapes[0].type === 'cone' && g.shapes[0].layerId.endsWith('/Skirt'))
      const y = jacket ? signals[prefix + 'waist'][1]
        : signals[prefix + 'pelvis'][1] + .08 * (p.body.girthH ?? p.body.H) / 1.7
      const offset = state.offset
      const delta = pelvis[1] - y
      if (Math.abs(delta - .74*offset[1] - .26*offset[7]) > 1e-5) throw Error('Stale pelvis in the live field')
      return [state.bank * 180 / Math.PI, offset[1]*1000, offset[4]*1000, delta*1000].map(x => Math.round(x*100)/100)
    }, id))
    // Keep the shoulder line and both shoes when measuring the whole stride.
    crops.push(await page.screenshot({ type: 'png', clip: surface ? undefined : { x: 95, y: 200, width: 200, height: 470 } }))
  }
  if (surface) {
    console.error('Shoulder degrees, abdomen mm, ribs mm, lower torso field mm', JSON.stringify(samples))
    if (samples.some(row => !row.every(Number.isFinite)) || new Set(samples.map(row => row[3])).size < 3)
      throw Error('No varying surface response')
  }
  rows.push({ crops, meta: T })
  await context.close()
}
await browser.close()
// the strip: one row a build, N crops side by side (composed in a page, no native image tools)
const b2 = await chromium.launch({ executablePath: findChromium() })
const pg = await b2.newPage({ viewport: { width: (surface ? 280 : 200) * N, height: (surface ? 606 : 470) * rows.length }, deviceScaleFactor: dpr })
const imgs = rows.map((r) => r.crops.map((c) => 'data:image/png;base64,' + c.toString('base64')))
await pg.setContent('<body style="margin:0;background:#000">' + imgs.map((r) => '<div style="display:flex;position:relative">' + r.map((s) => `<img src="${s}" width=200 height=470>`).join('') + `<span style="position:absolute;left:6px;top:4px;color:#fff;font:bold 15px sans-serif;text-shadow:0 0 3px #000">${labels[imgs.indexOf(r)] ?? ''}</span></div>`).join('') + '</body>')
if (surface) await pg.addStyleTag({ content: 'img {width:280px;height:606px}' })
await pg.screenshot({ path: out, type: 'jpeg', quality: surface ? 90 : 72, fullPage: true })
await b2.close()
console.error('wrote', out, JSON.stringify(rows.map((r) => r.meta)))
