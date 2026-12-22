// The oral side branch behind a nasal closure: its input-impedance zeros (the murmur's true antiresonances), lossless,
// for the velum junction place; and the bandwidth of the first nasal pole with the nostril end -0.9 or a piston load.
import * as L from './lib.mjs'
import { sectionLength } from '../../src/tract-core.js'
import { PLACE } from '../../src/articulators.js'
import { response, spec } from './nasal.mjs'
const n = 43, S = sectionLength(48000)
function zeros(A, v) {
  let e = v; while (e < n && A[e] > 0.002) e++ // open sections v .. e-1, closed at e
  const im = (f) => { // tan-form: admittance of a closed line, from the closure back
    let t = 0; const k = (2 * Math.PI * f) / 35000
    // Y = j A tan(k S + atan(Yprev / A))
    let Y = 0
    for (let i = e - 1; i >= v; i--) Y = A[i] * Math.tan(k * S + Math.atan(Y / A[i]))
    return 1 / Y // impedance (reactance); zero crossing with sign change through 0 = antiresonance of the murmur
  }
  const out = []; let p = im(100)
  for (let f = 105; f < 4500 && out.length < 2; f += 5) { const q = im(f); if (p * q < 0 && Math.abs(p) < 1 && Math.abs(q) < 1) out.push(f); p = q }
  return [out, ((e - v) * S).toFixed(1)]
}
for (const [c, cs, lit] of [['M', { lipAp: 0 }, '750-1250'], ['N', { tipPlace: PLACE.alveolar, tipDeg: 1.45 }, '1450-2200'], ['NG', { bodyPlace: PLACE.velar, bodyDeg: 1.45 }, '> 3000']])
  for (const at of [0.4, 0.45, 0.5, 0.55]) {
    const v = Math.round(n * at), r = ['IY', 'EH', 'AA', 'OW', 'AH'].map((w) => zeros(L.areasOf({ ...L.stateOf(L.VT.groups.man[w].p), ...cs }, n), v))
    console.log(c, 'velum at', at, 'branch cm', r[0][1], 'first zero in IY EH AA OW AH:', r.map((x) => x[0][0] ?? '>4500').join(' '), ' Fujimura 1962:', lit)
  }
const Av = L.areasOf({ ...L.stateOf(L.VT.groups.man.AH.p), lipAp: 0 }, n)
for (const [k, o] of [['-0.9', {}], ['piston', { noseLip: true }]]) { const s = spec(response(Av, 1.2, o), 900, 2); const i = s.reduce((b, x, j) => (x[0] < 600 && x[1] > s[b][1] ? j : b), 0); let l = i, r = i; while (l > 0 && s[l][1] > s[i][1] - 3) l--; while (s[r][1] > s[i][1] - 3) r++; console.log('/m/ in AH, nostril', k, 'N1', s[i][0], 'Hz, bandwidth', s[r][0] - s[l][0], 'Hz, peak', s[i][1].toFixed(1), 'dB') }
