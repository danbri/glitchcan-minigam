import { Group, Vector3 } from 'three'
import { implicit } from '../engine/implicit.js'
import { contacts } from './wildlife.js'
import { gladeTerrain, sparClearing } from './spar-clearing.js'
import { createMelee, createSparring } from './spar-physics.js'
import { startCrumble } from './crumble.js'
import { sparDocument, sparPose } from './spar-body.js'
import { sparCoat } from './spar-coat.js'

// The bodies live in metres in one contact solver (spar-physics.js). Each owns its field
// program, material anchors and model revision, so tuning one is independent.
// Two rosters on the one model: the duel (two foxes) and the encounter (three foxes and
// Crumble, the giant ape: setRoster('crumble'); docs/agent-physics-20261215.md, section 3).
export function sparring(world, edits, viewpoint, match, { backdrop = true, lift = null } = {}) {
  const fields = ['mass', 'strength', 'fat', 'furLength']
  // the third fox is a red vixen, a little lighter than the red dog fox
  const third = sparDocument(0)
  third.params.mass.value = 5.4
  third.title = 'Red vixen · Sparring'
  const stock = [sparDocument(0), sparDocument(1), third]
  const matches = ['stock', 'wild', 'red', 'silver']
  function values(name, i) {
    // Leave both coats intact in the grapple demonstration. The original
    // min/max comparisons deliberately remove the lighter animal's coat.
    if (name === 'wild') return i ? [4.2, 0.81, 0.85, 1.14] : [9.5, 1.47, 1.18, 1.07]
    if (name === 'stock') return fields.map((key) => stock[i].params[key].value)
    const favored = name === 'red' ? 0 : 1
    return fields.map((key) => stock[i].params[key][i === favored ? 'max' : 'min'])
  }
  const duel = createSparring()
  const mob = createMelee(['fox', 'fox', 'fox', 'ape'])
  let sim = duel,
    roster = 'duel',
    giant = null,
    lite = false
  const ID = ['redFox', 'silverFox', 'thirdFox'],
    EDIT = ['sparring', 'sparringSilver', 'sparringThird']
  function animal(i) {
    let actor = sim.actors[i] ?? mob.actors[i]
    const id = ID[i]
    const editKey = EDIT[i]
    const parent = world.add(id, new Group())
    const coat = sparCoat(i === 1 ? 1 : 0)
    const fur = world.add(id + 'Coat', new Group(), id, 'guardHairs')
    fur.add(coat.root)
    const shade = contacts(false)
    world.scene.add(shade.root)
    let model, channels
    function align() {
      parent.position.copy(actor.position)
      // in the encounter (to 45 m out) the animals stand on the Heath's ground
      if (roster === 'crumble') parent.position.y += gladeTerrain(actor.position.x, actor.position.z)
      parent.rotation.y = actor.yaw
      // Roll around the ribcage rather than the feet. The fur stays in body
      // space. Keep the ground shadow and the physics origin upright.
      const fall = actor.tumble
      const roll = actor.fallSide * fall * 1.48
      for (const part of [model, fur]) {
        part.rotation.z = roll
        part.position.set(0.298 * Math.sin(roll), 0.3 * (1 - Math.cos(roll)) - 0.137 * fall, 0)
      }
      shade.root.position.set(actor.position.x, parent.position.y - actor.position.y, actor.position.z)
      shade.root.rotation.y = actor.yaw
      const program = model.program
      const dressed = parent.visible && !program.soloLayer && program.visibleGroups.length > 0
      shade.root.visible = dressed
      if (dressed) shade.update({ channels, height: actor.position.y })
      // During a layer solo or anatomical dissection, expose the actual field.
      coat.root.visible = dressed && fur.visible
      if (coat.root.visible) coat.update(actor, channels, model.lucidState.params, program, lite)
    }
    function update() {
      channels = sparPose(actor, model.lucidState.params)
      model.setChannels(channels)
      align()
    }
    function setGraph(doc, changes) {
      const bounds = { mass: [3, 12], strength: [0.4, 2], fat: [0, 2], furLength: [0, 2] }
      for (const [name, [low, high]] of Object.entries(bounds)) {
        const value = doc.params?.[name]?.value
        if (!Number.isFinite(value) || value < low || value > high)
          throw Error(name + ' must be in range ' + low + ' … ' + high)
      }
      // A body slider changes uniforms. Preserve the compiled program, coat
      // anchors, solo layers and live contact state throughout a gesture.
      if (model && changes?.length && changes.every((c) => Object.hasOwn(bounds, c.parameter))) {
        const keys = new Set(changes.map((c) => c.parameter))
        const old = model.lucidDocument
        function apply(next) {
          for (const name of keys) model.lucidState.set(name, next.params[name].value)
          setParams(i, model.lucidState.params)
          update()
          model.lucidDocument = next
        }
        try {
          apply(doc)
        } catch (e) {
          apply(old)
          throw e
        }
        world.revision++
        return
      }
      const next = implicit({ ...doc, meridianWorld: 'fox', sparringActor: i === 1 ? 'silver' : 'red' })
      const params = next.lucidState.params
      const pose = sparPose(actor, params)
      next.setChannels(pose)
      setParams(i, params)
      model?.dispose()
      model = next
      channels = pose
      parent.add(model)
      align()
      world.revision++
    }
    setGraph(edits?.get(editKey) ?? stock[i])
    world.cleanup(() => coat.dispose())
    return {
      id,
      editKey,
      parent,
      get actor() {
        return actor
      },
      coat,
      update,
      // the body this fox draws in the current roster (the third fox shows only in the encounter)
      bind() {
        actor = sim.actors[i] ?? mob.actors[i]
        parent.visible = i < sim.foxes?.length || i < 2
        if (!parent.visible) shade.root.visible = coat.root.visible = false
        else update()
      },
      setGraph,
      getGraph: () => structuredClone(model.lucidDocument),
      get anatomy() {
        return model
      },
      get channels() {
        return channels
      },
      sense() {
        const other = sim.actors[i === 1 ? 0 : 1]
        return {
          state: sim.label,
          roster,
          role: actor.challenger ? 'Challenger' : 'Defender',
          position: actor.position.toArray(),
          yaw: actor.yaw,
          speed: actor.speed,
          distance: actor.position.distanceTo(other.position),
          mass: actor.mass,
          weight: 9.81 * actor.mass,
          groundForce: actor.groundForce.toArray(),
          contactForce: actor.contactForce.toArray(),
          velocity: actor.velocity.toArray(),
          strength: actor.strength,
          activation: actor.drive,
          flex: channels.flex,
          alert: actor.alert,
          contact: sim.contact,
          grip: actor.grip,
          caught: actor.caught,
          gripForce: sim.grapple?.tension ?? 0,
          releaseSpeed: actor.release?.speed ?? 0,
          tumble: actor.tumble,
          stagger: actor.stagger,
          skid: actor.skid,
          fatigue: actor.fatigue,
          impulse: sim.impact?.impulse ?? 0,
          tissue: channels.tissue,
          opponent: roster === 'crumble' ? 'crumble' : i ? 'redFox' : 'silverFox',
          ...(actor.species === 'fox' && roster === 'crumble' ? { mode: actor.mode, hurt: actor.hurt, bites: actor.bites, gone: actor.gone } : {}),
        }
      },
    }
  }
  // a body's parameters go to both rosters (the duel has no third fox)
  function setParams(i, params) {
    if (i < 2) duel.setParams(i, params)
    mob.setParams(i, params)
  }
  const all = [0, 1, 2].map(animal)
  const actors = all.slice(0, 2)
  const extras = all.slice(2)
  extras[0].bind()
  const center = new Vector3(0, 0.335, 0)
  const delta = new Vector3()
  // Without an operator, pan only when a fox would obscure its opponent.
  // Steering uses the simulation clock so a paused inspection stays still.
  const initialAzimuth = Math.atan2(1.02, 2.54)
  // the encounter's eye: 38 m from the glade's centre and 30 m up, over the crowns of the wood round the glade
  // (placed-scenes.js greens: the hole is 30 m), so the 19 m ape and the 0.4 m foxes are both in view
  const EDGE = 38
  const initialRadius = Math.hypot(1.02, 2.54)
  let pullback = 0,
    azimuth = initialAzimuth,
    angularSpeed = 0,
    manual = false,
    rig
  const takeOver = () => {
    manual = true
  }
  world.cleanup(() => rig?.removeEventListener('start', takeOver))
  function reframe(dt, a, b) {
    if (manual || !dt || rig?.autoRotate) return
    if (roster === 'crumble') {
      // the encounter: a watcher at the edge of the glade, inside the wood's hole; it walks round the
      // edge away from the ape when he comes within 24 m
      const ape = sim.ape.position
      const ex = EDGE * Math.sin(azimuth),
        ez = EDGE * Math.cos(azimuth)
      const near = Math.hypot(ape.x - ex, ape.z - ez)
      const side = Math.sign(Math.sin(Math.atan2(ape.x, ape.z) - azimuth)) || 1
      angularSpeed += ((near < 24 ? -side * 0.5 : 0) - angularSpeed) * (1 - Math.exp(-dt * 2))
      azimuth += angularSpeed * dt
      return
    }
    // Estimate the growing separation a fraction of a second ahead so
    // the landing stays inside a narrow frame. Advance on simulation time.
    const sep = a.distanceTo(b)
    const va = sim.actors[0].velocity,
      vb = sim.actors[1].velocity
    const outward = ((b.x - a.x) * (vb.x - va.x) + (b.z - a.z) * (vb.z - va.z)) / sep
    const future = sep + 0.14 * Math.max(0, outward)
    const desired = Math.min(1.55, Math.max(0, future - 1.32) * 1.27)
    pullback += (desired - pullback) * (1 - Math.exp(-dt * (desired > pullback ? 12 : 4)))
    const across = Math.atan2(-(b.z - a.z), b.x - a.x)
    const error = Math.asin(Math.sin(across - azimuth))
    const goal = Math.sign(error) * Math.min(0.94, Math.max(0, Math.abs(error) - 0.48) * 3)
    angularSpeed += (goal - angularSpeed) * (1 - Math.exp(-dt * 6))
    azimuth += angularSpeed * dt
  }
  const camera = {
    home() {
      manual = false
      pullback = 0
      angularSpeed = 0
      azimuth = initialAzimuth
    },
    follow(cam, controls) {
      delta.subVectors(center, controls.target)
      controls.target.copy(center)
      cam.position.add(delta)
      if (!rig) {
        rig = controls
        rig.addEventListener('start', takeOver)
      }
      if (controls.autoRotate) manual = true
      if (!manual) {
        const radius = initialRadius + pullback
        cam.position.y = 0.755 + pullback * 0.28
        cam.position.x = center.x + radius * Math.sin(azimuth)
        cam.position.z = center.z + radius * Math.cos(azimuth)
        if (roster === 'crumble') {
          cam.position.x = EDGE * Math.sin(azimuth)
          cam.position.z = EDGE * Math.cos(azimuth)
          cam.position.y = gladeTerrain(cam.position.x, cam.position.z) + 30
        }
      }
    },
  }
  const arena = (world.sparring = {
    actors,
    extras,
    get lite() {
      return lite
    },
    get sim() {
      return sim
    },
    get roster() {
      return roster
    },
    get giant() {
      return giant
    },
    camera,
    /** An agent's cue for fox i (spar, or grapple: in the encounter the giant grabs at that fox). */
    cue(i, action) {
      if (i >= sim.actors.length || sim.actors[i].species !== 'fox') return false
      if (action === 'grapple') sim.grab(i)
      else sim.cue(i)
      return true
    },
    /** 'duel' (two foxes) or 'crumble' (three foxes and the giant ape), from the start. */
    setRoster(name) {
      if (name !== 'duel' && name !== 'crumble') throw Error('Unknown roster')
      roster = name
      sim = name === 'crumble' ? mob : duel
      if (name === 'crumble' && !giant) {
        // Crumble in metres (unit 1), moved by the encounter's model; his own walk, anatomy, dust and stomp run on.
        // His systems run only in the encounter (the duel does not pay for him).
        const scope = Object.create(world)
        scope.animate = (fn) => world.animate((t, dt) => roster === 'crumble' && fn(t, dt))
        const drive = () => {
          const d = sim.drive()
          d.y = gladeTerrain(d.x, d.z)
          return d
        }
        startCrumble(scope, undefined, undefined, { unit: 1, drive, companion: false })
        giant = world.objects.get('crumble')
      }
      if (giant) giant.visible = name === 'crumble'
      // the duel's glade (a 26 m floor, its grove 4.9 to 14.8 m out) is a set for two foxes: a 19 m ape would
      // stand in the grove and the floor's edge would show. The encounter is on the Heath's own ground, with the
      // wood round it (placed-scenes.js greens, 30 m out).
      const glade = world.objects.get('glade')
      if (glade) glade.visible = name !== 'crumble'
      sim.reset(0)
      all.forEach((fox) => fox.bind())
      if (!manual) camera.home()
      center.set(0, 0.335, 0)
      // look from the downhill side (the Heath slopes; uphill the eye would be in the hill)
      if (name === 'crumble') {
        let low = Infinity
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 2 * Math.PI,
            r = EDGE
          const y = gladeTerrain(r * Math.sin(a), r * Math.cos(a))
          if (y < low) (low = y), (azimuth = a)
        }
      }
    },
    selected: 0,
    matchup() {
      return (
        matches.find((name) =>
          actors.every(({ anatomy }, i) =>
            values(name, i).every((v, j) => v === anatomy.lucidState.params[fields[j]]),
          ),
        ) ?? 'custom'
      )
    },
    setMatch(name) {
      if (!matches.includes(name)) throw Error('Unknown matchup')
      // Preserve edited field definitions, material, node layout and layer masks.
      const changes = fields.map((parameter) => ({ parameter }))
      const before = actors.map((fox) => fox.getGraph())
      const after = structuredClone(before)
      for (const [i, doc] of after.entries()) {
        for (const [j, value] of values(name, i).entries()) {
          const param = doc.params[fields[j]]
          if (value < param.min || value > param.max)
            throw Error('Your edited ranges exclude this matchup')
          param.value = value
        }
      }
      try {
        actors.forEach((fox, i) => fox.setGraph(after[i], changes))
      } catch (e) {
        actors.forEach((fox, i) => fox.setGraph(before[i], changes))
        throw e
      }
      if (roster !== 'duel') arena.setRoster('duel')
      sim.reset(name === 'silver' ? 1 : 0)
      arena.resetDebris?.()
      if (!manual) camera.home()
      center.set(0, 0.335, 0)
      actors.forEach((fox, i) => {
        edits?.set(fox.editKey, after[i])
        fox.update()
      })
    },
    select(i) {
      arena.selected = i
      world.character = actors[i]
    },
    quality(economy) {
      if (lite === economy) return
      lite = economy
      actors.forEach((a) => a.update())
    },
  })
  if (matches.includes(match)) arena.setMatch(match)
  arena.select(viewpoint === 'silver' ? 1 : 0)
  world.animate((_, dt) => {
    sim.step(dt)
    for (const fox of all) if (fox.parent.visible) fox.update()
    const [a, b] = sim.actors
    reframe(dt, a.position, b.position)
    if (roster === 'crumble') {
      // the foxes still in it (they are what a person loses at this scale), with the ape's feet in view
      const ape = sim.ape.position
      const near = sim.foxes.filter((x) => !x.gone && x.position.distanceTo(ape) < 30)
      let x = ape.x,
        z = ape.z
      if (near.length) {
        let fx = 0,
          fz = 0
        for (const fox of near) (fx += fox.position.x / near.length), (fz += fox.position.z / near.length)
        x = 0.3 * x + 0.7 * fx
        z = 0.3 * z + 0.7 * fz
      }
      const f = dt === 0 ? 1 : 1 - Math.exp(-dt * 1.5)
      center.x += (x - center.x) * f
      center.z += (z - center.z) * f
      center.y += (2.5 + gladeTerrain(center.x, center.z) - center.y) * f
      return
    }
    const f = dt === 0 ? 1 : 1 - Math.exp(-dt * (a.tumble || b.tumble ? 12 : 6.5))
    center.x += ((a.position.x + b.position.x) * 0.5 - center.x) * f
    center.z += ((a.position.z + b.position.z) * 0.5 - center.z) * f
    center.y = 0.335
  })
  sparClearing(world, { backdrop, lift })
  return {
    camera: [1.02, 0.755, 2.54],
    target: [0, 0.335, 0],
    near: 0.035,
    far: 100,
    ground: 0.13,
    min: 0.82,
    max: 4.45,
    fov: 39,
    portraitZoom: 59,
  }
}
