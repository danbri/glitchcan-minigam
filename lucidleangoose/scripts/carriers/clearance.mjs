// node scripts/carriers/clearance.mjs .36,.42,.44,.46 VII 1 1 1
// Ratios of height, profile names, frame stride, vertex stride, arm setting.
import { readFileSync } from 'node:fs'
import { Matrix4, Vector3, MathUtils } from 'three'
import { all, posed } from './profiles.mjs'
import { landmarks, greeting } from '../fields/greeting.mjs'
import { bindFigure } from './skin.mjs'
import { trial, spanRatio } from './stride.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { sampleField } from '../../src/engine/field-sample.js'

const [
  spansArg = String(spanRatio),
  profilesArg = '',
  framesArg = '5',
  verticesArg = '4',
  strengthArg = '1',
] = process.argv.slice(2)
if (![framesArg, verticesArg].every((v) => Number.isInteger(+v) && +v >= 1))
  throw RangeError('Invalid sampling stride')
const spans = spansArg.split(',').map(Number)
const app = new URL('../../', import.meta.url)
const p = new Vector3(),
  q = new Vector3(),
  r = new Vector3(),
  a = new Vector3(),
  b = new Vector3(),
  m = new Matrix4()
const matrices = Array.from({ length: 14 }, () => new Matrix4()),
  chestInv = new Matrix4()
for (const orig of all.filter((p) => !profilesArg || profilesArg.split(',').includes(p.name))) {
  const spec = posed(orig),
    { height: H, name } = spec
  const landmarksAt = landmarks(spec),
    bind = bindFigure({ ...landmarksAt, height: H })
  const vs = readFileSync(new URL('docs/studies/05-figures/walk/' + name + '.bin', app)),
    n = vs.readUInt32LE(4),
    points = []
  for (let i = 0; i < n; i++) {
    const o = 8 + 12 * i,
      b1 = vs[o + 9],
      b2 = vs[o + 10],
      w = vs[o + 11] / 255
    if (!((b1 >= 5 && b1 <= 7) || (b1 >= 11 && b1 <= 13))) continue
    const side = b1 >= 11 ? -1 : 1
    const { elbow, wrist } = landmarksAt.limbs.find((l) => l.s === side)
    const start = a.fromArray(elbow),
      axis = b.fromArray(wrist).sub(start)
    p.set(vs.readInt16LE(o) / 20000, vs.readInt16LE(o + 2) / 20000, vs.readInt16LE(o + 4) / 20000)
    q.copy(p).sub(start)
    const t = q.dot(axis) / axis.lengthSq()
    // Include the inner elbow and distal upper arm within 0.065 H of the forearm axis.
    if (t < -0.23 || t > 1.12 || q.addScaledVector(axis, -Math.max(0, Math.min(t, 1))).length() > 0.065)
      continue
    points.push({ p: p.clone(), b1, b2, w, t })
  }
  const torso = {
    groups: compileField(greeting('surface', [spec])).visibleGroups.filter((g) =>
      ['SurfaceMarks', 'Pelvis', 'Torso', 'Back', 'Flanks'].includes(
        g.shapes[0].layerId.split('_').at(-1),
      ),
    ),
  }
  for (const span of spans) {
    let best = { d: Infinity },
      frames = 0,
      interiorMin = Infinity
    const { series, report } = trial(spec, { record: true, kg: 10, strength: +strengthArg, span })
    for (const [f, frame] of series.entries()) {
      if (f % +framesArg !== 0) continue
      const bones = bind(frame)
      matrices.forEach((m, i) => m.fromArray(bones, 16 * i))
      chestInv.copy(matrices[1]).invert()
      let hit = false
      for (let i = 0; i < points.length; i += +verticesArg) {
        const s = points[i]
        p.copy(s.p).applyMatrix4(matrices[s.b1])
        if (s.w) p.lerp(q.copy(s.p).applyMatrix4(matrices[s.b2]), s.w)
        // Approximate the inverse skin transform at the torso by iterating
        // the binder’s two weights. The query is against the authored field.
        q.copy(p).applyMatrix4(chestInv)
        let w = MathUtils.smoothstep(q.y, 0.53, 0.76)
        for (let j = 0; j < 5; j++) {
          w = Math.round(w * 255) / 255
          for (let k = 0; k < 16; k++) m.elements[k] = (1 - w) * bones[k] + w * bones[16 + k]
          q.copy(p).applyMatrix4(m.invert())
          w = MathUtils.smoothstep(q.y, 0.53, 0.76)
        }
        const d = 1000 * sampleField(torso, r.copy(q).multiplyScalar(H))
        if (d < 0) hit = true
        if (d < best.d) best = { d, f }
        if (s.t >= 0.25 && s.t <= 0.75) {
          interiorMin = Math.min(interiorMin, d)
        }
      }
      if (hit) frames++
    }
    console.log(
      JSON.stringify({
        name,
        span,
        strength: +strengthArg,
        framesWithOverlap: frames,
        minMm: best.d,
        at: best.f,
        centralMinMm: interiorMin,
        vertices: points.length,
        falls: report.falls,
      }),
    )
  }
}
