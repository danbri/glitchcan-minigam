import { Group, BoxGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { implicit } from '../engine/implicit.js'
import { bodySpace, fieldCollider } from '../engine/body-space.js'
import { trackingShot } from '../engine/tracking-shot.js'
import { CLAUDIO } from './claudio-body.js'
import { coat } from './claudio-visit.js'
import { parkWalk, outing, lineClear } from './claudio-walk.js'
import { animal, contacts } from './wildlife.js'
import { mountStreetCrowd, streetCrowdOptions } from './street-crowd.js'

export const district = [148, 4, 165]
const scale = 0.1

// wharf-detail.js places the kerb face at 3.072 - .188/2 = 2.978 m.
// Allow a .95 m car half-width and .20 m to the kerb. Parking occupies
// the outside part of the lane here. The normal network assumes a lay-by.
export const parkRoad = { laneWidth: 2.978, kerb: -1.15 }
function fence() {
  const root = new Group(),
    box = new BoxGeometry()
  const part = (x, y, z, w, h, d, color) => {
    const mesh = new Mesh(box, new MeshStandardMaterial({ color }))
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    root.add(mesh)
  }
  for (const i of [-1, 1]) {
    part(0.8 * i, 0.055, 0, 0.18, 0.11, 0.68, 0x2d3032)
    part(0.8 * i, 0.5, 0, 0.064, 0.93, 0.08, 0xe04a16)
    part(0.8 * i, 1.01, 0, 0.1, 0.1, 0.1, 0xffbc31)
  }
  for (const y of [0.34, 0.76]) {
    part(0, y, 0, 1.91, 0.15, 0.08, 0xec461f)
    for (const i of [-2, -1, 0, 1, 2]) part(i * 0.38, y, 0, 0.19, 0.151, 0.085, 0xfff6db)
  }
  return root
}

// A small, reproducible sample of the local road data. The normal Moglob
// lane graph, contact bodies and vehicle fields still own the traffic.
export function districtRoads(map) {
  const list = []
  for (const [bridge, coords] of map.roads) {
    if (bridge) continue
    const points = []
    for (let i = 0; i < coords.length; i += 2) points.push([coords[i] / 10, coords[i + 1] / 10])
    if (points.some(([x, z]) => Math.hypot(x - 148, z - 165) < 175))
      list.push({ id: 'wharf-' + list.length, cls: 'residential', points })
  }
  return list
}

// Estimate a window highlight in the background of a shot using the first
// intersected building edge. Project the sun into the horizontal plane.
// A grazing reflection is a useful edge light, a head-on glint loses detail.
// This is a framing heuristic. It never alters the scene lighting.
export function facadeLight(walls, p, dx, dz, sun) {
  let nearest = 80,
    normal = null
  for (const wall of walls) {
    const { ax, az, dx: ux, dz: uz, len } = wall
    const det = dx * uz - dz * ux
    if (Math.abs(det) < 1e-6) continue
    const x = p.x - ax,
      z = p.z - az
    const d = (x * uz - z * ux) / det
    if (d <= 0 || d >= nearest) continue
    const t = (dx * z - dz * x) / det
    if (t < 0 || t > len) continue
    nearest = d
    normal = det > 0 ? [uz, -ux] : [-uz, ux]
  }
  if (!normal) return 0
  const [nx, nz] = normal
  const view = dx * nx + dz * nz
  if (sun[1] <= 0) return 0.15 * view
  const key = sun[0] * nx + sun[2] * nz
  if (key <= 0) return 0
  const alignment = 2 * key * view - dx * sun[0] - dz * sun[2]
  return 0.28 * key + 0.17 * (1 - view) - 0.68 * Math.max(0, alignment) ** 12
}

// The shared field character shader has one local light slot. Reduce the
// nearby street fixtures to an intensity-weighted direction to avoid a
// jump when crossing the halfway point. Positions are district metres.
export function streetLight(scene, start) {
  const lights = []
  const panels = scene.getObjectByName('Illuminated panels')
  if (panels) {
    const rows = panels.instanceMatrix.array
    for (let i = 12; i < rows.length; i += 16) {
      const x = rows[i],
        y = rows[i + 1],
        z = rows[i + 2]
      if (y > 8 && y < 12 && Math.hypot(start.x - x, start.z - z) < 60) lights.push([x, y, z])
    }
  }
  return (s, y) => {
    let X = 0,
      Y = 0,
      Z = 0,
      total = 0
    for (const [x, h, z] of lights) {
      const dx = x - s.x,
        dy = h - y,
        dz = z - s.z
      const w = 1 / (1 + 0.09 * (dx * dx + dy * dy + dz * dz))
      total += w
      X += dx * w
      Y += dy * w
      Z += dz * w
    }
    if (!total) return null
    const c = Math.cos(s.yaw),
      d = Math.sin(s.yaw)
    X /= total
    Y /= total
    Z /= total
    // Undo the shader's falloff for the virtual source, retaining that
    // of the individual lights. The shared shader supplies the warm tint.
    return [
      X * c - Z * d,
      Y,
      Z * c + X * d,
      Math.min(0.65, total * 0.92) * (1 + 0.09 * (X * X + Y * Y + Z * Z)),
    ]
  }
}

export function mountClaudio(world, field, contact, governor) {
  const path = parkWalk(world.londonMap.data, world.footways, field)
  const visit = outing(path, field),
    { run } = visit,
    { s } = run
  const root = world.add('claudio', new Group())
  root.scale.setScalar(scale)
  const dog = implicit(run.body.field),
    shade = contacts(false),
    barrier = fence()
  const ground = (x, z) => world.footways.heightAt(x, z, 0, 3.98)
  const space = (contact.space = bodySpace(contact, ground))
  const body = contact.add({
    id: 'claudio',
    kind: 'dog',
    mass: CLAUDIO.mass,
    always: true,
    height: 0.68,
    x: s.x,
    z: s.z,
    yaw: s.yaw,
    parts: [
      [0, 0.42, 0.18, 0.26, 0.68],
      [0, 0.08, 0.22, 0, 0.56],
      [0, -0.28, 0.18, 0, 0.52],
    ],
    onContact(ev, other, sign) {
      // The street already projects residual overlap. Remove velocity
      // into walls without applying the compliant pair impulse twice.
      if (!ev.static) return
      body.vx -= sign * ev.speed * ev.nx
      body.vz -= sign * ev.speed * ev.nz
      visit.recoil()
    },
  })
  space.respond(body, (hit) => {
    if (hit.impulse > 1) visit.recoil()
  })
  const gate = contact.add({
    id: 'barrier',
    kind: 'barrier',
    kinematic: true,
    mass: Infinity,
    height: 1.04,
    parts: Array.from({ length: 11 }, (_, i) => [(i - 5) * 0.17, 0, 0.11]),
  })
  gate.active = false
  const foxBody = contact.add({
    id: 'fox',
    kind: 'fox',
    mass: 7,
    kinematic: true,
    parts: [[0.28]],
    height: 0.45,
  })
  const people = new Map()
  let skin
  const lamp = streetLight(world.scene, s)
  dog.name = 'Claudio'
  dog.userData.fieldCharacter = {
    height: CLAUDIO.height,
    get yaw() {
      return s.yaw
    },
  }
  root.add(dog, shade.root, barrier)
  const fox = animal(world, 'foxStreet', 'fox', undefined, true)
  const channels = {}
  const crowd = streetCrowdOptions(location.hash, governor.tier)
  if (crowd) {
    if (!new URLSearchParams(location.hash.split('?')[1]).has('crowd')) crowd.count = 14
    crowd.lod = { ...crowd.lod, bodies: 2 }
    // Street system offsets the centreline to the two pavements. Include
    // the side street and return leg so walkers have places beyond the dog.
    const points = [
      [0, 0],
      [path.length, 0],
      [path.length, 27],
      [0, 27],
    ].map(([a, d]) => {
      const { x, z } = path.place(a, d)
      return [x, z]
    })
    world.streetCrowd = mountStreetCrowd(world, {
      points,
      statics: field,
      options: crowd,
      spectator: true,
      seed: 41,
      groundAt: (x, z) => world.footways.heightAt(x, z, 0, 3.98),
      movers: () => contact.movers(s.x, s.z, 80),
      name: 'Jubilee Park',
    })
  }
  const sense = () => {
    const f = fox.motion
    const actors = [
      {
        ...f.position,
        id: 'fox',
        label: 'Fox',
        r: 0.34,
        salience: 2.6,
        vx: f.speed * Math.sin(f.yaw),
        vz: f.speed * Math.cos(f.yaw),
      },
    ]
    for (const p of world.streetCrowd?.system.people ?? []) {
      if (!p.indoors && Math.hypot(s.x - p.x, s.z - p.z) < 15)
        actors.push({ id: p.id, label: 'Passer-by', x: p.x, z: p.z, vx: p.vx, vz: p.vz, r: 0.32 })
    }
    for (const c of contact.movers(s.x, s.z, 30, 'person', 1.75)) {
      const other = contact.get(c.id)
      if (other === body || other === foxBody || other === gate) continue
      actors.push({
        ...c,
        reach: other.reach,
        label: other.kind === 'cab' ? 'Traffic' : other.kind === 'crumble' ? 'Crumble' : other.kind,
        space: 1.25,
      })
    }
    // Probe in the direction of travel, at head height. A projected
    // silhouette (including a low flight) cannot by itself stop the dog.
    for (const [id, f] of space.fields) {
      for (let r = 0.5; r < 3.6; r += 0.36) {
        const p = { x: s.x + r * Math.sin(s.yaw), z: s.z + r * Math.cos(s.yaw) }
        p.y = ground(p.x, p.z) + 0.48
        if (f.nearest(p, 0.32, false) != null) {
          actors.push({ ...p, id, label: id, r: 0.32, salience: 4 })
          break
        }
      }
    }
    return actors
  }
  const clear = (a, b) => lineClear(field, a, b, 0.14, 0.12)
  const walls = []
  field.around(s.x, s.z, 128, (wall) => {
    if (wall.kind === 'building' && wall.type === 'segment') walls.push(wall)
  })
  const lighting = (p) => {
    const sun = world.sky?.sun ?? world.preset.sun
    const lit = sun[1] > 0.02 && clear(p, { x: p.x + sun[0] * 16, z: p.z + sun[2] * 16 })
    const water = world.waterAreas?.(new Vector3(p.x * scale, 0, p.z * scale)) ?? []
    return {
      sun,
      lit,
      reflection: (q, dx, dz) => facadeLight(walls, q, dx, dz, sun),
      wet: (x, z) =>
        water.some(([l, n, r, b]) => x * scale >= l && x * scale <= r && z * scale >= n && z * scale <= b),
    }
  }
  const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  // The camera can see a possible encounter before Claudio notices it.
  // This information never feeds back into the animal's decisions.
  function anticipate() {
    const { position, speed, yaw } = fox.motion
    const x = position.x - s.x,
      z = position.z - s.z
    if (Math.hypot(x, z) > 10 || x * Math.sin(s.yaw) + z * Math.cos(s.yaw) < -0.5) return
    return {
      label: 'Fox',
      x: position.x,
      z: position.z,
      vx: speed * Math.sin(yaw),
      vz: speed * Math.cos(yaw),
    }
  }
  const camera = trackingShot({
    subject: visit,
    path,
    clear,
    lighting,
    scale,
    calm,
    anticipate,
    blocked: (a, b) => space.blocked(a, b, body),
  })
  world.sceneCamera = camera
  world.outing = { visit, camera, dog, fox, space, body }
  // Inputs are the live actor poses at this tick, never patrol chapters,
  // future keys, screen pixels or renderer visibility.
  contact.sources.push((dt) => {
    const next = world.moglob?.placed?.instances.get('squibb-patrol')?.sub.dragon?.anatomy
    if (next !== skin) {
      skin = next
      if (skin) space.fields.set('Squibb', fieldCollider(skin, scale, world.scene))
      else space.fields.delete('Squibb')
    }
    for (const f of space.fields.values()) f.refresh()
    for (const b of people.values()) b.active = false
    for (const p of world.streetCrowd?.system.people ?? []) {
      if (p.indoors) continue
      let b = people.get(p)
      if (!b) {
        b = contact.add({ id: 'walker-' + p.id, kind: 'person', kinematic: true, parts: [[0.32]] })
        people.set(p, b)
      }
      Object.assign(b, { x: p.x, z: p.z, vx: p.vx, vz: p.vz, active: true })
    }
    gate.active = !!visit.gate
    if (gate.active) Object.assign(gate, { x: visit.gate.x, z: visit.gate.z, yaw: visit.gate.yaw })
    fox.step(dt, { x: s.x, z: s.z, y: ground(s.x, s.z) + 0.35 })
    const f = fox.motion
    Object.assign(foxBody, {
      x: f.position.x,
      z: f.position.z,
      vx: f.speed * Math.sin(f.yaw),
      vz: f.speed * Math.cos(f.yaw),
    })
    visit.update(dt, sense)
    Object.assign(body, { x: s.x, z: s.z, vx: s.vx, vz: s.vz, yaw: s.yaw })
    if (!dt) publish()
  })
  contact.after.push(() => {
    s.x = body.x
    s.z = body.z
    s.vx = body.vx
    s.vz = body.vz
    s.speed = Math.max(0, s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw))
    if (body.dx || body.dz) run.pose()
    publish()
  })
  function publish() {
    const y = ground(s.x, s.z)
    dog.position.set(s.x, y, s.z)
    dog.rotation.y = s.yaw
    dog.userData.fieldCharacter.light = world.preset.night ? lamp(s, y) : null
    dog.setChannels(coat(run, channels))
    dog.visible = camera.rig.view !== 'eyes' || camera.rig.held
    shade.root.position.copy(dog.position)
    shade.root.rotation.y = s.yaw
    let k = 2
    for (const side of ['L', 'R'])
      for (const fore of [true, false]) {
        const mesh = shade.root.children[k++],
          [x, y, z] = channels[(fore ? 'hand' : 'foot') + side + '_c']
        mesh.position.set(x, 0.009, z)
        mesh.material.opacity =
          0.88 * Math.max(0, 1 - (y - (fore ? CLAUDIO.fore : CLAUDIO.hind).pad.radii[1]) / 0.115)
      }
    barrier.visible = !!visit.gate
    if (visit.gate) {
      const g = visit.gate
      barrier.position.set(g.x, g.y, g.z)
      barrier.rotation.y = g.yaw
    }
  }
  const p = path.at(0)
  return {
    label: 'Claudio',
    camera: [(p.x + 3) * scale, 0.51, p.z * scale],
    target: [p.x * scale, 0.45, p.z * scale],
    min: 0.045,
    max: 2.1e6,
    near: 0.008,
    far: 800,
    ground: 0.399,
    fov: 39,
    portraitZoom: 25,
    free: true,
  }
}
