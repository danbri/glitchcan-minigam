// The contact layer of #moglob (engine/contact.js): static colliders from the
// world's data and the agents as bodies. Statics: the London world's building
// footprints (map.json and context.json, decimetres; their edges as walls), its
// street and park plane trees (the registered trunk batches) and the Moglob
// trees in OSM greens (moglob-greens.js placeTrees, near the site only).
// Bodies: Crumble (crumble.js registers itself), the cabs and the rank's
// Parkie (kinematic: their drivers own them; they get events and the people
// step round them as movers). People keep their own crowd solver (crowd.js)
// on the same static field. Docs: docs/agent-physics-20261215.md.
import { Matrix4, Vector3 } from 'three'
import { createContactWorld, StaticField } from '../engine/contact.js'
import { trunkPoints } from './reactive-trees.js'
import { crumbleM } from './crumble-c-body.js'
// his belly's height (6 m at his first 19 m): a tree taller than this reaches his body
const BELLY = crumbleM(6)

/**
 * The static field round `centre` ([x, z] scene metres) out to `radius`: building edges (0.4 m walls), plane
 * trunks (0.4 m: mature London planes are 0.6 to 1 m across at the base) and green trees (0.15 m + 2.5 % of
 * the height). scene and scale (world units a metre) for the registered trunk batches.
 */
export function moglobStatics({
  londonMap,
  scene = null,
  scale = 0.1,
  trees = null,
  centre = [0, 0],
  radius = 1200,
}) {
  const field = new StaticField({ cell: 4 })
  const [cx, cz] = centre
  const inside = (x, z) => (x - cx) ** 2 + (z - cz) ** 2 < radius * radius
  const ring = (raw, key) => {
    const r = raw.map((v) => v / 10)
    if (!inside(r[0], r[1])) return
    field.addRing(r, 0.4, key, 'building')
  }
  londonMap?.data?.buildings?.forEach((b, i) => ring(b[4], 'london-map:' + i))
  londonMap?.context?.buildings?.forEach((b, i) => ring(b[2], 'london-context:' + i))
  let trunks = 0
  if (scene)
    for (const [x, z, , h] of trunkPoints(scene)) {
      const mx = x / scale,
        mz = z / scale
      if (!inside(mx, mz)) continue
      field.addCircle(mx, mz, 0.4, null, 'trunk', h / scale)
      trunks++
    }
  if (trees)
    for (let i = 0; i < trees.x.length; i++) {
      if (!inside(trees.x[i], trees.z[i])) continue
      const h = trees.height?.[i] ?? 8
      field.addCircle(trees.x[i], trees.z[i], 0.15 + 0.025 * h, null, 'trunk', h)
      trunks++
    }
  field.trunks = trunks
  return field
}

/**
 * The field Crumble's route is planned on: the statics, and for each tree that reaches his body (BELLY: his belly, 4 m up)
 * its crown as a circle (0.3 of the tree's height across the radius, at most 6 m; a London plane's crown spreads
 * about 0.6 of its height). Crowns are not contact statics (they bend; reactive-trees.js shakes them): the route
 * keeps his fur out of them where the street allows.
 */
export function routeField(statics) {
  const field = new StaticField({ cell: 4 })
  let crowns = 0
  for (const st of statics.list) {
    if (st.type === 'segment') field.addSegment(st.ax, st.az, st.bx, st.bz, 2 * st.r, st.id, st.kind)
    else if (st.type === 'box') field.addBox(st.x0, st.z0, st.x1, st.z1, st.id, st.kind)
    else {
      field.addCircle(st.x, st.z, st.r, st.id, st.kind, st.hi)
      if (st.kind === 'trunk' && st.hi > BELLY && st.hi < 80) {
        field.addCircle(st.x, st.z, Math.min(6, 0.3 * st.hi), st.id, 'crown', st.hi)
        crowns++
      }
    }
  }
  field.crowns = crowns
  return field
}

/**
 * The contact world of #moglob: steps each frame after the agents moved, with the eye (the camera, metres) for
 * the near band. sources: functions run before each step that write their bodies (cabs, Parkie). Sets world.contact.
 * Call start() once the agents are added: the step must come after their moves in the frame (world.animate order),
 * or each correction comes a frame late and is overwritten.
 */
export function mountContact(world, { statics, scale = 0.1, nearRadius = 120 }) {
  const contact = createContactWorld({ statics, nearRadius })
  const sources = []
  const eye = [0, 0, 0]
  const local = new Vector3(),
    inverse = new Matrix4()
  let cpu = 0
  contact.sources = sources
  world.contact = contact
  contact.start = () =>
    world.animate((_, dt) => {
      const t0 = performance.now()
      for (const s of sources) s(dt)
      const cam = globalThis.player?.camera
      if (cam) {
        // the eye in the agents' frame (the scene's, which the globe may move and turn), in metres
        cam.updateMatrixWorld()
        world.scene.updateMatrixWorld()
        local.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inverse.copy(world.scene.matrixWorld).invert())
        eye[0] = local.x / scale
        eye[1] = local.y / scale
        eye[2] = local.z / scale
      }
      if (dt > 0) contact.step(dt, { eye: cam ? eye : null })
      cpu = performance.now() - t0
    })
  contact.cpu = () => cpu
  return contact
}

/** Keep the cabs and the rank's Parkie as kinematic bodies (moglob-cabs.js addCabs result). */
/** A driver's stop for the bodies in its lane (Crumble, whole footprint and belly; Bramble): metres ahead, or Infinity. */
export function cabBlock(contact) {
  if (!contact) return null
  return (d) => contact.ahead(d.x, d.z, d.yaw, { range: 40, half: 1.2, kinds: ['crumble', 'donkey'] })
}

export function contactCabs(contact, cabs) {
  if (!contact || !cabs) return
  const drivers = cabs.drivers.drivers
  const bodies = drivers.map((d, i) => contact.add({ id: 'cab-' + i, kind: 'cab', kinematic: true }))
  const units = cabs.parkie?.parkies.units ?? []
  const robots = units.map((u) => contact.add({ id: u.id, kind: 'parkie', kinematic: true }))
  const last = new Map()
  const sync = (b, x, z, yaw, dt) => {
    const p = last.get(b)
    b.vx = p && dt > 0 ? (x - p[0]) / dt : 0
    b.vz = p && dt > 0 ? (z - p[1]) / dt : 0
    last.set(b, [x, z])
    b.x = x
    b.z = z
    b.yaw = yaw
  }
  contact.sources.push((dt) => {
    drivers.forEach((d, i) => sync(bodies[i], d.x, d.z, d.yaw, dt))
    units.forEach((u, i) => sync(robots[i], u.mind.state.x, u.mind.state.z, u.mind.state.yaw, dt))
  })
}
