import { readFileSync } from 'node:fs'
import { renderer } from './eng8/tools/new-voice-render.mjs'
const K = new URL('.', import.meta.url).pathname, buf = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const r = await renderer('new'), D = K + 'eng8/data/'; r.speaker.addRhythm('away', readFileSync(D + 'new-voice-away.json', 'utf8'), buf(D + 'new-voice-away.bin')); r.speaker.addReadings(readFileSync(D + 'new-voice-readers.json', 'utf8'), buf(D + 'new-voice-readers.bin'))
const T = Object.entries(JSON.parse(readFileSync('/home/user/wt-rhythm2chk/geckopeach/research/real-rhythm-20261230/check/texts.json'))).filter(([i]) => /^(g|m|p|qy)/.test(i))
for (const person of process.argv.slice(2)) {
  let hi = [], low = [], peak = 0
  for (const [id, t] of T) {
    const { sound, score } = r.say(t, { folds: 'breath', person }); for (const v of sound) peak = Math.max(peak, Math.abs(v))
    const S = score.segments.filter((q) => q.p !== '_'), e = S.map((q) => { let s = 0, n = 0; for (let i = Math.floor(q.t0 * 48000); i < q.t1 * 48000; i++) { s += sound[i] ** 2; n++ } return 10 * Math.log10(s / n + 1e-9) }), top = [...e].sort((a, b) => a - b)[Math.floor(0.9 * e.length)]
    S.forEach((q, i) => /^[AEIOU]/.test(q.p) && hi.push([+(e[i] - top).toFixed(1), id, q.p, q.t0]))
  }
  hi.sort((a, b) => b[0] - a[0]); console.log(person, 'vowels', hi.length, 'over 7 dB', hi.filter((x) => x[0] > 7).length, 'over 5', hi.filter((x) => x[0] > 5).length, 'highest', JSON.stringify(hi.slice(0, 3)), 'peak', peak.toFixed(2))
}
