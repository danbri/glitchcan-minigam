// The SDF fields at half resolution (src/engine/field-upsample.js) against full resolution, in one page: the bench
// switch `halffield` (A full, B half) flips between frozen frames of the real player, so both pictures have the same
// pose, light and scenery. Per scene and field mode:
//   - pixel error over the whole frame and over the field's own pixels (the pixels that change when the actor is
//     hidden): mean absolute error in 8-bit levels, share of pixels off by more than 24 levels (sum of R, G, B),
//     PSNR;
//   - GPU time (timestamps, ?gputime=split): the SDF fields pass and the whole submission, interleaved A/B in blocks.
//   node scripts/half-field-browser.mjs [--dist <built app>] [--frames 12] [--scenes dragon,donkey] [--tier quest]
//        [--size 640x400] [--out <json>]
// Build into a scratch folder (never app/): npx vite build --outDir <dir>. Chromium headless shell, WebGPU on
// Dawn's SwiftShader (?offscreen readback). SOFTWARE RENDERER: the times are relative only.
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { summarize } from '../src/bench/stats.js'

const arg = (n, d = null) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : d
}
const root = path.resolve(arg('dist') ?? fileURLToPath(new URL('../dist', import.meta.url)))
if (!fs.existsSync(path.join(root, 'index.html'))) throw Error('Build the app first: npx vite build --outDir <dir>, then --dist <dir>')
const FRAMES = Number(arg('frames', 12))
const SCENES = (arg('scenes') ?? 'dragon,donkey').split(',')
const MODES = (arg('modes') ?? 'portable,standard').split(',')
const TIER = arg('tier', 'quest')
const [W, H] = (arg('size') ?? '640x400').split('x').map(Number)
const origin = 'https://lg.test'
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}

// Freeze the player: frames are drawn only on request (as scripts/quest-fields-browser.mjs).
function instrument() {
  let current
  Object.defineProperty(window, 'player', {
    get: () => current,
    set(p) {
      current = p
      p.paused = true
      const frame = p.frame.bind(p)
      p.frame = () => {}
      window.draw = (hideActor = false) => {
        const { world } = p
        const actors = world.sparring?.actors ?? [world.character]
        for (const a of actors) if (a?.anatomy) a.anatomy.visible = !hideActor
        p.stillFrame = p.last = null
        frame(performance.now())
      }
    },
  })
}
const pixels = () => {
  const c = player.outputCanvas
  return Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data)
}

