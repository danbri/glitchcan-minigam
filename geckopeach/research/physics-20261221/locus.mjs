// Locus equations in closed form: F2 when the constriction has opened to ~0.1 cm2, against F2 of the vowel, per place;
// and with the tongue body moved a share x towards a coronal body shape (/t d n s z/ raise and front the body).
import * as L from './lib.mjs'
import { PLACE } from '../../src/articulators.js'
const n = 43, V = L.VOW.filter((v) => v !== 'ER'), F = (st) => L.peaks(L.areasOf(st, n), { df: 10, fMax: 4500 }).map((p) => p.f)
const reg = (x, y) => { const mx = x.reduce((a, b) => a + b) / x.length, my = y.reduce((a, b) => a + b) / y.length; const b = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0); return [b, my - b * mx] }
const mix = (st, c, x) => { const o = { ...st }; for (const k of ['q0', 'q1', 'q2', 'q3']) o[k] = st[k] + x * (c[k] - st[k]); return o }
const deg = (st, c) => { let lo = 0.3, hi = 1.4; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, A = L.areasOf({ ...st, ...c(m) }, n); let a = 9; for (let j = 8; j < 41; j++) a = Math.min(a, A[j]); a > 0.1 ? (lo = m) : (hi = m) } return c(lo) }
const bod = L.stateOf(L.VT.groups.man.IH.p)
const f2v = V.map((v) => F(L.stateOf(L.VT.groups.man[v].p))[1])
console.log('vowel F2      ', V.map((v, i) => v + ' ' + L.r0(f2v[i])).join('  '))
const show = (name, fn) => { const f = V.map((v) => F(fn(L.stateOf(L.VT.groups.man[v].p)))), y = f.map((q) => q.find((z) => z > 650) ?? NaN), r = reg(f2v, y); console.log(name.padEnd(26), 'F2 at release', y.map(L.r0).join(' '), '| slope', r[0].toFixed(2), 'intercept', L.r0(r[1])) }
show('labial (lips 0.1 cm2)', (s) => ({ ...s, lipAp: Math.sqrt(0.1) }))
for (const x of [0, 0.25, 0.5, 0.75]) show('alveolar, body share ' + x, (s) => { const b = mix(s, bod, x); return { ...b, ...deg(b, (d) => ({ tipPlace: PLACE.alveolar, tipDeg: d })) } })
show('velar 0.63', (s) => ({ ...s, ...deg(s, (d) => ({ bodyPlace: PLACE.velar, bodyDeg: d })) }))
console.log('measured, CMU ARCTIC bdl (cvaudio.py, 8 ms after release): /b/ 0.77 + 268, /m/ 0.80 + 250, /d/ 0.53 + 886, /n/ 0.51 + 918, /g/ 0.84 + 606')
