// Placed scenes in #moglob: content set at a real place on the globe and
// streamed in as the person comes near, with no scene load. The registry and
// the state machine are engine/placed-scenes.js (no DOM); this file gives each
// scene its anchor transform on the globe frame, a small world of its own for
// the content's builder (add, animate, cleanup, inside the anchor), a governor
// pool, the local ambience blend and the event hooks.
// Design: docs/multiverse-20261215.md, section 0a.
import { Color, Group, Matrix4, Vector3 } from 'three'
import { PLACED, placedOn, placedStates, solarHour } from '../engine/placed-scenes.js'
import { geometryBytes } from '../engine/governor.js'
import { registerToggle } from '../engine/ab-toggles.js'
import { storyVars } from '../engine/story-vars.js'
import { Physics } from '../engine/physics.js'
import { createWhale } from './whale.js'
import { createWhaleRun, whaleCamera } from './whale-run.js'
import { createBuoy } from './buoy.js'
import { heightAt } from './breach.js'
import { createWhalePlume } from './whale-plume.js'
import { createSpray } from './spray.js'
import { sparring } from './sparring.js'
import { PACK } from './spar-physics.js'
import { rookBattle } from './rookstorm.js'
import { dragon, squibb } from './dragon.js'
import { implicit } from '../engine/implicit.js'
import { createJellyfish } from './jellyfish.js'
import { patrolContent } from './moglob-patrol.js'
import { rooftopStand, standOptions } from './rooftop-stand.js'
import { pictureHouseContent } from './picture-house.js'
import { registerAnatomy } from '../engine/characters/anatomy-xray.js'
import { declareSources } from '../engine/sources.js'
import { caveRadiance } from '../engine/emissive.js'
import hearthDoc from '../../public/places/stromboli-hearth.json' with { type: 'json' }

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/**
 * A world inside an anchor group: what a world builder calls (add, animate,
 * cleanup, scene, revision, character), kept apart so that the scene can be
 * freed. Objects and layers are its own; the clock starts at activation.
 */
function subWorld(host, anchor) {
  const objects = new Map()
  const systems = []
  const cleanups = []
  // A rigid-body world of its own, made only when the content asks for it (the whale's buoy).
  let physics = null
  const sub = {
    scene: anchor,
    get physics() {
      return (physics ??= new Physics())
    },
    objects,
    systems,
    time: 0,
    character: null,
    get revision() {
      return host.revision
    },
    set revision(v) {
      host.revision = v
    },
    add(id, object, parent) {
      if (objects.has(id)) throw Error('Duplicate id ' + id)
      const root = parent ? objects.get(parent) : anchor
      if (!root) throw Error('Missing parent ' + parent)
      root.add(object)
      objects.set(id, object)
      host.revision++
      return object
    },
    animate(fn) {
      systems.push(fn)
    },
    cleanup(fn) {
      cleanups.push(fn)
    },
    // Pins of a placed scene are not shown (the host's pins are in its own frame); list_places names the scene.
    pin() {},
    step(dt) {
      sub.time += dt
      for (const f of systems) f(sub.time, dt)
      physics?.step(dt)
    },
    dispose() {
      for (const f of cleanups.splice(0))
        try {
          f()
        } catch (error) {
          console.warn('placed: cleanup', error)
        }
      // As World.dispose: geometry, materials and their textures; the field models own their GPU state.
      const resources = new Set()
      anchor.traverse((o) => {
        if (o.geometry) resources.add(o.geometry)
        if (o.dispose && !o.lucidState && o !== anchor) resources.add(o)
        if (o.material)
          for (const m of [o.material].flat()) {
            resources.add(m)
            for (const t of Object.values(m)) if (t?.isTexture) resources.add(t)
          }
      })
      for (const r of resources) r.dispose()
      physics?.dispose()
      physics = null
      objects.clear()
      systems.length = 0
      anchor.removeFromParent()
      anchor.clear()
      host.revision++
    },
  }
  return sub
}

// ---- content builders: (sub, ctx) -> hooks. Content in its own metres, y up. ctx: { sun, host, frameCamera,
// request, scale }. Hooks (all optional): trigger(event), sense(), visible(on) (shown or hidden: host-level
// hooks such as the water's whale), lend (handles the page uses while the person is in the scene: its camera,
// panels and sound; placed.js focus), share() (events that give the scene's state again in a link).

/**
 * The humpback of the old Whale Sound scene (#arctic, retired into this place): its model, its 66 s circuit,
 * spray and blow, the wave station buoy, on the dock's water. The water reacts to the breach and the swim
 * (gpu-ocean.js reads world.waterWhale while it shows); the chapters are the registry's events; the whale camera,
 * the Next button and the whale sound come with it while the person is near (focus).
 */
