// The page as a person uses it, also in odd ways; Chromium, 390 px, touch.   node user.mjs <page folder> [folder for pictures]
// Tapes: voice, door (voice after the switch of the room), echo. All other parts are the page itself.
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { launch, phone, counter } from '../../../../tools/lib-page.mjs'
const [folder, pictures] = process.argv.slice(2)
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', txt: 'text/plain' }
const net = { wait: 0, gone: null }
const server = createServer(async (q, r) => {
  const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')
  if (net.wait && path !== '/index.html') await new Promise((k) => setTimeout(k, net.wait))
  if (!existsSync(folder + path) || (net.gone && net.gone.test(path))) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(folder + path))
}).listen(0)
const url = `http://localhost:${server.address().port}/`
const { ok, end } = counter()
const browser = await launch()
const tapes = () => {
  const code = `registerProcessor('tape', class extends AudioWorkletProcessor { process(i) { const c = i.map((x) => x.map((y) => y.slice())); if (c.some((x) => x.length)) this.port.postMessage([currentFrame, c]); return true } })`
  const connect = AudioNode.prototype.connect
  const T = (window.__tape = [])
  window.__marks = []
  let made = null
  const tape = (c) => (made ||= c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => { const t = new AudioWorkletNode(c, 'tape', { numberOfInputs: 3 }); t.port.onmessage = (e) => T.push(e.data); return t }))
  AudioNode.prototype.connect = function (d, ...a) {
    const k = d instanceof AudioDestinationNode ? (window.__out = (window.__out || 0) + 1, window.__out === 1 ? 0 : 2) : d instanceof ConvolverNode ? 1 : -1
    if (k >= 0) tape(this.context).then((t) => connect.call(this, t, 0, k))
    return connect.call(this, d, ...a)
  }
  addEventListener('click', (e) => e.target.id === 'stop' && window.__meters[0] && (window.__stop = window.__meters[0].context.currentTime), true)
  addEventListener('keydown', (e) => e.key === 'Escape' && window.__meters[0] && (window.__stop = window.__meters[0].context.currentTime), true)
}
const open = async (more) => {
  const x = phone(browser, 'about:blank', more); const p = await x
  await p.addInitScript(tapes)
  await p.goto(url)
  p.take = () => p.evaluate(() => {
    const t = window.__tape.splice(0); const from = t[0]?.[0] ?? 0; const n = t.length ? t.at(-1)[0] - from + 128 : 0; const o = [0, 1, 2, 3].map(() => new Float32Array(n))
    for (const [f, [v, d, e]] of t) { if (v[0]) o[0].set(v[0], f - from); if (d[0]) o[1].set(d[0], f - from); if (e[0]) { o[2].set(e[0], f - from); o[3].set(e[1] || e[0], f - from) } }
    const s = (a) => { const b = new Uint8Array(a.buffer); let r = ''; for (let i = 0; i < b.length; i += 32768) r += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(r) }
    return { from, stop: window.__stop, o: o.map(s) }
  }).then(({ from, stop, o }) => ({ from, stop, ...Object.fromEntries(['voice', 'door', 'left', 'right'].map((k, i) => { const b = Buffer.from(o[i], 'base64'); return [k, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))] })) }))
  p.silentAfter = async () => { // ms after Stop until the last sample over -60 dB of full scale, and over -60 dB of the loudest sample
    await p.waitForTimeout(900); const t = await p.take(); const out = t.voice.map((v, i) => Math.max(Math.abs(v + t.left[i]), Math.abs(v + t.right[i]))); const top = out.reduce((m, v) => Math.max(m, v), 0)
    return [0.001, 0.001 * top].map((l) => { let i = out.length - 1; while (i > 0 && out[i] <= l) i--; return Math.round(1000 * ((t.from + i) / 48000 - t.stop)) }) }
  return p
}
const sound = (p, v) => p.check(`[name=sound][value=${v}]`)
const has = (x, l = 0.01) => x.some((v) => Math.abs(v) > l)
const only = process.env.ONLY?.split(','); const part = async (n, f) => { if (only && !only.includes(n)) return; try { await f() } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]) } }
const LONG = Array.from({ length: 6 }, (_, k) => `This is part number ${k + 1} of a long text about a boat. The boat had no engine, and nobody knew the way. We ate bread and cheese, and waited for the wind. In the evening a small light came nearer, and then we heard music.`).join('\n\n')

