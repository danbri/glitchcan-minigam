// Test of src/prosody.js: the networks against the values of the Python training, and the form of the result for new texts.   node geckopeach/tools/prosody-test.mjs
import { readFileSync } from 'node:fs'
import { loadLexicon, textToPhrases } from '../src/g2p.js'
import { Prosody, wordsOf, VOICED } from '../src/prosody.js'
const rd = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
loadLexicon(rd('../data/cmudict.txt'))
const Q = JSON.parse(rd('../data/prosody-man.json')), T = JSON.parse(rd('../research/natural-20261222/pros/data/prosody-man-test.json')), P = new Prosody(Q)
let bad = 0
const ok = (c, s) => { console.log(c ? 'ok  ' : 'FAIL', s); if (!c) bad++ }
for (const [k, { x, y }] of Object.entries(T)) {
  let e = 0
  x.forEach((r, i) => P[k].run(r).forEach((v, j) => { e = Math.max(e, Math.abs(v - y[i][j])) }))
  ok(e < 1e-4, `network ${k}: ${x.length} rows, largest difference from Python ${e.toExponential(1)}`)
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
