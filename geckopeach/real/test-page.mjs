// Test of a one-minute listening test in headless Chromium, and of its code.js and count.mjs: test.mjs here and ../which/test.mjs.
// A phone screen; a listener with a known answer for each clip; back, reload, double tap, keyboard, screen reader tree, faults of the network, no other host. No real iPhone, no VoiceOver, no Safari.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { serve, launch, counter } from '../tools/lib-page.mjs'
const HERE = fileURLToPath(new URL('.', import.meta.url))

// code: the module code.js; page, key, folder: of the page; old: a code of an earlier test; KNOWN: the answer for each kind, and known: the rule that count.mjs must give for it;
// tells: words that must not be on the page before the end; shots: folder for screenshots; counter: ok and end of lib-page.mjs
export async function testPage({ code: { CLIPS, KINDS, decode, encode, orderOf }, page, key, folder, old, KNOWN, known, tells, shots, counter: { ok, end } }) {
  const N = CLIPS.length, at = (n) => new RegExp(`^Clip ${n} of ${N}`)
  const roll = (n) => Math.floor(Math.random() * n)
  let same = 0, caught = 0, orders = 0
  const firsts = {}, per = 2000 / KINDS.length
  for (let i = 0; i < 2000; i++) {
    const answers = CLIPS.map(() => roll(6)), visit = roll(65536), device = roll(4), code = encode({ visit, device, answers })
    const d = decode('my result: ' + (i % 2 ? code.toLowerCase() : code) + ' bye')
    same += d.codes.length === 1 && d.codes[0].answers.join() === answers.join() && d.codes[0].visit === visit && d.codes[0].device === device
    const at = 4 + roll(5), wrong = code.slice(0, at) + (code[at] === '7' ? '8' : '7') + code.slice(at + 1)
    caught += decode(wrong).codes.length === 0 && decode(wrong).bad.length === 1
    const o = orderOf(visit)
    orders += new Set(o).size === N && o.every((c, k) => !k || CLIPS[c].kind !== CLIPS[o[k - 1]].kind)
    firsts[CLIPS[o[0]].kind] = (firsts[CLIPS[o[0]].kind] || 0) + 1
  }
  ok(same === 2000, `2,000 codes go back to answers, device and order (${same})`)
  ok(caught >= 1997, `a wrong letter is found (${caught} of 2,000)`)
  ok(decode(old).bad.length === 1, 'a code of the test before this one is refused')
  ok(orders === 2000 && Object.values(firsts).every((n) => n > 0.78 * per && n < 1.23 * per), `2,000 orders: no two clips of a kind side by side; each kind comes first equally often (${JSON.stringify(firsts)}, expected ${per.toFixed(0)})`)
  ok(KINDS.every((k) => k.says && k.what), 'one sentence for each kind')

  // 2. The page, as a person on a phone uses it
  const site = serve(), browser = await launch(), hosts = new Set(), errors = []
  async function open(options = {}, path = page) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...options })
    const p = await c.newPage()
    p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('request', (q) => /^http/.test(q.url()) && hosts.add(new URL(q.url()).host))
    await p.addInitScript(() => {
      window.__sounds = []
      const A = window.Audio
      window.Audio = function (...a) { const s = new A(...a); window.__sounds.push(s); return s }
      window.__over = [] // text in a live region while a clip sounds
      addEventListener('DOMContentLoaded', () => new MutationObserver(() => { const t = document.getElementById('live').textContent; if (t && window.__sounds.some((s) => !s.paused && !s.ended)) window.__over.push(t) }).observe(document.getElementById('live'), { childList: true, characterData: true, subtree: true }))
    })
    await p.goto(site.url + path)
    return p
  }
  const shot = (p, n, fullPage = false) => shots && p.screenshot({ path: `${shots}/${n}.png`, fullPage })
  const state = (p) => p.evaluate((k) => JSON.parse(sessionStorage.getItem(k)), key)
  const playing = (p) => p.evaluate(() => window.__sounds.some((s) => !s.paused && !s.ended && s.currentTime > 0))
  const open3 = (p) => p.locator('[data-answer][aria-disabled=false]').count()
  const canAnswer = (p) => p.waitForFunction(() => document.querySelectorAll('[data-answer][aria-disabled=false]').length === 5, null, { timeout: 20000 })
  const text = (p, s) => p.locator(s).textContent()
  async function answer(p, want = KNOWN, tap = 'tap') {
    const s = await state(p), c = CLIPS[orderOf(s.visit)[s.at]]
    await canAnswer(p)
    await p.waitForTimeout(360)
    await p.locator(`[data-answer="${typeof want === 'number' ? want : want[c.kind]}"]`)[tap]()
    return c
  }
  const p = await open()
  await shot(p, '1-start')
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /mp3/.test(r.name)))), 'no sound file is asked for before Start')
  ok(/real people/.test(await p.locator('#start').innerText()), 'the first screen says that some clips are real people')
  ok(await p.locator('#record').isHidden(), 'no link to the record (it holds the key) before the end')
  await p.locator('#begin').tap()
  await p.waitForTimeout(500)
  ok(await playing(p) && await open3(p) === 0, 'Start plays the first clip; no answer is possible while it plays')
  await shot(p, '2-playing')
  { // at the position: the tap of Playwright waits until the button is on
    const b = await p.locator('[data-answer="3"]').boundingBox()
    await p.touchscreen.tap(b.x + 50, b.y + 20)
  }
  ok(await playing(p) && (await state(p)).answers.every((a) => a === 0) && at(1).test(await text(p, '#count')), 'a tap on an answer before the end does nothing')
  await canAnswer(p)
  await shot(p, '3-answer')
  await p.waitForTimeout(700)
  await p.locator('#play').tap()
  await p.waitForTimeout(400)
  ok(await playing(p) && await open3(p) === 5, 'the clip can be played again, and the answers stay possible')
  await p.setViewportSize({ width: 390, height: 664 })
  const fits = await p.evaluate(() => document.querySelector('#back').getBoundingClientRect().bottom <= innerHeight)
  ok(fits, 'Play, the five answers and Back fit in a window of 390 x 664 (Safari with its bars) without a scroll')
  await p.setViewportSize({ width: 390, height: 844 })
  const seen = [], t0 = Date.now()
  for (let i = 0; i < N; i++) {
    if (i === 6) {
      await p.waitForTimeout(360)
      await p.locator('#back').tap()
      ok(at(6).test(await text(p, '#count')) && await p.locator('[aria-pressed=true]').count() === 1 && await open3(p) === 5, 'Back shows the clip before with its answer')
      ok(!(await playing(p)), 'Back plays nothing by itself')
      await shot(p, '4-back')
      await p.waitForTimeout(360)
      await p.locator('[data-answer="2"]').tap()
      await p.waitForTimeout(360)
      await p.locator('#back').tap()
      await answer(p)
      await p.reload()
      ok(at(7).test(await text(p, '#count')), 'a reload keeps the place')
      ok(!(await playing(p)), 'no sound without a tap after a reload')
      await p.locator('#play').tap()
    }
    if (i === 9) {
      await p.waitForTimeout(360)
      await p.evaluate(() => { const b = document.getElementById('back'); b.click(); b.click() })
      ok(at(9).test(await text(p, '#count')), 'a double tap on Back goes back one clip')
      await answer(p)
      await p.evaluate(() => { const b = document.querySelector('[data-answer="1"]'); b.click(); b.click() })
      ok(at(10).test(await text(p, '#count')), 'a double tap on an answer does not answer the next clip')
    }
    if (i === N - 1) ok(!tells.test(await p.locator('main').innerText()), 'nothing on the page tells what a clip is before the end')
    seen.push((await answer(p)).file)
  }
  const sec = (Date.now() - t0) / 1000
  await shot(p, '5-device')
  ok(new Set(seen).size === N, 'all ' + N + ' clips, each one time')
  await p.waitForTimeout(360)
  await p.locator('[data-device="1"]').tap()
  await shot(p, '6-end')
  await shot(p, '7-end-all', true)
  const by = (f) => CLIPS.map((c) => f[c.kind])
  const code = await p.locator('#code').inputValue(), d = decode(code).codes[0]
  ok(d && d.device === 1 && d.answers.join() === by(KNOWN).join(), 'the code goes back to the answers: ' + code)
  const out = execFileSync('node', [folder + 'count.mjs', code], { encoding: 'utf8' })
  console.log(out.replace(/^/gm, '     | '))
  const result = await p.locator('#end').innerText()
  ok(KINDS.every((k) => result.includes(k.says)) && CLIPS.every((c) => result.includes(c.text)) && (await p.locator('#meaning p').allTextContents()).every((x) => out.includes(x)) && known.test(out), 'the page shows one sentence for each kind, the texts and the same result as count.mjs')
  ok(await p.locator('#more').isHidden(), 'no way back into a finished test')
  ok(await p.evaluate(() => document.querySelectorAll('#clips button').length) === N, 'the page says what each clip was')
  ok(await p.locator('#record').isVisible(), 'the link to the record comes at the end')
  await p.locator('#clips button').first().tap()
  await p.waitForTimeout(500)
  ok(await playing(p), 'a clip can be heard again at the end')
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await p.locator('#copy').tap()
  await p.waitForFunction(() => /Copied/.test(document.getElementById('copy').textContent))
  ok(await p.evaluate(() => navigator.clipboard.readText()) === code, 'one tap copies the code')
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); document.execCommand = () => false })
  await p.locator('#copy').tap()
  await p.waitForTimeout(400)
  ok(/did not work/.test(await text(p, '#live')) && await p.evaluate(() => { const c = document.getElementById('code'); return document.activeElement === c && c.selectionEnd === c.value.length }), 'if no copy works, the code is selected and the page says so')
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no scroll to the side')
  ok((await p.evaluate(() => window.__over)).length === 0, 'no message for a screen reader while a clip sounds')
  await p.waitForTimeout(360)
  await p.locator('#again').tap()
  ok(await p.locator('#start').isVisible() && (await state(p)).visit !== d.visit, 'a new test has a new order')
  console.log(`     one pass with the full sound of all clips: ${sec.toFixed(0)} s, without the time to think`)

  // stop early: a code with the answers up to there, and the test can go on
  const h = await open({ viewport: { width: 390, height: 844 } })
  await h.locator('#begin').tap()
  ok(await h.locator('#stop').isDisabled(), 'no stop before the first answer')
  for (let i = 0; i < 3; i++) await answer(h)
  await h.waitForTimeout(360)
  await h.locator('#stop').tap()
  ok(await h.locator('#device').isVisible() && !(await playing(h)), 'Stop here: the last question, and no sound')
  await shot(h, '10-stop')
  await h.waitForTimeout(360)
  await h.locator('#more').tap()
  ok(at(4).test(await text(h, '#count')), 'the test can go on at the first clip with no answer')
  await h.locator('#play').tap()
  await answer(h)
  await h.waitForTimeout(360)
  await h.locator('#stop').tap()
  await h.waitForTimeout(360)
  await h.locator('[data-device="2"]').tap()
  const part = decode(await h.locator('#code').inputValue()).codes[0], first4 = new Set(orderOf(part.visit).slice(0, 4))
  ok(part.device === 2 && part.answers.every((a, i) => a === (first4.has(i) ? KNOWN[CLIPS[i].kind] : 0)), 'the code of a test that stopped early holds the four answers')
  ok(/no result yet/.test(await text(h, '#meaning')) && /missing answer/.test(execFileSync('node', [folder + 'count.mjs', await h.locator('#code').inputValue()], { encoding: 'utf8' })), 'it has no result, and count.mjs reads it')
  await shot(h, '11-stop-end', true)
  await h.context().close()

  // a very small window, large text, dark
  const e = await open({ colorScheme: 'dark', viewport: { width: 320, height: 568 } })
  await e.locator('#begin').tap()
  await e.waitForTimeout(400)
  await shot(e, '8-small-dark')
  ok(await e.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('[data-answer]')].every((b) => b.getBoundingClientRect().width >= 280 && b.getBoundingClientRect().height >= 47.5 && b.scrollWidth <= b.clientWidth)), '320 px: the buttons are large and hold their text')
  await e.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await canAnswer(e)
  await shot(e, '8-small-dark-200')
  ok(await e.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320 px and text of 200 %: no scroll to the side')

  // the keyboard, and the tree for a screen reader, without automatic sound
  const k = await open({ viewport: { width: 1100, height: 800 }, isMobile: false, hasTouch: false })
  await k.keyboard.press('Tab')
  await k.keyboard.press('Tab')
  await k.keyboard.press('Enter')
  await k.waitForTimeout(500)
  ok(!(await playing(k)) && await k.evaluate(() => document.activeElement.id) === 'count', 'the second start plays nothing by itself; the focus is on the number of the clip')
  const tree = await k.locator('main').ariaSnapshot()
  ok(tree.includes(`heading "Clip 1 of ${N}" [level=1]`) && /button "Play"/.test(tree) && /group "What do you hear\?"/.test(tree) && !/switch/.test(tree) && ['Robot', 'Mostly robot', 'In between', 'Mostly person', 'Person'].every((n) => new RegExp(`button "${n}" \\[disabled\\]`).test(tree)), 'the tree has the heading, Play, the group and five answers that are off')
  await k.keyboard.press('Tab')
  await k.keyboard.press('Space')
  await canAnswer(k)
  await k.waitForFunction(() => /give your answer/.test(document.getElementById('live').textContent), null, { timeout: 5000 })
  ok(await k.evaluate(() => document.activeElement.id) === 'play' && (await k.evaluate(() => window.__over)).length === 0, 'after the clip a screen reader hears that the answer is possible; the focus did not move')
  await k.keyboard.press('Tab')
  await k.keyboard.press('Tab')
  await shot(k, '9-focus')
  await k.keyboard.press('Enter')
  ok(at(2).test(await text(k, '#count')) && (await state(k)).answers.filter((a) => a === 2).length === 1 && await k.evaluate(() => document.activeElement.id) === 'count', 'the keyboard answers; the focus goes to the new number')

  // a sound that does not load
  const n = errors.length
  site.fault = (f) => (/mp3$/.test(f) ? 404 : null)
  await k.reload()
  await k.locator('#play').click()
  await k.waitForFunction(() => /did not start/.test(document.getElementById('hint').textContent), null, { timeout: 5000 })
  ok(await open3(k) === 0, 'a sound that does not load: a message, and no answer is possible')
  site.fault = () => null
  await k.locator('#play').click()
  await canAnswer(k)
  ok(true, 'the next press plays when the connection is back')
  errors.splice(n)

  // touch: two fingers zoom, a long press on a button selects nothing
  const g = await open(), cdp = await g.context().newCDPSession(g)
  const fingers = async (path) => {
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', path(0))
    for (let i = 1; i <= 20; i++) await send('touchMove', path(i / 20)), await g.waitForTimeout(16)
    await send('touchEnd', [])
    await g.waitForTimeout(200)
  }
  await g.locator('#calm').tap()
  await fingers((t) => [{ x: 150 - 90 * t, y: 280, id: 0 }, { x: 170 + 90 * t, y: 280, id: 1 }])
  ok(await g.evaluate(() => visualViewport.scale) > 1.2, 'two fingers zoom the page')
  await g.reload()
  await fingers(() => [{ x: 80, y: 160 }])
  await g.waitForTimeout(600)
  ok(await g.evaluate(() => String(getSelection()) === ''), 'a long press on a button selects nothing')

  const links = (f) => [...readFileSync(HERE + '../' + f, 'utf8').matchAll(new RegExp(`href="${page}"`, 'g'))].length
  ok(links('index.html') === 0 && links('details.html') === 1, 'no link on the homepage, one link on details.html')
  ok([...hosts].every((h) => h === new URL(site.url).host), 'no request to another host')
  ok(errors.length === 0, 'no error in the console ' + errors.slice(0, 3).join(' | '))
  await browser.close()
  site.close()
  end()
}
