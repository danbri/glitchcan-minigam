// Is the voice in the browser that of Python? node geckopeach/tools/new-voice-check.mjs <ref.json> [float.f32]
// ref.json: { id: { text, p, t0, t1, gci, pic, raw } } from research/newlive-20261229/scripts/ref.py (float numbers in PyTorch and numpy).
//   float.f32: tools/make-new-voice-data.py --float: the numbers before the rounding to 8 bits; then the same comparison with them.
// It compares the sounds, the times, the closings of the folds, the picture (40 bands) and the 29 controls; then the samples of Node with
// those of Chromium.
import { readFileSync } from 'node:fs'
import { renderer } from './new-voice-render.mjs'
import { serve, launch, phone, counter } from './lib-page.mjs'

const [refs, floats] = process.argv.slice(2)
const R = JSON.parse(readFileSync(refs))
const { ok, end } = counter()
const most = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0)
const useFloats = (speaker) => {
  const b = readFileSync(floats)
  const all = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
  const walk = (o) => {
    if (!o || typeof o !== 'object' || ArrayBuffer.isView(o) || o instanceof Map) return
    if (o.from !== undefined && o.values) for (let i = 0; i < o.values.length; i++) o.values[i] = all[o.from + i]
    else Object.values(o).forEach(walk)
  }
  walk(speaker.mouth)
  walk(speaker.picture)
}
for (const kind of floats ? ['8 bit', 'float'] : ['8 bit']) {
  const { speaker, tracksOf } = await renderer('new')
  if (kind === 'float') useFloats(speaker)
  let [times, folds, picture, power, controls, n, m] = [0, 0, 0, 0, 0, 0, 0]
  let same = true
  for (const { text, ...r } of Object.values(R)) {
    const score = speaker.score(text)
    const said = score.sentences[0]
    same &&= said.phones.map((q) => q.p).join() === r.p.join() && said.closings.length === r.gci.length
    times = Math.max(times, most(said.phones.map((q) => q.t0), r.t0), most(said.phones.map((q) => q.t1), r.t1))
    folds = Math.max(folds, most(said.closings, r.gci))
    const [mouth] = tracksOf(score).mouths
    for (let i = 0; i < r.pic.length; i++) {
      const [seen, now] = [mouth.picture.at(i), mouth.smooth(i)]
      r.pic[i].forEach((v, j) => (picture += (seen[j] - v) ** 2, power += v * v, n++))
      r.raw[i].forEach((v, j) => (controls += (now[j] - v) ** 2, m++))
    }
  }
  const dB = 10 * Math.log10(picture / power)
  const c = Math.sqrt(controls / m)
  ok(same && times < 0.001 && folds < 0.001 && dB < -30 && c < 0.05, `${kind}: same sounds, times within ${(1e3 * times).toFixed(2)} ms, folds within ${(1e3 * folds).toFixed(2)} ms, ` +
    `picture ${dB.toFixed(1)} dB under the picture, controls ${c.toFixed(4)} (1 = their spread is about 1)`)
}

// Node and Chromium can have other versions of exp() and tanh(), so the last digits can differ.
const r = await renderer('new')
const site = serve()
const browser = await launch()
const p = await phone(browser, site.url + 'snapshots/new-voice-live/index.html')
const worst = [-Infinity, '']
for (const { text } of Object.values(R)) {
  const there = await p.evaluate(async (text) => {
    const { renderer } = await import('/geckopeach/tools/new-voice-render.mjs')
    window.r ||= await renderer('new')
    return Array.from(window.r.say(text).sound)
  }, text)
  const here = r.say(text).sound
  let [power, difference] = [0, 0]
  here.forEach((v, i) => (power += v * v, difference += (v - there[i]) ** 2))
  const dB = there.length === here.length ? 10 * Math.log10(difference / power + 1e-30) : 0
  if (dB > worst[0]) worst.splice(0, 2, dB, text)
}
ok(worst[0] < -60, `Chromium and Node, ${Object.keys(R).length} texts: the largest difference of the samples is ${worst[0].toFixed(0)} dB under the sound ("${worst[1]}")`)
await browser.close()
site.close()
end()
