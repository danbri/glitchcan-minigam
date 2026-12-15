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
// One call from titan-city.js; docs/vehicles-20261215.md. Parkie 04, a civic
// robot of the Org (parkie.js, docs/parkie-20261215.md), keeps the queue at the
// first dock: a lit baton, waves the shuttle in.
import { Quaternion, Vector3 } from 'three'
import { addParkies } from './parkie.js'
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
  let parkie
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
    if (parkie === undefined && places.length) parkie = dockParkie(world, ctx, places)
    if (parkie) parkie.step(dt ?? 0, t, eye)
    if (eye) E.fromArray(ctx.at(eye.x, eye.z, eye.h))
    const look = ctx.look()
    fleet.update(E, look === 'night' ? -1 : look === 'dusk' ? -0.05 : 1)
    if (places.length) world.revision++
  })
  world.robotaxis = {
    fleet,
    parkie: () => parkie ?? null,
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

/**
 * Parkie 04 at the first dock of `places`: on the pavement 3.2 m to the side of the docked robotaxi, facing the
 * street, its beat along the kerb; it waves the dock's shuttle in when it glides back (stationTaxis pairs them).
 */
function dockParkie(world, ctx, places) {
  const dock = places.find((p) => !p.shuttle)
  if (!dock) return null
  const shuttle = places.find((p) => p.shuttle && Math.hypot(p.x - dock.x, p.z - dock.z) < 20)
  // the pavement side: away from the street's centre line (stationTaxis puts the docked car 2.2 m off it)
  const nx = -Math.cos(dock.yaw),
    nz = Math.sin(dock.yaw)
  const hx = dock.x + nx * 3.2,
    hz = dock.z + nz * 3.2
  const fx = Math.sin(dock.yaw),
    fz = Math.cos(dock.yaw)
  const up = new Vector3(0, 1, 0),
    turn = new Quaternion(),
    Q = new Quaternion(),
    P = new Vector3(),
    one = new Vector3(1, 1, 1)
  const parkies = addParkies(
    world,
    {
      root: ctx.root,
      late: true,
      groundY: (x, z) => ctx.heightAt(x, z),
      sunUp: () => (ctx.look() === 'night' ? -1 : ctx.look() === 'dusk' ? -0.05 : 1),
      matrixAt: (x, z, yaw, out) => {
        P.fromArray(ctx.at(x, z, ctx.heightAt(x, z)))
        ctx.tiltAt(x, z, Q).multiply(turn.setFromAxisAngle(up, yaw))
        return out.compose(P, Q, one)
      },
    },
    [
      {
        id: 'parkie-04',
        number: 4,
        wear: 0.3,
        dents: 1.4,
        tool: 1,
        job: 'queue',
        home: { x: hx, z: hz, yaw: Math.atan2(-nx, -nz) },
        beat: [
          [hx - fx * 5, hz - fz * 5],
          [hx + fx * 5, hz + fz * 5],
        ],
      },
    ],
  )
  return {
    parkies,
    step(dt, t, eye) {
      const arrivals = []
      if (shuttle) {
        // the shuttle's cycle (as above): out 24 m and back every 40 s; coming back in the second half
        const c = (t / 40 + shuttle.phase) % 1
        const u = 0.5 - 0.5 * Math.cos(c * Math.PI * 2)
        if (c > 0.55 && c < 0.97) {
          const along = -24 * u
          arrivals.push({ id: 'shuttle', x: shuttle.x + Math.sin(shuttle.yaw) * along, z: shuttle.z + Math.cos(shuttle.yaw) * along })
        }
      }
      const people = eye && eye.h - ctx.heightAt(eye.x, eye.z) < 2.6 ? [{ x: eye.x, z: eye.z }] : []
      parkies.update(globalThis.player?.camera ?? null, () => ({ arrivals, people }), dt)
    },
  }
}
