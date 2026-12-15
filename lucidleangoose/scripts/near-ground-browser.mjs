// Regression check of the sky band fault (2026-12-15): the cab rank deep link on a
// phone (390 x 760) showed water and sky streaks in the lower part of the screen,
// because the view's near plane (5 m) cut the near pavement away. Opens the pose
// in full rendering and in Lite (?quality=lite), waits for frames, and counts
// water-like pixels (blue over red by more than 18) in rows 62-82 % of the canvas.
// Pass: under 20 % in both (the fault: 100 %; fixed: under 1 %). Fix and numbers:
// docs/sdf-overdraw-20261215.md, section 6.
//   node scripts/near-ground-browser.mjs [--dist <built app>] [--out <dir for captures>] [--frames 4]
// vite build into a scratch folder (never app/); Chromium headless shell, WebGPU on
// Dawn's SwiftShader, ?offscreen; requests answered from the build and the local
// londat and Moglob clones. Env: CHROMIUM, MOGLOB_DIR, LONDAT_DIR.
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
export const POSE = '#moglob?lon=-0.019554&lat=51.504543&range=15&heading=37&pitch=9&time=2026-12-15T12:00Z'
const LIMIT = 0.2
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-near-ground-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out')
if (out) fs.mkdirSync(out, { recursive: true })
const FRAMES = Number(arg('frames')) || 4
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})

async function check(name, query) {
  const context = await browser.newContext({ viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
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
  await page.goto('https://goose.test/?offscreen' + query + POSE)
  await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 400000, polling: 500 })
  const result = await page.evaluate(
    async ([k]) => {
      const c = window.player.stage.timing.channel('page')
      const start = c.encode.summary()?.total ?? 0
      const end = performance.now() + 400000
      while ((c.encode.summary()?.total ?? 0) < start + k && performance.now() < end) await new Promise((f) => setTimeout(f, 300))
      await new Promise((f) => setTimeout(f, 1500))
      const canvas = document.querySelector('canvas')
      const g = canvas.getContext('2d')
      const { width: w, height: h } = canvas
      const px = g.getImageData(0, Math.floor(h * 0.62), w, Math.floor(h * 0.2)).data
      let n = 0,
        wet = 0
      for (let i = 0; i < px.length; i += 4) {
        n++
        if (px[i + 2] - px[i] > 18) wet++
      }
      return { wet: wet / n, near: window.player.camera.near, economy: window.player.economy, size: [w, h] }
    },
    [FRAMES],
  )
  if (out) await page.screenshot({ path: path.join(out, 'near-ground-' + name + '.png') })
  await context.close()
  return { name, ...result, ok: result.wet < LIMIT }
}

let failed = false
try {
  for (const [name, q] of [['full', ''], ['lite', '&quality=lite']]) {
    const r = await check(name, q)
    failed ||= !r.ok
    console.log(
      (r.ok ? 'PASS ' : 'FAIL ') + name + ': water-like pixels in the lower band ' + (r.wet * 100).toFixed(1) + ' % (limit ' + LIMIT * 100 + ' %), near ' + r.near.toFixed(3) + ' units, Lite ' + r.economy + ', canvas ' + r.size.join('x'),
    )
  }
} finally {
  await browser.close()
}
process.exitCode = failed ? 1 : 0