function whaleContent(sub, { sun, host, frameCamera, request, scale }) {
  const whale = sub.add('whale', createWhale({ sun }))
  const spray = sub.add('spray', createSpray(whale))
  const plume = createWhalePlume()
  const run = createWhaleRun(whale)
  run.whale = whale
  const burst = spray.children.slice()
  spray.add(plume)
  sub.animate((t, dt) => {
    run.update(t, dt)
    // The 10,000+ ballistic droplets only exist around a breach.
    const airborne = whale.visible && run.phase < 3.4
    for (const o of burst) o.visible = airborne
    if (airborne && spray.visible) spray.update(run.phase)
    if (whale.visible && spray.visible && run.blow && run.plumeAge < 3.5) plume.update(run.plumeAge, run.blow.origin, run.blow.velocity)
    else plume.visible = false
  })
  // The wave station (the old scene's moored buoy, its four float points on the same breach swell).
  sub.add(
    'buoy',
    createBuoy({
      physics: sub.physics,
      position: [10.6, 0, -4.3],
      heightAt: (x, z, t) => heightAt(x, z, t, whale.visible && spray.visible, t + run.offset),
    }),
  )
  const camera = frameCamera(whaleCamera(run))
  // The page's whale (whale-player.js, cameras.js, player.js): the camera in the page's frame, a chapter seek as
  // the registry's event, distances in metres.
  const lent = new Proxy(run, {
    get(t, k) {
      if (k === 'follow' || k === 'home') return camera[k]
      if (k === 'seek') return (id) => request(id)
      if (k === 'unitsPerMetre') return scale
      return t[k]
    },
  })
  const water = { whale, spray, run, group: sub.scene }
  return {
    lend: { whaleRun: lent },
    visible(on) {
      if (on) host.waterWhale = water
      else if (host.waterWhale === water) delete host.waterWhale
      host.revision++
    },
    trigger(event) {
      // breach and the chapters of the circuit (whale-run.js chapters) share their ids
      run.seek(event, sub.time)
    },
    sense: () => ({
      state: run.label,
      phase_s: Math.round(run.phase * 100) / 100,
      height_m: Math.round(whale.position.y * 100) / 100,
      next: run.next?.name ?? null,
    }),
  }
}

/**
 * Rivals (the old #sparring scene, retired into this place): the two foxes, their contact solver and the glade,
 * without the painted backdrop. While the person is near (focus) the page's Rivals panel, Anatomy, Live edit,
 * Agent controls, the sparring camera and the woodland sound work on it; matchups are the registry's events.
 */
function foxContent(sub, { host, frameCamera, ground, toPage }) {
  // The glade's floor meets the Heath's slope at its edge (spar-clearing.js lift); the ring where they fight stays flat.
  sparring(sub, host.edits ?? new Map(), null, 'wild', { backdrop: false, lift: ground })
  // The woodland sound's recordings are credited in the world's Sources while the foxes have been here.
  declareSources(host, ['fox-calls'])
  const arena = sub.sparring
  const camera = frameCamera(arena.camera)
  const share = () => {
    // the pack's size is a parameter of the event: crumble (PACK foxes) or crumble-<n>
    if (arena.roster === 'crumble') return [arena.pack === PACK ? 'crumble' : 'crumble-' + arena.pack]
    const m = arena.matchup()
    const out = m === 'wild' || m === 'custom' ? [] : ['bout-' + m]
    if (arena.selected === 1) out.push('pick-silver')
    return out
  }
  const lent = new Proxy(arena, {
    get(t, k) {
      if (k === 'camera') return camera
      // where a fox or the encounter's Crumble is, in the page's frame (list_characters, follow=)
      if (k === 'locate') return (id) => toPage(t.locate(id))
      // spar-panel.js writes the matchup into the page's link as events
      if (k === 'shareEvents') return () => share().map((event) => ({ id: 'fox-fight', event }))
      return t[k]
    },
  })
  return {
    lend: {
      sparring: lent,
      get character() {
        return sub.character
      },
    },
    share,
    trigger(event) {
      // the bout that starts when a person comes near does not end an encounter with Crumble that is running
      if (event === 'bout') {
        if (arena.roster !== 'crumble') arena.setMatch('wild')
      } else if (event === 'crumble' || /^crumble-\d+$/.test(event)) arena.setRoster('crumble', { foxes: Number(event.slice(8)) || PACK })
      else if (event.startsWith('bout-')) arena.setMatch(event.slice(5))
      else if (event === 'pick-red' || event === 'pick-silver') arena.select(event === 'pick-silver' ? 1 : 0)
    },
    sense: () =>
      arena.roster === 'crumble'
        ? arena.sim.sense()
        : { state: arena.sim.label, distance_m: Math.round(arena.actors[0].actor.position.distanceTo(arena.actors[1].actor.position) * 100) / 100 },
  }
}

