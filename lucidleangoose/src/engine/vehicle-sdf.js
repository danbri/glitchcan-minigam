// Vehicles authored as SDF: one Lucid field scene (public/vehicles/cab.json,
// robotaxi.json; scripts/fields/cab.mjs) drawn as instanced fields near the eye
// and as a mesh baked once from the same scene further away.
//   live, full   the body program (every part but the wheels) and the wheel
//                program, each one instanced draw for every car (field-fleet.js);
//                wheels are four instances a car that turn and steer.
//   live, mid    a second body program without the small parts (mirrors, door
//                details): fewer primitives where a car is small on screen.
//   baked        surface nets of the mid scene with its wheels (sdf-mesh.js via
//                bakeProgram), one instanced mesh, and the lamps baked apart as
//                an unlit mesh that glows at night. Also the whole fleet when the
//                page draws with WebGL2 (no field renderer there).
// Which car gets which: its height on screen, nearest first, within a budget
// of live cars (budget.near, budget.mid). The same API as vehicles.js
// createFleet: place(i, position, quaternion, { steer, spin, lamps, beam,
// hidden }) each frame, then update(eye, sunUp, view).
// The night light on the ground (the beams) is the triangle part of
// vehicle-model.js: a light on the road, not the car.
// Design, costs and measurements: docs/vehicles-20261215.md, section 8.
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Uint32BufferAttribute,
  Vector3,
  Box3,
} from 'three'
import { compileField } from './field-program.js'
import { sampleFieldPadded } from './field-sample.js'
import { meshSDF } from './sdf-mesh.js'
import { fleetObject } from './field-fleet.js'
import { lampLevel, LOD_DISTANCES } from './vehicles.js'
import { buildVehicle, CAB, ROBOTAXI } from './vehicle-model.js'
import { sunLight } from './sun-sky.js'

/** Parts left out of the mid level (small on screen). */
export const NEAR_ONLY = Object.freeze(['Mirrors', 'Details'])
/** Parts that glow: baked apart for the far level, unlit and brighter at night. */
export const LAMP_PARTS = Object.freeze(['Lamps', 'RoofSign', 'Stripes', 'Sensors'])
/** Screen height (pixels) of a car at which it is drawn live in full, and live at the mid level. */
export const LIVE_PIXELS = Object.freeze({ near: 110, mid: 36 })
/** Live cars at most (the rest are baked): default, and the quest and phone tiers. */
export const LIVE_BUDGET = Object.freeze({ near: 4, mid: 4 })
export const SMALL_BUDGET = Object.freeze({ near: 2, mid: 2 })
/**
 * Cells along the car's length for the bake and its lamps; and for the coarse bake of the same scene past
 * distances[1] (a car of a few pixels in traffic: about 480 + 300 triangles in place of 2,100 + 800).
 */
export const BAKE_CELLS = Object.freeze({ body: 26, lamps: 56, farBody: 12, farLamps: 24 })

/**
 * A copy of a vehicle document with only some parts: refs to defs whose name fails keep(name) are left out
 * of the root (unions keep their other children; an empty union or transform is dropped).
 */
export function selectParts(doc, keep) {
  const out = structuredClone(doc)
  function walk(n) {
    if (!n) return null
    if (n.type === 'ref') return keep(n.id) ? n : null
    if (n.type === 'union' || n.type === 'group') {
      const children = n.children.map(walk).filter(Boolean)
      return children.length ? { ...n, children } : null
    }
    if (n.type === 'transform') {
      const child = walk(n.child)
      return child ? { ...n, child } : null
    }
    return n
  }
  out.root = walk(out.root)
  return out
}

