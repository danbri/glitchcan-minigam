// Headless captures of #titancity at its standard views, for comparing a change
// by eye and by pixel difference (docs/titan-world-20261214.md, section 8).
// vite build into a scratch folder (never app/), Chromium headless shell with
// WebGPU on Dawn's SwiftShader, ?offscreen, requests answered from the build
// (no server, no port), as scripts/globe-browser.mjs. Each view is its own page
// load (?place=<id>), captured when the block stream and the batches are still.
//   node scripts/titancity-browser.mjs --out <dir> [--dist <built app>] [--views market_1,street_1,roof_1,aerial,edge]
//          [--extra 'people=0&tier=quest'] [--jpeg] [--settle <s>] [--time night]  (set_time; the name gets -night)
//          [--viewport 390x844]  (the phone size; default 960x600)
//   node scripts/titancity-browser.mjs --route expedition --out <dir> [--extra graphics=compact]   the same views in #expedition
//   node scripts/titancity-browser.mjs --diff <dirA> <dirB>     mean and 99th percentile pixel difference per view
//   node scripts/titancity-browser.mjs --pair <left dir> <right dir> --out <dir> [--tag 20261215]
//          side by side JPEGs (left | right), titancity-vs-expedition-<view>-<tag>.jpg
// Env: CHROMIUM.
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
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})

if (process.argv.includes('--pair')) {
  const i = process.argv.indexOf('--pair')
  const [A, B] = [process.argv[i + 1], process.argv[i + 2]]
  const out = arg('out')
  const tag = arg('tag') ?? '20261215'
  const page = await browser.newPage()
  for (const f of fs.readdirSync(A).filter((f) => /\.(png|jpg)$/.test(f))) {
    const g = fs.readdirSync(B).find((x) => x.replace(/^[a-z]+-/, '').replace(/\.(png|jpg)$/, '') === f.replace(/^[a-z]+-/, '').replace(/\.(png|jpg)$/, ''))
    if (!g) continue
    const url = (p) => 'data:image/' + (p.endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(p).toString('base64')
    const jpg = await page.evaluate(
      async ([a, b]) => {
        const load = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = u })
        const [ia, ib] = await Promise.all([load(a), load(b)])
        const h = 400, wa = Math.round((ia.width * h) / ia.height), wb = Math.round((ib.width * h) / ib.height)
        const c = document.createElement('canvas')
        c.width = wa + wb + 4
        c.height = h
        const g = c.getContext('2d')
        g.fillStyle = '#000'
        g.fillRect(0, 0, c.width, h)
        g.drawImage(ia, 0, 0, wa, h)
        g.drawImage(ib, wa + 4, 0, wb, h)
        return c.toDataURL('image/jpeg', 0.8)
      },
      [url(path.join(A, f)), url(path.join(B, g))],
    )
    const name = 'titancity-vs-expedition-' + f.replace(/^[a-z]+-/, '').replace(/\.(png|jpg)$/, '') + '-' + tag + '.jpg'
    fs.writeFileSync(path.join(out, name), Buffer.from(jpg.split(',')[1], 'base64'))
    console.error(name)
  }
  await browser.close()
  process.exit(0)
}

if (process.argv.includes('--diff')) {
  // Pixel difference of same-named PNGs in two folders, decoded and compared in the browser (no native image tools).
  const i = process.argv.indexOf('--diff')
  const [A, B] = [process.argv[i + 1], process.argv[i + 2]]
  const page = await browser.newPage()
  const rows = []
  for (const f of fs.readdirSync(A).filter((f) => /\.(png|jpg)$/.test(f) && fs.existsSync(path.join(B, f)))) {
    const url = (p) => 'data:image/' + (p.endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(p).toString('base64')
    const r = await page.evaluate(
      async ([a, b]) => {
        const load = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = u })
        const [ia, ib] = await Promise.all([load(a), load(b)])
        const px = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data }
        const pa = px(ia), pb = px(ib)
        const n = pa.length / 4, d = new Float32Array(n)
        let sum = 0, over8 = 0
        for (let k = 0; k < n; k++) {
          const v = (Math.abs(pa[4 * k] - pb[4 * k]) + Math.abs(pa[4 * k + 1] - pb[4 * k + 1]) + Math.abs(pa[4 * k + 2] - pb[4 * k + 2])) / 3
          d[k] = v; sum += v; if (v > 8) over8++
        }
        d.sort()
        return { mean: sum / n, p99: d[Math.floor(n * 0.99)], over8: over8 / n }
      },
      [url(path.join(A, f)), url(path.join(B, f))],
    )
    rows.push({ view: f, mean: +r.mean.toFixed(2), p99: r.p99, over8_pct: +(100 * r.over8).toFixed(2) })
  }
  console.table(rows)
  console.log(JSON.stringify(rows))
  await browser.close()
  process.exit(0)
}

