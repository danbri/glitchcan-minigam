// Memory of the page process (resident set of the renderer), after 20 s of speech with a voice, without a recorder.  node memory.mjs
import { createServer } from 'node:http'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || '/opt/node-tools/node_modules/playwright'), root = new URL('../../../..', import.meta.url).pathname
const T = { html: 'text/html', js: 'text/javascript' }, srv = createServer((q, r) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html'; try { const b = readFileSync(root + p); r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0)
let old; const pids = () => new Set(readdirSync('/proc').filter((p) => /^\d+$/.test(p)))
const rss = () => { let m = 0; for (const p of readdirSync('/proc').filter((p) => /^\d+$/.test(p))) try { if (!readFileSync(`/proc/${p}/cmdline`, 'utf8').includes('--type=renderer') || old.has(p)) continue; m = Math.max(m, +/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${p}/status`, 'utf8'))[1] / 1024) } catch {} return m }
for (const v of [null, 'man', 'man2']) { old = pids(); const b = await chromium.launch({ headless: true, executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome', args: ['--no-sandbox'] }), pg = await b.newPage({ viewport: { width: 390, height: 844 } }); await pg.goto(`http://localhost:${srv.address().port}/geckopeach/`); await pg.waitForTimeout(2000); const a = rss()
  if (v) { await pg.selectOption('#voice', v); await pg.fill('#text', Array(8).fill('The rain stopped before noon, and the garden smelled of wet earth.').join(' ')); await pg.click('#speak') } await pg.waitForTimeout(20000); console.log(v || 'no voice', 'page process before', a.toFixed(0), 'MB, after 20 s', rss().toFixed(0), 'MB'); await b.close() }
srv.close()
