// Folds alone and in a fixed vowel: pitch at tension 1, start pressure, pulse numbers.
import { Folds, FOLDS } from './folds.mjs'
import { makeRng } from '../../../../src/tract-core.js'
const fs = 48000, quiet = { twitch: 0, drift: 0, pRip: 0, gRip: 0, noise: 0, servo: 0 }
for (const s of [0.8, 1, 1.5, 2]) for (const p of [3, 5, 8, 12]) for (const x0 of [0.012, 0.03]) {
  const F = new Folds(fs, makeRng(3), { ...quiet }); F.log = []; let mx = 0, mn = 0, op = 0, um = 0
  for (let i = 0; i < fs * 0.6; i++) { const d = F.step(FOLDS.f00 * s, p * 981, 0, x0, 0, 1, true); if (i > fs * 0.4) { mn = Math.min(mn, d); mx = Math.max(mx, d); um = Math.max(um, F.U); op += F.a1 > 1e-3 && F.a2 > 1e-3 } }
  const f = F.log.slice(-8).map((x) => x[0]); console.log(s, p, x0, 'f', f.length ? (f.reduce((a, b) => a + b) / f.length).toFixed(1) : '-', 'n', F.log.length, 'peak flow', um.toFixed(0), 'mfdr', (-mn).toExponential(2), 'open', (op / fs / 0.2).toFixed(2))
}
