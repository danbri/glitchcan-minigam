// Slow lorises at night (#loris): live-SDF animals built on the shared tetrapod (src/engine/characters/tetrapod.js,
// the species in loris-body.js), on branches of a small tree and on the ground, lit by the moon and a torch held at
// the eye, so that their eyes shine (the 'eye' finish, materials.js). addLoris places one loris in any world (the
// studio here; a placed scene could use it too). Docs: docs/slow-loris-20261215.md; skill: skills/tetrapods.
import { Group, Vector3 } from 'three'
import { implicit } from '../engine/implicit.js'
import { screenHeight } from '../engine/field-character.js'
import { readAnatomy } from '../engine/characters/anatomy-view.js'
import { registerAnatomy } from '../engine/characters/anatomy-xray.js'
import { SLOW_LORIS, LORIS_CUES, createLoris, lorisFields } from './loris-body.js'

const { min, max, PI } = Math
// near and far levels by the animal's height on screen (pixels), with hysteresis
const FAR_BELOW = 120,
  NEAR_ABOVE = 150
const smooth = (x, a, b) => {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * One slow loris in a world. parent: the group of its support (a branch's frame: +z along the branch, y = 0 on
 * the bark; or the ground). seed: its own timing and gait. substrate: 'branch' or 'ground'. span: metres either
 * side of the start it may travel before it stops, looks round and turns back. torch(): the torch level 0..1.
 * Returns its actor: { id, name, position, yaw, sim, near, far, level(), sense(), cue(id) }.
 */
export function addLoris(world, parent, { id = 'loris', seed = 1, substrate = 'branch', start = null, span = 0.6, at = 0, torch = () => 0.6, unit = 1 } = {}) {
  const animal = createLoris({ seed, substrate, start })
  const { sim } = animal
  const docs = lorisFields(substrate)
  const mover = new Group()
  mover.scale.setScalar(unit)
  parent.add(mover)
  // the world's objects by id: list_characters and follow= find it by its id
  world.objects?.set(id, mover)
  const near = implicit(docs.near),
    far = implicit(docs.far)
  far.visible = false
  mover.add(near, far)
  const channels = {}
  let isFar = false,
    hidden = false,
    along = at,
    heading = 1,
    yaw = 0,
    turning = 0
  const eyeLocal = new Vector3(),
    place = new Vector3(),
    lastEye = new Vector3(0, 1, 3)
  const actor = {
    id,
    name: SLOW_LORIS.name,
    species: 'slow loris',
    position: mover.position,
    get yaw() {
      return yaw
    },
    height: SLOW_LORIS.height,
    night: true,
    light: [0, 0, 0, 0],
    far: false,
    fieldProgram: near.program,
    sim,
    animal,
    near,
    object: mover,
    // the level of detail from its height on screen; the torch at the eye, in its own frame (field-gpu.js calls this)
    level(eye, camera, height) {
      lastEye.copy(eye)
      mover.getWorldPosition(place)
      const pixels = screenHeight(eye, place, SLOW_LORIS.height * unit * parent.getWorldScale(eyeLocal).y, camera, height)
      const want = isFar ? pixels < NEAR_ABOVE : pixels < FAR_BELOW
      if (want !== isFar) {
        isFar = want
        ;(isFar ? far : near).setChannels(channels)
      }
      near.visible = !isFar && !hidden
      far.visible = isFar && !hidden
      actor.far = isFar
      actor.fieldProgram = (isFar ? far : near).program
      torchAt(eye)
    },
    sense() {
      return {
        species: 'slow loris',
        position: mover.getWorldPosition(new Vector3()).toArray(),
        yaw,
        behaviour: animal.state.behaviour,
        label: animal.state.label,
        speed: animal.state.speed,
        limbsDown: sim.limbs.filter((l) => l.contact).length,
      }
    },
    cue: (name) => animal.cue(name ?? 'freeze'),
  }
  for (const o of [near, far]) o.userData.fieldCharacter = actor
  function torchAt(eye) {
    // the torch is held at the eye: the lamp in the field's frame (metres), its level from the world
    mover.updateWorldMatrix(true, false)
    eyeLocal.copy(eye)
    mover.worldToLocal(eyeLocal)
    actor.light[0] = eyeLocal.x
    actor.light[1] = eyeLocal.y
    actor.light[2] = eyeLocal.z
    actor.light[3] = torch()
  }
  function step(dt) {
    const st = animal.step(dt)
    // travel along the support; at the end of its span it stops, looks round and turns back over a few seconds
    if (turning > 0) {
      turning = max(0, turning - dt / 3.5)
      yaw = (heading > 0 ? PI : 0) + (heading > 0 ? -PI : PI) * smooth(1 - turning, 0, 1)
    } else {
      along += heading * st.speed * dt
      if (Math.abs(along - at) > span && Math.sign(along - at) === heading && st.behaviour === 'climb') {
        heading = -heading
        turning = 1
        animal.cue('pause')
      }
    }
    mover.position.set(0, 0, along * unit)
    mover.rotation.y = yaw
    animal.channels(channels)
    // the eyes shine when the torch is near the line of the gaze (the tapetum sends the light back to its source)
    const hf = sim.headFrame
    torchAt(lastEye)
    const h = sim.headPoint([0, 0, 0])
    const dx = eyeLocal.x - h[0],
      dy = eyeLocal.y - h[1],
      dz = eyeLocal.z - h[2]
    const d = Math.hypot(dx, dy, dz) || 1
    const facing = (hf.z[0] * dx + hf.z[1] * dy + hf.z[2] * dz) / d
    channels.shine = 4 * torch() * smooth(facing, 0.15, 0.85)
    ;(isFar ? far : near).setChannels(channels)
    inside?.frame()
  }
  const inside = registerAnatomy(world, {
    id,
    name: SLOW_LORIS.name,
    height: SLOW_LORIS.height,
    object: mover,
    read: () => readAnatomy(sim, { id, name: SLOW_LORIS.name, height: SLOW_LORIS.height }),
    skins: () => [near.program, far.program],
    hideSkin(on) {
      hidden = on
      near.visible = !isFar && !on
      far.visible = isFar && !on
    },
  })
  world.animate((t, dt) => step(inside.clock.scale(dt)))
  step(0)
  ;(world.fieldCharacters ??= []).push(actor)
  ;(world.lorises ??= []).push(actor)
  return actor
}

// A branch: a round cone (exact) with the bark (fur finish: its grain runs along the wood).
const bark = { finish: 'fur', color: [0.085, 0.062, 0.045] }
const moss = { finish: 'fur', color: [0.05, 0.07, 0.035] }
const litter = { finish: 'scoria', color: [0.05, 0.04, 0.03] }
const taper = (id, a, b, r1, r2, material = bark) => ({ type: 'taper', id, params: { start: a, end: b, r1, r2 }, material })

// Upper common tangent of the two end spheres of a round cone, in the vertical plane of the branch.
function barkLine({ start, end, r1, r2 }) {
  const a = new Vector3().fromArray(start), b = new Vector3().fromArray(end)
  const axis = b.clone().sub(a)
  const slope = (r1 - r2) / axis.length()
  axis.normalize()
  const normal = new Vector3(0, 1, 0).addScaledVector(axis, -axis.y).normalize()
  normal.multiplyScalar(Math.sqrt(1 - slope * slope)).addScaledVector(axis, slope)
  return { from: a.addScaledVector(normal, r1).toArray(), to: b.addScaledVector(normal, r2).toArray() }
}

/** Orient local +z along the support, with y = 0 on its surface. */
function branchFrame(group, { from, to }) {
  const d = new Vector3().fromArray(to).sub(new Vector3().fromArray(from))
  group.position.fromArray(from)
  group.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0, 'YXZ')
  return d.length()
}

