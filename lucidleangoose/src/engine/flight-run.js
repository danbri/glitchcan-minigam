// Drives a camera along a planned flight (flight.js): every frame the eye from the path, the view direction from the
// gaze, the orbit target on that direction at the planned range. One flight per camera (the camera registry's
// motion state, cameras.js); stopping is the motion token, as before. Used by the WebMCP tools (webmcp-world.js:
// go_to, fly_to, gaze_flight, get_flight, stop_flight), the shared navigation (navigation.js: a double tap flies,
// a drag during a flight looks around, a tap stops it) and Drift City's trips (titan-city.js).
// Doc: docs/flight-20261215.md; lessons: skills/flight/SKILL.md; tests: tests/flight.test.js.

import { planFlight, createGaze, flatFrame, globeFlightFrame, FLIGHT } from './flight.js'

const R2D = 180 / Math.PI

/**
 * The flight frame of a world, in metres, and s: world units per metre. A globe world (world.globe: Moglob's
 * Earth and Earth -1, Drift City's Titan) flies over its body; any other world is flat (y up). ground and top:
 * optional (metres): the world's ground height and a building's top under a point.
 *   world.groundHeightAt(lon, lat) (globe) or world.groundAt(x, z) (flat, world units)
 *   top(xMetres, zMetres) -> metres or null (the knowledge graph's footprints, near the frame's origin)
 */
export function flightFrameOf(world, { unitsPerMetre = 1, top = null } = {}) {
  const G = world?.globe
  if (G) {
    const C = G.centre
    const R = G.radius
    const pointOf = (u) => [C[0] + u[0] * R, C[1] + u[1] * R, C[2] + u[2] * R]
    // as webmcp-world.js groundUnder: near the frame's origin the world's own ground (the Docklands model's),
    // farther away the height data and the geoid
    const s = G.scale
    const ground =
      world.groundHeightAt || world.groundAt
        ? (u) => {
            const g = G.geodetic(pointOf(u))
            const p = G.point(g.lon, g.lat, 0)
            if (world.groundAt && Math.hypot(p[0], p[2]) <= 50000) {
              const y = world.groundAt(p[0] * s, p[2] * s) / s
              if (Number.isFinite(y)) return y - p[1]
            }
            return world.groundHeightAt?.(g.lon, g.lat) ?? null
          }
        : null
    const topG = top
      ? (u) => {
          const g = G.geodetic(pointOf(u))
          const p = G.point(g.lon, g.lat, 0)
          return Math.hypot(p[0], p[2]) < 30000 ? top(p[0], p[2]) : null
        }
      : null
    return { frame: globeFlightFrame(G, { ground, top: topG }), s }
  }
  const s = unitsPerMetre
  const ground = world?.groundAt ? (x, z) => world.groundAt(x * s, z * s) / s : null
  return { frame: flatFrame({ ground, top, base: 0 }), s }
}

/**
 * Fly a camera entry ({ object, target, controls, motion } of the camera registry) to `to` ({ eye, target } in
 * world units). o:
 *   frame      { frame, s } from flightFrameOf
 *   now(), raf(cb)       the clock (ms) and the frame scheduler
 *   style      'scenic' (default), 'arc', 'low', 'direct'
 *   duration_s, speed_m_s, via [{ point (world units), alt_m (metres over the ground there) }], clearance_m
 *   gaze       'scenic' (default), 'goal', 'fixed', 'look' (with look: a point in world units), 'free'
 *   sights     [{ point (world units) | dir, name, hold_s, at }]: things to look at en route
 *   subjects() [{ point (world units), name, size_m }]: notable things the scenic gaze may glance at
 *   aspect     the view's width / height
 *   after(entry)  called after each pose is written (the world's up and limits, controls.update, redraw)
 *   alive()       false stops the flight ('interrupted'): the world changed
 *   onEvent(type, state)  'start', 'progress' (about twice a second), 'end'
 * Returns the run: { plan, gaze, state(), look(dyaw, dpitch), release(), setGaze(target, hold_s, name), stop() }.
 */
