// The real page of Glassvoice: press its own buttons, take the sound that its player gets, compare it with a WAV of glass.mjs. Also writes a picture.
//   node page.mjs <glassvoice>/web <text> <speaker> <hd|fast> <wav of glass.mjs> <picture.png>
import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright')
const [web, text, speaker, quality, wav, picture] = process.argv.slice(2)
const TYPES = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.html': 'text/html' }
const sent = {}
const server = createServer((q, a) => {
  const path = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')
  try {
    const file = join(web, path)
    if (!statSync(file).isFile()) throw 0
    const b = readFileSync(file)
    sent[path] = b.length
    a.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(b)
  } catch { sent[path] = 'not found'; a.writeHead(404).end() }
}).listen(0, '127.0.0.1')
await new Promise((r) => server.on('listening', r))
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
page.on('pageerror', (e) => console.log('page error', e.message))
await page.goto(`http://127.0.0.1:${server.address().port}/`)
await page.waitForTimeout(3000)
const before = Object.values(sent).reduce((s, x) => s + (+x || 0), 0)
await page.evaluate(([t, s, q]) => {
  document.querySelector('#tts-text').value = t
  document.querySelector('#tts-speaker').value = s
  document.querySelector(`#tts-quality-pills [data-quality="${q}"]`).click()
  document.querySelector('#tts-go').click()
}, [text, speaker, quality])
await page.waitForFunction(() => document.querySelector('#tts-audio').src.startsWith('blob:'), null, { timeout: 180000 })
await page.waitForTimeout(300)
const got = Buffer.from(await page.evaluate(async () => {
  const u = new Uint8Array(await (await fetch(document.querySelector('#tts-audio').src)).arrayBuffer())
  let s = ''
  for (const b of u) s += String.fromCharCode(b)
  return btoa(s)
}), 'base64')
console.log('line of the page:', await page.textContent('#tts-meta-txt'))
console.log('the same bytes as the WAV of glass.mjs:', got.equals(readFileSync(wav)), got.length)
console.log('bytes before the button:', before, 'all bytes:', Object.values(sent).reduce((s, x) => s + (+x || 0), 0))
console.log(JSON.stringify(sent))
if (picture) await page.screenshot({ path: picture })
await browser.close()
server.close()
