// The Anatomy panel in a phone-size page (docs/anatomy-panel-20261215.md): captures of Crumble walking with each
// inner layer on (skin as x-ray), the skin off, the panel open with a part chosen; get_anatomy and the share link;
// interleaved A/B costs (panel off against the build with no panel code is not possible in one page, so: plain look
// and panel closed (A) against each look with the panel open (B)). vite build into a scratch folder (never app/),
// Chromium headless shell with WebGPU on SwiftShader. SOFTWARE RENDERING: pictures and ratios, not device speed.
//   node scripts/anatomy-browser.mjs --out <dir> [--dist <built app>] [--route '#crumble'] [--only captures|costs]
//     [--blocks 4] [--frames 6] [--width 390] [--height 844]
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
const out = path.resolve(arg('out') ?? path.join(os.tmpdir(), 'anatomy'))
fs.mkdirSync(out, { recursive: true })
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-anatomy-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const W = Number(arg('width', 390)),
  H = Number(arg('height', 844))
const ROUTE = arg('route', '#crumble')
const only = arg('only')
const BLOCKS = Number(arg('blocks', 4)),
  FRAMES = Number(arg('frames', 6))
const report = { when: new Date().toISOString(), software: true, viewport: [W, H], route: ROUTE, captures: [], costs: [], errors: [] }

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message))
page.on('console', (m) => {
  const t = m.text()
  if (m.type() === 'error' || /WGSL|GPUValidationError|Invalid|shader/i.test(t)) report.errors.push(m.type() + ': ' + t.slice(0, 400))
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
const q = ROUTE.includes('?') ? '&' : '?'
await page.goto('https://goose.test/?offscreen&gputime=split' + ROUTE + q + 'panel=anatomy&follow=crumble')
await page.waitForFunction(() => window.ready && window.lucidGoose?.anatomy && window.player?.world, null, { timeout: 400000, polling: 500 })
async function drawn(n = 2, timeout = 600000) {
  await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
  await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout, polling: 200 })
}
await drawn(3)
// A close side view of him, from the follow frame: about 75 m away, a little above the shoulder.
report.frame = await page.evaluate(async () => {
  const t = window.lucidGoose.tools
  try {
    return await t.call('go_to', { place: 'crumble', range_m: 75, pitch_deg: 8, heading_deg: 250, animate: false })
  } catch (e) {
    return String(e?.message || e)
  }
})
await page.evaluate(async () => {
  try {
    await window.lucidGoose.tools.call('go_to', { follow: 'crumble' })
  } catch {}
})
await page.waitForTimeout(1500)
await drawn(2)
// #crumble's camera follows him (it cannot be moved by go_to): turn it round its target to a side view.
const TURN = Number(arg('turn', 90))
const LIFT = Number(arg('lift', 1.2)) // world units up, to look over the plaza trees
report.turn = await page.evaluate(([deg, lift]) => {
  const p = window.player
  const t = p.controls.target
  const v = p.camera.position.clone().sub(t)
  v.applyAxisAngle({ x: 0, y: 1, z: 0, isVector3: true }, (deg * Math.PI) / 180)
  v.y += lift
  p.camera.position.copy(t).add(v)
  p.camera.lookAt(t)
  p.camera.updateMatrixWorld()
  return { eye: p.camera.position.toArray(), target: t.toArray() }
}, [TURN, LIFT])
await drawn(2)

// The look: the compositor's layers node, as the panel sets it.
const setLook = (skin, anatomy) =>
  page.evaluate(
    ({ skin, anatomy }) => {
      const c = window.lucidGoose.compositor
      const g = structuredClone(c.graph())
      delete g.preset
      let lay = g.nodes.find((n) => n.type === 'layers')
      if (!lay) g.nodes.unshift((lay = { id: 'scene', type: 'layers', in: [] }))
      Object.assign(lay, { skin, anatomy })
      c.set({ graph: g })
      return c.get().short
    },
    { skin, anatomy },
  )
const hideChrome = () =>
  page.evaluate(() => {
    const e = document.querySelector('#lite-reason')?.parentElement?.closest('[id]')
    if (e) e.hidden = true
  })
async function capture(name, skin, anatomy, part = null, panel = true) {
  const short = await setLook(skin, anatomy)
  await page.evaluate(
    ({ part, panel }) => {
      const a = window.lucidGoose.anatomy
      if (panel && !a.isOpen) a.open()
      if (!panel && a.isOpen) a.close()
      a.select(part)
    },
    { part, panel },
  )
  await drawn(3)
  await hideChrome()
  const file = path.join(out, 'anatomy-' + name + '.jpg')
  await page.screenshot({ path: file, type: 'jpeg', quality: 80 })
  const status = await page.evaluate(() => window.lucidGoose.anatomy.status())
  report.captures.push({ name, file, comp: short, hash: await page.evaluate(() => location.hash), status })
  console.error('capture ' + name + ' ' + short)
}