/**
 * Rookstorm: Frost and Ember on the roofs of Bank East, their charms and flocks, in the
 * Docklands frame (the anchor is the frame itself). The flocks are drawn by the world's
 * rook pass (gpu-rooks.js), which reads the host world's `rooks`: set while shown.
 */
function wizardContent(sub, { host }) {
  const battle = rookBattle(sub, { watch: true })
  return {
    visible(on) {
      if (on) host.rooks = battle
      else if (host.rooks === battle) delete host.rooks
      host.revision++
    },
    trigger(event) {
      if (event === 'clash') battle.flight.clash()
    },
    sense: () => ({ flash: Math.round(battle.flight.flash * 100) / 100, time_s: Math.round(battle.flight.time * 10) / 10 }),
  }
}

/**
 * Squibb's home of fire under Stromboli: the cave (a field scene, scripts/fields/hearth.mjs) and Squibb from the
 * #dragon builder (dragon.js, unchanged), resting in the ring of embers. The way in is the terrain's opening
 * (placed-scenes.js opening) over the shaft.
 */
function hearthContent(sub, { host, entry }) {
  const cave = sub.add('hearth', implicit(hearthDoc))
  dragon(sub, squibb)
  const actor = sub.objects.get('dragon')
  actor.position.set(-6, 0, 4)
  actor.rotation.y = 0.6
  const mind = sub.dragon.mind
  // The cave's light (env 6: materials.js, field-actors.js caveState; docs/squibb-chamber-20261215.md). Daylight
  // comes in by the crater only: the sun where the ray to it leaves by the crater's mouth, the sky by the share of
  // it the mouth covers. Squibb's breath (the flame, at the mouth) and the lava pool (the beacon) light the rest.
  // Positions in the page's world units, powers in world units squared (caveState scales them to each field).
  const k = sub.scene.matrixWorld.elements
  const unit = () => Math.hypot(k[4], k[5], k[6]) // world units a metre (the anchor's y axis)
  const groundY = (entry?.opening?.ground_alt_m ?? entry?.anchor.alt_m) - (entry?.anchor.alt_m ?? 0)
  const pool = new Vector3(20, 2.5, -14),
    // the crater's mouth: the shaft's axis on the ground, out to the rampart's inner foot (hearth.mjs)
    mouth = new Vector3(-3, groundY, 4),
    flame = new Vector3(),
    local = new Vector3(),
    toLocal = new Matrix4()
  const light = {
    flame: { position: new Vector3(), power: 0 },
    beacon: { position: new Vector3(), power: 0 },
    opening: { position: new Vector3(), radius: 0 },
    sun: new Vector3(0, 1, 0),
  }
  // Exposure: the lava, the embers and the lights are HDR emitters (emissive.js). With the eye in the cave they are
  // seen as an eye adapted to the cave sees them (caveRadiance: the same by day and by night); with the eye out on
  // the terrace, through the world's exposure (world.emitters: faint by day, bright at night). Between, along the
  // shaft, the exposure moves from one to the other (in log).
  let exposure = 1
  function adapt(eye) {
    // (capped at 1, the cave's own level: brighter, the field pass's tone curve turns the orange glow white)
    const world = host.emitters?.lava
    const outside = world > 0 ? Math.min(1, world / caveRadiance('lava')) : 1
    if (!eye) return outside
    toLocal.copy(sub.scene.matrixWorld).invert()
    local.copy(eye).applyMatrix4(toLocal)
    const across = Math.hypot(local.x - mouth.x, local.z - mouth.z)
    const inside = smooth(10, 60, groundY - local.y) * smooth(90, 60, across)
    return Math.exp((1 - inside) * Math.log(outside))
  }
  sub.scene.userData.fieldLight = (eye) => {
    sub.scene.updateMatrixWorld()
    exposure = adapt(eye)
    const u2 = unit() ** 2
    const view = sub.fieldView()
    light.beacon.position.copy(pool).applyMatrix4(sub.scene.matrixWorld)
    // the pool lights the chamber, 30 m away, and glows on the shaft's walls
    light.beacon.power = 2600 * u2 * exposure
    actor.updateMatrixWorld()
    light.flame.position.copy(flame.copy(view.mouth)).applyMatrix4(actor.matrixWorld)
    light.flame.power = (2 + 900 * view.pose.fire) * u2 * exposure
    light.opening.position.copy(mouth).applyMatrix4(sub.scene.matrixWorld)
    light.opening.radius = 40 * unit()
    const sun = host.sky?.sun
    if (sun) light.sun.set(sun[0], sun[1], sun[2])
    return light
  }
  // The emitters' radiance this frame (the scene's channels: hearth.mjs glow and ember), in steps of 2 % so that the
  // shapes are packed again only when the light changes.
  const step = (x) => Math.exp(Math.round(Math.log(Math.max(x, 1e-6)) / 0.02) * 0.02)
  let glow = 0
  sub.animate(() => {
    const g = step(exposure)
    if (g === glow) return
    glow = g
    cave.setChannels({ glow: caveRadiance('lava') * g, ember: caveRadiance('ember') * g })
  })
  // The breath's jet and embers (gpu-fire.js), drawn in Squibb's own frame as the patrol's are (field-gpu.js), its
  // embers at the cave's exposure.
  const emitters = { ember: 1 }
  const fire = () => {
    const v = sub.fieldView()
    emitters.ember = caveRadiance('ember') * exposure
    return { actor, pose: v.pose, mouth: v.mouth, lure: v.lure, crystal: v.crystal, shadow: true, showLure: false, world: { emitters } }
  }
  return {
    visible(on) {
      host.revision++
      if (!on && host.fires) host.fires.delete(fire)
      else if (on) (host.fires ??= new Set()).add(fire)
    },
    trigger(event) {
      // a person comes down the shaft: Squibb looks up at it
      if (event === 'wake') mind.look(2, 14, 6, 5)
      // a breath of fire: a crystal thrown in front of Squibb, as #dragon's throw (main.js)
      if (event === 'breathe') mind.launch(new Vector3(-2.5, 0, 7.1))
    },
    // While the person is in the chamber: Squibb is the page's character and agent (agent-control.js, panels).
    lend: { character: sub.dragon, dragon: sub.dragon },
    sense: () => ({ state: mind.pose.state ?? null, fire: Math.round((mind.pose.fire ?? 0) * 100) / 100 }),
  }
}

