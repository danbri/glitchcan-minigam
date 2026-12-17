// The bodies of the shared characters: every person is the one SDF definition of person-field.js, drawn at the
// level its height on screen asks for (system.js sets p.lod from p.px), with a dithered cross-fade when the level
// changes. Four draws for all people, whatever the count:
//   near   live SDF, the near program (about 22 primitives a person): one field draw for every near person
//   mid    live SDF, the mid program (about 11 primitives): one field draw
//   far    a mesh baked once from the mid program (each primitive tessellated, 6 sides), posed in the vertex
//          stage from the person's gait phase (gpu-mesh.js kind 29): one instanced draw
//   dot    the same bake at 4 sides with the torso, head, legs and coat only: one instanced draw
// The live levels have slots (tier caps); a person over the cap is drawn at the next level down. Under WebGL2
// (no field renderer) everyone near, mid and far is the far mesh, unposed (three.js's own shader).
// The cross-fade: both levels drawn for FADE s, the incoming keeping a growing share of its surface points and the
// outgoing the rest, chosen by a hash of the point in the person's frame (field-shader.js ditherCut, gpu-mesh.js
// kind 29), so both eyes of a headset cut the same points.
// Docs: docs/characters-20261215.md, section 11.
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  LinearFilter,
  PlaneGeometry,
  Quaternion,
  Vector3,
  Float32BufferAttribute,
  Frustum,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Sphere,
  SphereGeometry,
  Uint32BufferAttribute,
} from 'three'
import { fleetObject } from '../field-fleet.js'
import { fleetLight } from '../vehicle-sdf.js'
import { GHOST_FADE, registerAnatomy } from './anatomy-xray.js'
import { rateMemo } from './anatomy-rig.js'
import { bodyParams, JOINT_COUNT, lopeWeight, poseInto } from './gait.js'
import { personAnatomy } from './person-anatomy.js'
import { displaceWalker } from './walker-surface.js'
import { BAKE_GROUPS, FEATURE, bakeGroupOf, crowdProgram, dressPerson, personProgram, personSignals, SLOTS, tessellatePerson } from './person-field.js'

/** Pixels of the viewport per metre at a metre's distance, for the eye's camera (system.update's pxPerM). Pixels
 * of the page (CSS), not of the canvas: a lowered render resolution does not change the levels. */
export function pxPerMetre(camera = globalThis.player?.camera, height = globalThis.player?.canvas?.clientHeight) {
  const h = height || globalThis.innerHeight || 600
  return h / (2 * Math.tan((((camera?.fov ?? 45) * Math.PI) / 180) / 2))
}
/** Seconds of a level change's cross-fade. */
export const FADE = 0.35
/** Live SDF slots by tier: near and mid people drawn as fields at most (the rest one level down). */
export function sdfSlots(tier = 'desktop') {
  if (tier === 'quest') return { near: 4, mid: 12 }
  if (/phone/.test(tier)) return { near: 4, mid: 12 }
  return { near: 12, mid: 32 }
}
const LEVELS = ['near', 'mid', 'far', 'dot']

// ---- the programs and the bakes, made once a page and shared (a program is lent to one body set at a time) ----
const pool = { near: [], mid: [] }
function borrow(level, slots) {
  const free = pool[level].find((c) => !c.used && c.slots.length >= slots)
  if (free) {
    free.used = true
    return free
  }
  const c = crowdProgram(level, slots)
  c.used = true
  pool[level].push(c)
  return c
}
const streetParts = FEATURE.LegL | FEATURE.Torso | FEATURE.Head | FEATURE.Skirt | FEATURE.Hat | FEATURE.Hood | FEATURE.Bag | FEATURE.Box
const bakes = {}
/** One smaller shared mesh for ordinary street clothing. Any other feature selects the complete group. */
function bakeMeshes(g, features) {
  const street = g === 'people' && !(features & ~streetParts)
  const key = street ? 'street' : g
  if (bakes[key]) return bakes[key]
  const mid = personProgram('mid')
  const geo = (t) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(t.position, 3))
    g.setAttribute('normal', new Float32BufferAttribute(t.normal, 3))
    g.setAttribute('wall', new Float32BufferAttribute(t.wall, 4))
    g.setAttribute('panel', new Float32BufferAttribute(t.panel, 4))
    // WebGL2 (three.js's shader): a grey by slot, tinted by the person's upper colour
    const grey = [0.95, 0.8, 0.6, 0.35, 0.25, 0.7, 0.6, 0.1, 0.7, 1, 0.8]
    const col = new Float32Array((t.position.length / 3) * 3)
    for (let i = 0; i < col.length / 3; i++) col.fill(grey[t.panel[i * 4]] ?? 0.7, i * 3, i * 3 + 3)
    g.setAttribute('color', new Float32BufferAttribute(col, 3))
    g.setIndex(new Uint32BufferAttribute(t.index, 1))
    g.computeBoundingSphere()
    g.userData.triangles = t.triangles
    return g
  }
  const keep = level => part => BAKE_GROUPS[g][level](part) && (!street || !FEATURE[part] || (FEATURE[part] & streetParts))
  return bakes[key] = {
    far: geo(tessellatePerson(mid, { sides: 6, rings: 4, keep: keep('far') })),
    dot: geo(tessellatePerson(mid, { sides: 3, rings: 2, keep: keep('dot') })),
  }
}

