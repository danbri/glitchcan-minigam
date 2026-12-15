// A lantern market for the shared characters: the demo of src/engine/characters/,
// in the open part of Jubilee Park, Canary Wharf (#london?chars=150&view=market).
// Rows of stalls with lanterns on lines and goods on the counters, benches, and
// the gates and doors the people come from and go to. Everybody is fictional
// (no names, no real addresses): a home is a park gate they leave by, a work
// place a door of a tower nearby (by its map footprint, not by any real tenant).
// Options (hash query): chars=<n> (0..600; 0 is the stalls alone), charbrain=rules|agent,
// charhour=<0..24> (start hour, default 19), charrate=<game hours a real minute, default 1>.
// Docs: docs/characters-20261215.md, section 6.
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import { createCharacters, placeIndex } from '../engine/characters/system.js'
import { createBodies, pxPerMetre } from '../engine/characters/body.js'
import { hash01 } from '../engine/characters/gait.js'
import { zoneOffsetMs } from '../engine/time-systems.js'

/** Ground of the park in the London model (QUAY + 0.09 m, london.js). */
export const PARK_Y = 3.89
/** The open ground of Jubilee Park in local metres (x east, z south; public/london/map.json, park 36). */
export const MARKET = Object.freeze({ x0: 27, z0: 137, x1: 103, z1: 185 })

/** Options from a hash like '#london?chars=150&charbrain=agent'. Null when the market is off. */
export function marketOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(String(hash).split('?')[1] ?? '')
  if (!q.has('chars')) return null
  const n = Math.round(Number(q.get('chars') || 150))
  if (!(n >= 0)) return null // chars=0: the market with nobody in it (the bench's baseline)
  return {
    count: Math.min(600, n),
    brain: q.get('charbrain') === 'agent' ? 'agent' : 'rules',
    hour: Number.isFinite(+q.get('charhour')) && q.get('charhour') !== null ? +q.get('charhour') : 19,
    rate: Number.isFinite(+q.get('charrate')) && q.get('charrate') !== null ? +q.get('charrate') : 1,
  }
}

/**
 * The places of the market (pure data): stalls in two lanes (two rows each, facing
 * across the lane), benches between the lanes, gates (homes) and tower doors (work).
 */
export function marketPlaces({ x0, z0, x1, z1 } = MARKET, ground = PARK_Y, seed = 7) {
  const list = []
  const lanes = [z0 + (z1 - z0) * 0.27, z0 + (z1 - z0) * 0.73]
  const pitch = 4.2,
    width = 2.6,
    depth = 1.1
  let n = 0
  for (const [li, lz] of lanes.entries())
    for (const side of [-1, 1]) {
      // a row: counters at lane +- 3.1 m, fronts toward the lane
      const rz = lz + side * 3.1
      for (let x = x0 + 6; x <= x1 - 6; x += pitch) {
        if (hash01(seed, n, 51) < 0.12) {
          n++
          continue // a gap in the row
        }
        const face = side < 0 ? 0 : Math.PI // 0 = facing +z (south)
        const fz = -side // the lane side
        const id = 'stall:' + li + (side < 0 ? 'n' : 's') + ':' + list.filter((p) => p.kind === 'stall').length
        const top = ground + 0.95
        list.push({
          id,
          kind: 'stall',
          x,
          z: rz,
          face,
          width,
          front: [x, rz + fz * (depth * 0.5 + 0.55)],
          back: [x, rz - fz * (depth * 0.5 + 0.55)],
          box: [x - width / 2, rz - depth / 2, x + width / 2, rz + depth / 2],
          counter: [x - width / 2, ground, rz - depth / 2, x + width / 2, top, rz + depth / 2],
          lanterns: [-0.8, 0.8].map((o) => [x + o, ground + 2.45, rz + fz * (depth * 0.5 + 0.15), 0.3 + 0.1 * hash01(seed, n, 52)]),
          props: [0, 1, 2].map((k) => [x - 0.7 + 0.7 * k + 0.2 * (hash01(seed, n, 53 + k) - 0.5), top + 0.07, rz + 0.15 * (hash01(seed, n, 56 + k) - 0.5), 0.06 + 0.03 * hash01(seed, n, 59 + k)]),
          hue: hash01(seed, n, 60),
        })
        n++
      }
    }
  // benches in the middle strip, facing alternately north and south
  const mz = (lanes[0] + lanes[1]) / 2
  for (let x = x0 + 9, k = 0; x <= x1 - 9; x += 9, k++) {
    const face = k % 2 ? 0 : Math.PI
    // the sitter's root is a little in front of the seat: the sitting pose puts the pelvis 0.1 m back
    const seatZ = mz + (k % 2 ? 0.1 : -0.1)
    list.push({ id: 'bench:' + k, kind: 'bench', x, z: mz, face, seat: [x, seatZ] })
  }
  // gates out of the park (homes) and doors of the towers to the north (work)
  const gates = [
    ['west', x0 - 8, (z0 + z1) / 2],
    ['north-west', x0 + 4, z0 - 6],
    ['east', x1 + 10, z0 + 20],
    ['south-east', x1 + 6, z1 + 10],
    ['south', (x0 + x1) / 2 - 20, z1 + 12],
    ['south-west', x0 - 4, z1 + 6],
  ]
  for (const [id, x, z] of gates) list.push({ id: 'home:' + id + '-gate', kind: 'home', x, z, door: true })
  list.push({ id: 'work:tower-door-1', kind: 'work', x: 40, z: 125, door: true })
  list.push({ id: 'work:tower-door-2', kind: 'work', x: 100, z: 134, door: true })
  return placeIndex(list, { x0, z0, x1, z1 })
}

