// One rest mesh for all the copies of Ana in the same room. Only the load uses the
// processor. On each frame the vertex shader reads the 17 links of solve-gpu.js.
import { Matrix4, SphereGeometry, Vector3 } from 'three'
import { frames, pose, relaxed, mirror, two, PARTS } from '../../../docs/studies/hands/hand-skin.js'
import { arraysOf, open } from './clothes-codec.js'
import { Reflexes } from '../../../docs/studies/faces/drive.js'
import { RESTING } from '../../../docs/studies/faces/expressions.js'
import { Face, unpack } from '../../../docs/studies/faces/face.js'
import { fieldsOf, groom, hairOver, heal, strandPlace } from '../../../docs/studies/faces/hair.js'

const head = 16, chest = 1, shirt = [.030, .042, .075], trousers = [.105, .098, .092]
const mix = (a, b, t) => a + (b - a) * t
function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
async function data(file, base, gzip = false) {
  const response = await fetch(new URL(file, base))
  if (!response.ok) throw Error('Could not load ' + file)
  return gzip ? new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : response.arrayBuffer()
}

// One sRGB texture. The upper square gives the folds of the cloth. The lower
// rectangle gives skin colour from the three masks of faces/head.js (oldSkin).
async function atlas(picture, skin) {
  const read = (bytes) => createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }))
  const [cloth, face] = await Promise.all([read(picture), read(skin)])
  const size = cloth.width, canvas = new OffscreenCanvas(size, size * 1.5)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(cloth, 0, 0)
  ctx.drawImage(face, 0, size, size, size / 2)
  cloth.close()
  face.close()
  const image = ctx.getImageData(0, 0, size, canvas.height), p = image.data
  const srgb = (x) => 255 * (1.055 * x ** (1 / 2.4) - .055)
  const cut = 4 * size * size
  for (let i = 0; i < cut; i += 4) {
    const l = .3 * p[i] + .6 * p[i + 1] + .1 * p[i + 2]
    p[i] = p[i + 1] = p[i + 2] = Math.min(244, Math.max(136, l))
  }
  for (let i = cut; i < p.length; i += 4) {
    const tone = .5 + p[i] / 255, mask = p[i + 1] / 255, brow = .90 * p[i + 2] / 255
    const red = Math.max(0, mask - .16) * mix(.35, 1, smooth(.4, .62, mask))
    const lip = smooth(.34, .84, mask)
    p[i] = srgb(mix(.58 * tone, .030, brow))
    p[i + 1] = srgb(mix(.335 * tone * (1 - .47 * red) * (1 - .45 * lip), .016, brow))
    p[i + 2] = srgb(mix(.24 * tone * (1 - .5 * red) * (1 - .30 * lip), .010, brow))
  }
  ctx.putImageData(image, 0, 0)
  return canvas.transferToImageBitmap()
}

// Fit the dressed fingers once to the bent contact capsules of body 2.
// Use the shared hand model at zero solver flexion. At run time the index,
// middle group and opposing thumb move with solved links 5, 6 and 7.
function handsAtRest(rest) {
  const matrix = new Float32Array(2 * PARTS * 12)
  const wrist = new Vector3(...rest[4])
  const flex = Math.atan2(.0222, .0704)
  const tip = new Vector3(...rest[7]).sub(wrist).add(new Vector3(0, -.0764, .0222))
  const right = two(1, flex, flex, tip.toArray(), new Vector3(-.008, 0, 0))
  ;[right, mirror(relaxed(1, .035))].forEach((bones, side) => {
    const at = [wrist.x, wrist.y, side ? -wrist.z : wrist.z]
    const palm = new Matrix4().makeTranslation(...at)
    pose(matrix, 12 * side * PARTS, bones.map(b => b.premultiply(palm)), side, at, 1)
  })
  return matrix
}

function alignHands(a, rest) {
  const m = handsAtRest(rest)
  for (let i = 0; i < a.pos.length / 3; i++) {
    const p = a.pos.subarray(3*i, 3*i+3), n = a.nor.subarray(3*i, 3*i+3)
    let q, normal
    for (let j = 6*i; j < 6*i+6; j++) {
      const b = a.bone[j]-45, w = a.wt[j]
      if (!w || b < 0 || b >= 2*PARTS) continue
      q ??= [...p]
      normal ??= [...n]
      for (let r = 0; r < 3; r++) {
        const k = b*12+r*4
        q[r] += w*(m[k]*p[0]+m[k+1]*p[1]+m[k+2]*p[2]+m[k+3]-p[r])
        normal[r] += w*(m[k]*n[0]+m[k+1]*n[1]+m[k+2]*n[2]-n[r])
      }
    }
    if (q) { p.set(q); n.set(normal) }
  }
}

