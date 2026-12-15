// The geometry of the person's navigation (src/engine/nav-math.js,
// docs/navigation-20261215.md): pan keeps the grabbed point under the finger,
// zoom keeps the point under the cursor, orbit about a pivot keeps the pivot,
// the ground guard, globe pan, twist, release velocity and the wheel kinds.
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import {
  NAV,
  angleDiff,
  decayStep,
  guarded,
  lift,
  orbitAbout,
  panPlane,
  panSphere,
  polarOf,
  project,
  releaseVelocity,
  screenRay,
  trimVelocity,
  twistAbout,
  twoOf,
  wheelKind,
  zoomAbout,
} from '../src/engine/nav-math.js'

const W = 390,
  H = 844
const UP = new Vector3(0, 1, 0)

function rig(eye = [0, 40, 80], target = [0, 0, 0]) {
  const camera = new PerspectiveCamera(50, W / H, 0.1, 5000)
  const pose = { eye: new Vector3(...eye), target: new Vector3(...target) }
  const apply = () => {
    camera.position.copy(pose.eye)
    camera.up.copy(UP)
    camera.lookAt(pose.target)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
  }
  apply()
  return { camera, pose, apply }
}
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, (msg ?? '') + ' ' + a + ' vs ' + b)

// The ground point under a pixel (plane y = 0).
function groundUnder(camera, x, y) {
  const r = screenRay(camera, x, y, W, H)
  const t = -r.origin.y / r.direction.y
  return r.origin.clone().addScaledVector(r.direction, t)
}

test('pan on the ground plane keeps the grabbed point under the finger', () => {
  const { camera, pose, apply } = rig()
  const G = groundUnder(camera, 200, 600)
  // the finger moves from (200, 600) to (260, 450) in three moves
  for (const [x, y] of [
    [220, 560],
    [240, 500],
    [260, 450],
  ]) {
    panPlane(pose, G, UP, screenRay(camera, x, y, W, H), 5000)
    apply()
    const p = project(camera, G, W, H)
    near(p.x, x, 1e-6, 'x')
    near(p.y, y, 1e-6, 'y')
  }
  // in the plane of the ground: the eye height does not change
  near(pose.eye.y, 40, 1e-9, 'eye height')
  near(pose.target.y, 0, 1e-9, 'target height')
})

test('pan near the horizon stays bounded', () => {
  const { camera, pose, apply } = rig([0, 2, 50], [0, 1.9, 0])
  const G = groundUnder(camera, 195, 700)
  const before = pose.eye.clone()
  const shift = panPlane(pose, G, UP, screenRay(camera, 195, 10, W, H), 300)
  apply()
  assert.ok(shift, 'a shift')
  assert.ok(pose.eye.distanceTo(before) <= 300 + 60, 'bounded: ' + pose.eye.distanceTo(before))
  near(pose.eye.y, 2, 1e-9, 'stays in the plane')
})

test('zoom about a point keeps it at its pixel and stops short of it', () => {
  const { camera, pose, apply } = rig()
  const P = groundUnder(camera, 120, 520)
  const px = project(camera, P, W, H)
  const f = zoomAbout(pose, P, 0.5, { minRange: 5, minDist: 1, maxDist: 1000 })
  apply()
  assert.equal(f, 0.5)
  const p2 = project(camera, P, W, H)
  near(p2.x, px.x, 1e-6)
  near(p2.y, px.y, 1e-6)
  // in a long way: stops at minRange
  for (let i = 0; i < 40; i++) zoomAbout(pose, P, 0.5, { minRange: 5, minDist: 1, maxDist: 1000 })
  near(pose.eye.distanceTo(P), 5, 1e-6, 'min range')
  // out: eye-target distance capped
  for (let i = 0; i < 40; i++) zoomAbout(pose, P, 2, { minRange: 5, minDist: 1, maxDist: 1000 })
  near(pose.eye.distanceTo(pose.target), 1000, 1e-6, 'max dist')
})

test('zoom under the minimum orbit distance moves the target on along the line of sight', () => {
  const { pose } = rig([0, 10, 10], [0, 0, 0])
  const P = new Vector3(0, 5, 5) // between eye and target
  const dir0 = pose.target.clone().sub(pose.eye).normalize()
  zoomAbout(pose, P, 0.1, { minRange: 0.1, minDist: 8, maxDist: 100 })
  near(pose.eye.distanceTo(pose.target), 8, 1e-9)
  const dir1 = pose.target.clone().sub(pose.eye).normalize()
  near(dir0.dot(dir1), 1, 1e-12, 'same view')
})

