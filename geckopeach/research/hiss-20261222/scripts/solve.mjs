// Gains of the settings R (mean of the real speakers) and U (loudest real speaker) for one voice, from the levels only.
//   node solve.mjs <voice> <items.json> <real.json> <live levels.json (lev.mjs)> <out settings.json> <levels dir>
// A sound louder than the loudest real speaker gets a lower gain; no other sound changes. The power of a token is A + B g^2 (A: other noise and
// voicing), found from the live gain and 0.3 of it; then the gain whose median level is the target, and up to three corrections on the renders.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { renderText } from '../../../tools/render.mjs'
import { median } from '../../../tools/hiss-levels.mjs'
import { tables } from '../../../tools/knobs.mjs'
import { VOICES } from '../../../src/voices.js'
import { CONS } from '../../../src/phonemes.js'
import { apply, valueOf } from './apply.mjs'
const { runLev } = await import('./levcore.mjs')
const [voice, items, realF, liveF, out, dir] = process.argv.slice(2)
const KNOB = { s: 'CONS_KNOBS.sGain', z: 'CONS_KNOBS.zGain', sh: 'CONS.SH.gain', ch: 'CONS.CH.gain', jh: 'CONS.JH.gain', f: 'CONS_KNOBS.fGain', v: 'CONS_KNOBS.vGain', th: 'CONS.TH.gain', dh: 'CONS_KNOBS.dhGain', P: 'CONS_KNOBS.pGain', T: 'CONS_KNOBS.tGain', K: 'CONS_KNOBS.kGain', B: 'CONS_KNOBS.bGain', D: 'CONS_KNOBS.dGain', G: 'CONS_KNOBS.gBurst' }
const S = JSON.parse(readFileSync(items, 'utf8'))
const real = JSON.parse(readFileSync(realF, 'utf8'))[voice === 'man' ? 'men' : 'women']
const live = JSON.parse(readFileSync(liveF, 'utf8'))
const V = VOICES[voice]
const T = { ...tables, CONS }
const med = (D, s) => median(D[s].map((r) => r[1]).filter(Number.isFinite))
let loud = Object.keys(KNOB).filter((s) => live[s] && med(live, s) > real[s].max)
const g0 = Object.fromEntries(loud.map((s) => [s, valueOf(V, T, KNOB[s])]))
console.log(voice, 'louder than the loudest real speaker:', loud.join(' '))
const withSet = (o) => {
  const undo = apply(V, Object.fromEntries(Object.entries(o).map(([s, x]) => [KNOB[s], x])))
  try { return runLev(renderText, voice, S) } finally { undo() }
}
for (const s of (process.env.FORCE || '').split(',').filter(Boolean)) loud.push(s), (g0[s] = valueOf(V, T, KNOB[s]))
const low = withSet(Object.fromEntries(loud.map((s) => [s, g0[s] * 0.3])))
// A level that does not follow the gain is not noise (voicing inside the burst window of /b g/): no gain can repair it.
for (const s of loud) if (med(live, s) - med(low, s) < 2) console.log(s, 'does not follow its gain (', med(live, s).toFixed(1), 'to', med(low, s).toFixed(1), 'dB at 0.3 of it ): not changed')
loud = loud.filter((s) => med(live, s) - med(low, s) >= 2)
// FORCE=sh: a sound inside the range that still makes a crest factor over 19 dB (README, section 3): R moves it to the mean too.
const force = (process.env.FORCE || '').split(',').filter(Boolean)
const settings = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {}
const all = loud
for (const [name, key] of [['R', 'mean'], ['U', 'max']]) {
  const g = {}
  loud = all.filter((s) => name === 'R' || !force.includes(s))
  for (const s of loud) {
    const tok = live[s].map((r, i) => {
      const p1 = 10 ** (r[1] / 10), p2 = 10 ** (low[s][i][1] / 10)
      const B = Math.max(0, (p1 - p2) / 0.91)
      return [Math.max(0, p1 - B), B]
    }).filter((x) => Number.isFinite(x[0]))
    let lo = 0.01, hi = 1
    for (let k = 0; k < 40; k++) {
      const m = Math.sqrt(lo * hi)
      median(tok.map(([A, B]) => 10 * Math.log10(A + B * m * m))) > real[s][key] ? (hi = m) : (lo = m)
    }
    g[s] = g0[s] * hi
  }
  let D
  for (let it = 0; it < 4; it++) {
    D = withSet(g)
    const err = Object.fromEntries(loud.map((s) => [s, med(D, s) - real[s][key]]))
    console.log(name, 'pass', it, loud.map((s) => `${s} ${g[s].toFixed(3)} (x${(g[s] / g0[s]).toFixed(2)}) ${med(D, s).toFixed(1)}`).join(', '))
    if (it === 3 || loud.every((s) => Math.abs(err[s]) < 0.3)) break
    for (const s of loud) if (Math.abs(err[s]) >= 0.3) g[s] *= 10 ** (-Math.max(-6, Math.min(6, err[s])) / 20)
  }
  settings[name] = Object.fromEntries(loud.map((s) => [KNOB[s], +g[s].toPrecision(4)]))
  const undo = apply(V, settings[name])
  writeFileSync(`${dir}/${voice}-${name}.json`, JSON.stringify(runLev(renderText, voice, S)))
  undo()
}
writeFileSync(out, JSON.stringify(settings, null, 1))
