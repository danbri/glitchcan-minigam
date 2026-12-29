// result.json of one leg of sound.sh (contract: ../README.md).   node result.mjs <out>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const out = process.argv[2], json = (f) => (existsSync(`${out}/${f}`) ? JSON.parse(readFileSync(`${out}/${f}`)) : null)
const t = json('train.json'), m = json('measure.json') ?? {}, notes = []
const last = [...t.hist].reverse().find((h) => h.V), mean = (names, k) => +(names.reduce((s, n) => s + last.V[n][k], 0) / names.length).toFixed(4)
const four = ['bdl', 'rms', 'slt', 'clb'], measures = {}
if (last) Object.assign(measures, { heldout_spectral: mean(four, 0), heldout_hubert: mean(four, 1), heldout_spectral_ten: mean(Object.keys(last.V), 0) })
Object.assign(measures, m, t.measures ?? {})
const right = [...t.hist].reverse().find((h) => h.right)?.right
if (right) measures.discriminators_right = +(right.reduce((a, b) => a + b, 0) / right.length).toFixed(3)
measures.steps_per_hour = Math.round((t.steps_leg / Math.max(1, t.seconds_leg)) * 3600)
if (!existsSync(out + '/clips/t1.mp3')) notes.push('no clips in this leg')
if (t.slow) notes.push('the rate of the discriminators was lowered one time')
if (t.back) notes.push('the training went back one time because the loss was not finite')
if (t.ears) Object.assign(measures, { judges_right_heldout: t.ears.mean, judges_pairs_heldout: +(t.ears.pair.reduce((a, b) => a + b, 0) / t.ears.pair.length).toFixed(3), judges_push: +(t.push * (t.lam ? 1 : 0)).toFixed(3) })
if (t.lam) measures.discriminator_weight = +t.lam.toFixed(4)
if (t.bad) notes.push(`${t.bad} steps were not used because a value was not finite`)
for (const k in measures) if (!Number.isFinite(measures[k])) measures[k] = null
writeFileSync(out + '/result.json', JSON.stringify({ kind: 'sound', arm: t.arm, seed: t.seed, leg: t.leg, step: t.step, hours: t.hours, measures, stopped: t.stopped, notes: notes.join('; ') }, null, 1))
console.log(readFileSync(out + '/result.json', 'utf8'))
