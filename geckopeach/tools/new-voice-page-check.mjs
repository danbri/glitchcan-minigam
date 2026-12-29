// Checks snapshots/new-voice-live/ in Chromium at phone size: node geckopeach/tools/new-voice-page-check.mjs [folder for pictures] [slow=1]
// slow: this many times slower main thread (Chromium does not slow the audio thread). Lessons: skills/geckopeach/SKILL.md, "The new voice live".
import { serve, launch, phone, counter } from './lib-page.mjs'

const pictures = process.argv[2]
const slow = +(process.argv[3] || 1)
const { ok, end } = counter()
const site = serve()
const browser = await launch()
const url = site.url + 'snapshots/new-voice-live/index.html'
const p = await phone(browser, url)

// Time from the press to the first sample that is not silent, by a second worklet at the loudspeaker.
const listen = () => p.evaluate(() => {
  const code = `registerProcessor('ear', class extends AudioWorkletProcessor {
    process([[x]]) { if (x && !this.done && x.some((v) => Math.abs(v) > 0.003)) { this.done = 1; this.port.postMessage(currentTime) } return !this.done } })`
  window.__first = null
  const say = document.querySelector('#say')
  say.addEventListener('click', () => {
    window.__pressed = performance.now()
    const look = () => {
      const m = window.__meters.at(-1)
      if (!m) return setTimeout(look, 0)
      const c = m.context
      c.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => {
        const ear = new AudioWorkletNode(c, 'ear')
        for (const n of window.__meters) n.connect(ear)
        ear.port.onmessage = ({ data }) => {
          const s = c.getOutputTimestamp()
          window.__first = performance.now() - (c.currentTime - data) * 1000 - window.__pressed
        }
      })
    }
    look()
  }, { capture: true, once: true })
})
const first = async () => {
  await p.waitForFunction(() => window.__first !== null, null, { timeout: 30000 })
  return p.evaluate(() => window.__first)
}

await p.waitForTimeout(2500)
if (slow > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow })
await listen()
await p.tap('#say')
const cold = await first()
ok(cold < (slow > 1 ? 1200 : 700), `first press, files here: first sound after ${cold.toFixed(0)} ms (this makes the audio context too)`)
ok((await p.state()) === 'The voice speaks.', 'state: The voice speaks.')
await p.finished()
ok(true, 'finished')
const LONG = 'My neighbour has a small garden behind the house. Every morning she waters the beans, talks to the cat, and sits down with a cup of tea. Last week she gave me a bag of green apples. They were a bit sour, but they made a very good cake.'
const times = []
for (const text of ['I left my keys on the kitchen table again.', 'Yes.', 'Why is it always so cold in your kitchen, even in July?', LONG, 'When the film ended, nobody in our row wanted to go home.']) {
  await p.fill('#text', text)
  await listen()
  await p.tap('#say')
  times.push(await first())
  await p.tap('#stop')
  await p.waitForTimeout(400)
}
ok(Math.max(...times) < 300, `next presses: first sound after ${times.map((t) => t.toFixed(0)).join(', ')} ms (goal: under 300)`)
ok((await p.state()) === 'Stopped.', 'Stop')
ok((await p.peak(500)) < 0.001, 'silent after Stop')

// Does a piece come late? The thread waits then, so the text takes longer than its score.
await p.fill('#text', LONG)
const late = await p.evaluate(async () => {
  const { NewVoice } = await import('../../new-voice.js?v=20261229n')
  const context = new AudioContext({ sampleRate: 48000 })
  const v = await NewVoice.create({ context })
  const texts = ['Hello there.', document.querySelector('#text').value]
  const out = []
  for (const text of texts) {
    let starts = 0
    let worst = 1e9
    const old = v.message.bind(v)
    v.node.port.onmessage = ({ data }) => {
      if (data.type === 'start') starts++
      if (data.t !== undefined && v.tracks && v.tracks.done * 0.01 < v.playing?.score.end) worst = Math.min(worst, v.tracks.done * 0.01 - data.t)
      old(data)
    }
    const seen = []
    const timer = setInterval(() => seen.push(v.mouth()), 50)
    await v.play(v.score(text))
    clearInterval(timer)
    const m = seen.filter(Boolean)
    out.push({ starts, worst, mouths: m.length, bad: m.filter((q) => ![q.lips, q.lipLength, q.tip, q.body, q.velum].every(Number.isFinite)).length, labels: new Set(m.map((q) => q.label)).size, load: v.load })
  }
  return out
})
for (const o of late) ok(o.starts === 1 && o.bad === 0 && o.mouths > 5, `never late (starts ${o.starts}), least reserve ${o.worst.toFixed(2)} s, mouth() ${o.mouths} times good with ${o.labels} sounds`)

await p.check('[value=today]')
await p.waitForTimeout(1500)
await p.fill('#text', 'Hello there.')
await p.tap('#say')
ok(await p.sound(), 'voice of today sounds')
await p.finished()
await p.waitForTimeout(400)
await p.fill('#text', '   ')
await p.tap('#say')
ok(/no text/.test(await p.error()), 'no text: a message')
await p.fill('#text', '?!')
await p.tap('#say')
ok(/no English/.test(await p.error()), 'no words: a message')
await p.check('[value=fresh]')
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
if (pictures) await p.screenshot({ path: pictures + '/new-voice-live.png', fullPage: true })
await browser.close()
site.close()
end()
