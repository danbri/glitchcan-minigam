// The homepage (index.html, man 3 only) in headless Chromium at phone size. What goes to the loudspeaker is measured.
//   nice -n 12 node geckopeach/tools/home-check.mjs [folder for pictures]
// First tap, status texts and when a screen reader hears them, Stop, Escape, examples, rate and pitch, the picture, old links, no JavaScript, and faults: weights file
// missing or broken, code missing or not readable, no dictionary, a crash on the audio thread, a browser without AudioWorklet.
// details.html: details-check.mjs. Accessibility rules: a11y-check.mjs. Gaps and CPU: net-page-check.mjs. NOT tested here: an iPhone, Safari, VoiceOver.
import { readFileSync, mkdirSync } from 'node:fs'
import { serve, launch, counter, phone, root } from './lib-page.mjs'
const pic = process.argv[2]
if (pic) mkdirSync(pic, { recursive: true })
const site = serve()
const browser = await launch()
const { ok, end } = counter()
const open = (path = '', more) => phone(browser, site.url + path, more)
const QUIET = 0.004

let p = await open()
await p.waitForTimeout(1500)
ok((await p.evaluate(() => window.__contexts.length)) === 0 && (await p.peak(300)) === 0, 'no sound and no audio context without a press')
const top = await p.evaluate(() => ['ul.links li:nth-child(1) a', 'ul.links li:nth-child(2) a', '#text', '#speak'].map((s) => document.querySelector(s).getBoundingClientRect().bottom))
ok(top.every((y) => y < 844), 'both large links, the text field and Speak are on the first screen of a phone (390 x 844): ' + top.map(Math.round).join(', '))
const links = await p.$$eval('a', (a) => a.map((e) => e.getAttribute('href')))
ok(links[0].endsWith('/geckopeach/geckospeach-core.js') && links[1] === 'details.html' && links.some((h) => h.endsWith('/geckopeach/geckospeach.js')), 'links to the source and to the worklog')
let t = Date.now()
await p.tap('#speak')
ok(await p.sound(), `first tap: sound after ${Date.now() - t} ms, "${await p.state()}"`)
ok((await p.evaluate(() => window.__contexts)).join() === 'true', 'one audio context, made inside the tap')
ok((await p.state()) === 'The voice speaks.', 'the status during the speech is text for the eye')
if (pic) await p.screenshot({ path: pic + '/home-speaks.png' })
await p.finished()
await p.waitForTimeout(500)
let said = await p.evaluate(() => window.__said)
ok(said.at(-1).text === 'Finished.' && said.every((s) => s.peak < QUIET), 'a screen reader hears ' + JSON.stringify(said.map((s) => s.text)) + ', each while our voice is silent')

// Stop, Escape, a second press
for (const how of ['Stop', 'Escape']) {
  await p.tap('#speak')
  const y = await p.sound()
  if (how === 'Stop') await p.tap('#stop')
  else await p.keyboard.press('Escape')
  await p.waitForTimeout(500)
  ok(y && (await p.peak(300)) < QUIET && (await p.state()) === 'Stopped.', how + ' stops the sound')
}
await p.tap('#stop')
ok((await p.state()) === 'Stopped.', 'Stop without a sound does nothing')
await p.focus('#speak')
await p.keyboard.press('Enter')
ok(await p.sound(), 'Speak with the keyboard')
ok(await p.evaluate(() => document.activeElement.id === 'speak'), 'the focus stays on Speak')

// Rate and pitch
await p.evaluate(() => (window.__said.length = 0))
await p.tap('[data-dial=rate][data-step="1"]')
ok((await p.getAttribute('#rate', 'aria-valuetext')) === '1.35 times normal speed' && (await p.textContent('#rate-out')) === '1.35' && !(await p.evaluate(() => window.__said.length)), 'Faster during the speech: 1.35, and the screen reader stays silent')
await p.keyboard.press('Escape')
await p.waitForTimeout(500)
await p.tap('[data-dial=pitch][data-step="-1"]')
await p.waitForTimeout(100)
ok((await p.evaluate(() => window.__said.at(-1).text)) === '0.75 times normal pitch', 'Lower without a sound: the new value is said')
await p.focus('#pitch')
await p.keyboard.press('ArrowRight')
ok((await p.getAttribute('#pitch', 'aria-valuetext')) === '0.8 times normal pitch', 'the arrow keys move the slider')
for (let i = 0; i < 9; i++) await p.tap('[data-dial=rate][data-step="1"]')
await p.waitForTimeout(100)
ok((await p.state()) === '1.6 times normal speed, the limit', 'at the limit: ' + (await p.state()))
await p.tap('#reset')
ok((await p.inputValue('#rate')) === '1.3' && (await p.inputValue('#pitch')) === '0.8', 'one button puts 1.3 and 0.8 back')

