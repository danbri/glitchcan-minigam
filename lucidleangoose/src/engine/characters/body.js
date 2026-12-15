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
  BufferGeometry,
  Color,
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
import { bodyParams, JOINT_COUNT, poseInto } from './gait.js'
import { personAnatomy } from './person-anatomy.js'
import { crowdProgram, personLook, personPalette, personProgram, personSignals, SLOTS, tessellatePerson } from './person-field.js'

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
let bakes = null
function bakeMeshes() {
  if (bakes) return bakes
  const mid = personProgram('mid')
  const geo = (t) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(t.position, 3))
    g.setAttribute('normal', new Float32BufferAttribute(t.normal, 3))
    g.setAttribute('wall', new Float32BufferAttribute(t.wall, 4))
    g.setAttribute('panel', new Float32BufferAttribute(t.panel, 4))
    // WebGL2 (three.js's shader): a grey by slot, tinted by the person's upper colour
    const grey = [0.95, 0.8, 0.6, 0.35, 0.25, 0.7, 0.6, 0.1, 0.7]
    const col = new Float32Array((t.position.length / 3) * 3)
    for (let i = 0; i < col.length / 3; i++) col.fill(grey[t.panel[i * 4]] ?? 0.7, i * 3, i * 3 + 3)
    g.setAttribute('color', new Float32BufferAttribute(col, 3))
    g.setIndex(new Uint32BufferAttribute(t.index, 1))
    g.computeBoundingSphere()
    g.userData.triangles = t.triangles
    return g
  }
  const far = tessellatePerson(mid, { sides: 6, rings: 4 })
  const dot = tessellatePerson(mid, { sides: 3, rings: 2, keep: (p) => ['Torso', 'Head', 'LegL', 'LegR', 'Skirt', 'Helmet'].includes(p) })
  bakes = { far: geo(far), dot: geo(dot) }
  return bakes
}

// ---- the packing of a far or dot person's instance (gpu-mesh.js kind 29 reads it) ----
// colours as 5-6-5 bits in the low 16 bits of a float, a byte of other data above them (exact in f32)
const c565 = (c) => (Math.round(Math.min(1, Math.max(0, c[0])) * 31) << 11) | (Math.round(Math.min(1, Math.max(0, c[1])) * 63) << 5) | Math.round(Math.min(1, Math.max(0, c[2])) * 31)

/** The look and palette of each person, in steps (a generator: yields every 100 people); createBodies keeps them. */
export function* dressPeople(system, titan = false) {
  for (const p of system.people) {
    p.dress = personLook(p, titan)
    p.palette = personPalette(p, p.dress)
    if (p.k % 100 === 99) yield
  }
}

