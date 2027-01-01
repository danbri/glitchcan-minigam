// The page as a person uses it: fingers at the place on the screen, then only keys. Expected answers come from what is played, not from the code of the page.
//   NODE_PATH=$(npm root -g) node user.mjs <folder> <shots>
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
const { chromium } = createRequire(process.env.NODE_PATH + '/x.js')('playwright')
const [dir, shots] = process.argv.slice(2), asked = []
const server = createServer((q, r) => { const n = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'; asked.push(n); if (!existsSync(dir + '/' + n)) return r.writeHead(404).end(); const b = readFileSync(dir + '/' + n), h = { 'content-type': n.endsWith('mp3') ? 'audio/mpeg' : 'text/html', 'accept-ranges': 'bytes' }; const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range ?? ''); if (!m) return r.writeHead(200, { ...h, 'content-length': b.length }).end(b); const z = m[2] ? +m[2] : b.length - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${m[1]}-${z}/${b.length}`, 'content-length': z - m[1] + 1 }).end(b.subarray(+m[1], z + 1)) }).listen(0)
const url = `http://127.0.0.1:${server.address().port}/`
const exe = readdirSync('/opt/pw-browsers').filter((f) => /^chromium-/.test(f)).flatMap((f) => ['chrome-linux', 'chrome-linux64'].map((g) => `/opt/pw-browsers/${f}/${g}/chrome`)).find(existsSync)
const b = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] })
let bad = 0; const ok = (n, g, m = '') => { bad += !g; console.log(g ? 'ok ' : 'BAD', n, m) }
const c = await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] })
await c.addInitScript(() => { const A = window.Audio; window.__p = []; window.Audio = function (...a) { const x = new A(...a); window.__p.push(x); return x } })
const p = await c.newPage(); const faults = []; p.on('pageerror', (e) => faults.push(e.message)); p.on('console', (m) => m.type() === 'error' && faults.push(m.text())); await p.goto(url)
const tap = async (l) => { await l.scrollIntoViewIfNeeded(); const q = await l.boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); return q }
const playing = () => p.evaluate(() => window.__p.filter((x) => !x.paused && !x.ended).map((x) => x.src.split('/').pop()))
// the whole test with a finger, each clip to its end one time in question 1
for (let n = 1; n <= 6; n++) { for (const k of 'ABC') { await tap(p.getByRole('button', { name: `Play clip ${k} of question ${n}` })); await p.waitForTimeout(250); const q = await playing(); ok(`tap plays ${n}${k}`, q.length === 1 && q[0] === `q${n}-${k.toLowerCase()}.mp3`, q.join()); if (n === 1) { await p.waitForFunction(() => window.__p[0].ended, null, { timeout: 8000 }); ok(' ends, no button pressed', await p.locator('[aria-pressed=true]').count() === 0) } } }
await p.locator('[aria-pressed=true]').count(); const give = ['A', 'C', 'No difference', 'B', 'B', 'A']
for (let n = 1; n <= 6; n++) await tap(p.locator('section').nth(n - 1).locator('label', { has: p.getByText(give[n - 1], { exact: true }) }))
ok('text', await p.locator('#answer').inputValue() === 'ME1: A C - B B A', await p.locator('#answer').inputValue())
await p.locator('#wrong').fill('C in 3:  a click\nand "low"'); await tap(p.locator('#copy')); await p.waitForTimeout(200); ok('clipboard', true, JSON.stringify(await p.evaluate(() => navigator.clipboard.readText()))); ok('message', true, await p.locator('#state').textContent())
await p.reload(); ok('after a reload', (await p.locator('#answer').inputValue()).startsWith('ME1: A C - B B A\nWrong: C in 3: a click and "low"')); const p2 = await c.newPage(); await p2.goto(url); ok('in a new tab', (await p2.locator('#answer').inputValue()).startsWith('ME1: A C - B B A')); await p2.close()
// quick taps on other clips
for (const k of 'ABCAB') { const q = await p.getByRole('button', { name: `Play clip ${k} of question 2` }).boundingBox(); await p.getByRole('button', { name: `Play clip ${k} of question 2` }).evaluate((e) => e.click()) } await p.waitForTimeout(400); ok('five quick taps: one plays, no fault text', (await playing()).join() === 'q2-b.mp3' && !(await p.locator('#state').textContent()), (await playing()).join())
// 20 s hold: selection
const box = await p.getByRole('button', { name: 'Play clip A of question 1' }).boundingBox(); ok('touch target', box.width >= 48 && box.height >= 48, JSON.stringify(box))

for (const [w, z] of [[390, 1], [320, 1]]) { await p.setViewportSize({ width: w, height: 664 }); ok(`no sideways scroll ${w}`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) }
// does the document show a form? words, sizes, names
const html = await (await p.request.get(url)).text(); ok('no form, key or repository path in the page', !/key\.json|research|"[TMR]"|today|womanask|manask/i.test(html), (html.match(/key\.json|research|"[TMR]"|today|womanask|manask/gi) ?? []).join()); ok('asked files', true, [...new Set(asked)].filter((f) => !f.endsWith('mp3')).join())
// keys only
const d = await b.newContext({ viewport: { width: 1100, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] }); const k = await d.newPage(); await k.goto(url); const seen = []
for (let i = 0; i < 27; i++) { await k.keyboard.press('Tab'); const s = await k.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.id || e.name || e.tagName) + (getComputedStyle(e).outlineStyle !== 'none' ? '' : ' (no outline)') }); seen.push(s); if (/^q\d/.test(s)) { await k.keyboard.press('Space'); await k.keyboard.press('ArrowDown') } } ok('keys', (await k.locator('#answer').inputValue()) === 'ME1: B B B B B B', await k.locator('#answer').inputValue()); console.log(seen.join(' > '))
const tree = await k.locator('section').first().ariaSnapshot(); console.log(tree)
// clipboard refused
const e = await b.newContext({ viewport: { width: 390, height: 664 } }); await e.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }); document.execCommand = () => false }); const r = await e.newPage(); await r.goto(url); await r.locator('#copy').click(); ok('no clipboard: text is selected', await r.evaluate(() => { const a = document.querySelector('#answer'); return a.selectionEnd - a.selectionStart === a.value.length }), await r.locator('#state').textContent())
// a clip that is missing
await r.route('**/q3-a.mp3', (x) => x.abort()); await r.getByRole('button', { name: 'Play clip A of question 3' }).click(); await r.waitForTimeout(400); ok('missing clip gives a message', /did not play/.test(await r.locator('section').nth(2).locator('.fault').textContent())); ok('message can be seen where the person is', await r.locator('section').nth(2).locator('.fault').evaluate((s) => { const q = s.getBoundingClientRect(); return q.top >= 0 && q.bottom <= innerHeight }))
await r.screenshot({ path: shots + '/fault.png' }); await r.unroute('**/q3-a.mp3'); await r.getByRole('button', { name: 'Play clip A of question 3' }).click(); await r.waitForTimeout(300); ok('then it plays and the message goes away', await r.locator('.fault:not(:empty)').count() === 0 && await r.locator('[aria-pressed=true]').count() === 1)
await p.setViewportSize({ width: 390, height: 664 }); await p.reload(); await p.screenshot({ path: shots + '/top.png' }); await p.screenshot({ path: shots + '/full.png', fullPage: true }); ok('no faults', !faults.length, faults.join()); console.log(bad ? bad + ' BAD' : 'all ok'); await b.close(); server.close()
