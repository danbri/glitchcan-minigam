// Captures of Squibb in the flight studio (#dragon?view=flight, view=flight-front) at the phone size: a side and a
// front view with the centre of mass and the centre of lift marked (an overlay the script draws from the model's
// numbers, projected by the page's camera), and a strip of 8 frames over one wing beat (the studio's clock paused;
// the script steps the studio by 1/60 s until the left wing's phase reaches each eighth, so a slow software frame
// does not change the strip). vite build into a scratch folder (never app/), headless Chromium, WebGPU on
// SwiftShader: software pictures. Docs: docs/squibb-anatomy-20261215.md sections 9 and 10.
//   node scripts/squibb-flight-browser.mjs --out <dir> [--dist <built app>] [--tag after]
//     [--com y,z] [--lift z] [--cruise z] [--steps side,front,strip,xray]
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
const out = path.resolve(arg('out') ?? path.join(os.tmpdir(), 'squibb-flight'))
fs.mkdirSync(out, { recursive: true })
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-squibb-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const tag = arg('tag', 'run')
const steps = arg('steps', 'side,front,strip').split(',')
// the markers (body frame, metres): from the document's physics.mass unless given
const doc = JSON.parse(fs.readFileSync(path.join(dist, 'dragon/squibb.json'), 'utf8'))
const mass = doc.physics?.mass
const com = arg('com') ? arg('com').split(',').map(Number) : [mass.com[1], mass.com[2]]
const lift = Number(arg('lift', mass?.lift.quarterChord))
const cruise = Number(arg('cruise', mass?.lift.beat?.find((b) => b.power === 0.6)?.z))
const report = { when: new Date().toISOString(), software: true, tag, com, lift, cruise, shots: [], errors: [] }

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] })
async function open(view) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.on('pageerror', (e) => report.errors.push('pageerror: ' + e.message))
  page.on('console', (m) => {
    const t = m.text()
    if (m.type() === 'error' || /WGSL|GPUValidationError/i.test(t)) report.errors.push(m.type() + ': ' + t.slice(0, 300))
  })
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    const file = u.hostname === 'goose.test' ? path.join(dist, p === '/' ? 'index.html' : p) : null
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ path: file })
  })
  await page.goto('https://goose.test/?offscreen#dragon?view=' + view)
  await page.waitForFunction(() => window.ready && window.player?.world?.dragon?.flight, null, { timeout: 400000, polling: 500 })
  return page
}
async function drawn(page, n = 2) {
  await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
  await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout: 600000, polling: 200 })
}
// pause the studio and run it on by s seconds (or to a phase of the left wing) without drawing
const advance = (page, { seconds = 0, phase = null }) =>
  page.evaluate(
    ({ seconds, phase }) => {
      const w = window.player.world
      const studio = w.dragon.flight
      studio.clock.paused = true
      const pose = w.dragon.mind.pose
      let n = 0
      for (let t = 0; t < seconds; t += 1 / 60) studio.step(1 / 60, pose)
      if (phase != null) {
        // run to the first crossing of the phase (from below)
        let last = studio.wings.sim.wings[0].phase
        for (; n < 600; n++) {
          studio.step(1 / 60, pose)
          const p = studio.wings.sim.wings[0].phase
          const crossed = last <= p ? last < phase && p >= phase : last < phase || p >= phase
          last = p
          if (crossed) break
        }
      }
      const wing = studio.wings.sim.wings[0]
      return { phase: +wing.phase.toFixed(3), elev: +((wing.q.elev * 180) / Math.PI).toFixed(1), fold: +((wing.q.fold * 180) / Math.PI).toFixed(1), lift: +((studio.wings.sim.wings[0].lift + studio.wings.sim.wings[1].lift) / (1800 * 9.81)).toFixed(2), power: +studio.wings.demand.power.toFixed(2), steps: n }
    },
    { seconds, phase },
  )
// the overlay: centre of mass (white), the glide quarter chord (orange) and the cruise beat's lift centre (yellow)
const mark = (page, label) =>
  page.evaluate(
    ({ com, lift, cruise, label }) => {
      document.getElementById('sq-marks')?.remove()
      const p = window.player
      const actor = p.world.objects.get('dragon')
      actor.updateWorldMatrix(true, false)
      const V = actor.position.constructor
      const box = p.outputCanvas?.getBoundingClientRect?.() ?? document.querySelector('canvas').getBoundingClientRect()
      const at = (y, z) => {
        const v = actor.localToWorld(new V(0, y, z)).project(p.camera)
        return [box.left + ((v.x + 1) / 2) * box.width, box.top + ((1 - v.y) / 2) * box.height]
      }
      const div = document.createElement('div')
      div.id = 'sq-marks'
      div.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;font:12px system-ui;color:#fff'
      const dot = ([x, y], colour, text, dy = 0) => {
        div.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:${x - 7}px;top:${y - 7}px;width:14px;height:14px;border-radius:50%;border:2px solid ${colour};box-shadow:0 0 3px #000"></div><div style="position:absolute;left:${x - 1}px;top:${y - 1}px;width:2px;height:2px;background:${colour}"></div><div style="position:absolute;left:${x + 10}px;top:${y - 8 + dy}px;color:${colour};text-shadow:0 0 3px #000">${text}</div>`)
      }
      dot(at(com[0], com[1]), '#fff', 'CoM')
      dot(at(com[0], lift), '#ff9a2e', 'lift (glide, c/4)', 14)
      if (Number.isFinite(cruise)) dot(at(com[0], cruise), '#ffe34a', 'lift (cruise beat)', 28)
      div.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:8px;top:150px;background:#0008;padding:4px 6px;border-radius:4px">${label}</div>`)
      document.body.appendChild(div)
    },
    { com, lift, cruise, label },
  )
const shot = async (page, name, info) => {
  const file = path.join(out, name + '.png')
  await page.screenshot({ path: file })
  report.shots.push({ name, ...info })
  console.log(name, JSON.stringify(info))
}

if (steps.includes('side') || steps.includes('strip')) {
  const page = await open('flight')
  await drawn(page, 3)
  let info = await advance(page, { seconds: 4, phase: 0.25 })
  await drawn(page, 2)
  if (steps.includes('side')) {
    await mark(page, `${tag}: side, mid downstroke`)
    await shot(page, `side-${tag}`, info)
    await page.evaluate(() => document.getElementById('sq-marks')?.remove())
  }
  if (steps.includes('strip')) {
    for (let k = 0; k < 8; k++) {
      info = await advance(page, { phase: k / 8 })
      // three frames: the adaptive quality may switch on the first (an empty frame while it rebuilds)
      await drawn(page, 3)
      await shot(page, `strip-${tag}-${k}`, info)
    }
  }
  await page.context().close()
}
if (steps.includes('front')) {
  const page = await open('flight-front')
  await drawn(page, 3)
  const info = await advance(page, { seconds: 4, phase: 0.25 })
  await drawn(page, 2)
  await shot(page, `front-${tag}`, info)
  await page.context().close()
}
await browser.close()
fs.writeFileSync(path.join(out, `report-${tag}.json`), JSON.stringify(report, null, 1))
console.log('errors', report.errors.length, report.errors.slice(0, 3))