/** createBodies(system, { world, tier, titan, sunUp }) -> { root, update(view), counts, dispose() } */
export function createBodies(system, { world = null, tier = 'desktop', titan = false, sunUp = null } = {}) {
  const root = new Group()
  root.name = 'Characters'
  // The anatomy panel (docs/anatomy-panel-20261215.md): the skeleton and joints of the near person largest on
  // screen, one at a time; nothing is read while the panel and the look are off.
  const anatomy = world ? crowdAnatomy(world, system, root) : null
  const caps = sdfSlots(tier)
  const live = { near: borrow('near', caps.near), mid: borrow('mid', caps.mid) }
  const fleets = {}
  for (const level of ['near', 'mid']) {
    const c = live[level]
    c.program.visibleGroups = []
    const o = fleetObject(c.program, 1, 'Characters · SDF ' + level)
    o.fieldFleet.count = 1
    fleets[level] = o
    root.add(o)
  }
  const owner = { near: new Array(live.near.slots.length).fill(null), mid: new Array(live.mid.slots.length).fill(null) }
  const n = system.people.length
  const { far: farGeo, dot: dotGeo } = bakeMeshes()
  const material = new MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true })
  // the vertex stage poses and colours it (gpu-mesh.js kind 29)
  material.userData.crowd = true
  const meshes = {}
  for (const [level, g] of [['far', farGeo], ['dot', dotGeo]]) {
    const m = new InstancedMesh(g, material, n + 8)
    m.instanceColor = new InstancedBufferAttribute(new Float32Array((n + 8) * 4), 4)
    m.name = 'Characters · ' + level
    m.frustumCulled = false
    m.count = 0
    // the instance matrices carry the palette in their bottom row: no three.js picking on them
    m.raycast = () => {}
    meshes[level] = m
    root.add(m)
  }
  // lanterns (glowing) and props of the places, if the system has any
  const glowGeo = new SphereGeometry(1, 10, 6)
  const lanternMat = new MeshBasicMaterial({ color: '#ffb35c' })
  const lanternMesh = new InstancedMesh(glowGeo, lanternMat, Math.max(1, system.lanterns.length))
  lanternMesh.name = 'Characters · lanterns'
  const propMesh = new InstancedMesh(glowGeo, new MeshStandardMaterial({ roughness: 0.5 }), Math.max(1, system.props.length))
  propMesh.name = 'Characters · loose things'
  for (const m of [lanternMesh, propMesh]) {
    m.frustumCulled = false
    root.add(m)
  }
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
    // (a district built over frames dresses its people in steps beforehand: dressPeople)
    p.dress ??= personLook(p, titan)
    p.palette ??= personPalette(p, p.dress)
    p.dl = null // the level drawn
    p.fl = null // the level fading out
    p.fa = 1 // the fade's progress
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

  /** view: { dt } (seconds since the last call; from the system's clock when not given). */
  function update(view = {}) {
    const t = system.time
    const dt = view.dt ?? (lastT == null ? 0 : Math.max(0, t - lastT))
    lastT = t
    const gl = world?.renderedBy === 'webgl2'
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
    cand.near.sort((a, b) => b.px - a.px)
    let keepNear = 0
    for (const p of cand.near) {
      if (keepNear < caps.near) (p.want = 'near'), keepNear++
      else cand.mid.push(p)
    }
    cand.mid.sort((a, b) => b.px - a.px)
    let keepMid = 0
    for (const p of cand.mid) if (keepMid < caps.mid) (p.want = 'mid'), keepMid++
    // 2. fades, slots
    counts.near = counts.mid = counts.far = counts.dot = counts.fading = counts.people = 0
    let nf = 0,
      nd = 0
    const ia = { far: meshes.far.instanceMatrix.array, dot: meshes.dot.instanceMatrix.array }
    const ic = { far: meshes.far.instanceColor.array, dot: meshes.dot.instanceColor.array }
    if (!released) for (const vis of [live.near, live.mid]) for (const s of vis.slots) s.on = false
    if (all) all.g = Math.min(1, all.g + dt / FADE)
    // the share of a set fading in or out (the dither codes below)
    const whole = all ? (all.dir > 0 ? Math.max(0.002, all.g) : -Math.max(0.002, all.g)) : 0
    for (const p of system.people) {
      if (p.want !== p.dl) {
        // a new level: the old one fades out (a fade under way restarts from the level drawn now)
        p.fl = p.dl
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
      for (let side = 0; side < 2; side++) {
        const level = side === 0 ? p.dl : p.fl
        if (!level || (all && side === 1)) continue
        const code = all ? whole : p.fl ? (side === 0 ? a : -a) : 0
        if (level === 'near' || level === 'mid') writeSlot(level, p.sdf[level], p, code)
        else if (level === 'far') writeInstance(ia.far, ic.far, nf++, p, code, gl)
        else writeInstance(ia.dot, ic.dot, nd++, p, code, gl)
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
      f.light = fleetLight(world, sunUp ? sunUp() : (world?.sky?.sunUp ?? (world?.preset?.night ? -1 : 1)))
      fleets[level].visible = vis.length > 0 && !gl
    }
    counts.sdfMs = performance.now() - t0
    anatomy?.frame()
    counts.regions = regions
    meshes.far.count = nf
    meshes.dot.count = nd
    for (const m of [meshes.far, meshes.dot]) {
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
    counts.triangles = nf * farGeo.userData.triangles + nd * dotGeo.userData.triangles
    counts.draws = (nf ? 1 : 0) + (nd ? 1 : 0) + (fleets.near.visible ? 1 : 0) + (fleets.mid.visible ? 1 : 0)
    counts.regions = released ? 0 : counts.regions
    // lanterns and props
    const ph = system.physics
    system.lanterns.forEach((l, i) => {
      m4.makeScale(0.13, 0.17, 0.13).setPosition(ph.p[l.bob * 3], ph.p[l.bob * 3 + 1], ph.p[l.bob * 3 + 2])
      lanternMesh.setMatrixAt(i, m4)
    })
    lanternMesh.count = system.lanterns.length
    lanternMesh.instanceMatrix.needsUpdate = true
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
    // the secondary points (coat hem, bag) when near and simulated
    const sl = p.slot >= 0 ? system.slots[p.slot] : null
    const ph = system.physics
    const hem = sl && sl.hem >= 0 ? [ph.p[sl.hem * 3], ph.p[sl.hem * 3 + 1], ph.p[sl.hem * 3 + 2]] : null
    const bag = sl && sl.bag >= 0 ? [ph.p[sl.bag * 3], ph.p[sl.bag * 3 + 1], ph.p[sl.bag * 3 + 2]] : null
    // the slot's own arrays (the program snapshots values; it compares them each update)
    const out = (s.signals ??= {})
    if (s.person !== p) {
      s.person = p
      for (const key in out) delete out[key]
    }
    personSignals(out, p.world, p.body, { heading: p.heading, yaw: p.look.yaw, look: { outfit: p.dress.outfit, features: s.features }, palette: p.palette, hem, bag, carry: p.carry })
    for (const key in out) sig[(keys[key] ??= 'p' + k + '_' + key)] = out[key]
  }

  function writeInstance(a, col, i, p, share, gl) {
    const H = p.body.H,
      s = H / 1.7,
      wide = s * (0.88 + 0.28 * p.body.weight) * (p.dress.outfit === 'suit' ? 1.1 : 1)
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
    col[k + 2] = c[2] + 65536 * ((p.dress.features | (p.carry ? 64 : 0)) & 255)
    col[k + 3] = c[3] + 65536 * fade
    a[o + 3] = c[4] + 65536 * (((p.body.lope ?? 0) * 255) & 255)
    a[o + 7] = c[5]
    a[o + 11] = c[6]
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
      propMesh.material.dispose()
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
