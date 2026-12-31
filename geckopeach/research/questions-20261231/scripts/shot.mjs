// A picture of the page at 390 pixels.   node shot.mjs <folder> <picture.png>
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch } from '../../../tools/lib-page.mjs'
const [d, out] = process.argv.slice(2), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' }
const s = createServer((q, r) => { const p = d + q.url.split('?')[0].replace(/\/$/, '/index.html'); existsSync(p) ? r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(p)) : r.writeHead(404).end() }).listen(0)
const b = await launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } })
await p.goto(`http://localhost:${s.address().port}/`); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('details').forEach((e) => (e.open = true)))
await p.screenshot({ path: out, fullPage: true }); await b.close(); s.close()
