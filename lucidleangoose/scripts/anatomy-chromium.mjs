// CHROMIUM=/usr/bin/chromium node scripts/anatomy-chromium.mjs mixed [lucidleangoose checkout]
// Source modules and fixed clocks, without a renderer. Compare only matching browsers.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const actor = process.argv[2] ?? 'mixed'
const here = new URL('../', import.meta.url)
const root = process.argv[3] ? pathToFileURL(resolve(process.argv[3]) + '/') : here
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const revision = git('rev-parse', 'HEAD')
const changes = git('status', '--porcelain', '--', 'src', 'public/wildlife/fox.json', '../lucid/core')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  page.on('requestfailed', r => console.error('Module request failed', r.url(), r.failure()?.errorText))
  page.on('console', m => { if (m.type() === 'error') console.error(m.text()) })
  const origin = 'https://anatomy.test'
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const p = url.pathname
    if (url.origin !== origin) return route.abort()
    if (p === '/') return route.fulfill({
      contentType: 'text/html',
      body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
    })
    if (p === '/public/wildlife/fox.json') return route.fulfill({
      path: fileURLToPath(new URL('.' + p, root)), contentType: 'application/json',
    })
    const fixture = p === '/scripts/anatomy-workload.mjs'
    if (!fixture && !/^\/(src|node_modules\/three|lucid\/core)\/[\w./-]+\.m?js$/.test(p)) return route.abort()
    const path = new URL((p.startsWith('/lucid/core/') ? '..' : '.') + p, fixture ? here : root)
    return route.fulfill({ path: fileURLToPath(path), contentType: 'application/javascript' })
  })
  await page.goto(origin)
  const { warmup, frames } = await page.evaluate(async actor => {
    const { fixedActors, warmup, frames } = await import('/scripts/anatomy-workload.mjs')
    const { frame, record } = fixedActors(actor)
    for (let i = 0; i < warmup; i++) frame(i)
    const chunks = []
    const hash = { update(values) { chunks.push(new Uint8Array(values.buffer, values.byteOffset, values.byteLength).slice()) } }
    window.measure = () => {
      for (let i = 0; i < frames; i++) {
        frame(i + warmup)
        record(hash)
      }
    }
    window.digest = async () => {
      const all = new Uint8Array(chunks.reduce((n, a) => n + a.length, 0))
      let at = 0
      for (const a of chunks) {
        all.set(a, at)
        at += a.length
      }
      const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', all))
      return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
    }
    return { warmup, frames }
  }, actor)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('HeapProfiler.enable')
  await cdp.send('HeapProfiler.startSampling', {
    samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true,
  })
  await page.evaluate(() => window.measure())
  const { profile } = await cdp.send('HeapProfiler.stopSampling')
  const sums = {}
  function count(node) {
    const { url, functionName } = node.callFrame
    if (url.endsWith('/characters/anatomy.js') && node.selfSize)
      sums[functionName] = (sums[functionName] ?? 0) + node.selfSize
    for (const child of node.children) count(child)
  }
  count(profile.head)
  if (!Object.keys(sums).length) throw Error('No anatomy samples')
  const data = {
    chromium: browser.version(), revision, changes, actor, warmup, frames,
    sha256: await page.evaluate(() => window.digest()),
    anatomySampleBytesPerFrame: Math.round(Object.values(sums).reduce((a, b) => a + b, 0) / frames),
    functionsBytesPerFrame: Object.fromEntries(Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, Math.round(n / frames)])),
  }
  console.log(JSON.stringify(data))
} finally {
  await browser.close()
}