function compare(a, b, mask) {
  let sum = 0,
    sq = 0,
    off = 0,
    n = 0
  const count = (i) => {
    const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])
    sum += d / 3
    for (let j = 0; j < 3; j++) sq += (a[i + j] - b[i + j]) ** 2
    if (d > 24) off++
    n++
  }
  if (mask) for (const p of mask) count(p * 4)
  else for (let i = 0; i < a.length; i += 4) count(i)
  const mse = sq / (3 * n)
  return { pixels: n, mae: +(sum / n).toFixed(3), off24: off, off24_pct: +((100 * off) / n).toFixed(3), psnr_db: mse ? +(10 * Math.log10((255 * 255) / mse)).toFixed(2) : Infinity }
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'],
})
const report = { chromium: browser.version(), tier: TIER, size: [W, H], frames: FRAMES, results: [] }
const errors = []
try {
  for (const mode of MODES)
    for (const scene of SCENES) {
      const page = await browser.newPage({ viewport: { width: W, height: H } })
      page.setDefaultTimeout(300000)
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 400)))
      await page.route('**/*', (r) => {
        const url = new URL(r.request().url())
        const file = path.resolve(root, decodeURIComponent(url.pathname.slice(1)) || 'index.html')
        if (url.origin !== origin || !file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.abort()
        return r.fulfill({ path: file })
      })
      await page.addInitScript(instrument)
      await page.goto(origin + '/?offscreen&gputime=split&tier=' + TIER + '&fields=' + mode + '#' + scene)
      await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
      const draw = async (hide = false) => {
        await page.evaluate((h) => window.draw(h), hide)
        await page.waitForFunction(() => !player.stage.busy && player.stage.pending === 0)
      }
      const set = (on) => page.evaluate((on) => window.lucidGoose.bench.setToggle('halffield', on), on)
      if (!(await set(false))) throw Error('No halffield switch in this build')
      // warm both pipelines
      for (const on of [false, true, false]) {
        await set(on)
        await draw()
      }
      const size = await page.evaluate(() => [player.outputCanvas.width, player.outputCanvas.height])
      await set(false)
      await draw()
      const full = await page.evaluate(pixels)
      await draw(true)
      const bare = await page.evaluate(pixels)
      await set(true)
      await draw()
      const half = await page.evaluate(pixels)
      const mask = []
      for (let i = 0; i < full.length; i += 4)
        if (Math.abs(full[i] - bare[i]) + Math.abs(full[i + 1] - bare[i + 1]) + Math.abs(full[i + 2] - bare[i + 2]) > 24) mask.push(i / 4)
      // Interleaved timing: blocks of 3 frames, the first frame after a flip dropped.
      const times = await page.evaluate(
        async ([frames]) => {
          const c = player.stage.timing.channel('page')
          const got = { a: { fields: [], submit: [] }, b: { fields: [], submit: [] } }
          let arm = 'a'
          const taps = []
          for (const name of ['fields', 'submit']) {
            const r = c[name]
            const add = r.add
            r.add = (v) => {
              add(v)
              if (Number.isFinite(v) && !window.__settle) got[arm][name].push(v)
            }
            taps.push(() => (r.add = add))
          }
          const wait = () => new Promise((f) => setTimeout(f, 50))
          let k = 0
          while ((got.a.submit.length < frames || got.b.submit.length < frames) && k < frames * 6) {
            const on = Math.floor(k / 3) % 2 === 1
            window.lucidGoose.bench.setToggle('halffield', on)
            window.__settle = k % 3 === 0
            // results arrive after the GPU is done: wait, then tag the arm that drew
            arm = on ? 'b' : 'a'
            window.draw(false)
            while (player.stage.busy || player.stage.pending) await wait()
            await wait()
            await wait()
            k++
          }
          window.__settle = false
          taps.forEach((f) => f())
          return got
        },
        [FRAMES],
      )
      const s = (v) => summarize(v)
      const r = {
        scene,
        mode,
        render: size,
        field_pixels: mask.length,
        error_frame: compare(full, half, null),
        error_field: compare(full, half, mask),
        a_full: { fields: s(times.a.fields), submit: s(times.a.submit) },
        b_half: { fields: s(times.b.fields), submit: s(times.b.submit) },
      }
      report.results.push(r)
      const f = (x) => (x ? x.median.toFixed(1) + ' ms (p95 ' + x.p95.toFixed(1) + ', n ' + x.n + ')' : '-')
      console.log(
        `${scene} ${mode} ${size.join('x')}: field pixels ${mask.length}; field MAE ${r.error_field.mae}, off>24 ${r.error_field.off24_pct}% , PSNR ${r.error_field.psnr_db} dB; frame MAE ${r.error_frame.mae}, PSNR ${r.error_frame.psnr_db} dB`,
      )
      console.log(`  fields pass A full ${f(r.a_full.fields)} · B half ${f(r.b_half.fields)} · submit A ${f(r.a_full.submit)} · B ${f(r.b_half.submit)}`)
      const out = arg('pictures')
      if (out) {
        fs.mkdirSync(out, { recursive: true })
        for (const [name, data] of [['full', full], ['half', half]])
          fs.writeFileSync(path.join(out, `${scene}-${mode}-${name}.rgba`), Buffer.from(Uint8Array.from(data)))
      }
      await page.close()
    }
} finally {
  await browser.close()
}
report.errors = errors.slice(0, 20)
if (errors.length) console.log('Page errors: ' + errors.length + '\n' + errors.slice(0, 5).join('\n'))
const out = arg('out')
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1) + '\n')
