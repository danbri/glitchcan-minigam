// Test of the folder that page.sh makes, in Chromium at phone size (390 pixels wide): every person speaks, first sound, Stop, no sideways scroll, no errors.   node page-check.mjs <folder> [picture.png]
// From ../../clear-words-20261231/scripts/page-check3.mjs
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch, phone, counter } from '../../../tools/lib-page.mjs'
const folder = process.argv[2]
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
const loads = []
const server = createServer((q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  loads.push(q.url)
  if (!existsSync(folder + path)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + path))
}).listen(0)
const { ok, end } = counter()
const browser = await launch()
const p = await phone(browser, `http://localhost:${server.address().port}/`)
await p.evaluate(() => {
  const code = `registerProcessor('ear', class extends AudioWorkletProcessor {
    constructor() { super(); this.on = true; this.port.onmessage = () => (this.on = true) }
    process([[x]]) { if (x && this.on && x.some((v) => Math.abs(v) > 0.003)) { this.on = false; this.port.postMessage(currentTime) } return true } })`
  let ear = null
  const clock = () => {
    const c = window.__meters[0].context
    let least = 1e12
    for (let i = 0; i < 300; i++) least = Math.min(least, performance.now() - c.currentTime * 1000)
    return least
  }
  addEventListener('click', async (e) => {
    if (e.target.id !== 'say') return
    window.__pressed = performance.now()
    window.__first = null
    if (ear) return ear.port.postMessage(0)
    while (!window.__meters.length) await new Promise((r) => setTimeout(r, 0))
    const c = window.__meters[0].context
    await c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    ear = new AudioWorkletNode(c, 'ear')
    for (const n of window.__meters) n.connect(ear)
    ear.port.onmessage = ({ data }) => setTimeout(() => (window.__first = clock() + data * 1000 - window.__pressed), 300)
  }, true)
})
const first = async () => {
  await p.waitForFunction(() => window.__first !== null && window.__first !== undefined, null, { timeout: 30000 })
  return p.evaluate(() => window.__first)
}
await p.waitForTimeout(3000)
await p.tap('#say') // makes the audio context
await first()
await p.tap('#stop')
const persons = await p.evaluate(() => [...document.querySelectorAll('[name=person]')].map((e) => e.value))
const texts = ['I left my keys on the kitchen table again.', 'Yes.', 'The clock on the desk stopped at ten past two, and nobody noticed.']
for (const person of persons.reverse()) {
  await p.check(`[name=person][value=${person}]`)
  await p.fill('#text', 'Hello.')
  await p.tap('#say') // loads the files of this person
  await p.waitForTimeout(300)
  await p.finished()
  const times = []
  for (const text of texts) {
    await p.fill('#text', text)
    await p.waitForTimeout(1000)
    await p.tap('#say')
    times.push(await first())
    await p.tap('#stop')
    await p.waitForTimeout(500)
  }
  ok(Math.max(...times) < 300, `${person}: first sound after ${times.map((t) => t.toFixed(0)).join(', ')} ms (goal: under 300)`)
  ok((await p.state()) === 'Stopped.' && (await p.peak(300)) < 0.001, `${person}: Stop, then silence`)
  await p.fill('#text', 'My neighbour has a small garden behind the house. Every morning she waters the beans, talks to the cat, and sits down with a cup of tea.')
  await p.evaluate(() => (window.__load = []))
  await p.tap('#say')
  const heard = await p.sound()
  await p.finished()
  ok(heard, `${person}: a longer text speaks to the end; ${await p.state()}`)
}
const twice = loads.filter((u, i) => /engine/.test(u) && loads.indexOf(u) !== i)
ok(!twice.length, 'no file of the engine is loaded two times ' + twice.join(' '))
const [wide, all] = await p.evaluate(() => [innerWidth, document.documentElement.scrollWidth])
ok(wide === 390 && all <= wide, `width ${wide}, content ${all}`)
if (process.argv[3]) await p.screenshot({ path: process.argv[3], fullPage: true })
ok(!p.errors.length, 'no errors ' + p.errors.join(' | '))
await browser.close()
server.close()
end()
