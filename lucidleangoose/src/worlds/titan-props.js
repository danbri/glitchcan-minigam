// Drift City's story props and the bands in its rooms, in #titancity: the people and things a Drift story places with
// `# prop: kind @ bearing @ distance @ facing @ hue @ parameter` (drift-city/src/tales.js taleAddProp; kinds person,
// stall, ladder, radio, lamp, ferry, crates, nest, item), the clues of its `# hotspot:` tags (an item on the ground
// where you would look), and the players on the stands of the Lantern Cellar and the Warmhouse club
// (src/expedition/venue.js ROOM_BAND). Placement is Drift's: from the place's view (bearing from its heading,
// distance in metres, facing 0 toward the camera), kept inside a room's walls (roomClamp), standing on the place's
// floor (Drift's y - 1.7).
//
// The people are the shared parametric person (src/engine/characters/person-field.js: personProgram at Drift's
// pose, standing or seated, tessellated as the crowd's far bake), coloured by the character module's palette from
// Drift's hue. BAKED, not the live SDF the crowd draws near the eye: they stand still, as Drift's props do (Drift
// moves only their breath). The things are box stand-ins of Drift's propSDF kinds except the stall (Drift's tea
// stall, titan-forms.js). Docs: docs/titan-world-20261214.md section 11.12.2.
import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Uint32BufferAttribute, Vector3 } from 'three'
import { JOINT_COUNT, poseInto } from '../engine/characters/gait.js'
import { ALL_FEATURES, FEATURE, personProgram, personSignals, tessellatePerson, SLOTS, hslToRgb, standSignals } from '../engine/characters/person-field.js'
import { bakeTitanForm } from './titan-forms.js'
import { onSphere, tiltAt } from './titan-terrain.js'

const DEG = Math.PI / 180
/** Drift's prop kinds (tales.js PROP_KINDS). */
export const PROP_KINDS = Object.freeze({ person: 0, stall: 1, ladder: 2, radio: 3, lamp: 4, ferry: 5, crates: 6, nest: 7, item: 8 })
/**
 * Drift's players on the stands, in the room's own axes (x forward from the door, z to the right, y up from the
 * floor): [x, y, z, facing (0 toward the far end, pi/2 to the right), hue, pose (0 stand, 2 sit, 4 drums)]
 * (src/expedition/venue.js ROOM_BAND; kinds 3 the Lantern Cellar, 4 the Warmhouse club).
 */
export const ROOM_BAND = Object.freeze({
  3: [[12.4, 0.3, 0.15, 1.57, 0.62, 4], [12.75, 0.3, -1.05, 3.14, 0.08, 0], [11.65, 0.3, -0.2, 3.14, 0.35, 0]],
  4: [[24.6, 0.7, 1.75, 1.57, 0.7, 4], [23.75, 0.7, 1.15, 3.14, 0.15, 0], [24.05, 0.7, -2.8, 0.0, 0.9, 2]],
})
/** The walls of Drift's rooms (tales.js ROOMS: x0..x1, half width, the club's round), by kind. */
export const ROOM_WALLS = Object.freeze({
  1: { x0: -1.3, x1: 8.8, hw: 3.0 },
  2: { x0: -1.3, x1: 19.6, hw: 4.3 },
  3: { x0: -1.3, x1: 13.2, hw: 4.8 },
  4: { x0: -2.8, x1: 26.5, hw: 14.5, round: [12, 15.2] },
})
/** Drift's roomClamp: a point (room x, z) kept inside the walls, margin m. */
export function roomClamp(R, x, z, m) {
  x = Math.min(R.x1 - m, Math.max(R.x0 + m, x))
  z = Math.min(R.hw - m, Math.max(-R.hw + m, z))
  if (R.round) {
    const dx = x - R.round[0],
      d = Math.hypot(dx, z),
      rr = R.round[1] - m
    if (d > rr) {
      x = R.round[0] + (dx * rr) / d
      z = (z * rr) / d
    }
  }
  return [x, z]
}

/**
 * One `# prop:` value at a place (Drift's taleAddProp): { kind, x, z, y, yaw, hue, param, room } with x, z in
 * Drift's local metres (or room metres when `room`), y the floor (Drift's place y - 1.7, or 0 in a room), yaw the
 * turn about the up axis that faces the prop's +z the way Drift faces it. null for an unknown kind.
 */
