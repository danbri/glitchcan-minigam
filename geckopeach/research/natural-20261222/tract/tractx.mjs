// The engine's Tract with the causes that are not in the engine itself behind switches, for exchange tests.
//   smooth: the area moves in each sample and everything follows it (reference, slow). Off = the engine: k and t move in straight lines in a block,
//           but the area in the lip output, the noise input, the velum, the pockets and the lip filter jump at the start of each block.
//   weights: the source of the hiss is spread over sections as in the copy (sigma 0.7 section)
import { Tract, TRACT_KNOBS } from '../../../src/tract-core.js'
export class TractX extends Tract {
  constructor(n, fs, o = {}) { super(n, fs, {}); this.o = o; this.D0 = new Float64Array(n); this.D1 = new Float64Array(n); this.At = new Float64Array(n); this.v = [0, 0]; this.la = [0, 0]; this.first = true }
  target(A, velum, lat) {
    if (!this.o.smooth) return this.setAreas(A, velum, lat)
    const { D0, D1 } = this
    if (this.first) for (let i = 0; i < this.n; i++) D1[i] = Math.sqrt(A[i])
    D0.set(D1); for (let i = 0; i < this.n; i++) D1[i] = Math.sqrt(A[i])
    this.v = [this.first ? velum : this.v[1], velum]; this.la = [this.first ? lat : this.la[1], lat]; this.first = false
  }
  move(f) {
    if (!this.o.smooth) return this.interpolate(f)
    const { D0, D1, At } = this; for (let i = 0; i < this.n; i++) { const d = D0[i] + (D1[i] - D0[i]) * f; At[i] = d * d }
    this.setAreas(At, this.v[0] + (this.v[1] - this.v[0]) * f, this.la[0] + (this.la[1] - this.la[0]) * f); this.interpolate(1)
  }
  noiseStep(g, x, place) {
    if (!x) return this.step(g, 0, 0)
    if (!TRACT_KNOBS.noiseExact) return this.step(g, x, Math.round(place))
    if (!this.o.weights) return this.step(g, x, place)
    const j = Math.max(1, Math.min(this.n - 2, Math.round(place))); const w = [-1, 0, 1].map((k) => Math.exp(-0.5 * ((j + k - place) / 0.7) ** 2)); const s = w[0] + w[1] + w[2]
    for (let k = 0; k < 3; k++) this.addNoise(j - 1 + k, (x * w[k]) / s)
    return this.step(g, 0, 0)
  }
}
