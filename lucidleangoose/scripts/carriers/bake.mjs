import { all, posed } from './profiles.mjs'
import { landmarks, greeting } from '../fields/greeting.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import { Box3, Vector3, MathUtils } from 'three'
import { meshSDF } from '../../src/engine/sdf-mesh.js'
import { sampleField } from '../../src/engine/field-sample.js'
import { fitFreeArms } from './fit-arms.mjs'

// One mesh per art profile. Keep separate touching volumes apart when
// extracting the field, so e.g. a thigh has no triangles pinned to its
// neighbour. Vertex positions and landmarks are in units of stature.
// Palette: pelvis/torso then thigh, shank, foot, upper arm, forearm,
// palm on the left and the same six on the right.
const path = 'docs/studies/05-figures/walk/'
mkdirSync(path, { recursive: true })
function bake(spec) {
  const { name, height, frame } = spec
  const { root, neck, limbs } = landmarks(spec)
  const { visibleGroups } = compileField(greeting('surface', [spec]))
  const groups = visibleGroups.map((g) => [g.shapes[0].layerId.split('_').at(-1), g])
  const used = new Set()
  const vertices = [],
    triangles = [],
    p = new Vector3()
  function part(names, density, bind) {
    const box = new Box3(),
      subfield = { groups: [] }
    for (const [id, g] of groups)
      if (names.includes(id)) {
        subfield.groups.push(g)
        used.add(g)
        box.union(g.bounds)
      }
    if (!subfield.groups.length) throw Error(names.join(','))
    box.expandByScalar(0.014 * height)
    const size = box.getSize(new Vector3())
    const { positions, normals, indices } = meshSDF(
      (x, y, z) => sampleField(subfield, p.set(x, y, z)),
      [...box.min, ...box.max],
      Math.ceil((density * Math.max(...size)) / height),
    )
    if (!indices.length) throw Error('Empty ' + names)
    const base = vertices.length / 12
    for (const i of indices) triangles.push(i + base)
    for (let i = 0; i < positions.length; i += 3) {
      p.fromArray(positions, i).multiplyScalar(1 / height)
      const [a, b = a, w = 0] = bind(p)
      for (const x of p) {
        const q = Math.round(x * 20000)
        if (!(Math.abs(q) < 32768)) throw Error('Out of range')
        vertices.push(q & 255, (q >> 8) & 255)
      }
      for (let k = i; k < i + 3; k++) vertices.push(Math.round(normals[k] * 127) & 255)
      vertices.push(a, b, Math.round(w * 255))
    }
  }
  const ramp = (x, a, b) => MathUtils.smoothstep(x, a, b)
  part(['Skull', 'Eyes', 'Features', 'Hair', 'Locks', 'Nape'], 230, () => [1])
  part(['SurfaceMarks', 'Pelvis', 'Back', 'Torso', 'Flanks'], 118, (p) => [0, 1, ramp(p.y, 0.53, 0.76)])
  for (const { s, hip, knee, ankle, elbow, wrist } of limbs) {
    const side = s > 0 ? 'L' : 'R',
      leg = s > 0 ? 2 : 8,
      arm = leg + 3
    part(['Shank' + side, 'Leg' + side, 'Foot' + side], 132, (p) => {
      if (p.y > hip[1] - 0.1) return [leg, 0, ramp(p.y, hip[1] - 0.1, hip[1] + 0.025)]
      if (p.y > knee[1] - 0.09) return [leg + 1, leg, ramp(p.y, knee[1] - 0.055, knee[1] + 0.063)]
      return [leg + 2, leg + 1, ramp(p.y, ankle[1] - 0.012, ankle[1] + 0.046)]
    })
    part(['Arm' + side, 'Palm' + side], 172, (p) => {
      if (p.z > wrist[2] - 0.04) return [arm + 1, arm + 2, ramp(p.z, wrist[2] - 0.036, wrist[2] + 0.026)]
      return [arm, arm + 1, ramp(p.z - elbow[2] - (p.y - elbow[1]), -0.074, 0.078)]
    })
  }
  if (used.size !== groups.length) throw Error(groups.filter(([, g]) => !used.has(g)).map(([id]) => id))
  const n = vertices.length / 12
  if (n >= 65536) throw Error('Index overflow')
  const data = Buffer.alloc(8 + vertices.length + 2 * triangles.length)
  data.write('LGW1')
  data.writeUInt32LE(n, 4)
  data.set(vertices, 8)
  triangles.forEach((i, k) => data.writeUInt16LE(i, 8 + vertices.length + 2 * k))
  console.log(name, n, triangles.length / 3, data.length)
  writeFileSync(path + name + '.bin', data)
  return {
    name,
    height,
    frame: { hips: frame.hips, shoulders: frame.shoulders },
    root,
    neck,
    limbs: limbs.map(({ s, hip, knee, ankle, shoulder, elbow, wrist }) => ({
      s,
      hip,
      knee,
      ankle,
      shoulder,
      elbow,
      wrist,
    })),
  }
}
const castList = all.map((p) => fitFreeArms(bake(posed(p))))
writeFileSync(path + 'cast.json', JSON.stringify(castList) + '\n')