export function placeProp(place, value, clue = null) {
  const f = String(value).split('@').map((s) => s.trim())
  const kind = PROP_KINDS[f[0]]
  if (kind === undefined || !place) return null
  const bearing = (+f[1] || 0) * DEG,
    dist = +f[2] || 5,
    facing = (+f[3] || 0) * DEG
  const R = place.room ? ROOM_WALLS[place.room] : null
  if (R) {
    // in a room, everything stands inside its walls; room axes (x forward, z right), camera at the door
    const [lx, lz] = roomClamp(R, Math.cos(bearing) * dist, Math.sin(bearing) * dist, kind === 8 ? 0.6 : 0.9)
    const toCam = Math.atan2(-lz, -lx)
    return { kind, x: lx, z: lz, y: 0, yaw: Math.PI / 2 - (toCam + facing), hue: +f[4] || 0, param: +f[5] || 0, room: place.id, clue }
  }
  const a = place.yaw + bearing
  const x = place.x + Math.cos(a) * dist,
    z = place.z + Math.sin(a) * dist
  const toCam = Math.atan2(place.z - z, place.x - x)
  return { kind, x, z, y: place.y - 1.7, yaw: Math.PI / 2 - (toCam + facing), hue: +f[4] || 0, param: +f[5] || 0, room: null, clue }
}

/** A clue's prop (Drift's taleTags hotspot: an item on the ground where you would look for it). */
export function clueProp(place, h, hsh) {
  const dist = Math.min(14, Math.max(1.4, 1.7 / Math.tan(Math.max(-(+h.elevDeg) * DEG, 0.05))))
  const seed = hsh(h.v.length * 31 + h.v.charCodeAt(0), 7, 930)
  return placeProp(place, 'item @ ' + h.bearingDeg + ' @ ' + dist.toFixed(2) + ' @ 0 @ ' + seed.toFixed(3) + ' @ 0', h.v)
}

// ---- the bakes ----

const personCache = new Map()
/** The shared person (person-field.js), standing (sit 0) or seated (sit 1), as the crowd's far bake. */
function personBake(sit) {
  if (personCache.has(sit)) return personCache.get(sit)
  const stand = standSignals()
  const b = stand.body
  const w = new Float32Array(JOINT_COUNT * 3)
  poseInto(w, b, { walk: 0, t: 0, speed: 0, sit, seat: 0.45 })
  const palette = Object.fromEntries(SLOTS.map((n, i) => [n, [i / 16, 0, 0]]))
  const signals = sit ? personSignals({}, w, b, { look: { outfit: 'casual', features: ALL_FEATURES }, palette }) : stand
  const bake = tessellatePerson(personProgram('mid', signals), { sides: 6, rings: 4 })
  personCache.set(sit, bake)
  return bake
}
/** A prop person's colours by slot from Drift's hue (the coat) and a hash: the character module's HSL rules. */
function personColours(hue, seed) {
  const r = (k) => {
    const x = Math.sin((seed + 1) * 12.9898 + k * 78.233) * 43758.5453
    return x - Math.floor(x)
  }
  const skinL = 0.28 + 0.5 * r(1)
  return {
    skin: hslToRgb(0.06 + 0.03 * r(2), 0.35 + 0.2 * r(3), skinL),
    upper: hslToRgb(hue, 0.3, 0.3),
    lower: hslToRgb(0.55 + 0.2 * r(7), 0.1 + 0.3 * r(8), 0.14 + 0.25 * r(9)),
    hair: hslToRgb(0.07 + 0.05 * r(13), 0.3 + 0.3 * r(14), 0.08 + 0.45 * r(15) * r(15)),
    shoe: hslToRgb(0.08, 0.25, 0.1),
    coat: hslToRgb(hue, 0.3, 0.3),
    hat: hslToRgb((hue + 0.33) % 1, 0.45, 0.35),
    glass: [0.05, 0.08, 0.1],
    card: [0.55, 0.4, 0.24],
  }
}
const box = (sx, sy, sz, y = 0, x = 0, z = 0, colour = [0.3, 0.3, 0.3]) => ({ sx, sy, sz, x, y, z, colour })
/** Box stand-ins for Drift's propSDF kinds (sizes from Drift's shapes, metres; +z toward the camera). */
const THINGS = {
  2: [box(0.06, 3.2, 0.06, 0, -0.25), box(0.06, 3.2, 0.06, 0, 0.25), ...[0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8].map((y) => box(0.56, 0.04, 0.04, y))].map((b) => ({ ...b, colour: [0.45, 0.4, 0.33] })),
  3: [box(0.34, 0.22, 0.14, 0.9, 0, 0, [0.12, 0.12, 0.13]), box(0.5, 0.9, 0.4, 0, 0, 0, [0.25, 0.2, 0.15])],
  4: [box(0.08, 2.6, 0.08, 0, 0, 0, [0.15, 0.15, 0.16])],
  5: [box(3, 1.4, 9, -0.3, 0, 0, [0.22, 0.24, 0.26]), box(2.4, 1.6, 3, 1.1, 0, 1, [0.6, 0.6, 0.58])],
  6: [box(0.8, 0.7, 0.8, 0, 0, 0, [0.42, 0.33, 0.22]), box(0.7, 0.6, 0.7, 0.7, 0.05, 0.05, [0.38, 0.3, 0.2]), box(0.8, 0.7, 0.8, 0, 0.95, 0.1, [0.4, 0.32, 0.21])],
  7: [box(1.1, 0.35, 1.1, 0, 0, 0, [0.28, 0.2, 0.12])],
  8: [box(0.16, 0.1, 0.12, 0, 0, 0, [0.55, 0.5, 0.42])],
}
/** Lit parts: Drift's lamp head (warm, 1, 0.75, 0.45), a radio's dial, a clue's glint. */
const GLOWS = { 4: [[0, 2.65, 0, 0.16, [1, 0.75, 0.45]]], 3: [[0.1, 0.95, 0.08, 0.03, [0.4, 1, 0.6]]], 8: [[0, 0.14, 0, 0.05, [1, 0.9, 0.6]]] }

