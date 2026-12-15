// Vehicles any world can use: a fleet of one model (vehicle-model.js) drawn as
// instanced meshes, one a part and level of detail (near, mid, far, then
// nothing), wheels that turn and steer, lights by the sun's elevation. The cars'
// driving is engine/traffic/ (docs/traffic-20261215.md).
// Units: metres in the fleet's frame (a world scales the root, e.g. 0.1).
// Design, costs and limits: docs/vehicles-20261215.md.
import {
  AdditiveBlending,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  Color,
} from 'three'
import { CAB, buildVehicle } from './vehicle-model.js'
import { nightGlow } from './sun-sky.js'

/** Distances (metres) at which a car changes level of detail: near below the first, mid, far, none past the last. */
export const LOD_DISTANCES = Object.freeze([32, 140, 520])

/** The level of detail (0, 1, 2, or -1: not drawn) at a distance, with the distances in use. */
export function lodAt(distance, distances = LOD_DISTANCES) {
  for (let k = 0; k < distances.length; k++) if (distance < distances[k]) return k
  return -1
}

/**
 * The light of a vehicle's lamps from the sine of the sun's elevation: 0.35
 * of full by day (lenses read as lamps but do not glow), full from 6 degrees
 * below the horizon (sun-sky.js nightGlow), with the beams on the ground.
 */
export function lampLevel(sunUp) {
  const glow = nightGlow(sunUp)
  return { lens: 0.38 + 1.25 * glow, beam: glow }
}

/** The materials of a fleet: car paint with a clear coat, trim, glass, rubber, lit lamps and beams. */
export function vehicleMaterials(spec = CAB) {
  // userData.coat: the clear coat's share of a sky reflection (gpu-mesh.js coatOver); 0 for none.
  const coat = (m, k) => {
    m.userData.coat = k
    return m
  }
  const robot = spec.cabin === 'canopy'
  // the lenses are emitters (emissive.js 'vehicle-lamp': nits through the world's exposure, brighter at night)
  const lamp = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  lamp.userData.emitter = 'vehicle-lamp'
  const beam = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  beam.userData.nightLit = true
  return {
    paint: coat(new MeshStandardMaterial({ vertexColors: true, roughness: robot ? 0.22 : 0.3, metalness: 0 }), robot ? 0.9 : 0.7),
    trim: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.15 }), 0.45),
    glass: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, transparent: true, opacity: robot ? 0.42 : 0.6, depthWrite: false }), 1),
    wheel: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1 }), 0.15),
    body: coat(new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0 }), 0.6),
    lights: lamp,
    beam,
  }
}

const tmpM = new Matrix4(),
  wheelM = new Matrix4(),
  wheelWorld = new Matrix4(),
  spinQ = new Quaternion(),
  steerQ = new Quaternion(),
  flipQ = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI),
  X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  one = new Vector3(1, 1, 1),
  wp = new Vector3(),
  tint = new Color()

/**
 * A fleet of up to `max` vehicles of one spec. Each frame: place(i, ...) each
 * vehicle, then update(eye, sunUp). Returns { root, place, update, stats, dispose }.
 *   place(i, position: Vector3, quaternion: Quaternion, { steer, spin, lamps, beam, hidden })
 *     steer: front wheel angle (radians, + to the left); spin: wheel turn (radians);
 *     lamps: 0..1 scale of the lamps (parked cabs dim theirs); beam: false for no ground light.
 *   update(eye: Vector3 in the fleet frame, sunUp: sine of the sun's elevation, distances?)
 */