/** Stalls, lines and benches as three instanced draws (metres; the caller scales). */
function marketMeshes(places, ground) {
  const group = new Group()
  group.name = 'Lantern market'
  const box = new BoxGeometry(1, 1, 1)
  const wood = new MeshStandardMaterial({ roughness: 0.85 })
  const stalls = places.byKind('stall'),
    benches = places.byKind('bench')
  const parts = new InstancedMesh(box, wood, stalls.length * 6 + benches.length * 3)
  const cloth = new InstancedMesh(box, new MeshStandardMaterial({ roughness: 0.9, side: 2 }), stalls.length)
  const lines = new InstancedMesh(box, new MeshBasicMaterial({ color: '#2b2118' }), stalls.length)
  parts.name = 'Lantern market · stalls'
  cloth.name = 'Lantern market · awnings'
  lines.name = 'Lantern market · lantern lines'
  const m = new Matrix4(),
    q = new Quaternion(),
    s = new Vector3(),
    p = new Vector3(),
    c = new Color()
  let i = 0
  const put = (mesh, k, x, y, z, sx, sy, sz, colour, tilt = 0) => {
    q.setFromAxisAngle(new Vector3(1, 0, 0), tilt)
    mesh.setMatrixAt(k, m.compose(p.set(x, y, z), q, s.set(sx, sy, sz)))
    if (colour) mesh.setColorAt(k, colour)
  }
  stalls.forEach((st, k) => {
    const [bx0, bz0, bx1, bz1] = st.box
    const fz = Math.cos(st.face) // +1: the front is +z
    const top = ground + 0.95
    const dark = c.setHSL(0.07, 0.35, 0.22).clone()
    put(parts, i++, st.x, ground + 0.45, st.z, bx1 - bx0, 0.9, bz1 - bz0, dark)
    put(parts, i++, st.x, top + 0.03, st.z, bx1 - bx0 + 0.08, 0.06, bz1 - bz0 + 0.08, c.setHSL(0.08, 0.3, 0.42).clone())
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(parts, i++, st.x + ox * ((bx1 - bx0) / 2 - 0.05), ground + 1.25, st.z + oz * ((bz1 - bz0) / 2 - 0.05), 0.07, 2.5, 0.07, dark)
    // the awning tips down toward the lane
    put(cloth, k, st.x, ground + 2.55, st.z + fz * 0.2, bx1 - bx0 + 0.3, 0.04, bz1 - bz0 + 0.9, c.setHSL(st.hue, 0.55, 0.42), 0.18 * fz)
    // the line the lanterns hang from
    const lz = st.lanterns[0][2]
    put(lines, k, st.x, ground + 2.45, lz, bx1 - bx0, 0.015, 0.015)
  })
  benches.forEach((b) => {
    const brown = c.setHSL(0.08, 0.4, 0.3).clone()
    put(parts, i++, b.x, ground + 0.44, b.z, 1.8, 0.06, 0.45, brown)
    put(parts, i++, b.x - 0.8, ground + 0.21, b.z, 0.08, 0.42, 0.4, brown)
    put(parts, i++, b.x + 0.8, ground + 0.21, b.z, 0.08, 0.42, 0.4, brown)
  })
  parts.count = i
  for (const mesh of [parts, cloth, lines]) {
    mesh.frustumCulled = false
    group.add(mesh)
  }
  return group
}

