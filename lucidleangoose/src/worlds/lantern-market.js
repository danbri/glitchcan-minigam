// A lantern market for the shared characters: the demo of src/engine/characters/,
// in the open part of Jubilee Park, Canary Wharf (#london?chars=150&view=market).
// Rows of stalls with lanterns on lines and goods on the counters, benches, and
// the gates and doors the people come from and go to. Everybody is fictional
// (no names, no real addresses): a home is a park gate they leave by, a work
// place a door of a tower nearby (by its map footprint, not by any real tenant).
// Options (hash query): chars=<n> (0..600; 0 is the stalls alone), charbrain=rules|agent,
// charhour=<0..24> (start hour, default 19), charrate=<game hours a real minute, default 1>.
// Docs: docs/characters-20261215.md, section 6.
import { BoxGeometry, Color, Euler, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from 'three'
import { createCharacters, placeIndex } from '../engine/characters/system.js'
import { createBodies, pxPerMetre } from '../engine/characters/body.js'
import { hash01 } from '../engine/characters/gait.js'
import { awningCanvas } from '../engine/awning.js'
import { zoneOffsetMs } from '../engine/time-systems.js'

/** Ground of the park in the London model (QUAY + 0.09 m, london.js). */
export const PARK_Y = 3.89
/** The open ground of Jubilee Park in local metres (x east, z south; public/london/map.json, park 36). */
export const MARKET = Object.freeze({ x0: 27, z0: 137, x1: 103, z1: 185 })

/** Options from a hash like '#london?chars=150&charbrain=agent'. Null when the market is off. */
export function marketOptions(hash = globalThis.location?.hash ?? '') {
  const q = new URLSearchParams(String(hash).split('?')[1] ?? '')
  if (!q.has('chars') && q.get('view') !== 'aisle') return null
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
          lanterns: [-0.8, 0.8].map((o) => [x + o, ground + 2.4, rz + fz * (depth * 0.5 - 0.05), 0.3 + 0.1 * hash01(seed, n, 52)]),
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

/** The goods on a stall's counter: crates along its back half, a heap of fruit or veg in each (pure data, metres).
 * [{ box: [x, y, z, sx, sy, sz], fruit: [[x, y, z, r], ...], hue }] for a stall place. */
export function stallGoods(st, ground = PARK_Y, seed = 7) {
  const fz = Math.cos(st.face)
  const top = ground + 0.95
  const out = []
  // three crates 0.62 m apart, toward the back of the counter (the loose things lie at the front)
  for (let k = -1; k <= 1; k++) {
    const x = st.x + k * 0.72, z = st.z - fz * 0.22
    const h = hash01(seed, Math.round(st.x * 10) + k, 71)
    // apples, oranges, greens, plums, lemons, onions: the heap's colour
    const hue = [0.0, 0.07, 0.28, 0.8, 0.14, 0.09][Math.floor(h * 6)]
    const fruit = []
    for (let i = 0; i < 7; i++) {
      const a = hash01(seed, Math.round(st.x * 10) + k, 80 + i), b = hash01(seed, Math.round(st.x * 10) + k, 90 + i)
      fruit.push([x + (a - 0.5) * 0.4, top + 0.13 + 0.04 * (i % 3), z + (b - 0.5) * 0.24, 0.045 + 0.015 * a])
    }
    out.push({ box: [x, top + 0.07, z, 0.56, 0.14, 0.36], fruit, hue })
  }
  return out
}

/** Stalls, lines, benches, the paved lanes and the goods as four instanced draws (metres; the caller scales). */
export function marketMeshes(places, ground) {
  const group = new Group()
  group.name = 'Lantern market'
  const box = new BoxGeometry(1, 1, 1)
  const wood = new MeshStandardMaterial({ roughness: 0.85 })
  const stalls = places.byKind('stall'),
    benches = places.byKind('bench')
  // the lanes are paved, with a kerb on each side (two lanes: a slab and two kerbs each)
  const lanes = [...new Set(stalls.map((st) => Number(st.id.split(':')[1][0])))]
  const parts = new InstancedMesh(box, wood, stalls.length * 9 + benches.length * 3 + lanes.length * 3)
  const goods = stalls.map((st) => stallGoods(st, ground))
  const fruitCount = goods.reduce((n, g) => n + g.reduce((m, c) => m + c.fruit.length, 0), 0)
  const fruit = new InstancedMesh(new SphereGeometry(1, 8, 5), new MeshStandardMaterial({ roughness: 0.55 }), Math.max(1, fruitCount))
  fruit.name = 'Lantern market · goods'
  const cloth = new InstancedMesh(awningCanvas(6, 4), new MeshStandardMaterial({ roughness: 0.9, side: 2, vertexColors: true }), stalls.length)
  const lines = new InstancedMesh(box, new MeshBasicMaterial({ color: '#2b2118' }), stalls.length)
  parts.name = 'Lantern market · stalls'
  cloth.name = 'Lantern market · awnings'
  lines.name = 'Lantern market · lantern lines'
  const m = new Matrix4(),
    q = new Quaternion(),
    s = new Vector3(),
    p = new Vector3(),
    c = new Color()
  const tiltFrame = new Euler()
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
    // the counter top: its upper face at the counter's height (the goods and the lanterns' light lie on it)
    put(parts, i++, st.x, top - 0.03, st.z, bx1 - bx0 + 0.08, 0.06, bz1 - bz0 + 0.08, c.setHSL(0.08, 0.3, 0.42).clone())
    const tilt = 0.18
    for (const ox of [-1, 1]) for (const oz of [-1, 1]) {
      const dz = oz * ((bz1 - bz0) / 2 - 0.05)
      const height = 2.55 - (fz * dz - 0.2) * Math.tan(tilt) - 0.026
      put(parts, i++, st.x + ox * ((bx1 - bx0) / 2 - 0.05), ground + height / 2, st.z + dz, 0.07, height, 0.07, dark)
    }
    // Turn the hanging hem toward the lane on both sides.
    q.setFromEuler(tiltFrame.set(tilt, st.face, 0, 'YXZ'))
    cloth.setMatrixAt(k, m.compose(p.set(st.x, ground + 2.55, st.z + fz * 0.2), q, s.set(bx1 - bx0 + 0.3, 0.075, bz1 - bz0 + 0.9)))
    cloth.setColorAt(k, c.setHSL(st.hue, 0.67, 0.28))
    // the line the lanterns hang from
    const lz = st.lanterns[0][2]
    put(lines, k, st.x, st.lanterns[0][1], lz, bx1 - bx0 - 0.1, 0.015, 0.015)
  })
  // crates and their heaps
  let f = 0
  goods.forEach((g) =>
    g.forEach((cr) => {
      put(parts, i++, cr.box[0], cr.box[1], cr.box[2], cr.box[3], cr.box[4], cr.box[5], c.setHSL(0.09, 0.35, 0.32).clone())
      for (const [x, y, z, r] of cr.fruit) {
        put(fruit, f, x, y, z, r, r, r, c.setHSL(cr.hue, 0.7, cr.hue > 0.2 && cr.hue < 0.4 ? 0.3 : 0.42).clone())
        f++
      }
    }),
  )
  fruit.count = f
  // the paved lanes: stone slabs a little over the grass (their top 5 mm up), kerbs along their edges
  for (const li of lanes) {
    const row = stalls.filter((st) => st.id.startsWith('stall:' + li))
    const zs = row.map((st) => st.z)
    const x0 = Math.min(...row.map((st) => st.box[0])) - 1.5, x1 = Math.max(...row.map((st) => st.box[2])) + 1.5
    const z0 = Math.min(...zs) - 1.4, z1 = Math.max(...zs) + 1.4
    const stone = c.setHSL(0.09, 0.08, 0.46).clone(), kerb = c.setHSL(0.09, 0.06, 0.58).clone()
    put(parts, i++, (x0 + x1) / 2, ground - 0.005, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0, stone)
    put(parts, i++, (x0 + x1) / 2, ground + 0.02, z0, x1 - x0, 0.07, 0.14, kerb)
    put(parts, i++, (x0 + x1) / 2, ground + 0.02, z1, x1 - x0, 0.07, 0.14, kerb)
  }
  benches.forEach((b) => {
    const brown = c.setHSL(0.08, 0.4, 0.3).clone()
    put(parts, i++, b.x, ground + 0.44, b.z, 1.8, 0.06, 0.45, brown)
    put(parts, i++, b.x - 0.8, ground + 0.21, b.z, 0.08, 0.42, 0.4, brown)
    put(parts, i++, b.x + 0.8, ground + 0.21, b.z, 0.08, 0.42, 0.4, brown)
  })
  parts.count = i
  for (const mesh of [parts, cloth, lines, fruit]) {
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
  // soft contact shadows under the stalls and the benches, with the people's (body.js: one draw)
  const shadows = [
    ...places.byKind('stall').map((st) => [st.x, st.z, st.width / 2 + 0.3, 0.85, 0, ground]),
    ...places.byKind('bench').map((b) => [b.x, b.z, 1.05, 0.35, 0, ground]),
  ]
  const bodies = createBodies(system, { world, shadows })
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
    // West along the southern lane, just off the line of approaching
    // walkers. The eye stands in the same collision space as the crowd.
    aisle: {
      label: 'Aisle',
      camera: toWorld([47, ground + 1.4, 172.665]),
      target: toWorld([39.09, ground + .61, 171.469]),
      min: .12,
      max: 120,
      near: .01,
      ground: (ground + .3) * scale,
      fov: 44,
      portraitZoom: 12,
    },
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