// ---- the packing of a far or dot person's instance (gpu-mesh.js kind 29 reads it) ----
// colours as 5-6-5 bits in the low 16 bits of a float, a byte of other data above them (exact in f32)
const c565 = (c) => (Math.round(Math.min(1, Math.max(0, c[0])) * 31) << 11) | (Math.round(Math.min(1, Math.max(0, c[1])) * 63) << 5) | Math.round(Math.min(1, Math.max(0, c[2])) * 31)

/** The look and palette of each person for a setting ('earth', 'titan', 'titan-indoor'; outfits.js), in steps (a
 * generator: yields every 100 people); createBodies keeps them. */
export function* dressPeople(system, setting = 'earth') {
  for (const p of system.people) {
    dressPerson(p, setting)
    if (p.k % 100 === 99) yield
  }
}
/** The lamps' level of the lit parts (suit lights, rings, slits; the 'lamp' finish): Drift's 0.6 by day to 2 at
 * night (scene.wgsl case 24, part 8: 0.6 + 1.4 windows), as a share of night. */
export const lampLevel = (sunUp) => (sunUp < -0.02 ? 1 : sunUp < 0.15 ? 0.6 : 0.3)

/** A soft round blob (a 32 x 32 texture): alpha and colour fall from 1 in the middle to 0 at the edge, smoothly. The
 * contact shadows and the lanterns' light pools use it. */
function blobTexture() {
  const n = 32, d = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1
      const u = Math.max(0, 1 - x * x - y * y)
      const v = Math.round(255 * u * u)
      d.set([v, v, v, v], (j * n + i) * 4)
    }
  const t = new DataTexture(d, n, n)
  t.magFilter = t.minFilter = LinearFilter
  t.needsUpdate = true
  return t
}
/** A paper lantern: a ribbed sphere a little taller than wide, bright at its middle and darker toward the caps (the
 * bulb inside), with dark caps; unit size (the instance scales it). Vertex colours. */
function lanternGeometry() {
  const g = new SphereGeometry(1, 12, 8)
  const pos = g.attributes.position
  const col = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const r = Math.hypot(pos.getX(i), pos.getZ(i))
    // ribs: the paper pinched every 30 degrees
    const a = Math.atan2(pos.getZ(i), pos.getX(i))
    const rib = 1 - 0.06 * Math.abs(Math.cos(6 * a))
    pos.setXYZ(i, pos.getX(i) * rib, y, pos.getZ(i) * rib)
    const k = Math.abs(y) > 0.86 ? 0.12 : 0.35 + 0.65 * r * r
    col.set([k, k, k], i * 3)
  }
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

/** createBodies(system, { world, tier, setting, sunUp, light, shadows }) -> { root, update(view), counts, dispose() }.
 * setting: outfits.js ('earth', 'titan' out of doors, 'titan-indoor'); light: a fleet light
 * of its own (a room's lamps) in place of the sky's. shadows: soft contact shadows of the world's still things,
 * [[x, z, half length, half width, yaw]] in the people's frame (stalls, benches), drawn with the people's. */
