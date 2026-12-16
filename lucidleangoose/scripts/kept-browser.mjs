#!/usr/bin/env node
// Lucid Goose opened on its own keeps its achievements in this browser (src/engine/kept-vars.js): the test sets
// earth1_righted with the set_story_var tool, reloads, and finds it again; then the chip's Show and Clear, and a
// reload after Clear. Chromium headless shell; the page is served from a build (vite, into a new temporary folder
// unless --dist names one), the rest of the repository from this checkout. Remote map data is answered 404: this
// test is about the page's state, not the world (a world may report errors without map data; they are listed,
// not failed).
//
//   node scripts/kept-browser.mjs [--dist <built app>]
//
// Design: docs/pod-achievements-20261216.md.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const here = path.dirname(fileURLToPath(import.meta.url))
const goose = path.join(here, '..')
const repoRoot = path.join(goose, '..')
const REPO = 'glitchcan-minigam'
const HOST = 'https://goose.test'
const arg = (n) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : null
}
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'goose-kept-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: goose, stdio: 'inherit' })
}
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wasm': 'application/wasm' }

let failed = 0
const check = (name, ok, detail) => {
  if (!ok) failed++
  console.log((ok ? '✔ ' : '✖ ') + name + (ok ? '' : ' ' + JSON.stringify(detail ?? null)))
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
async function until(fn, ms = 60000, every = 250) {
  const t0 = Date.now()
  let v
  while (Date.now() - t0 < ms) {
    try {
      v = await fn()
    } catch {
      v = undefined
    }
    if (v) return v
    await wait(every)
  }
  return v
}

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const errors = []
try {
  const context = await browser.newContext({ viewport: { width: 800, height: 700 } })
  await context.route('**/*', (r) => {
    const u = new URL(r.request().url())
    const p = decodeURIComponent(u.pathname)
    let file = null
    if (u.origin === HOST && p.startsWith(`/${REPO}/lucidleangoose/app/`)) file = path.join(dist, p.slice(`/${REPO}/lucidleangoose/app/`.length))
    else if (u.origin === HOST && p.startsWith(`/${REPO}/`)) file = path.join(repoRoot, p.slice(REPO.length + 2))
    if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
    if (!file || !fs.existsSync(file)) return r.fulfill({ status: 404, body: '' })
    return r.fulfill({ status: 200, body: fs.readFileSync(file), headers: { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' } })
  })
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 160)))
  const APP = `${HOST}/${REPO}/lucidleangoose/app/`
  const open = async () => {
    await page.goto(APP)
    // the tools that change state need a world: wait for one (any; the entry route's map tiles may be missing)
    return until(() => page.evaluate(() => !!window.lucidGoose?.kept && !!window.lucidGoose?.tools && !!window.lucidGoose.world), 240000, 500)
  }
  const vars = () => page.evaluate(() => window.lucidGoose.tools.call('get_story_vars', {}).then((r) => r.vars))
  const kept = () => page.evaluate(() => window.lucidGoose.kept.status())

  check('the page opens on its own and keeps in this browser', (await open()) && (await kept()).mode === 'browser', await kept().catch(String))
  check('a first visit has no earth1_righted', !('earth1_righted' in (await vars())), await vars())
  check('the chip is not shown while nothing is kept', (await page.evaluate(() => window.lucidGoose.keptUI.state().chip)) === null)
  await page.evaluate(() => window.lucidGoose.tools.call('set_story_var', { name: 'earth1_righted', value: 'true' }))
  const stored = await until(() => page.evaluate(() => localStorage.getItem('lucidgoose.kept-state')), 10000)
  check('set_story_var earth1_righted is written to localStorage as a kept-state document', !!stored && JSON.parse(stored).variable.some((v) => v.name === 'earth1_righted' && v.value === true), stored)
  check('the chip says where', /saved in this browser \(1\)/i.test(await until(() => page.evaluate(() => window.lucidGoose.keptUI.state().chip), 5000)), await page.evaluate(() => window.lucidGoose.keptUI.state()))

  await open()
  check('after a reload earth1_righted is true again', (await vars()).earth1_righted === true, await vars())
  check('and the kept copy was read', (await kept()).loaded === true, await kept())
  await page.click('.kept-chip')
  await page.click('.kept-show')
  check('Show lists the document (game state only)', /earth1_righted/.test(await page.textContent('.kept-doc')) && /"@vocab"/.test(await page.textContent('.kept-doc')))
  await page.click('.kept-clear')
  check('Clear deletes the copy and the achievement of this visit', (await page.evaluate(() => localStorage.getItem('lucidgoose.kept-state'))) === null && !('earth1_righted' in (await vars())), await vars())
  await open()
  check('after Clear and a reload nothing is kept', !('earth1_righted' in (await vars())), await vars())
  if (errors.length) console.log('page errors (not failed; no map data here):', [...new Set(errors)].slice(0, 5))
} finally {
  await browser.close()
}
console.log(failed ? `\n${failed} FAILED` : '\nall passed')
process.exit(failed ? 1 : 0)