test('orbit about a pivot: the pivot stays, its pixel stays for a yaw, the polar limits hold', () => {
  const { camera, pose, apply } = rig()
  const P = groundUnder(camera, 250, 500) // a tapped pivot, not the target
  const px = project(camera, P, W, H)
  const r0 = pose.eye.distanceTo(P)
  orbitAbout(pose, P, UP, 0.7, 0, { minPolar: 0.1, maxPolar: Math.PI / 2 })
  apply()
  near(pose.eye.distanceTo(P), r0, 1e-9, 'distance to pivot')
  const p2 = project(camera, P, W, H)
  near(p2.x, px.x, 1e-6, 'pixel x')
  near(p2.y, px.y, 1e-6, 'pixel y')
  // a pitch keeps the distance to the pivot
  orbitAbout(pose, P, UP, 0, 0.2, { minPolar: 0.1, maxPolar: Math.PI / 2 })
  near(pose.eye.distanceTo(P), r0, 1e-9, 'distance after pitch')
  // a big pitch down stops at maxPolar
  orbitAbout(pose, P, UP, 0, -10, { minPolar: 0.1, maxPolar: Math.PI / 2 })
  near(polarOf(pose, UP), Math.PI / 2, 1e-9, 'max polar')
  orbitAbout(pose, P, UP, 0, 10, { minPolar: 0.1, maxPolar: Math.PI / 2 })
  near(polarOf(pose, UP), 0.1, 1e-9, 'min polar')
})

test('a drag to the right turns the eye clockwise seen from above (the scene follows the finger)', () => {
  const { pose } = rig([0, 10, 50], [0, 0, 0])
  const dx = 50
  orbitAbout(pose, pose.target.clone(), UP, -dx * NAV.ROT, 0)
  assert.ok(pose.eye.x < 0, 'the eye moves to -x: ' + pose.eye.x)
})

test('the ground guard: orbit never takes the eye under the ground', () => {
  const { pose } = rig([0, 3, 30], [0, 2, 0])
  const P = new Vector3(0, 2, 0)
  const ground = (x, z) => 0.5 * Math.sin(x * 0.1) // rolling ground
  const clearOf = (e) => e.y - ground(e.x, e.z) - 1
  const k = guarded(pose, (p, f) => orbitAbout(p, P, UP, 0, -1.2 * f, { maxPolar: Math.PI }), clearOf)
  assert.ok(k > 0 && k < 1, 'part of the move: ' + k)
  assert.ok(clearOf(pose.eye) >= -1e-6, 'clear: ' + clearOf(pose.eye))
  // from below the clearance only a rising move is kept
  const low = { eye: new Vector3(0, 0.2, 10), target: new Vector3(0, 0, 0) }
  const k2 = guarded(low, (p, f) => p.eye.y -= 0.1 * f, clearOf)
  assert.equal(k2, 0)
  near(low.eye.y, 0.2, 1e-12)
  // a pan into rising ground lifts eye and target together
  const pan = { eye: new Vector3(0, 0.5, 0), target: new Vector3(0, -1, -10) }
  lift(pan, clearOf, UP)
  near(clearOf(pan.eye), 0, 1e-12)
  near(pan.target.y, -0.5, 1e-12)
})

test('globe pan: the grabbed point on the sphere stays under the finger', () => {
  const R = 1000
  const C = new Vector3(0, -R, 0)
  const { camera, pose, apply } = rig([0, 400, 600], [0, 0, 0])
  // the grabbed point: the sphere under pixel (195, 500)
  const r0 = screenRay(camera, 195, 500, W, H)
  const oc = r0.origin.clone().sub(C)
  const b = oc.dot(r0.direction),
    c = oc.lengthSq() - R * R
  const G = r0.origin.clone().addScaledVector(r0.direction, -b - Math.sqrt(b * b - c))
  const alt0 = pose.eye.distanceTo(C)
  for (const [x, y] of [
    [215, 470],
    [240, 430],
  ]) {
    panSphere(pose, C, G, screenRay(camera, x, y, W, H))
    // the globe camera keeps up = the normal under the target
    camera.position.copy(pose.eye)
    camera.up.copy(pose.target.clone().sub(C).normalize())
    camera.lookAt(pose.target)
    camera.updateMatrixWorld()
    const p = project(camera, G, W, H)
    near(p.x, x, 2, 'x')
    near(p.y, y, 2, 'y')
  }
  near(pose.eye.distanceTo(C), alt0, 1e-6, 'altitude kept')
  void apply
})

