// Phone-size captures of the two markets for docs/market-critique-20261216.md: the London lantern market
// (#london?chars=150&view=market, day and night, an overview and near views of a walker, a carrier, a stall and
// its lanterns) and Drift City's market (#titancity?place=market_1, phone tier, and Lite).
// vite build into a scratch folder (never app/), Chromium headless shell with WebGPU on Dawn's SwiftShader.
//   node scripts/market-critique-browser.mjs [--dist <built app>] --out <dir> [--tag before] [--only london,titan]
// SOFTWARE RENDERER: looks only, no timings. Skill: goose-crowds.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const arg = (n) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : null
}
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-market-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') ?? '.'
const tag = arg('tag') ?? 'shot'
const only = arg('only')?.split(',') ?? ['london', 'titan']
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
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

async function open(hash) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message)))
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
  await page.goto('https://goose.test/?offscreen' + hash, { timeout: 600000, waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 300000, polling: 500 })
  await page.addStyleTag({ content: '#lite-prompt, .toast { display: none !important }' })
  await frames(page, 1)
  return { page, context, errors }
}
// n frames drawn (SwiftShader: seconds a frame)
const frames = (page, n) =>
  page.evaluate(async (n) => {
    const ch = window.player.stage.timing.channel('page')
    const n0 = ch.submit.summary()?.n ?? 0
    const end = performance.now() + 600000
    while (performance.now() < end && (ch.submit.summary()?.n ?? 0) < n0 + n) {
      window.player.stillFrame = null
      await new Promise((f) => setTimeout(f, 120))
    }
  }, n)
const shot = async (page, name) => {
  const file = path.join(out, `mkt-${tag}-${name}.jpg`)
  await page.screenshot({ path: file, type: 'jpeg', quality: 78 })
  console.error('wrote', file)
}
// hold the eye at (x, y, z) metres looking at (tx, ty, tz) in the characters' frame (London: 0.1 world units a metre)
const holdEye = (page, eye, at, scale = 0.1) =>
  page.evaluate(
    ([eye, at, s]) => {
      clearInterval(window.__hold)
      const cam = window.player.camera, tg = window.player.controls?.target
      window.__hold = setInterval(() => {
        cam.position.set(eye[0] * s, eye[1] * s, eye[2] * s)
        if (tg) tg.set(at[0] * s, at[1] * s, at[2] * s)
        cam.lookAt(at[0] * s, at[1] * s, at[2] * s)
      }, 20)
    },
    [eye, at, scale],
  )

if (only.includes('london')) {
  const { page, context, errors } = await open('#london?chars=150&view=market')
  await page.evaluate(() => window.lucidGoose.tools.call('set_time', { time: '2026-06-21T13:00' }))
  await page.waitForTimeout(15000)
  await frames(page, 3)
  await shot(page, 'london-day-overview')
  // the people: a walker, a carrier, a stall (with the browsers at it)
  const pick = await page.evaluate(() => {
    const sys = window.lucidGoose.world.characterSystem.system
    const out = sys.people.filter((p) => !p.indoors)
    const walker = out.find((p) => p.activity === 'walk' && !p.carry && p.dress?.outfit === 'coat') ?? out.find((p) => p.activity === 'walk')
    const carrier = out.find((p) => p.carry && p.activity === 'walk') ?? out.find((p) => p.carry)
    const st = sys.places.byKind('stall')[3]
    return { walker: walker?.id, carrier: carrier?.id, stall: st && [st.x, st.z, st.face, st.front] }
  })
  for (const [name, id] of [['walker', pick.walker], ['carrier', pick.carrier]]) {
    if (!id) continue
    await page.evaluate((id) => {
      clearInterval(window.__hold)
      const w = window.lucidGoose.world, cam = window.player.camera, tg = window.player.controls?.target
      window.__hold = setInterval(() => {
        const p = w.characterSystem.find(id)
        if (!p) return
        const s = 0.1, hx = Math.sin(p.heading), hz = Math.cos(p.heading)
        // from the front-left, 3 m off, a little above the head
        const ex = p.x + 2.6 * hx + 1.5 * hz, ez = p.z + 2.6 * hz - 1.5 * hx
        cam.position.set(ex * s, (p.y + 1.7) * s, ez * s)
        if (tg) tg.set(p.x * s, (p.y + 0.9) * s, p.z * s)
        cam.lookAt(p.x * s, (p.y + 0.9) * s, p.z * s)
      }, 20)
    }, id)
    await page.waitForTimeout(4000)
    await frames(page, 4)
    await shot(page, 'london-day-' + name)
  }
  const [sx, sz, , front] = pick.stall
  const fx = front[0] - sx, fz = front[1] - sz
  await holdEye(page, [sx + fx * 4.6 + 1.6, 3.89 + 2.3, sz + fz * 4.6], [sx, 3.89 + 1.2, sz])
  await page.waitForTimeout(2000)
  await frames(page, 3)
  await shot(page, 'london-day-stall')
  await page.evaluate(() => window.lucidGoose.tools.call('set_time', { time: '2026-12-16T21:00' }))
  await page.waitForTimeout(3000)
  await frames(page, 3)
  await shot(page, 'london-night-stall')
  // the market view's camera (lantern-market.js viewpoint)
  await holdEye(page, [65 - 26, 3.89 + 9, 185 + 14], [65, 3.89 + 1, 161])
  await page.waitForTimeout(5000)
  await frames(page, 3)
  await shot(page, 'london-night-overview')
  console.error('london errors', errors.slice(0, 5))
  await context.close()
}
if (only.includes('titan')) {
  for (const [name, q] of [['titan-phone', '&tier=phone'], ['titan-lite', '&tier=phone&quality=lite']]) {
    const { page, context, errors } = await open('#titancity?place=market_1' + q)
    await page.waitForTimeout(20000)
    await frames(page, 3)
    await shot(page, name + '-overview')
    // the nearest walker, from its front-left
    const id = await page.evaluate(() => {
      const w = window.lucidGoose.world
      const c = w.characterSystem?.characters?.(12) ?? []
      return c.find((x) => x.activity === 'walk' || x.status?.activity === 'walk')?.id ?? c[0]?.id ?? null
    })
    if (id) {
      await page.evaluate((id) => {
        clearInterval(window.__hold)
        const w = window.lucidGoose.world, cam = window.player.camera, tg = window.player.controls?.target
        window.__hold = setInterval(() => {
          const at = w.characterSystem.head(id)
          const p = w.characterSystem.find(id)
          if (!at || !p) return
          const s = 0.1, hx = Math.sin(p.heading), hz = Math.cos(p.heading)
          cam.position.set(at[0] + (2.2 * hx + 1.2 * hz) * s, at[1] + 0.2 * s, at[2] + (2.2 * hz - 1.2 * hx) * s)
          if (tg) tg.set(at[0], at[1] - 0.7 * s, at[2])
          cam.lookAt(at[0], at[1] - 0.7 * s, at[2])
        }, 20)
      }, id)
      await page.waitForTimeout(2500)
      await frames(page, 3)
      await shot(page, name + '-walker')
    }
    console.error(name + ' errors', errors.slice(0, 5))
    await context.close()
  }
}
await browser.close()
