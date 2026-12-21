// One articulatory target per /l/ (or /r/) allophone, fitted in the closed form (freearea-cf.mjs modelFrame) to
// CMU ARCTIC bdl frames, with the lateral branch (tract-core.js LATERAL_KNOBS) open at a fitted port area.
// Record: docs/geckopeach-lgesture-20261221.md; why: the geckopeach skill, "Lateral channel".
//   nice -n 10 node geckopeach/tools/lgesture.mjs fit <ref dir> <frames.json> <bias.json> <out.json> [--class L|R] [--iters 30] [--own] [--sets a,b]
// --own: remove the class's own static band offset too (as freearea-cf.mjs framedist); without it, only the vowel fit's bias.
// <ref dir>: tools/ceiling-ref.py output (ref.json: phones with words); <frames.json>: freearea-cf.mjs --frames cache
// (engine state x, recorded log-mel R per frame); <bias.json>: a freearea-cf.mjs summary with `bias` (cf-free24.json).
// Allophones: onset (a vowel follows in the word), coda (none follows), syl (coda after an AH in the same word).
// Parametrisations (each fitted on the mid frames, 20-80 % of the segment, two folds by sentence):
//   base   the frame's own state, branch shut;  lat  + one branch area;  tip  + tip place and degree;
//   gest   tip + body place and degree + 4 mode offsets (relative to the frame's state) + branch area;
//   gestlip  gest + an absolute lip aperture;  bodylat  gest with the tip held at the frame's state (the rule's tip).
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { modelFrame, makeAna, centre } from './freearea-cf.mjs'
import { VOICES } from '../src/voices.js'
import { sectionsFor, latJunction, latSections } from '../src/tract-core.js'
import { shapeDiameters, diametersToAreas } from '../src/articulators.js'

const VOICE = VOICES.man
const FS = 48000
const N_MEL = 40
const VOW = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split(' '))
// name, x index (-1: branch area), absolute or delta on the frame's state, low, high, prior scale
const P = {
  tipPlace: [6, 'abs', 0.8, 0.95, 0.03],
  tipDeg: [7, 'abs', 0.5, 0.97, 0.1],
  q0: [0, 'del', -1.5, 1.5, 0.3], q1: [1, 'del', -1.5, 1.5, 0.3], q2: [2, 'del', -1.5, 1.5, 0.3], q3: [3, 'del', -1.5, 1.5, 0.3],
  bodyPlace: [8, 'abs', 0.4, 0.75, 0.05],
  bodyDeg: [9, 'abs', 0, 0.9, 0.1],
  lipAp: [4, 'abs', 0.3, 3, 0.3],
  lat: [-1, 'abs', 0, 1.5, 0.3],
}
const SETS = {
  base: [],
  lat: ['lat'],
  tip: ['tipPlace', 'tipDeg'],
  tiplat: ['tipPlace', 'tipDeg', 'lat'],
  gest0: ['tipPlace', 'tipDeg', 'q0', 'q1', 'q2', 'q3', 'bodyPlace', 'bodyDeg'],
  gest: ['tipPlace', 'tipDeg', 'q0', 'q1', 'q2', 'q3', 'bodyPlace', 'bodyDeg', 'lat'],
  bodylat: ['q0', 'q1', 'q2', 'q3', 'bodyPlace', 'bodyDeg', 'lat'],
  gestlip: ['tipPlace', 'tipDeg', 'q0', 'q1', 'q2', 'q3', 'bodyPlace', 'bodyDeg', 'lipAp', 'lat'],
}

export function alloOf(ref, t) {
  const ph = ref.phones
  const i = ph.findIndex((q) => t >= q.t0 && t < q.t1)
  const q = ph[i]
  const nx = ph[i + 1]
  const pv = ph[i - 1]
  const coda = !(nx && VOW.has(nx.p) && nx.word === q.word)
  const syl = coda && pv && pv.p === 'AH' && pv.word === q.word
  return { allo: syl ? 'syl' : coda ? 'coda' : 'onset', rel: (t - q.t0) / (q.t1 - q.t0) }
}

