import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { World } from '../src/engine/world.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
import { addDriftTraffic } from '../src/worlds/drift-traffic.js'

test('The shuttle carries a live Lucid body, a triangle mesh and a Gaussian exhaust across the harbour', () => {
  const world = new World()
  try {
    const site = { x: 3392.33, z: -3650.08 }
    const flight = addDriftTraffic(world, site)
    const ship = world.objects.get('harbourShuttle')
    const wings = world.objects.get('harbourWings')
    const trails = world.objects.get('harbourTrails')
    assert.equal(ship.parent, wings.parent)
    assert.equal(ship.parent, trails.parent)
    assert.ok(wings.isMesh && !wings.material.transparent && wings.geometry.attributes.position.count)
    assert.ok(trails.splatCount > 0)
    const document = ship.toLucid()
    assert.deepEqual(sexprToScene(sceneToSexpr(document)), document)
    const point = new Vector3()
    for (const t of [0, 8, 16]) {
      flight.pose(t)
      ship.getWorldPosition(point)
      assert.ok(point.distanceTo(new Vector3(site.x, 25, site.z + (t === 8 ? -23 : 23))) < 1e-6)
      assert.ok(ship.distanceAt(point) < 0)
    }
    world.show('Engine trails', false)
    flight.move({ x: 1937, z: -2431, altitude: 39 })
    ship.getWorldPosition(point)
    assert.ok(point.distanceTo(new Vector3(1937, 39, -2408)) < 1e-6)
    assert.ok(!trails.visible && wings.visible && ship.visible)
    flight.move(site)
    ship.getWorldPosition(point)
    assert.equal(point.y, 25)
    assert.equal(world.layers.get('Shuttles').size, 2)
  } finally {
    world.dispose()
  }
})