/** The programs of one vehicle document: { near, mid, wheel (null without a Wheel def), far, lamps }. */
export function vehiclePrograms(doc) {
  const near = compileField(selectParts(doc, (p) => p !== 'Wheels'))
  const mid = compileField(selectParts(doc, (p) => p !== 'Wheels' && !NEAR_ONLY.includes(p)))
  const wheel = doc.defs?.Wheel ? compileField({ ...structuredClone(doc), root: { type: 'ref', id: 'Wheel' } }) : null
  const far = compileField(selectParts(doc, (p) => !NEAR_ONLY.includes(p)))
  const lampDoc = selectParts(doc, (p) => LAMP_PARTS.includes(p))
  const lamps = lampDoc.root ? compileField(lampDoc) : null
  return { near, mid, wheel, far, lamps }
}

/** The wheel centres (metres, car frame) from the document's values: front left, front right, rear left, rear right. */
export function wheelCentres(program) {
  const z = (program.signals.wheelbase ?? CAB.wheelbase) / 2
  return [
    [-0.8, 0.345, z],
    [0.8, 0.345, z],
    [-0.8, 0.345, -z],
    [0.8, 0.345, -z],
  ]
}

/**
 * Bake a program to a mesh in its own frame: surface nets (sdf-mesh.js), a colour per region (its first
 * primitive's), thin regions thickened by `pad` cells so lamps and stripes survive. Returns a BufferGeometry or null.
 */
export function bakeVehicle(program, cells, pad = 0) {
  const box = new Box3()
  for (const g of program.visibleGroups ?? program.groups) box.union(g.bounds)
  if (box.isEmpty()) return null
  const size = box.getSize(new Vector3())
  const h = Math.max(size.x, size.y, size.z) / cells
  box.expandByScalar(h * (1 + pad))
  const p = new Vector3()
  const grow = () => pad * h
  const sdf = (x, y, z) => sampleFieldPadded(program, p.set(x, y, z), grow)[0]
  const color = (q) => {
    const [, g] = sampleFieldPadded(program, p.set(q[0], q[1], q[2]), grow)
    const c = g?.shapes?.[0]?.color
    return c ? [c.x, c.y, c.z] : [0.5, 0.5, 0.5]
  }
  const { min, max } = box
  const n = Math.max(2, Math.ceil((Math.max(size.x, size.y, size.z) + 2 * h * (1 + pad)) / h))
  const bake = meshSDF(sdf, [min.x, min.y, min.z, max.x, max.y, max.z], Math.min(256, n), { color })
  if (!bake.indices.length) return null
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(bake.positions, 3))
  g.setAttribute('normal', new Float32BufferAttribute(bake.normals, 3))
  g.setAttribute('color', new Float32BufferAttribute(bake.colors, 3))
  g.setIndex(new Uint32BufferAttribute(bake.indices, 1))
  g.computeBoundingSphere()
  return g
}

/** Screen height in pixels of an object `size` metres tall at `distance` metres, for a vertical field of view (degrees) and a viewport height. */
export function screenPixels(size, distance, fov = 60, height = 900) {
  return (size / Math.max(1e-6, distance)) * (height / (2 * Math.tan(((fov * Math.PI) / 180) / 2)))
}

const DAY_KEY = [1.18, 1.1, 0.96],
  MOON_KEY = [0.05, 0.065, 0.1],
  ZENITH = [0.2, 0.4, 0.72]
const norm3 = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}
/**
 * The light of a fleet's fields (field-fleet.js fleetState) from the world's sun (sun-sky.js: world.sky.sun on a
 * globe, else the look's sun) and the sine of its elevation at the cars: the sun, the direct light (a weak
 * cool moon at night), the sky light (at least 0.1: street light) and the zenith colour.
 */