await part('first', async () => { // no wait at all after the page is there
  const p = await open(); await p.tap('#say'); ok(await p.sound(), 'press at once after the page opens: sound'); await p.finished(); ok(await p.state() === 'Finished.', 'state Finished.')
  const t = await p.take(); ok(has(t.left, 0.001), 'the room is on at the first press'); ok(!p.errors.length, 'no errors ' + p.errors); await p.end() })
await part('before', async () => { // dry chosen before the first press; then room between press and sound
  const p = await open(); await p.waitForTimeout(2500); await sound(p, 'dry'); await p.tap('#say'); await p.finished(); let t = await p.take(); ok(has(t.voice) && !has(t.left, 0), 'dry chosen before the first press: no echo at all')
  await p.end(); const q = await open(); await q.waitForTimeout(2500); await sound(q, 'dry'); await q.evaluate(() => { document.querySelector('#say').click(); document.querySelector('[name=sound][value=room]').click() }); await q.finished(); t = await q.take(); ok(has(t.left, 0.001), 'room chosen in the same moment as the first press, before the audio runs: the echo comes'); await q.end()
  const r = await open(); await r.waitForTimeout(2500); await r.evaluate(() => { document.querySelector('#say').click(); document.querySelector('[name=sound][value=dry]').click() }); await r.finished(); t = await r.take(); let late = 0; t.left.forEach((v, i) => { if (Math.abs(v) > 1e-4) late = i }); const first = t.voice.findIndex((v) => Math.abs(v) > 1e-3); ok(late < first + 48000 * 0.6, `dry chosen in the same moment: echo gone ${((late - first) / 48).toFixed(0)} ms after the first sound`); await r.end() })
await part('twice', async () => {
  const p = await open(); await p.waitForTimeout(2500); await p.evaluate(() => { const b = document.querySelector('#say'); b.click(); b.click(); b.click() }); await p.sound(); await p.finished(); let t = await p.take(); const n = [...t.voice].reduce((s, v) => s + v * v, 0)
  await p.tap('#say'); await p.finished(); t = await p.take(); const m = [...t.voice].reduce((s, v) => s + v * v, 0); ok(Math.abs(10 * Math.log10(n / m)) < 0.1, `three presses at once: one voice (${(10 * Math.log10(n / m)).toFixed(3)} dB)`)
  await p.tap('#say'); await p.sound(); await p.waitForTimeout(1200); await p.tap('#say'); await p.waitForTimeout(300); await p.finished(); t = await p.take(); ok(has(t.voice), 'Say again while it speaks: it starts again and ends with ' + await p.state()); ok(!p.errors.length, 'no errors ' + p.errors); await p.end() })
await part('switch', async () => { // 40 changes, one each 60 ms, by the page's own radio buttons
  const p = await open(); await p.waitForTimeout(2500); await p.tap('#say'); await p.sound(); await p.evaluate(() => { let k = 0; const i = setInterval(() => { document.querySelector(`[name=sound][value=${k++ % 2 ? 'room' : 'dry'}]`).click(); if (k === 40) clearInterval(i) }, 60) }); await p.finished(); await p.waitForTimeout(400); const t = await p.take()
  let step = 0; let before = null; let low = 1; let high = 0; let changes = 0; let side = 1
  for (let i = 0; i < t.voice.length; i++) { if (Math.abs(t.voice[i]) < 0.02) { before = null; continue } const g = t.door[i] / t.voice[i]; if (before !== null) step = Math.max(step, Math.abs(g - before)); before = g; low = Math.min(low, g); high = Math.max(high, g); if (side ? g < 0.1 : g > 0.9) { side = 1 - side; changes++ } }
  ok(step < 0.0012, `40 changes: largest step of the switch between two samples ${step.toFixed(5)} (0.02 s fade: 0.00104), ${low.toFixed(3)} to ${high.toFixed(3)}, ${changes} full changes seen`)
  ok(await p.isChecked('[name=sound][value=room]') && !p.errors.length, 'ends in the room, no errors ' + p.errors); await p.end() })
