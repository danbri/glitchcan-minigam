// Checks a page of the new voice in Chromium at phone size:
//   node geckopeach/tools/new-voice-page-check.mjs [folder for pictures] [slow=1] [page=new-voice-live, or new-voice-people]
// slow: this many times slower main thread (Chromium does not slow the audio thread). Lessons: skills/geckopeach/SKILL.md, "The new voice live".
import { serve, launch, phone, counter } from './lib-page.mjs'

const pictures = process.argv[2]
const slow = +(process.argv[3] || 1)
const page = process.argv[4] || 'new-voice-live'
const people = page === 'new-voice-people'
const { ok, end } = counter()
const site = serve()
const browser = await launch()
const url = site.url + `snapshots/${page}/index.html`
const p = await phone(browser, url)
const own = [] // loads of the file that only the woman needs
p.on('request', (q) => /new-voice-woman/.test(q.url()) && own.push(q.url().split('/').pop().split('?')[0]))

// Time from the press to the first sample that is not silent, by a second worklet at the loudspeaker. It stays there from the first press on.
await p.evaluate(() => {
  const code = `registerProcessor('ear', class extends AudioWorkletProcessor {
    constructor() { super(); this.on = true; this.port.onmessage = () => (this.on = true) }
    process([[x]]) { if (x && this.on && x.some((v) => Math.abs(v) > 0.003)) { this.on = false; this.port.postMessage(currentTime) } return true } })`
  let ear = null
  const clock = () => { // when the audio clock was 0, on the clock of the page
    const c = window.__meters[0].context
    let least = 1e12
    for (let i = 0; i < 300; i++) least = Math.min(least, performance.now() - c.currentTime * 1000)
    return least
  }
  const connect = async () => {
    while (!window.__meters.length) await new Promise((r) => setTimeout(r, 0))
    const c = window.__meters[0].context
    await c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    ear = new AudioWorkletNode(c, 'ear')
    for (const n of window.__meters) n.connect(ear)
    ear.port.onmessage = ({ data }) => setTimeout(() => (window.__first = clock() + data * 1000 - window.__pressed), 300)
  }
  addEventListener('click', (e) => {
    if (e.target.id !== 'say') return
    window.__pressed = performance.now()
    window.__first = null
    if (ear) ear.port.postMessage(0)
    else connect()
  }, true)
})
const first = async () => {
  await p.waitForFunction(() => window.__first !== null, null, { timeout: 30000 })
  return p.evaluate(() => window.__first)
}

await p.waitForTimeout(3000)
if (slow > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow })
await p.tap('#say')
const cold = await first()
ok(cold < (slow > 1 ? 1200 : 700), `first press, files here: first sound after ${cold.toFixed(0)} ms (this makes the audio context too)`)
ok((await p.state()) === 'The voice speaks.', 'state: The voice speaks.')
await p.finished()
ok(true, 'finished')
const LONG = 'My neighbour has a small garden behind the house. Every morning she waters the beans, talks to the cat, and sits down with a cup of tea. Last week she gave me a bag of green apples. They were a bit sour, but they made a very good cake.'
for (const early of [true, false]) {
  const times = []
  for (const text of ['I left my keys on the kitchen table again.', 'Yes.', 'Why is it always so cold in your kitchen, even in July?', LONG, 'When the film ended, nobody in our row wanted to go home.']) {
    await p.fill('#text', text)
    if (early) await p.waitForTimeout(slow > 1 ? 2500 : 1000)
    await p.tap('#say')
    times.push(await first())
    await p.tap('#stop')
    await p.waitForTimeout(700)
  }
  ok(Math.max(...times) < (slow > 1 ? 1000 : 300), `next presses, ${early ? 'text there for a second before' : 'press at once after a new text'}: first sound after ${times.map((t) => t.toFixed(0)).join(', ')} ms (goal without a slower processor: under 300)`)
}
ok((await p.state()) === 'Stopped.', 'Stop')
ok((await p.peak(500)) < 0.001, 'silent after Stop')