export function createFleet({ spec = CAB, max = 16, name = 'Vehicles', distances = LOD_DISTANCES } = {}) {
  const root = new Group()
  root.name = name
  const materials = vehicleMaterials(spec)
  const lods = [0, 1, 2].map((l) => buildVehicle(spec, l))
  const meshes = lods.map((v, l) => {
    const out = {}
    for (const [part, geometry] of Object.entries(v.parts)) {
      const n = part === 'wheel' ? 4 * max : max
      const mesh = new InstancedMesh(geometry, materials[part], n)
      mesh.name = name + ' ' + part + ' ' + l
      mesh.count = 0
      mesh.frustumCulled = false
      // instance colour: the lamp scale per vehicle (parked cabs dim theirs)
      if (part === 'lights') mesh.setColorAt(0, tint.setRGB(1, 1, 1))
      // the ground light lies on the road: not in a water mirror
      if (part === 'beam') mesh.userData.reflect = false
      out[part] = mesh
      root.add(mesh)
    }
    return out
  })
  const poses = Array.from({ length: max }, () => ({ p: new Vector3(), q: new Quaternion(), steer: 0, spin: 0, lamps: 1, beam: true, hidden: true }))
  let used = 0
  function place(i, position, quaternion, o = {}) {
    const s = poses[i]
    s.p.copy(position)
    s.q.copy(quaternion)
    s.steer = o.steer ?? 0
    s.spin = o.spin ?? 0
    s.lamps = o.lamps ?? 1
    s.beam = o.beam !== false
    s.hidden = !!o.hidden
    used = Math.max(used, i + 1)
  }
  const stats = { lod: [0, 0, 0], hidden: 0, triangles: 0, draws: 0 }
  function update(eye, sunUp, dist = distances) {
    const level = lampLevel(sunUp)
    materials.beam.color.setScalar(level.beam)
    const counts = [0, 0, 0],
      beams = [0, 0]
    for (let i = 0; i < used; i++) {
      const s = poses[i]
      const l = s.hidden ? -1 : lodAt(s.p.distanceTo(eye), dist)
      if (l < 0) continue
      const k = counts[l]++
      tmpM.compose(s.p, s.q, one)
      const m = meshes[l]
      for (const part of Object.keys(m)) {
        if (part === 'wheel' || part === 'beam') continue
        m[part].setMatrixAt(k, tmpM)
      }
      m.lights.setColorAt(k, tint.setScalar(s.lamps))
      if (m.beam && s.beam && level.beam > 0.01) m.beam.setMatrixAt(beams[l]++, tmpM)
      if (m.wheel) {
        const centres = lods[l].wheel
        for (let w = 0; w < 4; w++) {
          const [x, y, z] = centres[w]
          // spin about x, then steer the front pair about y, then the left side turned to face out
          spinQ.setFromAxisAngle(X, s.spin)
          if (z > 0) spinQ.premultiply(steerQ.setFromAxisAngle(Y, s.steer))
          if (x < 0) spinQ.multiply(flipQ)
          wheelM.compose(wp.set(x, y, z), spinQ, one)
          m.wheel.setMatrixAt(4 * k + w, wheelWorld.multiplyMatrices(tmpM, wheelM))
        }
      }
    }
    stats.triangles = 0
    stats.draws = 0
    for (let l = 0; l < 3; l++) {
      const m = meshes[l]
      for (const [part, mesh] of Object.entries(m)) {
        const n = part === 'wheel' ? 4 * counts[l] : part === 'beam' ? (level.beam > 0.01 ? beams[l] : 0) : counts[l]
        mesh.count = n
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        if (n) {
          stats.draws++
          stats.triangles += n * (mesh.geometry.index.count / 3)
        }
      }
    }
    stats.lod = counts
    stats.hidden = used - counts[0] - counts[1] - counts[2]
    return stats
  }
  function dispose() {
    for (const m of meshes) for (const mesh of Object.values(m)) mesh.dispose()
    for (const v of lods) for (const g of Object.values(v.parts)) g.dispose()
    for (const mat of Object.values(materials)) mat.dispose()
    root.removeFromParent()
  }
  return { root, place, update, stats, dispose, spec, lods, meshes, materials }
}

// Driving: the self-driving traffic in engine/traffic/ (docs/traffic-20261215.md) replaced the scripted drivers
// that were here (createDrivers, drivableNetwork, rankSlots) on 2026-12-15.
