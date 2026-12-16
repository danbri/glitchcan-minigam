import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { towerGeometry } from '../src/worlds/london.js'
import { londonContext } from '../src/worlds/london-context.js'
import { gapMesh, gapMinor } from '../src/worlds/moglob-gap.js'
import { mountStreetCrowd, streetCrowdOptions } from '../src/worlds/street-crowd.js'
import { wharfDetail } from '../src/worlds/wharf-detail.js'
import { createGovernor } from '../src/engine/governor.js'
import context from '../public/london/context.json' with { type: 'json' }
import map from '../public/london/map.json' with { type: 'json' }

function checkRanges(g) {
  let next = 0
  const v = new Vector3()
  for (const r of g.userData.ranges) {
    assert.equal(r.start, next)
    assert.ok(r.count > 0 && r.count % 3 === 0)
    for (let i = 0; i < r.count; i++) {
      v.fromBufferAttribute(g.attributes.position, g.index.getX(next++))
      assert.ok(v.distanceTo(r.sphere.center) <= r.sphere.radius + 1e-6)
    }
  }
  assert.equal(next, g.index.count)
}

test('The district grid keeps every tower face, its winding and all window attributes', () => {
  const sun = [0.77, 0.43, -0.67]
  const original = towerGeometry(map, sun, false)
  const ranged = towerGeometry(map, sun, true)
  function triangles(g) {
    const ids = []
    for (let i = 0; i < g.index.count; i += 3) ids.push(g.index.array.subarray(i, i + 3).join(','))
    return ids.sort()
  }
  for (const part of ['walls', 'tops']) {
    const g = ranged[part], old = original[part]
    checkRanges(g)
    assert.ok(g.userData.ranges.length > 1)
    assert.ok(g.userData.ranges.every(r => !r.minor))
    assert.deepEqual(triangles(g), triangles(old))
    for (const [name, attr] of Object.entries(old.attributes))
      assert.deepEqual(g.attributes[name].array, attr.array)
  }
})

test('Outer London keeps all its triangles in bounded ranges, with the skyline first', () => {
  const plain = londonContext(context).geometry
  const g = londonContext(context, () => 90).geometry
  assert.equal(plain.userData.ranges, undefined)
  assert.equal(g.userData.minorDistance(), 90)
  assert.equal(g.index.count, plain.index.count)
  assert.deepEqual(g.attributes.position.array, plain.attributes.position.array)
  checkRanges(g)
  const firstMinor = g.userData.ranges.findIndex((r) => r.minor)
  assert.ok(firstMinor > 0 && g.userData.ranges.slice(firstMinor).every((r) => r.minor))
  // A tall tower and a broad low shed must both stay visible at long range.
  const small = [0, 0, 100, 0, 100, 100, 0, 100]
  const broad = [0, 0, 500, 0, 500, 400, 0, 400]
  const buildings = [[10, 0, small], [30, 0, small], [10, 0, broad]]
  const ranges = londonContext({ buildings }, () => 0).geometry.userData.ranges
  assert.deepEqual(ranges.map((r) => [r.minor, r.count]), [[false, 60], [true, 30]])
  const gap = gapMesh(buildings.map(([h, f, ring], i) => [h, f, i, ring]), () => 4, null, { minor: gapMinor('major') })
  checkRanges(gap.mesh.geometry)
  gap.reground(() => 120)
  checkRanges(gap.mesh.geometry)
})

test('Wharf fittings read the current reach without changing street trees', () => {
  let reach = Infinity
  const root = wharfDetail(map, false, () => reach)
  const fittings = root.getObjectByName('Street and rooftop fittings')
  assert.equal(fittings.userData.maxDistance(), Infinity)
  reach = 60
  assert.equal(fittings.userData.maxDistance(), 60)
  assert.equal(root.getObjectByName('London planes · leaf sprays').userData.maxDistance, undefined)
})

test('Draw pressure changes the far bake threshold, preserves the near bands and restores the base', () => {
  const gov = createGovernor({ tier: 'quest' })
  const world = { add() {}, cleanup() {}, animate(f) { this.tick = f }, revision: 0 }
  const crowd = mountStreetCrowd(world, {
    points: [[0, 0], [200, 0], [200, 120], [0, 120]],
    drawScale: gov.drawScale,
    options: streetCrowdOptions('#moglob', 'quest'),
  })
  const before = { ...crowd.system.lod }
  for (let i = 0; i < 3; i++) gov.drawn(900000)
  world.tick(0, 1 / 72)
  const lod = crowd.system.lod
  assert.ok(lod.farPx > before.farPx && lod.farPx <= before.midPx)
  assert.deepEqual(lod, { ...before, farPx: before.farPx * gov.drawScale() })
  const raised = lod.farPx
  world.tick(0, 1 / 72)
  assert.equal(lod.farPx, raised)
  gov.setLimits({ triangles: Infinity })
  world.tick(0, 1 / 72)
  assert.deepEqual(lod, before)
  crowd.bodies.dispose()
  crowd.system.dispose()
})
