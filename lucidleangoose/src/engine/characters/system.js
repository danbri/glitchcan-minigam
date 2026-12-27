// The character system shared by every world: identity and mind (mind.js), motion
// (start, stop, turn with limits, avoidance, noise), the gait pose (gait.js), the
// crowd's bodies (crowd.js), secondary motion and props (xpbd.js), and level of
// detail with a CPU budget. A world gives the ground (groundAt), its places and
// its clock; a body renderer (body.js) reads the poses. No three.js here.
// Metres and seconds in the world's local frame (x, z on the ground, y up).
// Docs: docs/characters-20261215.md.
import { bodyParams, cycleLength, gaitShape, hash01, J, JOINT_COUNT, poseInto } from './gait.js'
import { createPersonBody } from './person-body.js'
import { walkerSurface } from './walker-surface.js'
import { swivelArm } from './arm-clearance.js'
import { Crowd } from './crowd.js'
import { Xpbd } from './xpbd.js'
import { BROWSE_GAP, browseSlots, identity, Mind, dutyAt } from './mind.js'
import { CAPE_LENGTH, capeTop, coatClearance, HEAD_YAW, planParcel } from './person-field.js'

const { sin, cos, atan2, hypot, min, max, abs, exp, PI } = Math
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
const wrap = (a) => atan2(sin(a), cos(a))
const ease = (cur, target, rate, dt) => cur + (target - cur) * (1 - exp(-rate * dt))

// Levels by a person's height on screen (pixels; px = height x pxPerM / distance): near (full pose, feet on the
// ground, a damped coat hem, an XPBD bag, avoidance; drawn as the live SDF) from nearPx, mid (full pose; the live SDF with fewer
// primitives) from midPx, far (motion every 4th frame, no avoidance; the baked mesh posed by phase) from farPx,
// dot (motion every 16th frame) from dotPx, hidden below. A level changes 10% past its threshold (hysteresis).
// Minds think for everyone, a few each frame. pxPerM: the viewport's height over 2 tan(fov / 2) (600 px, 45 deg).
export const LOD_DEFAULTS = Object.freeze({ nearPx: 110, midPx: 36, farPx: 12, dotPx: 0.8, budgetMs: 2.5, secondary: 48, maxBand: 400, bodies: 12 })
export const PX_PER_M = 600 / (2 * Math.tan((22.5 * Math.PI) / 180))
const RANK = { near: 0, mid: 1, far: 2, dot: 3, hidden: 4 }
const LEVEL = ['near', 'mid', 'far', 'dot', 'hidden']
export const STEER_KEYS = ['move', 'look', 'say', 'emotion', 'gesture', 'goal', 'action']
/** How near a goal (m) is near enough when people already there hold a walker up, by the goal's kind. */
const NEAR_ENOUGH = { talk: 1.5, wander: 1.8, browse: 1.1, wait: 1.5, sit: 0 }
/** The cape (kg): an insulated suit cape, 1 kg for 0.25 m2 (a light 0.5 kg cape trails at 36 deg at a walk in Titan's
 * thick air and reads as a board; see the goose-crowds skill). */
const CAPE_MASS = 1
// the glider's cape (person-field.js FEATURE.Cape)
const hasCape = (p) => !!(p.dress && p.dress.features & 2048)
const MOOD_OF = { neutral: 0, happy: 0.7, curious: 0.3, sad: -0.7, angry: -0.3, surprised: 0.2, thinking: -0.1, sleepy: -0.5 }

/** Places: [{ id, kind: 'home'|'work'|'stall'|'bench'|'spot', x, z, face, door, front: [x, z], back: [x, z], seat }]. */
export function placeIndex(list, bounds) {
  const byId = new Map(list.map((p) => [p.id, p]))
  const kinds = new Map()
  for (const p of list) {
    if (!kinds.has(p.kind)) kinds.set(p.kind, [])
    kinds.get(p.kind).push(p)
  }
  return { list, bounds, get: (id) => byId.get(id), byKind: (k) => kinds.get(k) ?? [] }
}

function palette(seed) {
  const r = (k) => hash01(seed, k, 4401)
  const hsl = (h, s, l) => [h, s, l]
  const skinL = 0.28 + 0.5 * r(1)
  return {
    skin: hsl(0.06 + 0.03 * r(2), 0.35 + 0.2 * r(3), skinL),
    top: hsl(r(4), 0.35 + 0.45 * r(5), 0.3 + 0.35 * r(6)),
    legs: hsl(0.55 + 0.2 * r(7), 0.1 + 0.3 * r(8), 0.14 + 0.25 * r(9)),
    coat: hsl((r(4) + 0.4 + 0.2 * r(10)) % 1, 0.25 + 0.3 * r(11), 0.22 + 0.3 * r(12)),
    hair: hsl(0.07 + 0.05 * r(13), 0.3 + 0.3 * r(14), 0.08 + 0.45 * r(15) * r(15)),
  }
}

/**
 * createCharacters({ count, seed, places, groundAt, hourAt, brain, lod, roles })
 * places: placeIndex(...). groundAt(x, z) -> ground height (m). hourAt(t) -> hour of day 0..24.
 * brain: 'rules' (default) or 'agent' (no rule goals: characters keep the goal a tool gives, else wait).
 */
/**
 * route(x0, z0, x1, z1) -> [[x, z], ...]: optional waypoints between two points (a street grid's pavements); the
 * last is the goal's own target. Without it people walk straight to their targets (an open park, a plaza).
 * start(k, r) -> [x, z] or null: where person k starts when out of doors (r(j) a hash in 0..1 for that person).
 */
export function createCharacters(options) {
  const steps = characterSteps(options)
  let r
  while (!(r = steps.next()).done);
  return r.value
}

/** createCharacters in steps: a generator that yields every few hundred people and returns the system (a district
 * built over frames, titan-crowd.js). */