function pushBox(out, b, M) {
  const { sx, sy, sz, x, y, z, colour } = b
  const P = [-0.5, 0.5]
  const v = new Vector3()
  const faces = [
    [0, [1, 0, 0]], [0, [-1, 0, 0]], [1, [0, 1, 0]], [1, [0, -1, 0]], [2, [0, 0, 1]], [2, [0, 0, -1]],
  ]
  const nM = new Matrix4().extractRotation(M)
  for (const [ax, n] of faces) {
    const s = n[ax]
    const u = (ax + 1) % 3,
      w = (ax + 2) % 3
    const base = out.pos.length / 3
    for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = [0, 0, 0]
      q[ax] = s * 0.5
      q[u] = P[a]
      q[w] = P[c]
      v.set(x + q[0] * sx, y + (q[1] + 0.5) * sy, z + q[2] * sz).applyMatrix4(M)
      out.pos.push(v.x, v.y, v.z)
      const nn = new Vector3(...n).applyMatrix4(nM)
      out.nor.push(nn.x, nn.y, nn.z)
      out.col.push(...colour)
    }
    out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
}
function pushBake(out, bake, M, colourOf, keep = () => true) {
  const v = new Vector3(),
    n = new Vector3()
  const nM = new Matrix4().extractRotation(M)
  const base = out.pos.length / 3
  for (let i = 0; i < bake.position.length / 3; i++) {
    v.fromArray(bake.position, i * 3).applyMatrix4(M)
    n.fromArray(bake.normal, i * 3).applyMatrix4(nM)
    out.pos.push(v.x, v.y, v.z)
    out.nor.push(n.x, n.y, n.z)
    out.col.push(...colourOf(i))
  }
  const I = bake.index ?? bake.indices
  for (let t = 0; t < I.length; t += 3) if (keep(I[t])) out.idx.push(base + I[t], base + I[t + 1], base + I[t + 2])
}
function geometryOf(out) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(out.pos, 3))
  g.setAttribute('normal', new Float32BufferAttribute(out.nor, 3))
  g.setAttribute('color', new Float32BufferAttribute(out.col, 3))
  g.setIndex(new Uint32BufferAttribute(out.idx, 1))
  g.computeBoundingSphere()
  return g
}

/**
 * The props layer. parent: a group in frame metres (titan-city.js `land`); places: Drift's places by id;
 * roomFrame(id) -> { origin, quaternion } of a room place (titan-rooms.js), or null. set(list) draws a list of
 * placeProp results; the rooms' bands are drawn while their room is loaded (setBands(kinds)).
 */
