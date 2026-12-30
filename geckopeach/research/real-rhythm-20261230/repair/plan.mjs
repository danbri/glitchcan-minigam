// The plan of forms for texts, no sound: times, pauses, pitch.   node plan.mjs <forms.json> <data folder with new-voice-away.*, new-voice-readers.*> <texts.json {id: text}> <out.json> <forms ...>
// { form: { id: [ sentence: { p, t0, t1 (lists), word, pauses (s after each word), ends (mark after each word), y (four semitone values over 100 Hz for each syllable, without the pitch of the person), vowel, accent, func } ] } }
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { NewSpeaker } from '../../../new-voice.js'
import { Sentence } from '../../../geckospeach.js?v=20261230rhythm'
const [forms, data, texts, out, ...names] = process.argv.slice(2), D = new URL('../../../data/', import.meta.url), text = (f) => readFileSync(f, 'utf8'), bin = (f) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const speaker = new NewSpeaker(text(new URL('new-voice.json', D)), bin(new URL('new-voice.bin', D)), text(new URL('words.txt', D)))
speaker.addRhythm('away', text(data + '/new-voice-away.json'), bin(data + '/new-voice-away.bin'))
if (existsSync(data + '/new-voice-readers.json')) speaker.addReadings(text(data + '/new-voice-readers.json'), bin(data + '/new-voice-readers.bin'))
const F = JSON.parse(text(forms)), T = JSON.parse(text(texts)), O = {}, r = (v) => +v.toFixed(3)
for (const n of names) {
  O[n] = {}
  for (const [id, t] of Object.entries(T)) {
    const score = speaker.score(t, 1, 1, 'breath', F[n])
    while (score.more());
    O[n][id] = score.sentences.map((q) => {
      const words = q.phrases.flatMap((p) => p.words.map((w, i) => ({ ...w, end: i === p.words.length - 1 ? p.end : '' }))), s = new Sentence(words, q.pauses), P = q.phones
      const gap = words.map((_, k) => { const i = s.phones.findLastIndex((x) => x.word === k); return P[i + 1] && q.pauses[k] ? r(P[i + 1].t0 - P[i].t1) : 0 })
      return { p: P.map((x) => x.p), t0: P.map((x) => r(x.t0)), t1: P.map((x) => r(x.t1)), word: s.phones.map((x) => x.word), pauses: gap, ends: words.map((w) => w.end), words: words.map((w) => w.text), func: words.map((w) => +!!w.func), y: s.syllables.map((_, k) => q.points.slice(4 * k, 4 * k + 4).map((v) => r(v[1] - q.shift))), accent: s.syllables.map((y) => y.accent), sword: s.syllables.map((y) => y.word), style: q.style }
    })
  }
}
writeFileSync(out, JSON.stringify(O))
