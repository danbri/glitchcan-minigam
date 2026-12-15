// The dots level of the traffic (traffic-view.js): every car the SDF fleets do not draw (past their last
// distance, past their slots, or smaller than a few pixels on screen) as one small unlit block, scaled so that it
// is never smaller than MIN_PX on screen. One instanced draw for all of them, so the traffic reads as streams of
// moving points from the air at any height. By day the block has the car's paint (cab yellow, private cars in
// a few light paints); at night it is a lamp: white when the car comes towards the eye, red when it goes away,
// the cab's roof sign yellow when it is free.
// Docs: docs/traffic-20261215.md (2026-12-15, the aerial view); the traffic skill.
import { BoxGeometry, Color, InstancedMesh, MeshBasicMaterial } from 'three'

/** Smallest size of a car on screen, CSS pixels (its length). */
export const MIN_PX = 3
// a car's length and width, metres
const LENGTH = 4.9,
  WIDTH = 1.8
// private car paints seen from the air (lighter than the road; dark paints vanish on the tarmac)
const PAINTS = [
  [0.92, 0.92, 0.9],
  [0.72, 0.74, 0.78],
  [0.78, 0.2, 0.16],
  [0.25, 0.42, 0.78],
  [0.55, 0.58, 0.6],
  [0.86, 0.86, 0.82],
  [0.35, 0.6, 0.45],
]
const CAB = [1, 0.78, 0.08]
const HEAD = [1, 0.93, 0.78],
  TAIL = [1, 0.12, 0.06],
  SIGN = [1, 0.8, 0.2]

/** Pixels a length takes on screen at a distance (vertical field of view in degrees, screen height in pixels). */
export function pixelsAt(size, distance, fov = 60, height = 900) {
  return (size / Math.max(1e-6, distance)) * (height / (2 * Math.tan((fov * Math.PI) / 360)))
}

/**
 * max: most dots drawn. Returns { mesh, begin(eye, sunUp, view), add(car, d), end() -> count }:
 * begin a frame, add each car to draw as a dot with its distance to the eye (metres), end to upload.
 */
export function createTrafficDots({ max = 4096, name = 'Traffic · dots' } = {}) {
  const geometry = new BoxGeometry(1, 1, 1)
  geometry.translate(0, 0.5, 0)
  const material = new MeshBasicMaterial({ toneMapped: false })
  // lamps keep their colour at night (gpu-mesh.js: unlit materials go dark at night unless nightLit)
  material.userData.nightLit = true
  const mesh = new InstancedMesh(geometry, material, max)
  mesh.name = name
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.userData.reflect = false
  mesh.setColorAt(0, new Color(1, 1, 1))
  // the instance arrays, written directly (a yaw and a scale: no matrix compose a car)
  const mats = mesh.instanceMatrix.array,
    cols = mesh.instanceColor.array
  const DARK = [0.06, 0.06, 0.07]
  let n = 0,
    ex = 0,
    ez = 0,
    night = false,
    perPx = 0
  function begin(eye, sunUp, view = {}) {
    n = 0
    ex = eye[0]
    ez = eye[2]
    night = sunUp < 0.05
    // at night the lamps show through the dark air past 5 km (gpu-mesh.js would give them 97 % of the air colour)
    material.fog = !night
    // metres a pixel is long at one metre away
    perPx = 1 / pixelsAt(1, 1, view.fov ?? 60, view.height ?? 900)
  }
  function add(c, d) {
    if (n >= max) return false
    // at least MIN_PX long, never smaller than the car
    const want = MIN_PX * perPx * d
    const lit = c.state !== 'park' && c.state !== 'held'
    // a blob seen from any side: as wide as long when it is a dot, and raised so a low view sees it
    const sx = Math.max(WIDTH, want * 0.6),
      sy = Math.max(1.5, want * 0.5),
      sz = Math.max(LENGTH, want)
    const sin = Math.sin(c.yaw),
      cos = Math.cos(c.yaw)
    const o = 16 * n
    mats[o] = sx * cos
    mats[o + 1] = 0
    mats[o + 2] = -sx * sin
    mats[o + 3] = 0
    mats[o + 4] = 0
    mats[o + 5] = sy
    mats[o + 6] = 0
    mats[o + 7] = 0
    mats[o + 8] = sz * sin
    mats[o + 9] = 0
    mats[o + 10] = sz * cos
    mats[o + 11] = 0
    mats[o + 12] = c.x
    mats[o + 13] = c.y + 0.2
    mats[o + 14] = c.z
    mats[o + 15] = 1
    let col
    if (!night) col = c.kind === 'cab' ? CAB : PAINTS[(c.paint ??= hash(c.id)) % PAINTS.length]
    else if (!lit) col = DARK
    else if (c.kind === 'cab' && !c.fare && (c.state === 'drive' || c.state === 'rank')) col = SIGN
    else {
      // towards the eye: headlights; away: tail lights
      col = (ex - c.x) * sin + (ez - c.z) * cos > 0 ? HEAD : TAIL
    }
    cols[3 * n] = col[0]
    cols[3 * n + 1] = col[1]
    cols[3 * n + 2] = col[2]
    n++
    return true
  }
  function end() {
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    return n
  }
  function dispose() {
    geometry.dispose()
    material.dispose()
    mesh.dispose()
  }
  return { mesh, begin, add, end, dispose }
}

function hash(id) {
  let h = 0
  const s = String(id)
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return h >>> 0
}