export function createTitanProps({ parent, roomFrameOf, onChange = () => {} }) {
  const root = new Group()
  root.name = 'Drift City props'
  parent.add(root)
  const solid = new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, name: 'Drift props' })
  const glow = new MeshBasicMaterial({ vertexColors: true, name: 'Drift prop lights' })
  let mesh = null,
    lit = null,
    story = [],
    bands = [],
    gone = false
  const frameOf = (p) => {
    // the prop's matrix in frame metres: on the sphere at Drift's x, z (or in its room), turned by yaw
    const M = new Matrix4()
    const yawQ = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), p.yaw)
    if (p.room) {
      const F = roomFrameOf(p.room)
      if (!F) return null
      const o = new Vector3(p.x, p.y, p.z).applyQuaternion(F.quaternion).add(new Vector3(...F.origin))
      return M.compose(o, F.quaternion.clone().multiply(yawQ), new Vector3(1, 1, 1))
    }
    const o = new Vector3(...onSphere(p.x, p.z, p.y))
    return M.compose(o, tiltAt(p.x, p.z, new Quaternion()).multiply(yawQ), new Vector3(1, 1, 1))
  }
  function rebuild() {
    if (gone) return 0
    if (mesh) root.remove(mesh), mesh.geometry.dispose()
    if (lit) root.remove(lit), lit.geometry.dispose()
    mesh = lit = null
    const out = { pos: [], nor: [], col: [], idx: [] },
      gl = { pos: [], nor: [], col: [], idx: [] }
    let n = 0
    for (const p of [...story, ...bands]) {
      const M = frameOf(p)
      if (!M) continue
      n++
      if (p.kind === 0) {
        // Drift's poses: 2, 4, 5 seated; the others standing
        const sit = p.param === 2 || p.param === 4 || p.param === 5 ? 1 : 0
        const bake = personBake(sit)
        const pal = personColours(p.hue, Math.round(p.hue * 997) + n)
        // Drift's hats (poses 1, 5, 6); the bake carries every feature, the other features are left out
        const hat = p.param === 1 || p.param === 5 || p.param === 6 ? FEATURE.Hat : 0
        pushBake(out, bake, M, (i) => pal[SLOTS[bake.panel[i * 4]]] ?? [0.5, 0.5, 0.5], (i) => !bake.panel[i * 4 + 1] || bake.panel[i * 4 + 1] & hat)
        // a seat under a seated figure (Drift seats them on the room's chairs and stools)
        if (sit) pushBox(out, box(0.42, 0.45, 0.42, 0, 0, -0.1, [0.2, 0.15, 0.1]), M)
      } else if (p.kind === 1) {
        const s = bakeTitanForm('teaStall', 14)
        pushBake(out, { position: s.positions, normal: s.normals, index: s.indices }, M, (i) => [s.colors[i * 3], s.colors[i * 3 + 1], s.colors[i * 3 + 2]])
      } else for (const b of THINGS[p.kind] ?? []) pushBox(out, b, M)
      for (const [x, y, z, r, c] of GLOWS[p.kind] ?? []) pushBox(gl, box(2 * r, 2 * r, 2 * r, y - r, x, z, c.map((v) => v * 2)), M)
    }
    if (out.idx.length) {
      mesh = new Mesh(geometryOf(out), solid)
      mesh.name = 'Drift props'
      mesh.frustumCulled = false
      root.add(mesh)
    }
    if (gl.idx.length) {
      lit = new Mesh(geometryOf(gl), glow)
      lit.name = 'Drift prop lights'
      lit.frustumCulled = false
      root.add(lit)
    }
    onChange()
    return n
  }
  return {
    root,
    /** Draw the story's props (placeProp results). */
    set(list) {
      story = list.filter(Boolean)
      return rebuild()
    },
    /** The bands of the loaded rooms (by Drift's room kind): their players on the stands. */
    setBands(rooms) {
      bands = []
      for (const { id, kind } of rooms)
        for (const m of ROOM_BAND[kind] ?? []) bands.push({ kind: 0, x: m[0], y: m[1], z: m[2], yaw: Math.PI / 2 - m[3], hue: m[4], param: m[5], room: id })
      return rebuild()
    },
    stats: () => ({ story: story.length, band: bands.length, vertices: mesh ? mesh.geometry.attributes.position.count : 0 }),
    dispose() {
      story = bands = []
      rebuild()
      gone = true
      parent.remove(root)
    },
  }
}
