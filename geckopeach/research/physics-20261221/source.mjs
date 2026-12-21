// The LF source as the engine samples it: aliasing at 48 kHz, flow balance, H1-H2 and the return-phase corner; the
// glottal reflection a real glottis would give; the level law of lung pressure; the block rate of the control.
import * as L from './lib.mjs'
import { lfShape, lfValue, sectionsFor } from '../../src/tract-core.js'
import { DEFAULTS } from '../../src/transfer.js'
const f0 = 108
for (const [Rd, rp] of [[0.65, 1], [0.65, 0.5], [1, 1], [1.3, 0.5]]) {
  const sh = lfShape(Rd, rp), N = 20000; let s = 0, mx = 0, mn = 0, tp = 0; for (let i = 0; i < N; i++) { s += lfValue(sh, (i + 0.5) / N) / N; if (s > mx) (mx = s), (tp = i / N); mn = Math.min(mn, s) }
  const h = L.lfHarm(Rd, rp, f0, 60), db = h.map((x) => 20 * Math.log10(x)); const Ta = (-0.01 + 0.048 * Rd) * rp / f0
  console.log(`Rd ${Rd} returnPhase ${rp}: Fa ${(1 / (2 * Math.PI * Ta)).toFixed(0)} Hz, OQ(Te) ${sh.Te.toFixed(2)}, residual flow at period end ${(100 * s / mx).toFixed(1)} % of peak flow, H1-H2 ${(db[0] - db[1]).toFixed(1)} dB, slope 1-4 kHz ${(db[36] - db[9]).toFixed(1)} dB, effective Rd = U0/(Ee T) x 1/0.11 = ${(mx / 0.11).toFixed(2)}`)
}
{ // aliasing: harmonic lines of the sampled pulse against the noise between them, f0 not a divisor of fs
  const fs = 48000, sh = lfShape(0.65, 0.5), N = 1 << 16, ff = 108.37, x = new Float64Array(N); let t = 0
  for (let i = 0; i < N; i++) { t += ff / fs; if (t >= 1) t -= 1; x[i] = lfValue(sh, t) * (0.42 - 0.5 * Math.cos((2 * Math.PI * i) / N) + 0.08 * Math.cos((4 * Math.PI * i) / N)) }
  const P = (f) => { let a = 0, b = 0; for (let i = 0; i < N; i++) { const w = (2 * Math.PI * f * i) / fs; a += x[i] * Math.cos(w); b += x[i] * Math.sin(w) } return 10 * Math.log10(a * a + b * b + 1e-30) }
  for (const k of [10, 20, 30, 46, 70]) { let m = -1e9; for (let j = 0.15; j < 0.86; j += 0.05) m = Math.max(m, P((k + j) * ff)); console.log(`alias floor near ${L.r0(k * ff)} Hz: ${(m - P(k * ff)).toFixed(0)} dB re the harmonic`) }
}
{ // quasi-static glottal impedance against the larynx tube (area 0.25-0.36 cm2)
  const rho = 1.14e-3, c = 35000, P = 8 * 980, v = Math.sqrt((2 * P) / rho)
  for (const Ag of [0.02, 0.05, 0.1, 0.2, 0.3]) { const R = (rho * v) / Ag, X = (2 * Math.PI * 500 * rho * 0.3) / Ag, Z0 = (rho * c) / 0.27, sub = (rho * c) / 2.5, re = R + sub, den = (re + Z0) ** 2 + X * X; const r = Math.hypot((re - Z0) * (re + Z0) + X * X, 2 * X * Z0) / den; console.log(`Ag ${Ag} cm2: glottal R ${R.toFixed(0)}, tube Z0 ${Z0.toFixed(0)} g/cm4/s, reflection at 500 Hz |r| ${r.toFixed(2)}, r at DC ${((re - Z0) / (re + Z0)).toFixed(2)} (engine 0.90)`) }
  const A = L.areasOf(L.stateOf(L.VT.groups.man.AA.p), 43), I = L.areasOf(L.stateOf(L.VT.groups.man.IY.p), 43)
  for (const r of [0.99, 0.9, 0.7, 0.4, 0, -0.4]) console.log(`glottal reflection ${r}: B1-B4 AA ${L.peaks(A, { o: { ...DEFAULTS, glottalReflection: r } }).slice(0, 4).map((p) => L.r0(p.bw)).join(' ')} | IY ${L.peaks(I, { o: { ...DEFAULTS, glottalReflection: r } }).slice(0, 4).map((p) => L.r0(p.bw)).join(' ')}`)
}
