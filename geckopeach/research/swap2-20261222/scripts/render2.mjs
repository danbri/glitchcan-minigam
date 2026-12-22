// Engine renders for the replacement test 2:  node render2.mjs <engine-root> <dir> <suffix> [conds]
// <engine-root>: a checkout with geckopeach/ (the present engine, or master 92546e23 with tools/swap-render.mjs added).
// B: recorded phone times and f0. Bt: recorded phone times, rule pitch. Ap: rule timing and pitch on the phrased text.
// Af: Ap with the recorded f0. Files: <dir>/<cond><suffix>/<id>.wav; rule phone times: <dir>/segs-A<suffix>.json.
// A sentence whose rule phones are not the recorded phones is written to <dir>/bad<suffix>.json and is left out.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
const [root, dir, suf = '', cs = 'B,Bt,Ap,Af'] = process.argv.slice(2)
const G = (p) => import(join(resolve(root), 'geckopeach', p))
const { planA, planB } = await G('tools/ceiling.mjs')
const { renderScore } = await G('src/engine.js')
const { VOICES } = await G('src/voices.js')
const { writeWav } = await G('tools/analysis.mjs')
const FS = 48000
const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8'))
const norm07 = (a) => { let pk = 1e-9; for (const v of a) pk = Math.max(pk, Math.abs(v)); return Float32Array.from(a, (v) => (v * 0.7) / pk) }
const pmap = (xs, ys) => (t) => {
  const n = xs.length
  if (t <= xs[0]) return ys[0] + t - xs[0]
  if (t >= xs[n - 1]) return ys[n - 1] + t - xs[n - 1]
  let i = 1
  while (xs[i] < t) i++
  return xs[i] - xs[i - 1] < 1e-9 ? ys[i] : ys[i - 1] + ((t - xs[i - 1]) / (xs[i] - xs[i - 1])) * (ys[i] - ys[i - 1])
}
const segs = {}, bad = []
const conds = cs.split(',')
for (const c of conds) mkdirSync(join(dir, c + suf), { recursive: true })
for (const ref of refs) {
  try {
    const put = (c, sc) => { if (conds.includes(c)) writeWav(join(dir, c + suf, ref.id + '.wav'), norm07(renderScore(sc, VOICES.man, FS)), FS) }
    const sc = planA({ text: ref.phrased })
    if (sc.segments.map((s) => s.p).join(' ') !== ref.phones.map((s) => s.p).join(' ')) throw new Error('phones')
    segs[ref.id] = sc.segments.map((s) => ({ p: s.p, t0: +s.t0.toFixed(4), t1: +s.t1.toFixed(4) }))
    put('B', planB(ref)); put('Bt', planB(ref, true)); put('Ap', sc)
    const map = pmap(ref.phones.flatMap((p) => [p.t0, p.t1]), sc.segments.flatMap((p) => [p.t0, p.t1]))
    const f0 = planB(ref).events.filter((e) => e.f0 !== undefined).map((e) => ({ t: Math.max(0, map(e.t)), pri: 0, f0: e.f0 }))
    const ev = sc.events.map((e) => { const o = { ...e }; delete o.f0; return o }).filter((o) => o.a || o.s || o.label).concat(f0)
    ev.sort((x, y) => x.t - y.t || x.pri - y.pri)
    put('Af', { ...sc, events: ev })
  } catch (e) { bad.push([ref.id, e.message.slice(0, 80)]) }
}
writeFileSync(join(dir, `segs-A${suf}.json`), JSON.stringify(segs)); writeFileSync(join(dir, `bad${suf}.json`), JSON.stringify(bad))
console.log(Object.keys(segs).length, 'sentences', bad.length, 'left out', JSON.stringify(bad))