const n = sectionsFor(VOICE.tractCm, FS)
const ext0 = { at: latJunction(n), m: latSections(n) }
const d = new Float64Array(n)
// target vector p over names -> areas and branch for frame fr
function frameModel(fr, names, p, ana) {
  const x = Float64Array.from(fr.x)
  let lat = 0
  names.forEach((nm, j) => {
    const [ix, kind, lo, hi] = P[nm]
    const v = Math.max(lo, Math.min(hi, p[j]))
    if (ix < 0) lat = v
    else x[ix] = kind === 'del' ? fr.x[ix] + Math.max(lo, Math.min(hi, p[j])) : v
  })
  shapeDiameters(x, n, d)
  const A = diametersToAreas(d, new Float64Array(n))
  for (let i = 0; i < n; i++) A[i] = Math.max(A[i], 0.02)
  return centre(modelFrame(A, { Rd: fr.Rd, f0: fr.f0 }, ana, lat > 0.005 ? { ...ext0, area: lat } : null))
}
function p0Of(names, frames) {
  return names.map((nm) => {
    const [ix, kind] = P[nm]
    if (ix < 0) return 0.3
    if (kind === 'del') return 0
    return frames.reduce((s, f) => s + f.x[ix], 0) / frames.length
  })
}
// Residual rows (model - recording + bias); OWN: also the class's own static band offset removed (as framedist).
let OWN = false
function rows(frames, names, p, ana, bias) {
  const R = frames.map((fr) => {
    const M = frameModel(fr, names, p, ana)
    const tg = centre(fr.R)
    return M.map((v, m) => v - tg[m] + bias[m])
  })
  if (OWN) {
    const mu = new Float64Array(N_MEL)
    for (const r of R) for (let m = 0; m < N_MEL; m++) mu[m] += r[m] / R.length
    for (const r of R) for (let m = 0; m < N_MEL; m++) r[m] -= mu[m]
  }
  return R
}
function dbOf(frames, names, p, ana, bias) {
  return rows(frames, names, p, ana, bias).map((r) => Math.sqrt(r.reduce((s, v) => s + v * v, 0) / N_MEL))
}
// Levenberg-Marquardt over the shared target, a weak prior towards p0 (the frames' mean state).
function fitShared(frames, names, ana, bias, iters, init = {}, prior = 0.05) {
  const p0 = p0Of(names, frames)
  if (!names.length) return { p: [], p0 }
  const resid = (p) => {
    const r = rows(frames, names, p, ana, bias).flat()
    const w = Math.sqrt(prior * frames.length * N_MEL)
    names.forEach((nm, j) => r.push((w * (p[j] - p0[j])) / P[nm][4] / 10))
    return r
  }
  const cost = (r) => r.reduce((s, v) => s + v * v, 0)
  let p = names.map((nm, j) => (nm in init ? init[nm] : p0[j]))
  let r = resid(p)
  let c = cost(r)
  let mu = 1e-2
  for (let it = 0; it < iters; it++) {
    const J = names.map((nm, j) => {
      const q = [...p]
      const h = 0.05 * P[nm][4]
      q[j] += h
      const rq = resid(q)
      return rq.map((v, i) => (v - r[i]) / h)
    })
    const K = names.length
    const JtJ = Array.from({ length: K }, (_, a) => Array.from({ length: K }, (_, b) => J[a].reduce((s, v, i) => s + v * J[b][i], 0)))
    const g = J.map((col) => -col.reduce((s, v, i) => s + v * r[i], 0))
    let ok = false
    for (let tries = 0; tries < 6; tries++) {
      const M = JtJ.map((row, a) => row.map((v, b) => v + (a === b ? mu * (JtJ[a][a] + 1e-9) : 0)))
      const st = solve(M, g)
      const q = p.map((v, j) => {
        const [, , lo, hi] = P[names[j]]
        return Math.max(lo, Math.min(hi, v + st[j]))
      })
      const rq = resid(q)
      const cq = cost(rq)
      if (cq < c) {
        p = q; r = rq; c = cq; mu = Math.max(1e-6, mu / 3); ok = true
        break
      }
      mu *= 4
    }
    if (!ok) break
  }
  return { p, p0 }
}
function solve(M, b) {
  const k = b.length
  const A = M.map((r, i) => [...r, b[i]])
  for (let c = 0; c < k; c++) {
    let pv = c
    for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r
    ;[A[c], A[pv]] = [A[pv], A[c]]
    for (let r = c + 1; r < k; r++) {
      const f = A[r][c] / (A[c][c] || 1e-12)
      for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j]
    }
  }
  const x = new Array(k).fill(0)
  for (let r = k - 1; r >= 0; r--) {
    let s = A[r][k]
    for (let j = r + 1; j < k; j++) s -= A[r][j] * x[j]
    x[r] = s / (A[r][r] || 1e-12)
  }
  return x
}
const mean = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length)

