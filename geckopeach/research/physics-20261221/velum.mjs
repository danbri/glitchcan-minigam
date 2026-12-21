// How long the velum port stays open (over 0.1 cm2) in the vowels beside a nasal, and how fast the glottis opens and
// voicing stops at a voiceless consonant: read from the engine's own control loop. node velum.mjs
import { textToPhrases } from '../../src/g2p.js'
import { plan } from '../../src/planner.js'
import { Engine } from '../../src/engine.js'
import { VOICES, vowelsFor } from '../../src/voices.js'
import { IDX } from '../../src/articulators.js'
import { vowelTable } from '../../tools/render.mjs'
const V = VOICES.man
for (const [w, p] of [['a nap', 'N'], ['a map', 'M'], ['a noon', 'N'], ['summer', 'M'], ['a dinner', 'N']]) {
  const sc = plan(textToPhrases('see ' + w + ' again.'), V, vowelsFor(vowelTable, V)), k = sc.segments.findIndex((s) => s.p === p), s = sc.segments[k], a = sc.segments[k - 1], b = sc.segments[k + 1]
  const e = new Engine(48000, V), buf = new Float32Array(32), log = []; e.play(sc)
  while (e.time < b.t1 + 0.2) { e.render(buf); log.push([e.time, e.art.x[IDX.velum] ** 2 * 1.2]) }
  const f = log.filter((x) => x[1] > 0.1 && x[0] > a.t0 - 0.05 && x[0] < s.t1 + 0.3), on = f[0][0], off = f[f.length - 1][0]
  console.log(w, `: port > 0.1 cm2 from ${(1e3 * (s.t0 - on)).toFixed(0)} ms before to ${(1e3 * (off - s.t1)).toFixed(0)} ms after the nasal; vowel before ${(1e3 * (a.t1 - a.t0)).toFixed(0)} ms, after ${(1e3 * (b.t1 - b.t0)).toFixed(0)} ms: nasal share ${Math.min(100, (100 * (s.t0 - on)) / (a.t1 - a.t0)).toFixed(0)} % and ${Math.min(100, (100 * (off - s.t1)) / (b.t1 - b.t0)).toFixed(0)} %`)
}
{ // glottis and voicing at /p/ in "a pat", and voicing dynamics
  const sc = plan(textToPhrases('see a pat again.'), V, vowelsFor(vowelTable, V)), s = sc.segments.find((x) => x.p === 'P'), e = new Engine(48000, V), buf = new Float32Array(32), log = []; e.play(sc)
  while (e.time < s.t1 + 0.1) { e.render(buf); log.push([1e3 * (e.time - s.t0), e.src.abduct, e.core.glottis.target.voicing, e.core.glottis.target.Rd]) }
  for (const t of [-10, 0, 5, 10, 20, 30, 60]) { const x = log.reduce((b, y) => (Math.abs(y[0] - t) < Math.abs(b[0] - t) ? y : b)); console.log(`/p/ ${t} ms: abduct ${x[1].toFixed(2)} voicing ${x[2].toFixed(3)} Rd ${x[3].toFixed(2)}`) }
}
