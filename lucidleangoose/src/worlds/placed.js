// Placed scenes in #moglob: content set at a real place on the globe and
// streamed in as the person comes near, with no scene load. The registry and
// the state machine are engine/placed-scenes.js (no DOM); this file gives each
// scene its anchor transform on the globe frame, a small world of its own for
// the content's builder (add, animate, cleanup, inside the anchor), a governor
// pool, the local ambience blend and the event hooks.
// Design: docs/multiverse-20261215.md, section 0a.
import { Color, Group, Matrix4, Vector3 } from 'three'
import { PLACED, placedStates, solarHour } from '../engine/placed-scenes.js'
import { geometryBytes } from '../engine/governor.js'
import { registerToggle } from '../engine/ab-toggles.js'
import { createWhale } from './whale.js'
import { createWhaleRun } from './whale-run.js'
import { createWhalePlume } from './whale-plume.js'
import { createSpray } from './spray.js'
import { sparring } from './sparring.js'

/**
 * A world inside an anchor group: what a world builder calls (add, animate,
 * cleanup, scene, revision, character), kept apart so that the scene can be
 * freed. Objects and layers are its own; the clock starts at activation.
 */
function subWorld(host, anchor) {
  const objects = new Map()
  const systems = []
  const cleanups = []
  const sub = {
    scene: anchor,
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
      objects.clear()
      systems.length = 0
      anchor.removeFromParent()
      anchor.clear()
      host.revision++
    },
  }
  return sub
}

// ---- content builders: (sub, ctx) -> { trigger?(event), sense?() }. Content in its own metres, y up.

/** The humpback of Whale Sound: its model, its 66 s circuit, spray and blow, on the dock's water. */
function whaleContent(sub, { sun }) {
  const whale = sub.add('whale', createWhale({ sun }))
  const spray = sub.add('spray', createSpray(whale))
  const plume = createWhalePlume()
  const run = createWhaleRun(whale)
  const burst = spray.children.slice()
  spray.add(plume)
  sub.animate((t, dt) => {
    run.update(t, dt)
    const airborne = run.phase < 3.4
    for (const o of burst) o.visible = airborne
    if (airborne) spray.update(run.phase)
    if (run.blow && run.plumeAge < 3.5) plume.update(run.plumeAge, run.blow.origin, run.blow.velocity)
    else plume.visible = false
  })
  return {
    trigger(event) {
      if (event === 'breach') run.seek('breach', sub.time)
    },
    sense: () => ({
      state: run.label,
      phase_s: Math.round(run.phase * 100) / 100,
      height_m: Math.round(whale.position.y * 100) / 100,
      next: run.next?.name ?? null,
    }),
  }
}

/** Rivals: the two foxes, their contact solver and the glade, without the painted backdrop. */
function foxContent(sub) {
  sparring(sub, new Map(), null, 'wild', { backdrop: false })
  const arena = sub.sparring
  return {
    trigger(event) {
      if (event === 'bout') arena.setMatch('wild')
    },
    sense: () => ({ state: arena.sim.label, distance_m: Math.round(arena.actors[0].actor.position.distanceTo(arena.actors[1].actor.position) * 100) / 100 }),
  }
}

export const CONTENT = Object.freeze({ whale: whaleContent, 'fox-fight': foxContent })

/**
 * Attach the placed scenes to a globe world (#moglob). options: globe (geo-frame.js
 * globeFrame, scale world units a metre), groundAt (frame metres x, z -> frame y),
 * ensureGround(lon, lat) (load height tiles), governor, sun, entries.
 * Returns { update(camera), step(dt), stats(), instances, anchorOf(id) }.
 */
