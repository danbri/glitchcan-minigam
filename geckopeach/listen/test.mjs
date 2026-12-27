// Test of the listening page in headless Chromium, and of count.mjs.   NODE_PATH=<folder with playwright> node test.mjs [folder for screenshots]
// A phone screen; a listener with a known pattern of answers; early stop; back; reload; keyboard; no other host; no error.
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAIRS, QUESTIONS, decode, encode, signTest, tally } from './code.js'
const { chromium, devices } = createRequire(import.meta.url)('playwright')
const HERE = fileURLToPath(new URL('.', import.meta.url))
const shots = process.argv[2]
let bad = 0
const ok = (name, good, more = '') => {
  if (!good) bad++
  console.log(good ? 'ok   ' : 'FAULT', name, more)
}

// 1. The code of the result
const key = JSON.parse(readFileSync(HERE + 'make/pairs.json'))
ok('the pairs of the page are those of make/pairs.json', key.every((k, i) => PAIRS[i].id === k.id && PAIRS[i].q === k.q && PAIRS[i].a === k.a && PAIRS[i].b === k.b) && key.length === PAIRS.length)
const roll = (n) => Math.floor(Math.random() * n)
let same = 0
let caught = 0
for (let i = 0; i < 2000; i++) {
  const answers = Object.fromEntries(PAIRS.map((p) => [p.id, { swapped: roll(2) === 1, answer: roll(4) }]))
  const code = encode({ visit: roll(65536), device: roll(4), answers })
  const d = decode('my result: ' + (i % 2 ? code.toLowerCase() : code) + ' bye')
  same += d.codes.length === 1 && JSON.stringify(d.codes[0].answers) === JSON.stringify(answers)
  const at = 4 + roll(5)
  const wrong = code.slice(0, at) + (code[at] === '7' ? '8' : '7') + code.slice(at + 1)
  caught += decode(wrong).codes.length === 0 && decode(wrong).bad.length === 1
}
ok('2,000 codes are read back', same === 2000, same)
ok('a wrong letter is found', caught >= 1998, `${caught} of 2000`)
ok('a missing letter is found', decode('GL1-ABCDE-ABCDE-ABCD thanks').bad.length === 1)
ok('sign test: 550 of 1,100 and 500 of 1,100', Math.abs(signTest(550, 550) - 1) < 1e-9 && Math.abs(signTest(500, 600) - 0.0028) < 1e-4)
{
  // people who always prefer the second version: 2 are not enough for "decided", 7 are; two different codes with one number of the visit are one person
  const fan = (visit, pick = 'b') => encode({ visit, device: 1, answers: Object.fromEntries(PAIRS.map((p, i) => [p.id, { swapped: i % 2 === 1, answer: (pick === 'b') === (i % 2 === 1) ? 1 : 2 }])) })
  const run = (...a) => execFileSync('node', [HERE + 'count.mjs', ...a], { encoding: 'utf8' })
  const [two, seven, one] = [run(fan(1), fan(2)), run(...[1, 2, 3, 4, 5, 6, 7].map((i) => fan(i))), run(fan(5), fan(5, 'a'))]
  ok('2 persons: clear for these, not decided; 7 persons: decided', (two.match(/CLEAR FOR THESE 2/g) || []).length === 3 && !/ DECIDED for "/.test(two) && (seven.match(/DECIDED for "/g) || []).length === 3)
  ok('a second test of one person does not count', /Not counted: GL1/.test(one) && /1 result\(s\)/.test(one) && /Next version: 4/.test(one))
}
ok('sign test: 7 of 7, 4 of 4, 9 of 10, 0', Math.abs(signTest(0, 7) - 0.015625) < 1e-12 && signTest(4, 0) === 0.125 && Math.abs(signTest(9, 1) - 22 / 1024) < 1e-12 && signTest(0, 0) === 1)

