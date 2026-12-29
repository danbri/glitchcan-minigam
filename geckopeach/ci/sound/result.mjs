// result.json of one leg of sound.sh (contract: ../README.md).   node result.mjs <out>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const out = process.argv[2], json = (f) => (existsSync(`${out}/${f}`) ? JSON.parse(readFileSync(`${out}/${f}`)) : null)
const t = json('train.json'), m = json('measure.json') ?? {}, notes = []
const last = [...t.hist].reverse().find((h) => h.V), marks = []
// Mean over persons. A missing value is not 0: then there is no mean (a mean of fewer persons cannot be compared), and the leg gets a mark.
const mean = (names, k, set = last.V) => (names.every((n) => Number.isFinite(set[n]?.[k])) ? +(names.reduce((s, n) => s + set[n][k], 0) / names.length).toFixed(4) : null)
const four = ['bdl', 'rms', 'slt', 'clb'], measures = {}
if (last) Object.assign(measures, { heldout_spectral: mean(four, 0), heldout_hubert: mean(four, 1), heldout_spectral_ten: mean(Object.keys(last.V), 0) })
// The same loss on 20 training sentences, also without dropout. Difference = held out minus training: it shows learning by heart. At step 0 it is not zero, because the sentences are not equally difficult.
const look = [...t.hist].reverse().find((h) => h.T), start = t.hist.find((h) => h.T && h.V)
const gap = (h, names) => { const [a, b] = [mean(names, 0, h.V), mean(names, 0, h.T)]; return a === null || b === null ? null : +(a - b).toFixed(4) }
let persons
if (look?.V) {
  const ten = Object.keys(look.T)
  Object.assign(measures, { training_spectral: mean(four, 0, look.T), training_hubert: mean(four, 1, look.T), training_spectral_ten: mean(ten, 0, look.T), heldout_minus_training: gap(look, four), heldout_minus_training_ten: gap(look, ten), heldout_minus_training_ten_first: start ? gap(start, ten) : null })
  persons = Object.fromEntries(ten.map((n) => [n, { heldout: look.V[n], training: look.T[n], heldout_first: start?.V[n], training_first: start?.T[n] }]))
}
if (t.miss) { measures.crops_not_finite = t.miss; notes.push(`${t.miss} crops of the tests were left out because a value was not finite`) }
Object.assign(measures, m, t.measures ?? {})
const right = [...t.hist].reverse().find((h) => h.right)?.right
if (right) measures.discriminators_right = +(right.reduce((a, b) => a + b, 0) / right.length).toFixed(3)
measures.steps_per_hour = Math.round((t.steps_leg / Math.max(1, t.seconds_leg)) * 3600)
if (!existsSync(out + '/clips/t1.mp3') && !existsSync(out + '/heard/clips.json')) notes.push('no clips in this leg')
if (t.slow) notes.push('the rate of the discriminators was lowered one time')
if (t.back) notes.push('the training went back one time because the loss was not finite')
if (t.ears) Object.assign(measures, { judges_right_heldout: t.ears.mean, judges_pairs_heldout: +(t.ears.pair.reduce((a, b) => a + b, 0) / t.ears.pair.length).toFixed(3), judges_push: +(t.push * (t.lam ? 1 : 0)).toFixed(3) })
if (t.lam) measures.discriminator_weight = +t.lam.toFixed(4)
if (t.bad) notes.push(`${t.bad} steps were not used because a value was not finite`)
for (const k in measures) if (!Number.isFinite(measures[k])) { measures[k] = null; marks.push('value missing') }
if (m.bdl_sentences_missing) marks.push('value missing')
if (t.arm === 'hear') notes.push('Not text to speech: this network hears the recording')
writeFileSync(out + '/result.json', JSON.stringify({ kind: 'sound', arm: t.arm, seed: t.seed, leg: t.leg, step: t.step, hours: t.hours, measures, persons, marks: [...new Set(marks)], stopped: t.stopped, notes: notes.join('; ') }, null, 1))
console.log(readFileSync(out + '/result.json', 'utf8'))
