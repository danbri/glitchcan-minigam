// Headless check of the page labels in #moglob (the title, #sequence and #place): they come from what is under
// the eye only (engine/placed-scenes.js eyeLabels, main.js showLabels). A probe records every write to the three
// labels and to document.title with the writer's stack; the check is that each write in a globe world comes from
// showLabels or from the live label of the scene in focus (the whale's chapter, the foxes' move), and that the
// labels read right for every PLACED entry (by its gated link) and for world-level views far from any placed
// scene (the bug: "Crumble", "Canary Wharf", "Patrol" above Stromboli). 390 x 844, WebGPU on SwiftShader.
//   node scripts/labels-browser.mjs [--dist <built app>]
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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-labels-'))
  // Not minified: the probe's stacks name the writer function.
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error', '--minify', 'false'], { cwd: ROOT, stdio: 'inherit' })
}
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const WAIT = Number(process.env.WAIT || 15000)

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
// The probe: every write to h1, #sequence, #place (textContent, replaceChildren, append, prepend) and document.title.
await context.addInitScript(() => {
  window.__labelWrites = []
  const rec = (el, v) => {
    const title = el === 'title'
    if (!title && !(el.id === 'sequence' || el.id === 'place' || el.tagName === 'H1')) return
    const frames = new Error().stack.split('\n').slice(3, 5).map((s) => s.trim().replace(/^at /, '').replace(/ \(.*$/, ''))
    window.__labelWrites.push({ id: title ? 'title' : el.id || 'h1', v: String(v), by: frames.join(' < ') })
  }
  const d = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent')
  Object.defineProperty(Node.prototype, 'textContent', {
    ...d,
    set(v) {
      if (this.nodeType === 1) rec(this, v)
      d.set.call(this, v)
    },
  })
  for (const m of ['replaceChildren', 'append', 'prepend']) {
    const o = Element.prototype[m]
    Element.prototype[m] = function (...a) {
      rec(this, a.map((x) => x?.textContent ?? x).join(''))
      return o.apply(this, a)
    }
  }
  const t = Object.getOwnPropertyDescriptor(Document.prototype, 'title')
  Object.defineProperty(Document.prototype, 'title', {
    ...t,
    set(v) {
      rec('title', v)
      t.set.call(this, v)
    },
  })
})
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
const read = () =>
  page.evaluate(() => ({
    title: document.querySelector('h1').textContent,
    sequence: document.querySelector('#sequence').textContent,
    place: document.querySelector('#place').textContent,
    focus: window.player.world.moglob?.placed?.focus()?.id ?? null,
    writes: window.__labelWrites.splice(0),
  }))
// Writers allowed in a globe world: showLabels, and the live label of a focused scene (whale-player.js labels(),
// spar-panel.js frame()), which only write #place.
const allowed = (w) => /^showLabels\b/.test(w.by) || (w.id === 'place' && /^(labels\d*|frame|Object\.frame)\b/.test(w.by))
let loaded = false
async function visit(name, hash, expect) {
  if (!loaded) {
    await page.goto('https://goose.test/?offscreen' + hash)
    await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
    loaded = true
  } else await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), hash)
  await page.waitForTimeout(WAIT)
  const got = await read()
  const stray = got.writes.filter((w) => !allowed(w))
  check(name + ': every label write is showLabels or the focused scene', stray.length === 0, stray.slice(0, 4))
  const ok = Object.entries(expect).every(([k, v]) => (v instanceof RegExp ? v.test(got[k]) : got[k] === v))
  check(name + ': labels', ok, { title: got.title, sequence: got.sequence, place: got.place, focus: got.focus })
}
// 1. Above Stromboli, off focus (the reported case), first so the page starts there.
await visit('above Stromboli, 6 km out', '#moglob?view=aerial&lon=15.211&lat=38.7937&range=6000&heading=160&pitch=35', { title: 'Stromboli', sequence: 'Earth', place: '', focus: null })
// 2. Every placed entry by its link (gate opened): its own name and place; #place empty or its live label.
for (const p of PLACED)
  await visit(p.id, placedLink(p, { gate: true }), { title: p.name, sequence: p.place, place: p.focus_m ? /.*/ : '' })
// 3. World-level views far from any placed scene.
await visit('mid Atlantic', '#moglob?view=aerial&lon=-30&lat=40&range=3000&pitch=30', { title: 'Moglob', sequence: 'Earth', place: '', focus: null })
await visit('over the Alps', '#moglob?view=aerial&lon=8&lat=46.5&range=8000&pitch=30', { title: 'Moglob', sequence: 'Earth', place: '', focus: null })
await visit('Earth from 20,000 km', '#moglob?view=aerial&lon=-0.0195&lat=51.5049&alt=20000000&pitch=89', { title: 'Moglob', sequence: 'Earth', place: '', focus: null })
await visit('Canary Wharf on Earth -1', '#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25', { title: 'Canary Wharf, Earth -1', sequence: 'Earth -1', place: '' })
await visit('3 km over Greenland Dock', '#moglob?view=aerial&lon=-0.03756&lat=51.49499&range=3000&pitch=89', { title: 'Greenland Dock', sequence: 'Earth', place: '', focus: null })
// 4. Crumble's street in a fresh page: the street's own labels.
loaded = false
await visit('Crumble street', '#moglob?view=street', { title: /^(Crumble|Bramble)$/, sequence: 'Canary Wharf' })
check('no page errors', errors.length === 0, errors.slice(0, 3))
await browser.close()
console.error(failed ? failed + ' failed' : 'all passed')
process.exit(failed ? 1 : 0)
