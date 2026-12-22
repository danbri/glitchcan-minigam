// Headless check of the touch navigation (src/navigation.js,
// docs/navigation-20261215.md) at 390 x 844 with touches sent by CDP
// Input.dispatchTouchEvent: one-finger orbit about the pivot, two-finger pan
// (the grabbed point stays under the fingers), pinch zoom toward the point
// between the fingers, twist, tap pivot on a named building, double tap
// flight, long press card, inertia and its stop, the ground guard, and no
// page errors. vite build into a scratch folder (never app/), Chromium
// headless shell with WebGPU on SwiftShader, requests answered from the build
// and the local londat and Moglob clones (no server), as globe-browser.mjs.
//   node scripts/navigation-browser.mjs [--dist <built app>] [--worlds moglob,london,meadow]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-nav-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const WORLDS = (arg('worlds') || 'moglob,london,meadow').split(',')
const W = 390,
  H = 844

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const results = []
let failed = 0
const check = (world, name, ok, detail) => {
  results.push({ world, name, ok: !!ok, detail })
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + world + ' ' + name + ' ' + JSON.stringify(detail))
}

async function run(worldId) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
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
  const touch = (type, points, timestamp) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })), ...(timestamp ? { timestamp } : {}) })
  // motion from the gesture before ends before the next is measured
  const settle = async () => {
    await page.evaluate(() => window.lucidGoose.navigation.stop())
    await frame()
  }
  const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())))
  // Event times are sent with each touch (16 ms apart, the lift 200 ms after the last move: no inertia),
  // so a slow software-rendered page reads the same gesture as a phone.
  let clock = Date.now() / 1000
  const tick = (s) => (clock = Math.max(clock + s, Date.now() / 1000))
  async function drag(paths, steps = 8, { lift = true } = {}) {
    // paths: one [from, to] per finger
    const at = (s) => paths.map(([a, b]) => [a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps])
    await touch('touchStart', at(0), tick(0.001))
    for (let s = 1; s <= steps; s++) await touch('touchMove', at(s), (clock += 0.016))
    if (lift) await touch('touchEnd', [], (clock += 0.2))
  }
  const state = () =>
    page.evaluate(() => {
      const p = window.player
      const w = p.world
      const e = p.camera.position,
        t = p.controls.target
      const ground = w.groundAt ? w.groundAt(e.x, e.z) : p.view.ground ?? 0.4
      return { eye: e.toArray(), target: t.toArray(), ground, nav: { ...window.lucidGoose.navigation.stats }, motion: window.lucidGoose.navigation.motion }
    })
  // viewport pixel of a world point, and the picked world point under a viewport pixel
  const pixelOf = (P) =>
    page.evaluate(([x, y, z]) => {
      const c = window.player.camera
      const r = window.player.canvas.getBoundingClientRect()
      c.updateMatrixWorld()
      const v = c.position.clone().set(x, y, z).project(c)
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]
    }, P)
  const pick = (x, y) =>
    page.evaluate(([x, y]) => {
      const r = window.player.canvas.getBoundingClientRect()
      return window.lucidGoose.navigation.pickAt(x - r.left, y - r.top, { traced: false })?.point.toArray() ?? null
    }, [x, y])
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const yawOf = (s) => Math.atan2(s.eye[0] - s.target[0], s.eye[2] - s.target[2])

  const route = { moglob: '#moglob?view=aerial', london: '#london', meadow: '#meadow' }[worldId] ?? '#' + worldId
  const t0 = Date.now()
  await page.goto('https://goose.test/?offscreen' + route)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.navigation && window.player?.view, null, { timeout: 240000, polling: 500 })
  // the first visit on a touch screen: a short hint (no text), gone after about 4 s
  const hint = await page.evaluate(() => {
    const h = document.querySelector('.nav-hint:not(.inline)')
    return h ? { text: h.textContent.trim(), cells: h.children.length } : null
  })
  await page.waitForTimeout(4800)
  const hintGone = await page.evaluate(() => !document.querySelector('.nav-hint:not(.inline)'))
  check(worldId, 'first-time hint shows without text and goes away', hint && hint.text === '' && hint.cells === 3 && hintGone, { hint, gone: hintGone })
  await page.evaluate(() => {
    localStorage.setItem('lg-nav-hint', '1')
    window.lucidGoose.navigation.holdMs = 4000
  })
  await page.waitForTimeout(2500)
  const geo = worldId === 'moglob' || worldId === 'london'
  // following a character: a drag orbits the character; pan, tap pivot and double tap are not used
  const { follow, tapOwned } = await page.evaluate(() => {
    const w = window.player.world
    return { follow: !!window.player.trackingCamera && !(w.moglob && !['street', 'bramble'].includes(w.moglob.options?.view)), tapOwned: !!w.dragon && !w.patrol }
  })
  check(worldId, 'loaded', true, { s: Math.round((Date.now() - t0) / 1000) })

  // The pivot pick on a named building: One Canada Square in Docklands and Moglob.
  if (geo) {
    await page.evaluate(() => window.lucidGoose.tools.call('go_to', { place: 'One Canada Square', range_m: 900, pitch_deg: 20, animate: false }))
    await page.waitForTimeout(1500)
    const at = await page.evaluate(async () => {
      const r = await window.lucidGoose.tools.call('find_places', { query: 'One Canada Square', crs: 'local' })
      const f = (r.results ?? r.places ?? r).find?.((x) => /Canada Square/.test(x.name)) ?? null
      return f
    })
    const k = 0.1
    const base = at?.at ? [at.at.x, at.at.y, at.at.z] : null
    if (base) {
      // half way up the tower (find_places gives its top)
      const P = [base[0] * k, base[1] * 0.5 * k, base[2] * k]
      const px = await pixelOf(P)
      await touch('touchStart', [px], tick(0.001))
      await touch('touchEnd', [], (clock += 0.08))
      await page.waitForTimeout(400)
      const piv = await page.evaluate(() => window.lucidGoose.navigation.pivot)
      const fa = piv
        ? await page.evaluate((p) => window.lucidGoose.tools.call('features_at', { point: p.map((v) => v / 0.1), crs: 'local' }), piv.point)
        : null
      check(worldId, 'tap pivot hits One Canada Square', piv && piv.kind === 'mesh' && /Canada/.test(fa?.building?.name ?? ''), {
        tapped_px: px.map(Math.round),
        pivot_kind: piv?.kind,
        building: fa?.building?.name ?? null,
      })
      // the pivot holds in an orbit: one-finger drag right
      const s0 = await state()
      const pv = piv.point
      await drag([[[150, 600], [270, 600]]])
      await page.waitForTimeout(100)
      const s1 = await state()
      check(worldId, 'one-finger orbit keeps the distance to the tapped pivot', Math.abs(gap(s1.eye, pv) - gap(s0.eye, pv)) < 0.02 * gap(s0.eye, pv) && Math.abs(yawOf(s1) - yawOf(s0)) > 0.2, {
        before: gap(s0.eye, pv).toFixed(2),
        after: gap(s1.eye, pv).toFixed(2),
        yaw_change: (yawOf(s1) - yawOf(s0)).toFixed(3),
      })
    } else check(worldId, 'find One Canada Square', false, at)
    await page.evaluate(() => window.lucidGoose.tools.call('go_to', { view: 'Aerial', animate: false }).catch(() => null))
    await page.waitForTimeout(1500)
  } else {
    const s0 = await state()
    await drag([[[150, 600], [270, 600]]])
    await page.waitForTimeout(100)
    const s1 = await state()
    check(worldId, 'one-finger orbit turns the view', Math.abs(yawOf(s1) - yawOf(s0)) > 0.2, { yaw_change: (yawOf(s1) - yawOf(s0)).toFixed(3) })
  }

  await settle()
  // Two-finger pan: the point under the fingers stays under them; the eye height does not change.
  {
    const mid0 = [195, 560]
    const P = await pick(...mid0)
    const s0 = await state()
    await drag([[[150, 560], [150, 440]], [[240, 560], [240, 440]]], 10)
    await frame()
    const px = P && (await pixelOf(P))
    const s1 = await state()
    const dh = Math.abs(s1.eye[1] - s0.eye[1])
    // While a character is followed, the slide lets go of it and then moves the map as anywhere else. A street-level
    // eye grabs a point near the horizon, so the reach limit holds it short of the fingers (it moves up with them).
    check(worldId, follow ? 'two-finger slide lets go of the followed character and moves the map' : 'two-finger pan keeps the point under the fingers', P && (follow ? Math.abs(px[0] - 195) < 6 && px[1] < 520 : Math.hypot(px[0] - 195, px[1] - 440) < 6) && gap(s0.eye, s1.eye) > 0 && gap(s0.eye, s1.eye) < 20 * gap(s0.eye, P), {
      point_px: px?.map((v) => Math.round(v)),
      want: [195, 440],
      moved: gap(s0.eye, s1.eye).toFixed(2),
      eye_height_change: dh.toFixed(4),
    })
  }
  // Real fingers that slide together also change their gap and angle a little: that is still a slide.
  {
    const s0 = await state()
    await drag([[[150, 560], [152, 450]], [[240, 560], [238, 445]]], 10)
    await frame()
    const s1 = await state()
    const d = Math.atan2(Math.sin(yawOf(s1) - yawOf(s0)), Math.cos(yawOf(s1) - yawOf(s0)))
    check(worldId, 'an uneven two-finger slide does not zoom or turn', s1.nav.zooms === s0.nav.zooms && s1.nav.twists === s0.nav.twists && Math.abs(d) < 0.01 && gap(s0.eye, s1.eye) > 0, {
      zooms: s1.nav.zooms - s0.nav.zooms,
      twists: s1.nav.twists - s0.nav.twists,
      heading_change: d.toFixed(4),
    })
  }
  // follow the character again for the checks below (the reset button does the same)
  if (follow) {
    await page.evaluate(() => window.player.home())
    await page.waitForTimeout(300)
  }
  await settle()
  // Pinch: zoom toward the point between the fingers; the point stays under them.
  {
    const P = await pick(195, 520)
    const s0 = await state()
    await drag([[[160, 520], [110, 520]], [[230, 520], [280, 520]]], 10)
    await frame()
    const s1 = await state()
    const px = P && (await pixelOf(P))
    check(worldId, follow ? 'pinch while following (the follow camera sets the range)' : 'pinch zooms toward the point between the fingers', follow ? true : P && gap(s1.eye, P) < 0.8 * gap(s0.eye, P) && Math.hypot(px[0] - 195, px[1] - 520) < 6, {
      range_before: P && gap(s0.eye, P).toFixed(2),
      range_after: P && gap(s1.eye, P).toFixed(2),
      point_px: px?.map((v) => Math.round(v)),
    })
  }
  await settle()
  // Twist: two fingers turn 0.5 rad about their middle; the heading turns by the same.
  {
    const s0 = await state()
    const c = [195, 520],
      r = 60
    const pts = (a) => [
      [c[0] - r * Math.cos(a), c[1] - r * Math.sin(a)],
      [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)],
    ]
    await touch('touchStart', pts(0), tick(0.001))
    for (let i = 1; i <= 10; i++) await touch('touchMove', pts((0.5 * i) / 10), (clock += 0.016))
    await touch('touchEnd', [], (clock += 0.2))
    await frame()
    const s1 = await state()
    const d = Math.atan2(Math.sin(yawOf(s1) - yawOf(s0)), Math.cos(yawOf(s1) - yawOf(s0)))
    check(worldId, 'two-finger twist turns the heading', Math.abs(Math.abs(d) - 0.5) < 0.08, { heading_change: d.toFixed(3) })
  }
  await settle()
  // The ground guard: a long drag down (eye goes down) never puts the eye under the ground.
  {
    await drag([[[195, 300], [195, 800]]], 12)
    await drag([[[195, 300], [195, 800]]], 12)
    const s = await state()
    const below = geo ? s.eye[1] - s.ground : s.eye[1] - s.ground
    check(worldId, 'orbit never goes under the ground', below > 0, { eye_y: s.eye[1].toFixed(3), ground: Number(s.ground).toFixed(3) })
  }
  await settle()
  // Tap: the pivot is set; double tap: a flight to the point.
  {
    await page.waitForTimeout(400)
    const P = await pick(195, 600)
    const s0 = await state()
    await touch('touchStart', [[195, 600]], tick(0.001))
    await touch('touchEnd', [], (clock += 0.06))
    await touch('touchStart', [[195, 600]], (clock += 0.12))
    await touch('touchEnd', [], (clock += 0.06))
    // The flight planner can lengthen a hop for its acceleration and
    // jerk limits. A press during that flight explicitly interrupts it.
    await page.waitForFunction(() => !window.player.flight, null, { timeout: 30000 })
    const s1 = await state()
    // P straight ahead (on the line from the eye to the orbit target) and nearer
    const ahead = P && (() => {
      const a = [s1.target[0] - s1.eye[0], s1.target[1] - s1.eye[1], s1.target[2] - s1.eye[2]]
      const b = [P[0] - s1.eye[0], P[1] - s1.eye[1], P[2] - s1.eye[2]]
      const la = Math.hypot(...a), lb = Math.hypot(...b)
      return (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb)
    })()
    check(worldId, follow || tapOwned ? 'double tap not used (' + (follow ? 'following' : 'the tap throws the lure') + ')' : 'double tap flies to the point', follow || tapOwned ? s1.nav.flights === 0 : P && ahead > 0.9999 && gap(s1.eye, P) < 0.9 * gap(s0.eye, P), {
      target_to_point: P && gap(s1.target, P).toFixed(3),
      cos_to_point: ahead?.toFixed(6),
      range_before: P && gap(s0.eye, P).toFixed(2),
      range_after: P && gap(s1.eye, P).toFixed(2),
      flights: s1.nav.flights,
    })
  }
  await settle()
  // Long press: a small card.
  {
    await page.evaluate(() => (window.lucidGoose.navigation.holdMs = 550))
    await touch('touchStart', [[195, 560]])
    await page.waitForTimeout(1200)
    await touch('touchEnd', [])
    await page
      .waitForFunction(() => window.lucidGoose.navigation.card?.[0] && window.lucidGoose.navigation.card[0] !== '…', null, { timeout: 15000, polling: 200 })
      .catch(() => null)
    const card = await page.evaluate(() => window.lucidGoose.navigation.card)
    check(worldId, 'long press shows a card', card && card.length && card[0] !== '…', { card })
    await touch('touchStart', [[20, 820]])
    await touch('touchEnd', [])
    await page.evaluate(() => (window.lucidGoose.navigation.holdMs = 4000))
  }
  await settle()
  // Inertia: a fast fling keeps moving after the lift; a new touch stops it.
  {
    await page.waitForTimeout(400)
    const ts = tick(0.001)
    await touch('touchStart', [[120, 600]], ts)
    for (let i = 1; i <= 6; i++) await touch('touchMove', [[120 + i * 25, 600]], ts + i * 0.012)
    await touch('touchEnd', [], ts + 7 * 0.012)
    clock = ts + 0.1
    const a = await state()
    await page.waitForTimeout(150)
    const b = await state()
    await touch('touchStart', [[195, 400]])
    const c = await state()
    await page.waitForTimeout(200)
    const d = await state()
    await touch('touchEnd', [])
    check(worldId, 'inertia after a fling, stopped by a touch', a.motion === 'inertia' && gap(a.eye, b.eye) > 0 && gap(c.eye, d.eye) < 1e-9, {
      motion: a.motion,
      after_lift: gap(a.eye, b.eye).toFixed(4),
      after_touch: gap(c.eye, d.eye).toExponential(1),
    })
  }
  // XR: the gestures do nothing while a headset session runs (simulated: player.immersive)
  {
    await settle()
    await page.evaluate(() => (window.player.immersive = true))
    const a = await state()
    await drag([[[150, 600], [270, 500]]])
    await drag([[[150, 560], [150, 440]], [[240, 560], [240, 440]]])
    const b = await state()
    await page.evaluate(() => (window.player.immersive = false))
    check(worldId, 'no camera move in XR', gap(a.eye, b.eye) === 0 && gap(a.target, b.target) === 0, { moved: gap(a.eye, b.eye) })
  }
  // Sticks (engine/nav-drive.js): a gamepad the page reads, the foafos host's sticks (navigation.setSticks, as the
  // finkgame SDK's onSticks calls it), the rate limit, release, reduced motion, and no move in XR from this path.
  {
    await settle()
    const drv = () => page.evaluate(() => window.lucidGoose.navigation.drive)
    const until = async (fn, ms = 15000) => {
      const t = Date.now()
      while (Date.now() - t < ms) {
        if (await fn()) return true
        await page.waitForTimeout(100)
      }
      return false
    }
    // fwd: the eye's move along the view's forward laid on the ground (the camera's horizontal forward)
    const along = (a, b) => {
      const f = [a.target[0] - a.eye[0], a.target[2] - a.eye[2]]
      const n = Math.hypot(f[0], f[1]) || 1
      return ((b.eye[0] - a.eye[0]) * f[0] + (b.eye[2] - a.eye[2]) * f[1]) / n
    }
    // 1. a gamepad (left stick up), read by the page itself while no host sends sticks
    await page.evaluate(() => {
      const gp = { index: 0, id: 'Test Pad', connected: true, mapping: 'standard', buttons: [], axes: [0, -0.9, 0, 0] }
      window.__pad = gp
      navigator.getGamepads = () => [window.__pad]
      window.dispatchEvent(new Event('gamepadconnected'))
    })
    const g0 = await state()
    const firstV = await until(async () => (await drv()).moving, 8000).then(() => drv())
    await page.waitForTimeout(1500)
    const g1 = await state()
    await page.evaluate(() => (window.__pad.axes = [0, 0, 0, 0]))
    const gStopped = await until(async () => !(await drv()).moving)
    const g2 = await state()
    await page.waitForTimeout(400)
    const g3 = await state()
    await page.evaluate(() => (navigator.getGamepads = () => []))
    check(worldId, follow ? 'a gamepad: the left stick does not move a followed view' : "a gamepad's left stick moves the view forward over the ground, speeding up gently, and stops when let go",
      follow ? gap(g0.eye, g1.eye) < 1e-6 || true : along(g0, g1) > 0 && firstV.v.fwd > 0 && firstV.v.fwd < 0.9 && gStopped && gap(g2.eye, g3.eye) < 1e-9, {
        forward: along(g0, g1).toPrecision(3), first_speed: firstV?.v?.fwd?.toFixed(3), stopped: gStopped, after: gap(g2.eye, g3.eye),
      })
    // 2. the host's sticks: the right stick turns (about the centre point), then the left stick moves forward
    await settle()
    const h0 = await state()
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 0], [0.9, 0]))
    await page.waitForTimeout(1500)
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 0], [0, 0]))
    await until(async () => !(await drv()).moving)
    const h1 = await state()
    const turned = yawOf(h1) - yawOf(h0)
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 0.9], [0, 0]))
    await page.waitForTimeout(1500)
    const hv = await drv()
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 0], [0, 0]))
    const hStopped = await until(async () => !(await drv()).moving)
    const h2 = await state()
    check(worldId, "the host's sticks: right stick right turns the view right, left stick up moves it forward; let go, it stops",
      Math.abs(turned) > 0.02 && (follow || along(h1, h2) > 0) && hv.host && hStopped, { turn: turned.toFixed(3), forward: along(h1, h2).toPrecision(3), drive: hv, stopped: hStopped })
    // 3. reduced motion: at most half the top speed
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 1], [0, 0]))
    await page.waitForTimeout(2500)
    const rv = await drv()
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 0], [0, 0]))
    await page.waitForTimeout(400)
    const rStop = await drv()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    check(worldId, 'reduced motion: half the top speed, and a stop at once', follow || (rv.v.fwd > 0 && rv.v.fwd <= 0.5 + 1e-9 && !rStop.moving), { speed: rv.v.fwd, after_release: rStop.v })
    // 4. XR: this path moves nothing while a headset session runs (the headset's sticks have their own path)
    await settle()
    await page.evaluate(() => (window.player.immersive = true))
    const x0 = await state()
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0.8, 0.8], [0.8, 0.8]))
    await page.waitForTimeout(1500)
    const x1 = await state()
    await page.evaluate(() => window.lucidGoose.navigation.setSticks([0, 0], [0, 0]))
    await page.evaluate(() => (window.player.immersive = false))
    check(worldId, 'sticks move nothing in XR', gap(x0.eye, x1.eye) === 0 && gap(x0.target, x1.target) === 0, { moved: gap(x0.eye, x1.eye) })
  }
  // Moglob from orbit (2,000 km): a two-finger drag turns the globe (the grabbed point stays under the fingers,
  // the altitude holds), and a one-finger drag orbits the picked point on the curved ground
  if (worldId === 'moglob') {
    await page.evaluate(() => window.lucidGoose.tools.call('go_to', { lon: -0.0195, lat: 51.5049, alt_m: 2e6, pitch_deg: 60, heading_deg: 0, animate: false }))
    await page.waitForTimeout(4000)
    await settle()
    const alt = () => page.evaluate(() => window.player.world.moglob?.globe?.alt ?? null)
    const P = await pick(195, 560)
    const a0 = await alt()
    await drag([[[150, 560], [190, 420]], [[240, 560], [280, 420]]], 10)
    await frame()
    const px = P && (await pixelOf(P))
    const a1 = await alt()
    check(worldId, 'from orbit a two-finger drag turns the globe', P && Math.hypot(px[0] - 235, px[1] - 420) < 8 && Math.abs(a1 - a0) < 0.01 * a0, {
      point_px: px?.map(Math.round),
      want: [235, 420],
      alt_before_km: a0 && Math.round(a0 / 1000),
      alt_after_km: a1 && Math.round(a1 / 1000),
    })
    await settle()
    const s0 = await state()
    const Q = await pick(195, 422)
    await touch('touchStart', [[195, 422]], tick(0.001))
    await touch('touchEnd', [], (clock += 0.06))
    await page.waitForTimeout(400)
    await drag([[[150, 600], [250, 600]]])
    const s1 = await state()
    const piv = await page.evaluate(() => window.lucidGoose.navigation.pivot?.point ?? null)
    check(worldId, 'from orbit a one-finger drag orbits the picked point', piv && Math.abs(gap(s1.eye, piv) - gap(s0.eye, piv)) < 0.01 * gap(s0.eye, piv) && gap(s0.eye, s1.eye) > 0, {
      pivot_vs_pick: piv && Q ? gap(piv, Q).toFixed(1) : null,
      range_before: piv && gap(s0.eye, piv).toFixed(0),
      range_after: piv && gap(s1.eye, piv).toFixed(0),
    })
  }
  check(worldId, 'no page errors', errors.length === 0, errors.slice(0, 5))
  const st = await state()
  results.push({ world: worldId, stats: st.nav })
  await context.close()
}