/**
 * A jellyfish in Greenland Dock: a soft body solved on the GPU when the field pass is WebGPU, else on the CPU
 * (worlds/jellyfish.js). It drifts on a 6 m leash round its anchor by its own bell pulses.
 */
function jellyfishContent(sub) {
  // its fields are lit as a body in water (field-water.js): the anchor sits on the water, the surface at y = 0
  sub.scene.userData.fieldWater = { surface: 0 }
  // the body's frame holds the skin (the field) and, while the anatomy panel shows them, the inner parts
  const body = new Group()
  body.name = 'Jellyfish frame'
  const jelly = createJellyfish()
  body.add(jelly)
  sub.add('jellyfish', body)
  // The anatomy panel (docs/anatomy-panel-20261215.md): ring muscle, mesoglea, volumes, chains, sockets; its clock.
  const inside = registerAnatomy(sub, {
    id: 'jellyfish',
    name: 'Jellyfish',
    height: 2.4,
    object: body,
    read: () => jelly.anatomy(),
    skins: () => [jelly.program],
    hideSkin: (on) => (jelly.visible = !on),
    soft: null,
  })
  sub.animate((t, dt) => {
    jelly.step(inside.clock.scale(dt))
    inside.frame()
  })
  sub.cleanup(() => {
    inside.dispose()
    jelly.disposeSoft()
  })
  return { sense: () => jelly.sense() }
}

/**
 * The rooftop stand on One Canada Square (worlds/rooftop-stand.js): Crumble on the pyramid, Squibb's attack runs,
 * the gulls; options from the link (aggression, gulls, shot) and the governor's tier.
 */
function standContent(sub, { host, scale, frameCamera, tier = '' }) {
  const o = standOptions()
  return rooftopStand(sub, { host, scale, frameCamera }, {
    aggression: o.aggression ?? 0.6,
    gulls: o.gulls,
    shot: o.shot,
    tier: /phone/.test(tier) ? 'phone' : /quest/.test(tier) ? 'quest' : 'desktop',
  })
}

/**
 * A scene's own follow camera ({ home, follow(camera, controls) }, in the content's metres, y up) run in the
 * page's frame: the camera and the orbit target go into the anchor's frame, the scene's camera moves them there,
 * and they come back. Orbit, zoom and the person's grip on the controls stay as they are.
 */