/** The studio's branches: thick limbs with the two travelled branches, a trunk, twigs and the ground. */
export function branches() {
  return {
    title: 'Branches',
    version: '2.0',
    fieldVersion: 1,
    description: 'A small tree at night: the trunk, two branches the lorises travel, twigs, a mossy fork, leaf litter.',
    defs: {
      Tree: {
        type: 'smoothUnion',
        k: 0.03,
        children: [
          taper('trunk', [-0.5, -0.05, -1.95], [-0.45, 2.0, -1.8], 0.12, 0.08),
          taper('limbA', [-0.5, 1.19, -1.85], [-0.5, 1.21, 1.6], 0.026, 0.02),
          taper('forkB', [-0.47, 0.6, -1.85], [0.45, 0.72, -1.2], 0.045, 0.028),
          taper('limbB', [0.45, 0.72, -1.2], [0.45, 1.05, 1.3], 0.026, 0.02),
          taper('twig1', [-0.5, 1.2, 0.9], [-0.25, 1.45, 1.25], 0.012, 0.005),
          taper('twig2', [-0.5, 1.2, -0.7], [-0.8, 1.5, -1.05], 0.012, 0.005),
          taper('twig3', [0.45, 0.97, 0.9], [0.7, 1.25, 1.1], 0.012, 0.005),
          taper('twig4', [0.45, 0.8, -0.5], [0.2, 0.55, -0.2], 0.012, 0.005),
          taper('upper', [-0.45, 1.95, -1.8], [-0.2, 2.6, -2.2], 0.07, 0.035),
          taper('mossA', [-0.47, 0.6, -1.85], [-0.1, 0.65, -1.65], 0.047, 0.035, moss),
        ],
      },
      Ground: { type: 'union', children: [{ type: 'cylinder', id: 'litter', params: { start: [0.2, -0.1, 0], end: [0.2, 0, 0], r1: 2.6 }, material: litter }] },
    },
    root: { type: 'union', children: [{ type: 'ref', id: 'Tree' }, { type: 'ref', id: 'Ground' }] },
  }
}

