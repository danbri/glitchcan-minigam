// Cost of a picture of Ana in two builds, in turn: node scripts/clothes-cost.mjs <dist A> <dist B> [rounds]. ms of CPU time of the software GPU; the least of all rounds counts, because other programs only add time.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), { chromium } = (() => { for (const p of ['playwright', '/opt/node-tools/node_modules/playwright']) try { return require(p) } catch {} })()
const shell = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell', dists = process.argv.slice(2, 4), rounds = +(process.argv[4] ?? 8), all = [[], []], open = []
// CPU time of a browser with all its processes, ms.
const gpu = (mark) => { const up = new Map(), ms = new Map(); let top; for (const p of readdirSync('/proc')) try { const f = readFileSync(`/proc/${p}/stat`, 'latin1').split(') ')[1].split(' '); up.set(p, f[1]); ms.set(p, 10 * (+f[11] + +f[12])); const line = readFileSync(`/proc/${p}/cmdline`, 'latin1'); if (line.includes(mark) && !line.includes('--type=')) top ??= p } catch { /* it ended */ } let sum = 0; for (const [p, v] of ms) { let q = p; while (q && q !== top) q = up.get(q); if (q) sum += v } return sum }
for (const [k, d] of dists.entries()) {
  const mark = `cost-${process.pid}-${k}`, root = resolve(d), b = await chromium.launch({ ...(existsSync(shell) && { executablePath: shell }), args: ['--no-sandbox', '--gpu-startup-dialog-off=' + mark, '--user-agent=' + mark, '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] }), page = await b.newPage({ viewport: { width: 480, height: 720 } }); page.setDefaultTimeout(300000)
  await page.route('**/*', (r) => { const u = new URL(r.request().url()), p = resolve(root, decodeURIComponent(u.pathname.slice(1))); if (!p.startsWith(root + sep) || !existsSync(p)) return r.abort(); return r.fulfill({ path: p }) })
  await page.addInitScript(() => { let c; Object.defineProperty(window, 'player', { get: () => c, set(p) { c = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) }); await page.goto('https://ana.test/index.html?offscreen&renderer=webgpu#ana?do=push&view=body'); await page.waitForFunction(() => window.ready); open.push([b, page, mark]); console.log(d, 'triangles', await page.evaluate(() => player.world.atlas.ana.triangles))
}
for (let i = 0; i < rounds; i++) for (const [k, [, page, mark]] of open.entries()) { const t = gpu(mark); await page.evaluate(async () => { for (let i = 0; i < 2; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)); await player.stage.device.queue.onSubmittedWorkDone() } }); if (i) all[k].push((gpu(mark) - t) / 2) }
for (const l of all) l.sort((a, b) => a - b); console.log('least, ms:', all.map((l) => l[0]), 'middle:', all.map((l) => l[l.length >> 1]), 'B against A, least: ' + (100 * (all[1][0] / all[0][0] - 1)).toFixed(1) + ' %, middle: ' + (100 * (all[1][l2(all)] / all[0][l2(all)] - 1)).toFixed(1) + ' %')
function l2(a) { return a[0].length >> 1 }
for (const [b] of open) await b.close()
