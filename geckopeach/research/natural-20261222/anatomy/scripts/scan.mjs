import { Folds, FOLDS } from './folds.mjs'
import { makeRng } from '../../../../src/tract-core.js'
const fs = 48000, quiet = { twitch: 0, drift: 0, pRip: 0, gRip: 0, noise: 0, servo: 0 }
export function run(o, p, x0, s = 1) { const F = new Folds(fs, makeRng(3), { ...quiet, ...o }); F.log = []; const tb = new Float64Array(96); let ti = 0, Uh = 0, Uo = 0, lk = Math.exp(-2 * Math.PI * 15 / fs); let mx = 0, mn = 0, op = 0, um = 0, ul = 1e9, on = 0
  for (let i = 0; i < fs * 0.5; i++) { const Ae = 0.8, pb = -0.92 * tb[ti], d = F.step(FOLDS.f00 * s, p * 981, 0, x0, pb, Ae, true); Uh = lk * Uh + F.U - Uo; Uo = F.U; tb[ti] = 0.97 * pb + 39.9 * Uh / Ae; ti = (ti + 1) % (o.tl || 47); if (i > fs * 0.35) { mn = Math.min(mn, d); mx = Math.max(mx, d); um = Math.max(um, F.U); ul = Math.min(ul, F.U); op += Math.min(F.a1, F.a2) > 1e-3 } }
  const f = F.log.slice(-6).map((x) => x[0]); return { f: um - ul > 20 && f.length ? f.reduce((a, b) => a + b) / f.length : 0, pk: um, dc: ul, m: -mn, r: mx, oq: op / fs / 0.15 } }
if (process.argv[1].endsWith('scan.mjs')) for (const z2 of [0.1, 0.25, 0.4]) for (const kc of [1000, 2500, 5000, 10000]) for (const k2 of [500, 1500, 3500]) for (const m1 of [0.01, 0.02,0.04]) {
  const o = { z2, kc, k2, m1, z1: 0.1 }, a = [3, 5, 8].map((p) => run(o, p, 0.012)); if (a[2].f) console.log(JSON.stringify(o), a.map((r) => `${r.f.toFixed(0)}/${r.pk.toFixed(0)}/${r.dc.toFixed(0)}/${(r.m / 1e5).toFixed(1)}/${r.oq.toFixed(2)}`).join('  ')) }
