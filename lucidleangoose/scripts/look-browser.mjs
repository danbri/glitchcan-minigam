// Phone-size captures of the looks the compositor chooses (docs/compositor-20261215.md, section 13): #titancity and
// #expedition at market_1, the river at sunset and the cab rank at dusk in #moglob, Earth -1, and #dragon. vite build
// into a scratch folder (never app/), Chromium headless shell with WebGPU on SwiftShader, requests answered from the
// build and the local londat and Moglob clones (as compositor-browser.mjs). Writes <out>/<scene>.jpg and
// <out>/look-browser.json (the look each scene resolved, page errors). SOFTWARE RENDERING: pictures, not speed.
//   node scripts/look-browser.mjs --out <dir> [--dist <built app>] [--scenes a,b] [--settle 6000] [--comps plain,main@person.finish:day,nofocus]
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const arg = (n, d = null) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : d
}
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
const out = path.resolve(arg('out') ?? path.join(os.tmpdir(), 'looks'))
fs.mkdirSync(out, { recursive: true })
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-look-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const W = Number(arg('width', 390)),
  H = Number(arg('height', 844))
const SETTLE = Number(arg('settle', 6000))
const COMPS = arg('comps') ? arg('comps').split(',') : []
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const SCENES = [
  { name: 'titancity-market_1', route: '#titancity?place=market_1' },
  { name: 'expedition-market_1', route: '#expedition?place=market_1', expedition: true },
  { name: 'titancity-market_1-night', route: '#titancity?place=market_1', time: 'night' },
  // like with like: #titancity at Drift's own address of market_1 (the view #expedition opens at), day and night;
  // #expedition's night is its third time of day (its Time of day button twice: Amber day, Saturnshine, Moonglow night)
  { name: 'titancity-market_1_stalls', route: '#titancity?place=market_1_stalls' },
  { name: 'titancity-market_1_stalls-night', route: '#titancity?place=market_1_stalls', time: 'night' },
  { name: 'expedition-market_1-night', route: '#expedition?place=market_1', expedition: true, clicks: ['#bTime', '#bTime'] },
  // Conway Corner: the towers' Life boards (life-board.js) beside Drift's own
  { name: 'titancity-conway_corner-night', route: '#titancity?place=conway_corner', time: 'night' },
  { name: 'expedition-conway_corner-night', route: '#expedition?place=conway_corner', expedition: true, clicks: ['#bTime', '#bTime'] },
  // Drift's own city shader (scene.wgsl), not the compact fallback a software adapter gets by default (expedition.js
  // enterCity: software means 'compact'); Lite is what an iPhone gets. Drift's governor kept at 0.66 or more
  // (localStorage drift.sharp, its View > Sharper), so its bloom is in the pixels a phone would have.
  { name: 'expedition-lite-market_1', route: '#expedition?place=market_1&graphics=lite', expedition: true },
  { name: 'expedition-lite-market_1-night', route: '#expedition?place=market_1&graphics=lite', expedition: true, clicks: ['#bTime', '#bTime'] },
  { name: 'expedition-lite-conway_corner-night', route: '#expedition?place=conway_corner&graphics=lite', expedition: true, clicks: ['#bTime', '#bTime'] },
  { name: 'titancity-conway_corner', route: '#titancity?place=conway_corner' },
  // the space view: Saturn edge-on rings, Drift's two moons (titan-city.js applySky, gpu-ocean.js)
  { name: 'titancity-saturn-day', route: '#titancity?place=conway_corner', aim: 'planet' },
  { name: 'titancity-saturn-night', route: '#titancity?place=conway_corner', time: 'night', aim: 'planet' },
  { name: 'titancity-moons-night', route: '#titancity?place=conway_corner', time: 'night', aim: 'moon0' },
  // the same space view on the WebGL2 fallback (gl-stage.js bakes nature.js skyCube from the preset)
  { name: 'titancity-saturn-day-webgl2', route: '#titancity?place=conway_corner&renderer=webgl2', aim: 'planet' },
  { name: 'titancity-moons-night-webgl2', route: '#titancity?place=conway_corner&renderer=webgl2', time: 'night', aim: 'moon0' },
  // Titan from 1,500 km over the city (Drift's orbit stop): the haze aloft (HAZE_HIGH) over the ground
  { name: 'titancity-orbit', route: '#titancity?place=conway_corner', go: { lat: 58, lon: 42, alt_m: 1500000, instant: true } },
  { name: 'expedition-lite-conway_corner', route: '#expedition?place=conway_corner&graphics=lite', expedition: true },
  { name: 'moglob-river-sunset', route: '#moglob?view=aerial', go: { lon: -0.026583, lat: 51.504111, range_m: 900, pitch_deg: 12, heading_deg: 60 }, time: '2026-12-14T15:45Z' },
  { name: 'moglob-cab-rank-dusk', route: '#moglob?view=aerial', go: { lon: -0.0195, lat: 51.5049, height_m: 2, range_m: 160, pitch_deg: 6, heading_deg: 250 }, time: '2026-12-14T16:05Z' },
  { name: 'moglob-greenwich-morning', route: '#moglob?view=aerial', go: { lon: -0.0005, lat: 51.4826, range_m: 700, pitch_deg: 14, heading_deg: 340 }, time: '2026-12-14T09:10Z' },
  { name: 'earth-1', route: '#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25' },
  { name: 'dragon', route: '#dragon' },
]
const want = arg('scenes') ? arg('scenes').split(',') : SCENES.map((s) => s.name)
const report = { when: new Date().toISOString(), software: true, viewport: [W, H], scenes: [] }

