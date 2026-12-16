// Captures of Crumble on the stance contact (docs/ground-contact-20261216.md): #crumble from the side, the plain look
// and the anatomy layers (bones and muscles under an x-ray skin), at a few moments of the walk. WebGPU on SwiftShader,
// 390 x 844. SOFTWARE RENDERING: pictures, not device speed.
//   node scripts/ground-contact-browser.mjs --dist <built app> --shots <dir> [--scale 2] [--tag after]
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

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
const dist = arg('dist')
const shots = arg('shots')
const scale = +arg('scale', 2)
const tag = arg('tag', 'after')
fs.mkdirSync(shots, { recursive: true })
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: scale })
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
await page.goto('https://goose.test/?offscreen#crumble?panel=anatomy&follow=crumble')
await page.waitForFunction(() => window.ready && window.lucidGoose?.anatomy && window.player?.world, null, { timeout: 400000, polling: 500 })
async function drawn(n = 2) {
  await page.evaluate(() => window.lucidGoose.timing?.reset('page'))
  await page.waitForFunction((n) => (window.lucidGoose.timing?.channel('page').encode.summary()?.total ?? 0) >= n, n, { timeout: 600000, polling: 200 })
}
await drawn(3)
// #crumble's camera follows him: turn it round its target to a side view, a little above the shoulder.
const side = () =>
  page.evaluate(() => {
    const p = window.player
    const t = p.controls.target
    const v = p.camera.position.clone().sub(t)
    v.applyAxisAngle({ x: 0, y: 1, z: 0, isVector3: true }, Math.PI / 2)
    v.y += 1.2
    p.camera.position.copy(t).add(v)
    p.camera.lookAt(t)
    p.camera.updateMatrixWorld()
  })
const look = (skin, anatomy) =>
  page.evaluate(
    ({ skin, anatomy }) => {
      const c = window.lucidGoose.compositor
      const g = structuredClone(c.graph())
      delete g.preset
      let lay = g.nodes.find((n) => n.type === 'layers')
      if (!lay) g.nodes.unshift((lay = { id: 'scene', type: 'layers', in: [] }))
      Object.assign(lay, { skin, anatomy })
      c.set({ graph: g })
    },
    { skin, anatomy },
  )
await side()
await drawn(2)
for (const [name, skin, anatomy] of [
  ['crumble', 'solid', ''],
  ['crumble-anatomy', 'ghost', 'bmj'],
  ['crumble-anatomy-2', 'ghost', 'bmj'],
]) {
  await look(skin, anatomy)
  await drawn(3)
  const file = path.join(shots, `${tag}-${name}.png`)
  await page.screenshot({ path: file })
  console.log('wrote', file)
}
console.log(JSON.stringify({ errors }, null, 1))
await browser.close()
