// CPU time of the audio loop, this checkout against another one (master).   node cpu.mjs <other repo root> [settings.json name] [rounds]
// One score, rendered in turn by both engines in one process; the median ratio over the rounds. The plan is timed apart.
import { readFileSync } from 'node:fs'
import { apply } from '../../lessrobotic-20261222/scripts/apply.mjs'
const [other, file, name, rounds = '15'] = process.argv.slice(2)
const roots = [other, new URL('../../../..', import.meta.url).pathname]
const T = 'We were away a year ago, and the first yellow lorry met by the lake will take a load of timber to the town.'
const M = []
for (const r of roots) {
  const [a, b, c, d, e] = await Promise.all(['tools/render.mjs', 'src/g2p.js', 'src/planner.js', 'src/engine.js', 'src/voices.js'].map((f) => import(`${r}/geckopeach/${f}`)))
  M.push({ vt: a.vowelTable, g: b, p: c, e: d, V: e.VOICES.man, vf: e.vowelsFor })
}
if (file && file !== '-') apply(M[1].V, JSON.parse(readFileSync(file, 'utf8'))[name])
const X = M.map((m) => { const w = m.vf(m.vt, m.V); return { ...m, w, sc: m.p.plan(m.g.textToPhrases(T), m.V, w) } })
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1]
const cpu = (f) => { const t = process.cpuUsage(); f(); const u = process.cpuUsage(t); return (u.user + u.system) / 1000 }
const R = [], P = [[], []], A = [[], []]
for (let i = 0; i < +rounds + 2; i++) {
  const o = i % 2 ? [0, 1] : [1, 0]
  const c = []
  for (const k of o) c[k] = cpu(() => X[k].e.renderScore(X[k].sc, X[k].V, 48000, 7))
  for (const k of o) { const q = cpu(() => X[k].p.plan(X[k].g.textToPhrases(T), X[k].V, X[k].w)); if (i > 1) P[k].push(q) }
  if (i > 1) R.push(c[1] / c[0]), A[0].push(c[0]), A[1].push(c[1])
}
console.log(`${name || 'live'}: audio ${X[1].sc.duration.toFixed(2)} s; render CPU master ${med(A[0]).toFixed(0)} ms, here ${med(A[1]).toFixed(0)} ms, median ratio ${med(R).toFixed(3)} (quartiles ${R[R.length >> 2].toFixed(3)} to ${R[(3 * R.length) >> 2].toFixed(3)}); plan ${med(P[0]).toFixed(1)} -> ${med(P[1]).toFixed(1)} ms`)