async function open(route) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  page.on('console', (m) => {
    const t = m.text()
    if (m.type() === 'error' || /WGSL|GPUValidationError|Invalid|shader/i.test(t)) errors.push(m.type() + ': ' + t.slice(0, 400))
  })
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    let file = null
    if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/')) file = path.join(londat, p.slice('/londat/'.length))
    else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
    else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file })
  })
  await page.addInitScript(() => {
    try {
      localStorage.setItem('drift.sharp', '1')
    } catch {}
  })
  await page.goto('https://goose.test/?offscreen' + route)
  return { page, context, errors }
}
async function drawn(page, n = 3, timeout = 400000) {
  // the WebGL2 stage has no GPU timing: count animation frames there
  if (!(await page.evaluate(() => !!window.lucidGoose?.timing)))
    return page.evaluate((n) => new Promise((ok) => { let k = 0; const f = () => (++k > n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f) }), n + 1)
  await page.evaluate(() => window.lucidGoose?.timing?.reset('page'))
  await page.waitForFunction((n) => (window.lucidGoose?.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout, polling: 250 })
}

for (const sc of SCENES.filter((s) => want.includes(s.name))) {
  let ctx = null
  const row = { name: sc.name, route: sc.route }
  try {
    const { page, context, errors } = await open(sc.route)
    ctx = context
    if (sc.expedition) {
      // #expedition is Drift's own page (its renderer, not the compositor): wait for its frames.
      await page.waitForTimeout(Number(process.env.EXP_WAIT ?? 25) * 1000)
      await page.keyboard.press('Escape').catch(() => {})
      for (const c of sc.clicks ?? []) {
        // a control inside Drift's shadow root (Playwright's CSS locators pierce it); the controls show on any input
        await page.mouse.move(W / 2, H / 2)
        await page.locator(c).first().dispatchEvent('click', {}, { timeout: 20000 }).catch((e) => (row.click = String(e.message).slice(0, 200)))
        await page.waitForTimeout(SETTLE * 2)
      }
      if (sc.clicks) row.time = await page.locator('#vTime').first().textContent({ timeout: 5000 }).catch(() => null)
      await page.waitForTimeout(SETTLE * 3)
    } else {
      await page.waitForFunction(() => window.ready && window.lucidGoose?.compositor && window.player?.world, null, { timeout: 400000, polling: 500 })
      await drawn(page, 2)
      row.moved = await page.evaluate(async (sc) => {
        const t = window.lucidGoose.tools
        const done = []
        for (const [name, args] of [sc.go && ['go_to', { ...sc.go, animate: false }], sc.time && ['set_time', { time: sc.time }]].filter(Boolean))
          try {
            await t.call(name, args)
            done.push(name + ' ok')
          } catch (e) {
            try {
              const { animate, ...rest } = args
              await t.call(name, rest)
              done.push(name + ' ok (second try)')
            } catch (e2) {
              done.push(name + ': ' + String(e2?.message || e2).slice(0, 160))
            }
          }
        // aim: turn the camera to a sky direction of the world's preset ('planet', or 'moon0', 'moon1'), keeping
        // its distance to the target (the space view: Saturn and the moons)
        if (sc.aim) {
          const pl = window.player
          const pr = pl.world.preset ?? {}
          const dir = sc.aim === 'planet' ? pr.planet : pr.moons?.[Number(sc.aim.slice(4))]?.dir
          if (dir) {
            const c = pl.controls
            const d = c.getDistance()
            const n = Math.hypot(...dir)
            c.target.set(...dir.map((v, i) => pl.camera.position.getComponent(i) + (v / n) * d))
            c.update()
            done.push('aim ' + sc.aim)
          } else done.push('aim ' + sc.aim + ': no direction')
        }
        return done
      }, sc)
      await page.waitForTimeout(SETTLE)
      await drawn(page, 3)
      await page.waitForTimeout(1500)
      await drawn(page, 2)
      row.compositor = await page.evaluate(() => {
        const g = window.lucidGoose.compositor.get()
        return { short: g.short, tier: g.tier, look: g.look ?? null, place_time: g.place_time ?? null, scene_target: g.scene_target ?? null }
      })
    }
    await page.evaluate(() => {
      const e = document.querySelector('#lite-reason')?.parentElement?.closest('[id]')
      if (e) e.hidden = true
    })
    await page.screenshot({ path: path.join(out, sc.name + '.jpg'), type: 'jpeg', quality: 80 })
    // --comps: the same view under other compositor graphs (short forms), one picture each
    if (!sc.expedition && COMPS.length) {
      row.comps = []
      for (const c of COMPS) {
        // nofocus: the default graph with the finish's depth of field off (to see the content sharp)
        await page.evaluate(
          (c) =>
            window.lucidGoose.compositor.set(
              c === 'nofocus'
                ? { nodes: [{ id: 'scene', type: 'layers' }, { id: 'you', type: 'camera', camera: 'person', in: ['scene'] }, { id: 'finish', type: 'finish', focus: 'off', in: ['you'] }, { id: 'main', type: 'main', in: ['finish'] }] }
                : c,
            ),
          c,
        )
        await drawn(page, 2)
        const look = await page.evaluate(() => window.lucidGoose.compositor.get().look)
        await page.screenshot({ path: path.join(out, sc.name + '~' + c.replace(/[^A-Za-z0-9_.-]+/g, '_') + '.jpg'), type: 'jpeg', quality: 80 })
        row.comps.push({ comp: c, look })
      }
    }
    row.errors = errors
  } catch (e) {
    row.failed = String(e?.message || e).slice(0, 400)
  } finally {
    await ctx?.close()
  }
  report.scenes.push(row)
  console.error(JSON.stringify(row))
}
fs.writeFileSync(path.join(out, 'look-browser.json'), JSON.stringify(report, null, 1))
await browser.close()
