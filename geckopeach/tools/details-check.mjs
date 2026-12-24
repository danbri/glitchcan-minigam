// The worklog (details.html) in headless Chromium at phone size: all other voices, Sing, clips, old links, and faults. What goes to the loudspeaker is measured.
//   nice -n 12 node geckopeach/tools/details-check.mjs [folder for pictures]
// The homepage: home-check.mjs. Accessibility rules: a11y-check.mjs. NOT tested here: an iPhone, Safari, VoiceOver.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { serve, launch, counter, phone, root } from './lib-page.mjs'
const pic = process.argv[2]
if (pic) mkdirSync(pic, { recursive: true })
const site = serve()
const browser = await launch()
const { ok, end } = counter()
const open = (path = '') => phone(browser, site.url + path)
const QUIET = 0.004

let p = await open('details.html')
const loaded = []
p.on('request', (r) => loaded.push(r.url()))
await p.reload()
await p.waitForTimeout(1200)
ok(!loaded.some((u) => /mp3|d3\.|wer-history\.json|showcase\.json|\.bin|cmudict/.test(u)), `opening the page loads no clip, chart, network or dictionary (${loaded.length} files)`)
const entries = await p.$$eval('article', (a) => a.map((e) => [e.querySelector('time').dateTime, e.querySelector('h3').textContent, e.querySelectorAll('.clip').length]))
ok(entries.length >= 10 && entries.every((e, i) => !i || e[0] <= entries[i - 1][0]), `${entries.length} entries, newest first`)
const ids = await p.evaluate(() => [...document.querySelectorAll('nav a[href^="#"]')].map((a) => a.hash.slice(1)).filter((h) => !document.getElementById(h)))
ok(!ids.length, 'each line of the table of contents has its part ' + ids)
const bad = await p.evaluate(async () => (await Promise.all([...document.querySelectorAll('a[href]')].filter((a) => a.origin === location.origin).map(async (a) => ((await fetch(a.href)).ok ? 0 : a.getAttribute('href'))))).filter(Boolean))
const html = readFileSync(root + 'geckopeach/details.html', 'utf8')
const mp3 = [...html.matchAll(/class="clip" href="([^"]+)"/g)].map((m) => m[1])
const repo = [...html.matchAll(/glitchcan-minigam\/(?:blob|tree)\/master\/([^"#]+)/g)].map((m) => m[1])
const gone = [...mp3.map((f) => 'geckopeach/' + f), ...repo].filter((f) => !existsSync(root + f))
ok(!bad.length && gone.every((f) => f === 'geckopeach/geckospeach-core.js'), `${mp3.length} clips and ${repo.length} links into the repository have their file ${[...bad, ...gone]}`)

const home = JSON.stringify(JSON.parse(readFileSync(root + 'geckopeach/bench/home/home.json', 'utf8')))
const texts = [...html.matchAll(/(?:woman2|man2)-\d\.mp3">[^"]*"([^"]+)"/g)].map((m) => m[1]).concat([...readFileSync(root + 'geckopeach/index.html', 'utf8').matchAll(/<li>([^<]+?) <audio/g)].map((m) => m[1]))
ok(texts.length === 10 && texts.every((t) => home.includes(t)), 'the texts of the ten finished clips are those of bench/home/home.json')

// Clips
const audio = () => p.evaluate(() => document.querySelectorAll('button.clip.on').length)
await p.evaluate(() => { const P = HTMLMediaElement.prototype.play; window.__media = []; HTMLMediaElement.prototype.play = function () { window.__media.push(this); return P.call(this) } })
const heard = () => p.evaluate(() => window.__media.length && window.__media.every((a) => a === window.__media[0]) && !window.__media[0].paused && window.__media[0].currentTime > 0)
const c = p.locator('#man3 button.clip')
await c.nth(0).tap()
await p.waitForTimeout(700)
ok((await heard()) && (await audio()) === 1 && (await c.nth(0).getAttribute('aria-describedby')) === 'playing', 'a clip plays')
await c.nth(1).tap()
await p.waitForTimeout(500)
ok((await heard()) && (await audio()) === 1, 'the next clip stops the first')
await c.nth(1).tap()
ok(!(await heard()) && (await audio()) === 0, 'a second press stops it')
await c.nth(1).tap()
await p.waitForTimeout(300)
await p.keyboard.press('Escape')
ok(!(await heard()) && (await audio()) === 0, 'Escape stops it')

// The other voices
for (const v of await p.$$eval('#voice option', (o) => o.map((e) => e.value))) {
  await p.selectOption('#voice', v)
  await p.tap('#speak')
  const y = await p.sound()
  const st = await p.state()
  const pk = await p.peak(400)
  await p.tap('#stop')
  await p.waitForTimeout(500)
  const q = await p.peak(300)
  ok(y && q < QUIET && st === 'The voice speaks.' && (await p.state()) === 'Stopped.', `${v}: speaks, peak ${pk.toFixed(2)}; after Stop ${q.toFixed(4)}`)
}
for (const b of ['formant', 'hybrid', 'tube']) {
  await p.selectOption('#voice', 'man')
  await p.selectOption('#backend', b)
  await p.fill('#text', 'Hello.')
  await p.tap('#speak')
  const y = await p.sound()
  await p.finished(15000)
  await p.waitForTimeout(200)
  ok(y && (await p.peak(200)) < 0.02, `sound ${b}: speaks to the end, then "Finished."`)
}
for (const [v, text] of [['woman2', 'The older woman sings.'], ['man2', 'The older man sings.'], ['girl', 'The voice sings.']]) {
  await p.selectOption('#voice', v)
  await p.tap('#sing')
  ok((await p.sound()) && (await p.state()) === text, `Sing with ${v}: "${await p.state()}"`)
}
await p.selectOption('#voice', 'man2')
await p.fill('#text', 'One two three four five six seven eight nine ten.')
await p.waitForTimeout(500)
ok((await p.peak(300)) < QUIET, 'a change of voice stops the song')
await p.tap('#sing')
await p.sound()
await p.tap('#speak')
await p.sound()
await p.waitForTimeout(700)
ok((await p.evaluate(() => window.__peaks().filter((x) => x > 0.01).length)) === 1, 'Speak during a song: only one engine sounds')
await c.nth(0).tap()
await p.waitForTimeout(500)
ok((await p.peak(300)) < QUIET && (await heard()), 'a clip stops the live voice')
await p.keyboard.press('Escape')
await p.waitForTimeout(500)
const said = await p.evaluate(() => window.__said)
ok(said.every((s) => s.peak < 0.02), `a screen reader hears ${said.length} messages, none over the voice ${JSON.stringify(said.filter((s) => s.peak >= 0.02))}`)

// The parts that load late
await p.locator('#best-box summary').tap()
await p.waitForSelector('#sentences button.clip')
ok((await p.locator('#sentences button.clip').count()) === 27, `the list of understood sentences: ${await p.locator('#sentences button.clip').count()} clips`)
await p.locator('#sentences button.clip').first().tap()
await p.waitForTimeout(500)
ok(await heard(), 'a clip of the list plays')
ok(!p.errors.length, 'no console error ' + p.errors.join(' | '))
await p.end()

// Old addresses
for (const from of ['details.html', 'history.html', ''].flatMap((f) => ['best', 'prosody', 'source', 'spectrum', 'bandwidth', 'progress', 'then'].map((h) => f + '#' + h))) {
  p = await open(from)
  const h = from.split('#')[1]
  await p.waitForURL(/details\.html/)
  await p.waitForTimeout(1200)
  const r = await p.evaluate((h) => { const e = document.getElementById(h); return [e.getBoundingClientRect().top, [...document.querySelectorAll('details[open]')].length] }, h)
  ok(p.url().endsWith('details.html#' + h) && r[0] > -2 && r[0] < 500 && r[1] === (h === 'then' ? 0 : 1), `${from}: the part is ${r[0].toFixed(0)} px from the top, ${r[1]} box open`)
  if (h === 'progress') { await p.waitForSelector('#chart svg.chart'); await p.locator('#chart > details summary').tap(); ok((await p.locator('#chart > details td button').count()) > 20, 'the chart is there, and its table has buttons for the clips') }
  await p.end()
}
p = await open('details.html?voice=girl#voices')
ok((await p.inputValue('#voice')) === 'girl', '?voice=girl selects the girl')
await p.end()

// Faults: the older voice speaks, and the page says why
const crash = (q) => (q.endsWith('net-worklet.js') ? readFileSync(root + q, 'utf8').replace(/process\(/, 'process(...a) { if (this.zz = (this.zz || 0) + 1, this.zz > 400) throw new Error("test"); return this.process2(...a) }\n  process2(') : null)
for (const [name, voice, f] of [['weights file missing', 'woman2', (q) => (q.endsWith('net-voices.bin') ? 404 : null)], ['code missing', 'man2', (q) => (q.endsWith('net-player.js') ? 404 : null)], ['a crash on the audio thread', 'woman2', crash]]) {
  site.fault = f
  p = await open('details.html?voice=' + voice)
  await p.tap('#speak')
  await p.waitForFunction(() => /older/.test(document.querySelector('#state').textContent), null, { timeout: 20000 }).catch(() => {})
  await p.waitForTimeout(3500)
  ok((await p.sound()) && /cannot speak now \(.*\)\. The older (woman|man) speaks\.$/.test(await p.state()), `${name}: "${await p.state()}"`)
  await p.end()
}
site.fault = (q) => (/src\/geckopeach\.js$/.test(q) ? 404 : null)
p = await open('details.html?voice=man')
await p.tap('#speak')
await p.waitForTimeout(1500)
ok(/^The voice cannot start now/.test(await p.error()), `no older engine: "${await p.error()}"`)
await p.end()
site.fault = (q) => (/mp3$/.test(q) ? 404 : null)
p = await open('details.html')
await p.locator('#man3 button.clip').first().tap()
await p.waitForSelector('#man3 .error')
ok(/did not load/.test(await p.textContent('#man3 .error')) && !(await p.locator('button.clip.on').count()), 'a clip that is missing: a message beside it')
await p.end()
site.fault = () => null
{
  const x = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })
  p = await x.newPage()
  await p.goto(site.url + 'history.html').catch(() => {})
  await p.waitForURL(/details\.html/)
  ok((await p.locator('#man3 a.clip').count()) === 4, 'without JavaScript: history.html leads here and the clips are links')
  await x.close()
}
await browser.close()
site.close()
end()
