// Captures of the fox scenes for the fox body (docs/fox-body-20261216.md): the duel at Ken Wood, the encounter
// (seven pack foxes and Crumble) from the low view and following fox 5, and the anatomy panel on a fox (the
// simulation's bones and muscles). WebGPU on SwiftShader, 390 x 844, the Lite tier.
//   node scripts/fox-body-browser.mjs --dist <built app> --shots <dir> [--scale 1|2] [--tag before|after]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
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
const scale = +arg('scale', 1)
const tag = arg('tag', 'after')
fs.mkdirSync(shots, { recursive: true })
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const AT = '#moglob?view=aerial&lon=-0.1645&lat=51.5733&'
const DUEL = arg('duel', 'range=3.2&heading=120&pitch=14')
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
async function open(event, look = 'range=7&heading=210&pitch=18') {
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
  await page.goto('https://goose.test/?offscreen&tier=lite' + AT + look + '&event=fox-fight.' + event)
  await page.waitForFunction(() => window.ready && window.player?.world?.moglob?.placed?.focus?.()?.sub?.sparring, null, { timeout: 300000, polling: 500 })
  // the wood and the ground stream in: wait for the first frames after it
  await page.waitForTimeout(20000)
  return { page, context, errors }
}
const run = (page, s) =>
  page.evaluate((s) => {
    const sub = window.player.world.moglob.placed.focus().sub
    for (let i = 0; i < Math.round(s * 60); i++) sub.step(1 / 60)
  }, s)
const shot = async (page, name) => {
  await page.waitForTimeout(2500)
  const file = path.join(shots, `${tag}-${name}.png`)
  await page.screenshot({ path: file })
  console.log('wrote', file)
}
const report = {}
// the duel
{
  const { page, context, errors } = await open('bout-stock', DUEL)
  await run(page, 3)
  await shot(page, 'duel')
  await run(page, 2.2)
  await shot(page, 'duel-2')
  report.duel = await page.evaluate(() => {
    const a = window.player.world.moglob.placed.focus().sub.sparring
    return a.actors.map((f) => ({ id: f.id, goals: f.body?.goals ?? null, state: a.sim.label }))
  })
  // the anatomy panel on the red fox: the simulation's bones, muscles and joints under the x-ray skin
  report.duelPanel = await page.evaluate(() => {
    const ui = window.lucidGoose.anatomy
    ui?.open('redFox', { look: true, follow: true })
    return !!ui?.isOpen
  })
  await page.waitForTimeout(8000)
  await shot(page, 'duel-anatomy')
  report.duelErrors = errors
  await context.close()
}
// the encounter
{
  const { page, context, errors } = await open('crumble')
  await run(page, 6)
  await shot(page, 'encounter-low')
  await page.evaluate(() => window.player.world.moglob.placed.focus().sub.sparring.view('fox', 4))
  await run(page, 2)
  await shot(page, 'encounter-fox5')
  report.encounterErrors = errors
  await context.close()
}
console.log(JSON.stringify(report, null, 1))
await browser.close()
