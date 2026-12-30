// Our forms say texts, also with lengths that are wrong by a known size.
//   node say.mjs <forms.json { name: person }> <folder with new-voice-away.*, new-voice-readers.*> <texts.json { id: text }> <out folder> <part, e.g. 0/2> <form or form~change> ...
// change: strong, weak, before, after, last (all sounds of the last syllable of a phrase) and a factor: man8~strong1.2; chance0.2 = each length wrong by chance (SD of ln); equal = one length for all.
// plan (in place of <part>): no sound, only the times.   -> <out>/<name>/<id>.wav and .json: [{ p, t0, t1, w (word), s (syllable), r (role: 0 before the vowel, 1 vowel, 2 after it), st (stress), ac (strong), last, func, hz (vowels, plan only: the pitch) }]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { renderer, wav, tag } from '../../../tools/new-voice-render.mjs'
const { Sentence, randomFrom } = await import('../../../geckospeach.js' + tag)
const [forms, nets, texts, folder, part, ...names] = process.argv.slice(2)
const read = (f) => readFileSync(f), buf = (f) => { const b = read(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const F = JSON.parse(read(forms)), T = Object.entries(JSON.parse(read(texts)))
const r = await renderer('new')
r.speaker.addRhythm('away', read(`${nets}/new-voice-away.json`, 'utf8').toString(), buf(`${nets}/new-voice-away.bin`))
r.speaker.addReadings(read(`${nets}/new-voice-readers.json`).toString(), buf(`${nets}/new-voice-readers.bin`))
if (existsSync(`${nets}/new-voice-lengths.json`)) r.speaker.addLengths(read(`${nets}/new-voice-lengths.json`).toString(), buf(`${nets}/new-voice-lengths.bin`))
const proto = Object.getPrototypeOf(r.speaker.timers.own), usual = proto.lengthsOf
let change = null, seen = []
proto.lengthsOf = function (s, ...more) {
  const L = usual.call(this, s, ...more)
  seen.push(s)
  if (!change) return L
  const [, kind, size] = /^([a-z]+)([\d.]*)$/.exec(change), f = +size
  if (kind === 'equal') { const m = Math.exp(L.reduce((a, v) => a + Math.log(v), 0) / L.length); return L.map(() => m) }
  const random = randomFrom('wrong ' + s.words.map((w) => w.text).join(' ')), normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
  return L.map((v, i) => {
    const q = s.phones[i], y = s.syllables[q.syllable], stress = y.stress ?? 0
    const hit = { strong: q.role === 1 && y.accent, weak: q.role === 1 && !stress, before: q.role === 0, after: q.role === 2, last: y.last, chance: true }[kind]
    if (hit === undefined) throw new Error('change: ' + kind)
    return !hit ? v : kind === 'chance' ? Math.max(0.02, v * Math.exp(f * normal())) : v * f
  })
}
const [z, of] = part === 'plan' ? [0, 1] : part.split('/').map(Number)
for (const name of names) {
  const [form, how] = name.split('~')
  if (!F[form]) throw new Error('form: ' + form)
  mkdirSync(`${folder}/${name}`, { recursive: true })
  change = how
  for (const [i, [id, text]] of T.entries()) {
    if (i % of !== z || existsSync(`${folder}/${name}/${id}.json`)) continue
    seen = []
    let sound, score
    if (part === 'plan') { score = r.speaker.score(text, 1, 1, 'breath', F[form]); while (score.more()); } else ({ sound, score } = r.say(text, { folds: 'breath', person: F[form] }))
    let w0 = 0, y0 = 0
    const rows = seen.flatMap((s) => {
      const o = s.phones.map((q) => { const y = s.syllables[q.syllable]; return { w: w0 + q.word, s: y0 + q.syllable, r: y.vowel < 0 ? 0 : q.role, st: y.stress ?? 0, ac: +y.accent, last: +y.last, func: +!!s.words[q.word].func } })
      ;[w0, y0] = [w0 + s.words.length, y0 + s.syllables.length]
      return o
    })
    if (part === 'plan') { const y = score.sentences.flatMap((q) => q.points.map(([, v]) => v)); for (const q of rows) if (q.r === 1) { const a = y.slice(4 * q.s, 4 * q.s + 4); q.hz = +(100 * 2 ** (a.reduce((x, z) => x + z) / 48)).toFixed(1) } }
    if (rows.length !== score.segments.length) throw new Error('sounds: ' + id)
    if (sound) { for (const v of sound) if (!Number.isFinite(v)) throw new Error('not finite: ' + id); writeFileSync(`${folder}/${name}/${id}.wav`, wav(sound, 48000)) }
    writeFileSync(`${folder}/${name}/${id}.json`, JSON.stringify(score.segments.map(({ p, t0, t1 }, i) => ({ p, t0: +t0.toFixed(4), t1: +t1.toFixed(4), ...rows[i] }))))
  }
}
