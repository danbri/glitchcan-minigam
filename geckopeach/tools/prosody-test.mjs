// Test of src/prosody.js: the networks against the values of the Python training, and the form of the result for new texts.   node geckopeach/tools/prosody-test.mjs [women]
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../src/g2p.js'
import { Prosody, wordsOf, VOICED, kindsOf } from '../src/prosody.js'
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
loadLexicon(rd('../data/cmudict.txt'))
const WHO = process.argv[2] || 'man', Q = JSON.parse(rd(`../data/prosody-${WHO}.json`)), T = JSON.parse(rd(WHO === 'man' ? '../research/natural-20261222/pros/data/prosody-man-test.json' : '../research/natural-20261222/g4women/prosody-women-test.json')), P = new Prosody(Q)
let bad = 0
const ok = (c, s) => { console.log(c ? 'ok  ' : 'FAIL', s); if (!c) bad++ }
for (const [k, { x, y }] of Object.entries(T)) {
  let e = 0
  x.forEach((r, i) => P[k].run(r).forEach((v, j) => { e = Math.max(e, Math.abs(v - y[i][j])) }))
  ok(e < 1e-4, `network ${k}: ${x.length} rows, largest difference from Python ${e.toExponential(1)}`)
}
// the kinds of the stretches, and the ends of questions over many seeds against the numbers of real speakers (research/natural-20261222/melody/README.md)
const kinds = { 'You are coming, aren\'t you?': ', tag', 'Do you want tea, or coffee?': 'yn wh', 'You saw him?': 'say', 'When it rained, did you go out?': ', yn', 'To whom did you speak?': 'wh', 'We need apples, onions, butter and rice.': 'list list .', 'It is late.': '.', 'Well, is it raining?': ', yn' }
for (const [t, k] of Object.entries(kinds)) { const g = kindsOf(wordsOf(textToPhrases(t))).join(' '); ok(g === k, `"${t}" ${g}`) }
if (P.melody) {
  const ends = (texts) => texts.flatMap((t) => Array.from({ length: 40 }, (_, seed) => { const k = P.one(wordsOf(textToPhrases(t)), { seed }).knots; return k[k.length - 1][1] - 3 * Q.melody.med })), up = (v) => v.filter((x) => x > 1.5).length / v.length, sd = (v) => { const m = v.reduce((a, b) => a + b) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) }
  const y = ends(['Is there any milk left?', 'Did the parcel come this morning?', 'Can we eat outside tonight?', 'Is it raining?']), s = ends(['There is some milk in the fridge.', 'The parcel came early this morning.'])
  // a decision, not the shares of real speakers (72 % end high, SD 3.5 semitones): the page uses only the two ends that rise (join2chk/README.md, 2026-12-24)
  ok(up(y) > 0.95, `yes/no questions: ${(100 * up(y)).toFixed(0)} % end high (real speakers 72 %, the page only rises), SD of the end ${sd(y).toFixed(1)} semitones (3.5)`)
  ok(up(s) < 0.05, `statements: ${(100 * up(s)).toFixed(0)} % end high`)
}
const texts = ['The harbour lights went out one by one.', 'Did you see the green boat, or was it gone?', 'No.', 'It is late. We should go home now, before the rain comes!']
for (const text of texts) {
  const w = wordsOf(textToPhrases(text)), t0 = performance.now(), a = P.say(w), ms = performance.now() - t0, b = P.say(w), c = P.say(w, { seed: 1 }), n = w.reduce((s, q) => s + q.phones.length, 0)
  const mono = (v) => v.every((q, i) => !i || q > v[i - 1]), f = []
  for (let i = 1; i < a.pulses.length; i++) { const t = a.pulses[i - 1]; if (a.phones.some((p) => VOICED.has(p.p) && t >= p.t0 && t < p.t1)) f.push(1 / (a.pulses[i] - t)) }
  ok(a.phones.length === n && a.phones.every((p) => p.t1 - p.t0 > 0.015 && p.t1 - p.t0 < 0.6) && mono(a.phones.map((p) => p.t0)) && mono(a.pulses) && Math.min(...f) > 50 && Math.max(...f) < 260, `"${text}" ${a.dur.toFixed(2)} s, pitch ${Math.min(...f).toFixed(0)} to ${Math.max(...f).toFixed(0)} Hz, ${ms.toFixed(0)} ms of work`)
  ok(JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a.pulses) !== JSON.stringify(c.pulses), '   the same text gives the same speech; another seed gives another reading')
}
process.exit(bad ? 1 : 0)