await part('same', async () => { // the voice itself: room, dry, and with changes, other text, each person
  const p = await open(); await p.fill('#text', 'Two boys sold fish at the gate, but was it fresh? Nobody asked.'); await p.waitForTimeout(2500); await p.tap('#say'); await p.finished()
  for (const person of await p.evaluate(() => [...document.querySelectorAll('[name=person]')].map((e) => e.value))) {
    await p.check(`[name=person][value=${person}]`); const V = []
    for (const how of ['room', 'dry', 'both']) { await sound(p, how === 'dry' ? 'dry' : 'room'); await p.waitForTimeout(700); await p.take(); await p.tap('#say'); if (how === 'both') { await p.sound(); for (let k = 0; k < 9; k++) { await sound(p, k % 2 ? 'room' : 'dry'); await p.waitForTimeout(110) } } await p.finished(); await p.waitForTimeout(500); const v = (await p.take()).voice; V.push(v.slice(v.findIndex((x) => x !== 0))) }
    const other = V.slice(1).map((v) => { let n = Math.abs(v.length - V[0].length) > 48000 ? 1e9 : 0; for (let i = 0; i < Math.min(v.length, V[0].length); i++) if (v[i] !== V[0][i]) n++; return n }); const why = V.slice(1).map((v) => { const i = V[0].findIndex((x, k) => x !== v[k]); if (i < 0 || i >= v.length - 100) return ''; for (const s of [-1, 1]) for (let k = 0; k < 2000; k++) { const d = s * 128 * k; let same = 0; for (let j = i + 60000; j < i + 61000; j++) same += V[0][j + Math.max(0, d)] === v[j + Math.max(0, -d)]; if (same === 1000) return ` [from ${(i / 48000).toFixed(3)} s on; later the same samples again, moved by ${(d / 48).toFixed(0)} ms; level there ${Math.max(...V[0].slice(i - 200, i).map(Math.abs)).toFixed(4)}]` } return ` [from ${(i / 48000).toFixed(3)} s on, not the same later]` })
    ok(other.every((n) => n === 0), why.join('') + `${person}: samples of the voice other than in the room: dry ${other[0]}, with nine changes ${other[1]}, of ${V[0].length}`) }
  await p.end() })
await part('stop', async () => {
  const p = await open(); await p.waitForTimeout(2500); const times = []
  for (const person of await p.evaluate(() => [...document.querySelectorAll('[name=person]')].map((e) => e.value))) { await p.check(`[name=person][value=${person}]`); for (const ms of [40, 700, 1500, 2300]) { await p.evaluate(() => (window.__tape.length = 0)); await p.tap('#say'); await p.sound(); await p.waitForTimeout(ms); if (ms === 1500) await p.keyboard.press('Escape'); else await p.tap('#stop'); times.push(await p.silentAfter()); if (await p.state() !== 'Stopped.') ok(false, 'state ' + await p.state()) } }
  ok(times.every(([a]) => a < 300), 'after Stop or Escape silent (-60 dB of full scale), ms: ' + times.map((t) => t[0]).join(' ')); ok(times.every(([, b]) => b < 300), 'under -60 dB of the voice, ms: ' + times.map((t) => t[1]).join(' ')); await p.end() })
await part('long', async () => {
  const p = await open(); await p.fill('#text', LONG); await p.tap('#say'); await p.sound(); const t0 = Date.now(); let quiet = 0; let most = 0; let k = 0
  while (Date.now() - t0 < 62000) { const l = await p.evaluate(() => Math.max(...window.__peaks())); if (l < 0.002) quiet ||= Date.now(); else { if (quiet) most = Math.max(most, Date.now() - quiet); quiet = 0 } if (++k % 12 === 0) await sound(p, k % 24 ? 'dry' : 'room'); if (k % 12 === 0) await p.evaluate(() => window.__tape.splice(0, window.__tape.length - 400)); await p.waitForTimeout(150) }
  ok(await p.state() === 'The voice speaks.', 'long text: speaks after 62 s, longest silence ' + most + ' ms'); await p.tap('#stop'); const s = await p.silentAfter(); ok(s[0] < 300 && await p.state() === 'Stopped.', 'Stop near the end: silent in ' + s[0] + ' ms'); await p.fill('#text', 'Short again.'); await p.tap('#say'); await p.finished(); ok(!p.errors.length, 'then a short text; no errors ' + p.errors); await p.end() })