export function attachPlaced(world, { globe, groundAt, ensureGround = async () => {}, governor = null, sun = [0.77, 0.43, -0.67], entries = PLACED } = {}) {
  const scale = globe.scale
  const states = placedStates(entries)
  const instances = new Map()
  const byId = new Map(entries.map((p) => [p.id, p]))
  const root = new Group()
  root.name = 'Placed scenes'
  world.add('placed', root)
  // Anchor points in frame metres (the y of a ground anchor follows the terrain as its tiles load).
  const anchors = new Map()
  const anchorY = (p, x, z) => (p.anchor.on === 'water' ? globe.seaY(x, z) : groundAt(x, z))
  for (const p of entries) {
    const [x, , z] = globe.point(p.anchor.lon, p.anchor.lat, 0)
    anchors.set(p.id, [x, anchorY(p, x, z), z])
  }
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
  })
  // A scene's typical size, before it is built (bytes): measured once loaded, kept for the next room() test.
  const ESTIMATE = { whale: 6e6, 'fox-fight': 12e6 }
  const report = () => pool?.report({ bytes: [...sizes.values()].reduce((a, b) => a + b, 0) })

  /** The anchor matrix (world units): content +x at heading_deg, y up the ellipsoid normal, scale. */
  const basis = new Matrix4()
  function place(p, group) {
    const [x, y, z] = anchors.get(p.id)
    const t = globe.tangentAt(p.anchor.lon, p.anchor.lat)
    const h = p.anchor.heading_deg * (Math.PI / 180)
    const E = new Vector3(...t.east),
      N = new Vector3(...t.north),
      U = new Vector3(...t.up)
    const X = E.clone().multiplyScalar(Math.sin(h)).addScaledVector(N, Math.cos(h)).normalize()
    const Z = new Vector3().crossVectors(X, U).normalize()
    const s = scale * (p.anchor.scale ?? 1)
    basis.makeBasis(X.multiplyScalar(s), U.clone().multiplyScalar(s), Z.multiplyScalar(s))
    basis.setPosition(x * scale, y * scale, z * scale)
    group.matrixAutoUpdate = false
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
      const hooks = CONTENT[p.content](sub, { sun }) ?? {}
      root.add(group)
      sizes.set(id, geometryBytes(group))
      report()
      instances.set(id, { p, group, sub, hooks, buildMs: Math.round(performance.now() - t0), groundY: anchors.get(id)[1] })
      const s = states.loaded(id)
      group.visible = s === 'active'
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
    for (const [id, a] of anchors) distances.set(id, Math.hypot(eye.x - a[0], eye.y - a[1], eye.z - a[2]))
    const now = world.sunInstant ?? Date.now()
    const actions = states.update(distances, {
      vars: world.storyVars ?? {},
      // Event hours are local mean solar time at the scene.
      hour: (p) => solarHour(now, p.anchor.lon),
      room: (p) => !pool || pool.room(ESTIMATE[p.content] ?? 8e6),
    })
    for (const a of actions) {
      const inst = instances.get(a.id)
      if (a.type === 'load') load(a.id)
      else if (a.type === 'free') drop(a.id)
      else if (a.type === 'show' && inst) inst.group.visible = true
      else if (a.type === 'hide' && inst) inst.group.visible = false
      else if (a.type === 'event' && inst) inst.hooks.trigger?.(a.event)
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
    ambience()
  }
  function step(dt) {
    if (!root.visible) return
    for (const inst of instances.values()) if (inst.group.visible) inst.sub.step(dt)
  }
  world.animate((_, dt) => step(dt))
  // Measurement only (bench ?benchab=placed, ab-toggles.js): A draws no placed scene, B as the page does.
  const untoggle = registerToggle('placed', {
    about: 'Placed scenes drawn and stepped (A: none drawn, B: as the page does)',
    get: () => root.visible,
    set(on) {
      root.visible = !!on
      world.revision++
    },
  })
  world.cleanup(() => {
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
    stats() {
      return states.stats().map((s) => {
        const inst = instances.get(s.id)
        return { ...s, bytes: sizes.get(s.id) ?? 0, build_ms: inst?.buildMs ?? null, ...(inst?.hooks.sense ? { now: inst.hooks.sense() } : {}) }
      })
    },
  }
}
