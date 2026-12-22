// The person's camera navigation in every world: touch, mouse, trackpad and
// keys. One finger orbits about the pivot, two fingers pan (the grabbed point
// stays under them), pinch zooms toward the point between the fingers, twist
// turns, a tap sets the pivot to the picked 3D point, a double tap flies
// there, a long press shows what is there. Inertia with damping; any new
// input stops it; reduced motion: none, and no flight.
// OrbitControls stays the holder of camera, target and limits (other modules
// read controls.target); its own input is disconnected here.
// Only the person's camera moves (player.camera); agent cameras are not
// touched; nothing happens in XR (player.immersive) or in the Drift City
// expedition (its own input). Following a character, a drag orbits the
// character; pan, tap pivot and double tap are not used.
// Sticks (the foafos host's, or a gamepad's) and held keys move continuously, with limited acceleration
// (engine/nav-drive.js); not in XR, where the headset's sticks have their own path (engine/world-xr.js).
// Gesture table, pivot rules and reasons: docs/navigation-20261215.md.
// Geometry: src/engine/nav-math.js (tests/navigation.test.js).
import { BackSide, Mesh, Raycaster, Vector3 } from 'three'
import { personFollows } from './engine/cameras.js'
import { fieldTargets, pickFields, pickOwner } from './engine/field-pick.js'
import { DRIVE, createDrive, groundAxes, groundSpeed, sticksOfPad, travel, wantFrom } from './engine/nav-drive.js'
import {
  NAV,
  angleDiff,
  clamp,
  copyPose,
  decayStep,
  guarded,
  lift,
  orbitAbout,
  panPlane,
  polarOf,
  panSphere,
  project,
  releaseVelocity,
  screenRay,
  trimVelocity,
  twistAbout,
  twoOf,
  wheelKind,
  zoomAbout,
} from './engine/nav-math.js'
import './navigation.css'

const HELP = [
  ['One finger drag', 'Turn around the pivot'],
  ['Two finger drag', 'Move over the ground'],
  ['Pinch', 'Zoom toward your fingers'],
  ['Two finger twist', 'Turn the heading'],
  ['Tap', 'Set the pivot'],
  ['Double tap', 'Fly to the point'],
  ['Long press', 'What is here'],
  ['Mouse', 'Left drag turns, right or Shift drag moves, wheel zooms to the cursor'],
  ['Trackpad', 'Pinch zooms, two finger scroll moves'],
  ['Keys (click the view or Tab to it)', 'Arrows or W A S D move, Q and E turn, + and - zoom, Escape leaves; hold to keep moving'],
  ['A gamepad', 'Left stick: forward, back and sideways; right stick: turn, and in or out'],
]

/**
 * opts: unitsPerMetre() world units in a metre (0.1 in Docklands and Moglob),
 * worldId() the open world's id, tools() the world tools (features_at),
 * geo(id) true for a world with map data (features_at answers there).
 */
