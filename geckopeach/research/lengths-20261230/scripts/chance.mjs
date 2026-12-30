// Do two persons make the same choices for the same text? r of the chance values (style of the sentence; length of each word) of two forms over texts.
//   node chance.mjs <nets> <texts.json> <form> <form> ...   (pairs)
import { readFileSync } from 'node:fs'
import { renderer } from '../../../tools/new-voice-render.mjs'
const [nets, texts, ...N] = process.argv.slice(2), F = JSON.parse(readFileSync(new URL('forms.json', import.meta.url))), T = Object.values(JSON.parse(readFileSync(texts))).slice(0, 100)
const r = await renderer('new')
for (const [f, add] of [['away', (...a) => r.speaker.addRhythm('away', ...a)], ['readers', (...a) => r.speaker.addReadings(...a)], ['lengths', (...a) => r.speaker.addLengths(...a)]]) add(readFileSync(`${nets}/new-voice-${f}.json`, 'utf8'), readFileSync(`${nets}/new-voice-${f}.bin`).buffer.slice(0))
const seen = (n) => T.map((t) => { const s = r.speaker.score(t, 1, 1, 'breath', F[n]); while (s.more()); return s.sentences.map((q) => [...q.style ?? s.style ?? []]) })
const corr = (a, b) => { const m = (v) => v.reduce((x, y) => x + y, 0) / v.length, [p, q] = [m(a), m(b)]; let x = 0, y = 0, z = 0; a.forEach((v, i) => { x += (v - p) * (b[i] - q); y += (v - p) ** 2; z += (b[i] - q) ** 2 }); return x / Math.sqrt(y * z) }
for (let i = 0; i < N.length; i += 2) { const [a, b] = [seen(N[i]), seen(N[i + 1])]; console.log(N[i], N[i + 1], 'values', a.flat(2).length, 'r', corr(a.flat(2), b.flat(2)).toFixed(3)) }