ok(!own.length, 'the times and melody of the woman are not loaded before she is chosen')
// Does a piece come late? The thread waits then, so the text takes longer than its score.
await p.fill('#text', LONG)
await p.waitForTimeout(slow > 1 ? 3000 : 1000) // the page makes the start of this text now; that must not disturb the test
const late = await p.evaluate(async () => {
  const { NewVoice } = await import('../../new-voice.js?v=20261229womanfolds')
  const context = new AudioContext({ sampleRate: 48000 })
  const v = await NewVoice.create({ context })
  const texts = ['Hello there.', document.querySelector('#text').value]
  const out = []
  const persons = document.querySelector('#persons') ? ['lower', 'woman'] : ['present']
  for (const person of persons) await v.learn(person)
  for (const person of persons) for (const folds of ['none', 'full']) for (const text of texts) {
    let starts = 0
    let start = -1 // Chromium sometimes says a clock that is a few blocks of 2.7 ms wrong; a real stop is 0.1 s or more
    let worst = 1e9
    const old = v.message.bind(v)
    v.node.port.onmessage = ({ data }) => {
      if (data.type === 'start') {
        if (Math.abs(data.start - start) > 0.03) starts++
        start = data.start
      }
      if (data.t !== undefined && data.id === v.playing?.id && v.tracks && v.tracks.done * 0.01 < v.playing?.score.end) worst = Math.min(worst, v.tracks.done * 0.01 - data.t)
      old(data)
    }
    const seen = []
    const timer = setInterval(() => seen.push(v.mouth()), 50)
    await v.play(v.score(text, { folds, person }))
    clearInterval(timer)
    const m = seen.filter(Boolean)
    out.push({ starts, worst, mouths: m.length, bad: m.filter((q) => ![q.lips, q.lipLength, q.tip, q.body, q.velum].every(Number.isFinite)).length, labels: new Set(m.map((q) => q.label)).size, load: v.load })
  }
  return out
})
for (const o of late) ok(o.starts === 1 && o.bad === 0 && o.mouths > 5, `never late (starts ${o.starts}), least reserve ${o.worst.toFixed(2)} s, mouth() ${o.mouths} times good with ${o.labels} sounds`)

// How the vocal folds work: four names in one order, a change while the voice speaks starts with the next press, all four sound.
const folds = await p.evaluate(() => {
  const set = document.querySelector('#folds')
  return { legend: set.querySelector('legend').textContent, now: set.querySelector(':checked').value, names: [...set.querySelectorAll('label')].map((l) => l.textContent.trim()), note: document.getElementById(set.getAttribute('aria-describedby')).textContent }
})
ok(folds.legend === 'How the vocal folds work' && folds.now === 'breath' && (people ? /same for all persons/ : /voice of today/).test(folds.note) &&
  folds.names.join() === 'Even (build 2),Breath follows the folds,Also small changes of the pulses,Also larger changes of the pulses', 'the choice of the folds: ' + JSON.stringify(folds))
await p.evaluate(async () => {
  const { NewVoice } = await import('../../new-voice.js?v=20261229womanfolds')
  const { score, play } = NewVoice.prototype
  window.__folds = []
  window.__persons = []
  NewVoice.prototype.score = function (text, o) { window.__folds.push(o.folds); window.__persons.push(o.person); return score.call(this, text, o) }
  NewVoice.prototype.play = function (s) { window.__played = s.folds; window.__pitch = s.shift; return play.call(this, s) }
})
await p.fill('#text', LONG)
await p.tap('#say')
await p.sound()
const before = await p.state()
for (const value of ['none', 'soft', 'full']) {
  await p.check(`[value=${value}]`)
  await p.waitForTimeout(600)
}
ok(before === 'The voice speaks.' && (await p.state()) === before && (await p.evaluate(() => window.__folds.join() + ' ' + window.__played)) === 'breath breath' && (await p.peak(400)) > 0.01, 'a change while the voice speaks: it goes on, and nothing is said')
await p.tap('#stop')
await p.waitForTimeout(400)
for (const value of ['none', 'breath', 'soft', 'full']) {
  await p.check(`[value=${value}]`)
  await p.waitForTimeout(700)
  await p.fill('#text', 'Hello there. ' + value)
  await p.tap('#say')
  const sounds = await p.sound()
  ok(sounds && (await p.evaluate(() => window.__played)) === value, `folds ${value}: sounds`)
  await p.finished()
}
await p.focus('[value=full]')
await p.keyboard.press('ArrowUp')
ok(await p.isChecked('[value=soft]'), 'arrow keys change the choice')
await p.check('[value=breath]')

