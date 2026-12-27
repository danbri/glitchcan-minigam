// Gaps in a long text on a slow page thread, checkouts in turn.   node slow.mjs <throttle> <rounds> <repo root> <repo root> ...   (gaps = blocks of 128 samples in which the audio thread waited for the network)
import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'), [th, n, ...D] = process.argv.slice(2), T = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
const TEXT = Array(4).fill('The rain stopped before noon. She opened the window, and the garden smelled of wet earth. Did you hear the birds?').join(' ')
for (let r = 0; r < +n; r++) for (const d of r % 2 ? [...D].reverse() : D) {
  const srv = createServer((q, s) => { try { const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'), b = readFileSync(d + p); s.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream' }); s.end(b) } catch { s.writeHead(404); s.end() } }).listen(0)
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), x = await b.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true }), p = await x.newPage()
  await p.goto(`http://localhost:${srv.address().port}/geckopeach/`); const c = await x.newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: +th })
  const o = await p.evaluate(async (t) => { const { NetVoice } = await import('./src/net-player.js'), v = await NetVoice.create({ gain: 0 }); await v.lexiconReady; const s = v.score(t), a = performance.now(); await v.play(s); return { gaps: v.gaps, text: s.duration, took: (performance.now() - a) / 1000 } }, TEXT)
  console.log(d.split('/').pop(), 'throttle', th, 'gaps', o.gaps, 'silence ms', (o.gaps * 128 / 48).toFixed(0), 'text', o.text.toFixed(1), 's, took', o.took.toFixed(1), 's; load', readFileSync('/proc/loadavg', 'utf8').slice(0, 4)); await b.close(); srv.close()
}
