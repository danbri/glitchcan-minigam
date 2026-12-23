// Prototype A: vocal folds that oscillate by themselves, coupled to the present tract and to a trachea. Research code, not in the engine.
//   import { withFolds } from './folds.mjs';  withFolds(engine, opts)     // replaces the LF source of an Engine (src/engine.js)
// Fold: three masses (body, lower and upper cover mass; Story and Titze 1995, JASA 97:1249; equations written from the published form, no code copied),
// a glottis that is a triangle seen from above (8 slices, so it closes like a zip) and a gap at the back that stays open. Flow: Bernoulli with the waves
// of trachea and tract (Titze 2002, JASA 111:367). Pressure on the folds: jet model of Steinecke and Herzel 1995. Noise: over a critical Reynolds number.
// Units: cm, g, s, dyn. The tract carries derivative waves (its source is dU/dt), so the pressure over the folds is a leaky integral of its wave.
import { RHO_C } from '../../../../src/tract-core.js'
import { CONS_KNOBS as K } from '../../../../src/phonemes.js'
const RHO = 1.14e-3, C = 35000, W = 981, NS = 8
export const FOLDS = {
  Z: 5, // multiplies all masses and stiffnesses: same pitch, smaller movement
  L: 1.4, T: 0.3, m1: 0.02, m2: 0.02, M: 0.1, k1: 10000, k2: 7000, kc: 4000, K: 200000, z1: 0.05, z2: 0.1, zb: 0.1,
  f00: 113, // Hz at tension 1 (measured with scan.mjs)
  x0: 0.005, x0Rd: 0.03, // half gap at the back end of the folds, cm: base and change for each unit of Rd over 0.66
  press: 0.01, // cm: the folds overlap by this at rest (pressed together)
  chink: 0.012, // cm2, gap at the back that never closes
  pMin: 4.4, p0: 8.6, pExp: 1, // cmH2O: lung pressure = pMin + (p0 - pMin) voicing^pExp
  span: 0.12, // cm: half gap added by full abduction
  twitch: 0.012, twitchHz: 18, // motor-unit ripple of the tension (share, RMS); Titze 1991 calculates 0.2 to 1.2 % in f0
  drift: 0.006, driftHz: 1.5, pRip: 0.05, pRipHz: 8, // slow drift of tension; ripple of the lung pressure (share, RMS)
  gRip: 0.002, gRipHz: 12, // cm: ripple of the half gap
  noise: 6, reC: 1200, nLp: 0.07, // flow noise: gain, critical Reynolds number, coefficient of the second low pass
  servo: 0.25, // share of the pitch error corrected in each period
  move: 0.004, // s: two first-order delays of gap and pressure
  lead: 1, boost: 0.2, poK: 0.7, // voice onset: share of the target (not yet smoothed) command, extra pressure until the folds move; share of the mouth pressure
  couple: 1, // 0: the tract does not act on the folds and the flow
  mfdr: 350000, level: 1, // cm3/s2 that equals 1 in the LF source; level match
  subLen: 17, subA: 2.5, subR: -0.8,
}
const gauss = (r) => (r() + r() + r()) // three uniform numbers in -1..1: SD 1
class Rip { // low-pass noise with SD 1, two first-order filters in series
  constructor(hz, fs) { const a = Math.exp((-2 * Math.PI * hz) / fs), b = 1 - a; this.b = b; this.x = this.y = 0; this.k = Math.sqrt((1 - a * a) ** 3 / (b ** 4 * (1 + a * a))) }
  step(n) { this.x += this.b * (n - this.x); this.y += this.b * (this.x - this.y); return this.y * this.k }
}
export class Folds {
  constructor(fs, rng, o = {}) {
    this.fs = fs; this.o = { ...FOLDS, ...o }; this.rng = rng; const q = this.o
    this.x1 = this.x2 = 0; this.xb = 0; this.v1 = this.v2 = this.vb = 0; this.U = 0; this.Up = 0; this.s = 1; this.corr = 1; this.pe = 0
    this.sub = new Float64Array(2 * Math.round((q.subLen / C) * fs)); this.si = 0; this.psb = 0
    this.tw = new Rip(q.twitchHz, fs); this.dr = new Rip(q.driftHz, fs); this.pr = new Rip(q.pRipHz, fs); this.gr = new Rip(q.gRipHz, fs)
    this.n1 = this.n2 = this.n3 = 0; this.since = 0; this.n = 0; this.wasOpen = false; this.f = 0; this.log = null; this.Udc = 0; q.dcA = Math.exp((-2 * Math.PI * 15) / fs)
    this.x0 = 0.1; this.p = 0
  }
  // f0: wanted pitch. ps: lung pressure (dyn/cm2). po: static pressure in the mouth. x0: half gap at the back. peb: wave from the tract at the glottis. Ae: area of the first section
  step(f0, ps, po, x0, peb, Ae, voiced) {
    const q = this.o, fs = this.fs, dt = 1 / fs, r = this.rng
    const base = (f0 / q.f00) * this.corr
    const s = (this.s = Math.min(6, Math.max(0.2, base * (1 + q.twitch * this.tw.step(gauss(r)) + q.drift * this.dr.step(gauss(r))))))
    ps *= 1 + q.pRip * this.pr.step(gauss(r)); x0 += q.gRip * this.gr.step(gauss(r))
    const sk = q.Z * s * Math.sqrt(s), sm = q.Z / Math.sqrt(s) // stiffness up and mass down with tension: frequency goes as s
    const m1 = q.m1 * sm, m2 = q.m2 * sm, M = q.M * sm, k1 = q.k1 * sk, k2 = q.k2 * sk, kc = q.kc * sk, K = q.K * sk
    peb -= (RHO * C * this.Udc) / (2 * Ae) // the steady flow makes no steady pressure in an open mouth; the leaky integral of the tract wave does not hold this
    // areas and contact in slices from front (0) to back
    let a1 = 0, a2 = 0, c1 = 0, c2 = 0; const dl = q.L / NS
    for (let j = 0; j < NS; j++) { const g = (x0 * (j + 0.5)) / NS - q.press, h1 = this.x1 + g, h2 = this.x2 + g; if (h1 > 0) a1 += h1; else c1 -= h1; if (h2 > 0) a2 += h2; else c2 -= h2 }
    a1 *= 2 * dl; a2 *= 2 * dl; c1 /= NS; c2 /= NS
    // flow with the waves on both sides
    const A = q.subA, psf = this.sub[this.si] ; const ch = q.chink * (1 + 6 * Math.max(0, x0 - 0.03)), amin = Math.min(a1, a2)
    const ag = amin + ch, As = 1 / (1 / A + 1 / Ae), kt = 1.2, dp = psf - peb - po / 2, y = ag / As
    const U = ((ag * C) / kt) * Math.sign(dp) * (-y + Math.sqrt(y * y + (4 * kt * Math.abs(dp)) / (RHO * C * C)))
    // turbulence over the critical Reynolds number (width of the slit about 2 ag / L)
    const w = r(), Re = (RHO * Math.abs(U)) / (1.86e-4 * q.L); this.n1 += 0.35 * (w - this.n1); this.n2 += 0.04 * (this.n1 - this.n2)
    this.n3 += q.nLp * (this.n1 - this.n2 - this.n3)
    const Un = Re > q.reC ? q.noise * 4e-6 * (Re * Re - q.reC * q.reC) * this.n3 : 0
    this.Udc = q.dcA * this.Udc + (1 - q.dcA) * U
    // trachea: wave down with loss at the lungs, back after one round trip
    const pd = psf - (RHO * C * U) / A; this.sub[this.si] = 0.9 * ps + q.subR * pd * 0.985; this.si = (this.si + 1) % this.sub.length
    const Ps = psf + pd, Pe = 2 * peb + (RHO * C * U) / Ae + po
    // pressure on the masses
    const ad = Math.min(a2, 1.2 * a1); let P1, P2
    if (a1 <= 1e-5) { P1 = Ps * 0.3; P2 = Pe } else if (a2 <= 1e-5) { P1 = Ps; P2 = 0 } else { P1 = Ps - (Ps - Pe) * Math.min(1, (ad / a1) ** 2); P2 = Pe }
    if (voiced && this.since > 0.014 * fs && amin < 0.01) P1 = Math.max(P1, 0.5 * Ps) // folds that rest closed: the lung pressure opens their lower edge (else a stable rest state holds them; about 1 % of the vowels had no voice)
    const S = (q.L * q.T) / 2
    const h1 = c1 > 0 ? 3 * k1 * c1 : 0, h2 = c2 > 0 ? 3 * k2 * c2 : 0
    const cc1 = c1 > 0 ? 0.5 : 0, cc2 = c2 > 0 ? 0.5 : 0
    const b1 = 2 * (q.z1 + cc1) * Math.sqrt(m1 * k1), b2 = 2 * (q.z2 + cc2) * Math.sqrt(m2 * k2), bb = 2 * q.zb * Math.sqrt(M * K)
    const F1 = P1 * S - k1 * (this.x1 - this.xb) - b1 * (this.v1 - this.vb) - kc * (this.x1 - this.x2) + h1
    const F2 = P2 * S - k2 * (this.x2 - this.xb) - b2 * (this.v2 - this.vb) - kc * (this.x2 - this.x1) + h2
    const FB = k1 * (this.x1 - this.xb) + b1 * (this.v1 - this.vb) + k2 * (this.x2 - this.xb) + b2 * (this.v2 - this.vb) - K * this.xb - bb * this.vb
    this.v1 += (F1 / m1) * dt; this.v2 += (F2 / m2) * dt; this.vb += (FB / M) * dt
    this.x1 += this.v1 * dt; this.x2 += this.v2 * dt; this.xb += this.vb * dt
    // pitch: time between openings of the lower edge
    this.since++; if (this.since > fs / 30) this.n = 0; const open = amin > 0.004
    if (open && !this.wasOpen && this.since > fs / 500) { const f = fs / this.since; if (f > 0.5 * f0 && f < 2 * f0 && voiced) { this.corr *= (f0 / f) ** q.servo; this.corr = Math.min(1.8, Math.max(0.55, this.corr)) } this.f = f; if (this.log) this.log.push([f, f0, ps / W]); this.since = 0; this.n++ }
    this.wasOpen = open; this.a1 = a1; this.a2 = a2
    const Ut = U + Un, d = (Ut - this.Up) * fs; this.Up = Ut; this.U = U; return d
  }
}
export function withFolds(e, o = {}) {
  const core = e.core, tr = core.tract, g = core.glottis, F = new Folds(e.fs, g.rng, o), q = F.o; let c = null, pint = 0, key = ''
  core.openR = core.rg; g.needFlow = false // the flow equation replaces the engine's own source-tract interaction
  const set = core.setControl.bind(core); core.setControl = (x) => { c = x; set(x) }
  const leak = Math.exp((-2 * Math.PI * 15) / e.fs), clamp = (v) => Math.min(1, Math.max(0, v))
  const bp = new g.turbBp.constructor(), lp = new g.turbLp.constructor()
  let hot = 0, ga = 0, gb = 0, pa = 0, pb = 0; const kg = 1 - Math.exp(-1 / (q.move * e.fs)); const lead = () => (e.srcT.voicing > 0.1 ? 1 : 0), sv = { x: 0, y: 0, k: 0 }
  g.step = () => {
    if (F.air) return inhale(F, q, sv, e.fs) * q.level // breath in (lungs.mjs)
    const t = g.target, A0 = Math.max(0.2, tr.A[0]), unit = (RHO_C / A0) * q.mfdr
    pint = pint * leak + ((tr.L[0] / tr.sA[0]) * unit) / e.fs // pressure of the wave that comes back to the folds
    if (!c) return 0
    const lung = Math.max(0, c.lung ?? 1), cmd = q.lead * lead(), abT = clamp(e.srcT.abduct || 0), ab = clamp((c.abduct || 0) + cmd * Math.min(0, abT - (c.abduct || 0))), vT = Math.max(0, e.srcT.voicing) * Math.max(0, e.srcT.effort ?? 1), v = (c.voicing + cmd * Math.max(0, vT - c.voicing)) * (1 - 0.8 * ab)
    const osc = F.since < e.fs / 40 ? 1 : 0; hot += ((v > 0.15 && !(osc && F.n > 3) ? 1 : 0) - hot) * 0.004 // the folds are not yet in motion
    const ps = W * lung * (1 + q.boost * hot) * (q.pMin + (q.p0 - q.pMin) * Math.min(1.6, v ** q.pExp)), off = Math.max(0, 1 - v / 0.12)
    const x0 = Math.max(0.002, q.x0 + q.x0Rd * (t.Rd - 0.66)) + q.span * Math.max(ab ** 1.5, 0.5 * off)
    if (ga === 0) ga = gb = x0; ga += kg * (x0 - ga); gb += kg * (ga - gb); pa += kg * (ps - pa); pb += kg * (pa - pb) // muscles and pressure have no steps
    const f0 = Math.max(40, t.f0), d = F.step(f0, pb, pb * q.poK * clamp(core.oralPressure / Math.max(0.05, lung)), gb, q.couple * (1 - 0.9 * Math.max(ab, off)) * pint, A0, v > 0.1)
    g.openness = F.a1 > 0.004 && F.a2 > 0.004 ? 1 : 0.25
    // jet noise of the open glottis (/h/, aspiration) as in the engine
    const k = K.aspHz + ',' + K.aspBw + ',' + K.aspLp
    if (k !== key) { key = k; bp.set(K.aspHz, K.aspBw, e.fs); lp.set(K.aspLp, e.fs) }
    let n = bp.run(g.rng()); if (K.aspLp < 19000) n = lp.run(n)
    return (d / q.mfdr) * q.level + n * t.turb * (0.3 + 0.7 * g.openness * Math.min(1, t.voicing + 0.4)) * 0.6
  }
  e.folds = F; return e
}

