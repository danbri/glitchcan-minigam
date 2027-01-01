// What does the page say if a module does not load? And how soon is the first sound ready?   node page-fault.mjs <folder>
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch } from '../../../tools/lib-page.mjs'
const folder = process.argv[2]
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
let missing = ''
let slow = ''
const server = createServer(async (q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  if (slow && path.endsWith(slow)) await new Promise((go) => setTimeout(go, 3000))
  if (missing && path.endsWith(missing) || !existsSync(folder + path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + path))
}).listen(0)
const browser = await launch()
const look = async (press) => {
  const p = await browser.newPage()
  await p.goto(`http://localhost:${server.address().port}/`, { waitUntil: press ? 'commit' : 'load' })
  if (!press) await p.waitForTimeout(700)
  const before = await p.textContent('#error')
  await p.click('#say')
  await p.waitForTimeout(press ? 200 : 2500)
  const after = await p.textContent('#error')
  await p.waitForTimeout(press ? 4500 : 0)
  const end = (await p.textContent('#error')) + ' / ' + (await p.textContent('#state'))
  await p.close()
  return { before, after, end }
}
for (missing of ['', 'engine/page.js', 'engine/new-voice.js', 'engine/words.js', 'engine/stops.js', 'data/words-more.txt', 'engine/new-voice-core.js']) console.log(missing || 'all files', JSON.stringify(await look(false)))
missing = ''
slow = 'engine/page.js'
console.log('page.js 3 s late, press at once', JSON.stringify(await look(true)))
await browser.close()
server.close()
