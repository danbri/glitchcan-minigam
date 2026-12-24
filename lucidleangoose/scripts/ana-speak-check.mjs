// Lips and jaw of Ana against the voice: the true tracks of geckopeach/, the true Face and Reflexes, no browser. Rules and limits: docs/ana-speaks-20261224.md (its ten sentences are the test).
//   node scripts/ana-speak-check.mjs                    the ten sentences, 4 starts of the picture clock
//   node scripts/ana-speak-check.mjs --own              ten other sentences: change the rules with these, not with the test
//   node scripts/ana-speak-check.mjs --mood Smile       with another mood of her face
//   node scripts/ana-speak-check.mjs --text "Mama."     one text, with a line for each picture that the face makes
import { readFileSync } from 'node:fs'
import { Face, unpack } from '../docs/studies/faces/face.js'
import { Reflexes } from '../docs/studies/faces/drive.js'
import { RESTING, STARTS } from '../docs/studies/faces/expressions.js'
import { READY, moodOf, mouthOf } from '../src/engine/ana/speech-mouth.js'
import { ANA_FACE } from './layers/ana-face.mjs'
import { Geckospeach, Speaker, Tracks } from '../../geckopeach/geckospeach.js'

const arg = (name) => { const i = process.argv.indexOf('--' + name); return i < 0 ? null : process.argv[i + 1] ?? true }
const read = (f) => readFileSync(new URL('../../' + f, import.meta.url)), buffer = (f) => { const b = read(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const OWN = `Peter bought a big box of pepper from a farmer by the bridge.
Some people climb the mountain in the month of April.
Bring my brother a lamp and a blanket before bedtime.
Papa keeps a map of the moon above the piano.
The problem began when the pump broke in the basement.
Remember to buy ham, bananas and a small pumpkin.
The blue blanket lay on a black table in the club above the bar.
The poison in the pot was oily, and the soup of the pupils was poor.
A cab about ten metres from the pump stopped, and Abe became pale.
The chips, the cups and the lamps were impossible to keep.`.split('\n')
const one = arg('text'), mood = arg('mood'), TEN = read('docs/ana-speaks-20261224.md').toString().split('\n').filter((l) => /^\d+\. /.test(l)).slice(0, 10).map((l) => l.replace(/^\d+\. /, ''))
const texts = one ? [one] : arg('own') ? OWN : TEN, G = 'geckopeach/data/', SEEN = ['lipAp', 'lipLen', 'tipDeg', 'bodyDeg', 'velum'], NEAR = 0.35, LATE = 0.011
const speaker = new Speaker(read(G + 'man3.json').toString(), buffer(G + 'man3.bin'), read(G + 'words.txt').toString()), faces = 'lucidleangoose/docs/studies/faces/', common = unpack(buffer(faces + 'face.bin')), ana = buffer(faces + 'ana.bin')

const sum = { closings: 0, touched: 0, close: [], open: [], jaw: 0, vowels: 0, wide: 0, least: 99, ms: 0, pictures: 0 }, notes = []
for (const text of texts) {
  const score = speaker.score(text, 1.3, 0.8), tracks = new Tracks(speaker, score, 48000), seen = SEEN.map((n) => ({ row: tracks.names.indexOf(n), values: new Float32Array(score.steps) }))
  for (let p; (p = tracks.next(10)); ) for (const { row, values } of seen) values.set(p.rows.subarray(row * p.count, (row + 1) * p.count), p.from)
  // The voice as the page has it, without a sound: its clock is set by hand.
  const voice = Object.assign(Object.create(Geckospeach.prototype), { ctx: { currentTime: 0 }, heardLast: { start: 0, score, seen, stops: tracks.stops } }), at = (s) => voice.mouth(s)
  for (let phase = 0; phase < (one ? 1 : 4); phase++) {
    const face = Object.assign(new Face(common, unpack(ana), ANA_FACE), { openLook: true }), reflex = new Reflexes(face, 33); reflex.resting = RESTING.Ana
    const gaps = () => face.pair.slice(6, 13).map(([u, l]) => (face.pos[3 * u + 1] - face.pos[3 * l + 1]) * 1000), pictures = []; let owed = 0, last = null
    for (let i = -30; (i + phase / 4) / 60 < score.duration + 0.3; i++) {
      const t = (i + phase / 4) / 60; voice.ctx.currentTime = t + LATE
      const began = performance.now(), m = t < 0 ? READY : mouthOf(at); sum.ms += performance.now() - began; sum.pictures++; reflex.signal.mouth = m; if (mood) reflex.extra = moodOf(STARTS[mood], m); owed += 1 / 60
      if (owed >= 1 / 32) { // as docs/studies/faces/body.js moves the face
        const h = owed, n = Math.ceil(h * 60); owed = 0; for (let k = 0; k < n; k++) { reflex.step(h / n); face.step(h / n) } face.pose()
        if (last !== null && t > 0 && m) sum.jaw = Math.max(sum.jaw, Math.abs(face.jaw.open - last) / h); last = face.jaw.open
        if (one) { const g = gaps(); console.log(t.toFixed(2), (at(0)?.label || '-').padEnd(3), 'jaw', face.jaw.open.toFixed(3), 'gap', Math.min(...g).toFixed(1), Math.max(...g).toFixed(1), 'mm', m ? `shut ${m.shut.toFixed(2)} open ${m.open.toFixed(2)} round ${m.round.toFixed(2)}` : 'free') }
      }
      const g = gaps(); pictures.push({ t, least: Math.min(...g), most: Math.max(...g) })
    }
    score.segments.forEach((s, i) => {
      const before = score.segments[i - 1], after = score.segments[i + 1], where = `${s.p} in "${text.slice(0, 22)}" at ${s.t0.toFixed(2)} s`
      if (s.strong && /^(AA|AE|AO|AW|AY)$/.test(s.p)) { const g = Math.max(...pictures.filter((p) => p.t >= s.t0 && p.t <= s.t1).map((p) => p.least)); sum.vowels++; sum.least = Math.min(sum.least, g); if (g >= 3) sum.wide++; else notes.push(`${where}: only ${g.toFixed(1)} mm open`) }
      if (!/^[PBM]$/.test(s.p)) return
      const stop = tracks.stops.find((q) => q.from >= s.t0 - 1e-6 && q.from < s.t1), low = Math.min(...seen[0].values.subarray(Math.round(s.t0 * 100), Math.round(s.t1 * 100) + 1)); if (!stop && low >= 0.15) return
      const opens = stop && s.p !== 'M' ? stop.open : s.t1, part = pictures.filter((p) => p.t >= s.t0 - 0.04 && p.t <= opens + 0.04), best = part.reduce((a, b) => (b.most < a.most ? b : a)); sum.closings++
      if (best.most >= NEAR) return notes.push(`${where}: does not touch, ${best.most.toFixed(2)} mm`)
      sum.touched++; let a = pictures.indexOf(best), b = a; while (pictures[a - 1]?.most < NEAR) a--; while (pictures[b + 1]?.most < NEAR) b++
      const time = (list, picture, sound, what) => { const ms = (picture.t - sound) * 1000; list.push(ms); if (Math.abs(ms) >= 40) notes.push(`${where}: ${what} ${ms.toFixed(0)} ms (before it ${before?.p} ${before ? ((before.t1 - before.t0) * 1000).toFixed(0) : ''} ms, after it ${after?.p} ${after ? ((after.t1 - after.t0) * 1000).toFixed(0) : ''} ms)`) }
      if (before && s.t0 - before.t1 < 0.03 && !/^[PBM]$/.test(before.p)) time(sum.close, pictures[a], s.t0, 'closing')
      if (after && after.t0 - s.t1 < 0.03 && !/^[PBM]$/.test(after.p) && pictures[b + 1]) time(sum.open, pictures[b + 1], opens, 'opening')
    })
  }
}
const times = (list) => { const v = [...list].sort((a, b) => a - b), at = (q) => v[Math.min(v.length - 1, Math.floor(q * v.length))].toFixed(0); return v.length ? `${v.filter((x) => Math.abs(x) < 40).length} of ${v.length} under 40 ms; least ${at(0)}, 5 % ${at(0.05)}, middle ${at(0.5)}, 95 % ${at(0.95)}, most ${at(1)} ms` : 'none' }
console.log([...new Set(notes)].join('\n'))
console.log(`(a)  the lips touch in ${sum.touched} of ${sum.closings} closings\n(a2) ${sum.wide} of ${sum.vowels} strong open vowels have 3 mm or more, least ${sum.least.toFixed(1)} mm\n(b)  closing: ${times(sum.close)}\n     opening: ${times(sum.open)}\n(c)  fastest jaw ${sum.jaw.toFixed(2)} rad/s\n     the rules alone: ${(sum.ms / sum.pictures).toFixed(3)} ms for each picture`)