export function createBodies(system, { world = null, tier = 'desktop', setting = 'earth', sunUp = null, light = null, shadows = [] } = {}) {
  const root = new Group()
  root.name = 'Characters'
  // the long-press card names a person at every level (navigation.js labelOf); a near one also offers Anatomy
  root.userData.cardName = 'Person'
  // The anatomy panel (docs/anatomy-panel-20261215.md): the skeleton and joints of the near person largest on
  // screen, one at a time; nothing is read while the panel and the look are off.
  const anatomy = world ? crowdAnatomy(world, system, root) : null
  const caps = sdfSlots(tier)
  // The world may be built before the first frame selects a renderer.
  if (system.lod && world) system.lod.liveFields = world.renderedBy === 'webgpu'
  // the people on the shared body engine (system.js nearBody) are at most those drawn near and live
  if (system.lod) system.lod.bodies = Math.min(system.lod.bodies ?? caps.near, caps.near)
  const live = { near: borrow('near', caps.near), mid: borrow('mid', caps.mid) }
  const fleets = {}
  for (const level of ['near', 'mid']) {
    const c = live[level]
    c.program.visibleGroups = []
    const o = fleetObject(c.program, 1, 'Characters · SDF ' + level)
    o.fieldFleet.count = 1
    // a long press on a near person offers the anatomy panel's crowd provider (engine/field-pick.js pickOwner)
    if (anatomy && level === 'near') o.userData.pickOwner = anatomy.object
    fleets[level] = o
    root.add(o)
  }
  const owner = { near: new Array(live.near.slots.length).fill(null), mid: new Array(live.mid.slots.length).fill(null) }
  const n = system.people.length
  const material = new MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true })
  // the vertex stage poses and colours it (gpu-mesh.js kind 29)
  material.userData.crowd = true
  // meshes[level + group]: far and dot of each bake group (people, robot); sized for the people of the group
  const meshes = {}
  const inGroup = { people: 0, robot: 0 }
  const features = { people: 0, robot: 0 }
  for (const p of system.people) {
    if (!p.dress) dressPerson(p, setting)
    const group = bakeGroupOf(p.dress.outfit)
    inGroup[group]++
    features[group] |= p.dress.features
  }
  for (const level of ['far', 'dot'])
    for (const g of Object.keys(BAKE_GROUPS)) {
      // a group nobody here belongs to (robots on Earth) has no mesh
      if (!inGroup[g]) continue
      const cap = inGroup[g] + 8
      const m = new InstancedMesh(bakeMeshes(g, features[g])[level], material, cap)
      m.instanceColor = new InstancedBufferAttribute(new Float32Array(cap * 4), 4)
      m.name = 'Characters · ' + level + (g === 'robot' ? ' · robots' : '')
      m.frustumCulled = false
      // the renderer culls the instances to each view (gpu-mesh.js): people behind the eye draw no triangles
      m.userData.cullInstances = 'always'
      m.count = 0
      // the instance matrices carry the palette in their bottom row: no three.js picking on them
      m.raycast = () => {}
      meshes[level + g] = m
      root.add(m)
    }
  // lanterns (glowing) and props of the places, if the system has any
  const glowGeo = new SphereGeometry(1, 10, 6)
  const lanternGeo = lanternGeometry()
  const lanternMat = new MeshBasicMaterial({ color: '#ffb35c', vertexColors: true })
  const lanternMesh = new InstancedMesh(lanternGeo, lanternMat, Math.max(1, system.lanterns.length))
  lanternMesh.name = 'Characters · lanterns'
  const propMesh = new InstancedMesh(glowGeo, new MeshStandardMaterial({ roughness: 0.5 }), Math.max(1, system.props.length))
  propMesh.name = 'Characters · loose things'
  // each lantern's cord from its line to its top (a thin dark cylinder a metre long, stretched by the instance)
  const cordGeo = new CylinderGeometry(0.006, 0.006, 1, 4, 1, true).translate(0, 0.5, 0)
  const cordMat = new MeshBasicMaterial({ color: '#1c1510' })
  const cordMesh = new InstancedMesh(cordGeo, cordMat, Math.max(1, system.lanterns.length))
  cordMesh.name = 'Characters · lantern cords'
  // the lanterns' warm light on the counters and the ground under them, at dusk and night (added light, a blob)
  const blob = blobTexture()
  const poolMat = new MeshBasicMaterial({ color: '#ff9a40', map: blob, transparent: true, blending: AdditiveBlending, depthWrite: false })
  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const poolMesh = new InstancedMesh(flat, poolMat, Math.max(1, system.lanterns.length))
  poolMesh.name = 'Characters · lantern light'
  poolMesh.renderOrder = -1
  // contact shadows: a soft dark blob under every person drawn and under the world's still things (one draw)
  const shadowMat = new MeshBasicMaterial({ color: '#000000', map: blob, transparent: true, opacity: 0.55, depthWrite: false })
  const shadowCap = system.people.length + shadows.length
  const shadowMesh = new InstancedMesh(flat, shadowMat, Math.max(1, shadowCap))
  shadowMesh.name = 'Characters · contact shadows'
  shadowMesh.renderOrder = -2
  shadowMesh.raycast = poolMesh.raycast = cordMesh.raycast = () => {}
  for (const m of [lanternMesh, propMesh, cordMesh, poolMesh, shadowMesh]) {
    m.frustumCulled = false
    root.add(m)
  }
  // the still things' shadows, written once (the people's follow them each frame)
  {
    const m = new Matrix4(), q = new Quaternion(), up = new Vector3(0, 1, 0)
    shadows.forEach(([x, z, a, b, yaw = 0, y = 0], i) => shadowMesh.setMatrixAt(i, m.compose(new Vector3(x, y + 0.008, z), q.setFromAxisAngle(up, yaw), new Vector3(2 * a, 1, 2 * b))))
  }
  function poolAt(l) {
    const x = system.physics.p[l.anchor * 3], y = system.physics.p[l.anchor * 3 + 1], z = system.physics.p[l.anchor * 3 + 2]
    const c = system.places?.get?.(l.place)?.counter
    if (!c) return [x, y - 2.4, z, 1.6, 1.6]
    // within the counter top: as wide as 1.6 m allows, as deep as the counter
    const w = Math.min(1.6, c[3] - c[0])
    return [Math.min(c[3] - w / 2, Math.max(c[0] + w / 2, x)), c[4], (c[2] + c[5]) / 2, w, c[5] - c[2]]
  }
  const lineUp = new Vector3(0, 1, 0), dir = new Vector3(), quat = new Quaternion(), sc = new Vector3(), at3 = new Vector3()
  const c = new Color()
  if (system.lanterns.some((l) => l.color)) {
    lanternMat.color.set('#ffffff')
    system.lanterns.forEach((l, i) => lanternMesh.setColorAt(i, c.set(l.color ?? '#ffb35c').multiplyScalar(l.color ? 2.4 : 1)))
    lanternMesh.instanceColor.needsUpdate = true
  }
  system.props.forEach((q, i) => propMesh.setColorAt(i, c.setHSL((0.02 + 0.12 * ((i * 0.37) % 1)) % 1, 0.75, 0.45)))
  if (propMesh.instanceColor) propMesh.instanceColor.needsUpdate = true

  // per person: the look, the palette and its packing, once
  for (const p of system.people) {
    // (a district built over frames dresses its people in steps beforehand: dressPeople; the rest above)
    p.dl = null // the level drawn
    p.fl = null // the level fading out
    p.fa = 1 // the fade's progress
    p.reverseFade = false // keep the same surface samples when turning back
    p.sdf = { near: -1, mid: -1 }
  }
  const frustum = new Frustum(),
    localVP = new Matrix4(),
    sphere = new Sphere()
  const m4 = new Matrix4()
  const counts = { near: 0, mid: 0, far: 0, dot: 0, fading: 0, people: 0, regions: 0, triangles: 0, draws: 0, sdfMs: 0 }
  const cand = { near: [], mid: [] }
  let lastT = null
  // the whole set fading in (a new district, dir 1) or out (the old one, dir -1; it gives its live programs back)
  let all = null
  let released = false
  function release() {
    if (released) return
    released = true
    for (const l of ['near', 'mid']) {
      live[l].used = false
      live[l].program.visibleGroups = []
      for (const s of live[l].slots) (s.on = false), (s.person = null)
      fleets[l].visible = false
      owner[l].fill(null)
    }
    for (const p of system.people) p.sdf.near = p.sdf.mid = -1
  }

  function visible(p, cull) {
    if (!cull) return true
    sphere.center.set(p.x, p.y + p.body.H * 0.5, p.z)
    sphere.radius = p.body.H * 0.75
    return frustum.intersectsSphere(sphere)
  }
  // give person p a slot of a live level (keeps the one it has)
  function slotFor(level, p) {
    if (p.sdf[level] >= 0) return p.sdf[level]
    const own = owner[level]
    const k = own.indexOf(null)
    if (k < 0) return -1
    own[k] = p
    p.sdf[level] = k
    return k
  }
  function liveSlot(level, p) {
    if (p.dl !== level && p.fl !== level) return freeSlot(level, p)
    if (slotFor(level, p) >= 0) return
    if (p.dl === level) (p.dl = 'far'), (p.fa = 1), (p.fl = null)
    else p.fl = null
  }
  function freeSlot(level, p) {
    const k = p.sdf[level]
    if (k < 0) return
    owner[level][k] = null
    p.sdf[level] = -1
  }

  // Before assigning a full set of slots, release an interrupted
  // transition that skipped straight to a third level. The waiting
  // person can occur before or after the former owner in system.people.
  function releaseSkipped(level) {
    for (const p of owner[level]) {
      if (!p || p.fl !== level || p.fa !== 0 || p.want === p.dl || p.want === level) continue
      freeSlot('near', p)
      freeSlot('mid', p)
      p.dl = p.fl = null
      p.fa = 1
    }
  }

  /** view: { dt } (seconds since the last call; from the system's clock when not given). */
  function update(view = {}) {
    const t = system.time
    const dt = view.dt ?? (lastT == null ? 0 : Math.max(0, t - lastT))
    lastT = t
    const gl = world?.renderedBy === 'webgl2'
    if (system.lod && world) system.lod.liveFields = world.renderedBy === 'webgpu'
    // the eye's frustum in the people's frame (no culling in a headset: both eyes see more than the camera)
    const cam = globalThis.player?.camera
    const xr = !!globalThis.player?.renderer?.xr?.isPresenting
    const cull = !!cam && !xr
    root.updateWorldMatrix(true, false)
    if (cull) {
      cam.updateMatrixWorld()
      localVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(root.matrixWorld)
      frustum.setFromProjectionMatrix(localVP, cam.coordinateSystem)
    }
    // 1. the level each person asks for: the system's level, live levels by size within the slots
    cand.near.length = cand.mid.length = 0
    for (const p of system.people) {
      if (p.indoors || p.lod === 'hidden') {
        p.want = null
        continue
      }
      if (gl || released) {
        p.want = p.lod === 'dot' ? 'dot' : 'far'
        continue
      }
      if ((p.lod === 'near' || p.lod === 'mid') && p.lastPose >= 0 && visible(p, cull)) (p.lod === 'near' ? cand.near : cand.mid).push(p)
      p.want = p.lod === 'dot' ? 'dot' : 'far'
    }
    // the slots go to the largest on screen; one drawn at a level now keeps it until another is 25 % larger, so
    // two people of about the same size do not trade a slot (and restart a cross-fade) every frame
    const held = (level) => (a, b) => b.px * (b.dl === level ? 1.25 : 1) - a.px * (a.dl === level ? 1.25 : 1)
    cand.near.sort(held('near'))
    let keepNear = 0
    for (const p of cand.near) {
      if (keepNear < caps.near) (p.want = 'near'), keepNear++
      else cand.mid.push(p)
    }
    cand.mid.sort(held('mid'))
    let keepMid = 0
    for (const p of cand.mid) if (keepMid < caps.mid) (p.want = 'mid'), keepMid++
    if (keepNear === caps.near) releaseSkipped('near')
    if (keepMid === caps.mid) releaseSkipped('mid')
    // 2. fades, slots
    counts.near = counts.mid = counts.far = counts.dot = counts.fading = counts.people = 0
    const nb = { farpeople: 0, farrobot: 0, dotpeople: 0, dotrobot: 0 }
    for (const key in nb) if (!meshes[key]) delete nb[key]
    if (!released) for (const vis of [live.near, live.mid]) for (const s of vis.slots) s.on = false
    if (all) all.g = Math.min(1, all.g + dt / FADE)
    // the share of a set fading in or out (the dither codes below)
    const whole = all ? (all.dir > 0 ? Math.max(0.002, all.g) : -Math.max(0.002, all.g)) : 0
    for (const p of system.people) {
      if (all) {
        // The district draws only its target. There is no hidden local
        // fade to resume when the whole district becomes visible.
        p.dl = p.want
        p.fl = null
        p.fa = 1
      } else if (p.fl && p.want === p.fl) {
        p.fl = p.dl
        p.dl = p.want
        p.fa = 1 - p.fa
        p.reverseFade = !p.reverseFade
      } else if (p.want !== p.dl) {
        p.reverseFade = false
        // At zero progress only the outgoing level has appeared. Keep
        // that source if the camera turns back or skips a level.
        if (!p.fl || p.fa > 0) p.fl = p.dl
        p.dl = p.want
        p.fa = p.fl && p.dl ? 0 : 1
      } else if (p.fa < 1) p.fa = Math.min(1, p.fa + dt / FADE)
      if (p.fa >= 1) p.fl = null
      // a live level that cannot get a slot shows the next level down at once
      if (!released) {
        liveSlot('near', p)
        liveSlot('mid', p)
      }
      // the system keeps posing people drawn live (a mid person fading to far still moves its limbs)
      p.posed = p.sdf.near >= 0 || p.sdf.mid >= 0
      if (!p.dl) continue
      counts.people++
      if (p.fl) counts.fading++
      const a = p.fl ? p.fa : 1
      // On return the incoming level owns the high end of the hash.
      const share = p.reverseFade ? a - 1 : a
      for (let side = 0; side < 2; side++) {
        const level = side === 0 ? p.dl : p.fl
        if (!level) continue
        // Zero is the shader code for a fully visible surface. Keep the
        // new slot reserved, but submit it only once its share is positive.
        if (side === 0 && a === 0) continue
        const code = all ? whole : p.fl ? (side === 0 ? share : -share) : 0
        if (level === 'near' || level === 'mid') writeSlot(level, p.sdf[level], p, code)
        else {
          const m = level + (p.bake ??= bakeGroupOf(p.dress.outfit))
          writeInstance(meshes[m].instanceMatrix.array, meshes[m].instanceColor.array, nb[m]++, p, code, gl)
        }
        counts[level]++
      }
    }
    // 3. the live programs: the parts of the slots in use, their channels from the poses
    const t0 = performance.now()
    let regions = 0
    if (all && all.g >= 1 && all.dir > 0) all = null
    for (const level of released ? [] : ['near', 'mid']) {
      const c = live[level]
      const vis = c.program.visibleGroups
      vis.length = 0
      for (const s of c.slots) {
        if (!s.on || s.hidden) continue
        for (const e of s.groups) if (!e.feature || s.features & e.feature) vis.push(e.group)
      }
      // nobody live at this level now or last frame: nothing to pose (the program compares every channel)
      const any = vis.length > 0
      if (any || c.lastAny) c.program.update()
      c.lastAny = any
      for (const s of c.slots)
        if (s.on)
          for (const e of s.groups) {
            if (e.group.fade !== s.fade) {
              e.group.fade = s.fade
              e.group.boundsVersion++
            }
          }
      regions += vis.length
      const f = fleets[level].fieldFleet
      f.matrices[0].copy(root.matrixWorld)
      const up = sunUp ? sunUp() : (world?.sky?.sunUp ?? (world?.preset?.night ? -1 : 1))
      f.light = light ? light() : fleetLight(world, up)
      // the lit parts' level (the 'lamp' finish reads the instance's lights[0])
      f.lights[0] = light ? 1 : lampLevel(up)
      fleets[level].visible = vis.length > 0 && !gl
    }
    counts.sdfMs = performance.now() - t0
    anatomy?.frame()
    counts.regions = regions
    counts.triangles = 0
    counts.draws = (fleets.near.visible ? 1 : 0) + (fleets.mid.visible ? 1 : 0)
    for (const key in meshes) {
      const m = meshes[key]
      m.count = nb[key]
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
      counts.triangles += nb[key] * m.geometry.userData.triangles
      if (nb[key]) counts.draws++
    }
    counts.regions = released ? 0 : counts.regions
    // lanterns and props
    const ph = system.physics
    system.lanterns.forEach((l, i) => {
      m4.makeScale(0.13, 0.17, 0.13).setPosition(ph.p[l.bob * 3], ph.p[l.bob * 3 + 1], ph.p[l.bob * 3 + 2])
      lanternMesh.setMatrixAt(i, m4)
    })
    lanternMesh.count = system.lanterns.length
    lanternMesh.instanceMatrix.needsUpdate = true
    // the cords, from each lantern's top to its anchor on the line; the light pools 1 m under each, by the lamps' level
    const up = sunUp ? sunUp() : (world?.sky?.sunUp ?? (world?.preset?.night ? -1 : 1))
    const glow = up < -0.02 ? 1 : up < 0.15 ? 0.5 : 0
    system.lanterns.forEach((l, i) => {
      const bx = ph.p[l.bob * 3], by = ph.p[l.bob * 3 + 1] + 0.17, bz = ph.p[l.bob * 3 + 2]
      dir.set(ph.p[l.anchor * 3] - bx, ph.p[l.anchor * 3 + 1] - by, ph.p[l.anchor * 3 + 2] - bz)
      const len = dir.length() || 1e-3
      quat.setFromUnitVectors(lineUp, dir.multiplyScalar(1 / len))
      cordMesh.setMatrixAt(i, m4.compose(at3.set(bx, by, bz), quat, sc.set(1, len, 1)))
      // a pool up to 1.6 m across on the stall's counter top under the lantern (its place's counter box; the stall's
      // box is axis-aligned), else 2.4 m under its line
      const pool = l.pool ?? (l.pool = poolAt(l))
      poolMesh.setMatrixAt(i, m4.makeScale(pool[3], 1, pool[4]).setPosition(pool[0], pool[1] + 0.012, pool[2]))
    })
    cordMesh.count = system.lanterns.length
    cordMesh.instanceMatrix.needsUpdate = true
    poolMesh.count = glow > 0 ? system.lanterns.length : 0
    poolMesh.visible = glow > 0
    poolMat.color.set('#ff9a40').multiplyScalar(0.55 * glow)
    poolMesh.instanceMatrix.needsUpdate = true
    // the people's contact shadows: under everyone drawn near, mid or far (dots are too small to need one)
    let ns = shadows.length
    for (const p of system.people) {
      const lv = p.fl && p.fa === 0 ? p.fl : (p.dl ?? p.lod)
      if (p.indoors || !(lv === 'near' || lv === 'mid' || lv === 'far')) continue
      const r = (p.rKind ?? p.r ?? 0.25) * 2.6 + 0.15 * (p.w?.carry ?? 0)
      const lag = lv === 'far' ? p.acc ?? 0 : 0
      m4.makeRotationY(p.heading).scale(sc.set(r, 1, r * 1.25)).setPosition(p.x + p.vx * lag, p.y + 0.01, p.z + p.vz * lag)
      shadowMesh.setMatrixAt(ns++, m4)
    }
    shadowMesh.count = ns
    shadowMesh.instanceMatrix.needsUpdate = true
    system.props.forEach((q, i) => {
      m4.makeScale(q.r, q.r, q.r).setPosition(ph.p[q.i * 3], ph.p[q.i * 3 + 1], ph.p[q.i * 3 + 2])
      propMesh.setMatrixAt(i, m4)
    })
    propMesh.count = system.props.length
    propMesh.instanceMatrix.needsUpdate = true
    return counts
  }

  // a live slot's channels from the person's pose; share: the dither code (0 none, > 0 fading in, < 0 out)
  function writeSlot(level, k, p, share) {
    const c = live[level]
    const s = c.slots[k]
    s.on = true
    s.features = p.dress.features | (p.carry ? 64 : 0)
    // the anatomy panel's x-ray of this person (p.ghost) once settled; skin off hides the slot (p.skinOff)
    s.fade = share === 0 ? (p.ghost ? GHOST_FADE : 0) : share > 0 ? Math.max(0.002, share) : Math.min(-0.002, share)
    s.hidden = !!p.skinOff
    const sig = c.program.signals
    // the slot's channel names, made once
    const keys = (s.keys ??= {})
    // the secondary points (bag) when near and simulated
    const sl = p.slot >= 0 ? system.slots[p.slot] : null
    const ph = system.physics
    // the coat hem's swing (system.js hemStep, near and mid)
    const hem = p.hem ?? null
    const bag = sl && sl.bag >= 0 ? [ph.p[sl.bag * 3], ph.p[sl.bag * 3 + 1], ph.p[sl.bag * 3 + 2]] : null
    // the slot's own arrays (the program snapshots values; it compares them each update)
    const out = (s.signals ??= {})
    if (s.person !== p) {
      s.person = p
      for (const key in out) delete out[key]
    }
    const look = (s.look ??= { outfit: '', features: 0, setting: '' })
    look.outfit = p.dress.outfit
    look.features = s.features
    personSignals(out, p.world, p.body, { heading: p.heading, yaw: p.nearBody ? p.headYaw : p.look.yaw, look, palette: p.palette, hem, bag, cape: p.cape ?? null, carry: p.carry, t: system.time, ground: p.y, speed: p.speed, seed: p.k, phase: p.phase })
    if (level === 'near' && p.nearBody?.surface) displaceWalker(out, p.nearBody.surface.offset)
    for (const key in out) sig[(keys[key] ??= 'p' + k + '_' + key)] = out[key]
  }

  function writeInstance(a, col, i, p, share, gl) {
    const H = p.body.H,
      s = H / 1.7,
      wide = s * (0.88 + 0.28 * p.body.weight) * (p.dress.outfit === 'loper' ? 1.15 : p.dress.outfit === 'glider' ? 0.92 : 1)
    // far and dot people move every few frames: drawn where they are now (the step since they moved)
    const lag = p.acc ?? 0
    const x = p.x + (p.lod === 'far' || p.lod === 'dot' ? p.vx * lag : 0),
      z = p.z + (p.lod === 'far' || p.lod === 'dot' ? p.vz * lag : 0)
    const sh = Math.sin(p.heading),
      ch = Math.cos(p.heading)
    const o = i * 16
    // columns: x (the person's left, scaled), y, z (forward), position; the bottom row carries the palette
    a[o] = ch * wide
    a[o + 1] = 0
    a[o + 2] = -sh * wide
    a[o + 4] = 0
    a[o + 5] = s
    a[o + 6] = 0
    a[o + 8] = sh * wide * 0.95
    a[o + 9] = 0
    a[o + 10] = ch * wide * 0.95
    a[o + 12] = x
    a[o + 13] = p.y
    a[o + 14] = z
    const pal = p.palette
    const k = i * 4
    if (gl) {
      a[o + 3] = a[o + 7] = a[o + 11] = 0
      a[o + 15] = 1
      col[k] = pal.upper[0] ** 0.45
      col[k + 1] = pal.upper[1] ** 0.45
      col[k + 2] = pal.upper[2] ** 0.45
      col[k + 3] = 1
      return
    }
    const walk = Math.min(1, p.speed / Math.max(0.3, p.body.pace))
    const phase = (((p.phase % 1) + 1) % 1) * 255
    // the fade byte: 0 none, 1..127 fading in (share of the surface), 128..255 fading out
    const fade = share === 0 ? 0 : share > 0 ? Math.max(1, Math.round(share * 127)) : 128 + Math.round(-share * 127)
    // the colours packed once a person (5-6-5 bits each), a byte added each frame
    const c = (p.c565 ??= [c565(pal.skin), c565(pal.upper), c565(pal.lower), c565(pal.hair), c565(pal.shoe), c565(pal.coat), c565(pal.hat)])
    col[k] = c[0] + 65536 * (phase & 255)
    col[k + 1] = c[1] + 65536 * ((walk * 255) & 255)
    const feats = p.dress.features | (p.carry ? 64 : 0)
    col[k + 2] = c[2] + 65536 * (feats & 255)
    col[k + 3] = c[3] + 65536 * fade
    // the lope's weight at the person's speed (a walk is 0: the far bake floats only those who lope)
    a[o + 3] = c[4] + 65536 * ((lopeWeight(p.body, p.speed) * 255) & 255)
    // the feature flags' higher bytes ride on the coat and hat colours
    a[o + 7] = c[5] + 65536 * ((feats >> 8) & 255)
    a[o + 11] = c[6] + 65536 * ((feats >> 16) & 255)
    a[o + 15] = 0
  }

  update()
  return {
    root,
    update,
    counts,
    anatomy,
    slots: caps,
    programs: { near: live.near.program, mid: live.mid.program },
    /** Fade the whole set in (dir 1) or out (dir -1: its live programs go back to the pool at once, its people
     * fade as baked meshes) over FADE seconds. */
    fadeAll(dir) {
      all = { dir, g: 0 }
      if (dir < 0) release()
    },
    dispose() {
      release()
      anatomy?.dispose()
      glowGeo.dispose()
      material.dispose()
      lanternMat.dispose()
      lanternGeo.dispose()
      propMesh.material.dispose()
      for (const x of [cordGeo, cordMat, poolMat, flat, shadowMat, blob]) x.dispose()
    },
  }
}
export { LEVELS, SLOTS }