export function installNavigation(player, opts = {}) {
  const canvas = player.canvas
  const camera = player.camera
  const controls = player.controls
  const unitsPerMetre = opts.unitsPerMetre ?? (() => 1)
  const worldId = opts.worldId ?? (() => null)
  const toolsOf = opts.tools ?? (() => null)
  const geo = opts.geo ?? (() => false)
  // buttons on the long-press card for what was hit: [{ label, title, run }] (the anatomy panel's Anatomy)
  const cardActions = opts.cardActions ?? (() => [])
  // a tap on something the world follows when it is tapped (a fox or Crumble in the fox encounter): true if taken
  const tapFollow = opts.tapFollow ?? (() => false)
  // the name of a picked character (the anatomy panel's provider name), or null
  const cardName = opts.cardName ?? (() => null)
  // more lines on the long-press card for what was hit: [{ text, mirror }] (the gateway Parkie's plate, gateway-ui.js)
  const cardLines = opts.cardLines ?? (() => [])
  // the person took the camera with a stick or a held key: an agent's glide stops (main.js: stop_flight)
  const interrupt = opts.interrupt ?? (() => {})
  const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // OrbitControls: no input of its own any more (keeps target, limits, autoRotate).
  controls.disconnect()
  canvas.style.touchAction = 'none'
  canvas.tabIndex = 0
  canvas.setAttribute(
    'aria-label',
    'Interactive 3D world. Drag to turn around the pivot, two fingers to move, pinch to zoom, tap to set the pivot, ' +
      'long press to see what is there. Keys: arrows or W A S D move, Q and E turn, plus and minus zoom.',
  )

  // ---------- page elements: the pivot ring, the long-press card, the first-time hint
  const ring = document.createElement('div')
  ring.className = 'nav-pivot'
  ring.setAttribute('aria-hidden', 'true')
  const card = document.createElement('div')
  card.className = 'nav-card'
  card.setAttribute('role', 'status')
  card.hidden = true
  document.body.append(ring, card)

  // ---------- state
  const ptrs = new Map() // pointerId -> { x, y, x0, y0, t0, alt, type }
  let g = null // the gesture: { mode, ... }
  let pivot = null // { point, world } set by a tap
  let motion = null // inertia or flight
  let lastTap = null
  let holdMs = NAV.HOLD_MS // a test hook may lengthen it (a slow headless page)
  let holdTimer = 0
  let pressed = null // { hit, t }: a field under the finger when a touch began (fieldAt)
  let ringTimer = 0
  let wheel = { kind: null, t: -1e9, P: null }
  let keyPick = { t: -1e9, hit: null }
  const stats = { drives: 0, orbits: 0, pans: 0, zooms: 0, twists: 0, taps: 0, flights: 0, holds: 0, inertia: 0, picks: 0, pickMs: 0, fieldMs: 0, fieldMarched: 0, holdFieldMs: 0 }

  const world = () => player.world
  const pose = () => ({ eye: camera.position, target: controls.target })
  const size = () => ({ w: canvas.clientWidth || 1, h: canvas.clientHeight || 1 })
  const local = (e) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const following = () => !!personFollows(player)
  function active() {
    const w = world()
    return !!w && !w.expedition && !player.immersive && !player.suspended && !!player.view
  }
  const k = () => (geo(worldId()) ? unitsPerMetre() : 1)

  // ---------- the ground, up and limits
  const globe = () => world()?.globe ?? null
  // An object viewer (an imported model, a free view with no globe): orbit the target, no ground limit.
  const objectView = () => !!player.view?.free && !globe()
  function upAt(P) {
    const G = globe()
    if (G && P) {
      const s = G.scale
      return new Vector3().fromArray(G.upAt([P.x / s, P.y / s, P.z / s]))
    }
    return camera.up.clone().normalize()
  }
  function centreOf(P) {
    const G = globe()
    const s = G.scale
    const o = G.osculating([P.x / s, P.y / s, P.z / s])
    return new Vector3().fromArray(o.centre).multiplyScalar(s)
  }
  function groundY(x, z) {
    const w = world()
    if (w.groundAt) return w.groundAt(x, z)
    return player.view.ground ?? 0.4
  }
  function nearOrigin(p) {
    return Math.hypot(p.x, p.z) < 30000 * k()
  }
  const clearance = () => (geo(worldId()) ? 1.5 * unitsPerMetre() : Math.max(camera.near * 2, 0.02))
  // The eye's height over the ground minus the clearance (>= 0 is allowed).
  function clearOf(e) {
    if (objectView()) return Infinity
    const G = globe()
    if (G && !(world().groundAt && nearOrigin(e))) {
      const s = G.scale
      const h = G.tangent([e.x / s, e.y / s, e.z / s]).h - (G.frame.origin.h ?? 0)
      return h * s - clearance()
    }
    return e.y - groundY(e.x, e.z) - clearance()
  }
  const limits = () => ({ minPolar: controls.minPolarAngle, maxPolar: controls.maxPolarAngle, right: camRight() })
  function camRight() {
    camera.updateMatrixWorld()
    return new Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
  }
  const zoomLimits = () => ({
    minRange: Math.max(camera.near * 3, controls.minDistance * 0.2, geo(worldId()) ? 2 * unitsPerMetre() : 0),
    minDist: controls.minDistance,
    maxDist: controls.maxDistance,
  })

  function commit() {
    controls.update()
    player.stillFrame = null
    // a count of the person's camera moves, kept on the controls (the holder of the person's pose): a scene's camera
    // that framed a view lets go once it changes (cameras.js followRig: it never takes the camera back)
    controls.personMoves = (controls.personMoves ?? 0) + 1
  }

  // ---------- picking: a CPU ray against the visible meshes and the ground (docs: why not the depth buffer)
  const caster = new Raycaster()
  // Picks at the start of a drag, pinch or wheel skip meshes with their own (sphere-traced) raycast: a tap does not.
  const FAST = Object.freeze({ traced: false })
  function groundHit(ray) {
    const w = world()
    const far = camera.far
    let best = null
    const G = globe()
    if (G) {
      // the body's sea-level sphere under the eye's target
      const s = G.scale
      const t = controls.target
      const o = G.osculating([t.x / s, t.y / s, t.z / s])
      const C = new Vector3().fromArray(o.centre).multiplyScalar(s)
      const R = o.radius * s
      const oc = ray.origin.clone().sub(C)
      const b = oc.dot(ray.direction),
        c = oc.lengthSq() - R * R,
        h = b * b - c
      if (h >= 0) {
        const d = -b - Math.sqrt(h)
        if (d > 0) best = { distance: d, kind: 'globe' }
      }
    }
    if (w.groundAt && (!G || nearOrigin(ray.origin))) {
      // march along the ray over the ground (as Moglob's groundRange), then bisect the last step
      const minStep = 0.5 * k()
      let s = Math.max(camera.near, minStep),
        prev = 0
      const lim = Math.min(far, best ? best.distance : far, 40000 * k())
      const p = new Vector3()
      while (s <= lim) {
        p.copy(ray.origin).addScaledVector(ray.direction, s)
        if (p.y <= w.groundAt(p.x, p.z)) {
          let lo = prev,
            hi = s
          for (let i = 0; i < 20; i++) {
            const m = (lo + hi) / 2
            p.copy(ray.origin).addScaledVector(ray.direction, m)
            if (p.y <= w.groundAt(p.x, p.z)) hi = m
            else lo = m
          }
          best = { distance: hi, kind: 'ground' }
          break
        }
        prev = s
        s += Math.max(minStep, s * 0.01)
      }
    } else if (!G) {
      if (objectView()) {
        // an object viewer: the plane through the target, facing the eye
        const n = camera.position.clone().sub(controls.target).normalize()
        const t = controls.target.clone().sub(ray.origin).dot(n) / ray.direction.dot(n)
        if (t > 0) best = { distance: t, kind: 'plane' }
      } else {
        const y0 = groundY(0, 0)
        if (ray.direction.y < -1e-9) {
          const t = (y0 - ray.origin.y) / ray.direction.y
          if (t > 0 && t < far) best = { distance: t, kind: 'ground' }
        }
      }
    }
    return best
  }
  // traced: also meshes with their own raycast (SDF sphere tracing, slow on a CPU)
  function meshHit(ray, far, traced = true) {
    const w = world()
    caster.ray.copy(ray)
    caster.near = camera.near
    caster.far = far
    const hits = []
    w.scene.traverseVisible((o) => {
      if (!o.isMesh || o.splatCount != null || o.userData?.noPick) return
      if (!traced && o.raycast !== Mesh.prototype.raycast) return
      const m = Array.isArray(o.material) ? o.material[0] : o.material
      if (m && (m.side === BackSide || m.depthWrite === false || m.visible === false)) return
      try {
        o.raycast(caster, hits)
      } catch {
        /* a custom mesh without a usable geometry */
      }
    })
    let best = null
    for (const h of hits) if (h.distance <= far && (!best || h.distance < best.distance)) best = h
    return best
  }
  // The first CPU march of a field compiles its code (10 ms and more on a desktop, past a press's budget): march
  // a ray through each new field's middle while the page is idle, for 20 s after a world opens.
  const warmed = new WeakSet()
  function warmFields(until = performance.now() + 20000) {
    const later = (fn) => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1000))
    later(() => {
      if (!active() || !world()?.scene) return
      for (const t of fieldTargets(world().scene, camera)) {
        if (warmed.has(t.program)) continue
        warmed.add(t.program)
        const at = new Vector3().setFromMatrixPosition(t.matrix)
        const ray = { origin: camera.position.clone(), direction: at.sub(camera.position).normalize() }
        pickFields([t], ray, { far: camera.far, budgetMs: 50 })
      }
      if (performance.now() < until) setTimeout(() => warmFields(until), 2000)
    })
  }
  // A field hit is seen when it is nearer than the other hit, or in water under the flat ground plane
  const inFront = (f, hit) => !hit || f.distance < hit.distance || (f.water && hit.kind !== 'mesh')
  // The fields the GPU draws on a ray, nearer than far: { distance, kind: 'field', object, owner, instance } or null
  const fieldCost = {}
  function fieldHit(ray, far, px = 2) {
    const t1 = performance.now()
    // the tolerance: px pixels at the hit's distance
    const pixel = (px * ((camera.fov ?? 60) * Math.PI)) / 180 / size().h
    const f = pickFields(fieldTargets(world().scene, camera), ray, { near: camera.near, far, pixel, budgetMs: 10, stats: fieldCost })
    stats.fieldMs = Math.round((performance.now() - t1) * 100) / 100
    stats.holdFieldMs += stats.fieldMs
    stats.fieldMarched = fieldCost.marched
    return f ? { distance: f.distance, kind: 'field', object: f.object, owner: pickOwner(f.object), instance: f.instance, water: f.water } : null
  }
  /** The 3D point under canvas pixel (x, y): { point, distance, kind, object } or null. */
  function pickAt(x, y, { meshes = true, traced = true } = {}) {
    if (!active()) return null
    const t0 = performance.now()
    const { w, h } = size()
    const ray = screenRay(camera, x, y, w, h)
    const ground = groundHit(ray)
    let best = ground ? { ...ground, object: null } : null
    if (meshes) {
      const m = meshHit(ray, ground ? ground.distance : camera.far, traced)
      if (m && (!best || m.distance < best.distance)) best = { distance: m.distance, kind: 'mesh', object: m.object, owner: pickOwner(m.object) }
    }
    // the fields the GPU draws (characters, cars, Parkie units): their posed shape on the CPU (engine/field-pick.js)
    if (meshes && traced) {
      // past the ground plane too (a jellyfish under the water's flat surface), then the ground cuts all but fields
      // in water
      const f = fieldHit(ray, best?.kind === 'mesh' ? best.distance : camera.far)
      if (f && inFront(f, best)) best = f
    }
    stats.picks++
    stats.pickMs = Math.round((performance.now() - t0) * 10) / 10
    if (!best) return null
    best.point = ray.origin.clone().addScaledVector(ray.direction, best.distance)
    best.ray = ray
    return best
  }

  // ---------- the pivot ring
  function showRing(P, pulse = false) {
    const { w, h } = size()
    const p = project(camera, P, w, h)
    if (!p.onScreen) return hideRing()
    const r = canvas.getBoundingClientRect()
    ring.style.transform = 'translate(' + (r.left + p.x) + 'px,' + (r.top + p.y) + 'px)'
    ring.classList.add('on')
    clearTimeout(ringTimer)
    if (pulse) {
      ring.classList.remove('pulse')
      void ring.offsetWidth
      ring.classList.add('pulse')
      ringTimer = setTimeout(hideRing, 700)
    }
  }
  function hideRing() {
    clearTimeout(ringTimer)
    ring.classList.remove('on', 'pulse')
  }

  // ---------- which point an orbit turns about
  function orbitPivot() {
    if (following()) return controls.target.clone()
    const { w, h } = size()
    if (pivot && pivot.world === world() && project(camera, pivot.point, w, h).onScreen) return pivot.point.clone()
    if (objectView()) return controls.target.clone()
    // the point under the screen centre when it is nearer than the target (Moglob's repivot)
    const c = pickAt(w / 2, h / 2, FAST)
    const d = camera.position.distanceTo(controls.target)
    if (c && c.distance < d) return c.point
    return controls.target.clone()
  }

  // ---------- moves (each records a sample for inertia)
  let evT = null // the time of the pointer event being handled (its timeStamp)
  function sample(s) {
    if (!g) return
    s.t = evT ?? performance.now()
    g.samples.push(s)
    if (g.samples.length > 40) g.samples.shift()
  }
  // OrbitControls clamps the polar angle of eye - target about camera.up (on a globe: the normal under the
  // target, not under the pivot). The pitch stops where that clamp would act, so the pivot holds.
  function polarMargin(e) {
    const t = controls.target
    const d = e.distanceTo(t)
    const phi = polarOf({ eye: e, target: t }, camera.up)
    return Math.min(phi - controls.minPolarAngle, controls.maxPolarAngle - phi) * Math.max(d, 1e-9)
  }
  const pitchOk = (e) => Math.min(clearOf(e), polarMargin(e))
  /** Orbit about P: the yaw, then the pitch, each as far as the ground and the polar limits allow. Returns the pitch made. */
  function orbitMove(p, P, yaw, pitch) {
    const up = upAt(P)
    const flat = !globe()
    const lim = flat ? limits() : { right: camRight() }
    if (yaw) guarded(p, (q, f) => orbitAbout(q, P, up, yaw * f, 0, lim), clearOf)
    let made = 0
    if (pitch) {
      const before = polarOf(p, camera.up)
      guarded(p, (q, f) => orbitAbout(q, P, up, 0, pitch * f, lim), pitchOk)
      made = before - polarOf(p, camera.up)
    }
    return made
  }
  function orbit(P, yaw, pitch) {
    const applied = orbitMove(pose(), P, yaw, pitch)
    commit()
    stats.orbits++
    return applied
  }
  // How far one pan may reach near the horizon: 4 times the distance to the grabbed point, or 40 times the
  // eye's height over it, up to 50 m. Taken once at the start of a gesture: from the moving eye it grows
  // with each step, and a point grabbed near a street-level eye then runs away to the horizon.
  function reachFor(G) {
    const h = Math.abs(camera.position.clone().sub(G).dot(upAt(G)))
    return Math.max(camera.position.distanceTo(G) * 4, Math.min(50 * k(), 40 * h))
  }
  function panTo(G, x, y, reach = reachFor(G)) {
    const { w, h } = size()
    const ray = screenRay(camera, x, y, w, h)
    const before = camera.position.clone()
    let spin = null
    if (globe()) spin = panSphere(pose(), centreOf(G), G, ray)
    else panPlane(pose(), G, upAt(G), ray, reach)
    lift(pose(), clearOf, upAt(camera.position))
    commit()
    stats.pans++
    return { pan: spin ? null : camera.position.clone().sub(before), spin }
  }
  function zoomAt(P, f) {
    const a = zoomAbout(pose(), P, f, zoomLimits())
    lift(pose(), clearOf, upAt(camera.position))
    commit()
    stats.zooms++
    return a
  }
  function twist(P, a) {
    twistAbout(pose(), P, upAt(P), a)
    commit()
    stats.twists++
  }

  // ---------- inertia and flight
  function stop() {
    if (motion) cancelAnimationFrame(motion.raf)
    motion = null
  }
  function moved() {
    // something else moved the camera (a tool, a view button, a world change): motion ends
    if (!motion || following()) return false
    const m = motion.written
    return !m || m.eye.distanceToSquared(camera.position) > 1e-10 || m.target.distanceToSquared(controls.target) > 1e-10
  }
  function startInertia(v, P) {
    if (!v || reduced() || !active()) return
    stats.inertia++
    motion = { kind: 'inertia', v, P, t0: performance.now(), t: performance.now(), world: world(), written: copyPose(pose()) }
    const step = (now) => {
      if (!motion || motion.kind !== 'inertia') return
      if (!active() || world() !== motion.world || document.hidden || moved()) return stop()
      const end = motion.t0 + NAV.T_END * 1000
      const te = Math.min(now, end)
      const dt = Math.max(0, (te - motion.t) / 1000)
      motion.t = te
      if (dt > 0) {
        const { k: kk, e } = decayStep(dt)
        const { v } = motion
        const P = motion.P
        const up = upAt(P)
        if (v.yaw || v.pitch) orbitMove(pose(), P, v.yaw * kk, v.pitch * kk)
        guarded(
          pose(),
          (p, f) => {
            if (v.twist) twistAbout(p, P, up, v.twist * kk * f)
            if (v.zoom) zoomAbout(p, P, Math.exp(v.zoom * kk * f), zoomLimits())
            if (v.pan.lengthSq()) {
              p.eye.addScaledVector(v.pan, kk * f)
              p.target.addScaledVector(v.pan, kk * f)
            }
            if (v.spin) {
              const C = centreOf(P)
              const ang = v.spin.rate * kk * f
              p.eye.sub(C).applyAxisAngle(v.spin.axis, ang).add(C)
              p.target.sub(C).applyAxisAngle(v.spin.axis, ang).add(C)
            }
          },
          clearOf,
        )
        commit()
        for (const key of ['yaw', 'pitch', 'zoom', 'twist']) v[key] *= e
        v.pan.multiplyScalar(e)
        if (v.spin) v.spin.rate *= e
        motion.written = copyPose(pose())
        const tiny =
          Math.abs(v.yaw) + Math.abs(v.pitch) + Math.abs(v.zoom) + Math.abs(v.twist) < 1e-3 &&
          v.pan.length() < 1e-3 * k() &&
          (!v.spin || v.spin.rate < 1e-5)
        if (tiny) return stop()
      }
      if (te >= end) return stop()
      motion.raf = requestAnimationFrame(step)
    }
    motion.raf = requestAnimationFrame(step)
  }
  // near: { point, range } from the thing itself (userData.focus): the middle of a face, and a good distance to it
  function flyTo(P, near) {
    stop()
    if (near) P = new Vector3(...near.point)
    const from = copyPose(pose())
    const dir = from.eye.clone().sub(from.target).normalize()
    // in to 45 % of the range (never out, never nearer than the zoom stop), looking at P along the same bearing
    const r0 = from.eye.distanceTo(P)
    const range = near ? Math.min(controls.maxDistance, Math.max(controls.minDistance, near.range)) : Math.min(r0, Math.max(r0 * 0.45, zoomLimits().minRange), controls.maxDistance)
    const to = { eye: P.clone().addScaledVector(dir, range), target: P.clone() }
    const c = clearOf(to.eye)
    if (c < 0) to.eye.addScaledVector(upAt(P), -c)
    // the orbit radius keeps OrbitControls' minimum: the target goes on beyond P on the line of sight
    const look = to.target.clone().sub(to.eye)
    if (look.length() < controls.minDistance) to.target.copy(to.eye).addScaledVector(look.normalize(), controls.minDistance)
    pivot = { point: P.clone(), world: world() }
    stats.flights++
    // the shared flight system (engine/flight.js through the world tools: docs/flight-20261215.md), a short direct
    // hop with the gaze on the goal; a jump with reduced motion or without the tools
    const fly = toolsOf()?.fly
    if (reduced() || !fly) {
      camera.position.copy(to.eye)
      controls.target.copy(to.target)
      return commit()
    }
    fly(to.eye.toArray(), to.target.toArray(), { duration_s: NAV.FLY_MS / 1000, style: 'direct', gaze: 'goal' })
  }

  // ---------- taps, double taps, long presses
  function tapOwnedElsewhere() {
    const w = world()
    // the dragon scene: a tap throws the lure (encounter.js); the splat studio's pick mode
    return (!!w?.dragon && !w?.patrol) || document.body.classList.contains('ss-crosshair')
  }
  function tap(x, y, type, now = performance.now()) {
    if (following() || tapOwnedElsewhere()) return
    const dbl = lastTap && now - lastTap.t < NAV.DOUBLE_MS && Math.hypot(x - lastTap.x, y - lastTap.y) < NAV.DOUBLE_PX
    const hit = pickAt(x, y)
    lastTap = dbl ? null : { t: now, x, y }
    if (!hit) return
    stats.taps++
    if (!dbl && tapFollow(hit)) return showRing(hit.point, true)
    if (dbl) return flyTo(hit.point, hit.object?.userData?.focus?.(hit.point))
    pivot = { point: hit.point.clone(), world: world(), kind: hit.kind, type }
    showRing(hit.point, true)
  }
  // A finger covers more than a pixel: a long press that misses a character by a little still takes it (a ray that
  // passes within SLOP px of a field, nearer than what the ray meets).
  const SLOP = 12
  function holdPick(x, y) {
    const held = pressed
    pressed = null
    const hit = pickAt(x, y)
    const fresh = held && performance.now() - held.t < 4 * holdMs
    // The character that was under the finger when the press began is the one pressed. In the 0.55 s of the press
    // it may have run on (a pack fox darts at 18 m/s), and another character may be under the finger now: Crumble
    // behind it, or a fox that ran between (2026-12-15, "I couldnt select it ... it just picks Crumble"; the field
    // under the finger at the end won). Another field now: the pressed one. The same one: its point now.
    if (hit?.kind === 'field') return fresh && !sameField(held.hit, hit) ? held.hit : hit
    // it walked on and nothing is under the finger but what was behind it (a building in front: not seen)
    if (fresh && inFront(held.hit, hit)) return held.hit
    const near = fieldAt(x, y, hit?.kind === 'mesh' ? hit.distance : camera.far)
    return near && inFront(near, hit) ? near : hit
  }
  const sameField = (a, b) => a.object === b.object && (a.instance ?? -1) === (b.instance ?? -1)
  // A field within px (SLOP) of the ray through (x, y), nearer than far: the hit with its point and ray, or null.
  function fieldAt(x, y, far = camera.far, px = SLOP) {
    if (!active() || !world()?.scene) return null
    const { w, h } = size()
    const ray = screenRay(camera, x, y, w, h)
    const f = fieldHit(ray, far, px)
    return f && { ...f, point: ray.origin.clone().addScaledVector(ray.direction, f.distance), ray }
  }
  async function hold(x, y) {
    stats.holds++
    const hit = holdPick(x, y)
    if (!hit) return
    showRing(hit.point, true)
    openCard(x, y)
    const lines = await describe(hit)
    if (card.hidden) return
    fillCard([...lines, ...(cardLines(hit) ?? [])], cardActions(hit))
  }
  function openCard(x, y) {
    const r = canvas.getBoundingClientRect()
    card.style.left = clamp(r.left + x - 110, 8, innerWidth - 228) + 'px'
    card.style.top = clamp(r.top + y - 96, 8, innerHeight - 120) + 'px'
    card.replaceChildren(line('…'))
    card.hidden = false
    clearTimeout(card.timer)
    card.timer = setTimeout(closeCard, 8000)
  }
  // lines: strings or { text, plate, mirror, label } (plate: a unit plate; mirror: drawn reflected, as a mirror shows
  // it; label: what a screen reader says); actions: [{ label, title, run }]
  function fillCard(lines, actions) {
    card.replaceChildren(
      ...lines.map((t, i) => {
        const p = line(typeof t === 'string' ? t : t.text, i ? 'nav-card-sub' : 'nav-card-main')
        if (t?.plate) p.classList.add('nav-card-plate')
        if (t?.mirror) p.classList.add('nav-card-mirror')
        if (t?.label) p.setAttribute('aria-label', t.label)
        return p
      }),
    )
    for (const a of actions ?? []) {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'nav-card-action'
      b.textContent = a.label
      if (a.title) b.title = a.title
      // The card opens under the finger that held: the lift of that finger is not a press of the button under it
      // (Chromium sends it a click: the Anatomy panel opened by itself, found 2026-12-15). A button acts on a press
      // that began on it, or on a key (a click with detail 0).
      let armed = false
      b.onpointerdown = () => (armed = true)
      b.onclick = (e) => {
        if (!armed && e.detail !== 0) return
        closeCard()
        a.run()
      }
      card.append(b)
    }
  }
  function line(text, cls = 'nav-card-main') {
    const p = document.createElement('p')
    p.className = cls
    p.textContent = text
    return p
  }
  function closeCard() {
    clearTimeout(card.timer)
    card.hidden = true
  }
  async function describe(hit) {
    const id = worldId()
    const s = unitsPerMetre()
    const dist = Math.round(hit.distance / k())
    const tools = toolsOf()
    // a character or a car: its own name first, not the building behind it
    const named = cardName(hit) ?? labelOf(hit.object)
    if (named || hit.kind === 'field') return [named ?? nameOf(hit.owner ?? hit.object) ?? 'Figure', dist + (geo(id) ? ' m' : ' units') + ' away']
    if (geo(id) && tools) {
      try {
        const r = await tools.call('features_at', { point: [hit.point.x / s, hit.point.y / s, hit.point.z / s], crs: 'local' })
        if (r && !r.sky) {
          const out = []
          const b = r.building
          if (b) out.push((b.name ?? (b.kind && b.kind !== 'building' ? cap(b.kind) : 'Building')) + (b.height_m != null ? ', ' + Math.round(b.height_m) + ' m tall' : b.top_m != null ? ', ' + Math.round(b.top_m) + ' m' : ''))
          else if (r.water) out.push(r.water.name ?? 'Water')
          else if (r.park) out.push(r.park.name ?? 'Park or green space')
          else out.push('Open ground or street')
          if (r.road?.name) out.push('Beside ' + r.road.name)
          const n = r.nearest?.[0]
          if (n && n.name !== b?.name) out.push('Near ' + n.name + ', ' + n.distance_m + ' m ' + (n.direction ?? ''))
          out.push(dist + ' m away')
          return out.slice(0, 4)
        }
      } catch {
        /* outside the map data: the plain answer below */
      }
    }
    const name = nameOf(hit.object)
    return [name ?? (hit.kind === 'mesh' ? 'Surface' : hit.kind === 'globe' ? 'The ground (sea level)' : 'The ground'), dist + (geo(id) ? ' m' : ' units') + ' away']
  }
  const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1).replace(/_/g, ' ')
  // a thing that names itself on the card at any level, baked meshes too (userData.cardName: a vehicle fleet)
  function labelOf(o) {
    for (let x = o; x; x = x.parent) if (x.userData?.cardName) return x.userData.cardName
    return null
  }
  function nameOf(o) {
    const w = world()
    for (let x = o; x; x = x.parent) {
      for (const [id, obj] of w.objects ?? []) if (obj === x) return cap(id.replace(/[-_]+/g, ' '))
      // 'Cabs · SDF near' -> 'Cabs': the part after the dot names a level, not the thing
      if (x.name) return cap(x.name.split(' · ')[0])
    }
    return null
  }

  // ---------- pointers
  function begin(e) {
    const p = local(e)
    const alt = e.pointerType === 'mouse' && (e.button === 2 || e.shiftKey || e.ctrlKey)
    ptrs.set(e.pointerId, { ...p, x0: p.x, y0: p.y, t0: e.timeStamp, alt, type: e.pointerType })
  }
  function startTwo() {
    clearTimeout(holdTimer)
    const [a, b] = [...ptrs.values()]
    const t = twoOf(a, b)
    const follow = following()
    const hit = follow ? null : pickAt(t.x, t.y, FAST)
    const P = follow ? controls.target.clone() : hit ? hit.point : orbitPivot()
    // t0: the start; zd, za: the gap and angle that zoom and twist count from (from t0 until they start)
    g = { mode: 'two', t, t0: t, zd: t.d, za: t.a, zoomOn: false, twistOn: false, P, reach: follow ? 0 : reachFor(P), samples: [], follow }
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  // Any new touch, click, wheel or key stops the motion (capture: before anything else sees it).
  addEventListener(
    'pointerdown',
    () => {
      stop()
      hideHint()
    },
    true,
  )
  addEventListener('wheel', () => motion?.kind === 'inertia' && stop(), { capture: true, passive: true })
  addEventListener('pointerdown', (e) => !card.hidden && !card.contains(e.target) && closeCard(), true)
  document.addEventListener('visibilitychange', () => document.hidden && stop())

  canvas.addEventListener('pointerdown', (e) => {
    if (!active() || ptrs.has(e.pointerId)) return
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return
    hideHint()
    begin(e)
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      /* the pointer is gone */
    }
    // a flight (go_to, fly_to, a double tap): one finger looks round without changing the path, a tap stops it,
    // a second finger stops it and the gesture goes on as usual
    if (player.flight && ptrs.size === 1) {
      g = { mode: 'flightlook', moved: false, samples: [] }
      return
    }
    if (g?.mode === 'flightlook' && ptrs.size === 2) {
      player.flight?.stop('interrupted')
      startTwo()
      return
    }
    if (ptrs.size === 1) {
      g = { mode: 'pending', samples: [] }
      clearTimeout(holdTimer)
      if (e.pointerType !== 'mouse') {
        const id = e.pointerId
        // what is under the finger now: a walking character may have left the spot when the press is long enough
        const p0 = ptrs.get(id)
        stats.holdFieldMs = 0
        // the field right under the finger first (2 px); a near miss (SLOP) only when there is none: a large
        // character within the slop (Crumble behind a fox) must not win over the one pressed
        const f = p0 ? fieldAt(p0.x, p0.y, camera.far, 2) ?? fieldAt(p0.x, p0.y) : null
        pressed = f && { hit: f, t: performance.now() }
        // test hook: what the touch's start saw (scripts/pick-foxes-browser.mjs)
        stats.pressedField = f?.object?.name ?? ''
        holdTimer = setTimeout(() => {
          const p = ptrs.get(id)
          if (!p || ptrs.size !== 1 || g?.mode !== 'pending') return
          g = { mode: 'held', samples: [] }
          hold(p.x, p.y)
        }, holdMs)
      }
    } else if (ptrs.size === 2) startTwo()
  })
  canvas.addEventListener('pointermove', (e) => {
    const p = ptrs.get(e.pointerId)
    if (!p || !g) return
    if (!active()) return end(e)
    const q = local(e)
    const dx = q.x - p.x,
      dy = q.y - p.y
    p.x = q.x
    p.y = q.y
    if (g.mode === 'flightlook') {
      if (!g.moved && Math.hypot(p.x - p.x0, p.y - p.y0) < NAV.TAP_PX) return
      const first = !g.moved
      g.moved = true
      const mx = first ? p.x - p.x0 : dx,
        my = first ? p.y - p.y0 : dy
      // the world follows the finger: a drag to the right turns the view left
      player.flight?.look(-mx * NAV.ROT, my * NAV.ROT)
      return
    }
    if (g.mode === 'pending') {
      if (Math.hypot(p.x - p.x0, p.y - p.y0) < NAV.TAP_PX) return
      clearTimeout(holdTimer)
      const follow = following()
      if (p.alt && !follow) {
        const hit = pickAt(p.x0, p.y0, FAST)
        g = { mode: 'pan', G: hit ? hit.point : null, reach: hit ? reachFor(hit.point) : 0, samples: [] }
      } else g = { mode: 'orbit', P: orbitPivot(), samples: [], follow }
      // the move from the press point counts
      evT = e.timeStamp
      move(p, p.x - p.x0, p.y - p.y0)
      evT = null
      return
    }
    if (!dx && !dy) return
    evT = e.timeStamp
    move(p, dx, dy)
    evT = null
  })
  function move(p, dx, dy) {
    if (g.mode === 'orbit') {
      const yaw = -dx * NAV.ROT,
        pitch = dy * NAV.ROT
      const applied = orbit(g.P, yaw, pitch)
      sample({ yaw, pitch: applied })
      if (!g.follow) showRing(g.P)
    } else if (g.mode === 'pan') {
      if (!g.G) return
      sample(panTo(g.G, p.x, p.y, g.reach))
    } else if (g.mode === 'two' && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]
      const t = twoOf(a, b)
      // Two fingers that move together slide the map (north, south, east, west). Small changes of
      // the gap or angle between real fingers are not a pinch or a twist: those start past a limit.
      if (!g.zoomOn && Math.abs(Math.log(Math.max(1, t.d) / Math.max(1, g.t0.d))) > NAV.PINCH_ON) g.zoomOn = true
      if (!g.twistOn && Math.abs(angleDiff(t.a, g.t0.a)) > NAV.TWIST_ON) g.twistOn = true
      if (g.follow && !g.zoomOn && !g.twistOn && Math.hypot(t.x - g.t0.x, t.y - g.t0.y) > NAV.RELEASE_PX) {
        // let go of the followed character; the map slides from here
        const hit = pickAt(g.t0.x, g.t0.y, FAST)
        player.followHeld = true
        g.follow = false
        g.P = hit ? hit.point : orbitPivot()
        g.reach = reachFor(g.P)
      }
      const s = {}
      if (g.zoomOn) {
        const f = g.zd / Math.max(1, t.d)
        if (f !== 1) s.zoom = Math.log(zoomAt(g.P, f))
        g.zd = t.d
      }
      if (g.twistOn) {
        const da = angleDiff(t.a, g.za)
        if (da) {
          twist(g.P, da)
          s.twist = da
        }
        g.za = t.a
      }
      if (!g.follow) Object.assign(s, panTo(g.P, t.x, t.y, g.reach))
      g.t = t
      sample(s)
    }
  }
  function end(e) {
    const p = ptrs.get(e.pointerId)
    if (!p) return
    ptrs.delete(e.pointerId)
    clearTimeout(holdTimer)
    if (!g) return
    if (ptrs.size) {
      // one finger of two lifted: the rest of this gesture does nothing (no jump into an orbit)
      if (g.mode === 'two') g = { ...g, mode: 'done' }
      return
    }
    const gest = g
    g = null
    if (gest.mode === 'flightlook') {
      if (gest.moved || e.type !== 'pointerup') player.flight?.release()
      else player.flight?.stop('interrupted')
      return
    }
    if (e.type !== 'pointerup') return hideRing()
    if (gest.mode === 'pending' && e.timeStamp - p.t0 < holdMs) return tap(p.x, p.y, p.type, e.timeStamp)
    if (gest.mode === 'orbit' || gest.mode === 'pan' || gest.mode === 'two' || gest.mode === 'done') {
      setTimeout(hideRing, 250)
      const P = gest.P ?? gest.G ?? controls.target.clone()
      startInertia(trimVelocity(releaseVelocity(gest.samples, e.timeStamp), Math.max(camera.position.distanceTo(P), 1e-6)), P)
    }
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)

  // ---------- wheel: mouse wheel and trackpad pinch zoom to the cursor; trackpad scroll pans
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!active()) return
      e.preventDefault()
      hideHint()
      const now = performance.now()
      const fresh = now - wheel.t > NAV.WHEEL_GAP_MS
      if (fresh) wheel = { kind: wheelKind(e), t: now, P: null, G: null }
      else if (e.ctrlKey) wheel.kind = 'pinch'
      wheel.t = now
      const q = local(e)
      const scale = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1
      if (wheel.kind === 'pan' && !following()) {
        // two fingers on a trackpad: as two fingers on a screen (the content follows the fingers)
        if (!wheel.G || fresh) {
          const { w, h } = size()
          const hit = pickAt(w / 2, h / 2, FAST)
          wheel.G = hit ? hit.point : controls.target.clone()
          wheel.reach = reachFor(wheel.G)
          wheel.at = project(camera, wheel.G, w, h)
        }
        wheel.at.x -= e.deltaX * scale
        wheel.at.y -= e.deltaY * scale
        panTo(wheel.G, wheel.at.x, wheel.at.y, wheel.reach)
        return
      }
      const dy = e.deltaY * scale
      const f = Math.exp(clamp(dy * (wheel.kind === 'pinch' ? NAV.PINCH_WHEEL : NAV.WHEEL), -0.4, 0.4))
      if (following()) return zoomAt(controls.target.clone(), f)
      // in: toward the point under the cursor; out: about the same point (it stays under the cursor)
      if (fresh || !wheel.P || Math.hypot(q.x - wheel.x, q.y - wheel.y) > 4) {
        const hit = pickAt(q.x, q.y, FAST)
        wheel.P = hit ? hit.point : controls.target.clone()
        wheel.x = q.x
        wheel.y = q.y
      }
      zoomAt(wheel.P, f)
    },
    { passive: false },
  )
  // Safari on a Mac: trackpad pinch and rotate come as gesture events (touch.js cancels them only on touch screens).
  let gStart = null
  canvas.addEventListener('gesturestart', (e) => {
    if (!active()) return
    e.preventDefault()
    const q = local(e)
    const hit = following() ? null : pickAt(q.x, q.y, FAST)
    gStart = { scale: 1, rotation: 0, P: hit ? hit.point : controls.target.clone() }
  })
  canvas.addEventListener('gesturechange', (e) => {
    if (!gStart || !active()) return
    e.preventDefault()
    zoomAt(gStart.P, gStart.scale / Math.max(0.01, e.scale))
    twist(gStart.P, ((e.rotation - gStart.rotation) * Math.PI) / 180)
    gStart.scale = e.scale
    gStart.rotation = e.rotation
  })
  canvas.addEventListener('gestureend', () => (gStart = null))

  // ---------- keys: arrows (with the view focused) and W A S D move, Q E turn, + - zoom
  function centrePoint() {
    const now = performance.now()
    if (now - keyPick.t > 400 || !keyPick.hit) {
      const { w, h } = size()
      keyPick = { t: now, hit: pickAt(w / 2, h / 2, FAST) }
    }
    keyPick.t = now
    return keyPick.hit ? keyPick.hit.point.clone() : controls.target.clone()
  }
  function key(e) {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return false
    const k0 = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const moveBy = { ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1], ArrowLeft: [1, 0], a: [1, 0], ArrowRight: [-1, 0], d: [-1, 0] }[k0]
    const turn = { q: 1, e: -1 }[k0]
    const zoom = { '+': 1 / NAV.KEY_ZOOM, '=': 1 / NAV.KEY_ZOOM, '-': NAV.KEY_ZOOM, _: NAV.KEY_ZOOM }[k0]
    if (!moveBy && !turn && !zoom) return false
    // held: the drive takes over after DRIVE.KEY_HOLD_MS (the browser's own key repeat is not a step any more)
    holdKey(k0)
    if (e.repeat) return true
    stop()
    hideHint()
    const { w, h } = size()
    const P = following() ? controls.target.clone() : centrePoint()
    if (moveBy) {
      if (following()) return true
      // as a 40 px drag of the point under the centre (forward: the ground comes toward you)
      const at = project(camera, P, w, h)
      panTo(P, at.x + moveBy[0] * NAV.KEY_PX, at.y + moveBy[1] * NAV.KEY_PX)
      keyPick.hit = null
    } else if (turn) orbit(P, turn * NAV.KEY_TURN, 0)
    else zoomAt(P, zoom)
    return true
  }
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      stop()
      drive.stop()
      held.clear()
      canvas.blur()
      return
    }
    if (key(e)) {
      e.preventDefault()
      e.stopPropagation() // the page's own arrows change the world when the view is not focused
    }
  })
  // W A S D, Q E, + - also when nothing is focused (the page has no other use for them)
  addEventListener('keydown', (e) => {
    if (e.target !== document.body || e.key.startsWith('Arrow')) return
    if (document.querySelector('dialog[open]')) return
    if (key(e)) e.preventDefault()
  })
  addEventListener('keyup', (e) => held.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase()))
  addEventListener('blur', () => held.clear())

  // ---------- sticks, gamepads and held keys: continuous movement (engine/nav-drive.js)
  // Sources: the foafos host's sticks (setSticks, from the finkgame SDK's onSticks in fink-world.js and
  // fink-drift.js), a gamepad the page reads itself (not when the host sends sticks: the shell reads the same
  // gamepad), and keys held past DRIVE.KEY_HOLD_MS. Comfort: speeds change at limited rates (createDrive); reduced
  // motion halves them and stops at once; nothing moves in XR (active() is false while player.immersive: the headset
  // has its own stick path in engine/world-xr.js) or while the page is hidden.
  const held = new Map() // key -> time pressed
  const drive = createDrive()
  const sticks = { host: { l: [0, 0], r: [0, 0] }, hostOn: false, pad: { l: [0, 0], r: [0, 0] } }
  let driveRaf = 0
  let driveT = 0
  let driving = false
  function holdKey(k0) {
    const k1 = k0.toLowerCase()
    if (!held.has(k1)) held.set(k1, performance.now())
    wake()
  }
  function heldKeys(now) {
    const out = new Set()
    for (const [k1, t] of held) if (now - t >= DRIVE.KEY_HOLD_MS) out.add(k1)
    return out
  }
  function padSticks() {
    if (sticks.hostOn || typeof navigator === 'undefined' || !navigator.getGamepads) return null
    let best = null
    for (const p of navigator.getGamepads() ?? []) if (p && p.connected !== false && (!best || p.mapping === 'standard')) best = p
    return best ? sticksOfPad(best) : null
  }
  function combined(now) {
    const pad = padSticks()
    const add = (a, b) => [Math.max(-1, Math.min(1, a[0] + b[0])), Math.max(-1, Math.min(1, a[1] + b[1]))]
    const s = { l: sticks.host.l, r: sticks.host.r }
    if (pad) {
      s.l = add(s.l, pad.l)
      s.r = add(s.r, pad.r)
    }
    return wantFrom(s, heldKeys(now))
  }
  const idle = (want) => !want.fwd && !want.side && !want.turn && !want.climb
  function wake() {
    if (!driveRaf) {
      driveT = performance.now()
      driveRaf = requestAnimationFrame(driveStep)
    }
  }
  function driveStep(now) {
    driveRaf = 0
    const dt = Math.min(0.1, Math.max(0, (now - driveT) / 1000))
    driveT = now
    if (!active() || document.hidden) {
      drive.stop()
      driving = false
      if (held.size || padSticks() || !idle(wantFrom(sticks.host))) driveRaf = requestAnimationFrame(driveStep)
      return
    }
    const want = combined(now)
    if (!idle(want)) {
      // the person drives: an agent's glide, inertia or a fly ends (manual input wins)
      if (motion) stop()
      if (!driving) interrupt()
      driving = true
      hideHint()
    } else driving = false
    const v = drive.step(want, dt, { reduced: reduced() })
    if (drive.moving) driveApply(v, dt)
    // keep running while something may still move: a held key, a pushed stick, a gamepad to read, a speed to settle
    if (drive.moving || held.size || !idle(want) || padSticks()) driveRaf = requestAnimationFrame(driveStep)
  }
  function driveApply(v, dt) {
    const follow = following()
    const P = follow ? controls.target.clone() : centrePoint()
    const range = Math.max(camera.position.distanceTo(P), 1e-6)
    if (!follow && (v.fwd || v.side)) {
      camera.updateMatrixWorld()
      const f = new Vector3().setFromMatrixColumn(camera.matrixWorld, 2).negate()
      const u = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
      const up = upAt(P)
      const [fwd, right] = groundAxes(f, u, up)
      const speed = groundSpeed(range, k())
      const d = fwd.multiplyScalar(v.fwd * speed * dt).addScaledVector(right, v.side * speed * dt)
      const G = globe()
      guarded(pose(), (p, s) => travel(p, d.clone().multiplyScalar(s), P, G ? centreOf(P) : null), clearOf)
      lift(pose(), clearOf, upAt(camera.position))
      keyPick.hit = null
    }
    if (v.turn) orbitMove(pose(), P, -v.turn * DRIVE.TURN * dt, 0)
    if (v.climb) {
      zoomAbout(pose(), P, Math.exp(v.climb * DRIVE.CLIMB * dt), zoomLimits())
      lift(pose(), clearOf, upAt(camera.position))
    }
    commit()
    stats.drives++
  }
  /** The foafos host's sticks ({ l: [x, y], r: [x, y] }, y up +): a level, kept until the next call. */
  function setSticks(l, r) {
    sticks.hostOn = true
    sticks.host = { l: [Number(l?.[0]) || 0, Number(l?.[1]) || 0], r: [Number(r?.[0]) || 0, Number(r?.[1]) || 0] }
    wake()
  }
  addEventListener('gamepadconnected', () => wake())
  // The headset's left stick (engine/world-xr.js orbit): the same move over the ground, with its own drive (the
  // rate limits and reduced motion), called from the XR frame loop. `step` seconds at full speed in one go is the
  // fixed origin's flick (a jump hidden by a blink, no continuous motion). Not while following a character.
  const xrDrive = createDrive()
  function xrMove(want, dt, { step = 0 } = {}) {
    const w = world()
    if (!w || w.expedition || player.suspended || !player.view || following()) {
      xrDrive.stop()
      return false
    }
    if (step) {
      xrDrive.stop()
      driveApply({ fwd: want.fwd ?? 0, side: want.side ?? 0, turn: 0, climb: 0 }, step)
      return true
    }
    const v = xrDrive.step({ fwd: want.fwd ?? 0, side: want.side ?? 0 }, dt, { reduced: reduced() })
    if (!xrDrive.moving) return false
    driveApply({ fwd: v.fwd, side: v.side, turn: 0, climb: 0 }, dt)
    return true
  }

  // ---------- the first-time hint on a touch screen, and the help in the "i" panel
  let hint = null
  function showHint() {
    try {
      if (localStorage.getItem('lg-nav-hint')) return
      localStorage.setItem('lg-nav-hint', '1')
    } catch {
      return
    }
    hint = document.createElement('div')
    hint.className = 'nav-hint' + (reduced() ? ' still' : '')
    hint.setAttribute('aria-hidden', 'true')
    for (const name of ['one', 'two', 'pinch']) {
      const cell = document.createElement('div')
      cell.className = 'nav-hint-cell ' + name
      cell.innerHTML = '<i></i><i></i>'
      hint.append(cell)
    }
    document.body.append(hint)
    setTimeout(hideHint, 4200)
  }
  function hideHint() {
    if (!hint) return
    const h = hint
    hint = null
    h.classList.add('gone')
    setTimeout(() => h.remove(), 400)
  }
  const touchScreen = () => !!(navigator.maxTouchPoints > 0 || globalThis.matchMedia?.('(any-pointer: coarse)').matches)
  function addHelp() {
    const panel = document.querySelector('#sources-panel')
    if (!panel || panel.querySelector('.nav-help')) return
    const d = document.createElement('details')
    d.className = 'nav-help'
    const s = document.createElement('summary')
    s.textContent = 'Moving around'
    const demo = document.createElement('div')
    demo.className = 'nav-hint inline' + (reduced() ? ' still' : '')
    demo.setAttribute('aria-hidden', 'true')
    for (const name of ['one', 'two', 'pinch']) {
      const cell = document.createElement('div')
      cell.className = 'nav-hint-cell ' + name
      cell.innerHTML = '<i></i><i></i>'
      demo.append(cell)
    }
    const dl = document.createElement('dl')
    for (const [a, b] of HELP) {
      const dt = document.createElement('dt')
      dt.textContent = a
      const dd = document.createElement('dd')
      dd.textContent = b
      dl.append(dt, dd)
    }
    d.append(s, demo, dl)
    const foot = panel.querySelector('.sheet-foot')
    if (foot) foot.before(d)
    else panel.append(d)
  }
  addHelp()

  return {
    stats,
    pickAt,
    /** Test hook: the drawn fields under (x, y) (engine/field-pick.js): { targets: [{ name, instance }], hit }. */
    fieldsAt(x, y, px = 2) {
      if (!active() || !world()?.scene) return null
      const { w, h } = size()
      const ray = screenRay(camera, x, y, w, h)
      const targets = fieldTargets(world().scene, camera)
      const f = fieldHit(ray, camera.far, px)
      return { targets: targets.map((t) => ({ name: t.object.name, instance: t.instance })), hit: f && { name: f.object.name, owner: f.owner?.name, distance: f.distance }, stats: { ...fieldCost } }
    },
    stop,
    /** The foafos host's two sticks (fink-world.js, fink-drift.js: the finkgame SDK's onSticks). */
    setSticks,
    /** The headset's left stick (engine/world-xr.js): { fwd, side } each -1..1; { step } seconds for one flick. */
    xrMove,
    /** For tests: the drive's speeds (each -1..1 of its top), the sticks and the held keys. */
    get drive() {
      return { v: { ...drive.v }, moving: drive.moving, host: sticks.hostOn ? { l: [...sticks.host.l], r: [...sticks.host.r] } : null, keys: [...held.keys()] }
    },
    get pivot() {
      return pivot ? { point: pivot.point.toArray(), kind: pivot.kind } : null
    },
    get motion() {
      return motion?.kind ?? null
    },
    get card() {
      return card.hidden ? null : [...card.children].map((c) => c.textContent)
    },
    /** Show the card at canvas point (x, y) with these lines and actions (a tap on the gateway Parkie). */
    showCard(x, y, lines, actions = []) {
      openCard(x, y)
      fillCard(lines, actions)
    },
    /** Call when a world is ready: the first-time hint on a touch screen. */
    ready() {
      pivot = null
      stop()
      warmFields()
      if (touchScreen()) showHint()
    },
    help: HELP,
    /** Long-press time, ms (tests on a slow page lengthen it). */
    get holdMs() {
      return holdMs
    },
    set holdMs(v) {
      holdMs = Math.max(200, Number(v) || NAV.HOLD_MS)
    },
  }
}
