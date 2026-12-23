// Pictures of the clothes of Ana in the built app (#ana), with moving cloth or with the clothes on the bones, at 0.6 m and 3 m.
// npx vite build --outDir <dist>; node scripts/cloth-pictures.mjs <dist> <folder> [move,still] [stand,elbow90,elbow130,dance,push] [near,far] [front,side,back]
// Cost: node scripts/cloth-pictures.mjs <dist> cost: one page, the switch on and off in turn, the median time of a picture in software for each.
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url), { chromium } = (() => { for (const p of ['playwright', '/opt/node-tools/node_modules/playwright']) try { return require(p) } catch {} })()
const [, , dist, out, how = 'move,still', which = 'stand,elbow130', dist2 = 'near,far', ways = 'front,side,back'] = process.argv, root = resolve(dist), origin = 'https://ana.test', shell = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'
const browser = await chromium.launch({ ...(existsSync(shell) && { executablePath: shell }), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const errors = []
const cost = out === 'cost'
for (const cloth of cost ? ['move'] : how.split(',')) for (const pose of cost ? ['stand'] : which.split(',')) {
  const page = await browser.newPage({ viewport: { width: 640, height: 640 } }); page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 600)))
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) return route.abort(); return route.fulfill({ path }) })
  await page.addInitScript(() => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
  await page.goto(`${origin}/index.html?offscreen&renderer=webgpu#ana?do=${pose === 'dance' ? 'dance' : 'push'}&cloth=${cloth}`); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
  const wrong = await page.evaluate(() => (document.querySelector('#error').hidden ? null : document.querySelector('#error').textContent)); if (wrong) throw Error(wrong + errors.join('\n'))
  await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.visibility = 'hidden' })
  if (cost) {
    console.log(await page.evaluate(async () => {
      const { ana } = player.world.atlas, times = { move: [], still: [] }, done = async () => { while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 2)); await player.stage.device.queue.onSubmittedWorkDone() }
      for (let i = 0; i < 24; i++) { const on = i % 2 === 0; await ana.moveCloth(on); for (let k = 0; k < 2; k++) { player.world.step(1 / 60); player.last = null; player.stillFrame = null; const t = performance.now(); player.frame(t); await done(); if (k) times[on ? 'move' : 'still'].push(performance.now() - t) } }
      return Object.entries(times).map(([k, l]) => { l.sort((a, b) => a - b); return `${k}: median ${l[l.length >> 1].toFixed(0)} ms, least ${l[0].toFixed(0)} ms, ${l.length} pictures of 640 by 640` }).join('\n')
    })); break
  }
  const ms = await page.evaluate(async (pose) => {
    player.stage.device.addEventListener('uncapturederror', (e) => console.error(e.error.message)); const { ana } = player.world.atlas, RAD = Math.PI / 180, PARENT = [-1, 0, 1, 2, 3, 4, 4, 4, 1, 8, 0, 10, 11, 0, 13, 14, 1], one = [1, 0, 0, 0, 1, 0, 0, 0, 1], rest = ana.state.rest
    const mul = (a, b) => a.map((_, i) => [0, 1, 2].reduce((s, k) => s + a[3 * ((i / 3) | 0) + k] * b[3 * k + (i % 3)], 0)), rot = (k, d) => { const c = Math.cos(d * RAD), s = Math.sin(d * RAD); return k === 0 ? [1, 0, 0, 0, c, -s, 0, s, c] : k === 1 ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1] }
    const solve = (q) => { const R = rest.map(() => one), P = rest.map((r) => [...r]); for (let b = 1; b < 17; b++) { const u = PARENT[b], s = b >= 8 ? -1 : 1; let r = one; if (b === 2 || b === 8) r = mul(mul(rot(2, q[0]), rot(0, -s * q[1])), rot(1, s * q[2])); if (b === 3 || b === 9) r = rot(2, q[3]); R[b] = mul(R[u], r); P[b] = [0, 1, 2].map((i) => P[u][i] + [0, 1, 2].reduce((t, k) => t + R[u][3 * i + k] * (rest[b][k] - rest[u][k]), 0)) } return Float32Array.from(rest.flatMap((_, b) => [...P[b], ...R[b]])) }
    const goal = { stand: [5, 8, 5, 18], elbow90: [10, 8, 10, 90], elbow130: [25, 10, 10, 130] }[pose]; let now = 0; if (goal) Object.defineProperty(ana.state, 'links', { get: () => solve(goal.map((v, i) => [5, 8, 5, 18][i] + (v - [5, 8, 5, 18][i]) * now)), configurable: true })
    const eye = player.camera.position, done = async () => { while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)) }, seconds = goal ? 3 : pose === 'dance' ? 6 : 1.6; let sum = 0, n = 0
    if (pose === 'push') { for (let i = 0; i < 30; i++) player.world.step(1 / 60); ana.push(45, [0, 1]) }
    const view = { eye: [2.2, 1.2, 1.4], rt: [0, 0, 1], up: [0, 1, 0], fw: [-1, 0, 0], f: 0.4 }
    for (let i = 0; i < seconds * 60; i++) { now = Math.min(1, i / 70); now = now * now * (3 - 2 * now); player.world.step(1 / 60); const t = performance.now(); if (i % 40 === 39) { player.last = null; player.stillFrame = null; player.frame(performance.now()); await done(); await player.stage.device.queue.onSubmittedWorkDone(); sum += performance.now() - t; n++ } else { ana.pose(view, 64, 64); if (i % 8 === 7) await player.stage.device.queue.onSubmittedWorkDone() } }
    window.see = async (far, yaw, tail) => { const at = far > 1 ? ((b) => [b[0], b[1] + 0.22, b[2]])(ana.pivot('body')) : tail ? ana.point(0, [0, 0.10, 0]) : ana.point(3, [0, 0.05, 0]), h = ana.heading + yaw * RAD, p = [at[0] + far * Math.cos(h) * 0.97, at[1] + far * 0.12, at[2] - far * Math.sin(h) * 0.97]; player.controls.target.set(...at); eye.set(...p); player.camera.lookAt(...at); player.camera.updateMatrixWorld(); player.last = null; player.stillFrame = null; for (let i = 0; i < 2; i++) { player.frame(performance.now()); await done() } }
    return sum / n
  }, pose)
  console.log(cloth, pose, ms.toFixed(0) + ' ms for a picture in software', await page.evaluate(() => { const c = player.world.atlas.ana.cloth; return c ? c.n + ' points, ' + c.dispatches + ' dispatches' : 'clothes on the bones' }))
  for (const d of dist2.split(',')) for (const [way, yaw] of [['front', 0], ['side', -90], ['back', 180]]) { if (!ways.split(',').includes(way)) continue; for (const tail of d === 'near' ? (way === 'front' ? [0, 1] : [0]) : [0]) { await page.evaluate(([f, y, t]) => see(f, y, t), [d === 'near' ? 0.6 : 3, yaw, tail]); await page.screenshot({ path: `${out}/${pose}-${cloth}-${d}${tail ? '-tail' : ''}-${way}.png` }) } }
  await page.close()
}
await browser.close(); console.log(errors.length ? 'ERRORS ' + [...new Set(errors)].slice(0, 5).join('\n') : 'no errors'); process.exitCode = +!!errors.length
