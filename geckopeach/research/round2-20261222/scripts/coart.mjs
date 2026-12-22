// VOWEL_KNOBS co*: vowel formants in the tract next to each place of articulation.   node coart.mjs
// For each knob at 0, 0.3 and 0.6 and two rates (0.8 slow, 1.35 fast): F1 and F2 at 20, 50 and 80 % of the vowel, mean over the words.
// change: mean absolute change against 0, at 20, 50 and 80 % of the vowel, in %.
import { setKnobs, score, track, at, mean } from './probe.mjs'
const W = { coLab: 'bob pup babe bib', coAlv: 'dud toot dad sod', coVel: 'cook gag cake kick', coPal: 'judge shush jazz chess', coL: 'lull loll lily lad', coR: 'rub red rack rid', coW: 'wet wag wit one', coY: 'yak yet young yell' }
const run = (word, rate, knobs) => {
  const undo = setKnobs('man', knobs)
  const sc = score(`Say ${word} again.`, 'man', { rate })
  const tr = track(sc)
  undo()
  const s = sc.segments.find((x) => x.word === word && /^[AEIOU]/.test(x.p))
  return { ms: 1000 * (s.t1 - s.t0), f: [0.2, 0.5, 0.8].map((u) => at(tr, s, u)) }
}
for (const [k, words] of Object.entries(W)) for (const rate of [0.8, 1.35]) {
  const L = words.split(' ')
  const X = [0, 0.3, 0.6].map((v) => L.map((w) => run(w, rate, { ['VOWEL_KNOBS.' + k]: v, ...(k === 'coLab' ? { 'VOWEL_KNOBS.coLips': 1 } : {}) })))
  const all = L.map((w) => run(w, rate, { ['VOWEL_KNOBS.' + k]: 0.6 }).ms)
  const cell = (x, u, j) => mean(x.map((r) => r.f[u][j])).toFixed(0)
  const ch = (x, u, j) => (100 * mean(x.map((r, i) => Math.abs(Math.log(r.f[u][j] / X[0][i].f[u][j]))))).toFixed(1)
  console.log(`${k.padEnd(6)} rate ${rate} vowels ${mean(all).toFixed(0)} ms | ` + [0, 0.3, 0.6].map((v, i) => `${v}: F1 ${[0, 1, 2].map((u) => cell(X[i], u, 0)).join('/')} F2 ${[0, 1, 2].map((u) => cell(X[i], u, 1)).join('/')}` + (i ? ` change F1 ${[0, 1, 2].map((u) => ch(X[i], u, 0)).join('/')} F2 ${[0, 1, 2].map((u) => ch(X[i], u, 1)).join('/')} %` : '')).join(' | '))
}