// Combine the auxiliary bones of rummage/twist.js and figure.js into their
// parent links. The elbows and belt lie halfway between two links.
function influences(a, i) {
  const w = new Map()
  function add(b, v) { w.set(b, (w.get(b) ?? 0) + v) }
  for (let j = 6 * i; j < 6 * i + 6; j++) {
    const b = a.bone[j], v = a.wt[j]
    if (!v) continue
    if (b < 17) add(b, v)
    else if (b < 45) add([2, 8, 3, 9][Math.floor((b - 17) / 7)], v)
    else if (b < 77) {
      const digit = (b-45)%16
      const link = digit === 0 ? 4 : digit <= 3 ? 5 : digit <= 12 ? 6 : 7
      const half = b >= 61 && digit%3 === 1
      if (half) add(4, .5*v)
      add(link, half ? .5*v : v)
    }
    else if (b < 110) add(9, v)
    else {
      const lo = [2, 8, 0][b - 110]
      add(lo, v / 2)
      add(lo + 1, v / 2)
    }
  }
  return [...w].sort((a, b) => b[1] - a[1]).slice(0, 4)
}

function body(mesh, a) {
  // At the join of two materials a vertex needs both a textured and a
  // plain copy. Keep only points used by the dressed triangles.
  for (const [material, index] of a.lists) {
    const ids = new Map()
    for (const i of index) {
      if (!ids.has(i)) {
        const part = a.part[i], p = a.pos.subarray(3 * i, 3 * i + 3)
        let rgb = a.tint.subarray(3 * i, 3 * i + 3), uv
        if (part === 1) rgb = [.55, .315, .225]
        if (part === 2 || part === 3) {
          const dye = part === 2 ? shirt : trousers, mean = part === 2 ? .60 : .72
          const wash = .3 * rgb[0] + .6 * rgb[1] + .1 * rgb[2]
          const shade = material < 0 ? (wash / mean) ** (part === 2 ? 1.5 : 1.6) : 1 / mean
          rgb = dye.map(v => v * shade)
          if (material >= 0) uv = [a.uv[2 * i], a.uv[2 * i + 1] * 2 / 3]
        }
        const id = mesh.point(p, a.nor.subarray(3 * i, 3 * i + 3), rgb, influences(a, i), uv)
        if (part === 2) mesh.shirt(id)
        ids.set(i, id)
      }
      mesh.index.push(ids.get(i))
    }
  }
}

function faceMesh(mesh, face, hair) {
  const { pos, nor, common: { a } } = face, roots = hairOver(hair), ids = new Uint32Array(face.all)
  const eye = face.eyes[0].at, base = eye[1] - 15.5 * face.size, high = eye[1] - 6 * face.size
  for (const i of new Set(a.tri)) {
    const j = i < face.n ? i : a.dup[i - face.n], p = pos.subarray(3 * i, 3 * i + 3)
    // The bottom of the neck goes with the chest. Keep the chin with the head.
    const share = (1 - smooth(base, high, p[1])) * (1 - smooth(eye[0] - .052, eye[0] - .022, p[0]) * smooth(base - .02, base + .02, p[1])) * (1 - face.W[j])
    const light = (.26 + .74 * a.shade[j] / 255) * (1 - .94 * roots(p))
    const tint = a.part[j] === 1 ? [.12, .04, .045] : a.part[j] === 2 ? [.68, .38, .36] : [light, light, light]
    const uv = [a.uv[2 * i] / 65535, (2 + a.uv[2 * i + 1] / 65535) / 3]
    ids[i] = mesh.point(p, nor.subarray(3 * i, 3 * i + 3), tint, [[head, 1 - share], [chest, share]], uv)
  }
  for (const i of a.tri) mesh.index.push(ids[i])
  const ball = new SphereGeometry(1, 36, 24).rotateZ(-Math.PI / 2)
  for (const eye of face.eyes) {
    const offset = mesh.count(), normals = ball.attributes.normal
    for (let i = 0; i < normals.count; i++) {
      const n = new Vector3().fromBufferAttribute(normals, i), p = new Vector3(...eye.at).addScaledVector(n, eye.r * .992)
      const rgb = n.x > .983 ? [.006, .005, .003] : n.x > .915 ? [.06, .072, .039] : [.56, .49, .44]
      const shade = (1 - .73 * smooth(.05, .38, n.y)) * (1 - .65 * smooth(.24, .7, Math.abs(n.z)))
      const glint = .88 * Math.exp(-((n.y - .14) ** 2 + (n.z - .11) ** 2) / .002)
      mesh.point(p.toArray(), n.toArray(), rgb.map(v => v * shade + glint))
    }
    for (const i of ball.index.array) mesh.index.push(offset + i)
  }
  ball.dispose()
}