const [cmd, dir, fpath, bpath, out] = process.argv.slice(2)
const args = process.argv.slice(2)
const flag = (nm, dv) => (args.includes('--' + nm) ? args[args.indexOf('--' + nm) + 1] : dv)
if (cmd === 'fit') {
  const cls = flag('class', 'L')
  OWN = args.includes('--own')
  const iters = +flag('iters', 30)
  const sets = flag('sets', Object.keys(SETS).join(',')).split(',')
  const refs = Object.fromEntries(JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8')).map((r) => [r.id, r]))
  const ids = Object.keys(refs)
  const bias = JSON.parse(readFileSync(bpath, 'utf8')).bias
  const ana = makeAna(16000)
  const frames = JSON.parse(readFileSync(fpath, 'utf8')).filter((f) => f.cl === cls).map((f) => ({ ...f, ...alloOf(refs[f.id], f.t), fold: ids.indexOf(f.id) % 2 }))
  const allos = cls === 'L' ? ['onset', 'coda', 'syl', 'all'] : ['onset', 'coda', 'all']
  const res = { cls, iters, n, ext: ext0, own: OWN, allo: {} }
  for (const al of allos) {
    const F = frames.filter((f) => al === 'all' || f.allo === al)
    const mid = F.filter((f) => f.rel >= 0.2 && f.rel <= 0.8)
    res.allo[al] = { frames: F.length, mid: mid.length, sets: {} }
    const init = {} // each set starts from the earlier sets' values (the fit is local)
    for (const s of sets) {
      const names = SETS[s]
      // two folds: fit on one half of the sentences, test on the other; then a fit on all for the target
      const cv = [0, 1].map((k) => {
        const tr = mid.filter((f) => f.fold !== k)
        const te = mid.filter((f) => f.fold === k)
        const { p } = fitShared(tr, names, ana, bias, iters, init)
        return dbOf(te, names, p, ana, bias)
      }).flat()
      const { p, p0 } = fitShared(mid, names, ana, bias, iters, init)
      names.forEach((nm, j) => (init[nm] = p[j]))
      const row = {
        names, p: p.map((v) => +v.toFixed(3)), p0: p0.map((v) => +v.toFixed(3)),
        midFit: +mean(dbOf(mid, names, p, ana, bias)).toFixed(3), midCV: +mean(cv).toFixed(3), allFit: +mean(dbOf(F, names, p, ana, bias)).toFixed(3),
      }
      res.allo[al].sets[s] = row
      console.log(cls, al.padEnd(6), `${F.length}/${mid.length}`, s.padEnd(8), 'mid', row.midFit, 'cv', row.midCV, 'all', row.allFit, names.map((nm, j) => `${nm}=${row.p[j]}`).join(' '))
    }
  }
  writeFileSync(out, JSON.stringify(res, null, 1))
}
