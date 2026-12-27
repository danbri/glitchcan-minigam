import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera } from 'three'
import map from '../public/london/map.json' with { type: 'json' }
import { World } from '../src/engine/world.js'
import { districtRoads, parkRoad } from '../src/worlds/claudio-street.js'
import { mountContact } from '../src/worlds/moglob-contact.js'
import { addTraffic, trafficOptions } from '../src/worlds/moglob-traffic.js'
import { mountStreetCrowd, streetCrowdOptions } from '../src/worlds/street-crowd.js'

// Exercise both the draw and simulation paths, with a stationary substitute
// for the dog so that this test doesn't depend on its choice of route.
async function observe(cut) {
  const world = new World()
  world.renderedBy = 'webgpu'
  world.simulationEye = [148, 4, 165]
  const camera = new PerspectiveCamera(39, 1.2, 0.001, 5000)
  const previous = globalThis.player
  globalThis.player = { camera, canvas: { clientHeight: 960, height: 960 } }
  try {
    const contact = mountContact(world, {})
    const crowd = mountStreetCrowd(world, {
      points: [[145, 186], [152, 143], [179, 148], [172, 191]],
      options: streetCrowdOptions('#moglob?crowd=14'),
      seed: 41,
      spectator: true,
      movers: () => contact.movers(148, 165, 80),
      groundAt: (x, z) => 3.98 + 0.1 * Math.sin(x + z),
    })
    const fleet = await addTraffic(world, {
      filesNear: () => ['park'],
      load: () => districtRoads(map),
      centre: [0, 0],
      roadY: () => 3.98,
      scale: 0.1,
      options: { ...trafficOptions('#moglob?traffic=12&cabs=3&rank=0'), carriageway: parkRoad },
      contact,
    })
    contact.start()
    const samples = []
    let drawn, driver
    for (let i = 0; i <= 120; i++) {
      const distant = cut && i >= 20 && i < 100
      if (distant) camera.position.set(1800, 3000, -1000)
      else camera.position.set(14.8, 0.5, 16.5)
      camera.fov = distant ? 22 : 39
      const view = fleet.view(camera)
      world.step(1 / 30)
      if (i === 0) {
        driver = fleet.traffic.cars.find((c) => c.tier === 'near' && c.state === 'drive')
        const x = driver.x + 8 * Math.sin(driver.yaw), z = driver.z + 8 * Math.cos(driver.yaw)
        contact.add({ id: 'dog', kind: 'dog', x, z, kinematic: true })
      }
      if (i === 1) assert.equal(driver.why, 'obstacle')
      if (i === 60) drawn = [crowd.bodies.counts.people, view.drawn]
      if (i % 30 === 0) samples.push({
        walkers: crowd.system.people.map((p) => [p.x, p.z, p.heading, p.phase, p.activity, p.mind.goal?.kind]),
        cars: fleet.traffic.cars.map((c) => [c.x, c.z, c.v, c.tier, c.link, c.state]),
        contacts: contact.bodies.filter((b) => b.active).map((b) => [b.car, b.vx, b.vz, b.near]),
      })
    }
    return { samples, drawn }
  } finally {
    globalThis.player = previous
    world.dispose()
  }
}

test('Jubilee Park walkers, traffic and contacts keep moving through a cut away and back', async () => {
  const street = await observe(false)
  const away = await observe(true)
  assert.ok(street.drawn.every((n) => n > 0))
  assert.deepEqual(away.drawn, [0, 0])
  assert.notDeepEqual(away.samples[1].walkers, away.samples[3].walkers)
  assert.notDeepEqual(away.samples[1].cars, away.samples[3].cars)
  assert.deepEqual(away.samples, street.samples)
})
