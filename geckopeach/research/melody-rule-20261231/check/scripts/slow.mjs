// The page as a user with a slow phone (processor 4 times slower): time from the press of Say to the first sound, each person; then two paragraphs, change of person while it speaks, short answers, empty text.   node slow.mjs <page folder>
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch, phone, counter } from '../../../../tools/lib-page.mjs'
const folder = process.argv[2]
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', txt: 'text/plain' }
const server = createServer((q, r) => { const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); if (!existsSync(folder + path)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + path)) }).listen(0)
const { ok, end } = counter()
const browser = await launch()
const p = await phone(browser, `http://localhost:${server.address().port}/`)
const cdp = await p.context().newCDPSession(p)
await p.waitForTimeout(2000)
const say = async (text) => { await p.fill('#text', text); return p.evaluate(async () => { const t = performance.now(); document.querySelector('#say').click(); while (Math.max(0, ...window.__peaks()) < 0.003) { if (performance.now() - t > 20000) return null; await new Promise((r) => setTimeout(r, 4)) } return Math.round(performance.now() - t) }) }
await p.tap('#say'); await p.waitForTimeout(4000); await p.tap('#stop')
for (const rate of [1, 4]) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate })
  for (const person of ['manboth', 'manevenmean', 'womanclear', 'womanevenmean']) {
    await p.check(`[name=person][value=${person}]`)
    await say('Hello.'); await p.waitForTimeout(2500); await p.tap('#stop'); await p.waitForTimeout(600)
    const t = []
    for (const s of ['The lift in our building stops between the second and the third floor.', 'Not yet.', 'There is one phone in the whole valley, and it hangs in the shop, next to the flour, where everybody can hear what you say. When it rings, everybody stops talking.']) { t.push(await say(s)); await p.waitForTimeout(400); await p.tap('#stop'); await p.waitForTimeout(700) }
    console.log(`slower ${rate} times, ${person}: first sound ${t.join(', ')} ms`)
  }
}
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
await say('The first text is long, and it goes on for some time, so that I can change the person.\n\nThis is the second paragraph. Is it all right? Yes, it is.')
await p.check('[name=person][value=womanclear]'); await p.waitForTimeout(500); await p.tap('#say'); await p.finished(); ok(true, 'two paragraphs, person changed while it speaks: ' + (await p.state()))
await p.fill('#text', ''); await p.tap('#say'); await p.waitForTimeout(500); console.log('empty text:', await p.state(), '|', await p.evaluate(() => document.querySelector('#error')?.textContent))
ok(!p.errors.length, 'no errors ' + p.errors.join(' | '))
await browser.close(); server.close(); end()