export function flyCamera(entry, to, o) {
  const { frame: F, s } = o.frame
  const m = (p) => [p[0] / s, p[1] / s, p[2] / s]
  const W = (p) => [p[0] * s, p[1] * s, p[2] * s]
  const from = { eye: m(entry.object.position.toArray()), target: m(entry.target.toArray()) }
  const goal = { eye: m(to.eye), target: m(to.target) }
  const plan = planFlight({
    frame: F,
    from,
    to: goal,
    via: (o.via ?? []).map((v) => ({ point: m(v.point), alt: v.alt_m })),
    style: o.style ?? 'scenic',
    duration_s: o.duration_s ?? null,
    speed_m_s: o.speed_m_s ?? null,
    clearance_m: o.clearance_m ?? null,
  })
  const c = entry.controls
  // the camera's tilt limits (OrbitControls' polar angles) bound the gaze's pitch: the polar angle is 90 degrees
  // plus the look's pitch
  const pitchLimits = c ? () => [c.minPolarAngle - Math.PI / 2 + 0.01, c.maxPolarAngle - Math.PI / 2 - 0.01] : null
  const mapSight = (x) => ({ ...x, ...(x.point ? { point: m(x.point) } : {}) })
  const gaze = createGaze(plan, {
    mode: o.gaze ?? 'scenic',
    look: o.look ? m(o.look) : null,
    sights: (o.sights ?? []).map(mapSight),
    subjects: o.subjects ? () => o.subjects().map(mapSight) : null,
    aspect: o.aspect,
    pitchLimits,
  })
  const motion = entry.motion
  const token = ++motion.token
  motion.status = 'moving'
  // during the flight the orbit radius goes where the plan takes it; after, the end's range is allowed (as the
  // glide before did)
  const saved = c ? [c.minDistance, c.maxDistance] : null
  if (c) (c.minDistance = 0), (c.maxDistance = Infinity)
  const need = Math.hypot(...to.eye.map((v, i) => v - to.target[i]))
  let t = 0,
    clock = o.now(),
    paused = false,
    rate = 1,
    lastEvent = -1,
    ended = null
  const run = {
    plan,
    gaze,
    get t() {
      return t
    },
    state() {
      const eye = plan.eyeAt(t)
      return {
        status: ended ?? motion.status,
        ...(paused && !ended ? { paused: true } : {}),
        t_s: round(t, 2),
        duration_s: round(plan.T, 2),
        progress: round(Math.min(1, t / plan.T), 3),
        style: plan.style,
        gaze: gaze.mode,
        looking_at: gaze.glance,
        person_looking: gaze.held || !gaze.settled,
        height_m: Math.round(plan.heightAt(eye)),
        apex_m: Math.round(plan.apex_h),
        ground_m: Math.round(plan.ground_m),
        lengthened: plan.lengthened,
      }
    },
    /** The person drags to look (radians); the path is unchanged. */
    look(dyaw, dpitch) {
      gaze.look(dyaw, dpitch)
    },
    release() {
      gaze.release()
    },
    /** An agent's gaze target mid-flight: { point (world units) } or { dir }, for hold_s; null goes back. */
    setGaze(target, hold_s = 5, name = 'agent') {
      gaze.setTarget(target ? (target.point ? { point: m(target.point) } : target) : null, hold_s, name, t)
    },
    /** Hold the flight where it is (true) or go on (false): the pose holds, the time does not run. */
    pause(on = true) {
      paused = !!on
    },
    get paused() {
      return paused
    },
    /** Run the flight's clock at this rate of the page's (1: real time). The flight is the same, slower or faster
     *  on the wall clock: for captures on a slow renderer (scripts/flight-browser.mjs). */
    set rate(r) {
      rate = Math.max(0.01, Number(r) || 1)
    },
    get rate() {
      return rate
    },
    setMode(mode, look = null) {
      gaze.setMode(mode, look ? m(look) : null)
    },
    stop(reason = 'stopped') {
      if (motion.flight === run && motion.status === 'moving') {
        motion.token++
        motion.status = reason
        finish(reason)
      }
    },
  }
  motion.flight = run
  function finish(status) {
    if (ended) return
    ended = status
    if (c) {
      c.minDistance = Math.min(saved[0], need * 0.95)
      c.maxDistance = Math.max(saved[1], need * 1.05)
    }
    if (motion.flight === run) motion.flight = null
    o.onEvent?.('end', run.state())
  }
  function apply(dt) {
    const eye = plan.eyeAt(t)
    const d = gaze.step(t, dt, eye)
    const ce = plan.centreAt(Math.min(t, plan.T))
    const range = Math.max(1e-3, Math.hypot(ce[0] - eye[0], ce[1] - eye[1], ce[2] - eye[2]))
    entry.object.position.fromArray(W(eye))
    entry.target.fromArray(W([eye[0] + d[0] * range, eye[1] + d[1] * range, eye[2] + d[2] * range]))
    o.after?.(entry)
  }
  function step() {
    if (ended) return
    if (token !== motion.token) return finish(motion.status === 'moving' ? 'interrupted' : motion.status)
    if (o.alive && !o.alive()) {
      motion.status = 'interrupted'
      return finish('interrupted')
    }
    const n = o.now()
    const dt = paused ? 0 : (Math.max(0, (n - clock) / 1000) * rate)
    clock = n
    if (paused) return o.raf(step)
    t += dt
    apply(dt)
    if (t - lastEvent >= 0.5) {
      lastEvent = t
      o.onEvent?.('progress', run.state())
    }
    // arrived: the planned end, and the person's look (if any) back on the goal
    if (t >= plan.T && gaze.settled) {
      motion.status = 'arrived'
      return finish('arrived')
    }
    o.raf(step)
  }
  apply(0)
  o.onEvent?.('start', run.state())
  o.raf(step)
  return run
}

const round = (v, n) => Math.round(v * 10 ** n) / 10 ** n
export { FLIGHT, R2D }
