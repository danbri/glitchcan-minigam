// node geckopeach/tools/sinus-check.mjs
import { SinusLoad, Tube, tubeStep } from '../geckospeach-core.js'
import { maxillary, nasalLoad } from '../../lucidleangoose/src/engine/ana/sinuses.js'

function impulse(Tube, tubeStep, fs, nasalArea, geometry) {
  const tube = new Tube(48, fs, geometry)
  tube.setShape(new Float64Array(48).fill(2), nasalArea, 0)
  tube.glide(1)
  return Float64Array.from({ length: 8192 }, (_, i) => tubeStep(tube, +(i === 0), 0, 0))
}

function check(ok, what) { if (!ok) throw Error(what) }
const load = nasalLoad()
const closed = { ...maxillary, child: { ...maxillary.child, anatomy: { ...maxillary.child.anatomy, radius: 0 } } }
check(nasalLoad(closed) === null, 'Sealed ostium')
for (const fs of [24000, 44100, 48000, 96000]) {
  const s = new SinusLoad(fs, 350, load, 2, 3)
  const f = x => 1 / (2 * Math.PI * Math.sqrt(x.M * x.C))
  check(Math.abs(f(s) - 433.164) < 0.01, 'Helmholtz frequency')
  const twice = new SinusLoad(fs, 350, { ...load, volume: 2 * load.volume }, 2, 3)
  check(Math.abs(f(twice) * Math.SQRT2 - f(s)) < 1e-9, 'Volume law')
  const energy = () => 0.5 * (s.M * s.u ** 2 + s.C * s.pc ** 2)
  let worst = 0
  for (let i = 0; i < 4000; i++) {
    const a = Math.sin(i * 0.073), b = Math.cos(i * 0.051)
    const before = energy(), u = s.u, p = s.pressure(a, b)
    const outgoing = (s.a * p - a) ** 2 + (s.b * p - b) ** 2
    const input = (a*a + b*b - outgoing) / (1.14 * 350 * 1e4)
    const change = (energy() - before) / s.dt + s.R * ((u + s.u) / 2) ** 2
    worst = Math.max(worst, Math.abs(input - change))
  }
  check(worst < 1e-17, 'Junction adds or loses unaccounted power')
  for (const area of [0, 1.2]) {
    const a = impulse(Tube, tubeStep, fs, area)
    const b = impulse(Tube, tubeStep, fs, area, load)
    const change = Math.hypot(...a.map((x, j) => x - b[j])) / Math.hypot(...a)
    check(area ? change > 0.05 && change < 0.2 : change === 0, 'Velum isolation')
    console.log({ fs, area, change, worst })
  }
}
