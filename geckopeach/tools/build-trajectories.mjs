// Group means of the Hillenbrand et al. (1995) vowel trajectories: duration,
// F1-F3 at 20% and 80% of the vowel, F4 at steady state. Input is vowdata.dat
// from h95-alldata.zip (https://github.com/santiagobarreda/hillenbrand_et_al_1995,
// hosted there with Hillenbrand's permission). Zeros (not measurable) are left out.
//   node geckopeach/tools/build-trajectories.mjs <path>/vowdata.dat
// Writes data/hillenbrand1995-trajectories.json; then run train-vowels.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const CODE = { ae: 'AE', ah: 'AA', aw: 'AO', eh: 'EH', er: 'ER', ei: 'EY', ih: 'IH', iy: 'IY', oa: 'OW', oo: 'UH', uh: 'AH', uw: 'UW' }
const GROUP = { m: 'man', w: 'woman', b: 'boy', g: 'girl' }
const COLS = { dur: 1, f4: 6, on: [7, 8, 9], off: [13, 14, 15] }
const acc = {}
for (const line of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const t = line.trim().split(/\s+/)
  if (t.length < 16 || !/^[mwbg]\d\d[a-z]{2}$/.test(t[0])) continue
  const g = GROUP[t[0][0]]
  const v = CODE[t[0].slice(3, 5)]
  const a = ((acc[g] ??= {})[v] ??= { dur: [], f4: [], on: [[], [], []], off: [[], [], []] })
  const num = t.map(Number)
  a.dur.push(num[COLS.dur])
  if (num[COLS.f4] > 0) a.f4.push(num[COLS.f4])
  COLS.on.forEach((c, k) => num[c] > 0 && a.on[k].push(num[c]))
  COLS.off.forEach((c, k) => num[c] > 0 && a.off[k].push(num[c]))
}
const mean = (x) => Math.round(x.reduce((s, y) => s + y, 0) / x.length)
const groups = {}
for (const [g, vs] of Object.entries(acc)) {
  groups[g] = {}
  for (const [v, a] of Object.entries(vs)) {
    groups[g][v] = { n: a.dur.length, durMs: mean(a.dur), f4: a.f4.length ? mean(a.f4) : null, onset20: a.on.map(mean), offset80: a.off.map(mean) }
  }
}
const out = {
  source:
    'Hillenbrand, Getty, Clark and Wheeler (1995), JASA 97:3099-3111. Group means computed by geckopeach (tools/build-trajectories.mjs), 2026-12-15, from vowdata.dat in h95-alldata.zip, https://github.com/santiagobarreda/hillenbrand_et_al_1995 (data (c) 1995 James Hillenbrand, hosted with his permission). Fields: n tokens, durMs, F4 at steady state, F1-F3 at 20% (onset20) and 80% (offset80) of the vowel duration, Hz. Unmeasurable values (0) left out.',
  groups,
}
writeFileSync(fileURLToPath(new URL('../data/hillenbrand1995-trajectories.json', import.meta.url)), JSON.stringify(out, null, 1) + '\n')
console.log(JSON.stringify(groups.man))
