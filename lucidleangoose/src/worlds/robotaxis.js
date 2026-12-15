// Robotaxis of Drift City (#titancity): the cab's sealed variant, the cab's SDF
// scene with a canopy, sensor pods, glowing stripes and a hover skirt
// (public/vehicles/robotaxi.json, engine/vehicle-sdf.js), waiting at the foot of
// the tube stations. ?edit=robotaxi gives the Node editor the robotaxi;
// ?vehicles=mesh draws the old triangle model (for comparison).
// Why there: the brief (drift-city/skills/drift-city/SKILL.md) puts traffic in
// the sealed tubes 11 m up, where Drift's pods run; a robotaxi is the last
// stretch on the street, from a station's column to a door, sealed and heated,
// nobody outside. So each station in the blocks drawn in detail gets two: one
// docked by the column, one gliding in and out along the street on its skirt.
// One call from titan-city.js; docs/vehicles-20261215.md.
import { Quaternion, Vector3 } from 'three'
import robotaxi from '../../public/vehicles/robotaxi.json' with { type: 'json' }
import { ROBOTAXI } from '../engine/vehicle-model.js'
import { createFleet } from '../engine/vehicles.js'
import { SMALL_BUDGET, createSdfFleet } from '../engine/vehicle-sdf.js'
import { declareSources } from '../engine/sources.js'

/** Robotaxi places at the stations of the shown plans: [{ x, z, yaw, shuttle, phase }], nearest `eye` first, at most `max`. */
export function stationTaxis(plans, eye = null, max = 24) {
  const out = []
  for (const plan of plans)
    for (const j of plan.junctions ?? []) {
      if (!j.station) continue
      // a street axis from the station's position (the same each time): along x or z
      const h = Math.abs(Math.sin(j.x * 12.9898 + j.z * 78.233) * 43758.5453) % 1
      const yaw = h < 0.5 ? 0 : Math.PI / 2
      const ax = Math.sin(yaw),
        az = Math.cos(yaw)
      // 2.2 m to the side of the street's centre line, 7 m along from the column
      const sx = az * 2.2,
        sz = -ax * 2.2
      out.push({ x: j.x + ax * 7 + sx, z: j.z + az * 7 + sz, yaw, shuttle: false, phase: h })
      out.push({ x: j.x - ax * 7 - sx, z: j.z - az * 7 - sz, yaw: yaw + Math.PI, shuttle: true, phase: h })
    }
  if (eye) out.sort((a, b) => Math.hypot(a.x - eye[0], a.z - eye[1]) - Math.hypot(b.x - eye[0], b.z - eye[1]))
  return out.slice(0, max)
}

/**
 * Add the robotaxis to the city. ctx: { root (the city's 0.1 group, frame metres), at(x, z, h) -> frame metres,
 * tiltAt(x, z, q), heightAt(x, z), shown() -> plans drawn in detail, eye() -> { x, z, h } or null, look() -> 'day'...}.
 * Sets world.robotaxis = { fleet, count(), first() }.
 */
export function addRobotaxis(world, ctx, { max = 24, hash = globalThis.location?.hash ?? '', tier = '' } = {}) {
  const q = new URLSearchParams(hash.split('?')[1] ?? '')
  const small = /quest|phone/.test(tier) || q.has('lite')
  const fleet =
    q.get('vehicles') === 'mesh'
      ? createFleet({ spec: ROBOTAXI, max, name: 'Robotaxis' })
      : createSdfFleet({ doc: robotaxi, world, max, name: 'Robotaxis', ...(small ? { budget: SMALL_BUDGET } : {}) })
  ctx.root.add(fleet.root)
  if (q.get('edit') === 'robotaxi' && fleet.setDocument)
    world.character = {
      editKey: 'robotaxi',
      getGraph: () => structuredClone(fleet.document),
      setGraph: (doc) => {
        fleet.setDocument(doc)
        world.revision++
      },
      get anatomy() {
        return fleet.anatomy
      },
    }
  world.cleanup(() => fleet.dispose())
  declareSources(world, ['goose-vehicles'])
  let places = [],
    shownKey = '',
    t = 0
  const P = new Vector3(),
    Q = new Quaternion(),
    turn = new Quaternion(),
    up = new Vector3(0, 1, 0),
    E = new Vector3()
  world.animate((_, dt) => {
    t += dt ?? 0
    const plans = ctx.shown() ?? []
    const key = plans.map((p) => p.key).join(',')
    const eye = ctx.eye()
    if (key !== shownKey) {
      shownKey = key
      places = stationTaxis(plans, eye ? [eye.x, eye.z] : null, max)
    }
    places.forEach((p, i) => {
      // the shuttle glides out 24 m and back (slowing at each end), every 40 s; all hover with a small bob
      const u = p.shuttle ? 0.5 - 0.5 * Math.cos(((t / 40 + p.phase) % 1) * Math.PI * 2) : 0
      const along = -24 * u
      const x = p.x + Math.sin(p.yaw) * along,
        z = p.z + Math.cos(p.yaw) * along
      const bob = 0.03 * Math.sin(t * 1.3 + p.phase * 6.28)
      P.fromArray(ctx.at(x, z, ctx.heightAt(x, z) + bob))
      ctx.tiltAt(x, z, Q).multiply(turn.setFromAxisAngle(up, p.yaw))
      fleet.place(i, P, Q, { beam: true })
    })
    for (let i = places.length; i < max; i++) fleet.place(i, P, Q, { hidden: true })
    if (eye) E.fromArray(ctx.at(eye.x, eye.z, eye.h))
    const look = ctx.look()
    fleet.update(E, look === 'night' ? -1 : look === 'dusk' ? -0.05 : 1)
    if (places.length) world.revision++
  })
  world.robotaxis = {
    fleet,
    count: () => places.length,
    /** A view of the first robotaxi in world units: { eye, target, x, z } (null when none is placed). */
    first: () => {
      const p = places[0]
      if (!p) return null
      const k = ctx.root.scale.x
      const target = ctx.at(p.x, p.z, ctx.heightAt(p.x, p.z) + 0.9).map((v) => v * k)
      // from the front quarter, 8 m out and 2 m up
      const a = p.yaw + 0.75,
        ex = p.x + Math.sin(a) * 8,
        ez = p.z + Math.cos(a) * 8
      const eye = ctx.at(ex, ez, ctx.heightAt(ex, ez) + 2).map((v) => v * k)
      return { eye, target, x: p.x, z: p.z }
    },
  }
  return world.robotaxis
}
