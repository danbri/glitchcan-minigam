// Headless check of the long press on each fox of the Ken Wood encounter (docs/agent-physics-20261215.md, section 5;
// docs/navigation-20261215.md, "Long press on a character"). Owner, 2026-12-15, on a phone: "Bug in silver fox 5. I
// couldnt select it to dig into details- it just picks Crumble". For each of the seven foxes, from the low view and
// from its own fox view: a real touch (CDP) held on a point of the fox that the pick sees in front (paused); while
// the finger is down the encounter runs on 0.55 s, as on a phone at full speed (a pack fox darts at up to 18 m/s,
// so what was behind it can be under the finger when the press completes); the card must name that fox ("Fox 5 ·
// silver") and offer Follow and Anatomy. Also: no body part of any fox longer than a fox (the 'pole' of the
// same report), and captures of fox 5 and its card. 390 x 844, the Lite tier, WebGPU on SwiftShader.
//   node scripts/pick-foxes-browser.mjs [--dist <built app>] [--shots <dir>] [--views low,fox]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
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
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-foxes-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const shots = arg('shots')
if (shots) fs.mkdirSync(shots, { recursive: true })
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const LINK = '#moglob?view=aerial&lon=-0.1645&lat=51.5733&range=7&heading=210&pitch=18&event=fox-fight.crumble'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
let failed = 0
const check = (name, ok, detail) => {
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? null))
}
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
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
const cdp = await context.newCDPSession(page)
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })

await page.goto('https://goose.test/?offscreen&tier=lite' + LINK)
await page.waitForFunction(() => window.ready && window.player?.world?.moglob?.placed?.focus?.()?.sub?.sparring && window.lucidGoose?.navigation, null, { timeout: 300000, polling: 500 })
await page.waitForTimeout(10000)

// the encounter's own frame: run it on (s seconds of its clock, 60 Hz), set a view
const run = (s) =>
  page.evaluate((s) => {
    const sub = window.player.world.moglob.placed.focus().sub
    for (let i = 0; i < Math.round(s * 60); i++) sub.step(1 / 60)
  }, s)
const view = (name, i) =>
  page.evaluate(([name, i]) => window.player.world.moglob.placed.focus().sub.sparring.camera.rig.set(name, name === 'fox' ? i : null, { jump: true }), [name, i])

// A point of fox i that the pick (paused, 2 px) sees as fox i: the anatomy's bone mid-points and joints in turn.
// { x, y } on the screen, or { on: false } with what is in front.
const aim = (i) =>
  page.evaluate((i) => {
    const w = window.player.world
    const cam = window.player.camera
    const nav = window.lucidGoose.navigation
    const V = cam.position.constructor
    const a = w.moglob.placed.focus().sub.sparring
    const fox = [...a.actors, ...a.extras][i]
    const p = w.moglob.placed.focus().sub.anatomy.get(fox.id)
    const s = p.read()
    const pts = [...s.bones.filter((b) => !b.id.startsWith('brush')).map((b) => [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2]), ...s.joints.map((j) => j.at)]
    // the anatomy's frame: the body group (the sparring fox's metres, scaled to the drawn animal)
    const frame = fox.parent
    frame.updateWorldMatrix(true, false)
    cam.updateMatrixWorld()
    const seen = []
    for (const q of pts) {
      const c = new V(...q).applyMatrix4(frame.matrixWorld)
      const v = c.clone().project(cam)
      if (!(Math.abs(v.x) < 0.85 && Math.abs(v.y) < 0.8 && v.z < 1)) continue
      const x = ((v.x + 1) / 2) * innerWidth,
        y = ((1 - v.y) / 2) * innerHeight
      const hit = nav.pickAt(x, y)
      let o = hit?.object
      while (o && o !== fox.parent) o = o.parent
      if (o) return { on: true, x: Math.round(x), y: Math.round(y), distance: +hit.distance.toFixed(1) }
      seen.push(hit?.object?.name ?? hit?.kind ?? 'nothing')
    }
    return { on: false, inFront: [...new Set(seen)].slice(0, 3) }
  }, i)

async function press(x, y, runFor = 0.55) {
  await page.evaluate(() => {
    const nav = window.lucidGoose.navigation
    // 3 s, not the phone's 0.55 s: the 0.55 s of the fight below takes the page seconds here, and the press's start
    // is kept for 4 hold times (navigation.js holdPick)
    nav.holdMs = 3000
    nav.stats.pressedField = null
  })
  await touch('touchStart', [[x, y]])
  // the page has taken the touch's start (navigation.js pointerdown: the field under the finger then)
  await page.waitForFunction(() => window.lucidGoose.navigation.stats.pressedField != null, null, { timeout: 10000, polling: 20 }).catch(() => null)
  const start = await page.evaluate(() => window.lucidGoose.navigation.stats.pressedField)
  // the encounter runs on while the finger is down (headless draws at a few frames a second; a phone at 30 to 60)
  if (runFor) await run(runFor)
  await page.evaluate(() => (window.player.paused = false))
  await page.waitForFunction(() => window.lucidGoose.navigation.card?.[0] && window.lucidGoose.navigation.card[0] !== '…', null, { timeout: 20000, polling: 200 }).catch(() => null)
  const card = await page.evaluate(() => window.lucidGoose.navigation.card)
  const shot = await page.evaluate(() => window.player.world.moglob.placed.focus().sub.sparring.shot)
  await touch('touchEnd', [])
  return { start, card, shot }
}
const closeCard = async () => {
  await touch('touchStart', [[20, 830]])
  await touch('touchEnd', [])
  await page.evaluate(() => (window.lucidGoose.navigation.holdMs = 4000))
}

