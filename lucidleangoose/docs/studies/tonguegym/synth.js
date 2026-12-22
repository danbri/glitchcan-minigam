// Sound of the solved tube. The source (LF glottis), the waveguide, the burst and the noise are geckopeach's VoiceCore, imported and not changed.
// The areas, the length, the pressure, the folds and the velum come from the simulated body. Used by the page's audio worklet and by tools/clips.mjs.
import { VoiceCore } from '../../../../geckopeach/src/tract-core.js'
import { spectrum } from '../../../../geckopeach/src/phonemes.js'
const N = 44, BASE = 48000, PLACE = ['labial', 'alveolar', 'velar'].map(p => spectrum(p))
/** What the sound needs from one view of the body (src/web.rs), as a small array. */
export const pick = v => Float32Array.from([v[13], v[22], v[23], v[24], v[27], v[28], v[30], v[31], v[33], v[39], v[34], v[35], v[36], ...v.subarray(92, 92 + N)])
export class Speech {
  constructor(rate, seed = 7) {
    this.rate = rate; this.core = new VoiceCore(BASE, N, seed); this.queue = []; this.a = this.b = null; this.at = 0; this.step = rate / 100
    this.buf = new Float32Array(32); this.read = 32; this.phase = 0; this.last = [0, 0, 0, 0]; this.speed = 1; this.voice = 0; this.areas = new Float64Array(N)
  }
  push(s) { this.queue.push(s); if (this.queue.length > 40) this.queue.splice(0, 20) }
  control(k) {
    const a = this.a, b = this.b, m = i => a[i] + (b[i] - a[i]) * k, cm = m(0), ps = m(2), gap = m(4), dry = 1 - m(8)
    // geckopeach's tube has sections of fixed length. Another tract length is another playing speed, with the pitch corrected.
    this.speed = 35000 / (2 * cm / N) / BASE
    for (let i = 0; i < N; i++) { const x = m(13 + i); this.areas[i] = x < .15 ? Math.max(0, x - .05) * 1.5 : x }
    this.voice += ((b[6] ? 1 : 0) - this.voice) * .08
    const shut = [b[10], b[11], b[12]], p = PLACE[shut.indexOf(Math.min(...shut))], g = this.core.glottis.target
    g.jitter = .005 + .03 * dry; g.shimmer = .03 + .15 * dry
    if (b[9] > 2e4) this.core.burst = Math.max(this.core.burst, Math.min(.5, b[9] * 1.2e-6)), this.core.burstAt = N - 3
    this.core.setControl({ areas: this.areas, velum: Math.max(0, m(5)), f0: m(7) / this.speed, Rd: 1 + .8 * dry, voicing: this.voice, aspiration: .02 + .12 * dry, abduct: Math.min(1, Math.max(0, (gap - .02) / .5)), fricGain: .5, fricFreq: p.fricFreq, pkHz: p.pkHz, pkDb: p.pkDb, lpHz: p.lpHz, teeth: p.teeth, lips: p.lips, jaw: 0, burstGain: .8, lung: Math.min(1.3, Math.abs(ps) / 8), expand: .35 })
  }
  sample() {
    if (this.read >= 32) { this.control(Math.min(1, this.at / this.step)); this.core.render(this.buf, 0, 32); this.read = 0 }
    return this.buf[this.read++]
  }
  render(out) {
    for (let i = 0; i < out.length; i++) {
      if (!this.b || this.at >= this.step) { if (this.queue.length) { this.a = this.b || this.queue[0]; this.b = this.queue.shift(); this.at = 0 } else if (this.b) { this.a = this.b; if (this.at > this.step * 8) this.voice *= .999 } }
      if (!this.b) { out[i] = 0; continue }
      this.at++; this.phase += this.speed * BASE / this.rate
      while (this.phase >= 1) { this.phase--; this.last.shift(); this.last.push(this.sample()) }
      const [p, q, r, s] = this.last, t = this.phase
      out[i] = q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))
    }
  }
}