// Use the same parting, roots, cut and waves as the full groom, with a smaller
// number of wider ribbons. Their tips taper and follow the head in this room.
function hairMesh(mesh, g) {
  const center = new Vector3(...g.frame.m([0, 3, 0]))
  for (let i = 0; i < g.N; i++) {
    const end = g.b[8 * i + 7] / 255 * g.clumps[16 * g.a[4 * i + 3] + 7]
    if (end < .03) continue
    const steps = Math.ceil(12 * end), samples = []
    for (let k = 0; k <= steps; k++) samples.push(new Vector3(...strandPlace(g, i, end * k / steps).p))
    const path = samples.map((p, k) => k === 0 || k === steps ? p : p.clone().multiplyScalar(.6).addScaledVector(samples[k - 1], .2).addScaledVector(samples[k + 1], .2))
    const tint = .62 + .86 * g.b[8 * i] / 255
    let last
    for (let k = 0; k <= steps; k++) {
      const p = path[k], t = k / steps, tangent = path[Math.min(k + 1, steps)].clone().sub(path[Math.max(0, k - 1)]).normalize()
      const n = p.clone().sub(center)
      n.y = Math.max(n.y, -.02)
      const side = tangent.clone().cross(n).normalize()
      if (last && side.dot(last) < 0) side.negate()
      last = side
      const w = .0032 * mix(.08, 1, smooth(0, .16, t)) * (1 - .94 * smooth(.68, 1, t)), shade = tint * mix(.7, 1.25, t)
      const rgb = [.039 * shade, .020 * shade, .012 * shade]
      const j = mesh.count()
      for (const s of [-1, 1]) mesh.point(p.clone().addScaledVector(side, s * w).toArray(), n.clone().normalize().addScaledVector(side, s * .23).normalize().toArray(), rgb)
      if (k) mesh.index.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  }
}

/** Flat attributes in metres in the solver's rest frame. Four links per vertex.
 * For layer 1 multiply the linear color by the sRGB atlas sample, without flipping Y. */
export async function anaMesh(rest, base = document.baseURI) {
  const [clothes, common, person, hair, skin] = await Promise.all([
    data('ana-clothes-mesh.bin', base, true), data('face.bin', base), data('ana.bin', base), data('ana.hair.bin', base), data('skin.jpg', base), frames(),
  ])
  const file = open(clothes)
  if (rest.length !== 17 || file.rests[0].some((p, i) => p.some((x, k) => Math.abs(x - rest[i][k]) > 1e-6))) throw Error('Ana needs the 17-link rest pose')
  const picture = atlas(file.picture, skin)
  const face = new Face(unpack(common), unpack(person), { uneven: 0, age: .06, wide: .955, soft: 1 })
  face.openLook = true
  // Let her lids and lips reach the calm pose before freezing the face.
  const reflex = new Reflexes(face, 31)
  reflex.resting = RESTING.Ana
  reflex.step(1 / 60)
  for (let step = 0; step < 16; step++) face.step(1 / 60)
  heal(face)
  const g = groom({ name: 'Ana' }, face, fieldsOf(unpack(hair)), 1050)
  const position = [], normal = [], color = [], joints = [], weights = [], uv = [], layer = [], index = []
  const mesh = {
    index, count: () => layer.length, shirt: i => { layer[i] += 10 },
    point(p, n, rgb, links = [[head, 1]], coords) {
      position.push(...p)
      normal.push(...n)
      color.push(...rgb)
      uv.push(...(coords ?? [0, 0]))
      const sum = links.reduce((s, pair) => s + pair[1], 0)
      for (let k = 0; k < 4; k++) {
        joints.push(links[k]?.[0] ?? 0)
        weights.push((links[k]?.[1] ?? 0) / sum)
      }
      return layer.push(+!!coords) - 1
    },
  }
  const dressed = arraysOf(file, false)
  alignHands(dressed, rest)
  body(mesh, dressed)
  faceMesh(mesh, face, g)
  hairMesh(mesh, g)
  return {
    position: Float32Array.from(position), normal: Float32Array.from(normal), color: Float32Array.from(color),
    joints: Uint8Array.from(joints), weights: Float32Array.from(weights), uv: Float32Array.from(uv),
    layer: Uint8Array.from(layer), index: Uint32Array.from(index), picture: await picture,
  }
}