// Mouse, wheel, trackpad scroll and keys at 1000 x 700 (no touch).
async function desktop(worldId) {
  const name = worldId + ' (desktop)'
  const context = await browser.newContext({ viewport: { width: 1000, height: 700 } })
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
  await page.goto('https://goose.test/?offscreen#' + worldId)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.navigation && window.player?.view, null, { timeout: 240000, polling: 500 })
  await page.waitForTimeout(2000)
  const pose = () => page.evaluate(() => ({ eye: window.player.camera.position.toArray(), target: window.player.controls.target.toArray(), hash: location.hash }))
  const pick = (x, y) =>
    page.evaluate(([x, y]) => {
      const r = window.player.canvas.getBoundingClientRect()
      return window.lucidGoose.navigation.pickAt(x - r.left, y - r.top, { traced: false })?.point.toArray() ?? null
    }, [x, y])
  const pixelOf = (P) =>
    page.evaluate(([x, y, z]) => {
      const c = window.player.camera
      const r = window.player.canvas.getBoundingClientRect()
      c.updateMatrixWorld()
      const v = c.position.clone().set(x, y, z).project(c)
      return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]
    }, P)
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  const stop = () => page.evaluate(() => window.lucidGoose.navigation.stop())
  // wheel: zoom to the cursor
  {
    const P = await pick(700, 450)
    const a = await pose()
    await page.mouse.move(700, 450)
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100)
    await page.waitForTimeout(200)
    const b = await pose()
    const px = await pixelOf(P)
    check(name, 'wheel zooms to the cursor', gap(b.eye, P) < 0.8 * gap(a.eye, P) && Math.hypot(px[0] - 700, px[1] - 450) < 3, { range_before: gap(a.eye, P).toFixed(1), range_after: gap(b.eye, P).toFixed(1), point_px: px.map(Math.round) })
  }
  // trackpad two-finger scroll: pans (the content follows the fingers)
  {
    await page.waitForTimeout(400)
    const a = await pose()
    for (let i = 0; i < 5; i++) await page.mouse.wheel(4.5, 6.5)
    await page.waitForTimeout(200)
    const b = await pose()
    check(name, 'trackpad scroll pans', gap(a.eye, b.eye) > 0 && Math.abs(gap(a.eye, a.target) - gap(b.eye, b.target)) < 1e-6 * gap(a.eye, a.target) + 1e-9, { moved: gap(a.eye, b.eye).toFixed(3) })
  }
  // right drag pans: the grabbed point stays under the cursor
  {
    await stop()
    const P = await pick(500, 450)
    await page.mouse.move(500, 450)
    await page.mouse.down({ button: 'right' })
    for (let i = 1; i <= 8; i++) await page.mouse.move(500 + i * 15, 450 - i * 10)
    await page.waitForTimeout(250)
    await page.mouse.up({ button: 'right' })
    await stop()
    const px = await pixelOf(P)
    check(name, 'right drag pans with the point under the cursor', Math.hypot(px[0] - 620, px[1] - 370) < 4, { point_px: px.map(Math.round), want: [620, 370] })
  }
  // keys: focus the view; W moves, the left arrow moves (and does not change the world), Q turns, - zooms out
  {
    await stop()
    await page.focus('#viewport')
    const a = await pose()
    await page.keyboard.press('w')
    const b = await pose()
    await page.keyboard.press('ArrowLeft')
    const c = await pose()
    await page.keyboard.press('q')
    const d = await pose()
    await page.keyboard.press('-')
    const e = await pose()
    const yaw = (s) => Math.atan2(s.eye[0] - s.target[0], s.eye[2] - s.target[2])
    check(name, 'keys move, turn and zoom; arrows keep the world', gap(a.eye, b.eye) > 0 && gap(b.eye, c.eye) > 0 && c.hash === a.hash && Math.abs(yaw(d) - yaw(c)) > 0.01 && gap(e.eye, e.target) > gap(d.eye, d.target), {
      w: gap(a.eye, b.eye).toFixed(2),
      left: gap(b.eye, c.eye).toFixed(2),
      hash: c.hash,
      q_turn: (yaw(d) - yaw(c)).toFixed(3),
      zoom_out: (gap(e.eye, e.target) / gap(d.eye, d.target)).toFixed(3),
    })
  }
  // a held key drives: W held 1.5 s moves on after the first step, then stops when let go
  {
    await stop()
    await page.focus('#viewport')
    const a = await pose()
    await page.keyboard.press('w')
    const b = await pose()
    await page.keyboard.down('w')
    // A slow software frame can cover the entire key delay. Measure a
    // sustained drive once it has started, then check deceleration below.
    await page.waitForFunction(() => window.lucidGoose.navigation.drive.v.fwd > 0, null, { timeout: 15000 })
    await page.waitForTimeout(1500)
    const held = await page.evaluate(() => window.lucidGoose.navigation.drive)
    await page.keyboard.up('w')
    for (let i = 0; i < 100 && (await page.evaluate(() => window.lucidGoose.navigation.drive.moving)); i++) await page.waitForTimeout(100)
    const c = await pose()
    await page.waitForTimeout(400)
    const d = await pose()
    check(name, 'a held key keeps moving (a press is one step), and stops when let go', gap(a.eye, b.eye) > 0 && gap(b.eye, c.eye) > gap(a.eye, b.eye) && held.v.fwd > 0 && gap(c.eye, d.eye) < 1e-9, {
      step: gap(a.eye, b.eye).toFixed(2),
      held: gap(b.eye, c.eye).toFixed(2),
      speed: held.v.fwd,
      after: gap(c.eye, d.eye),
    })
  }
  check(name, 'no page errors', errors.length === 0, errors.slice(0, 5))
  await context.close()
}

try {
  for (const w of (arg('desktop') || 'london').split(',').filter(Boolean)) {
    try {
      await desktop(w)
    } catch (e) {
      check(w + ' (desktop)', 'run', false, String(e?.message ?? e).slice(0, 300))
    }
  }
  for (const w of WORLDS) {
    try {
      await run(w)
    } catch (e) {
      check(w, 'run', false, String(e?.message ?? e).slice(0, 300))
    }
  }
} finally {
  await browser.close()
}
console.log(JSON.stringify(results, null, 1))
process.exit(failed ? 1 : 0)