// The settings and man 3 reach the engine: the length follows the rate.
const seconds = async () => { await p.tap('#speak'); await p.sound(); const t = Date.now(); await p.finished(); return (Date.now() - t) / 1000 }
await p.fill('#text', 'The corner shop closes at half past five.')
const a = await seconds()
await p.focus('#rate')
await p.keyboard.press('Home')
const b = await seconds()
await p.tap('#reset')
ok(b / a > 1.6 && b / a < 2.7, `rate 0.6 against 1.3: ${b.toFixed(1)} s against ${a.toFixed(1)} s`)

// Examples
await p.fill('#text', 'My own words.')
for (const i of [1, 2]) await p.tap(`#examples li:nth-child(${i}) button`)
ok((await p.sound()) && (await p.inputValue('#text')) === 'What time does the last train leave tonight?', 'an example fills the field and speaks')
await p.keyboard.press('Escape')
await p.tap('#back')
ok((await p.inputValue('#text')) === 'My own words.' && !(await p.isVisible('#back')), 'the own text comes back')

// Text faults
await p.fill('#text', '  ')
await p.tap('#speak')
ok(/^There is no text/.test(await p.error()) && (await p.getAttribute('#text', 'aria-invalid')) === 'true', 'no text: ' + (await p.error()))
await p.fill('#text', '...')
await p.tap('#speak')
await p.waitForTimeout(300)
ok(/no English words/.test(await p.error()), 'no words: ' + (await p.error()))
await p.fill('#text', 'Good.')
await p.tap('#speak')
ok((await p.sound()) && (await p.error()) === '' && !(await p.getAttribute('#text', 'aria-invalid')), 'the message goes away')
await p.finished()

// The picture: moves during the speech, is still after it, with the switch off and with reduced motion
const picture = () => p.evaluate(() => { const c = document.querySelector('#tract'); return c.toDataURL().length + c.toDataURL().slice(-4000) })
const moves = async () => { await p.tap('#examples li:nth-child(1) button'); await p.sound(); const s = new Set(); for (let i = 0; i < 12; i++) { s.add(await picture()); await p.waitForTimeout(80) } await p.finished(); await p.waitForTimeout(150); return [s.size, await picture()] }
const rest = await picture()
let m = await moves()
ok(m[0] > 4 && m[1] === rest, `the picture moves (${m[0]} pictures of 12) and comes to rest`)
await p.uncheck('#moving')
m = await moves()
ok(m[0] === 1, 'with the switch off it does not move')
ok(p.errors.length === 0, 'no console error ' + p.errors.join(' | '))
await p.end()
p = await open('', { reducedMotion: 'reduce' })
m = await moves()
ok(m[0] === 1 && !(await p.isChecked('#moving')), 'prefers-reduced-motion: it does not move')
await p.end()

// Old addresses
for (const [from, to] of [['?voice=man3', 'geckopeach/?voice=man3'], ['?voice=woman2', 'details.html?voice=woman2#voices'], ['?voice=girl', 'details.html?voice=girl#voices'], ['?voice=xyz', 'geckopeach/?voice=xyz'],
  ...['best', 'prosody', 'source', 'spectrum', 'bandwidth', 'progress', 'then'].map((h) => ['#' + h, 'details.html#' + h]), ['#how', 'geckopeach/#how']]) {
  p = await open(from)
  await p.waitForTimeout(400)
  ok(p.url().endsWith(to), `${from} -> ${p.url().split('/').pop() || '(homepage)'}`)
  await p.end()
}

