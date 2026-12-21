// Release timing inside the engine: when the closure opens after the planner's release command, how fast the area grows,
// what the frication gain and the oral pressure are at that moment, and the voicing. node release.mjs
import { writeFileSync } from 'node:fs'
import { textToPhrases } from '../../src/g2p.js'
import { plan } from '../../src/planner.js'
import { Engine } from '../../src/engine.js'
import { VOICES, vowelsFor } from '../../src/voices.js'
import { vowelTable } from '../../tools/render.mjs'
import { applyKnobs } from '../../tools/knobs.mjs'
if (process.env.PHYS_KNOBS) applyKnobs(JSON.parse(process.env.PHYS_KNOBS))
const FS = 48000, V = VOICES.man, out = []
const W = { B: ['a bad day', 'a boot', 'a body'], D: ['a dad', 'a dude', 'a dog'], G: ['a gap', 'a goose', 'a god'], P: ['a pat', 'a pool', 'a pot'], T: ['a tap', 'a tool', 'a top'], K: ['a cat', 'a cool one', 'a cot'], M: ['a mat', 'a moon', 'a mom'], N: ['a nap', 'a noon', 'a not'] }
console.log('phone word | release command -> opening (ms) | opening re segment end | area at +2 +5 +10 +20 ms after opening (cm2), mean rate 0-10 ms (cm2/s) | oral pressure at opening (share of lung) | fricGain at opening / its peak | noise gain x time after opening (ms at > half) | voicing on at (ms re opening) | closure (ms) planned, made')
for (const [p, ws] of Object.entries(W)) for (const w of ws) {
  const sc = plan(textToPhrases(w + '.'), V, vowelsFor(vowelTable, V)), k = sc.segments.findIndex((s) => s.p === p), s = sc.segments[k]
  const e = new Engine(FS, V), log = []; e.play(sc)
  const buf = new Float32Array(32), fg = e.core
  for (let i = 0; e.time < s.t1 + 0.12; i++) { e.render(buf); log.push({ t: e.time, m: fg.minArea, P: fg.oralPressure, g: e.src.fricGain, j: fg.fric.gain, v: fg.glottis.target.voicing }) }
  const cl = log.filter((x) => x.m < 0.002 && x.t > s.t0 - 0.05 && x.t < s.t1 + 0.06); if (!cl.length) { console.log(p, w, 'no closure'); continue }
  const t1 = cl[cl.length - 1].t, at = (d) => log.reduce((b, x) => (Math.abs(x.t - t1 - d) < Math.abs(b.t - t1 - d) ? x : b))
  const vot = { P: 0.7, T: 1, K: 1.1 }[p] ? { P: 0.7, T: 1, K: 1.1 }[p] * 0.047 : 0, cmd = s.t1 - vot, pg = Math.max(...log.filter((x) => x.t > s.t0 && x.t < t1 + 0.05).map((x) => x.g))
  const jm = Math.max(...log.filter((x) => x.t >= t1 && x.t < t1 + 0.08).map((x) => x.j)), jd = log.filter((x) => x.t >= t1 && x.t < t1 + 0.08 && x.j > jm / 2).length * (32 / 48)
  const von = log.find((x) => x.t > t1 - 0.03 && x.v > 0.5)
  const r = { p, w, delay: 1e3 * (t1 - cmd), reEnd: 1e3 * (t1 - s.t1), area: [0.002, 0.005, 0.01, 0.02].map((d) => +at(d).m.toFixed(2)), rate: at(0.01).m / 0.01, P: at(0).P, g: pg ? at(0.001).g / pg : 0, noiseMs: jd, von: von ? 1e3 * (von.t - t1) : null, plan: 1e3 * (cmd - s.t0), made: 1e3 * (t1 - cl[0].t) }
  out.push(r); console.log(p, w.padEnd(10), '|', r.delay.toFixed(0), '|', r.reEnd.toFixed(0), '|', r.area.join(' '), r.rate.toFixed(0), '|', r.P.toFixed(2), '|', r.g.toFixed(2), '|', r.noiseMs.toFixed(0), '|', r.von?.toFixed(0), '|', r.plan.toFixed(0), r.made.toFixed(0))
}
writeFileSync(new URL('./release.json', import.meta.url), JSON.stringify(out) + '\n')
