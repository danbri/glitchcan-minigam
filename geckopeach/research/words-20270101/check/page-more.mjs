// More page faults: recovery, broken files, an abort of the net, a file that never comes, all examples.   node page-more.mjs <folder>
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch } from '../../../tools/lib-page.mjs'
const folder = process.argv[2]
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
let bad = '', how = ''
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  if (bad && path.endsWith(bad)) {
    if (how === '404') return r.writeHead(404).end()
    if (how === 'broken') return r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end('<html>sign in')
    if (how === 'cut') return q.socket.destroy()
    if (how === 'never') return
  }
  if (!existsSync(folder + path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + path))
}).listen(0)
const browser = await launch()
const url = `http://localhost:${server.address().port}/`
const say = async (p, ms = 2500) => { await p.click('#say'); await p.waitForTimeout(ms); return ((await p.textContent('#error')) || (await p.textContent('#state'))).slice(0, 130) }
for (const [b, h] of [['engine/page.js', 'broken'], ['engine/page.js', 'cut'], ['engine/page.js', 'never'], ['engine/words.js', 'broken'], ['engine/words.js', 'cut'], ['engine/words.js', 'never'], ['engine/geckospeach.js', '404'], ['data/words.txt', '404'], ['data/words-letters.bin', '404'], ['data/words-letters.bin', 'broken'], ['data/words-more.txt', 'broken'], ['data/words-more.txt', 'cut']]) {
  ;[bad, how] = [b, h]
  const p = await browser.newPage()
  await p.goto(url, { waitUntil: h === 'never' ? 'commit' : 'load' })
  await p.waitForTimeout(500)
  const one = await say(p)
  bad = ''
  const two = await say(p)
  console.log(b, h, '\n   first press:', one, '\n   file is back, press again:', two)
  await p.close()
}
const p = await browser.newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await p.goto(url)
for (const v of await p.$$eval('[name=person]', (a) => a.map((e) => e.value))) {
  await p.check(`[name=person][value=${v}]`)
  for (let i = 0; i < (await p.locator('#examples button').count()); i++) {
    await p.locator('#examples button').nth(i).click()
    await p.waitForFunction(() => /Finished/.test(document.getElementById('state').textContent) || document.getElementById('error').textContent, null, { timeout: 20000 })
    console.log(v, i + 1, await p.textContent('#state'), await p.textContent('#error'))
  }
}
for (const t of ['😀', 'JUST DO IT', 'a'.repeat(5000), 'The King lives here. '.repeat(1500)]) { await p.fill('#text', t); const t0 = Date.now(); console.log(t.slice(0, 20), t.length, await say(p, 1500), Date.now() - t0, 'ms'); await p.click('#stop') }
console.log('links', await p.$$eval('a', (a) => a.map((e) => e.href)), 'errors', errors)
await browser.close()
server.close()