await part('keys', async () => {
  const p = await open(); await p.waitForTimeout(1500); await p.focus('body'); const seen = []; for (let k = 0; k < 24; k++) { await p.keyboard.press('Tab'); seen.push(await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return [(e.value && e.type === 'radio' ? e.name + '=' + e.value : e.id || (e === document.body ? 'BODY' : e.textContent.trim().slice(0, 18))), s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2] })) }
  console.log('     Tab:', seen.map((s) => s[0]).join(' > ')); ok(seen.filter(([n]) => n !== 'BODY').every((s) => s[1]), 'each stop has a visible outline ' + seen.filter((s) => !s[1]).map((s) => s[0]))
  await p.focus('[name=sound][value=room]'); await p.keyboard.press('ArrowDown'); await p.focus('#say'); await p.keyboard.press('Enter'); await p.sound(); await p.focus('[name=sound]:checked'); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(500); const t = await p.take(); ok(has(t.left, 0.0005), 'by keys only: dry, Enter on Say, arrow to the room while it speaks: the echo comes'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); ok(await p.state() === 'Stopped.', 'Escape with the focus on a radio button: ' + await p.state())
  await p.focus('#say'); await p.keyboard.press('Space'); ok(await p.sound(), 'Space on Say'); await p.keyboard.press('Escape'); await p.fill('#text', '   '); await p.tap('#say'); ok(/no text/.test(await p.error()), 'empty text: ' + await p.error()); await p.fill('#text', '你好'); await p.tap('#say'); await p.waitForTimeout(800); ok(/no English/.test(await p.error()), 'no English: ' + await p.error()); await p.fill('#text', 'Back to normal.'); await p.tap('#say'); await p.finished(); ok(await p.error() === '', 'then normal again'); const said = await p.evaluate(() => window.__said); ok(said.every((s) => s.peak < 0.01), 'messages: ' + said.map((s) => s.text + (s.peak < 0.01 ? '' : ' [sound ' + s.peak.toFixed(3) + ']')).join(' | ')); await p.end() })
await part('slow', async () => {
  net.wait = 1500; const p = await open(); await p.tap('#say'); await p.waitForTimeout(700); ok(/Loading/.test(await p.state()), 'slow network: ' + await p.state()); await p.tap('#stop'); await p.waitForTimeout(12000); const t = await p.take(); ok(!has(t.voice, 0.001) && await p.state() === 'Stopped.', 'Stop while it loads: no sound later, state ' + await p.state()); await p.end()
  const q = await open(); await q.tap('#say'); await q.waitForTimeout(500); await sound(q, 'dry'); await q.tap('#say'); ok(await q.sound(40000), 'slow: change and a second press while it loads: sound'); await q.finished(); const u = await q.take(); ok(!has(u.left, 1e-4), 'and it is dry'); const persons = await q.evaluate(() => [...document.querySelectorAll('[name=person]')].map((e) => e.value)); await q.check(`[name=person][value=${persons.at(-1)}]`); await q.tap('#say'); await q.waitForTimeout(400); ok(await q.sound(20000), 'then the woman on the slow network: ' + await q.state()); await q.finished(); ok(!q.errors.length, 'no errors ' + q.errors); await q.end(); net.wait = 0 })
await part('gone', async () => {
  net.gone = /new-voice\.bin/; const p = await open(); await p.tap('#say'); await p.waitForTimeout(3000); ok(/cannot start/.test(await p.error()), 'a file is missing: ' + await p.error()); net.gone = null; await p.tap('#say'); ok(await p.sound(), 'the next press works'); await p.finished(); const t = await p.take(); ok(has(t.left, 0.001), 'and the room is there'); await p.end()
  net.gone = /room\.js/; const q = await open(); await q.waitForTimeout(1500); await q.tap('#say'); await q.waitForTimeout(1500); console.log('     room.js missing: state "' + await q.state() + '", error "' + await q.error() + '"'); net.gone = null; await q.end() })
await part('look', async () => {
  for (const [n, o] of [['390', {}], ['320', { width: 320 }], ['dark', { colorScheme: 'dark' }]]) { const p = await open(o); await p.waitForTimeout(800); const [a, b] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(a <= b, `${n}: content ${a} of ${b}`); if (n === '390') { const y = await p.evaluate(() => ['#text', '[name=sound]', '[name=person]', '#say', '#stop', '#examples'].map((s) => s + ' ' + Math.round(document.querySelector(s).getBoundingClientRect().top))); console.log('     from the top, px (screen 844):', y.join(', ')); const w = await p.evaluate(() => document.querySelector('header').innerText.split(/\s+/).length); console.log('     words before the text field:', w) } if (pictures) await p.screenshot({ path: `${pictures}/${n}.png`, fullPage: true }); if (n === '390') { await p.evaluate(() => { document.documentElement.style.fontSize = '200%' }); const c = await p.evaluate(() => document.documentElement.scrollWidth); ok(c <= 390, 'text at 200 %: content ' + c) } await p.end() } })
await browser.close(); server.close(); end()