export function fleetLight(world, sunUp) {
  const { key, ambient } = sunLight(sunUp)
  const sun = norm3(world?.sky?.sun ?? world?.preset?.sun ?? [0.52, 0.72, 0.46])
  const top = world?.preset?.top ?? ZENITH
  return {
    sun,
    key: DAY_KEY.map((d, i) => d * key + MOON_KEY[i] * (1 - key)),
    ambient: Math.max(0.1, ambient),
    zenith: top.map((c) => c * (0.12 + 0.88 * ambient)),
    // 0 by day to 1 at night (the 'lamp' level of characters/body.js lampLevel, as a share): env 5 finishes read it
    // as c.species (field-fleet.js fleetState), as Drift's walkers read u.windows
    night: sunUp < -0.02 ? 1 : sunUp < 0.15 ? 0.43 : 0,
  }
}

const one = new Vector3(1, 1, 1),
  X = new Vector3(1, 0, 0),
  Y = new Vector3(0, 1, 0),
  flipQ = new Quaternion().setFromAxisAngle(Y, Math.PI),
  carM = new Matrix4(),
  wheelM = new Matrix4(),
  spinQ = new Quaternion(),
  steerQ = new Quaternion(),
  wp = new Vector3(),
  tint = new Color()

/**
 * A fleet of up to `max` cars of one SDF document.
 *   doc       a vehicle document (cab.json, robotaxi.json)
 *   world     the world: its sky and look for the light (both stages draw live cars: the WebGL2 stage bakes
 *             each fleet's program once and draws it instanced with the same finishes, field-material-gl.js)
 *   budget    { near, mid, pixels? }: live cars at most (LIVE_BUDGET; SMALL_BUDGET on the quest and phone tiers);
 *             pixels, if given, replaces LIVE_PIXELS.near (measurements force every car live with 0)
 *   distances LOD_DISTANCES: the beams end at distances[1], every car at distances[2]
 *   spec      CAB or ROBOTAXI: only for the beams on the ground
 * Returns { root, place, update, stats, setDocument, document, programs, anatomy, dispose }.
 */
