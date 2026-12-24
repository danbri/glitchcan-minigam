// Do the blinks and the glances of Ana run while she dances in the built app? node scripts/ana-dance-face.mjs [app folder] [--song 102] [--style 0] [--seconds 60] [--from 0] [--pictures 6] [--view face|whole] [--tries <file>] [--sharp 1|2|3] [--out <folder for pictures>]
// The clock is stepped by hand, 30 times a second: sound to her ears, body, reflexes of the face. Counts blinks, small eye movements and looks to the side; draws her at equal steps of the time, and in one blink. For each picture: the height of the two corners of the mouth over the middle of the lips, in mm, in the picture (against the line of her eyes) and on the head. With --view whole the pictures show the dance in the app (those of ana-dance-check.mjs show her at rest: it moves the numbers and not the picture). --tries: a JSON file of resting faces { name: { muscle: activation } }: each one is drawn at the same moment of the dance. Changes nothing.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright'
const args = process.argv.slice(2), flag = (name, or) => { const i = args.indexOf('--' + name); return i < 0 ? or : args.splice(i, 2)[1] }
const song = +flag('song', 102), style = +flag('style', 0), seconds = +flag('seconds', 60), from = +flag('from', 0), pictures = +flag('pictures', 6), view = flag('view', 'face'), tries = flag('tries', null), out = flag('out', null), root = resolve(args[0] || 'app'), origin = 'https://ana.test'
if (out) mkdirSync(out, { recursive: true })
const executablePath = process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f))
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: +flag('sharp', 1) }); page.setDefaultTimeout(180000); page.on('pageerror', (e) => console.log('ERROR', e.message))
  await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); return url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path) ? route.abort() : route.fulfill({ path }) })
  await page.addInitScript(() => {
    let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.paused = true; cancelAnimationFrame(p.loop) } })
    const make = WebAssembly.instantiate; WebAssembly.instantiate = async (...a) => { const r = await make(...a), e = (r.instance ?? r).exports; if (e.d_hear) window.ears = e; return r }
  })
  await page.goto(origin + '/index.html?offscreen&renderer=webgpu#ana?do=dance&view=' + view)
  await page.waitForFunction(() => window.ready && window.ears && player.world.atlas?.ana?.state?.name === 'dance' && document.querySelector('#ana-play'))
  const draw = async (name) => { await page.evaluate(() => { player.last = null; player.stillFrame = null; player.frame(performance.now()) }); await page.waitForFunction(() => !player.stage.busy && !player.stage.pending); if (out) await page.screenshot({ path: resolve(out, name + '.png') }) }
  await draw(view + '-first')
  await page.evaluate(([n, k]) => {
    const ana = player.world.atlas.ana, d = ana.state, s = d.sound, w = window.ears; s.wanted = n; s.style = k; void s.tempo; d.fed = true
    s.listen = () => { const n = 1600, sides = s.make(n), x = Float32Array.from(sides[0], (v, i) => (v + (sides[1] ?? sides[0])[i]) / 2), q = w.d_in(n); new Float32Array(w.memory.buffer, q, n).set(x); w.d_hear(n) }
    // The corners of the mouth against the middle of the lips: what the camera sees, with the line of her eyes as level, and in the frame of the head.
    const pose = ana.pose; let cam = null; ana.pose = function (frame, ...a) { cam = { eye: [...frame.eye], rt: [...frame.rt], up: [...frame.up], fw: [...frame.fw] }; return pose.call(this, frame, ...a) }
    window.mouth = () => { const h = ana.face.head, f = h.face, K = f.common.marks, M = h.group.matrix.elements, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], own = (i) => [f.pos[3 * i], f.pos[3 * i + 1], f.pos[3 * i + 2]]
      const seen = (p) => { const d = [0, 1, 2].map((k) => M[k] * p[0] + M[4 + k] * p[1] + M[8 + k] * p[2] + M[12 + k] - cam.eye[k]), z = dot(d, cam.fw); return [dot(d, cam.rt) / z, dot(d, cam.up) / z, z] }
      const [u, l] = f.pair[9], middle = own(u).map((v, k) => (v + own(l)[k]) / 2), corners = [K.corner, f.common.a.mirror[K.corner]].map(own), [A, B] = f.eyes.map((e) => seen(e.at)), flip = B[0] > A[0] ? 1 : -1, x = flip * (B[0] - A[0]), y = flip * (B[1] - A[1]), n = Math.hypot(x, y), m = seen(middle), mm = (v) => +(1000 * v).toFixed(1)
      return { picture: corners.map((c) => { const q = seen(c); return mm(m[2] * ((q[1] - m[1]) * x - (q[0] - m[0]) * y) / n) }), head: corners.map((c) => mm(c[1] - middle[1])), lids: f.eyes.map((e) => +e.up.toFixed(2)) } }
    const r = ana.face.reflex, f = r.face, N = (window.count = { t: 0, blinks: 0, side: 0, small: 0, aside: 0, busy: 0, looks: 0, away: false, big: 0, last: r.blinks.at(-1), wander: f.wander, eyes: [] })
    window.go = (secs, blink) => { const end = N.t + secs; while (N.t < end) { ana.advance(1 / 30); N.t += 1 / 30; const b = r.blinks.at(-1); if (b !== N.last) { N.last = b; N.blinks++ } if (f.wander !== N.wander) { N.wander = f.wander; Math.hypot(...f.wander) > 0.045 ? N.side++ : N.small++ } const away = !!d.signals.look; if (away && !N.away) N.looks++; N.away = away; N.busy += r.signal.busy / 30; const e = f.eyes[0]; N.eyes.push([e.yaw, e.pitch]); if (N.eyes.length > 3) { const o = N.eyes.at(-4); if (Math.hypot(o[0] - e.yaw, o[1] - e.pitch) > 0.105) { if (!(N.t - N.jump < 0.5)) N.big++; N.jump = N.t } } if (blink && r.shut > 0.01 && r.shut < 0.06) return true } return false }
  }, [song, style])
  if (from) await page.evaluate((s) => go(s), from)
  if (tries) {
    for (const at of [1, 2]) {
      await page.evaluate(() => { const d = player.world.atlas.ana.state; d.own ??= d.advance; d.advance = d.own; delete window.rest; go(6) })
      for (const [name, set] of Object.entries(JSON.parse(readFileSync(tries, 'utf8')))) {
        await page.evaluate((set) => { const ana = player.world.atlas.ana, d = ana.state, r = ana.face.reflex; d.advance = () => {}; Object.defineProperty(d, 'resting', { get: () => set, configurable: true }); for (let i = 0; i < 45; i++) { r.film = 1; ana.advance(1 / 30) } }, set)
        await draw(`try-${at}-${name}`)
      }
    }
    process.exitCode = 0; await browser.close(); process.exit()
  }
  const lips = []; const part = seconds / pictures; for (let k = 1; k <= pictures; k++) { await page.evaluate((s) => go(s), part); await draw(view + '-' + k); const line = await page.evaluate(() => { const a = player.world.atlas.ana; return { t: Math.round(count.t), says: a.state.says, fallen: a.state.fallen, blinks: count.blinks, small: count.small, side: count.side, turns: count.big, busy: +(count.busy / count.t).toFixed(3), mouth: mouth() } }); lips.push(line.mouth); console.log(JSON.stringify(line)) }
  const up = (of) => lips.filter((m) => (m[of][0] + m[of][1]) / 2 >= 0).length, both = (of) => lips.filter((m) => Math.min(...m[of]) >= 0).length
  console.log(`corners of the mouth level with or over the middle of the lips: in the picture, mean of the two ${up('picture')}, each of the two ${both('picture')}; on the head, mean ${up('head')}, each ${both('head')}; of ${lips.length} pictures`)
  if (await page.evaluate(() => go(30, true))) await draw(view + '-blink')
  const c = await page.evaluate(() => { const y = count.eyes.map((e) => e[0] * 57.3), p = count.eyes.map((e) => e[1] * 57.3), of = (a) => { const s = a.slice().sort((x, z) => x - z); return [s[Math.floor(0.05 * s.length)], s[Math.floor(0.95 * s.length)]].map((v) => +v.toFixed(1)) }; return { ...count, eyes: undefined, wander: undefined, yaw: of(y), pitch: of(p) } }), k = 60 / c.t
  console.log(`in ${c.t.toFixed(0)} s: blinks ${(c.blinks * k).toFixed(1)}, small eye movements ${(c.small * k).toFixed(1)}, looks to the side ${(c.side * k).toFixed(1)} at rest and ${(c.looks * k).toFixed(1)} of the dance, turns of the eyes over 6 degrees in 0.1 s ${(c.big * k).toFixed(1)} in each minute | attention ${(c.busy / c.t).toFixed(3)} | right eye, 5 to 95 %: side ${c.yaw} deg, up and down ${c.pitch} deg`)
} finally { await browser.close() }