// The studio's views (view= in the hash): each frames one loris; 'defend' and 'groom' also cue that behaviour.
const VIEWS = [
  { label: 'Front', loris: 0, offset: [0.06, 0.16, 0.85], look: [0, 0.1, 0], cue: 'pause' },
  { label: 'Side', loris: 0, offset: [1.05, 0.14, 0.05], look: [0, 0.09, 0], cue: 'pause' },
  { label: 'Climb', loris: 1, offset: [1.0, 0.3, 0.75], look: [0, 0.1, 0.15] },
  { label: 'Ground', loris: 2, offset: [0.5, 0.32, 1.0], look: [0, 0.08, 0.1] },
  { label: 'Defend', loris: 0, offset: [0.1, 0.2, 0.85], look: [0, 0.14, 0], cue: 'defend' },
  { label: 'Groom', loris: 0, offset: [0.7, 0.16, 0.55], look: [0, 0.1, 0], cue: 'groom' },
  { label: 'Night', loris: 0, offset: [0.25, 0.45, 2.6], look: [0, 0.05, 0], cue: 'pause' },
  { label: 'Tree', loris: 0, offset: [1.6, 0.6, 2.8], look: [0.4, -0.4, -0.2] },
]

/** #loris: three slow lorises at night, two on branches and one on the ground, with a torch at the eye. */
export function loris(world, _sun, viewpoint) {
  const root = world.add('lorises', new Group())
  const doc = branches()
  const surface = (id) => barkLine(doc.defs.Tree.children.find((child) => child.id === id).params)
  const tree = implicit(doc)
  world.add('branches', tree)
  const lamp = { level: 0.32 }
  const torch = () => lamp.level
  // the branches are lit as the animals are (env 4: moon, sky, the torch in their frame)
  const treeLight = { yaw: 0, night: true, height: 3, light: [0, 1, 3, 0], far: false }
  tree.userData.fieldCharacter = treeLight
  const supports = [
    { ...surface('limbA'), seed: 3, substrate: 'branch', at: 1.85, start: 'climb' },
    { ...surface('limbB'), seed: 8, substrate: 'branch', at: 1.1, start: 'climb' },
    { from: [1.0, 0, -0.6], to: [1.0, 0, 2.0], seed: 13, substrate: 'ground', at: 0.9, start: 'climb' },
  ]
  const actors = supports.map((s, i) => {
    const g = new Group()
    root.add(g)
    branchFrame(g, s)
    return addLoris(world, g, { id: 'loris' + (i + 1), seed: s.seed, substrate: s.substrate, at: s.at, start: s.start, span: 0.5, torch })
  })
  ;(world.fieldCharacters ??= []).push({
    level(eye) {
      tree.updateWorldMatrix(true, false)
      const p = tree.worldToLocal(eye.clone())
      treeLight.light = [p.x, p.y, p.z, lamp.level]
    },
  })
  world.loris = { actors, torch: lamp, cues: LORIS_CUES }
  world.character = {
    getGraph: () => structuredClone(actors[0].near.lucidDocument),
    setGraph() {},
    get anatomy() {
      return actors[0].near
    },
  }
  // views follow their loris: the camera is set from where it is when the view is chosen
  const place = new Vector3()
  const viewpoints = VIEWS.map((v) => {
    const a = actors[v.loris]
    a.object.updateWorldMatrix(true, false)
    a.object.getWorldPosition(place)
    const camera = [place.x + v.offset[0], place.y + v.offset[1], place.z + v.offset[2]]
    const target = [place.x + v.look[0], place.y + v.look[1], place.z + v.look[2]]
    return { label: v.label, camera, target, fov: 40, near: 0.01, far: 60, min: 0.12, max: 9, ground: 0.02, portraitZoom: 6, cue: v.cue }
  })
  const chosen = viewpoints.find((v) => v.label.toLowerCase() === viewpoint) ?? viewpoints[0]
  if (chosen.cue) actors[VIEWS[viewpoints.indexOf(chosen)].loris].cue(chosen.cue)
  return { ...chosen, viewpoints, free: true }
}
