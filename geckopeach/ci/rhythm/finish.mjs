// result.json and the state of a training leg.   node finish.mjs <out> <old state> <measure.json> <rows/set.json> <train.log> <arm> <michael|heart|bella|emma> <minutes used>
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const [out, old, mf, sf, log, arm, who, used] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(f, 'utf8')), M = read(mf), S = read(sf), T = JSON.parse(readFileSync(log, 'utf8').trim().split('\n').at(-1))
const past = existsSync(old + '/history.json') ? read(old + '/history.json') : [], me = M.new, man = M.man, pct = (a, b) => +(100 * (a / b - 1)).toFixed(1), k = me.kokoro, m = {}
m.length_error = k.length; m.pitch_error = k.pitch; m.level_error = k.level; m.pauses_right = k.pauses
m.length_vs_today_pct = pct(k.length, man.kokoro.length); m.pitch_vs_today_pct = pct(k.pitch, man.kokoro.pitch)
for (const s of ['bdl', 'rms']) for (const q of ['length', 'pitch']) m[`guard_${s}_${q}_pct`] = pct(me[s][q], man[s][q])
m.movement_length = k.spread_length; m.movement_pitch = k.spread_pitch; m.movement_length_today = man.kokoro.spread_length; m.movement_pitch_today = man.kokoro.spread_pitch
Object.assign(m, { sentences: S.texts, hours_of_speech: S.hours, held_out_sentences: M.texts.kokoro, bytes: T.bytes })
const useful = m.length_vs_today_pct <= -20 && m.pitch_vs_today_pct <= -20, guard = ['bdl', 'rms'].every((s) => m[`guard_${s}_length_pct`] <= 10 && m[`guard_${s}_pitch_pct`] <= 10), flat = k.spread_length < 0.85 || k.spread_pitch < 0.85, marks = []
if (!guard && who === 'michael') marks.push('guard worse')
if (flat) marks.push('flat')
// The rule for the end, fixed before the first leg: the labels did not grow, and in two legs one after the other neither the length nor the pitch error became more than 0.5 % smaller.
const h = [...past, { sentences: S.texts, length: k.length, pitch: k.pitch, hours: +(+used / 60).toFixed(2) }], small = (a, b) => a.sentences >= b.sentences * 0.999 && b.length > a.length * 0.995 && b.pitch > a.pitch * 0.995, n = h.length
const stopped = n > 2 && small(h[n - 2], h[n - 1]) && small(h[n - 3], h[n - 2]) ? 'done: two parts without progress on all labels' : ''
writeFileSync(out + '/state/history.json', JSON.stringify(h)); writeFileSync(out + '/measure.json', JSON.stringify(M))
const notes = `Rhythm of Kokoro in small networks (${arm}), sound of ${who === 'michael' ? 'man 3' : `woman 2, rhythm of the woman ${who}`}. Against Kokoro on ${M.texts.kokoro} sentences that it did not learn: length error ${m.length_vs_today_pct} %, pitch error ${m.pitch_vs_today_pct} % compared with the rhythm of the homepage. Rule "useful": ${useful ? 'yes' : 'no'}. ${who === 'michael' ? `Rule "not further from two human readers": ${guard ? 'yes' : 'no'}. ` : ''}Movement of the pitch ${Math.round(100 * k.spread_pitch)} %, of the lengths ${Math.round(100 * k.spread_length)} % of Kokoro's. ${S.texts} sentences.${arm[0] === 'g' ? ' Networks that hear the whole sentence: they need src/prosody.js of wip/geckospeach-ci.' : ''}`
writeFileSync(out + '/result.json', JSON.stringify({ step: n, hours: +h.reduce((a, x) => a + x.hours, 0).toFixed(2), measures: m, marks, stopped, notes }, null, 1)); console.log(notes)