test('twist turns the scene with the fingers about the point between them', () => {
  // looking straight down from above
  const camera = new PerspectiveCamera(50, W / H, 0.1, 5000)
  const pose = { eye: new Vector3(0, 100, 0), target: new Vector3(0, 0, 0) }
  const put = () => {
    camera.position.copy(pose.eye)
    camera.up.set(0, 0, -1)
    camera.lookAt(pose.target)
    camera.updateMatrixWorld()
  }
  put()
  const P = new Vector3(0, 0, 0)
  const Q = new Vector3(20, 0, 0) // right of the middle on the screen
  const a0 = (() => {
    const p = project(camera, Q, W, H)
    return Math.atan2(p.y - H / 2, p.x - W / 2)
  })()
  // the fingers turn clockwise on the screen by 0.3 rad (screen angle grows, y down)
  const a = 0.3
  twistAbout(pose, P, UP, a)
  // the camera turns with the eye: its up turns too
  const upNow = new Vector3(0, 0, -1).applyAxisAngle(UP, a)
  camera.position.copy(pose.eye)
  camera.up.copy(upNow)
  camera.lookAt(pose.target)
  camera.updateMatrixWorld()
  const p = project(camera, Q, W, H)
  const a1 = Math.atan2(p.y - H / 2, p.x - W / 2)
  near(angleDiff(a1, a0), a, 1e-6, 'the point turns with the fingers')
})

test('two pointers: middle, distance, angle', () => {
  const t = twoOf({ x: 0, y: 0 }, { x: 30, y: 40 })
  assert.deepEqual([t.x, t.y, t.d], [15, 20, 50])
  near(t.a, Math.atan2(40, 30), 1e-12)
})

test('release velocity: last 80 ms; none when the finger stopped; slow parts trimmed', () => {
  const s = []
  for (let i = 0; i < 10; i++) s.push({ t: i * 16, yaw: 0.02, pitch: 0.001, zoom: 0, twist: 0, pan: new Vector3(1, 0, 0) })
  const v = releaseVelocity(s, 9 * 16 + 5)
  assert.ok(v)
  // 6 samples in the last 80 ms (t >= 64), span 80 + 16 ms
  near(v.yaw, (6 * 0.02) / 0.096, 1e-9)
  near(v.pan.x, 6 / 0.096, 1e-9)
  assert.equal(releaseVelocity(s, 9 * 16 + 200), null, 'stopped before the lift')
  const t = trimVelocity(v, 100)
  assert.equal(t.pitch, 0, 'slow pitch dropped')
  assert.ok(t.yaw > 0)
  assert.equal(trimVelocity(releaseVelocity(s.map((x) => ({ ...x, yaw: 0.0001, pan: null })), 150), 100), null)
})

test('inertia decay: displacement converges to v tau', () => {
  let v = 1,
    x = 0
  for (let i = 0; i < 600; i++) {
    const { k, e } = decayStep(1 / 60)
    x += v * k
    v *= e
  }
  near(x, NAV.TAU, 1e-6)
})

test('wheel kinds: pinch, mouse wheel, trackpad scroll', () => {
  assert.equal(wheelKind({ ctrlKey: true, deltaY: 3.2, deltaX: 0, deltaMode: 0 }), 'pinch')
  assert.equal(wheelKind({ deltaY: 100, deltaX: 0, deltaMode: 0 }), 'wheel')
  assert.equal(wheelKind({ deltaY: -120, deltaX: 0, deltaMode: 0 }), 'wheel')
  assert.equal(wheelKind({ deltaY: 3, deltaX: 0, deltaMode: 1 }), 'wheel')
  assert.equal(wheelKind({ deltaY: 4.000244140625 * 3, deltaX: 0, deltaMode: 0 }), 'wheel')
  assert.equal(wheelKind({ deltaY: 2.5, deltaX: 0, deltaMode: 0 }), 'pan')
  assert.equal(wheelKind({ deltaY: 7, deltaX: 0, deltaMode: 0 }), 'pan')
  assert.equal(wheelKind({ deltaY: 40, deltaX: 3, deltaMode: 0 }), 'pan')
})