// A slow network: one message before the sound, with time for a screen reader; Stop during the load
site.wait = (q) => (/\.bin$/.test(q) ? 4000 : 0)
p = await open()
await p.tap('#speak')
await p.waitForFunction(() => document.querySelector('#live').textContent === 'The voice loads.')
t = Date.now()
ok((await p.sound()) && Date.now() - t > 1000, `slow network: "The voice loads." is said, the sound comes ${Date.now() - t} ms later`)
await p.end()
p = await open()
await p.tap('#speak')
await p.waitForTimeout(1200)
await p.tap('#stop')
ok((await p.peak(6000)) === 0 && (await p.state()) === 'Stopped.', 'Stop during the load: no sound comes later')
await p.end()
site.wait = () => 0

// Faults
const BAD = 'class A { static { ??? } }'
const crash = (q) => (/(net-worklet|geckospeach-core)\.js$/.test(q) ? readFileSync(root + q, 'utf8').replace(/process\(/, 'process(...a) { if (this.zz = (this.zz || 0) + 1, this.zz > 400) throw new Error("test"); return this.process2(...a) }\n  process2(') : null)
for (const [name, f, again] of [
  ['weights file missing', (q) => (/(net-voices|man3)\.bin$/.test(q) ? 404 : null), true],
  ['weights file broken', (q) => (/(net-voices|man3)\.bin$/.test(q) ? 'not a network' : null), true],
  ['engine code missing', (q) => (/(man3|geckospeach)\.js$/.test(q) ? 404 : null)],
  ['code that the browser cannot read', (q) => (/(net-voice|geckospeach)\.js$/.test(q) ? BAD : null)],
  ['a crash on the audio thread', crash],
]) {
  site.fault = f
  p = await open()
  await p.tap('#speak')
  await p.waitForFunction(() => /cannot start/.test(document.querySelector('#error').textContent), null, { timeout: 20000 }).catch(() => {})
  ok(/^The voice cannot start now\. .*Reason: /.test(await p.error()) && (await p.isVisible('#browser')) && (await p.locator('#fallback audio').count()) === 4, `${name}: "${await p.error()}"`)
  if (pic && name === 'engine code missing') await p.screenshot({ path: pic + '/home-fault.png', fullPage: true })
  site.fault = () => null
  await p.waitForTimeout(400)
  if (again) { await p.tap('#speak'); ok((await p.sound()) && !(await p.error()), 'file there again, next press: it speaks') }
  await p.end()
}
site.fault = (q) => (/cmudict\.txt$/.test(q) ? 404 : null)
p = await open()
await p.tap('#speak')
const y = await p.sound(8000)
ok(y || /cannot start/.test(await p.error()), `no dictionary: ${y ? 'it speaks with the letter rules' : `"${await p.error()}"`}`)
await p.end()
site.fault = () => null
for (const what of ['AudioWorkletNode', 'AudioContext']) {
  const x = await browser.newContext({ viewport: { width: 390, height: 844 } })
  p = await x.newPage()
  await p.addInitScript((w) => { delete window[w]; window.speechSynthesis.speak = (u) => { window.__spoken = [u.text, u.rate, u.pitch]; u.onend && setTimeout(u.onend, 200) } }, what)
  await p.goto(site.url)
  await p.waitForTimeout(300)
  const e = await p.textContent('#error')
  await p.click('#browser')
  await p.waitForTimeout(500)
  ok(/^This browser cannot run the voice/.test(e) && (await p.evaluate(() => window.__spoken))?.join() === (await p.inputValue('#text')) + ',1,1' && (await p.textContent('#state')) === 'Finished.', `a browser without ${what}: "${e}"; its own voice speaks when asked`)
  const d = await p.evaluate(() => new Promise((r) => { const a = document.querySelector('#fallback audio'); a.onplaying = () => r(a.duration); a.onerror = () => r(0); a.play() }))
  ok(d > 1, `a finished sentence plays (${d.toFixed(1)} s)`)
  await x.close()
}
{
  const x = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false })
  p = await x.newPage()
  await p.goto(site.url)
  ok((await p.locator('#fallback audio').first().isVisible()) && !(await p.locator('#speak').isVisible()) && !(await p.locator('#browser').isVisible()) && (await p.locator('ul.links a').first().isVisible()), 'without JavaScript: the finished sentences and the links are there, no dead button')
  if (pic) await p.screenshot({ path: pic + '/home-nojs.png', fullPage: true })
  await x.close()
}
await browser.close()
site.close()
end()