let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-titancity-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') ?? fs.mkdtempSync(path.join(os.tmpdir(), 'titancity-shots-'))
fs.mkdirSync(out, { recursive: true })
const views = (arg('views') ?? 'market_1,street_1,roof_1,aerial,edge').split(',')
const extra = arg('extra') ? '&' + arg('extra') : ''
const settle = Number(arg('settle')) || 12
const route = arg('route') ?? 'titancity'
const look = arg('time')
const suffix = look ? '-' + look : ''
const setLook = (page) => look && page.evaluate((t) => window.lucidGoose.tools.call('set_time', { time: t }), look).catch((e) => console.error('set_time', e.message))
const report = { chromium: browser.version(), route, views: [] }
for (const id of views) {
  const [vw, vh] = (arg('viewport') ?? '960x600').split('x').map(Number)
  const context = await browser.newContext({ viewport: { width: vw, height: vh } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message)))
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text().slice(0, 200)))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    const file = u.hostname === 'goose.test' ? path.join(dist, p === '/' ? 'index.html' : p) : null
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file })
  })
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen#' + route + '?place=' + id + extra)
  if (route !== 'titancity') {
    // #expedition draws with its own frame path: wait for the page, then a fixed time
    await page.waitForFunction(() => window.ready, null, { timeout: 240000, polling: 500 })
    await page.waitForTimeout(5000)
    await setLook(page)
    await page.waitForTimeout((settle + 30) * 1000)
    const shot = route + '-' + id + suffix + (process.argv.includes('--jpeg') ? '.jpg' : '.png')
    await page.screenshot({ path: path.join(out, shot) })
    report.views.push({ id, load_s: Math.round((Date.now() - t0) / 100) / 10, image: shot, page_errors: errors.slice(0, 5) })
    console.error(id, Math.round((Date.now() - t0) / 1000) + ' s', errors.length ? errors[0] : '')
    await context.close()
    continue
  }
  await page.waitForFunction(() => window.ready && window.lucidGoose?.world?.titanCity, null, { timeout: 240000, polling: 500 })
  await setLook(page)
  // still: no block made, no chunk pending, no terrain patch built for three polls in a row
  let last = '',
    same = 0
  for (let k = 0; k < 60 && same < 3; k++) {
    await page.waitForTimeout(3000)
    const s = await page.evaluate(() => {
      const st = window.lucidGoose.world.titanCity.stats()
      return JSON.stringify([st.blocks.made, st.blocks.detailed, st.batch?.pending ?? 0, st.terrain.built, st.site?.terrain.built ?? 0, st.site?.forest?.tiles ?? 0, st.forest?.tiles ?? 0])
    })
    same = s === last && JSON.parse(s)[2] === 0 ? same + 1 : 0
    last = s
  }
  await page.waitForTimeout(settle * 1000)
  const stats = await page.evaluate(() => window.lucidGoose.world.titanCity.stats())
  const shot = 'titancity-' + id + suffix + (process.argv.includes('--jpeg') ? '.jpg' : '.png')
  await page.screenshot({ path: path.join(out, shot), ...(shot.endsWith('jpg') ? { type: 'jpeg', quality: 80 } : {}) })
  report.views.push({ id, load_s: Math.round((Date.now() - t0) / 100) / 10, image: shot, stats, page_errors: errors.slice(0, 5) })
  console.error(id, Math.round((Date.now() - t0) / 1000) + ' s', JSON.stringify(stats.blocks), errors.length ? errors[0] : '')
  await context.close()
}
await browser.close()
fs.writeFileSync(path.join(out, 'titancity-browser.json'), JSON.stringify(report, null, 1))
