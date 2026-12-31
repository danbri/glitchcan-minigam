// The page as a user, Chromium, 390 pixels: every example with every person is recorded from what goes to the loudspeaker; own text; dials; keyboard; Escape; empty text; change of person while it speaks.
//   node user.mjs <page folder> <out folder>
import { createServer } from 'node:http'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { launch, phone, counter } from '../../../../tools/lib-page.mjs'
import { wav } from '../../../reader-melody-20261231/scripts/open.mjs'
const [folder, out] = process.argv.slice(2); mkdirSync(out, { recursive: true })
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css' }, missing = []
const srv = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); if (!existsSync(folder + p)) { missing.push(p); return r.writeHead(404).end() } r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(folder + p)) }).listen(0)
const { ok, end } = counter(), b = await launch(), p = await phone(b, `http://localhost:${srv.address().port}/`)
await p.evaluate(() => {
  const code = `registerProcessor('tape', class extends AudioWorkletProcessor { process([[x]]) { if (x) this.port.postMessage(x.slice()); return true } })`
  window.__tape = []
  addEventListener('click', async (e) => {
    if (window.__on || !e.target.closest('#say, #examples button')) return
    window.__on = true
    while (!window.__meters.length) await new Promise((r) => setTimeout(r, 5))
    const c = window.__meters[0].context; await c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    const n = new AudioWorkletNode(c, 'tape'); for (const m of window.__meters) m.connect(n); n.port.onmessage = ({ data }) => window.__tape.push(data)
  }, true)
})
await p.waitForTimeout(3000); await p.tap('#say'); await p.finished(); await p.waitForTimeout(500)
const tape = async (name) => { const a = await p.evaluate(() => { const n = window.__tape.reduce((s, v) => s + v.length, 0), x = new Float32Array(n); let i = 0; for (const v of window.__tape) { x.set(v, i); i += v.length } window.__tape = []; return Array.from(x) }); writeFileSync(`${out}/${name}.wav`, wav(Float32Array.from(a), 48000)); return a }
const persons = await p.evaluate(() => [...document.querySelectorAll('[name=person]')].map((e) => e.value)), n = await p.locator('#examples button').count()
ok(persons.join() === 'womanask,womandrift,manask', 'persons ' + persons); ok(n === 6, n + ' examples')
for (const q of persons) {
  await p.tap(`label:has([value=${q}])`); await p.waitForTimeout(600)
  for (let i = 0; i < n; i++) { await p.evaluate(() => (window.__tape = [])); await p.locator('#examples button').nth(i).tap(); await p.waitForTimeout(400); await p.finished(); await p.waitForTimeout(200); const a = await tape(`${q}-${i}`); if (!a.some((v) => Math.abs(v) > 0.05)) ok(false, q + i + ' silent') }
}
ok(true, 'every example speaks with every person')
await p.tap('label:has([value=womanask])')
for (const [name, text] of [['own1', 'Is that your dog, Mrs. Jones?'], ['own1again', 'Is that your dog, Mrs. Jones?'], ['long', 'Hello! Are you the new neighbour? My name is Sarah.\n\nDid you find the shop? It is behind the church.']]) { await p.fill('#text', text); await p.waitForTimeout(600); await p.evaluate(() => (window.__tape = [])); await p.tap('#say'); await p.waitForTimeout(400); await p.finished(); await p.waitForTimeout(200); await tape(name) }
await p.fill('#text', '   '); await p.tap('#say'); await p.waitForTimeout(400); ok(/no text/.test(await p.error()), 'empty text: ' + await p.error())
await p.fill('#text', '??'); await p.tap('#say'); await p.waitForTimeout(600); ok(/no English/.test(await p.error()), 'only marks: ' + await p.error())
await p.locator('summary').first().tap()
for (const [r, h] of [[0.7, 0.8], [1.3, 1.3]]) { await p.evaluate(([r, h]) => { for (const [i, v] of [['rate', r], ['pitch', h]]) { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })) } window.__tape = [] }, [r, h]); await p.fill('#text', 'Did you lock the back door?'); await p.waitForTimeout(600); await p.evaluate(() => (window.__tape = [])); await p.tap('#say'); await p.waitForTimeout(400); await p.finished(); await p.waitForTimeout(200); await tape(`dial-${r}`) }
await p.tap('#reset'); await p.fill('#text', 'I waited for you at the wrong entrance for half an hour, and then I went home again.'); await p.focus('#say'); await p.keyboard.press('Enter'); ok(await p.sound(), 'keyboard: Enter on Say speaks'); await p.tap('label:has([value=manask])'); ok((await p.state()) === 'The voice speaks.', 'a change of person does not stop the voice'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok((await p.state()) === 'Stopped.' && (await p.peak(300)) < 0.001, 'Escape stops it')
ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'no sideways scroll'); ok(!p.errors.length && !missing.length, 'errors ' + p.errors + ' missing ' + missing)
await p.screenshot({ path: out + '/page.png', fullPage: true }); await b.close(); srv.close(); end()
