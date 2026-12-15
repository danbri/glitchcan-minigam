// Headless check of the retired routes (engine/placed-scenes.js retiredRoute): #arctic and #sparring open the
// placed whale and fox fight in #moglob and keep every key #moglob reads (url-keys.js). #arctic?act=roll&sexpr:
// the link keeps sexpr and Live edit opens on the source; #sparring?grab&view=silver: the link keeps grab, the
// silver fox is picked and the bout starts with its grab when the fox fight has the focus. 390 x 844.
//   node scripts/redirects-browser.mjs [--dist <built app>]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat), WAIT (ms, 15000).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-redirects-'))
  // Not minified: the probe's stacks name the writer function.
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error', '--minify', 'false'], { cwd: ROOT, stdio: 'inherit' })
}
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'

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
const open = async (hash) => {
  await page.goto('https://goose.test/?offscreen' + hash)
  await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
}
const focusOn = (id, ms) => page.waitForFunction((id) => window.player.world.moglob?.placed?.focus()?.id === id, id, { timeout: ms, polling: 500 }).then(() => true, () => false)

// 1. #arctic?act=roll&sexpr: the whale's link, its roll event and sexpr; Live edit open on the source.
await open('#arctic?act=roll&sexpr')
let hash = await page.evaluate(() => location.hash)
check('#arctic keeps sexpr and turns act into the event', /^#moglob\?/.test(hash) && /[?&]sexpr(&|$)/.test(hash) && /event=whale\.roll/.test(hash), hash)
check('the whale has the focus', await focusOn('whale', 180000), null)
await page.waitForTimeout(3000)
const live = await page.evaluate(() => ({ hidden: document.querySelector('#live-panel')?.hidden ?? null }))
check('sexpr opens Live edit', live.hidden === false, live)

// 2. #sparring?grab&view=silver: grab kept, the silver fox picked, the bout starts with its grab.
await open('#sparring?grab&view=silver')
hash = await page.evaluate(() => location.hash)
check('#sparring keeps grab and turns view=silver into pick-silver', /[?&]grab(&|$)/.test(hash) && /event=fox-fight\.pick-silver/.test(hash), hash)
check('the fox fight has the focus', await focusOn('fox-fight', 180000), null)
const fight = await page.evaluate(() => {
  const w = window.player.world
  return { grabbed: w.grabbed === true, selected: w.sparring?.selected ?? null, label: w.sparring?.sim?.label ?? null }
})
check('grab ran once on the focus, by the picked silver fox', fight.grabbed && fight.selected === 1, fight)
check('no page errors', errors.length === 0, errors.slice(0, 3))
await browser.close()
console.error(failed ? failed + ' failed' : 'all passed')
process.exit(failed ? 1 : 0)
