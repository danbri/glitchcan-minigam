// JS allocation per source function and uploads per buffer for one census scenario, settled, with a paused
// screenshot: two CDP sampling heap profiles (2 KB interval) over N frames each, mapped through the build's source
// maps. Finer than the census's 16 KB x 4 frames; for comparing two builds of one change.
//   npx vite build --outDir <dist> --sourcemap
//   node scripts/alloc-probe.mjs <dist> <census scenario id> <out prefix> [frames, default 12]
// Writes <out>.json (runs, uploads, big instanced meshes) and <out>.png, <out>-b.png. Tiles from MOGLOB_DIR and
// LONDAT_DIR as the bench. Why and what it found: skills/quest-webxr/SKILL.md section 9; docs/performance-audit-20261215.md
// section 10.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MOGLOB = process.env.MOGLOB_DIR || '/home/user/moglob'
const LONDAT = process.env.LONDAT_DIR || '/home/user/londat'
const require = createRequire(ROOT + '/package.json')
const { chromium } = require('playwright')
const { SourceMapConsumer } = require('source-map-js')
const { INSTRUMENT, waitQuiet, frameSummary } = await import(ROOT + '/scripts/bench-census.mjs')
const [dist, id, out, nf = '12'] = process.argv.slice(2)
const cat = JSON.parse(fs.readFileSync(ROOT + '/src/bench/scenarios.json', 'utf8'))
const sc = cat.census.find((s) => s.id === id)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const exe = fs.readdirSync('/opt/pw-browsers').filter((d) => d.startsWith('chromium_headless_shell-')).map((d) => path.join('/opt/pw-browsers', d, 'chrome-headless-shell-linux64/chrome-headless-shell')).find((f) => fs.existsSync(f))
const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan', '--enable-precise-memory-info'] })
const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
await context.addInitScript(INSTRUMENT)
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message || e)))
await page.route('**/*', (route) => {
  const u = new URL(route.request().url())
  const p = decodeURIComponent(u.pathname)
  let file = null
  if ((u.hostname === 'goose.test' || u.hostname === 'danbri.github.io') && p.startsWith('/londat/')) file = path.join(LONDAT, p.slice(8))
  else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
  else if (u.hostname === 'moglob.github.io') file = path.join(MOGLOB, p)
  if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' })
  return route.fulfill({ path: file })
})
const t0 = Date.now()
const log = (m) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's ' + m)
await page.goto('https://goose.test/?offscreen&tier=quest' + sc.route, { timeout: 300000 })
await page.waitForFunction(() => window.ready && window.player?.world && window.lucidGoose?.bench && window.__census, null, { timeout: 600000, polling: 1000 })
await page.evaluate(() => {
  const s = document.getElementById('resolution')
  if (s && [...s.options].some((x) => x.value === '0.5')) { s.value = '0.5'; s.dispatchEvent(new Event('change')) }
  const P = window.player, prev = P.afterFrame
  P.afterFrame = (dt, p) => { prev?.(dt, p); window.__census.next() }
})
for (const step of sc.steps ?? []) if (step.go_to) await page.evaluate(async (a) => { const t = window.lucidGoose.tools; await t.call('go_to', a); for (let k = 0; k < 1200 && (await t.call('get_flight', {})).status === 'moving'; k++) await new Promise((r) => setTimeout(r, 100)) }, step.go_to)
const frames = async (n) => { await page.evaluate((n) => { window.__census.frames = []; window.__census.keep = n }, n); while ((await page.evaluate(() => window.__census.frames.length)) < n) await sleep(300); return page.evaluate(() => window.__census.frames) }
await frames(16)
log('quiet after ' + (await waitQuiet(page, 900)))
// streaming-time profile is the census's; here the settled view
const cdp = await context.newCDPSession(page)
const maps = new Map()
const mapf = (url, line, col) => {
  if (!url) return null
  let c = maps.get(url)
  if (c === undefined) { c = null; try { const f = path.join(dist, new URL(url).pathname) + '.map'; if (fs.existsSync(f)) c = new SourceMapConsumer(JSON.parse(fs.readFileSync(f, 'utf8'))) } catch {}; maps.set(url, c) }
  if (!c) return new URL(url).pathname
  const o = c.originalPositionFor({ line: line + 1, column: col })
  return o.source ? o.source.replace(/^(\.\.\/)+/, '').replace(/^.*node_modules\//, '') + ':' + o.line + ' ' + (o.name ?? '') : new URL(url).pathname
}
const N = Number(nf)
const runs = []
for (let rep = 0; rep < 2; rep++) {
  await cdp.send('HeapProfiler.enable')
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 2048, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true })
  const fr = await frames(N)
  const { profile } = await cdp.send('HeapProfiler.stopSampling')
  const files = new Map(), fns = new Map()
  let total = 0
  const walk = (n, owner) => {
    const cf = n.callFrame
    const here = cf.url ? n : owner
    if (n.selfSize && here) {
      const pos = mapf(here.callFrame.url, here.callFrame.lineNumber, here.callFrame.columnNumber) ?? '?'
      const file = pos.split(':')[0]
      files.set(file, (files.get(file) ?? 0) + n.selfSize)
      const key = pos + (cf.url ? '' : ' > ' + (cf.functionName || 'native'))
      fns.set(key, (fns.get(key) ?? 0) + n.selfSize)
    }
    if (n.selfSize) total += n.selfSize
    for (const c of n.children ?? []) walk(c, here)
  }
  walk(profile.head, null)
  const k = 1 / 1024 / N
  const sum = frameSummary(fr, 480, 300)
  runs.push({
    kb_per_frame: Math.round(total * k),
    upload_kb: sum.upload_bytes.median / 1024,
    uploads: fr.map((f) => Math.round((f.writeBuffer + f.writeTexture) / 1024)),
    triangles: sum.triangles.median,
    draws: sum.draws.median,
    files: Object.fromEntries([...files].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([f, v]) => [f, Math.round(v * k)])),
    functions: Object.fromEntries([...fns].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([f, v]) => [f, Math.round(v * k)])),
    upload_by_buffer: sum.uploads_kb,
    upload_all_frames: (() => { const m = {}; for (const f of fr) for (const [k, v] of Object.entries(f.uploads)) { m[k] ??= { frames: 0, kb: 0 }; m[k].frames++; m[k].kb += v / 1024 } return Object.fromEntries(Object.entries(m).sort((a, b) => b[1].kb - a[1].kb).slice(0, 8).map(([k, v]) => [k, { frames: v.frames, kb_per_frame: Math.round(v.kb / fr.length) }])) })(),
  })
  log('heap run ' + rep + ': ' + runs[rep].kb_per_frame + ' KB/frame')
}
const big = await page.evaluate(() => {
  const out = []
  window.player.world.scene.traverse((o) => { if (o.isInstancedMesh && o.instanceMatrix.count >= 2000) out.push({ name: o.name, parent: o.parent?.name, cap: o.instanceMatrix.count, bytes: o.instanceMatrix.count * 80, count: o.count, cull: !!o.userData.cullInstances, v: o.instanceMatrix.version, visible: o.visible, tris: (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 }) })
  return out
})
await frames(2)
const big2 = await page.evaluate(() => { const out = []; window.player.world.scene.traverse((o) => { if (o.isInstancedMesh && o.instanceMatrix.count >= 2000) out.push(o.instanceMatrix.version) }); return out })
big.forEach((b, i) => (b.v2 = big2[i]))
log('big ' + JSON.stringify(big))
const extra = await page.evaluate(() => ({ crumblePixels: window.player.world.crumble?.pixels, crumbleFar: window.player.world.crumble?.far }))
log('extra ' + JSON.stringify(extra))
// paused screenshot
await page.evaluate(() => { window.player.paused = true })
await frames(6)
await page.screenshot({ path: out + '.png' })
await frames(3)
await page.screenshot({ path: out + '-b.png' })
fs.writeFileSync(out + '.json', JSON.stringify({ id, runs, errors, extra, big }, null, 1))
log('done')
await browser.close()