/** The crowd's anatomy provider: follows the near person largest on screen (kept while they stay near). */
function crowdAnatomy(world, system, root) {
  const frame = new Group()
  frame.name = 'Characters · anatomy frame'
  frame.matrixAutoUpdate = false
  frame.visible = false
  root.add(frame)
  let chosen = null,
    memo = rateMemo(),
    ghost = false,
    skinOff = false
  // a standing person, for the inner parts' first build when nobody is near (hidden then)
  const standing = { pose: new Float32Array(JOINT_COUNT * 3), body: bodyParams(1) }
  poseInto(standing.pose, standing.body, {})
  function pick() {
    if (chosen && chosen.lod === 'near' && !chosen.indoors) return chosen
    let best = null
    for (const p of system.people) if (p.lod === 'near' && !p.indoors && (!best || p.px > best.px)) best = p
    if (best !== chosen) {
      if (chosen) chosen.ghost = chosen.skinOff = false
      chosen = best
      memo = rateMemo()
      if (chosen) {
        chosen.ghost = ghost
        chosen.skinOff = skinOff
      }
    }
    return chosen
  }
  return registerAnatomy(world, {
    id: 'crowd',
    name: 'Nearest person',
    height: 1.7,
    object: frame,
    clock: false,
    read() {
      const p = pick()
      const state = personAnatomy(p ?? standing, { memo, time: system.time })
      if (!p) state.note = 'No person is near enough to be drawn in full (the near level): come closer to someone.'
      return state
    },
    skins: () => [],
    ghost(on) {
      ghost = on
      if (chosen) chosen.ghost = on
    },
    hideSkin(on) {
      skinOff = on
      if (chosen) chosen.skinOff = on
    },
    place() {
      const p = pick()
      frame.visible = !!p
      if (p) frame.matrix.makeRotationY(p.heading).setPosition(p.x, p.y, p.z)
      frame.matrixWorldNeedsUpdate = true
    },
    soft: null,
  })
}
