import test from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, Matrix4, PerspectiveCamera, Sphere, Vector3, WebGPUCoordinateSystem } from 'three'
import { mirrorPortal, waterRects } from '../src/engine/mirror-portal.js'
import { drawController } from '../src/engine/governor.js'
import { patchGeometry } from '../src/engine/terrain.js'

function rng(seed) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

// The main camera and its mirror camera as gpu-world.js makes them (plane y = surface).
function cameras(position, target, surface = 0) {
  const camera = new PerspectiveCamera(50, 1.6, 0.5, 9000)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.position.copy(position)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const reflected = camera.clone()
  const t = camera.getWorldDirection(new Vector3()).add(camera.position)
  t.y = 2 * surface - t.y
  reflected.position.y = 2 * surface - camera.position.y
  reflected.up.set(0, -1, 0)
  reflected.lookAt(t)
  reflected.updateMatrixWorld()
  const vp = (c) => new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
  return { camera, main: vp(camera), mirror: vp(reflected) }
}

test('waterRects: even-odd land with a dock; narrow water kept by growing', () => {
  // Land: a 100 x 100 square with a 10 x 60 dock cut into it (hole ring).
  const land = [
    [0, 0, 100, 0, 100, 100, 0, 100],
    [45, 20, 55, 20, 55, 80, 45, 80],
  ]
  const box = { x0: -20, z0: -20, x1: 120, z1: 120 }
  const rects = waterRects(land, box, 5, 0)
  const wetAt = (x, z) => rects.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)
  assert.ok(wetAt(-10, 50) && wetAt(110, 50), 'water around the land')
  assert.ok(wetAt(50, 50), 'the dock')
  assert.ok(!wetAt(20, 50) && !wetAt(80, 80), 'land')
  // A channel 3 wide, narrower than the 5 cell: lost without growing, kept with one cell.
  const channel = [[0, 0, 48, 0, 48, 100, 0, 100], [51, 0, 100, 0, 100, 100, 51, 100]]
  const at = (r, x, z) => r.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)
  assert.ok(at(waterRects(channel, { x0: 0, z0: 0, x1: 100, z1: 100 }, 5, 1), 49.5, 50))
})

test('Mirror portal: every mirror point the visible water shows is inside the cut frustum', () => {
  const rand = rng(7)
  const water = [
    [-200, -40, 300, 40],
    [80, 40, 120, 160],
  ]
  const frustum = new Frustum(),
    cut = new Frustum()
  let kept = 0,
    shown = 0,
    culled = 0,
    views = 0
  for (let v = 0; v < 40; v++) {
    const eye = new Vector3(rand() * 600 - 300, 20 + rand() * 400, rand() * 600 - 300)
    const { main, mirror } = cameras(eye, new Vector3(rand() * 200 - 100, 0, rand() * 200 - 100))
    const portal = mirrorPortal(water, 0, main, mirror, { margin: [0, 0] })
    if (!portal || portal.empty) continue
    views++
    frustum.setFromProjectionMatrix(main, WebGPUCoordinateSystem)
    cut.setFromProjectionMatrix(portal.vp, WebGPUCoordinateSystem)
    for (let i = 0; i < 3000; i++) {
      const p = new Vector3(rand() * 2400 - 1200, rand() * 300, rand() * 2400 - 1200)
      // Its image under the water, seen by the main camera through the plane.
      const image = new Vector3(p.x, -p.y, p.z)
      const s = eye.y / (eye.y + p.y)
      const hit = eye.clone().lerp(image, s)
      const throughWater = water.some(([a, b, c, d]) => hit.x >= a && hit.x <= c && hit.z >= b && hit.z <= d)
      const inCut = cut.containsPoint(p) && portal.visible(new Sphere(p, 0.5))
      if (frustum.containsPoint(image) && frustum.containsPoint(hit) && throughWater) {
        shown++
        assert.ok(inCut, 'a point shown in the water is outside the cut frustum')
      }
      if (inCut) kept++
      else culled++
    }
  }
  assert.ok(views > 10, 'views ' + views)
  assert.ok(shown > 200, 'shown ' + shown)
  assert.ok(culled > kept * 0.2, JSON.stringify({ kept, culled }))
})

test('Mirror portal: empty with no water in view; none when the water fills the view', () => {
  const { main, mirror } = cameras(new Vector3(0, 50, 0), new Vector3(0, 0, -100))
  assert.deepEqual(mirrorPortal([[500, 500, 600, 600]], 0, main, mirror), { empty: true })
  const all = mirrorPortal([[-1e5, -1e5, 1e5, 1e5]], 0, main, mirror)
  assert.ok(all.visible(new Sphere(new Vector3(0, 30, -300), 5)), 'water everywhere: all kept')
  // A thin canal in front: a tower beside it is kept, one far to the side is not.
  const canal = mirrorPortal([[-5, -400, 5, -60]], 0, main, mirror, { margin: [0, 0] })
  assert.ok(canal.visible(new Sphere(new Vector3(0, 20, -200), 5)))
  assert.ok(!canal.visible(new Sphere(new Vector3(150, 5, -200), 3)))
})

test('Terrain patches report where the water plane shows through them', () => {
  const frame = { toLocal: (lon, lat, h = 0) => [lon * 1000, h, -lat * 1000] }
  // Ground falls from +5 m in the west to -5 m in the east.
  const g = patchGeometry({ bounds: [0, 0, 1, 1], seg: 8, frame, heightAt: (lon) => 5 - 10 * lon, geoid: () => 0, wetLevel: 0 })
  assert.ok(g.wet.length > 0)
  for (const [x0, , x1] of g.wet) assert.ok(x0 >= 375 && x1 <= 1000, 'boxes in the east half: ' + [x0, x1])
  assert.equal(patchGeometry({ bounds: [0, 0, 1, 1], seg: 8, frame, heightAt: () => 5, geoid: () => 0, wetLevel: 0 }).wet, null)
})

test('Drawn-triangle controller: raises the error factor over budget, settles, steps back under 0.6', () => {
  let now = 0
  const c = drawController({ budget: 600_000, clock: () => now, settleMs: 500, minReports: 3 })
  // Fake layer: triangles = fixed + adjustable / scale^2.
  const drawn = () => 300_000 + 900_000 / c.scale ** 2
  for (let i = 0; i < 200; i++) {
    now += 100
    c.report(drawn())
  }
  assert.ok(drawn() <= 600_000, 'inside the budget: ' + drawn())
  assert.ok(c.scale > 1.5 && c.scale < 3, 'scale ' + c.scale)
  const steps = c.stats().steps
  for (let i = 0; i < 100; i++) {
    now += 100
    c.report(drawn())
  }
  assert.equal(c.stats().steps, steps, 'no oscillation once inside')
  // The view gets cheaper: back to 1.
  for (let i = 0; i < 300; i++) {
    now += 100
    c.report(100_000)
  }
  assert.equal(c.scale, 1)
  // No budget: never moves.
  const off = drawController({ clock: () => now })
  for (let i = 0; i < 50; i++) {
    now += 1000
    off.report(5e6)
  }
  assert.equal(off.scale, 1)
})
