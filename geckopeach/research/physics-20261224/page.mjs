// The switches in a real browser (headless Chromium, not an iPhone): NetVoice with player.physics, man 3 at rate 1.3 and pitch 0.8. Prints the time to the first sound, gaps, load of the audio thread, peak.
//   PLAYWRIGHT=<dir of the package> node page.mjs
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright')
const root = new URL('../..', import.meta.url).pathname
const TYPES = { js: 'text/javascript', json: 'application/json', html: 'text/html', txt: 'text/plain' }
const srv = createServer((q, r) => {
  const p = q.url.split('?')[0]
  if (p === '/') return r.writeHead(200, { 'content-type': 'text/html' }), r.end('<!doctype html><title>t</title>')
  try { const b = readFileSync(root + p); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() }
}).listen(0)
const url = `http://localhost:${srv.address().port}/`
const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) })
const page = await b.newPage()
let bad = 0
page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.location().url) && (bad++, console.log('console:', m.text())))
page.on('pageerror', (e) => (bad++, console.log('page error:', e.message)))
await page.goto(url)
const R = await page.evaluate(async () => {
  const { NetVoice } = await import('/src/net-player.js')
  const { PHYSICS } = await import('/src/physics.js')
  const v = await NetVoice.create({ voice: 'man3' })
  await v.lexiconReady
  const an = v.ctx.createAnalyser()
  an.fftSize = 2048
  v.output.connect(an)
  const x = new Float32Array(2048)
  const top = Object.fromEntries(Object.entries(PHYSICS).map(([k, q]) => [k, q.max]))
  const o = []
  for (const physics of [{}, { breath: 1 }, { breath: 1, folds: 1, effort: 1, body: 1 }, top, {}]) {
    v.physics = physics
    v.gaps = 0
    let peak = 0
    let first = 0
    const t = performance.now()
    const id = setInterval(() => { an.getFloatTimeDomainData(x); const p = Math.max(...x.map(Math.abs)); peak = Math.max(peak, p); if (!first && p > 1e-3) first = performance.now() - t }, 10)
    const s = v.score('The old harbour was quiet when we arrived, and the last ferry had already gone. He looked up and smiled.', { rate: 1.3, pitch: 0.8 })
    await v.play(s)
    clearInterval(id)
    o.push({ physics: JSON.stringify(physics), first: Math.round(first), seconds: +((performance.now() - t) / 1000).toFixed(1), planned: +s.duration.toFixed(1), gaps: v.gaps, load: v.load, peak: +peak.toFixed(2) })
  }
  return o
})
for (const r of R) { console.log(JSON.stringify(r)); if (r.gaps || !r.peak) bad++ }
await b.close()
srv.close()
process.exit(bad ? 1 : 0)
