// One full stride of a walker, seen from the side at phone size (390 x 844), as a strip of 8 crops: the drawn
// figure, not the gait numbers (docs/market-critique-20261216.md, section 2). The world is paused and stepped by an
// eighth of the walker's cycle between frames; the eye follows at a fixed side offset.
// vite build into a scratch folder (never app/), Chromium headless shell with WebGPU on Dawn's SwiftShader.
//   node scripts/stride-strip-browser.mjs --dist <built app> --out <file.jpg> [--hash '#titancity?place=market_1&tier=phone']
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
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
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
  const id = await page.evaluate(() => {
    const cs = window.lucidGoose.world.characterSystem
    const sys = cs.system ?? cs.facade?.system
    const all = (sys?.people ?? []).filter((p) => !p.indoors && p.activity === 'walk' && p.speed > 0.7 && !p.carry && p.lod !== 'hidden')
    all.sort((a, b) => (b.px ?? 0) - (a.px ?? 0))
    return all[0]?.id ?? cs.characters(8).find((c) => c.activity === 'walk')?.id ?? null
  })
  if (!id) throw new Error('no walker')
  await page.evaluate(
    ({ id, side }) => {
      const w = window.lucidGoose.world, cs = w.characterSystem
      window.player.paused = true
      const p = cs.find(id)
      // a point of the people's frame in the world, through the facade's head()
      const W = (x, y, z) => {
        const s = [p.x, p.y, p.z]
        p.x = x
        p.y = y - p.body.H * 0.93
        p.z = z
        const r = cs.head(id)
        ;[p.x, p.y, p.z] = s
        return r
      }
      window.__aim = () => {
        const cam = window.player.camera, tg = window.player.controls?.target
        const lx = Math.cos(p.heading), lz = -Math.sin(p.heading)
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
    { id, side },
  )
  // settle the cross-fade with the eye at its place, then one stride in N steps
  for (let i = 0; i < 6; i++) await page.evaluate(() => window.__step(0.1))
  await frame()
  const T = await page.evaluate((id) => {
    const p = window.lucidGoose.world.characterSystem.find(id)
    return { T: Math.min(1.6, Math.max(0.6, (p.body.stride * p.body.leg) / Math.max(0.5, p.speed))), speed: p.speed, lod: p.lod, kind: p.dress?.outfit }
  }, id)
  console.error(dist, id, JSON.stringify(T))
  const crops = []
  for (let k = 0; k < N; k++) {
    await page.evaluate((s) => window.__step(s), T.T / N)
    await frame()
    crops.push(await page.screenshot({ type: 'png', clip: { x: 95, y: 250, width: 200, height: 420 } }))
  }
  rows.push({ crops, meta: T })
  await context.close()
}
await browser.close()
// the strip: one row a build, N crops side by side (composed in a page, no native image tools)
const b2 = await chromium.launch({ executablePath: findChromium() })
const pg = await b2.newPage({ viewport: { width: 200 * N, height: 420 * rows.length } })
const imgs = rows.map((r) => r.crops.map((c) => 'data:image/png;base64,' + c.toString('base64')))
await pg.setContent('<body style="margin:0;background:#000">' + imgs.map((r) => '<div style="display:flex">' + r.map((s) => `<img src="${s}" width=200 height=420>`).join('') + '</div>').join('') + '</body>')
await pg.screenshot({ path: out, type: 'jpeg', quality: 72, fullPage: true })
await b2.close()
console.error('wrote', out, JSON.stringify(rows.map((r) => r.meta)))