/**
 * Mount the market and its people on a world in metres scaled by `scale` (London: 0.1).
 * Sets world.characterSystem (the tools read it: list_characters, steer_character).
 */
export function mountLanternMarket(world, options, { scale = 0.1, ground = PARK_Y } = {}) {
  const places = marketPlaces(MARKET, ground)
  const rate = options.rate / 60 // game hours a real second
  const system = createCharacters({
    count: options.count,
    seed: 11,
    places,
    groundAt: () => ground,
    startHour: options.hour,
    hoursPerSecond: rate,
    brain: options.brain,
  })
  const root = new Group()
  root.name = 'Characters (lantern market)'
  root.scale.setScalar(scale)
  root.add(marketMeshes(places, ground))
  const bodies = createBodies(system, { world })
  root.add(bodies.root)
  world.add('characters', root)
  let clockSeen = null
  const eye = [0, 0, 0]
  const personBody = { x: 0, z: 0, r: 0.3, vx: 0, vz: 0 }
  let last = null
  world.animate((_, dt) => {
    // the world clock (set_time) sets the hour; then it runs at the market's rate
    const c = world.clock
    const key = c ? (c.instant ?? c.value ?? null) : null
    if (key !== clockSeen) {
      clockSeen = key
      if (c?.instant) {
        const ms = Date.parse(c.instant)
        const wall = ms + zoneOffsetMs(ms, 'Europe/London')
        system.setHour((wall / 3600000) % 24)
      } else if (c?.value === 'night') system.setHour(21)
      else if (c?.value === 'day') system.setHour(13)
    }
    const cam = globalThis.player?.camera
    let person = null
    if (cam) {
      const v = cam.getWorldPosition(new Vector3())
      eye[0] = v.x / scale
      eye[1] = v.y / scale
      eye[2] = v.z / scale
      // the person stands among them when the eye is at head height over the ground
      if (eye[1] - ground < 2.4) {
        personBody.vx = last ? (eye[0] - last[0]) / Math.max(dt, 1e-3) : 0
        personBody.vz = last ? (eye[2] - last[2]) / Math.max(dt, 1e-3) : 0
        personBody.x = eye[0]
        personBody.z = eye[2]
        person = personBody
      }
      last = [eye[0], eye[1], eye[2]]
    }
    system.update(dt, { eye: cam ? eye : null, personBody: person, pxPerM: pxPerMetre(cam) })
    bodies.update()
    world.revision++
  })
  world.cleanup(() => {
    system.dispose()
    bodies.dispose()
  })
  const toWorld = (m) => [m[0] * scale, m[1] * scale, m[2] * scale]
  world.characterSystem = {
    system,
    bodies,
    /** For the tools: people near the view, positions in world units. */
    characters(n = 12) {
      const cam = globalThis.player?.camera
      const v = cam ? cam.getWorldPosition(new Vector3()) : new Vector3()
      return system.list(v.x / scale, v.z / scale, n).map((c) => ({ ...c, at: toWorld([c.metres[0], c.metres[1] + 1.6, c.metres[2]]) }))
    },
    find: (id) => system.find(id),
    steer: (packet) => {
      const { id, ...rest } = packet
      return system.steer(id, rest)
    },
    /** A character's head in world units, for a follow camera. */
    head(id) {
      const p = system.find(id)
      if (!p || p.indoors) return null
      return toWorld([p.x, p.y + p.body.H * 0.93, p.z])
    },
  }
  const mx = (MARKET.x0 + MARKET.x1) / 2,
    mz = (MARKET.z0 + MARKET.z1) / 2
  return {
    system,
    viewpoint: {
      label: 'Market',
      camera: [(mx - 26) * scale, (ground + 9) * scale, (MARKET.z1 + 14) * scale],
      target: [mx * scale, (ground + 1) * scale, mz * scale],
      min: 0.25,
      max: 120,
      near: 0.02,
      ground: (ground + 0.3) * scale,
      fov: 45,
      portraitZoom: 6,
    },
  }
}
