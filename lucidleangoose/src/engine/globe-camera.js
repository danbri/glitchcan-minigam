// The camera side of a globe world (geo-frame.js globeFrame): the local
// tangent frame that follows the camera ("up" is the ellipsoid normal under
// the orbit target, so OrbitControls orbits any point on the body the right
// way up), near and far planes and fog that grow with the eye's altitude, and
// the tilt limit that keeps the eye above the ground. Below `from` metres of
// altitude nothing changes: street and aerial views keep their own planes and
// fog. Design and measurements: docs/globe-frame-20261214.md.
import { Quaternion, Vector3 } from 'three'
import { horizonDistance } from './geo-frame.js'

/** Altitude (metres) above which the globe camera takes over near, far and fog. */
export const GLOBE_FROM = 4000

/**
 * Near and far planes (world units) for an eye `alt` metres above the body:
 * far reaches the horizon plus the horizon of a 9 km summit; near keeps a
 * ratio the reversed-Z float depth holds with room (near = alt / 500).
 */
export function globePlanes(alt, R, scale, base = { near: 0.5, far: 9000 }) {
  if (!(alt > GLOBE_FROM)) return { near: base.near, far: base.far }
  const far = (horizonDistance(alt, R) + horizonDistance(9000, R)) * 1.05 * scale
  return { near: Math.max(base.near, (alt / 500) * scale), far: Math.max(base.far, far) }
}

/**
 * The near plane (world units) close to the ground, below GLOBE_FROM: at most a
 * quarter of the eye's clearance (metres: the least of its height above the
 * orbit target, its altitude and its distance to the target), never more than
 * the view's own near, never less than `least`. A view's near of 0.5 units (5 m)
 * with the eye 2.4 m over a quay clipped the near pavement away, and the water
 * plane under the quay showed through as a band (docs/sdf-overdraw-20261215.md,
 * section 6). Reversed-Z float depth keeps its precision with the smaller near.
 */
export function groundNear(base, clearance, scale, least = 0.01) {
  if (!(clearance > 0) || !Number.isFinite(clearance)) return base
  return Math.min(base, Math.max(least, 0.25 * clearance * scale))
}

/** Fog distances scaled with altitude: 1 below GLOBE_FROM, alt / GLOBE_FROM above. */
export const fogScale = (alt) => Math.max(1, alt / GLOBE_FROM)

/**
 * options: fog (a three.js Fog, scaled in place, or a function that returns
 * the scene's fog now: a look change may replace the Fog; each new Fog's own
 * distances are its base), free (the view is free: the tilt limit is set here,
 * from altitudes, not from world y), below (a function of the orbit target, world units: how many metres the eye
 * may go under the sea surface there; over water the eye may dive, under the ground it may not).
 */
export function globeCamera(globe, { fog: fogOption = null, below = null } = {}) {
  const k = globe.scale
  const bases = new WeakMap()
  const fogNow = () => {
    const f = typeof fogOption === 'function' ? fogOption() : fogOption
    if (f && !bases.has(f)) bases.set(f, { near: f.near, far: f.far })
    return f
  }
  let base = null,
    applied = null,
    minPolar0 = null
  const up = new Vector3(),
    Y = new Vector3(0, 1, 0)
  const state = { alt: 0, targetAlt: 0, lon: 0, lat: 0, up: [0, 1, 0], near: 0, far: 0, fog: 1 }
  function update(camera, controls) {
    const p = camera.position
    const eye = globe.tangent([p.x / k, p.y / k, p.z / k])
    const alt = eye.h - (globe.frame.origin.h ?? 0)
    state.alt = alt
    state.lon = eye.lon
    state.lat = eye.lat
    // Up: the ellipsoid normal under the orbit target (or the eye with no controls).
    let t = eye
    if (controls?.target) {
      const q = controls.target
      t = globe.tangent([q.x / k, q.y / k, q.z / k])
      state.targetAlt = t.h - (globe.frame.origin.h ?? 0)
    }
    up.fromArray(t.up)
    state.up = t.up
    if (camera.up.angleTo(up) > 1e-7) {
      camera.up.copy(up)
      if (controls?._quat) {
        // OrbitControls keeps the rotation from object.up to +y it took at construction.
        controls._quat = new Quaternion().setFromUnitVectors(camera.up, Y)
        controls._quatInverse = controls._quat.clone().invert()
      }
    }
    if (controls && controls.target) {
      // Above GLOBE_FROM the camera may look straight down (the view's own limit below).
      minPolar0 ??= controls.minPolarAngle ?? 0
      controls.minPolarAngle = alt > GLOBE_FROM ? 0 : minPolar0
      // Tilt limit from altitudes: the eye may go down to the target's horizon plane, not under the ground.
      const d = Math.max(1e-6, camera.position.distanceTo(controls.target) / k)
      const room = below ? below(controls.target) || 0 : 0
      controls.maxPolarAngle = Math.PI / 2 + Math.asin(Math.min(1, Math.max(-1, (state.targetAlt + room) / d))) - 0.02
    }
    if (camera.isPerspectiveCamera && !camera.userData?.xr) {
      // The view's own planes: kept while this camera has not changed them (a view change resets them).
      if (!base || (camera.near !== applied?.near) || (camera.far !== applied?.far)) base = { near: camera.near, far: camera.far }
      const planes = globePlanes(alt, globe.radius, k, base)
      if (!(alt > GLOBE_FROM)) {
        const d = controls?.target ? camera.position.distanceTo(controls.target) / k : Infinity
        const above = controls?.target ? alt - state.targetAlt : Infinity
        planes.near = groundNear(base.near, Math.min(d, above > 0 ? above : d, alt > 0 ? alt : Infinity), k)
      }
      if (planes.near !== camera.near || planes.far !== camera.far) {
        camera.near = planes.near
        camera.far = planes.far
        camera.updateProjectionMatrix()
      }
      applied = { near: camera.near, far: camera.far }
      state.near = camera.near
      state.far = camera.far
    }
    const fog = fogNow()
    if (fog) {
      const fog0 = bases.get(fog)
      const s = fogScale(alt)
      fog.near = fog0.near * s
      fog.far = fog0.far * s
      state.fog = s
    }
    return state
  }
  return { update, state }
}
