// The default body of the shared characters: every bone a tapered capsule and
// every head a sphere, all people in two instanced draws (limbs, heads), plus
// coat hems and bags from the secondary physics. Level of detail: near and mid
// people get every bone; far people one capsule and a head; hidden people nothing.
// Other bodies (an SDF figure, a splat, a skinned mesh) can read the same world
// poses (system.people[i].world, gait.js JOINTS). three.js; metres inside root,
// which the world scales and places. Docs: docs/characters-20261215.md, section 5.
import {
  CapsuleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import { BONES, J } from './gait.js'

const PER_PERSON = BONES.length + 3 // bones, coat hem, bag strap, bag

/** createBodies(system, { max }) -> { root, update(), dispose(), counts } */
export function createBodies(system, { max = system.people.length } = {}) {
  const root = new Group()
  root.name = 'Characters'
  const limbGeo = new CapsuleGeometry(0.5, 1, 2, 7)
  // the capsule runs from y = -1 to 1 (two units with its caps): put its base at the origin
  limbGeo.translate(0, 1, 0)
  const headGeo = new SphereGeometry(1, 12, 8)
  const cloth = new MeshStandardMaterial({ roughness: 0.82, metalness: 0 })
  const skin = new MeshStandardMaterial({ roughness: 0.6, metalness: 0 })
  const limbs = new InstancedMesh(limbGeo, cloth, max * PER_PERSON + 64)
  const heads = new InstancedMesh(headGeo, skin, max * 2 + 8)
  limbs.name = 'Characters · limbs'
  heads.name = 'Characters · heads'
  for (const m of [limbs, heads]) {
    m.frustumCulled = false
    m.count = 0
    root.add(m)
  }
  // lanterns (glowing) and props of the places, if the system has any
  const glowGeo = new SphereGeometry(1, 10, 6)
  const lanternMat = new MeshBasicMaterial({ color: '#ffb35c' })
  const lanternMesh = new InstancedMesh(glowGeo, lanternMat, Math.max(1, system.lanterns.length))
  lanternMesh.name = 'Characters · lanterns'
  const propMesh = new InstancedMesh(headGeo, new MeshStandardMaterial({ roughness: 0.5 }), Math.max(1, system.props.length))
  propMesh.name = 'Characters · loose things'
  for (const m of [lanternMesh, propMesh]) {
    m.frustumCulled = false
    root.add(m)
  }
  const c = new Color()
  // lanterns of a given colour (a place's lantern list may name one): the colour per instance, brighter for the bloom
  if (system.lanterns.some((l) => l.color)) {
    lanternMat.color.set('#ffffff')
    system.lanterns.forEach((l, i) => lanternMesh.setColorAt(i, c.set(l.color ?? '#ffb35c').multiplyScalar(l.color ? 2.4 : 1)))
    lanternMesh.instanceColor.needsUpdate = true
  }
  system.props.forEach((q, i) => propMesh.setColorAt(i, c.setHSL((0.02 + 0.12 * ((i * 0.37) % 1)) % 1, 0.75, 0.45)))
  if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true

  const m4 = new Matrix4()
  const a = new Vector3(), b = new Vector3(), u = new Vector3(), x = new Vector3(), z = new Vector3()
  const up = new Vector3(0, 1, 0)
  const colours = system.people.map((p) => {
    const col = (h) => new Color().setHSL(h[0], h[1], h[2])
    return { skin: col(p.colours.skin), top: col(p.colours.top), legs: col(p.colours.legs), coat: col(p.colours.coat), hair: col(p.colours.hair) }
  })
  const boneColour = (k, pc, coat) => (k <= 1 || k === 12 ? (coat ? pc.coat : pc.top) : k <= 5 ? (coat && k % 2 === 0 ? pc.coat : pc.top) : k <= 9 || k === 13 ? pc.legs : pc.legs)

  // a capsule from a to b with radius r (metres)
  function segment(mesh, i, ax, ay, az, bx, by, bz, r, colour) {
    a.set(ax, ay, az)
    b.set(bx, by, bz)
    u.subVectors(b, a)
    const len = u.length()
    if (len < 1e-5) u.set(0, 1, 0)
    else u.divideScalar(len)
    x.crossVectors(Math.abs(u.y) > 0.99 ? z.set(1, 0, 0) : up, u).normalize()
    z.crossVectors(x, u)
    // the capsule is two units long with caps; scale its length to len, its width to 2r
    const sy = Math.max(len, 2 * r) / 2
    m4.set(x.x * 2 * r, u.x * sy, z.x * 2 * r, ax, x.y * 2 * r, u.y * sy, z.y * 2 * r, ay, x.z * 2 * r, u.z * sy, z.z * 2 * r, az, 0, 0, 0, 1)
    mesh.setMatrixAt(i, m4)
    mesh.setColorAt(i, colour)
  }
  function sphere(mesh, i, px, py, pz, rx, ry, rz, colour, heading = 0) {
    const s = Math.sin(heading), co = Math.cos(heading)
    m4.set(co * rx, 0, s * rz, px, 0, ry, 0, py, -s * rx, 0, co * rz, pz, 0, 0, 0, 1)
    mesh.setMatrixAt(i, m4)
    if (colour) mesh.setColorAt(i, colour)
  }

  const counts = { limbs: 0, heads: 0, people: 0 }
  function update() {
    let nl = 0,
      nh = 0,
      np = 0
    const ph = system.physics
    for (const p of system.people) {
      if (p.lod === 'hidden' || p.indoors) continue
      np++
      const pc = colours[p.k]
      const H = p.body.H
      if (p.lod === 'far') {
        // one capsule from the ground to the shoulders, and the head
        segment(limbs, nl++, p.x, p.y, p.z, p.x, p.y + H * 0.8, p.z, H * 0.11, p.coat ? pc.coat : pc.top)
        sphere(heads, nh++, p.x, p.y + H * 0.91, p.z, p.body.headR, p.body.headR * 1.15, p.body.headR, pc.skin)
        continue
      }
      const w = p.world
      for (let k = 0; k < BONES.length; k++) {
        const [i0, i1, rr] = BONES[k]
        let r = rr * H
        if (k === 0) r *= 0.9 + 0.5 * p.body.weight
        if (k >= 6 && k <= 9) r *= 0.9 + 0.4 * p.body.weight
        segment(limbs, nl++, w[i0 * 3], w[i0 * 3 + 1], w[i0 * 3 + 2], w[i1 * 3], w[i1 * 3 + 1], w[i1 * 3 + 2], r, boneColour(k, pc, p.coat))
      }
      // head and hair, turned with the look
      const hx = w[J.head * 3], hy = w[J.head * 3 + 1], hz = w[J.head * 3 + 2]
      const hr = p.body.headR
      const yaw = p.heading + p.look.yaw
      sphere(heads, nh++, hx, hy, hz, hr * 0.9, hr * 1.12, hr, pc.skin, yaw)
      sphere(heads, nh++, hx - Math.sin(yaw) * hr * 0.18, hy + hr * 0.22, hz - Math.cos(yaw) * hr * 0.18, hr * 0.95, hr * 0.85, hr * 1.02, pc.hair, yaw)
      // coat hem (from the secondary physics when near; hanging straight otherwise)
      const s = p.slot >= 0 ? system.slots[p.slot] : null
      if (p.coat) {
        let ex, ey, ez
        if (s && s.hem >= 0) (ex = ph.p[s.hem * 3]), (ey = ph.p[s.hem * 3 + 1]), (ez = ph.p[s.hem * 3 + 2])
        else {
          const back = 0.06 * H
          ex = w[J.pelvis * 3] - Math.sin(p.heading) * back
          ey = Math.max(w[J.lKnee * 3 + 1], w[J.chest * 3 + 1] - p.body.torso * 1.15)
          ez = w[J.pelvis * 3 + 2] - Math.cos(p.heading) * back
        }
        segment(limbs, nl++, w[J.chest * 3], w[J.chest * 3 + 1], w[J.chest * 3 + 2], ex, ey, ez, 0.105 * H * (0.9 + 0.4 * p.body.weight), pc.coat)
      }
      if (p.bag) {
        const sx = w[J.rShoulder * 3], sy = w[J.rShoulder * 3 + 1], sz = w[J.rShoulder * 3 + 2]
        let bx, by, bz
        if (s && s.bag >= 0) (bx = ph.p[s.bag * 3]), (by = ph.p[s.bag * 3 + 1]), (bz = ph.p[s.bag * 3 + 2])
        else (bx = sx - Math.cos(p.heading) * 0.05), (by = sy - 0.42 * (H / 1.7)), (bz = sz + Math.sin(p.heading) * 0.05)
        segment(limbs, nl++, sx, sy, sz, bx, by, bz, 0.008 * H, pc.legs)
        segment(limbs, nl++, bx, by - 0.07, bz, bx, by + 0.12, bz, 0.075 * (H / 1.7), pc.hair)
      }
    }
    limbs.count = nl
    heads.count = nh
    for (const m of [limbs, heads]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    // lanterns and props
    system.lanterns.forEach((l, i) => sphere(lanternMesh, i, ph.p[l.bob * 3], ph.p[l.bob * 3 + 1], ph.p[l.bob * 3 + 2], 0.13, 0.17, 0.13))
    lanternMesh.count = system.lanterns.length
    lanternMesh.instanceMatrix.needsUpdate = true
    system.props.forEach((q, i) => sphere(propMesh, i, ph.p[q.i * 3], ph.p[q.i * 3 + 1], ph.p[q.i * 3 + 2], q.r, q.r, q.r))
    propMesh.count = system.props.length
    propMesh.instanceMatrix.needsUpdate = true
    counts.limbs = nl
    counts.heads = nh
    counts.people = np
    return counts
  }
  update()
  return {
    root,
    update,
    counts,
    dispose() {
      for (const g of [limbGeo, headGeo, glowGeo]) g.dispose()
      for (const m of [cloth, skin, lanternMat, propMesh.material]) m.dispose()
    },
  }
}