if (people) {
  const set = await p.evaluate(() => ({ legend: document.querySelector('#persons legend').textContent, now: document.querySelector('[name=person]:checked').value, names: [...document.querySelectorAll('#persons label')].map((l) => l.textContent.trim()).join('; ') }))
  ok(set.legend === 'Person' && set.now === 'present' && set.names === 'Present voice; Man, lower; Man, higher; Woman', 'the choice of the person: ' + JSON.stringify(set))
  const seen = new Set()
  for (const value of ['lower', 'higher', 'woman', 'present']) {
    await p.check(`[value=${value}]`)
    await p.waitForTimeout(800)
    await p.fill('#text', 'Hello there, ' + value + '.')
    await p.tap('#say')
    const sounds = await p.sound()
    const [who, pitch] = await p.evaluate(() => [window.__persons.at(-1), window.__pitch])
    seen.add(pitch)
    ok(sounds && who === value, `person ${value}: sounds, pitch ${pitch.toFixed(1)} semitones`)
    if (value !== 'present') await p.finished()
  }
  ok(seen.size === 4, 'four different pitches')
  ok(own.sort().join() === 'new-voice-woman.bin,new-voice-woman.json', 'her two files are loaded one time: ' + own.join())
  await p.finished()
  await p.fill('#text', LONG)
  await p.tap('#say')
  await p.sound()
  await p.check('[value=woman]')
  await p.waitForTimeout(700)
  ok((await p.state()) === 'The voice speaks.' && (await p.evaluate(() => window.__pitch)) === 0 && (await p.peak(400)) > 0.01, 'another person while the voice speaks: it goes on')
  await p.tap('#say')
  ok(await p.sound(), 'the next press speaks as the woman')
  ok((await p.evaluate(() => window.__pitch)) > 5, 'with her pitch')
  await p.tap('#stop')
} else {
  await p.check('[value=today]')
  await p.waitForTimeout(1500)
  await p.fill('#text', 'Hello there.')
  await p.tap('#say')
  ok(await p.sound(), 'voice of today sounds')
}
if (people) {
  // The first sound of the woman, her files here.
  const times = []
  await p.waitForTimeout(500)
  for (const [text, wait] of [['The bus was late again.', 1500], ['Yes.', 1500], [LONG, 1500], ['She waters the beans.', 0], ['Is it cold in your kitchen?', 0], ['Nobody in our row wanted to go home.', 0]]) {
    await p.fill('#text', text)
    await p.waitForTimeout(wait)
    await p.tap('#say')
    times.push(await first())
    await p.tap('#stop')
    await p.waitForTimeout(700)
  }
  ok(Math.max(...times) < (slow > 1 ? 1000 : 300), `the woman: first sound after ${times.map((t) => t.toFixed(0)).join(', ')} ms (three texts there before the press, three at once)`)
  // A slow network, a fault, and then the next press.
  const q = await phone(browser, url)
  await q.waitForTimeout(3000)
  site.wait = (f) => (/new-voice-woman/.test(f) ? 1500 : 0)
  site.fault = (f) => (/new-voice-woman/.test(f) ? 404 : null)
  await q.check('[value=woman]')
  await q.tap('#say')
  await q.waitForTimeout(700)
  ok((await q.state()) === 'Loading.', 'the woman on a slow network: Loading.')
  await q.waitForFunction(() => document.querySelector('#error').textContent, null, { timeout: 10000 })
  ok(/cannot start now.*404/.test(await q.error()), 'her file is not there: ' + (await q.error()))
  site.fault = (f) => (/new-voice-woman.json/.test(f) ? '<html>Sign in</html>' : null)
  await q.tap('#say')
  await q.waitForFunction(() => /JSON/.test(document.querySelector('#error').textContent), null, { timeout: 10000 })
  ok(true, 'another page comes in place of her file: ' + (await q.error()))
  site.fault = () => null
  await q.tap('#say')
  ok(await q.sound(), 'the next press loads it again and speaks')
  await q.tap('#stop')
  site.wait = () => 0
  await q.end()
}
if (!people) await p.finished()
await p.waitForTimeout(400)
await p.fill('#text', '   ')
await p.tap('#say')
ok(/no text/.test(await p.error()), 'no text: a message')
await p.fill('#text', '?!')
await p.tap('#say')
ok(/no English/.test(await p.error()), 'no words: a message')
if (!people) await p.check('[value=fresh]')
await p.fill('#text', LONG)
await p.focus('#say')
await p.keyboard.press('Enter')
ok(await p.sound(), 'Enter on Say starts it')
await p.keyboard.press('Escape')
await p.waitForTimeout(500)
ok((await p.state()) === 'Stopped.', 'Escape stops it')

const layout = await p.evaluate(() => ({
  wide: document.documentElement.scrollWidth,
  small: [...document.querySelectorAll('button, input, textarea, fieldset label')].filter((e) => !e.matches('[type=radio]') && e.getBoundingClientRect().height < 44).length,
  names: [...document.querySelectorAll('input, textarea')].filter((e) => !e.labels.length).length,
  select: [...document.querySelectorAll('button, input, fieldset label')].filter((e) => getComputedStyle(e).userSelect !== 'none').length,
  prose: getComputedStyle(document.querySelector('main p')).userSelect,
  field: getComputedStyle(document.querySelector('textarea')).userSelect,
}))
ok(layout.wide <= 390 && !layout.small && !layout.names && !layout.select && layout.prose !== 'none' && layout.field !== 'none', 'layout at 390 px, sizes, names, selection: ' + JSON.stringify(layout))
await p.focus('#text')
const order = []
for (let i = 0; i < 14; i++) {
  await p.keyboard.press('Tab')
  order.push(await p.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return (e.id || e.value || e.textContent.slice(0, 12)) + (parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none' ? '' : ' NO FOCUS RING') }))
}
ok(!order.some((s) => /NO FOCUS/.test(s)), 'Tab: ' + order.join(' > '))
const said = await p.evaluate(() => window.__said)
ok(!said.some((s) => s.peak > 0.02), 'a screen reader does not talk over the voice: ' + [...new Set(said.map((s) => s.text + (s.peak > 0.02 ? ' OVER ' + s.peak.toFixed(2) : '')))].join(' | '))
ok(!p.errors.length, 'no errors ' + p.errors.join(' ; '))
if (pictures) await p.screenshot({ path: pictures + `/${page}.png`, fullPage: true })
await browser.close()
site.close()
end()
