import { Group, Vector3 } from 'three'
import { implicit } from '../engine/implicit.js'
import { contacts } from './wildlife.js'
import { gladeTerrain, sparClearing } from './spar-clearing.js'
import { createMelee, createSparring, packRoster, PACK, SPECIES } from './spar-physics.js'
import { startCrumble } from './crumble.js'
import { crumbleCHeight } from './crumble-c-body.js'
import { followRig } from '../engine/cameras.js'
import { sparDocument } from './spar-body.js'
import { sparCoat } from './spar-coat.js'
import { registerAnatomy } from '../engine/characters/anatomy-xray.js'
import { createFoxBody } from './fox-body.js'

// The bodies live in metres in one contact solver (spar-physics.js). Each owns its field
// program, material anchors and model revision, so tuning one is independent.
// Two rosters on the one model: the duel (two foxes) and the encounter (a pack of big foxes,
// PACK by default, and Crumble, the giant ape: setRoster('crumble', { foxes });
// docs/agent-physics-20261215.md, sections 3 and 4).
/** The ids of the foxes (agent controls, list_characters, follow=) and of the encounter's Crumble. */
export const foxId = (i) => ['redFox', 'silverFox', 'thirdFox'][i] ?? 'fox' + (i + 1)
const editKey = (i) => ['sparring', 'sparringSilver', 'sparringThird'][i] ?? 'sparringFox' + (i + 1)
// Not 'crumble': that is the street Crumble of #moglob, 13 km away at Canary Wharf.
export const GIANT_ID = 'kenwoodCrumble'
export function sparring(world, edits, viewpoint, match, { backdrop = true, lift = null } = {}) {
  const fields = ['mass', 'strength', 'fat', 'furLength']
  // the third fox is a red vixen, a little lighter than the red dog fox
  const third = sparDocument(0)
  third.params.mass.value = 5.4
  third.title = 'Red vixen · Sparring'
  const stock = [sparDocument(0), sparDocument(1), third]
  // the rest of a pack: red and silver coats in turn, each a little different in build (kg of the sparring fox;
  // a pack fox is that fox at 4 times its length: x 64)
  function stockOf(i) {
    if (stock[i]) return stock[i]
    const doc = sparDocument(i % 3 === 1 ? 1 : 0)
    doc.params.mass.value = [6.4, 5.8, 7.1, 6.2, 5.6, 6.8][i % 6]
    doc.title = (i % 3 === 1 ? 'Silver fox ' : 'Red fox ') + (i + 1) + ' · Sparring'
    return (stock[i] = doc)
  }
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
  let pack = PACK,
    mob = createMelee(packRoster(pack))
  let sim = duel,
    roster = 'duel',
    giant = null,
    lite = false,
    clock = 0
  // the body of fox i in the current roster (the duel has two; the encounter its pack)
  const actorOf = (i) => (roster === 'crumble' ? mob.foxes[i] : duel.actors[i]) ?? mob.foxes[i] ?? duel.actors[i % 2]
  function animal(i) {
    let actor = actorOf(i)
    const id = foxId(i)
    // its body: the shared tetrapod's anatomy, moved by goals from the fight's state (fox-body.js)
    const body = createFoxBody(actor, { seed: i + 1 })
    const parent = world.add(id, new Group())
    const coat = sparCoat(i % 3 === 1 ? 1 : 0)
    const fur = world.add(id + 'Coat', new Group(), id, 'guardHairs')
    fur.add(coat.root)
    const shade = contacts(false)
    world.scene.add(shade.root)
    let model, channels
    function align() {
      // a pack fox is the sparring fox at 4 times its length (spar-physics.js packFox): the same field, scaled
      const size = SPECIES[actor.species]?.size ?? 1
      parent.scale.setScalar(size)
      shade.root.scale.setScalar(size)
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
      // the pack's coats at a quarter of the strands (seen from 10 to 30 m; seven full coats cost 3x the scene's CPU)
      if (coat.root.visible) coat.update(actor, channels, model.lucidState.params, program, lite || roster === 'crumble', roster === 'crumble' ? 4 : 1)
    }
    // dt: the frame's time (the anatomy steps); 0 when only the field is redrawn (an edit, a rebind)
    function update(dt = 0) {
      if (dt) body.step(dt)
      channels = body.channels(model.lucidState.params)
      model.setChannels(channels)
      align()
      inside.frame()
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
      const pose = body.channels(params)
      next.setChannels(pose)
      setParams(i, params)
      model?.dispose()
      model = next
      channels = pose
      parent.add(model)
      align()
      world.revision++
    }
    // The anatomy panel and the long-press card (docs/agent-physics-20261215.md, section 5): its name in the
    // encounter's terms ("Fox 5 · silver") and its skeleton in the body group's frame (the sparring fox's metres;
    // a pack fox's group is scaled 4 times, so the panel's parts are drawn at its size). A hit on the fox finds
    // this provider up its parent chain (anatomy-panel.js providerOf).
    const label = 'Fox ' + (i + 1) + ' · ' + (i % 3 === 1 ? 'silver' : 'red')
    const inside = registerAnatomy(world, {
      id,
      name: label,
      height: 0.4,
      object: parent,
      read: () => body.anatomy({ id, name: label, size: SPECIES[actor.species]?.size ?? 1 }),
      skins: () => [model?.program],
      hideSkin: (on) => {
        if (model) model.visible = !on
        fur.visible = !on
      },
      soft: null,
      clock: false,
    })
    setGraph(edits?.get(editKey(i)) ?? stockOf(i))
    world.cleanup(() => {
      coat.dispose()
      inside.dispose()
    })
    return {
      id,
      editKey: editKey(i),
      parent,
      get actor() {
        return actor
      },
      coat,
      update,
      // the body this fox draws in the current roster (the third and later foxes show only in the encounter)
      bind() {
        actor = body.actor = actorOf(i)
        parent.visible = roster === 'crumble' ? i < mob.foxes.length : i < 2
        if (!parent.visible) shade.root.visible = coat.root.visible = false
        else update()
      },
      setGraph,
      getGraph: () => structuredClone(model.lucidDocument),
      get anatomy() {
        return model
      },
      /** Its simulated body (fox-body.js: sim, goals). */
      get body() {
        return body
      },
      get channels() {
        return channels
      },
      sense() {
        const other = roster === 'crumble' ? mob.ape : sim.actors[i === 1 ? 0 : 1]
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
          // the anatomy's goals now (fox-body.js): gait, speed, crouch, stretch, curl, rear, reach, held, bite, limp
          goals: { ...body.goals },
          opponent: roster === 'crumble' ? 'crumble' : i ? 'redFox' : 'silverFox',
          ...(roster === 'crumble' ? { mode: actor.mode, hurt: actor.hurt, bites: actor.bites } : {}),
        }
      },
    }
  }
  // a body's parameters go to both rosters (the duel has two foxes)
  function setParams(i, params) {
    if (i < 2) duel.setParams(i, params)
    if (i < mob.foxes.length) mob.setParams(i, params)
  }
  // the default pack's foxes are made at once (their fields compile once); a larger pack adds the rest when chosen
  const all = []
  for (let i = 0; i < Math.max(3, PACK); i++) all.push(animal(i))
  const actors = all.slice(0, 2)
  const extras = all.slice(2)
  for (const fox of extras) fox.bind()
  const center = new Vector3(0, 0.335, 0)
  const delta = new Vector3()
  // Without an operator, pan only when a fox would obscure its opponent.
  // Steering uses the simulation clock so a paused inspection stays still.
  const initialAzimuth = Math.atan2(1.02, 2.54)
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
    if (roster === 'crumble') return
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
  // ---- the encounter's camera: a few views on the shared rig (cameras.js followRig). A view frames until the
  // person moves the camera; then it is theirs (a follow view carries their framing along with its subject).
  const LOW = 3.5 // m: the low camera's eye over the ground, a big fox's eye height and a little over
  const INSIDE = 22 // m: eyes stay inside the wood's clearing (30 m, no tree in it: moglob.js), clear of the crowns
  const ground = (x, z) => gladeTerrain(x, z)
  const apeAt = () => {
    const p = mob.ape.position
    return [p.x, ground(p.x, p.z), p.z]
  }
  const foxAt = (i) => {
    const f = mob.foxes[i]
    return f ? [f.position.x, ground(f.position.x, f.position.z) + f.position.y, f.position.z] : null
  }
  function inside(x, z, r = INSIDE) {
    const d = Math.hypot(x, z)
    return d > r ? [(x * r) / d, (z * r) / d] : [x, z]
  }
  // An eye up to r from (cx, cz), inside the clearing, on a bearing near `want`: the farthest eye wins, less 6 m for
  // each radian off `want` (a clamped eye could end under him at the clearing's edge).
  function around(cx, cz, want, r) {
    let best = null
    for (let k = -12; k <= 12; k++) {
      const a = want + (k * Math.PI) / 12
      const dx = Math.sin(a),
        dz = Math.cos(a)
      const b = cx * dx + cz * dz
      const t = Math.min(r, -b + Math.sqrt(Math.max(0, b * b - cx * cx - cz * cz + INSIDE * INSIDE)))
      const score = t - 6 * Math.abs(k * Math.PI) / 12
      if (!best || score > best[3]) best = [cx + dx * t, cz + dz * t, a, score]
    }
    return best
  }
  let side = null // the low view's bearing round the ape, eased (the pack moves fast; the eye does not)
  function packMiddle(all = false) {
    let x = 0,
      z = 0,
      n = 0
    for (const f of mob.foxes)
      if (all || (f.mode !== 'rest' && f.mode !== 'held')) (x += f.position.x), (z += f.position.z), n++
    return n ? [x / n, z / n] : null
  }
  const views = {
    low: {
      name: 'Low, by the foxes',
      frame() {
        const [ax, ay, az] = apeAt()
        const regroup = mob.phase === 'regroup'
        const p = packMiddle(regroup) ?? [0, -20]
        // the side of the ape the pack is on; while it regroups in the wood, his other side, so that he stands
        // between the eye and the pack (his size against theirs, the wood and the sky behind)
        let want = Math.atan2(p[0] - ax, p[1] - az) + (regroup ? Math.PI : 0)
        if (side == null) side = want
        const d = Math.atan2(Math.sin(want - side), Math.cos(want - side))
        side += d * Math.min(1, 0.02)
        const r = regroup ? 30 : 22
        const [ex, ez] = around(ax, az, side, r)
        const ey = ground(ex, ez) + (regroup ? 6 : LOW)
        // look at his chest: up at him from the foxes' height, the horizon and the wood's crowns in the frame
        const tx = regroup ? 0.5 * (ax + p[0]) : ax,
          tz = regroup ? 0.5 * (az + p[1]) : az
        return { eye: [ex, ey, ez], target: [tx, ay + 0.45 * crumbleCHeight, tz] }
      },
    },
    crumble: {
      name: 'Follow Crumble',
      follows: true,
      frame() {
        const [ax, ay, az] = apeAt()
        const [ex, ez] = around(ax, az, mob.ape.yaw + 2.5, 22)
        return { eye: [ex, ground(ex, ez) + 6, ez], target: [ax, ay + 0.4 * crumbleCHeight, az] }
      },
    },
    fox: {
      name: 'Follow a fox',
      follows: true,
      frame(i) {
        const f = foxAt(i)
        if (!f) return null
        const [ax, ay, az] = apeAt()
        // behind the fox, looking past it at him; a fox out by the wood (a retreat, the regroup) is seen from the
        // clearing's side, so that no trunk stands between the eye and the fox
        const out = Math.hypot(f[0], f[2]) > 15
        const dx = out ? -f[0] : f[0] - ax,
          dz = out ? -f[2] : f[2] - az,
          n = Math.hypot(dx, dz) || 1
        const [ex, ez] = around(f[0], f[2], Math.atan2(dx / n, dz / n) + (out ? 0.5 : 0), out ? 12 : 9)
        const k = out ? 0 : 0.3
        return { eye: [ex, ground(ex, ez) + 3, ez], target: [f[0] + (ax - f[0]) * k, out ? f[1] + 1 : ay + 3, f[2] + (az - f[2]) * k] }
      },
    },
    free: { name: 'Free' },
  }
  const shot = followRig({
    views,
    locate: (who) => (who === GIANT_ID || who == null ? apeAt() : foxAt(who)),
    time: () => clock,
  })
  // a follow view's subject: the giant, or fox i (null for the low view and free)
  const subjectOf = (view, i) => (view === 'crumble' ? GIANT_ID : view === 'fox' ? i : null)
  const camera = {
    // the encounter's views (cameras.js followRig; the camera registry lists them as follow:fight-<view>)
    rig: shot,
    home() {
      manual = false
      pullback = 0
      angularSpeed = 0
      azimuth = initialAzimuth
      side = null
      if (roster === 'crumble') shot.set('low', null, { jump: true })
    },
    follow(cam, controls) {
      if (roster === 'crumble') return shot.follow(cam, controls)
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
    /** The encounter's camera view now: { view, subject, held } (held: the person has moved it since). */
    get shot() {
      return { view: shot.view, subject: shot.subject, held: shot.held }
    },
    /** The encounter's pack phase now: 'fight' or 'regroup' (null outside the encounter). */
    get phase() {
      return roster === 'crumble' ? mob.phase : null
    },
    /** The encounter's foxes now (the pack). */
    get pack() {
      return pack
    },
    /**
     * The encounter's camera: view 'low' (by the foxes, looking up at him), 'crumble', 'fox' (fox i; without i the
     * next fox after the one followed now) or 'free'. Returns the view and its subject.
     */
    view(name, i = null) {
      if (name === 'fox' && i == null) i = shot.view === 'fox' ? (shot.subject + 1) % mob.foxes.length : 0
      shot.set(name, subjectOf(name, i))
      return { view: name, subject: shot.subject }
    },
    /** The view on a character by its id (go_to follow, follow= in a link): a fox's id or GIANT_ID; false if not ours. */
    followCharacter(id) {
      if (roster !== 'crumble') return false
      if (id === GIANT_ID) return !!arena.view('crumble')
      const i = all.findIndex((f) => f.id === id)
      return i >= 0 && i < mob.foxes.length && !!arena.view('fox', i)
    },
    /** The character the encounter's camera follows now (an id), or null. */
    following() {
      if (roster !== 'crumble' || shot.held && shot.view !== 'crumble' && shot.view !== 'fox') return null
      return shot.view === 'crumble' ? GIANT_ID : shot.view === 'fox' ? foxId(shot.subject) : null
    },
    /** Where a character of this scene is (scene metres), by id: the foxes and GIANT_ID; null if not here. */
    locate(id) {
      if (id === GIANT_ID) return roster === 'crumble' ? apeAt() : null
      const i = all.findIndex((f) => f.id === id)
      if (i < 0 || !all[i].parent.visible) return null
      return roster === 'crumble' ? foxAt(i) : all[i].actor.position.toArray()
    },
    /** What a tap or long press on this object is: { id, name, follow() } for a fox or Crumble in the encounter. */
    followable(object) {
      if (roster !== 'crumble') return null
      for (let o = object; o; o = o.parent) {
        if (giant && o === giant) return { id: GIANT_ID, name: 'Crumble', follow: () => arena.view('crumble') }
        const i = all.findIndex((f) => f.parent === o)
        if (i >= 0 && i < mob.foxes.length) return { id: foxId(i), name: 'Fox ' + (i + 1), follow: () => arena.view('fox', i) }
      }
      return null
    },
    /** The giant's cue (steer_character stomp): he grabs at the nearest fox (it misses if it is out of reach). */
    strike() {
      if (roster !== 'crumble') return false
      const p = mob.ape.position
      let best = -1,
        d = Infinity
      mob.foxes.forEach((f, i) => {
        const e = f.mode === 'rest' ? Infinity : f.position.distanceTo(p)
        if (e < d) (d = e), (best = i)
      })
      if (best >= 0) mob.grab(best)
      return best >= 0
    },
    /** The encounter's Crumble for agents: what he does now. */
    giantSense() {
      return roster === 'crumble' ? { ...mob.sense(), position: apeAt(), yaw: mob.ape.yaw } : null
    },
    /** Call the pack back now (the foxes resting in the wood come out). */
    rally() {
      if (roster === 'crumble') mob.rally()
    },
    /** Start the encounter again: the pack in its arc, Crumble in the middle. */
    restart() {
      if (roster !== 'crumble') return
      mob.reset()
      all.forEach((fox) => fox.bind())
      side = null
    },
    /** An agent's cue for fox i (spar, or grapple: in the encounter the giant grabs at that fox). */
    cue(i, action) {
      if (roster === 'crumble' ? i >= mob.foxes.length : i >= sim.actors.length || sim.actors[i].species !== 'fox') return false
      if (action === 'grapple') sim.grab(i)
      else sim.cue(i)
      return true
    },
    /** 'duel' (two foxes) or 'crumble' (a pack of foxes, PACK by default, and the giant ape), from the start. */
    setRoster(name, { foxes = PACK } = {}) {
      if (name !== 'duel' && name !== 'crumble') throw Error('Unknown roster')
      roster = name
      if (name === 'crumble') {
        const n = Math.max(1, Math.min(12, Math.round(foxes) || PACK))
        if (n !== pack) {
          pack = n
          mob = createMelee(packRoster(n))
          all.forEach((fox, i) => i < n && setParams(i, fox.anatomy.lucidState.params))
        }
        // a larger pack than the default: its other foxes now (the controls see them at the next focus)
        let added = false
        while (all.length < n) {
          const fox = animal(all.length)
          all.push(fox)
          extras.push(fox)
          added = true
        }
        if (added) queueMicrotask(() => arena.onAnimals?.())
      }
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
        queueMicrotask(() => arena.onAnimals?.())
      }
      if (giant) giant.visible = name === 'crumble'
      // the duel's glade (a 26 m floor, its grove 4.9 to 14.8 m out) is a set for two foxes: a 12.7 m ape would
      // stand in the grove and the floor's edge would show. The encounter is on the Heath's own ground, with the
      // wood round it (placed-scenes.js greens, 30 m out).
      const glade = world.objects.get('glade')
      if (glade) glade.visible = name !== 'crumble'
      sim.reset(0)
      all.forEach((fox) => fox.bind())
      if (!manual) camera.home()
      center.set(0, 0.335, 0)
      if (name === 'crumble') {
        side = null
        shot.set('low', null, { jump: true })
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
    clock += dt
    sim.step(dt)
    for (const fox of all) if (fox.parent.visible) fox.update(dt)
    if (roster === 'crumble') return
    const [a, b] = sim.actors
    reframe(dt, a.position, b.position)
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