// The longest body part of each fox now (its skeleton, metres of the drawn animal) and its size.
const bodies = () =>
  page.evaluate(() => {
    const sub = window.player.world.moglob.placed.focus().sub
    const a = sub.sparring
    return [...a.actors, ...a.extras]
      .filter((f) => f.parent.visible)
      .map((f) => {
        const s = sub.anatomy.get(f.id).read()
        const top = s.bones.reduce((m, b) => (b.length > m.length ? b : m), { length: 0 })
        return { id: f.id, size: s.extra?.size ?? 1, longest: top.id, length: top.length }
      })
  })

const results = []
const VIEWS = (arg('views') ?? 'low,fox').split(',')
for (const [label, mode] of [
  ['low view', 'low'],
  ['fox view', 'fox'],
].filter(([, m]) => VIEWS.includes(m))) {
  for (let i = 0; i < 7; i++) {
    const want = new RegExp('^Fox ' + (i + 1) + ' · (red|silver)$')
    let at = null,
      got = null
    // a press counts when the touch's start saw this fox (the follow eye can move between the aim and the touch
    // here, at a few frames a second): up to three presses, each after a fresh aim
    for (let presses = 0; presses < 3 && !got; presses++) {
      for (let tries = 0; tries < 12; tries++) {
        await view(mode, i)
        await page.evaluate(() => (window.player.paused = false))
        await page.waitForTimeout(2500)
        await page.evaluate(() => (window.player.paused = true))
        at = await aim(i)
        if (at.on) break
        // hidden (behind Crumble, another fox, off screen): the fight runs on 2 s and the eye moves with it
        await run(2)
      }
      if (!at.on) break
      const r = await press(at.x, at.y)
      if (shots && i === 4) await page.screenshot({ path: path.join(shots, `card-fox5-${mode}.png`) })
      await closeCard()
      const own = await page.evaluate((i) => {
        const a = window.player.world.moglob.placed.focus().sub.sparring
        return [...a.actors, ...a.extras][i].anatomy.name
      }, i)
      if (r.start === own) got = r
      else console.error('     (press ' + (presses + 1) + ' on fox ' + (i + 1) + ': the touch began on ' + JSON.stringify(r.start) + '; again)')
    }
    if (!at.on || !got) {
      check(`${label}: fox ${i + 1} on screen, in front and under the finger at the touch's start`, false, at)
      results.push({ label, fox: i + 1, card: null, at })
      await page.evaluate(() => (window.player.paused = false))
      continue
    }
    const { start, card, shot } = got
    const ok = !!card && want.test(card[0]) && card.includes('Follow') && card.includes('Anatomy')
    check(`${label}: a long press on fox ${i + 1} names it, with Follow and Anatomy`, ok, { at, start, card, shot })
    results.push({ label, fox: i + 1, start, card, at })
  }
}
// the body: over a minute and a half of the fight (Crumble holds and flings foxes in it), the longest part of each
// fox stays under 0.6 m in the sparring fox's metres (a pack fox: 2.4 m drawn); captures of fox 5 at the end
let worst = { length: 0 }
for (let k = 0; k < 9; k++) {
  await run(10)
  for (const b of await bodies()) if (b.length > worst.length) worst = { ...b, t: (k + 1) * 10 }
}
// the finger that held is lifted over the card: that is not a press of its Anatomy button
check('no panel opened by a lifted finger', !(await page.evaluate(() => window.lucidGoose.anatomy.isOpen)), null)
check('no fox part longer than 0.6 m at the sparring fox scale over 90 s', worst.length < 0.6, worst)
if (shots) {
  await view('fox', 4)
  await page.evaluate(() => (window.player.paused = false))
  await page.waitForTimeout(4000)
  await page.screenshot({ path: path.join(shots, 'fox5-view.png') })
  await view('low', 0)
  await page.waitForTimeout(4000)
  await page.screenshot({ path: path.join(shots, 'low-view.png') })
}
check('no page errors', errors.length === 0, errors.slice(0, 3))
console.log(JSON.stringify(results))
await browser.close()
console.error(failed ? failed + ' failed' : 'all passed')
process.exit(failed ? 1 : 0)