export function frameCamera(group, inner) {
  if (!inner) return null
  const inverse = new Matrix4(),
    eye = new Vector3(),
    target = new Vector3()
  const cam = { position: eye }
  let wrapped = null,
    proxy = null
  return {
    home: () => inner.home?.(),
    follow(camera, controls) {
      group.updateWorldMatrix(true, false)
      inverse.copy(group.matrixWorld).invert()
      eye.copy(camera.position).applyMatrix4(inverse)
      target.copy(controls.target).applyMatrix4(inverse)
      if (wrapped !== controls) {
        wrapped = controls
        proxy = new Proxy(controls, {
          get: (c, k) => (k === 'target' ? target : typeof c[k] === 'function' ? c[k].bind(c) : c[k]),
        })
      }
      inner.follow(cam, proxy)
      camera.position.copy(eye).applyMatrix4(group.matrixWorld)
      controls.target.copy(target).applyMatrix4(group.matrixWorld)
    },
  }
}

/**
 * Lend a scene's handles to the page's world while the person is in it (whaleRun, sparring, character):
 * the page's panels, cameras and sound read the world, so they work on the scene with no scene load. Returns
 * the undo. A handle the world already has comes back afterwards (and a value set meanwhile is kept for then).
 */
function lend(host, handles) {
  const saved = new Map()
  for (const [key, d] of Object.entries(Object.getOwnPropertyDescriptors(handles ?? {}))) {
    saved.set(key, Object.getOwnPropertyDescriptor(host, key) ?? null)
    Object.defineProperty(host, key, {
      configurable: true,
      enumerable: true,
      get: d.get ? d.get.bind(handles) : () => d.value,
      set: (v) => saved.set(key, { value: v, writable: true, configurable: true, enumerable: true }),
    })
  }
  return () => {
    for (const [key, d] of saved) {
      if (d) Object.defineProperty(host, key, d)
      else delete host[key]
    }
  }
}

export const CONTENT = Object.freeze({
  whale: whaleContent,
  'fox-fight': foxContent,
  'wizard-battle': wizardContent,
  'squibb-hearth': hearthContent,
  jellyfish: jellyfishContent,
  'squibb-patrol': patrolContent,
  'rooftop-stand': standContent,
  'picture-house': pictureHouseContent,
})

/**
 * Attach the placed scenes to a globe world (#moglob). options: globe (geo-frame.js
 * globeFrame, scale world units a metre), groundAt (frame metres x, z -> frame y),
 * ensureGround(lon, lat) (load height tiles), governor, sun, entries.
 * Returns { update(camera), step(dt), stats(), instances, anchorOf(id) }.
 */