// 2. The page
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.css': 'text/css' }
const server = createServer((q, r) => {
  let f = HERE + '../..' + new URL(q.url, 'http://x').pathname
  if (f.endsWith('/')) f += 'index.html'
  try {
    const b = readFileSync(f)
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '')
    const from = m ? +m[1] : 0
    const to = m && m[2] ? +m[2] : b.length - 1
    r.writeHead(m ? 206 : 200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': to - from + 1, ...(m ? { 'content-range': `bytes ${from}-${to}/${b.length}` } : {}) })
    r.end(b.subarray(from, to + 1))
  } catch {
    r.writeHead(404)
    r.end()
  }
}).listen(0)
const BASE = `http://localhost:${server.address().port}/geckopeach/`
const browser = await chromium.launch()
const errors = []
const hosts = new Set()
async function open(options = {}, url = BASE + 'listen/') {
  const c = await browser.newContext({ ...devices['iPhone SE'], defaultBrowserType: undefined, ...options })
  const p = await c.newPage()
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('requestfailed', (q) => !/ERR_ABORTED/.test(q.failure()?.errorText) && errors.push(q.url()))
  p.on('request', (q) => /^http/.test(q.url()) && hosts.add(new URL(q.url()).host))
  await p.goto(url)
  return p
}
const shot = (p, n) => shots && p.screenshot({ path: `${shots}/${n}.png` })
const playing = (p) => p.locator('button.play.on').count()
async function hear(p, k, tap = 'tap') {
  await p.locator(`[data-play="${k}"]`)[tap]()
  await p.waitForFunction((k) => document.querySelector(`[data-play="${k}"] small`).textContent === 'played', k, { timeout: 15000 })
}
const state = (p) => p.evaluate(() => JSON.parse(sessionStorage.getItem('geckopeach-listen-1')))
// answers the pair as `want` says: 'a', 'b' (the version), 'none' or 1, 2 (the clip)
async function answer(p, want, both = true) {
  const s = await state(p)
  const id = s.order[s.at]
  const w = typeof want === 'function' ? want(id) : want
  if (both) {
    await hear(p, 0)
    await hear(p, 1)
  }
  const n = w === 'none' ? 3 : typeof w === 'number' ? w : (w === 'b') !== s.answers[id].swapped ? 2 : 1
  await p.waitForTimeout(360)
  await p.locator(`[data-answer="${n}"]`).tap()
  return id
}
const count = (...a) => execFileSync('node', [HERE + 'count.mjs', ...a], { encoding: 'utf8' })
const KNOWN = { a1: 'b', a2: 'b', a3: 'b', a4: 'a', b1: 'none', b2: 'a', b3: 'a', b4: 'none', c1: 'b', c2: 'b', c3: 'b', c4: 'b', s1: 'none', s2: 1 }