export function createSdfFleet({ doc, world = null, max = 16, name = 'Vehicles', budget = LIVE_BUDGET, distances = LOD_DISTANCES, spec = doc?.meridianWorld === 'robotaxi' ? ROBOTAXI : CAB } = {}) {
  const root = new Group()
  root.name = name
  // the long-press card names a car (its document's title: Cab, Robotaxi) at every level, the baked far one too
  // (navigation.js labelOf)
  root.userData.cardName = doc?.title ?? name
  let document = structuredClone(doc)
  let programs = vehiclePrograms(document)
  const near = fleetObject(programs.near, max, name + ' · SDF near')
  const mid = fleetObject(programs.mid, max, name + ' · SDF mid')
  const wheels = fleetObject(programs.wheel ?? programs.near, 4 * max, name + ' · SDF wheels')
  root.add(near, mid, wheels)
  // the baked level: body (paint with a clear coat), lamps (unlit, night-lit) and the beams on the road
  const bodyMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0 })
  bodyMaterial.userData.coat = 0.6
  const lampMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  lampMaterial.userData.emitter = 'vehicle-lamp'
  const beamMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })
  beamMaterial.userData.nightLit = true
  const mesh = buildVehicle(spec, 1)
  const beamGeometry = mesh.parts.beam
  for (const g of Object.values(mesh.parts)) if (g !== beamGeometry) g.dispose()
  const baked = { body: null, lamps: null, farBody: null, farLamps: null }
  function bake() {
    for (const k of ['body', 'lamps', 'farBody', 'farLamps']) {
      if (baked[k]) {
        baked[k].removeFromParent()
        baked[k].geometry.dispose()
        baked[k].dispose()
        baked[k] = null
      }
    }
    const body = bakeVehicle(programs.far, BAKE_CELLS.body, 0.3)
    const lamps = programs.lamps ? bakeVehicle(programs.lamps, BAKE_CELLS.lamps, 0.6) : null
    if (body) baked.body = new InstancedMesh(body, bodyMaterial, max)
    if (lamps) baked.lamps = new InstancedMesh(lamps, lampMaterial, max)
    const farBody = bakeVehicle(programs.far, BAKE_CELLS.farBody, 0.3)
    const farLamps = programs.lamps ? bakeVehicle(programs.lamps, BAKE_CELLS.farLamps, 0.6) : null
    if (farBody) baked.farBody = new InstancedMesh(farBody, bodyMaterial, max)
    if (farLamps) baked.farLamps = new InstancedMesh(farLamps, lampMaterial, max)
    for (const [k, m] of Object.entries(baked)) {
      if (!m) continue
      m.name = name + ' · baked ' + k
      m.count = 0
      m.frustumCulled = false
      if (k === 'lamps' || k === 'farLamps') m.setColorAt(0, tint.setRGB(1, 1, 1))
      root.add(m)
    }
  }
  bake()
  const beams = new InstancedMesh(beamGeometry, beamMaterial, max)
  beams.name = name + ' · beams'
  beams.count = 0
  beams.frustumCulled = false
  beams.userData.reflect = false
  root.add(beams)
  /** The anatomy the Node editor edits (main.js, live-session.js): the near program and the document. */
  const anatomy = { program: programs.near, lucidDocument: document, name: document.title }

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
  const order = []
  const stats = { live: [0, 0], baked: 0, far: 0, hidden: 0, wheels: 0, draws: 0, triangles: 0, regions: [0, 0, 0], beams: 0 }
  /**
   * eye: the eye in the fleet's frame (metres); sunUp: the sine of the sun's elevation at the cars;
   * view: { fov (degrees), height (pixels) } for the screen size (default 60 degrees, 900 px).
   */
  function update(eye, sunUp, view = {}) {
    const level = lampLevel(sunUp)
    const light = fleetLight(world, sunUp)
    near.fieldFleet.light = mid.fieldFleet.light = wheels.fieldFleet.light = light
    beamMaterial.color.setScalar(level.beam)
    // the live cars' lamps: the emitter's radiance this frame (emissive.js, kept by the mesh pass on world.emitters)
    const lensLight = world?.emitters?.['vehicle-lamp'] ?? level.lens
    root.updateWorldMatrix(true, false)
    const world0 = root.matrixWorld
    order.length = 0
    for (let i = 0; i < used; i++) {
      const s = poses[i]
      if (s.hidden) continue
      s.d = s.p.distanceTo(eye)
      if (s.d < distances[2]) order.push(s)
    }
    order.sort((a, b) => a.d - b.d)
    const height = (programs.near.signals.roofHeight ?? 1.5) + 0.1
    const fN = near.fieldFleet,
      fM = mid.fieldFleet,
      fW = wheels.fieldFleet
    let nN = 0,
      nM = 0,
      nW = 0,
      nB = 0,
      nL = 0,
      nFB = 0,
      nFL = 0,
      nBeam = 0
    const centres = programs.wheel ? wheelCentres(programs.near) : null
    for (const s of order) {
      const px = screenPixels(height, s.d, view.fov, view.height)
      carM.compose(s.p, s.q, one)
      const lens = lensLight * s.lamps
      if (px >= (budget.pixels ?? LIVE_PIXELS.near) && nN < budget.near) {
        fN.matrices[nN].multiplyMatrices(world0, carM)
        fN.lights[4 * nN] = lens
        nN++
      } else if (px >= LIVE_PIXELS.mid && nM < budget.mid) {
        fM.matrices[nM].multiplyMatrices(world0, carM)
        fM.lights[4 * nM] = lens
        nM++
      } else if (s.d >= distances[1] && baked.farBody) {
        // far: the coarse bake (no beams on the road this far out)
        baked.farBody.setMatrixAt(nFB++, carM)
        if (baked.farLamps) {
          baked.farLamps.setMatrixAt(nFL, carM)
          baked.farLamps.setColorAt(nFL++, tint.setScalar(s.lamps))
        }
        continue
      } else {
        if (baked.body) baked.body.setMatrixAt(nB++, carM)
        if (baked.lamps) {
          baked.lamps.setMatrixAt(nL, carM)
          baked.lamps.setColorAt(nL++, tint.setScalar(s.lamps))
        }
        if (s.beam && level.beam > 0.01 && s.d < distances[1]) beams.setMatrixAt(nBeam++, carM)
        continue
      }
      if (s.beam && level.beam > 0.01) beams.setMatrixAt(nBeam++, carM)
      if (!centres) continue
      for (let w = 0; w < 4; w++) {
        const [x, y, z] = centres[w]
        // spin about x, steer the front pair about y, the left pair turned to face out
        spinQ.setFromAxisAngle(X, s.spin)
        if (z > 0) spinQ.premultiply(steerQ.setFromAxisAngle(Y, s.steer))
        if (x < 0) spinQ.multiply(flipQ)
        wheelM.compose(wp.set(x, y, z), spinQ, one)
        fW.matrices[nW].multiplyMatrices(world0, carM).multiply(wheelM)
        fW.lights[4 * nW] = 0
        nW++
      }
    }
    fN.count = nN
    fM.count = nM
    fW.count = nW
    for (const m of [baked.body, baked.lamps, baked.farBody, baked.farLamps]) {
      if (!m) continue
      m.count = m === baked.body ? nB : m === baked.lamps ? nL : m === baked.farBody ? nFB : nFL
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    beams.count = nBeam
    beams.instanceMatrix.needsUpdate = true
    stats.live[0] = nN
    stats.live[1] = nM
    stats.baked = nB + nFB
    stats.far = nFB
    stats.wheels = nW
    stats.beams = nBeam
    stats.hidden = used - nN - nM - nB - nFB
    stats.regions = [programs.near.visibleGroups.length, programs.mid.visibleGroups.length, programs.wheel?.visibleGroups.length ?? 0]
    // draws: one a live program in use, one a baked mesh in use
    stats.draws = (nN ? 1 : 0) + (nM ? 1 : 0) + (nW ? 1 : 0) + (nB ? 1 : 0) + (nL ? 1 : 0) + (nFB ? 1 : 0) + (nFL ? 1 : 0) + (nBeam ? 1 : 0)
    stats.triangles =
      nB * (baked.body ? baked.body.geometry.index.count / 3 : 0) +
      nL * (baked.lamps ? baked.lamps.geometry.index.count / 3 : 0) +
      nFB * (baked.farBody ? baked.farBody.geometry.index.count / 3 : 0) +
      nFL * (baked.farLamps ? baked.farLamps.geometry.index.count / 3 : 0) +
      nBeam * (beamGeometry.index.count / 3)
    // proxy boxes the field pass rasterises: 12 triangles a region and instance
    stats.proxies = nN * stats.regions[0] + nM * stats.regions[1] + nW * stats.regions[2]
    return stats
  }
  /** Replace the document (the Node editor's Apply): new programs for every level, a new bake. */
  function setDocument(next) {
    const programsNext = vehiclePrograms(next)
    document = structuredClone(next)
    programs = programsNext
    near.program = programs.near
    mid.program = programs.mid
    wheels.program = programs.wheel ?? programs.near
    anatomy.program = programs.near
    anatomy.lucidDocument = document
    anatomy.name = document.title
    bake()
  }
  function dispose() {
    for (const m of [baked.body, baked.lamps, baked.farBody, baked.farLamps]) {
      m?.geometry.dispose()
      m?.dispose()
    }
    beams.dispose()
    bodyMaterial.dispose()
    lampMaterial.dispose()
    beamMaterial.dispose()
    beamGeometry.dispose()
    root.removeFromParent()
  }
  return {
    root,
    place,
    update,
    stats,
    setDocument,
    get document() {
      return document
    },
    get programs() {
      return programs
    },
    anatomy,
    near,
    mid,
    wheels,
    baked,
    beams,
    dispose,
  }
}