try {
  if (!only || only === 'captures') {
    await capture('solid-panel-closed', 'solid', '', null, false)
    await capture('solid-panel', 'solid', '', 'bicL')
    await capture('xray-muscles', 'ghost', 'm', 'hamL')
    await capture('xray-bones', 'ghost', 'b', 'hindL.1')
    await capture('xray-sinew', 'ghost', 's', 'deltL.t1')
    await capture('xray-fat', 'ghost', 'f', 'belly')
    await capture('xray-joints', 'ghost', 'j', 'hindL1')
    await capture('xray-all', 'ghost', 'bsfmj', 'vasL')
    await capture('skin-off-all', 'off', 'bsfmj', 'gluL')
    // pause and one step (this character only): his simulation time stops, the world's does not
    const times = () => page.evaluate(() => ({ crumble: window.player.world.anatomy.get('crumble').read().time, world: window.player.world.time }))
    const clock = { start: await times() }
    await page.evaluate(() => (window.player.world.anatomy.get('crumble').clock.paused = true))
    await drawn(2)
    clock.paused = await times()
    await drawn(2)
    clock.stillPaused = await times()
    await page.evaluate(() => window.player.world.anatomy.get('crumble').clock.stepOnce())
    await drawn(2)
    clock.afterStep = await times()
    await page.evaluate(() => {
      const c = window.player.world.anatomy.get('crumble').clock
      c.paused = false
      c.rate = 0.25
    })
    await drawn(2)
    clock.slowA = await times()
    await drawn(3)
    clock.slowB = await times()
    report.clock = clock
    report.tool = await page.evaluate(async () => {
      const r = await window.lucidGoose.anatomy.tools.call('get_anatomy', { character: 'crumble', kinds: ['muscles', 'joints'], part: 'bicL' })
      return r
    })
    report.share = await page.evaluate(async () => (await window.lucidGoose.tools.call('get_view')).share_url)
    await page.evaluate(() => (window.player.world.anatomy.get('crumble').clock.rate = 1))
  }
  if (!only || only === 'costs') {
    // A: the plain look, panel closed (what every visitor gets). B: each look with the panel open.
    const block = async (n) => {
      await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
      const t0 = Date.now()
      await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout: 600000, polling: 100 })
      const wall = (Date.now() - t0) / n
      return page.evaluate((wall) => {
        const c = window.lucidGoose.timing?.channel('page')
        const s = (r) => r?.summary() ?? null
        return { wall, gpu: s(c?.submit), encode: s(c?.encode), panel: window.lucidGoose.anatomy.status() }
      }, wall)
    }
    const med = (a) => {
      const v = a.filter((x) => x != null && Number.isFinite(x)).sort((x, y) => x - y)
      return v.length ? v[Math.floor((v.length - 1) / 2)] : null
    }
    const arms = {
      off: ['solid', '', false],
      'panel-solid': ['solid', '', true],
      'xray-muscles': ['ghost', 'm', true],
      'xray-all': ['ghost', 'bsfmj', true],
      'skin-off-all': ['off', 'bsfmj', true],
    }
    const put = async ([skin, anatomy, panel]) => {
      await setLook(skin, anatomy)
      await page.evaluate((panel) => {
        const a = window.lucidGoose.anatomy
        if (panel && !a.isOpen) a.open()
        if (!panel && a.isOpen) a.close()
      }, panel)
      await drawn(2)
    }
    for (const b of Object.keys(arms).filter((k) => k !== 'off')) {
      const A = [],
        B = []
      for (let i = 0; i < BLOCKS; i++)
        for (const [k, list] of i % 2 ? [[b, B], ['off', A]] : [['off', A], [b, B]]) {
          await put(arms[k])
          list.push(await block(FRAMES))
        }
      const sum = (L) => ({ gpu: med(L.map((r) => r.gpu?.median)), encode: med(L.map((r) => r.encode?.median)), wall: med(L.map((r) => r.wall)), panelMs: med(L.map((r) => r.panel.ms)), overlayMs: med(L.map((r) => r.panel.overlayMs)), frames: L.reduce((n, r) => n + (r.encode?.n ?? 0), 0) })
      const ra = sum(A),
        rb = sum(B)
      const row = { b, A: ra, B: rb, gpuDelta: ra.gpu != null && rb.gpu != null ? rb.gpu - ra.gpu : null, wallDelta: rb.wall - ra.wall }
      report.costs.push(row)
      console.error('cost ' + JSON.stringify(row))
    }
    await put(arms.off)
  }
} catch (e) {
  report.errors.push('script: ' + String(e?.stack || e))
} finally {
  fs.writeFileSync(path.join(out, 'anatomy-browser.json'), JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
console.log(JSON.stringify({ captures: report.captures.map((c) => c.name), errors: report.errors.slice(0, 10), clock: report.clock, share: report.share }, null, 1))