export function* characterSteps({ count = 100, seed = 1, places, groundAt = () => 0, hourAt, startHour = 19, hoursPerSecond = 1 / 60, brain = 'rules', lod = {}, roles = null, idPrefix = 'person:', route = null, start = null, gravity = 9.81, air = 1.2, indoors = false, statics = null } = {}) {
  if (!places) throw new Error('createCharacters needs places (placeIndex)')
  const L = { ...LOD_DEFAULTS, ...lod }
  const homes = places.byKind('home'), works = places.byKind('work'), stalls = places.byKind('stall'), spots = places.byKind('spot')
  if (!homes.length) throw new Error('createCharacters needs at least one home place')
  // gravity (m/s^2) and the air's density (kg/m^3: Earth 1.2, Titan 5.4) for the cloth (capes, hems, bags);
  // indoors: a room (no lope, gait.js)
  // statics: the world's shared static field (engine/contact.js: walls, trunks, building edges), when it has one
  const crowd = new Crowd({ cell: 2, statics })
  for (const p of places.list) if (p.box) crowd.addBox(...p.box, p.id)
  for (const p of places.list) if (p.circle) crowd.addCircle(p.x, p.z, p.circle, p.id)
  const physics = new Xpbd({ capacity: L.secondary * 7 + 512, links: L.secondary * 4 + 256, groundAt, gravity: -gravity })
  let rnd = (seed * 2654435761) >>> 0
  const rand = () => {
    rnd = (Math.imul(rnd ^ (rnd >>> 15), 2246822507) + 0x6d2b79f5) >>> 0
    return rnd / 4294967296
  }
  const B = places.bounds ?? { x0: -30, z0: -30, x1: 30, z1: 30 }

  // ---- the people ----
  const people = []
  let stallIndex = 0
  yield
  for (let k = 0; k < count; k++) {
    if (k % 40 === 39) yield
    const hint = roles?.[k] ?? (stalls.length && stallIndex < stalls.length && k % 5 === 0 ? 'stallholder' : undefined)
    const ident = identity(seed, k, hint)
    const home = homes[Math.floor(hash01(seed, k, 21) * homes.length)]
    let work = null
    if (ident.role === 'stallholder') work = stalls[stallIndex++ % max(1, stalls.length)] ?? null
    else if (ident.role === 'worker' && works.length) work = works[Math.floor(hash01(seed, k, 22) * works.length)]
    const id = idPrefix + k
    const body = bodyParams(seed * 1000 + k, { age: ident.age, mood: ident.mood, gravity, indoors })
    const mind = new Mind(id, ident, { home: home.id, work: work?.id ?? null })
    // start somewhere in the market, or at home if due there
    const startHome = dutyAt(ident.role, hourAt ? hourAt(0) : startHour, ident.shift) === 'home' && hash01(seed, k, 23) < 0.7
    // out of doors: at a spot (a pavement) when the world gives spots, else anywhere in the bounds
    const given = !startHome && start ? start(k, (j) => hash01(seed, k, 60 + j)) : null
    const spot = given ? { x: given[0], z: given[1] } : spots.length ? spots[Math.floor(hash01(seed, k, 24) * spots.length)] : null
    const x = startHome ? home.x : spot ? spot.x + (given ? 0 : (hash01(seed, k, 25) - 0.5) * 2) : B.x0 + (B.x1 - B.x0) * hash01(seed, k, 24)
    const z = startHome ? home.z : spot ? spot.z : B.z0 + (B.z1 - B.z0) * hash01(seed, k, 25)
    people.push({
      id,
      k,
      label: ident.role + ' ' + k,
      ident,
      body,
      mind,
      colours: palette(seed * 1000 + k),
      coat: hash01(seed, k, 26) < 0.45,
      bag: hash01(seed, k, 27) < 0.35,
      // a box in the arms (some start with one; browsing a stall can give one; it is left at home or work)
      carry: hash01(seed, k, 31) < 0.12 ? 0.8 + 0.4 * hash01(seed, k, 32) : 0,
      x, z, y: groundAt(x, z),
      vx: 0, vz: 0,
      speed: 0, pushSpeed: 0, personAdvance: 0,
      heading: hash01(seed, k, 28) * 2 * PI,
      phase: body.phase0,
      w: { walk: 0, sit: 0, talk: 0, browse: 0 },
      look: { yaw: 0, pitch: 0 },
      stumble: [0, 0], stumbleV: [0, 0],
      surge: 0, lean: 0,
      noise: [hash01(seed, k, 29) * 100, hash01(seed, k, 30) * 100],
      r: 0.19 + 0.08 * body.weight * (body.H / 1.7),
      mass: 45 + 50 * body.weight * (body.H / 1.7),
      active: !startHome,
      indoors: startHome,
      activity: startHome ? 'indoors' : 'stand',
      target: null,
      face: null,
      lod: 'hidden',
      steer: null,
      gesture: 0,
      nod: 0,
      pose: new Float32Array(JOINT_COUNT * 3),
      world: new Float32Array(JOINT_COUNT * 3),
      slot: -1,
      lastPose: -1,
    })
    if (startHome) mind.indoors = true
  }
  // children walk with a grown-up who shares their home; friends are people of the same home or work (grouped,
  // so thousands of people cost no more than a pass each)
  const byHome = new Map(), byWork = new Map()
  for (const p of people) {
    ;(byHome.get(p.mind.home) ?? byHome.set(p.mind.home, []).get(p.mind.home)).push(p)
    if (p.mind.work) (byWork.get(p.mind.work) ?? byWork.set(p.mind.work, []).get(p.mind.work)).push(p)
  }
  yield
  for (const p of people) {
    if (p.k % 100 === 99) yield
    const home = byHome.get(p.mind.home)
    if (p.ident.role === 'child') p.guardian = home.find((q) => q !== p && q.ident.role !== 'child')?.id ?? null
    for (const q of home) if (q !== p) p.mind.friends.add(q.id)
    if (p.mind.work) for (const q of byWork.get(p.mind.work)) if (q !== p) p.mind.friends.add(q.id)
  }
  const byId = new Map(people.map((p) => [p.id, p]))
  yield

  // ---- secondary motion slots (bag, cape) for near characters ----
  const slots = []
  for (let s = 0; s < L.secondary; s++) slots.push({ owner: null, bagA: -1, bag: -1, capeA: -1, capeM: -1, capeT: -1, links: [] })
  function claim(p) {
    const s = slots.find((x) => !x.owner)
    if (!s) return
    s.owner = p
    p.slot = slots.indexOf(s)
    const w = p.world
    const at = (j) => [w[j * 3], w[j * 3 + 1], w[j * 3 + 2]]
    if (p.bag) {
      const sh = at(J.rShoulder)
      s.bagA = physics.add(sh[0], sh[1], sh[2], { mass: 0 })
      s.bag = physics.add(sh[0], sh[1] - 0.4, sh[2], { mass: 1.2, radius: 0.09, friction: 0.5 })
      s.links.push(physics.link(s.bagA, s.bag, { rest: 0.42 * (p.body.H / 1.7), compliance: 2e-5 }))
    }
    if (hasCape(p)) {
      // the cape: a chain of two links from the top of the back, started where its pendulum (mid level) left it
      const top = capeTop(w, p.body, p.heading, p.dress, cv)
      const tip = p.cape ?? capeTip(p, top, 0)
      const Lc = CAPE_LENGTH * (p.body.H / 1.7)
      s.capeA = physics.add(top[0], top[1], top[2], { mass: 0 })
      s.capeM = physics.add((top[0] + tip[0]) / 2, (top[1] + tip[1]) / 2, (top[2] + tip[2]) / 2, { mass: CAPE_MASS / 2, radius: 0.03, friction: 0.3 })
      s.capeT = physics.add(tip[0], tip[1], tip[2], { mass: CAPE_MASS / 2, radius: 0.03, friction: 0.3 })
      s.links.push(physics.link(s.capeA, s.capeM, { rest: Lc / 2, compliance: 1e-6 }))
      s.links.push(physics.link(s.capeM, s.capeT, { rest: Lc / 2, compliance: 1e-6 }))
    }
  }
  function release(p) {
    const s = slots[p.slot]
    p.slot = -1
    if (!s) return
    for (const k of s.links) physics.unlink(k)
    for (const i of [s.bagA, s.bag, s.capeA, s.capeM, s.capeT]) if (i >= 0) physics.remove(i)
    Object.assign(s, { owner: null, bagA: -1, bag: -1, capeA: -1, capeM: -1, capeT: -1, links: [] })
  }

  // ---- a coat's hem: a damped pendulum in the body's frame (p.hem: [forward, side] m, p.hemV its rate) ----
  // Forced by the body's acceleration (a stop swings it forward, a start back) and the turn's centripetal
  // acceleration (it swings out of the turn), with a small trail at speed; at rest it settles under the waist. The
  // XPBD point it replaces was pushed behind the hips every frame and kept every coat leaning back about 24 degrees
  // (docs/market-critique-20261216.md). About 0.85 Hz (a 0.35 m pendulum), a third of critical damping.
  const HEM_W = Math.sqrt(9.81 / 0.35), HEM_Z = 0.35
  function hemStep(p, dt) {
    const hem = (p.hem ??= [0, 0]), v = (p.hemV ??= [0, 0])
    const fresh = p.hemFrame !== frame - 1
    p.hemFrame = frame
    const a = dt > 0 && !fresh ? (p.speed - (p.hemS0 ?? p.speed)) / dt : 0
    p.hemS0 = p.speed
    if (fresh) (hem[0] = -0.03 * p.speed), (hem[1] = v[0] = v[1] = 0)
    const trail = -0.03 * p.speed
    const ax = -clamp(a, -4, 4), az = -clamp(p.speed * (p.omega ?? 0), -4, 4)
    const h = min(dt, 1 / 30)
    for (let n = Math.ceil(dt / h - 1e-6); n > 0; n--) {
      v[0] += (-HEM_W * HEM_W * (hem[0] - trail) - 2 * HEM_Z * HEM_W * v[0] + 0.35 * ax) * h
      v[1] += (-HEM_W * HEM_W * hem[1] - 2 * HEM_Z * HEM_W * v[1] + 0.35 * az) * h
      hem[0] += v[0] * h
      hem[1] += v[1] * h
    }
  }

  // ---- the glider's cape: an XPBD chain near the eye (claim), a damped pendulum at mid level ----
  // The air's drag a kilogram of cape (1/m): 0.5 rho Cd A / m, with Cd A 0.25 m^2 (the half of the plate that is not
  // in the body's wake) and 0.5 kg of cloth. Moving at v, the cape trails at atan(D v^2 / g) behind the vertical:
  // 4 degrees on Earth at 1.3 m/s, 36 on Titan at 0.85 m/s (dense air, light gravity); standing it hangs.
  const capeDrag = (0.5 * air * 0.25) / CAPE_MASS
  const cv = [0, 0, 0]
  function capeTip(p, top, th) {
    const Lc = CAPE_LENGTH * (p.body.H / 1.7)
    return [top[0] - sin(p.heading) * Lc * sin(th), top[1] - Lc * cos(th), top[2] - cos(p.heading) * Lc * sin(th)]
  }
  // the cape's angle behind the vertical (rad) from its free edge
  function capeAngle(p, top, tip) {
    const dx = tip[0] - top[0], dy = tip[1] - top[1], dz = tip[2] - top[2]
    return atan2(-(dx * sin(p.heading) + dz * cos(p.heading)), max(1e-3, -dy))
  }
  /** One frame of a cape (after the physics step): the chain's tip near, else the pendulum. */
  function capeStep(p, dt) {
    const top = capeTop(p.world, p.body, p.heading, p.dress, cv)
    const s = p.slot >= 0 ? slots[p.slot] : null
    const a = dt > 0 ? (p.speed - (p.capeV0 ?? p.speed)) / dt : 0
    p.capeV0 = p.speed
    if (s && s.capeT >= 0) {
      p.capeFrame = frame
      const o = s.capeT * 3
      p.cape = [physics.p[o], physics.p[o + 1], physics.p[o + 2]]
      p.capeTh = capeAngle(p, top, p.cape)
      p.capeW = 0
      return
    }
    // the pendulum: a plate of length Lc hung at its top (radius of gyration 2/3 Lc), gravity, the air's drag at the
    // body's speed and the body's acceleration; damped (cloth and air: a quarter of critical)
    const l = (2 / 3) * CAPE_LENGTH * (p.body.H / 1.7)
    // a person coming into view starts with the cape at rest for its speed
    const fresh = p.capeFrame !== frame - 1
    p.capeFrame = frame
    let th = fresh ? Math.atan((capeDrag * p.speed * p.speed) / gravity) : p.capeTh
    let w = fresh ? 0 : p.capeW
    const w0 = Math.sqrt(gravity / l)
    const h = min(dt, 1 / 30)
    for (let n = Math.ceil(dt / h - 1e-6); n > 0; n--) {
      const acc = (-gravity * sin(th) + (capeDrag * p.speed * p.speed + clamp(a, -3, 3)) * cos(th)) / l - 0.5 * w0 * w - capeDrag * l * w * abs(w)
      w += acc * h
      th = clamp(th + w * h, -0.15, 1.25)
      if (th <= -0.15 || th >= 1.25) w = 0
    }
    p.capeTh = th
    p.capeW = w
    p.cape = capeTip(p, top, th)
  }

  // ---- lanterns and props of the places (stalls) ----
  const lanterns = [] // { place, anchor, bob }
  const props = [] // { place, i, home: [x, y, z] }
  for (const st of stalls) {
    for (const l of st.lanterns ?? []) {
      const a = physics.add(l[0], l[1], l[2], { mass: 0 })
      const b = physics.add(l[0], l[1] - (l[3] ?? 0.35), l[2], { mass: 0.4, radius: 0.08 })
      physics.link(a, b, { compliance: 1e-6 })
      // an optional fifth entry is the lantern's colour (a CSS colour; body.js draws it)
      lanterns.push({ place: st.id, anchor: a, bob: b, ...(l[4] ? { color: l[4] } : {}) })
    }
    for (const q of st.props ?? []) {
      const i = physics.add(q[0], q[1], q[2], { mass: 0.3, radius: q[3] ?? 0.06, friction: 0.8 })
      props.push({ place: st.id, i, home: [q[0], q[1], q[2]], r: q[3] ?? 0.06 })
    }
    if (st.counter) physics.boxes.push(st.counter)
  }

  // ---- goals to targets (through the world's waypoints, when it gives a route) ----
  function targetOf(p, g) {
    const ft = goalTarget(p, g)
    p.via = false
    if (!ft || !route || g.kind === 'talk' || g.kind === 'follow') return ft
    if (p.pathFor !== g) {
      p.path = route(p.x, p.z, ft[0], ft[1]) ?? []
      p.pathFor = g
      // each walker its own lane, to the left of the way it goes (people going opposite ways pass, not meet)
      const lane = 0.25 + 0.9 * hash01(seed, p.k, 34)
      let px = p.x, pz = p.z
      // (a waypoint the route marks narrow, a gap between stalls: [x, z, 1], is kept to its middle)
      for (let i = 0; i < p.path.length - 1; i++) {
        const q = p.path[i]
        const dx = q[0] - px, dz = q[1] - pz
        const l = hypot(dx, dz) || 1
        px = q[0]
        pz = q[1]
        const ln = q[2] === 1 ? 0.15 * lane : lane
        p.path[i] = [q[0] + (dz / l) * ln, q[1] - (dx / l) * ln]
      }
    }
    // a waypoint is passed within 1.2 m, or within one step of a coarse (far) mover
    while (p.path.length && hypot(p.path[0][0] - p.x, p.path[0][1] - p.z) < (p.reach ?? 1.2)) {
      p.path.shift()
      p.bestGoal = null // a new leg: the give-up clock starts again
    }
    if (p.path.length > 1 || (p.path.length && hypot(p.path[0][0] - ft[0], p.path[0][1] - ft[1]) > 0.5)) {
      p.via = true
      return p.path[0]
    }
    return ft
  }
  function goalTarget(p, g) {
    if (!g) return null
    if (g.target) return g.target
    if (g.kind === 'talk' || g.kind === 'follow') {
      const q = byId.get(g.with)
      if (!q || q.indoors) return null
      if (g.kind === 'follow') return [q.x + 0.8 * cos(q.heading), q.z - 0.8 * sin(q.heading)]
      const dx = p.x - q.x, dz = p.z - q.z
      const d = hypot(dx, dz) || 1
      return [q.x + (dx / d) * 0.95, q.z + (dz / d) * 0.95]
    }
    const pl = places.get(g.place)
    if (!pl) return null
    if (g.kind === 'work' && pl.kind === 'stall') return pl.back
    if (g.kind === 'eat' && pl.front) {
      // a queue: two at the counter, the rest in a line along the front and past the stall's side
      const q = (pl.queue ??= [])
      for (let i = q.length - 1; i >= 0; i--) {
        const o = q[i].mind.goal
        if (q[i].indoors || !o || o.kind !== 'eat' || o.place !== pl.id) q.splice(i, 1)
      }
      let i = q.indexOf(p)
      if (i < 0) i = q.push(p) - 1
      p.qi = i
      const w = pl.width ?? 2
      const cx = cos(pl.face), cz = -sin(pl.face) // along the counter
      const ox = pl.front[0] - pl.x, oz = pl.front[1] - pl.z
      const ol = hypot(ox, oz) || 1
      const o = i < 2 ? (i === 0 ? -0.22 : 0.22) * w : w * 0.5 + 0.55 + 0.72 * (i - 2)
      const out = i < 2 ? 0 : 0.25
      return [pl.front[0] + o * cx + (ox / ol) * out, pl.front[1] + o * cz + (oz / ol) * out]
    }
    if (g.kind === 'browse' && pl.front) {
      // a slot along the counter, its own while the goal lasts (slots 0.9 m apart: browsers stand shoulder to
      // shoulder with room, not in each other; a spot by hash put two at one place)
      const n = browseSlots(pl)
      const taken = (pl.slotOf ??= [])
      if (g.slot == null || taken[g.slot] !== p.id) {
        const want = Math.floor(hash01(p.k, pl.x * 10 | 0, 31) * n)
        let k = -1
        for (let i = 0; i < n && k < 0; i++) if (!taken[(want + i) % n] || taken[(want + i) % n] === p.id) k = (want + i) % n
        if (k < 0) return [pl.front[0], pl.front[1]]
        // a slot whose holder no longer has a browse goal here is free
        g.slot = k
        taken[k] = p.id
      }
      const o = (g.slot - (n - 1) / 2) * BROWSE_GAP
      return [pl.front[0] + o * cos(pl.face), pl.front[1] - o * sin(pl.face)]
    }
    if (g.kind === 'sit' && pl.seat) {
      // along the bench (len m), a place each
      const o = pl.len ? (hash01(p.k, pl.x * 10 | 0, 33) - 0.5) * pl.len * 0.8 : 0
      return [pl.seat[0] + o * cos(pl.face), pl.seat[1] - o * sin(pl.face)]
    }
    return [pl.x, pl.z]
  }
  // a browse goal's slot at a counter: given back when the goal ends
  function freeSlot(p, g) {
    if (g?.kind !== 'browse' || g.slot == null) return
    const pl = places.get(g.place)
    if (pl?.slotOf?.[g.slot] === p.id) pl.slotOf[g.slot] = null
  }
  // browsers at a stall and sitters on a bench are counted (a stall's queue is its own)
  const counted = (g) => (g?.place && (g.kind === 'browse' || g.kind === 'sit') ? places.get(g.place) : null)
  // a goal over (done, given up, released): its place has one fewer
  function dropGoal(p) {
    freeSlot(p, p.mind.goal)
    const old = counted(p.mind.goal)
    if (old) old.busy = max(0, (old.busy ?? 0) - 1)
    p.mind.goal = null
  }
  function setGoal(p, g, t) {
    if (p.mind.goal?.kind === 'talk') {
      const q = byId.get(p.mind.goal.with)
      if (q?.mind.goal?.kind === 'talk' && q.mind.goal.with === p.id) q.mind.goal.until = t
    }
    // how many have a goal at each place (a stall's browsers, a bench's sitters: minds choose places not full)
    freeSlot(p, p.mind.goal)
    const old = counted(p.mind.goal)
    if (old) old.busy = max(0, (old.busy ?? 0) - 1)
    const nu = counted(g)
    if (nu) nu.busy = (nu.busy ?? 0) + 1
    p.mind.goal = g ? { ...g, since: t } : null
    p.arrived = false
    p.qi = -1
    if (g?.kind === 'wander' && !g.target) {
      // spots (a street's pavements) when the world gives them: one within 40 m, else anywhere in the bounds
      const near = spots.length ? spots.filter((s) => abs(s.x - p.x) < 40 && abs(s.z - p.z) < 40) : null
      const s = near?.length ? near[Math.floor(rand() * near.length)] : spots.length ? spots[Math.floor(rand() * spots.length)] : null
      // a point of its own near the spot (two strollers to the same spot do not aim at the same centimetre)
      const a = rand() * 2 * PI, rr = 0.7 * Math.sqrt(rand())
      g.target = p.mind.goal.target = s ? [s.x + rr * cos(a), s.z + rr * sin(a)] : [B.x0 + (B.x1 - B.x0) * rand(), B.z0 + (B.z1 - B.z0) * rand()]
    }
    if (p.indoors && g && g.kind !== 'home') {
      // come out of the door
      p.indoors = p.mind.indoors = false
      p.active = true
      p.activity = 'stand'
      const h = places.get(p.mind.home)
      if (h) {
        p.x = h.x
        p.z = h.z
      }
    }
  }

  let t = 0
  let lastHour = hourAt ? hourAt(0) : startHour
  let simClock = lastHour
  const stats = { ms: 0, poseMs: 0, physicsMs: 0, crowdMs: 0, mindMs: 0, near: 0, mid: 0, far: 0, dot: 0, hidden: 0, indoors: 0, bumps: 0, particles: 0, budgetMs: L.budgetMs, nearPx: L.nearPx, midPx: L.midPx, pxPerM: PX_PER_M }
  const events = [] // recent { t, kind, a, b }
  let person = null
  let movers = [] // big moving bodies of the world (a dragon, a giant): { id, x, z, r, vx, vz }
  let mindCursor = 0

  function react(ev) {
    const a = people[ev.a]
    // a coarse body (far, moved every few frames) only slides off a stall: it shakes nothing and knocks nothing
    if (ev.static && !a.active) return
    const other = typeof ev.b === 'number' ? people[ev.b] : null
    const hit = (p, nx, nz, s, who) => {
      // a stumble: a push the body recovers from (a damped spring), more for the lighter one
      const k = clamp(s * 0.12 * (70 / p.mass), 0, 0.22)
      p.stumbleV[0] += nx * k * 6
      p.stumbleV[1] += nz * k * 6
      // the coat's hem swings with the push (its rate in the body's frame: forward, side)
      if (p.hemV) {
        const hx = sin(p.heading), hz = cos(p.heading)
        p.hemV[0] += (nx * hx + nz * hz) * s * 0.6
        p.hemV[1] += (nx * hz - nz * hx) * s * 0.6
      }
      if (p.slot >= 0) {
        const sl = slots[p.slot]
        if (sl.bag >= 0) physics.push(sl.bag, nx * s * 1.5, 0.3 * s, nz * s * 1.5)
      }
      p.lookTo = { who, until: t + 1.6 + rand() }
      if (!p.mind.recalls('bumped', who, 20, t)) p.mind.remember(t, 'bumped', who)
      else p.mind.mood = max(-1, p.mind.mood - 0.15) // twice in a short while
    }
    if (other) {
      hit(a, -ev.nx, -ev.nz, ev.speed, other.id)
      hit(other, ev.nx, ev.nz, ev.speed, a.id)
      events.push({ t, kind: 'bump', a: a.id, b: other.id })
    } else if (ev.b === 'person') {
      hit(a, -ev.nx, -ev.nz, ev.speed * 1.5, 'the person')
      events.push({ t, kind: 'bump', a: a.id, b: 'the person' })
    } else if (ev.mover) {
      hit(a, -ev.nx, -ev.nz, ev.speed * 1.5, ev.b)
      events.push({ t, kind: 'bump', a: a.id, b: ev.b })
    } else if (ev.static) {
      // walking into a stall shakes its lanterns and can knock its goods off
      for (const l of lanterns) if (l.place === ev.b) physics.push(l.bob, ev.nx * ev.speed * 1.2, 0, ev.nz * ev.speed * 1.2)
      // a hard bump (over 1 m/s) can knock one thing off, which drops by the stall: at 0.6 m/s with half the goods
      // each time, 33 of 162 were on the grass after 5 s, rolling 3 to 5 m (docs/market-critique-20261216.md)
      if (ev.speed > 1 && rand() < 0.3) {
        const mine = props.filter((q) => q.place === ev.b)
        const q = mine[Math.floor(rand() * mine.length)]
        if (q) physics.push(q.i, ev.nx * ev.speed * 0.5, 0.5, ev.nz * ev.speed * 0.5)
      }
      if (!a.mind.recalls('bumped', ev.b, 20, t)) a.mind.remember(t, 'bumped', ev.b)
      events.push({ t, kind: 'knock', a: a.id, b: ev.b })
    }
    while (events.length > 32) events.shift()
  }

  /** Advance everything by dt seconds. eye: [x, y, z] metres in this frame (the camera), or null. */
  /** movers: [{ id, x, z, r, vx, vz }] big bodies of the world that people step round, look at and bounce off. */
  /** pxPerM: the viewport's pixels per metre at a metre's distance (PX_PER_M when not given). */
  // fullMotion keeps avoidance, contacts and the planned footfalls used by
  // pivotOnFoot running offscreen. Rendering and live anatomy still use eye.
  function update(dt, { eye = null, personBody = null, movers: moving = null, pxPerM = PX_PER_M, fullMotion = false } = {}) {
    const t0 = performance.now()
    dt = min(max(dt, 0), 0.1)
    t += dt
    frameDt = dt
    bodiesMade = 0
    stats.bodyMs = 0
    stats.bodiesMade = 0
    if (!hourAt) simClock = (simClock + dt * hoursPerSecond) % 24
    const hour = hourAt ? hourAt(t) : simClock
    let simDt = (hour - lastHour + 24) % 24
    if (simDt > 12) simDt = 0
    lastHour = hour
    person = personBody
    movers = moving ?? []

    // ---- minds: a few each frame, each thinks every 1.5 to 3.5 s ----
    const tm = performance.now()
    const ctx = { hour, places, t, rand, simDt }
    let thought = 0
    // needs move with game time; each mind takes its share when it thinks (one call, not one a frame)
    for (const p of people) p.lived = (p.lived ?? 0) + simDt
    for (let n = 0; n < people.length && thought < 24; n++) {
      const p = people[(mindCursor + n) % people.length]
      if (p.mind.next > t) continue
      p.mind.live(p.lived, p.activity)
      p.lived = 0
      thought++
      p.mind.next = t + 1.5 + 2 * rand()
      if (brain === 'agent' && p.mind.goal?.from !== 'agent') {
        if (p.mind.goal) setGoal(p, null, t)
        continue
      }
      const g = brain === 'agent' ? null : p.mind.decide(ctx, p)
      if (g) setGoal(p, g, t)
      // meet a friend: stop and talk (both), when company is wanted
      if (!p.indoors && p.mind.needs.company > 0.55 && p.mind.goal?.kind !== 'talk' && p.mind.goal?.from !== 'agent') {
        for (const j of crowd.near(people, p.x, p.z, 5, 4, p.k)) {
          const q = people[j]
          if (!p.mind.friends.has(q.id) || q.mind.goal?.from === 'agent' || q.ident.role === 'child') continue
          const qg = q.mind.goal
          if (qg?.kind === 'talk') {
            // join a talk under way: a group of up to five, round the one who was talking
            if (!qg.group || qg.group.n >= 5 || !(qg.until > t + 4)) continue
            qg.group.n++
            setGoal(p, { kind: 'talk', with: q.id, until: qg.until, group: qg.group, from: 'rules', why: 'joined friends' }, t)
            p.mind.remember(t, 'talked', q.id)
            events.push({ t, kind: 'talk', a: p.id, b: q.id })
            break
          }
          const until = t + 8 + 18 * rand()
          const group = { n: 2 }
          setGoal(p, { kind: 'talk', with: q.id, until, group, from: 'rules', why: 'met a friend' }, t)
          setGoal(q, { kind: 'talk', with: p.id, until, group, from: 'rules', why: 'met a friend' }, t)
          p.mind.remember(t, 'talked', q.id)
          q.mind.remember(t, 'talked', p.id)
          events.push({ t, kind: 'talk', a: p.id, b: q.id })
          break
        }
      }
    }
    mindCursor = (mindCursor + thought) % max(1, people.length)
    stats.mindMs = performance.now() - tm

    // ---- motion: far people move every 4th frame, dots and hidden every 16th, with that much more step and no
    // avoidance (route and schedule stepping only) ----
    for (const p of people) {
      p.moved = false
      if (p.pushSpeed) p.pushSpeed = 0
      if (p.indoors) {
        p.active = p.out = false
        continue
      }
      const coarse = !fullMotion && ((p.lod === 'far' && !p.posed) || p.lod === 'hidden' || p.lod === 'dot')
      // statics (stalls, walls) hold near and mid people; farther ones are not looked at so closely
      p.out = !coarse
      p.acc = (p.acc ?? 0) + dt
      if (coarse && (p.k + frame) % (p.lod === 'far' ? 4 : 16)) continue
      move(p, p.acc, coarse)
      // a coarse body is pushed out of stalls and walls on the frames it moves (it walked through counters before)
      p.out = true
      p.moved = true
      p.acc = 0
      // only bodies near enough to be seen as people collide (near and mid)
      if (coarse) p.active = false
    }

    // ---- bodies push each other; bumps ----
    const tc = performance.now()
    const evs = crowd.solve(people, person, 2)
    stats.bumps = evs.length
    // a body held back by others or a stall slows down rather than pushing on
    for (const p of people) {
      if (!p.active || dt <= 0 || p.ox == null) continue
      const back = ((p.x - p.ox) * sin(p.heading) + (p.z - p.oz) * cos(p.heading)) / dt
      if (back < 0) p.speed = max(0, p.speed + 0.5 * back)
      // held up for a second while wanting to walk: squeeze past (the crowd's radius shrinks), then let go
      const held = p.activity === 'walk' && p.speed < 0.3
      p.heldFor = held ? (p.heldFor ?? 0) + dt : 0
      p.squeeze = clamp((p.squeeze ?? 0) + (p.heldFor > 1 ? dt * 2 : -dt), 0, 1)
    }
    // the movers: infinite mass, as the person
    for (const m of movers)
      for (let i = 0; i < people.length; i++) {
        const a = people[i]
        if (!a.active) continue
        const ex = a.x - m.x, ez = a.z - m.z
        const rr = a.r + m.r
        const d2 = ex * ex + ez * ez
        if (d2 >= rr * rr) continue
        const d = Math.sqrt(d2) || 1e-6
        const nx = ex / d, nz = ez / d
        a.x = m.x + nx * rr
        a.z = m.z + nz * rr
        const close = ((m.vx ?? 0) - a.vx) * nx + ((m.vz ?? 0) - a.vz) * nz
        if (close > 0.5 && !a.mind.recalls('bumped', m.id, 3, t)) evs.push({ a: i, b: m.id, mover: true, speed: close, nx: -nx, nz: -nz })
      }
    for (const ev of evs) react(ev)
    stats.crowdMs = performance.now() - tc

    // ---- level of detail: by the height on screen ----
    const nearPx = stats.nearPx, midPx = stats.midPx
    const T = [nearPx, midPx, L.farPx, L.dotPx]
    stats.pxPerM = pxPerM
    const ex = eye?.[0] ?? 0, ey = eye?.[1] ?? 0, ez = eye?.[2] ?? 0
    stats.near = stats.mid = stats.far = stats.dot = stats.hidden = stats.indoors = 0
    const tp = performance.now()
    let bandMs = 0
    for (const p of people) {
      if (p.indoors) {
        if (p.slot >= 0) release(p)
        p.lod = 'hidden'
        p.nearBody = null
        stats.indoors++
        continue
      }
      // the eye's distance in 3D: from high above (an aerial view) everyone is far or hidden
      // far people take a new level every 2nd frame, dots and hidden ones every 4th (they move every 16th)
      if (!fullMotion && ((p.lod === 'dot' || p.lod === 'hidden') ? (p.k + frame) % 4 : p.lod === 'far' && (p.k + frame) % 2)) {
        stats[p.lod]++
        p.phase += (p.speed * dt) / (1.35 * p.body.H)
        continue
      }
      const dx = p.x - ex, dz = p.z - ez, dy = eye && eye[1] != null ? p.y + 0.5 * p.body.H - ey : 0
      const d = eye ? Math.sqrt(dx * dx + dz * dz + dy * dy) : 0
      const px = (p.px = eye ? (p.body.H * pxPerM) / max(d, 0.25) : 1e6)
      const cur = RANK[p.lod]
      let rank = px >= T[0] ? 0 : px >= T[1] ? 1 : px >= T[2] ? 2 : px >= T[3] ? 3 : 4
      // hysteresis: closer needs 10% past the threshold, farther 10% under it
      if (rank < cur && px < T[rank] * 1.1) rank = rank + 1 > cur ? cur : rank + 1
      if (rank > cur && cur < 4 && px >= T[cur] * 0.9) rank = cur
      p.lod = LEVEL[rank]
      stats[p.lod]++
      // people drawn live (body.js sets posed) keep their pose while their level fades out
      if (!fullMotion && ((p.lod === 'far' && !p.posed) || p.lod === 'dot' || p.lod === 'hidden')) {
        // the cheap levels: the gait phase (a dot's bob) and the ground when they moved; no weights, gaze or pose
        if (p.slot >= 0) release(p)
        p.nearBody = null
        p.phase += (p.speed * dt) / (1.35 * p.body.H)
        if (p.moved) p.y = groundAt(p.x, p.z)
        continue
      }
      // state weights blend with time constants, never jump
      const w = p.w
      // A player can push a braking walker forward. Count only the
      // player's share of net travel after walls and movers. The closing
      // speed bounds the step even on entry deep inside another body.
      let pushed = 0
      if (person && p.active && p.personAdvance > 0 && dt > 0) {
        const sh = sin(p.heading), ch = cos(p.heading)
        const advance = ((p.x - p.ox) * sh + (p.z - p.oz) * ch) / dt
        const closing = (person.vx ?? 0) * sh + (person.vz ?? 0) * ch - p.speed
        pushed = max(0, min(advance, p.personAdvance / dt, closing, p.body.pace - p.speed))
      }
      p.pushSpeed = pushed
      // turning on the spot steps round (a step every 35 degrees or so), rather than the feet sliding with the body
      const spin = p.speed < 0.3 ? clamp(abs(p.omega ?? 0) * 0.5, 0, 0.45) : 0
      w.walk = ease(w.walk, max(clamp((p.speed + p.pushSpeed) / 0.45), spin), 8, dt)
      w.carry = ease(w.carry ?? 0, p.carry ? 1 : 0, 5, dt)
      // a carried box widens the body in the crowd by 0.25 m (the box reaches about 0.45 m ahead of the centre): two
      // carriers stop with their boxes apart, not through each other
      p.r = (p.rKind ??= p.r) + 0.25 * w.carry
      w.sit = ease(w.sit, p.activity === 'sit' ? 1 : 0, 2.5, dt)
      w.talk = ease(w.talk, p.activity === 'talk' ? 1 : p.activity === 'work' ? 0.35 : 0, 3, dt)
      w.browse = ease(w.browse, p.activity === 'browse' ? 1 : 0, 3, dt)
      // A recovery step uses the short stride of the braking walker.
      // The same foot can step round and recover in a single swing.
      const cycle = cycleLength(p.body, max(p.speed, 0.3))
      // Let turns borrow the remaining cadence of a brisk walk. A fast
      // pivot can otherwise drive the swing foot along the ground before
      // touchdown. A shove still gets its full recovery step.
      const pivot = spin ? min(abs(p.omega) / 1.2, (1.4 * p.body.pace - p.speed) / cycle) * dt : 0
      p.phase += p.speed * dt / cycle + max(p.pushSpeed * dt / cycle, pivot)
      // stumble spring (critically damped, about 0.4 s)
      const k = 60, c = 2 * Math.sqrt(k)
      for (let i = 0; i < 2; i++) {
        p.stumbleV[i] += (-k * p.stumble[i] - c * p.stumbleV[i]) * dt
        p.stumble[i] += p.stumbleV[i] * dt
      }
      // gaze: at whoever bumped them, at the person when near, at a talk partner, else looking about
      let lx = null, lz = null
      if (p.lookTo && p.lookTo.until > t) {
        const q = byId.get(p.lookTo.who)
        if (q) (lx = q.x), (lz = q.z)
        else if (p.lookTo.who === 'the person' && person) (lx = person.x), (lz = person.z)
      } else if (person && hypot(person.x - p.x, person.z - p.z) < 3.5) {
        lx = person.x
        lz = person.z
        if (!p.mind.recalls('saw the person', null, 60, t)) p.mind.remember(t, 'saw the person')
      } else if (p.mind.goal?.kind === 'talk') {
        const q = byId.get(p.mind.goal.with)
        if (q) (lx = q.x), (lz = q.z)
      } else
        for (const m of movers)
          if (hypot(m.x - p.x, m.z - p.z) < 6 + 4 * m.r) {
            // a big mover close by: everyone watches it
            lx = m.x
            lz = m.z
            if (!p.mind.recalls('saw', m.id, 60, t)) p.mind.remember(t, 'saw', m.id)
            break
          }
      if (p.steer?.look && p.steer.until > t) {
        p.look.yaw = ease(p.look.yaw, p.steer.look[0] * 1.1, 6, dt)
        p.look.pitch = ease(p.look.pitch, p.steer.look[1] * 0.5, 6, dt)
      } else {
        const about = (1 - w.walk * 0.7) * (0.55 * sin(t * 0.23 + p.noise[0]) * sin(t * 0.61 + p.noise[1]))
        const yaw = lx != null ? clamp(wrap(atan2(lx - p.x, lz - p.z) - p.heading), -1.2, 1.2) : about
        p.look.yaw = ease(p.look.yaw, yaw, 4, dt)
        p.look.pitch = ease(p.look.pitch, lx != null ? 0 : -0.05 * w.walk, 3, dt)
      }
      p.gesture = 0.5 + 0.5 * sin(t * 1.7 + p.noise[1])
      p.nod = p.steer?.gesture === 'nod' && p.steer.until > t ? 1 : ease(p.nod, 0, 4, dt)
      // mid characters under twice the mid threshold pose every other frame
      p.y = groundAt(p.x, p.z)
      const skip = !fullMotion && (p.lod === 'mid' || p.lod === 'far') && px < midPx * 2 && (p.k + frame) % 2
      if (!skip) {
        const tb = performance.now()
        pose(p, fullMotion || p.lod === 'near')
        bandMs += performance.now() - tb
        // (the bodies' cost is outside the band: it is bounded by L.bodies, and shrinking the rings for it only moved
        // people from near to mid, 12 to 6 near at the Quest tier in Node, without saving it)
        if (p.lod === 'near') nearBody(p)
        else p.nearBody = null
      } else if (p.lastPose >= 0) {
        // a frame without a new pose: the last pose carried with the body (a pose left where it was made shakes the
        // figure back and forth by a step's length at half the frame rate)
        const W = p.world, dx = p.x - p.poseX, dy = p.y - p.poseY, dz = p.z - p.poseZ
        for (let j = 0; j < JOINT_COUNT; j++) {
          W[j * 3] += dx
          W[j * 3 + 1] += dy
          W[j * 3 + 2] += dz
        }
        p.poseX = p.x
        p.poseY = p.y
        p.poseZ = p.z
      }
      if (p.lod !== 'near') p.nearBody = null
      if (p.lod === 'near' && p.slot < 0) claim(p)
      if (p.lod !== 'near' && p.slot >= 0) release(p)
    }
    stats.poseMs = performance.now() - tp
    // the near people with a body next frame: the L.bodies largest on screen (the near people drawn live; body.js
    // sdfSlots), so a crowded near band costs at most that many anatomies
    nearList.length = 0
    for (const p of people) if (p.lod === 'near') nearList.push(p)
    const cap = L.bodies ?? 12
    // a person who has a body keeps it until someone is 25 % larger on screen, so two walkers of nearly the same
    // size do not swap bodies every frame (each new body costs a creation and its start-up)
    if (nearList.length > cap) nearList.sort((a, b) => b.px * (b.nearBody ? 1.25 : 1) - a.px * (a.nearBody ? 1.25 : 1))
    for (let i = 0; i < nearList.length; i++) nearList[i].bodyWanted = i < cap
    stats.bodies = 0
    for (const p of people) if (p.nearBody) stats.bodies++

    // ---- secondary motion and props ----
    const tf = performance.now()
    for (const s of slots) {
      const p = s.owner
      if (!p) continue
      const w = p.world
      if (s.bagA >= 0) physics.pin(s.bagA, w[J.rShoulder * 3], w[J.rShoulder * 3 + 1], w[J.rShoulder * 3 + 2])
      if (s.capeA >= 0) {
        const top = capeTop(w, p.body, p.heading, p.dress, cv)
        physics.pin(s.capeA, top[0], top[1], top[2])
        // the air's drag (still air) and the cloth's own damping (against the body's motion) on the chain's points
        for (const i of [s.capeM, s.capeT]) {
          const o = i * 3, h = physics._h
          const vx = (physics.p[o] - physics.q[o]) / h, vy = (physics.p[o + 1] - physics.q[o + 1]) / h, vz = (physics.p[o + 2] - physics.q[o + 2]) / h
          const sp = Math.sqrt(vx * vx + vy * vy + vz * vz)
          const k = 1 - exp(-capeDrag * sp * dt)
          const c = 1 - exp(-1.2 * dt)
          physics.push(i, -vx * k - (vx - p.vx) * c, -vy * k - vy * c, -vz * k - (vz - p.vz) * c)
        }
      }
    }
    physics.step(dt, 4)
    // the cape keeps behind the back (the chain's points never in front of the plane of the back)
    for (const s of slots) {
      const p = s.owner
      if (!p || s.capeA < 0) continue
      const fx = sin(p.heading), fz = cos(p.heading)
      const ao = s.capeA * 3
      for (const i of [s.capeM, s.capeT]) {
        const o = i * 3
        const rel = (physics.p[o] - physics.p[ao]) * fx + (physics.p[o + 2] - physics.p[ao + 2]) * fz
        if (rel > -0.01) {
          physics.p[o] -= fx * (rel + 0.01)
          physics.p[o + 2] -= fz * (rel + 0.01)
        }
      }
    }
    // the capes of near and mid people: the chain's tip or the pendulum
    for (const p of people) if ((p.lod === 'near' || p.lod === 'mid') && hasCape(p)) capeStep(p, dt)
    // the coats' hems of near and mid people: a damped swing in the body's frame
    for (const p of people) if ((p.lod === 'near' || p.lod === 'mid') && p.dress && p.dress.features & 1) hemStep(p, dt)
    // fallen goods: after 20 s on the ground the stall's holder, when at work, puts them back; after 40 s somebody
    // does (no goods left lying about the grass for ever)
    for (const q of props) {
      const o = q.i * 3
      if (physics.awake[q.i] || physics.p[o + 1] > q.home[1] - 0.2) {
        q.down = 0
        continue
      }
      q.down = (q.down ?? 0) + dt
      if (q.down < 20) continue
      const holder = people.find((h) => h.mind.work === q.place && h.activity === 'work')
      if (!holder && q.down < 40) continue
      physics.p[o] = physics.q[o] = q.home[0]
      physics.p[o + 1] = physics.q[o + 1] = q.home[1]
      physics.p[o + 2] = physics.q[o + 2] = q.home[2]
      q.down = 0
      holder?.mind.remember(t, 'put the goods back', q.place)
    }
    stats.particles = physics.solved
    stats.physicsMs = performance.now() - tf
    frame++

    // ---- the budget: shrink the near and mid rings when over it, grow them back when well under. It is the cost
    // of the near band (the poses of near and mid people, their secondary physics, the crowd's contacts): the
    // far, dot and hidden people's route and schedule stepping is a fixed cost per person, not shrunk by rings.
    stats.ms = performance.now() - t0
    stats.bandMs = bandMs + stats.physicsMs + stats.crowdMs
    // a single slow frame (a collection, another tab) must not shrink the rings: clip it first
    smoothMs = smoothMs * 0.9 + min(stats.bandMs, 2 * L.budgetMs) * 0.1
    // and a cap on the people in the band (posed and drawn with limbs: the triangles), L.maxBand
    const crowded = stats.near + stats.mid > L.maxBand
    if (smoothMs > L.budgetMs || crowded) {
      // too many in the band: at once to the size that holds about maxBand (people per area: the square root of
      // the count is the factor of distance, so of the height on screen)
      const k = crowded ? max(1.03, Math.sqrt((stats.near + stats.mid) / L.maxBand)) : 1.03
      stats.nearPx = min(L.nearPx * 8, nearPx * k)
      stats.midPx = min(L.midPx * 8, midPx * k)
    } else if (smoothMs < L.budgetMs * 0.6 && stats.near + stats.mid < L.maxBand * 0.85) {
      stats.nearPx = max(L.nearPx, nearPx * 0.99)
      stats.midPx = max(L.midPx, midPx * 0.99)
    }
    stats.smoothMs = smoothMs
  }
  let frame = 0
  let smoothMs = 0

  function move(p, dt, cheap = false) {
    p.reach = max(1.2, p.speed * dt * 1.2)
    // a talk ends at its time, whether or not the talkers ever stood where they meant to (a group pushed about by
    // passers-by must break up, not stand pressed together)
    if (p.mind.goal?.kind === 'talk' && p.mind.goal.until < t && p.mind.goal.from !== 'agent') {
      dropGoal(p)
      p.mind.next = 0
    }
    const g = p.mind.goal
    if (g?.until != null && g.until < t && g.from === 'agent') {
      g.from = 'done'
      p.mind.next = 0
    }
    let target = targetOf(p, g)
    // a talker pushed closer than 0.8 m to the partner steps back: half the way to the talk distance (0.95 m), as
    // the partner steps back the other half. Being "arrived" or "near enough" held a pair 0.5 m apart for the whole
    // talk, and far (coarse) people have no personal space in the crowd's solve (tests/crowd-motion.test.js)
    const tg = g?.kind === 'talk' ? byId.get(g.with) : null
    const gap = tg && !tg.indoors ? hypot(p.x - tg.x, p.z - tg.z) : 9
    const tooClose = gap < 0.8
    if (tooClose) {
      const ux = gap > 1e-3 ? (p.x - tg.x) / gap : sin(p.heading + PI), uz = gap > 1e-3 ? (p.z - tg.z) / gap : cos(p.heading + PI)
      const back = (0.95 - gap) / 2 + 0.36
      target = [p.x + ux * back, p.z + uz * back]
    }
    let want = 0,
      wantDir = p.heading,
      face = null
    let activity = 'stand'
    if (target) {
      const dx = target[0] - p.x, dz = target[1] - p.z
      const d = hypot(dx, dz)
      const arrive = g.kind === 'follow' ? 0.6 : 0.35
      // held up a second near the goal by people already there: near enough (stand at the edge, do not push in)
      const nearEnough = (p.heldFor ?? 0) > 1 && d < (NEAR_ENOUGH[g.kind] ?? 0)
      // a talker who stopped "near enough" (held up by others) tries again after 2 s: the partner's point moves with
      // the partner, and two talkers who both stopped short stood 2.3 m apart for the whole talk (crowd-motion test)
      if (p.arrived && g.kind === 'talk' && d > 0.6 && t - (p.arrivedAt ?? t) > 2) p.arrived = false
      if (tooClose || (d > arrive && !(p.arrived && d < (p.arriveR ?? 0.9)) && !nearEnough)) {
        p.arrived = false
        const n1 = sin(t * 0.21 + p.noise[0]) * 0.5 + sin(t * 0.53 + p.noise[1]) * 0.5
        const pace = p.body.pace * (1 + 0.15 * p.mind.mood) * (1 + 0.06 * n1) * (g.kind === 'home' || g.kind === 'work' ? 1.1 : g.kind === 'wander' ? 0.8 : 1)
        want = p.via ? pace : min(pace, d * 0.9 + 0.15) // slow on arrival (not at a waypoint)
        if (g.kind === 'follow') {
          const q = byId.get(g.with)
          if (q) want = min(want * 1.25, q.speed + d * 0.8)
        }
        wantDir = atan2(dx, dz) + 0.12 * n1 * clamp(d / 4) // a slow wander of the line
        activity = 'walk'
        // stuck in a crowd: after 8 s without getting 0.5 m nearer, give up and choose again
        if (p.bestGoal !== g) (p.best = d), (p.bestAt = t), (p.bestGoal = g)
        else if (d < p.best - 0.5) (p.best = d), (p.bestAt = t)
        else if (t - p.bestAt > 8 && g.from !== 'agent') {
          p.mind.remember(t, 'gave up: ' + g.kind, g.place ?? g.with ?? null)
          dropGoal(p)
          p.mind.next = 0
          p.bestGoal = null
        }
      } else {
        const queued = g.kind === 'eat' && p.qi >= 2
        if (!p.arrived && !queued) {
          p.arrived = true
          p.arriveR = max(0.9, d + 0.3)
          p.arrivedAt = t
          p.bestGoal = null
          if (g.kind === 'eat') g.until = t + 7 + 8 * rand()
          else if (g.kind === 'browse') g.until = t + 5 + 15 * rand() * (0.5 + p.ident.curious)
          else if (g.kind === 'sit') g.until = t + 20 + 40 * rand()
          // a stroll stops for a while: a look round, a wait (not on the move all the time)
          else if (g.kind === 'wander') g.until = t + 2 + (rand() < 0.4 ? 6 + 16 * rand() : 4 * rand())
        }
        const pl = g.place ? places.get(g.place) : null
        if (g.kind === 'home' || (g.kind === 'work' && pl?.door)) {
          p.indoors = p.mind.indoors = true
          p.active = false
          p.activity = 'indoors'
          p.carry = 0
          p.mind.remember(t, g.kind === 'home' ? 'went home' : 'went to work', g.place)
          return
        }
        if (queued) {
          // in the queue: face the counter, shuffle on when the line moves
          p.bestGoal = null
          const pl2 = places.get(g.place)
          if (pl2) face = atan2(pl2.front[0] - p.x, pl2.front[1] - p.z)
          activity = 'stand'
        } else if (g.kind === 'talk') {
          const q = byId.get(g.with)
          if (q) face = atan2(q.x - p.x, q.z - p.z)
          activity = 'talk'
        } else if (g.kind === 'work' && pl) {
          face = pl.face
          activity = 'work'
        } else if ((g.kind === 'eat' || g.kind === 'browse') && pl) {
          face = pl.face + PI
          activity = 'browse'
        } else if (g.kind === 'sit' && pl) {
          face = pl.face
          activity = 'sit'
        }
        if (g.until != null && g.until < t && g.from !== 'agent') {
          if (g.kind === 'eat') {
            p.mind.needs.hunger = 0
            p.mind.remember(t, 'ate', g.place)
            p.mind.mood = min(1, p.mind.mood + 0.1)
          }
          if (g.kind === 'browse') {
            p.mind.remember(t, 'looked at the goods', g.place)
            if (!p.carry && rand() < 0.3) {
              p.carry = 0.7 + 0.5 * rand()
              p.mind.remember(t, 'bought something', g.place)
            }
          }
          dropGoal(p)
          p.mind.next = 0
        }
      }
    }
    // a tool's short push (steer_character move) adds to the wish
    const st = p.steer
    if (st && st.until > t && st.move) {
      const mx = st.move[0], mz = st.move[1]
      const fwd = mz * p.body.pace * 1.2, side = mx * p.body.pace
      const hx = sin(p.heading), hz = cos(p.heading)
      const vx = hx * fwd - hz * side, vz = hz * fwd + hx * side
      const s = hypot(vx, vz)
      if (s > 0.05) {
        want = s
        wantDir = atan2(vx, vz)
        activity = 'walk'
        p.arrived = false
      }
    }
    // avoidance: someone ahead and close, step round them on the side they are not
    if (want > 0.1 && !cheap) {
      const ax = p.x + 1.2 * sin(wantDir), az = p.z + 1.2 * cos(wantDir)
      const sw = sin(wantDir), cw = cos(wantDir)
      let steer = 0
      crowd.each(people, ax, az, 1.3, (j) => {
        const q = people[j]
        const rx = q.x - p.x, rz = q.z - p.z
        const cross = sw * rz - cw * rx
        steer += (cross > 0 ? 1 : -1) * 0.35 * clamp(1.6 - hypot(rx, rz))
      }, p.k)
      // held up face to face: both keep to their right and pass (each turns right, so the two go round each other)
      if ((p.heldFor ?? 0) > 0.6) steer -= 0.7
      wantDir += clamp(steer, -0.9, 0.9)
      // a stall or bench ahead: aim for the corner of its box that is on the way to the target
      const lx = p.x + 1.4 * sin(wantDir), lz = p.z + 1.4 * cos(wantDir)
      for (const st of crowd.staticsNear(lx, lz)) {
        if (st.type !== 'box') continue
        if (lx < st.x0 - p.r || lx > st.x1 + p.r || lz < st.z0 - p.r || lz > st.z1 + p.r) continue
        const tx = target ? target[0] : lx, tz = target ? target[1] : lz
        let best = null, bd = Infinity
        const m = p.r + 0.3
        for (const [cx, cz] of [[st.x0 - m, st.z0 - m], [st.x1 + m, st.z0 - m], [st.x0 - m, st.z1 + m], [st.x1 + m, st.z1 + m]]) {
          const dd = hypot(cx - p.x, cz - p.z) + hypot(tx - cx, tz - cz)
          if (dd < bd) (bd = dd), (best = [cx, cz])
        }
        if (best) wantDir = atan2(best[0] - p.x, best[1] - p.z)
        break
      }
      if (person) {
        const rx = person.x - p.x, rz = person.z - p.z
        const d = hypot(rx, rz)
        if (d < 2.2 && (p.touchingPerson || rx * sin(wantDir) + rz * cos(wantDir) > -person.r)) {
          const cross = sin(wantDir) * rz - cos(wantDir) * rx
          wantDir += (cross > 0 ? 1 : -1) * 0.6 * clamp(2.2 - d)
        }
      }
      for (const m of movers) {
        const rx = m.x - p.x, rz = m.z - p.z
        const d = hypot(rx, rz), reach = m.r + 2.5
        if (d < reach && rx * sin(wantDir) + rz * cos(wantDir) > -m.r) {
          const cross = sin(wantDir) * rz - cos(wantDir) * rx
          wantDir += (cross > 0 ? 1 : -1) * 1.1 * clamp((reach - d) / 2.5)
        }
      }
    }
    // turn with a rate limit (slower turning when fast); slow down for sharp turns
    const err = wrap((want > 0.05 ? wantDir : face ?? p.heading) - p.heading)
    const rate = (want > 0.05 ? 3.2 : 2.2) / (1 + 0.4 * p.speed)
    // the yaw rate aimed at (in proportion to the error, at most rate), and the body's rate following it with a lag
    // of 0.12 s, so a turn starts and ends smoothly: turning at the full rate from one frame to the next was 10,000
    // deg/s^2 (p99 at the Titan market) and a carried box whipped round (docs/market-critique-20261216.md)
    const aim = clamp(err * 5, -rate, rate)
    const om = cheap || p.omega == null ? aim : p.omega + (aim - p.omega) * (1 - exp(-dt / 0.12))
    let turn = om * dt
    if (turn * err > 0 && abs(turn) > abs(err)) turn = err
    p.omega = dt > 0 ? turn / dt : 0
    const h0 = p.heading
    p.heading = wrap(p.heading + turn)
    const omega = p.omega
    // turn about the planted foot, not the body's centre: a stance foot holds its place on the ground and the body
    // swings round it (the centre turning carried the planted foot 7 cm a turn, 21 cm at p95)
    if (!cheap && turn && p.lastPose >= 0) pivotOnFoot(p, h0, p.heading)
    const target2 = want * max(0, cos(err)) ** 2
    const acc = target2 > p.speed ? 1.1 + 0.6 * (1 - p.body.weight) : 2.2
    const before = p.speed
    p.speed = p.speed + clamp(target2 - p.speed, -acc * dt, acc * dt)
    const a = dt > 0 ? (p.speed - before) / dt : 0
    p.surge = ease(p.surge, clamp(a * 0.06, -0.12, 0.12), 6, dt)
    p.lean = ease(p.lean, clamp(-omega * p.speed * 0.05, -0.15, 0.15), 6, dt)
    p.vx = p.speed * sin(p.heading)
    p.vz = p.speed * cos(p.heading)
    p.x += p.vx * dt
    p.z += p.vz * dt
    p.ox = p.x
    p.oz = p.z
    p.activity = activity
    // personal space by state (the crowd keeps two people standing at least space + space apart): a talk 0.9 m
    // apart, a queue 0.66 m, browsers at a counter 0.86 m (their slots are 0.9 m apart), a bench 0.5 m; walkers pass at
    // the body's width
    p.space = activity === 'walk' ? 0 : activity === 'talk' ? 0.45 : activity === 'sit' ? 0.25 : g?.kind === 'eat' ? 0.33 : activity === 'browse' ? 0.43 : activity === 'work' ? 0.3 : 0.4
    p.face = face
    p.active = true
  }

  // the body's root moved so that the planted feet (their mean, by contact) keep their place in a turn from heading
  // h0 to h1; the pose's local frame is the last one (p.pose)
  function pivotOnFoot(p, h0, h1) {
    // (the planner's feet, not the near body's: a body's foot held on the ground turned the root about itself, and the
    // root's move moved the held foot again; a walker stalled at 0.07 m/s, tests/characters.test.js "tools")
    const L = p.nearBody ? p.planFeet ?? p.pose : p.pose
    const beta = gaitShape(p.body, max(p.speed, 0.3)).beta
    let fx = 0, fz = 0, n = 0
    for (let k = 0; k < 2; k++) {
      let ph = p.phase + (k ? 0.5 : 0)
      ph -= Math.floor(ph)
      // planted: in its stance (a foot standing still is planted), not in its last fifth (the heel lifting)
      const c = p.w.walk < 0.2 ? 1 : ph < beta * 0.8 ? 1 : 0
      if (!c) continue
      const j = k ? J.rAnkle : J.lAnkle
      fx += L[j * 3]
      fz += L[j * 3 + 2]
      n++
    }
    if (!n) return
    fx /= n
    fz /= n
    const s0 = sin(h0), c0 = cos(h0), s1 = sin(h1), c1 = cos(h1)
    p.x += fx * c0 + fz * s0 - (fx * c1 + fz * s1)
    p.z += -fx * s0 + fz * c0 - (-fx * s1 + fz * c1)
  }

  // pose in the local frame, then to the world: heading, root, the ground under each foot
  function pose(p, feet) {
    const s = poseState
    s.phase = p.phase
    s.speed = p.speed
    s.walk = p.w.walk
    s.sit = p.w.sit
    s.talk = p.w.talk
    s.browse = p.w.browse
    // the carry pose blends in and out (a box bought or put down: the arms move to it over about half a second)
    s.carry = p.w.carry ?? (p.carry ? 1 : 0)
    s.freeHands = (1 - s.sit) * (1 - s.talk) * (1 - s.browse) * max(0, 1 - 2 * s.carry)
    s.handClearance = L.liveFields !== false && p.dress?.outfit === 'coat' ? coatClearance(p.body) : 0
    // The next hem step follows this pose. Ignore history from outside the live band.
    s.hemSide = p.hemFrame === frame - 1 ? p.hem[1] : 0
    s.lookYaw = clamp(p.look.yaw, -HEAD_YAW, HEAD_YAW)
    s.lookPitch = p.look.pitch
    s.lean = p.lean
    s.surge = p.surge
    // the stumble in the local frame
    const hx = sin(p.heading), hz = cos(p.heading)
    stumbleLocal[0] = p.stumble[0] * hz - p.stumble[1] * hx
    stumbleLocal[1] = p.stumble[0] * hx + p.stumble[1] * hz
    s.stumble = stumbleLocal
    s.t = t
    s.gesture = p.gesture
    s.nod = p.nod
    s.seat = 0.46
    s.groundL = s.groundR = 0
    if (feet) {
      // first pass for where the feet fall, then the ground under each
      poseInto(p.pose, p.body, s)
      for (const [jt, key] of [[J.lAnkle, 'groundL'], [J.rAnkle, 'groundR']]) {
        const lx = p.pose[jt * 3], lz = p.pose[jt * 3 + 2]
        const wx = p.x + lx * hz + lz * hx, wz = p.z - lx * hx + lz * hz
        s[key] = clamp(groundAt(wx, wz) - p.y, -0.3, 0.3)
      }
    }
    poseInto(p.pose, p.body, s)
    if (p.carry) planParcel(p.parcel ??= { type: 'box' }, p.pose, p.body, p.carry)
    const L2 = p.pose, W = p.world
    for (let j = 0; j < JOINT_COUNT; j++) {
      const lx = L2[j * 3], ly = L2[j * 3 + 1], lz = L2[j * 3 + 2]
      // local +X is the character's left: with heading h (0 = +z), left is (cos h, -sin h)
      W[j * 3] = p.x + lx * hz + lz * hx
      W[j * 3 + 1] = p.y + ly
      W[j * 3 + 2] = p.z - lx * hx + lz * hz
    }
    p.lastPose = frame
    p.poseX = p.x
    p.poseY = p.y
    p.poseZ = p.z
  }
  const poseState = {}
  const stumbleLocal = [0, 0]
  let frameDt = 1 / 60,
    bodiesMade = 0
  const nearList = []

  // The near level on the shared body engine (person-body.js): the planner's pose (gait.js, just written) is the
  // goal; the person's anatomy moves the limbs to it (bones, joint limits, muscles) and the pose becomes what the
  // bones did. A body is made when a person comes near (at most two a frame: 0.3 to 1.6 ms each) and dropped when
  // they leave; until it is made the planner's pose stands. Record: docs/people-body-20261216.md.
  function nearBody(p) {
    if (!p.bodyWanted) {
      p.nearBody = null
      return
    }
    const tb = performance.now()
    // A renderer switch can leave an anatomy with an attached shoulder
    // controller. Drop it with its contact observer on the baked path.
    if (p.nearBody?.surface && L.liveFields === false) p.nearBody = null
    if (!p.nearBody) {
      if (bodiesMade >= 2 || !(frameDt > 0)) return
      bodiesMade++
      stats.bodiesMade++
      p.nearBody = createPersonBody(p.body)
    }
    const outfit = p.dress?.outfit
    if (!p.nearBody.surface && L.liveFields !== false && L.walkerSurface !== false &&
        (outfit === 'casual' || outfit === 'coat'))
      p.nearBody.surface = walkerSurface(p.nearBody, p.body.shoulderW)
    const s = poseState
    // (the root's place and heading: how the local frame moved over the ground; the planner's clock and ground)
    const u = (p.bodyInput ??= { dt: 0, speed: 0, pushSpeed: 0, lookYaw: 0, lookPitch: 0, phase: 0, walk: 0, sit: 0, x: 0, z: 0, heading: 0, groundL: 0, groundR: 0 })
    u.dt = frameDt
    u.speed = p.speed
    u.pushSpeed = p.pushSpeed
    u.lookYaw = s.lookYaw
    u.lookPitch = s.lookPitch
    u.phase = p.phase
    u.walk = p.w.walk
    u.sit = p.w.sit
    u.x = p.x
    u.z = p.z
    u.heading = p.heading
    u.groundL = s.groundL
    u.groundR = s.groundR
    const pf = (p.planFeet ??= new Float32Array(JOINT_COUNT * 3))
    for (const j of [J.lAnkle, J.rAnkle]) for (let q = 0; q < 3; q++) pf[j * 3 + q] = p.pose[j * 3 + q]
    const surface = p.nearBody.surface
    // A coat still needs the shoulder-relative wrist aim as the walker stops.
    u.freeArms = (s.handClearance > 0 ? 1 : u.walk) * s.freeHands
    surface?.prepare(p.pose, frameDt, u.walk * (1 - u.sit) * (1 - (p.w.carry ?? 0)))
    p.headYaw = p.nearBody.update(p.pose, u)
    if (s.handClearance > 0 && s.freeHands > 0) {
      // Turn the elbow plane about the solved wrist line, including at rest.
      const angle = .4 * s.freeHands
      swivelArm(p.pose, null, 1, angle)
      swivelArm(p.pose, null, -1, angle)
    }
    const L2 = p.pose, W = p.world
    const hx = sin(p.heading), hz = cos(p.heading)
    for (let j = 0; j < JOINT_COUNT; j++) {
      const lx = L2[j * 3], ly = L2[j * 3 + 1], lz = L2[j * 3 + 2]
      W[j * 3] = p.x + lx * hz + lz * hx
      W[j * 3 + 1] = p.y + ly
      W[j * 3 + 2] = p.z - lx * hx + lz * hz
    }
    // Sample in world axes so starts, turns and braking contribute too.
    if (surface && frameDt > 0) surface.step(W, frameDt)
    stats.bodyMs += performance.now() - tb
  }

  // ---- the tools ----
  function find(q) {
    const s = String(q).trim().toLowerCase()
    return byId.get(q) ?? people.find((p) => p.id.toLowerCase() === s || p.label.toLowerCase() === s) ?? null
  }
  function describe(p) {
    const g = p.mind.goal
    return {
      id: p.id,
      name: p.label,
      kind: 'person',
      role: p.ident.role,
      age: p.ident.age,
      mode: p.steer && p.steer.until > t ? 'remote' : g?.from === 'agent' ? 'agent goal' : 'local',
      state: p.indoors ? 'indoors' : p.activity,
      goal: g ? { kind: g.kind, ...(g.place ? { place: g.place } : {}), ...(g.with ? { with: g.with } : {}), why: g.why ?? null, from: g.from } : null,
      needs: Object.fromEntries(Object.entries(p.mind.needs).map(([k, v]) => [k, Math.round(v * 100) / 100])),
      mood: Math.round(p.mind.mood * 100) / 100,
      memory: p.mind.memory.slice(-4),
      home: p.mind.home,
      work: p.mind.work,
      said: p.mind.said && p.mind.said.until > t ? p.mind.said.text : undefined,
      intents: ['move', 'look', 'say', 'emotion', 'gesture'],
      goals: ['home', 'work', 'eat', 'browse', 'sit', 'wander', 'wait', 'talk:<id>', 'follow:<id>', 'place:<place id>'],
      cues: [],
      metres: [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100, Math.round(p.z * 100) / 100],
    }
  }
  function goalFrom(text, p) {
    const text2 = String(text)
    const cut = text2.indexOf(':')
    const kind = cut < 0 ? text2 : text2.slice(0, cut)
    const arg = cut < 0 ? undefined : text2.slice(cut + 1)
    const g = { from: 'agent', why: 'a tool asked' }
    if (['home', 'wander', 'wait'].includes(kind)) return { ...g, kind, ...(kind === 'home' ? { place: p.mind.home } : {}), until: kind === 'wait' ? t + 30 : t + 120 }
    if (kind === 'work') {
      if (!p.mind.work) throw new Error(p.label + ' has no work place.')
      return { ...g, kind, place: p.mind.work, until: t + 300 }
    }
    if (['eat', 'browse', 'sit'].includes(kind)) {
      const list = places.byKind(kind === 'sit' ? 'bench' : 'stall')
      const pl = arg ? places.get(arg) : list[Math.floor(rand() * list.length)]
      if (!pl) throw new Error('No ' + (kind === 'sit' ? 'bench' : 'stall') + ' ' + (arg ?? '') + ' here.')
      return { ...g, kind, place: pl.id, until: t + 90 }
    }
    if (kind === 'talk' || kind === 'follow') {
      const q = find(arg ?? '')
      if (!q || q === p) throw new Error('goal ' + kind + ' needs another character id, as ' + kind + ':<id>.')
      if (kind === 'talk') {
        const until = t + 25
        setGoal(q, { kind: 'talk', with: p.id, until, from: 'agent', why: 'asked to talk by a tool' }, t)
        return { ...g, kind, with: q.id, until }
      }
      return { ...g, kind, with: q.id, until: t + 120 }
    }
    if (kind === 'place') {
      const pl = places.get(arg)
      if (!pl) throw new Error('Unknown place ' + JSON.stringify(arg) + '. Places: ' + places.list.map((x) => x.id).join(', ') + '.')
      return { ...g, kind: 'go', place: pl.id, target: pl.front ?? [pl.x, pl.z], until: t + 120 }
    }
    throw new Error('Unknown goal ' + JSON.stringify(text) + '.')
  }

  return {
    people,
    places,
    physics,
    crowd,
    lanterns,
    props,
    slots,
    stats,
    events,
    lod: L,
    brain,
    get time() {
      return t
    },
    get hour() {
      return hourAt ? hourAt(t) : simClock
    },
    update,
    /** The level thresholds as distances (m) for a person `H` m tall: near, mid, far, dot. */
    rings(H = 1.7) {
      return [stats.nearPx, stats.midPx, L.farPx, L.dotPx].map((px) => Math.round((H * stats.pxPerM) / px))
    },
    find,
    describe,
    /** Characters out of doors, nearest to (x, z) first. */
    list(x = 0, z = 0, max = 12) {
      return people
        .filter((p) => !p.indoors)
        .map((p) => [hypot(p.x - x, p.z - z), p])
        .sort((a, b) => a[0] - b[0])
        .slice(0, max)
        .map(([, p]) => describe(p))
    },
    /** steer_character for these characters: move/look (sustained for duration_s), say, emotion, gesture, goal, action. */
    steer(q, packet = {}) {
      const p = find(q)
      if (!p) throw new Error('Unknown character ' + JSON.stringify(q) + '.')
      const dur = clamp(packet.duration_s ?? 1.5, 0.05, 5)
      if (packet.action === 'stop' || packet.action === 'wander') {
        p.steer = null
        if (p.mind.goal?.from === 'agent') dropGoal(p)
        p.mind.next = 0
        return { id: p.id, released: true }
      }
      const out = {}
      if (packet.goal) {
        const g = goalFrom(packet.goal, p)
        setGoal(p, g, t)
        p.mind.remember(t, 'was asked: ' + packet.goal)
        out.goal = packet.goal
      }
      const st = (p.steer = { until: t + dur, ...(p.steer && p.steer.until > t ? p.steer : {}) })
      st.until = t + dur
      if (packet.move) (st.move = packet.move), (out.move = packet.move)
      if (packet.look) (st.look = packet.look), (out.look = packet.look)
      if (packet.gesture) (st.gesture = packet.gesture), (out.gesture = packet.gesture)
      if (packet.say) {
        p.mind.said = { text: String(packet.say).slice(0, 256), until: t + max(2, packet.say.length / 12) }
        p.mind.remember(t, 'said a line')
        out.say = packet.say
      }
      if (packet.emotion) {
        p.mind.mood = MOOD_OF[packet.emotion] ?? p.mind.mood
        out.emotion = packet.emotion
      }
      return { id: p.id, name: p.label, sent: out, duration_s: dur, status: describe(p) }
    },
    /** Set an hour for a world without a clock of its own (hours, 0..24). */
    setHour(h) {
      simClock = ((h % 24) + 24) % 24
      lastHour = simClock
    },
    advanceHours(hrs) {
      simClock = (simClock + hrs + 24) % 24
    },
    dispose() {
      for (const p of people) if (p.slot >= 0) release(p)
    },
  }
}
