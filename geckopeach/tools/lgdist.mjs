// Rendered /l r/ distance to CMU ARCTIC bdl by allophone, on the closed-form frames (freearea-cf.mjs --frames cache):
// 40-band log-mel, per-frame mean removed; then either the class's own static band offset removed ("own", as
// freearea-cf.mjs framedist) or the VOWEL frames' offset of the same render ("vow": a spectral error common to all /l/
// frames, such as too little energy above 2 kHz, stays visible). Record: docs/geckopeach-lgesture-20261221.md.
//   node geckopeach/tools/lgdist.mjs <ref dir> <frames.json> <cond>[,<cond>...] [--json out.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { logMel } from './ceiling.mjs'
import { readWav16 } from './copysynth.mjs'
import { centre } from './freearea-cf.mjs'
import { alloOf } from './lgesture.mjs'

const N_MEL = 40
const [dir, fpath, conds] = process.argv.slice(2)
const refs = Object.fromEntries(JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8')).map((r) => [r.id, r]))
const frames = JSON.parse(readFileSync(fpath, 'utf8')).filter((f, i) => f.cl !== 'vowel' || i % 3 === 0)
for (const f of frames) f.k = f.cl === 'L' ? 'L-' + alloOf(refs[f.id], f.t).allo : f.cl
const out = {}
for (const c of conds.split(',')) {
  const cache = new Map()
  const by = {}
  for (const f of frames) {
    if (!cache.has(f.id)) cache.set(f.id, logMel(readWav16(join(dir, c, f.id + '.wav')).x, 48000))
    const S = centre(cache.get(f.id)[f.f])
    const R = centre(f.R)
    const d = S.map((v, m) => v - R[m])
    for (const k of new Set([f.k, f.cl])) (by[k] = by[k] || []).push(d)
  }
  const muOf = (L) => {
    const mu = new Float64Array(N_MEL)
    for (const d of L) for (let m = 0; m < N_MEL; m++) mu[m] += d[m] / L.length
    return mu
  }
  const vmu = muOf(by.vowel)
  const db = (L, mu) => L.reduce((s, d) => s + Math.sqrt(d.reduce((a, x, m) => a + (x - mu[m]) ** 2, 0) / N_MEL), 0) / L.length
  out[c] = {}
  for (const [k, L] of Object.entries(by)) out[c][k] = { own: +db(L, muOf(L)).toFixed(2), vow: +db(L, vmu).toFixed(2), n: L.length }
  const ks = ['L', 'L-onset', 'L-coda', 'L-syl', 'R', 'WY', 'vowel']
  console.log(c.padEnd(14), ks.map((k) => (out[c][k] ? `${k} ${out[c][k].own}/${out[c][k].vow}` : '')).join('  '))
}
const ji = process.argv.indexOf('--json')
if (ji > 0) writeFileSync(process.argv[ji + 1], JSON.stringify(out, null, 1))