export function attachPlaced(world, { globe, groundAt, ensureGround = async () => {}, geoidAt = () => 0, governor = null, sun = [0.77, 0.43, -0.67], entries = PLACED } = {}) {
  const scale = globe.scale
  const states = placedStates(entries)
  const instances = new Map()
  const byId = new Map(entries.map((p) => [p.id, p]))
  const root = new Group()
  root.name = 'Placed scenes'
  world.add('placed', root)
  // Anchor points in frame metres (the y of a ground anchor follows the terrain as its tiles load).
  const anchors = new Map()
  // on: 'water' (the water surface), 'ground' (the terrain), or a number (frame metres: above ODN at the origin).
  const anchorY = (p, x, z) => (typeof p.anchor.on === 'number' ? p.anchor.on : p.anchor.on === 'water' ? globe.seaY(x, z) : groundAt(x, z))
  // on 'alt': alt_m metres above the geoid at lon, lat, as a full point (far from the frame origin the
  // frame's y is not the local up: Stromboli is 1,800 km away, where it leans by 16 degrees).
  const h0 = globe.frame.origin.h ?? 0
  const anchorAt = (p) => {
    if (p.anchor.on === 'alt') return globe.point(p.anchor.lon, p.anchor.lat, p.anchor.alt_m + geoidAt(p.anchor.lon, p.anchor.lat) - h0)
    const [x, , z] = globe.point(p.anchor.lon, p.anchor.lat, 0)
    return [x, anchorY(p, x, z), z]
  }
  for (const p of entries) anchors.set(p.id, anchorAt(p))
  const sizes = new Map()
  const pool = governor?.pool('placed', {
    kind: 'geometry',
    idle: () =>
      states.idle().map((r) => ({
        bytes: sizes.get(r.id) ?? 0,
        age: 2,
        distance: r.distance,
        visible: false,
        free() {
          const b = sizes.get(r.id) ?? 0
          drop(r.id)
          states.freed(r.id)
          return b
        },
      })),
    stats: () => ({ scenes: states.stats() }),
    // Vertices kept back for the scenes near the person (loading, shown or waiting for room), so that the streamed
    // tiles, which refine until the vertex cap, leave room: without it a scene waited 'deferred' for ever at a
    // full cap (the fox fight in Ken Wood, Squibb's home at Stromboli, browser check 2026-12-15).
    reserve: () => states.stats().reduce((n, r) => n + (r.state === 'away' || r.state === 'kept' ? 0 : (VERTS[byId.get(r.id)?.content] ?? 5e5)), 0),
  })
  // A scene's typical vertices (measured: whale 170,000, fox fight 724,000; the field scenes draw proxies only).
  const VERTS = { whale: 2e5, 'fox-fight': 8e5, 'wizard-battle': 4e5, 'squibb-hearth': 1e5, jellyfish: 2e4, 'squibb-patrol': 5e4, 'rooftop-stand': 1e5, 'picture-house': 8e3 }
  // A scene's typical size, before it is built (bytes): measured once loaded, kept for the next room() test.
  const ESTIMATE = { whale: 6e6, 'fox-fight': 12e6, 'wizard-battle': 6e6, 'squibb-hearth': 4e6, jellyfish: 2e6, 'squibb-patrol': 3e6, 'rooftop-stand': 4e6, 'picture-house': 32e4 }
  const report = () => pool?.report({ bytes: [...sizes.values()].reduce((a, b) => a + b, 0) })

  /** The content's axes at its anchor (frame directions): +x at heading_deg, up the ellipsoid normal, +z. */
  function axes(p) {
    const t = globe.tangentAt(p.anchor.lon, p.anchor.lat)
    const h = (p.anchor.heading_deg ?? 0) * (Math.PI / 180)
    const E = new Vector3(...t.east),
      N = new Vector3(...t.north),
      U = new Vector3(...t.up)
    const X = E.clone().multiplyScalar(Math.sin(h)).addScaledVector(N, Math.cos(h)).normalize()
    return { X, U, Z: new Vector3().crossVectors(X, U).normalize() }
  }
  /** The terrain under a content point (x, z in content metres), as a height above the anchor (metres). */
  function groundLocal(p, x, z) {
    const a = anchors.get(p.id)
    const { X, Z } = axes(p)
    const fx = a[0] + X.x * x + Z.x * z,
      fz = a[2] + X.z * x + Z.z * z
    const g = groundAt(fx, fz)
    return Number.isFinite(g) ? g - a[1] : 0
  }
  /** The anchor matrix (world units): content +x at heading_deg, y up the ellipsoid normal, scale. */
  const basis = new Matrix4()
  function place(p, group) {
    group.matrixAutoUpdate = false
    // Content authored in the Docklands frame itself (world units, as the London world draws it): no transform.
    if (p.anchor.frame === 'docklands') {
      group.matrix.identity()
      group.matrixWorldNeedsUpdate = true
      return
    }
    const [x, y, z] = anchors.get(p.id)
    const { X, U, Z } = axes(p)
    const s = scale * (p.anchor.scale ?? 1)
    basis.makeBasis(X.multiplyScalar(s), U.clone().multiplyScalar(s), Z.multiplyScalar(s))
    basis.setPosition(x * scale, y * scale, z * scale)
    group.matrix.copy(basis)
    group.matrixWorldNeedsUpdate = true
  }

  async function load(id) {
    const p = byId.get(id)
    const group = new Group()
    group.name = 'Placed · ' + p.name
    try {
      if (p.anchor.on === 'ground') {
        await ensureGround(p.anchor.lon, p.anchor.lat)
        const a = anchors.get(id)
        a[1] = anchorY(p, a[0], a[2])
      }
      if (states.get(id).state !== 'loading') return
      place(p, group)
      const sub = subWorld(world, group)
      const t0 = performance.now()
      const hooks =
        CONTENT[p.content](sub, {
          sun,
          host: world,
          scale: scale * (p.anchor.scale ?? 1),
          frameCamera: (inner) => frameCamera(group, inner),
          // scene metres -> the page's frame (a character's position for the page's tools)
          toPage: (p) => {
            if (!p) return null
            group.updateWorldMatrix(true, false)
            return new Vector3().fromArray(p).applyMatrix4(group.matrixWorld).toArray()
          },
          request: (event) => states.request(id, event),
          ground: p.anchor.on === 'ground' ? (x, z) => groundLocal(p, x, z) : null,
          entry: p,
          // the memory governor's device tier (desktop, ios-phone, quest ...): a scene's level of detail
          tier: governor?.tier ?? 'desktop',
        }) ?? {}
      root.add(group)
      sizes.set(id, geometryBytes(group))
      report()
      instances.set(id, { p, group, sub, hooks, buildMs: Math.round(performance.now() - t0), groundY: anchors.get(id)[1] })
      const s = states.loaded(id)
      group.visible = s === 'active'
      hooks.visible?.(group.visible)
      world.revision++
      // A still view may not stream again: take the weight and the due events now.
      if (lastCamera) update(lastCamera)
    } catch (error) {
      console.warn('placed: ' + id + ' failed', error)
      states.failed(id)
    }
  }
  function drop(id) {
    const inst = instances.get(id)
    if (!inst) return
    if (focused === inst) setFocus(null)
    inst.hooks.visible?.(false)
    inst.sub.dispose()
    instances.delete(id)
    sizes.delete(id)
    report()
  }

  // The local look: the fog tints towards the scene's look by the nearest active scene's weight.
  // The base colour is taken whenever no scene weighs in (a look change by set_time or Night is kept).
  let baseFog = null,
    fogOf = null
  const tint = new Color()
  function ambience() {
    const fog = world.scene.fog
    if (!fog?.color) return
    let w = 0,
      look = null
    for (const r of states.records.values())
      if (r.weight > w) {
        w = r.weight
        look = r.entry.look
      }
    if (fog !== fogOf || w === 0) {
      if (w === 0 && baseFog && fog === fogOf) fog.color.copy(baseFog)
      baseFog = fog.color.clone()
      fogOf = fog
      if (w === 0) return
    }
    fog.color.copy(baseFog).lerp(tint.set(look.fog), w * (look.strength ?? 1))
  }

  const eye = new Vector3()
  const distances = new Map()
  let groundTick = 0,
    lastCamera = null
  function update(camera) {
    lastCamera = camera
    eye.copy(camera.position).multiplyScalar(1 / scale)
    // A scene on another body (Earth or Earth -1, placed-scenes.js body, bodies) is infinitely far: it frees.
    const body = world.body ?? 'earth'
    for (const [id, a] of anchors)
      distances.set(id, placedOn(byId.get(id), body) ? Math.hypot(eye.x - a[0], eye.y - a[1], eye.z - a[2]) : Infinity)
    const now = world.sunInstant ?? Date.now()
    // A resident simulation keeps the same local content and event sources
    // when an observer leaves. UI focus still belongs to the actual camera.
    const resident = world.simulationEye
    const interest = resident ? new Map() : distances
    if (resident) for (const [id, a] of anchors)
      interest.set(id, placedOn(byId.get(id), body)
        ? Math.hypot(resident[0] - a[0], resident[1] - a[1], resident[2] - a[2]) : Infinity)
    const actions = states.update(interest, {
      // The page's story variables (story-vars.js: set_story_var, vars= in a link, a FINK story through fink-world.js).
      vars: world.storyVars ?? storyVars.map,
      // Event hours are local mean solar time at the scene.
      hour: (p) => solarHour(now, p.anchor.lon),
      room: (p) => !pool || pool.room(ESTIMATE[p.content] ?? 8e6),
    })
    for (const a of actions) {
      const inst = instances.get(a.id)
      if (a.type === 'load') load(a.id)
      else if (a.type === 'free') drop(a.id)
      else if (a.type === 'show' && inst) {
        inst.group.visible = true
        inst.hooks.visible?.(true)
      } else if (a.type === 'hide' && inst) {
        inst.group.visible = false
        inst.hooks.visible?.(false)
      }
      else if (a.type === 'event' && inst) {
        inst.hooks.trigger?.(a.event)
        tellEvent(a.id, a.event)
      }
      if (a.type !== 'event') world.revision++
    }
    // A ground anchor follows the terrain as finer height tiles arrive (twice a second).
    if (++groundTick % 30 === 0)
      for (const inst of instances.values()) {
        if (inst.p.anchor.on !== 'ground') continue
        const a = anchors.get(inst.p.id)
        const y = anchorY(inst.p, a[0], a[2])
        if (Math.abs(y - a[1]) > 0.02) {
          a[1] = y
          inst.groundY = y
          place(inst.p, inst.group)
        }
      }
    // Focus: the shown scene the person is in (within its focus_m), nearest first. Its handles are the page's.
    let next = null
    if (root.visible)
      for (const inst of instances.values()) {
        const r = states.get(inst.p.id)
        if (r.state !== 'active' || !(inst.p.focus_m > 0) || distances.get(inst.p.id) > inst.p.focus_m * (focused === inst ? 1.25 : 1)) continue
        if (!next || distances.get(inst.p.id) < distances.get(next.p.id)) next = inst
      }
    if (next !== focused) setFocus(next)
    ambience()
  }
  let focused = null,
    unlend = null
  const focusListeners = new Set()
  // Events that fired (a breach, a bout): the FINK world adapter (fink-world.js) writes them to the story.
  // The last events are kept, so a listener that comes late (the adapter waits for its SDK) hears them too.
  const eventListeners = new Set()
  const fired = []
  function tellEvent(id, event) {
    fired.push({ id, event })
    if (fired.length > 20) fired.shift()
    for (const f of eventListeners)
      try {
        f({ id, event })
      } catch (error) {
        console.warn('placed: event listener', error)
      }
  }
  function setFocus(inst) {
    unlend?.()
    unlend = null
    focused = inst
    if (inst?.hooks.lend) unlend = lend(world, inst.hooks.lend)
    world.revision++
    for (const f of focusListeners)
      try {
        f(inst ? { id: inst.p.id, name: inst.p.name, place: inst.p.place, sub: inst.sub } : null)
      } catch (error) {
        console.warn('placed: focus listener', error)
      }
  }
  function step(dt) {
    if (!root.visible) return
    for (const inst of instances.values()) if (inst.group.visible) inst.sub.step(dt)
  }
  world.animate((_, dt) => step(dt))
  // A gate opened or shut (set_story_var, a link's vars=): act at once, even on a still view.
  const unwatch = storyVars.on(() => lastCamera && update(lastCamera))
  // Measurement only (bench ?benchab=placed, ab-toggles.js): A draws no placed scene, B as the page does.
  const untoggle = registerToggle('placed', {
    about: 'Placed scenes drawn and stepped (A: none drawn, B: as the page does)',
    get: () => root.visible,
    set(on) {
      root.visible = !!on
      for (const inst of instances.values()) inst.hooks.visible?.(!!on && inst.group.visible)
      world.revision++
    },
  })
  world.cleanup(() => {
    focusListeners.clear()
    eventListeners.clear()
    unwatch()
    untoggle()
    for (const id of [...instances.keys()]) drop(id)
    pool?.dispose()
  })
  return {
    update,
    step,
    states,
    instances,
    entries,
    /** Frame metres of a scene's anchor. */
    anchorOf: (id) => anchors.get(id)?.slice() ?? null,
    /** Ask for an event of a scene (a link's event=): it fires when the scene shows. false: unknown. */
    request: (id, event) => {
      const ok = states.request(id, event)
      if (ok && lastCamera) update(lastCamera)
      return ok
    },
    /** The scenes shown or loading now (gate open), with their distance from the eye (metres): [{ entry, distance }]. */
    shown: () => [...states.records.values()].filter((r) => r.state === 'active' || r.state === 'loading').map((r) => ({ entry: r.entry, distance: r.distance })),
    /** Where the eye was at the last update: { lon, lat, h } on the globe (Earth's lon; h above the ellipsoid), or null. */
    eye: () => (lastCamera ? globe.geodetic([eye.x, eye.y, eye.z]) : null),
    /** The scene the person is in ({ id, sub }) or null; onFocus(fn) is told of each change (returns the undo). */
    focus: () => (focused ? { id: focused.p.id, name: focused.p.name, place: focused.p.place, sub: focused.sub } : null),
    onFocus(fn) {
      focusListeners.add(fn)
      return () => focusListeners.delete(fn)
    },
    /** onEvent(fn): fn({ id, event }) for the last events fired, then after each event (returns the undo). */
    onEvent(fn) {
      for (const e of fired.slice()) fn(e)
      eventListeners.add(fn)
      return () => eventListeners.delete(fn)
    },
    /** A shown scene's own controls ({ name: about }) and state, or null (the rooftop stand: webmcp control_scene). */
    controls(id) {
      const inst = instances.get(id)
      return inst?.hooks.controls ? { controls: inst.hooks.controls, now: inst.hooks.sense?.() ?? null } : null
    },
    /** Set a scene's controls (its hooks.control); null when it is not loaded. */
    control(id, args) {
      const inst = instances.get(id)
      return inst?.hooks.control ? inst.hooks.control(args) : null
    },
    /** The focused scene's state as events (a fox matchup), for get_view's share_url. */
    shareEvents: () => (focused?.hooks.share?.() ?? []).map((event) => ({ id: focused.p.id, event })),
    stats() {
      return states.stats().map((s) => {
        const inst = instances.get(s.id)
        return { ...s, bytes: sizes.get(s.id) ?? 0, build_ms: inst?.buildMs ?? null, ...(inst?.hooks.sense ? { now: inst.hooks.sense() } : {}) }
      })
    },
  }
}