const p = await open()
await shot(p, '1-start')
ok('no sound file is asked for before Start', await p.evaluate(() => !performance.getEntriesByType('resource').some((r) => /mp3/.test(r.name))))
await p.locator('#begin').tap()
ok('no answer is possible before both clips are played', await p.locator('[data-answer]:disabled').count() === 3)
await p.waitForTimeout(600)
ok('no sound without a tap', await playing(p) === 0)
await shot(p, '2-pair')
await hear(p, 0)
ok('one clip is not enough', await p.locator('[data-answer]:disabled').count() === 3)
await p.locator('[data-play="1"]').tap()
await p.waitForTimeout(500)
await shot(p, '3-playing')
await p.locator('[data-play="0"]').tap()
await p.waitForTimeout(300)
ok('only one clip sounds at a time; a clip that was cut does not count', await playing(p) === 1 && await p.locator('[data-answer]:disabled').count() === 3)
const seen = []
const t0 = Date.now()
for (let i = 0; i < 14; i++) {
  if (i === 6) { // back one step, change the answer, change it again, then reload
    await p.waitForTimeout(360)
    await p.locator('#back').tap()
    ok('back shows the pair before with its answer', (await p.locator('#count').textContent()) === '6 of 14' && await p.locator('[aria-pressed=true]').count() === 1)
    await shot(p, '4-back')
    await answer(p, 1, false)
    await p.waitForTimeout(360)
    await p.locator('#back').tap()
    await answer(p, (id) => KNOWN[id], false)
    await p.reload()
    ok('a reload keeps the place', (await p.locator('#count').textContent()) === '7 of 14')
  }
  if (i === 9) { // a quick double tap on Back
    await p.waitForTimeout(360)
    await p.evaluate(() => { const b = document.getElementById('back'); b.click(); b.click() })
    ok('a double tap on Back goes back one pair', (await p.locator('#count').textContent()) === '9 of 14')
    await answer(p, (id) => KNOWN[id], false)
  }
  seen.push(await answer(p, (id) => KNOWN[id]))
  if (i === 0) await shot(p, '5-second')
}
const sec = (Date.now() - t0) / 1000
await shot(p, '6-device')
ok('the names of the versions are not on the page before the end', !/version|variation/i.test(await p.locator('main').innerText()))
await p.waitForTimeout(360)
await p.locator('[data-device="2"]').tap()
await shot(p, '7-end')
if (shots) await p.screenshot({ path: `${shots}/8-end-all.png`, fullPage: true })
const code = await p.locator('#code').inputValue()
ok('all 14 pairs one time', new Set(seen).size === 14)
const d = decode(code).codes[0]
const t = tally(d.answers)
ok('the code gives the known answers', t.Q1.a === 1 && t.Q1.b === 3 && t.Q2.a === 2 && t.Q2.b === 0 && t.Q2.none === 2 && t.Q3.b === 4 && t.same.none === 1 && t.same.heard === 1 && d.device === 2, code)
const out = count(code)
console.log(out.replace(/^/gm, '     | '))
ok('count.mjs prints them', /Today: 1 {3}Next version: 3 {3}no difference: 0/.test(out) && /As it is: 2 {3}More variation: 0 {3}no difference: 2/.test(out) && /New version: 4/.test(out) && (out.match(/TOO FEW/g) || []).length === 3)
ok('the page shows the same numbers', (await p.locator('#result').innerText()).replace(/\s+/g, ' ').includes('Today 1 Next version 3 No difference 0'))
await p.context().grantPermissions(['clipboard-read', 'clipboard-write'])
await p.locator('#copy').tap()
await p.waitForFunction(() => document.getElementById('copied').textContent)
ok('one tap copies the code', /Copied/.test(await p.locator('#copied').textContent()) && await p.evaluate(() => navigator.clipboard.readText()) === code)
await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')) })
await p.locator('#copy').tap()
await p.waitForTimeout(300)
ok('the second way to copy', /Copied/.test(await p.locator('#copied').textContent()))
await p.evaluate(() => { document.execCommand = () => false })
await p.locator('#copy').tap()
await p.waitForTimeout(300)
ok('if no copy works, the code is selected and the page says what to do', /did not work/.test(await p.locator('#copied').textContent()) && await p.evaluate(() => { const c = document.getElementById('code'); return document.activeElement === c && c.selectionEnd === c.value.length }))
ok('no scroll to the side', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
await p.waitForTimeout(400)
const number = (await state(p)).visit
await p.locator('#again').tap()
ok('the same person can start again, with the same number of the visit', await p.locator('#start').isVisible() && (await state(p)).visit === number)
await p.evaluate(() => document.getElementById('next').click())
ok('another person gets a new number', (await state(p)).visit !== number)
console.log(`     one pass with the full sound of all clips: ${sec.toFixed(0)} s, without the time to think`)

// touch: a pinch zooms, as on an empty page (low vision); a long press on a button selects nothing; one finger scrolls
{
  const fingers = async (page, path) => {
    const cdp = await page.context().newCDPSession(page)
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', path(0))
    for (let i = 1; i <= 20; i++) {
      await send('touchMove', path(i / 20))
      await page.waitForTimeout(16)
    }
    await send('touchEnd', [])
    await page.waitForTimeout(200)
  }
  const pinch = (t) => [{ x: 150 - 90 * t, y: 280, id: 0 }, { x: 170 + 90 * t, y: 280, id: 1 }]
  const zoom = (page) => page.evaluate(() => visualViewport.scale)
  const g = await open()
  await g.locator('#begin').tap()
  await fingers(g, pinch)
  const control = await open({}, 'data:text/html,<meta name=viewport content="width=device-width"><p style="height:3000px">Text')
  await fingers(control, pinch)
  ok('a pinch zooms the page as it zooms an empty page', await zoom(g) > 1.2 && await zoom(control) > 1.2, `${await zoom(g)}, ${await zoom(control)}`)
  await fingers(g, (t) => [{ x: 40 + 110 * t, y: 280, id: 0 }, { x: 280 - 110 * t, y: 280, id: 1 }]) // back to normal size
  await fingers(g, () => [{ x: 80, y: 160 }])
  await g.waitForTimeout(700)
  ok('a long press on a button selects nothing', await g.evaluate(() => String(getSelection()) === ''))
  await g.setViewportSize({ width: 320, height: 380 })
  await fingers(g, (t) => [{ x: 160, y: 300 - 200 * t }])
  ok('one finger scrolls', await g.evaluate(() => scrollY > 40))
}

// early stop, in a dark, small window
const e = await open({ colorScheme: 'dark', viewport: { width: 320, height: 480 } })
await e.locator('#begin').tap()
ok('stop is off before the first answer', await e.locator('#stop').isDisabled())
for (let i = 0; i < 3; i++) await answer(e, 'b')
await shot(e, '9-dark-small')
await e.waitForTimeout(360)
await e.locator('#stop').tap()
await e.waitForTimeout(360)
await e.locator('#back2').tap()
ok('back from the last question', (await e.locator('#count').textContent()) === '4 of 14')
await e.waitForTimeout(360)
await e.locator('#stop').tap()
await e.waitForTimeout(360)
await e.locator('[data-device="0"]').tap()
const early = decode(await e.locator('#code').inputValue()).codes[0]
ok('an early stop gives a result', Object.values(early.answers).filter((a) => a.answer).length === 3, await e.locator('#code').inputValue())
if (shots) await e.screenshot({ path: `${shots}/10-early.png`, fullPage: true })
const two = count(code, early.code, code)
ok('two persons, one code given two times', /2 result\(s\)/.test(two) && /1 code\(s\) given more/.test(two) && /each person as one vote/.test(two))

// keyboard only, a wide window
const k = await open({ viewport: { width: 1100, height: 800 }, isMobile: false, hasTouch: false })
await k.keyboard.press('Tab')
await k.keyboard.press('Enter')
await k.keyboard.press('Tab')
await shot(k, '11-focus')
await k.keyboard.press('Space')
await k.waitForFunction(() => document.querySelector('[data-play="0"] small').textContent === 'played')
await k.keyboard.press('Tab')
await k.keyboard.press('Enter')
await k.waitForFunction(() => document.querySelector('[data-play="1"] small').textContent === 'played')
for (let i = 0; i < 3; i++) await k.keyboard.press('Tab')
await k.keyboard.press('Enter')
ok('the keyboard does a pair; the focus goes to the new number', (await k.locator('#count').textContent()) === '2 of 14' && await k.evaluate(() => document.activeElement.id) === 'count')

// a sound that does not load
await k.route('**/*.mp3', (r) => r.abort())
await k.reload()
await k.locator('[data-play="0"]').click()
await k.waitForTimeout(500)
ok('a sound that does not load gives a message, and the button does not say that it plays', /did not start/.test(await k.locator('#hint').textContent()) && (await k.locator('[data-play="0"] small').textContent()) === '')
await k.unroute('**/*.mp3')
await hear(k, 0, 'click')
ok('the next tap plays when the connection is back', true)
await k.route('**/*.mp3', () => {})
await k.reload()
await k.locator('[data-play="0"]').click()
await k.waitForTimeout(500)
ok('a sound that does not come: the button says loading', (await k.locator('[data-play="0"] small').textContent()) === 'loading')
errors.splice(0, errors.length, ...errors.filter((x) => !/ERR_FAILED/.test(x) && !/\.mp3/.test(x)))

// chance: order of pairs and versions in 300 visits, by the page's own code
const o = await open()
const first = {}
let half = 0
for (let i = 0; i < 300; i++) {
  await o.evaluate(() => { sessionStorage.clear(); document.getElementById('again').click(); document.getElementById('begin').click() })
  const s = await state(o)
  first[s.order[0]] = (first[s.order[0]] || 0) + 1
  half += Object.keys(QUESTIONS).every((q) => PAIRS.filter((x) => x.q === q && s.answers[x.id].swapped).length === 2)
}
ok('300 visits: each version is clip 1 in two of four pairs; the first pair changes', half === 300 && Object.keys(first).length === 12, JSON.stringify(first))

const hub = await open({}, BASE + 'details.html')
await hub.locator('a[href="listen/"]').first().click()
ok('the link on the worklog page', await hub.locator('#begin').isVisible())
ok('no request to another host', [...hosts].every((h) => h === new URL(BASE).host), [...hosts].join(' '))
ok('no error in the console', errors.length === 0, errors.slice(0, 3).join(' | '))
ok('all clips are there', PAIRS.every((x) => [x.a, x.b].every((f) => statSync(HERE + 'clips/' + f).size > 30000)))
await browser.close()
server.close()
console.log(bad ? `${bad} FAULT(S)` : 'all passed')
process.exit(bad ? 1 : 0)