// Air inwards through the open folds: the flow is given by the chest; the noise follows the same Reynolds rule as in the flow equation, with the width of the open gap.
function inhale(F, q, s, fs) {
  const { U, gap, gain } = F.air, A = Math.max(0.05, q.L * gap), v = Math.abs(U) * 1000 / A, d = 2 * gap, Re = (RHO * v * d) / 1.86e-4
  s.x += 0.35 * (F.rng() - s.x); s.y += 0.04 * (s.x - s.y); s.k += q.nLp * (s.x - s.y - s.k); s.d = (s.d || 0) + 0.3 * (s.k - (s.d || 0))
  const Un = Re > q.reC ? gain * q.noise * 4e-6 * (Re * Re - q.reC * q.reC) * s.d : 0, d1 = (Un - (s.p || 0)) * fs; s.p = Un; return d1 / q.mfdr
}
// The inhalation alone, with the present LF source: the level is relative to the pulse of that source.
export function withInhale(e) {
  const g = e.core.glottis, step = g.step.bind(g), F = { rng: g.rng, air: null }, q = { ...FOLDS }, s = { x: 0, y: 0, k: 0 }; g.step = (...a) => { const y = step(...a); return F.air ? inhale(F, q, s, e.fs) : y }; e.folds = F; return e
}
