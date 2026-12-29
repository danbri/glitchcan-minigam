// Does the voice wait on a slow processor? One long text; the main thread 1, 4, 6 and 10 times slower (Chromium does not slow the audio thread).
// Prints the seconds from the press to the end: a wait of the voice makes it at least 0.5 s longer.
//   node slow.mjs <folder of the live page>      (the file of ../../../woman-folds-20261229/scripts/check with other persons and texts)
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch, phone } from '../../../../tools/lib-page.mjs'
const folder = process.argv[2]
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  if (!existsSync(folder + path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + path))
}).listen(0)
const browser = await launch()
const p = await phone(browser, `http://localhost:${server.address().port}/`)
await p.waitForTimeout(3000)
const cdp = await p.context().newCDPSession(p)
const text = Object.values(JSON.parse(readFileSync(new URL('texts.json', import.meta.url)))).slice(0, 6).join(' ')
for (const person of ['air', 'airhigh', 'present', 'presenthigh']) {
  await p.check(`[name=person][value=${person}]`)
  await p.fill('#text', 'Hello.')
  await p.tap('#say')
  await p.finished()
  const s = []
  for (const rate of [1, 4, 6, 10]) {
    await p.fill('#text', text)
    await p.waitForTimeout(4000)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    const began = performance.now()
    await p.tap('#say')
    await p.finished()
    s.push(`${rate} times slower: ${((performance.now() - began) / 1000).toFixed(1)} s`)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  }
  console.log(person, s.join(', '))
}
console.log('errors', p.errors.length)
await browser.close()
server.close()
