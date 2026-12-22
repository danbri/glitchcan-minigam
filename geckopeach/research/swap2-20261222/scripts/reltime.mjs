// When do the articulators leave a consonant for the next vowel?  node reltime.mjs <repo> <dir> [out.json]
// The live man, scores at the engine's own times (A) and at the recorded times (B); no sound is made: the control loop runs alone.
// For each consonant-vowel boundary: the time, relative to the end of the consonant segment, at which half of the way from the
// position at the middle of the consonant to the position at the middle of the vowel is done. closer = the main closing articulator
// (lips for P B M W F V, tongue body for K G NG Y, tongue tip for the rest); shape = the four vowel shape modes together. Median, ms.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
const [root, dir, out] = process.argv.slice(2)
const G = (p) => import(join(resolve(root), 'geckopeach', p))
const { planA, planB } = await G('tools/ceiling.mjs')
const { VOICES } = await G('src/voices.js')
const { Engine } = await G('src/engine.js')
const { IDX } = await G('src/articulators.js')
const { CONS } = await G('src/phonemes.js')
const refs = JSON.parse(readFileSync(join(dir, 'ref.json'), 'utf8')), bad = new Set(JSON.parse(readFileSync(join(dir, 'bad.json'), 'utf8')).map((x) => x[0]))
const LIP = 'P B M W F V'.split(' '), BODY = 'K G NG Y'.split(' '), grp = (p) => ('L R W Y'.includes(p) ? p : 'M N NG'.split(' ').includes(p) ? 'nasals' : 'P T K B D G'.split(' ').includes(p) ? 'stops' : 'fricatives, affricates')
const R = {}
for (const [mode, f] of [['own times', (r) => planA({ text: r.phrased })], ['recorded times', (r) => planB(r)]]) {
  const H = {}
  for (const r of refs) {
    if (bad.has(r.id)) continue
    const sc = f(r), e = new Engine(48000, VOICES.man, 7), dt = e.core.blockLen / 48000, X = []
    e.play(sc)
    while (e.time < sc.duration) { e.control(); X.push(Float64Array.from(e.art.x)) }
    const at = (t) => X[Math.max(0, Math.min(X.length - 1, Math.round(t / dt)))], S = sc.segments
    const half = (keys, a, b) => {
      const x0 = at(a), x1 = at(b), d = Math.sqrt(keys.reduce((s, k) => s + (x1[k] - x0[k]) ** 2, 0)); if (d < 0.05) return null
      const n1 = Math.round(b / dt)
      for (let i = Math.round(a / dt); i <= n1; i++) { const x = X[Math.min(i, X.length - 1)], p = keys.reduce((s, k) => s + (x[k] - x0[k]) * (x1[k] - x0[k]), 0) / d / d; if (p >= 0.5) return i * dt }
      return null
    }
    for (let i = 0; i + 1 < S.length; i++) {
      const c = S[i], v = S[i + 1]; if (!CONS[c.p] || CONS[v.p] || c.p === 'HH' || c.p === 'sil' || v.p === 'sil' || v.t0 - c.t1 > 0.02) continue
      const a = (c.t0 + c.t1) / 2, b = (v.t0 + v.t1) / 2, k = LIP.includes(c.p) ? [IDX.lipAp] : BODY.includes(c.p) ? [IDX.bodyDeg] : [IDX.tipDeg]
      const h = (H[grp(c.p)] ||= { closer: [], shape: [], n: 0 }), q = half([0, 1, 2, 3], a, b), z = half(k, a, b); h.n++
      if (q !== null) h.shape.push((q - c.t1) * 1000); if (z !== null) h.closer.push((z - c.t1) * 1000)
    }
  }
  const med = (v) => (v.sort((x, y) => x - y), v.length ? +v[v.length >> 1].toFixed(0) : null)
  R[mode] = Object.fromEntries(Object.entries(H).map(([k, h]) => [k, { n: h.n, closer: med(h.closer), shape: med(h.shape) }]))
}
if (out) writeFileSync(out, JSON.stringify(R, null, 1))
console.log(JSON.stringify(R, null, 1).replace(/\n   /g, ' '))
