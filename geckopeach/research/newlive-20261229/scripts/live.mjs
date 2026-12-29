// The samples that the live page really makes (with pieces, messages and the real audio clock) against those of Node.
//   node live.mjs [slow] [early|no] [folds] : page thread this many times slower; early: the first pieces are made before the press; folds: none, breath, soft, full
import { serve, launch, phone } from '../../../tools/lib-page.mjs'
import { renderer } from '../../../tools/new-voice-render.mjs'
const slow = +(process.argv[2] || 1)
const folds = process.argv[4] || 'none'
const TEXT = 'My neighbour has a small garden behind the house. Every morning she waters the beans, talks to the cat, and sits down with a cup of tea. Last week she gave me 12 green apples. Were they sour? A bit, but they made a very good cake.'
const site = serve()
const browser = await launch()
const p = await phone(browser, site.url + 'snapshots/new-voice-live/index.html')
await p.waitForTimeout(1500)
if (slow > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow })
const { got, starts } = await p.evaluate(async ([text, early, folds]) => {
  const { NewVoice } = await import('../../new-voice.js' + performance.getEntriesByType('resource').find((r) => /new-voice\.js/.test(r.name)).name.replace(/.*js/, ''))
  const context = new AudioContext({ sampleRate: 48000 })
  await context.resume()
  const code = `registerProcessor('tape', class extends AudioWorkletProcessor {
    constructor() { super(); this.all = []; this.port.onmessage = () => this.port.postMessage(this.all) }
    process([[x]]) { if (x) this.all.push(x.slice()); return true } })`
  await context.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
  const v = await NewVoice.create({ context, folds })
  const tape = new AudioWorkletNode(context, 'tape')
  v.node.connect(tape)
  const starts = []
  const message = v.message.bind(v)
  v.node.port.onmessage = ({ data }) => {
    // less than 0.03 s is only the clock of Chromium, no stop
    if (data.type === 'start' && !(Math.abs(data.start - starts.at(-1)) < 0.03)) starts.push(+data.start.toFixed(3))
    message(data)
  }
  if (early) await NewVoice.prepare(text, { folds })
  await v.play(v.score(text))
  await new Promise((r) => setTimeout(r, 500))
  const blocks = await new Promise((done) => {
    tape.port.onmessage = ({ data }) => done(data)
    tape.port.postMessage(0)
  })
  return { starts, got: blocks.flatMap((b) => Array.from(b)) }
}, [TEXT, process.argv[3] === 'early', folds])
await browser.close()
site.close()
const { sound } = (await renderer('new')).say(TEXT, { folds })
const at = (a) => a.findIndex((v) => v !== 0)
const move = at(got) - at(sound)
let [power, difference] = [0, 0]
sound.forEach((v, i) => (power += v * v, difference += (v - (got[i + move] ?? 0)) ** 2))
console.log(`slow ${slow}, folds ${folds}: ${(sound.length / 48000).toFixed(1)} s, difference of the live samples ${(10 * Math.log10(difference / power + 1e-30)).toFixed(0)} dB under the sound; stops: ${starts.length - 1} ${starts.map((s) => (s - starts[0]).toFixed(2)).join(' ')}`)
