// Test the local build. Set CHROMIUM to use a system Chromium with Playwright.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { driftLots } from '../../../src/worlds/drift-splat-sites.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: [
    '--enable-unsafe-webgpu',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--use-vulkan=swiftshader',
    '--enable-features=Vulkan',
    '--disk-cache-size=1048576',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
  page.setDefaultTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    const file = path.endsWith('/atlas.js')
      ? 'atlas.js'
      : path.endsWith('/heath-human-F.bin')
        ? '../picture-house/heath-human-F.bin'
        : 'index.html'
    return route.fulfill({ path: fileURLToPath(new URL(file, import.meta.url)) })
  })

  // Wait for a new submission and its completion. A failed adapter or shader must fail the test.
  async function frame(after = 0) {
    await page.waitForFunction(
      (n) => window.atlas?.gpu.stats.frames > n || document.querySelector('main.error'),
      after,
    )
    const result = await page.evaluate(async () => {
      await window.atlas?.gpu.device.queue.onSubmittedWorkDone()
      if (document.querySelector('main.error')) throw Error(document.querySelector('#error').textContent)
      return { ...atlas.gpu.stats, ...atlas.pilot.frame(), reading: atlas.reading }
    })
    assert.deepEqual(errors, [])
    return result
  }
  function hit(probe, kind, metres) {
    assert.equal(probe.object, kind)
    assert.ok(Math.abs(probe.range - metres) < 0.02, JSON.stringify(probe))
  }

  if (process.argv.includes('--routes')) {
    for (const query of [
      'site=aster',
      'site=drift',
      'site=grove',
      'site=kraken',
      'lat=90&lon=32',
      'lat=-7&lon=179.99',
    ]) {
      await page.goto('https://atlas.test/?' + query)
      await frame()
      const route = await page.evaluate(async () => {
        const { gpu, site, reading } = atlas
        // The live pilot runs on animation frames. This one advances only when asked.
        const routePilot = new atlas.pilot.constructor(site, reading)
        routePilot.tour()
        let samples = 0,
          minGap = Infinity,
          previous = routePilot.frame().eye
        while (routePilot.run && samples < 200) {
          for (let i = 0; i < 5; i++) routePilot.update(0.05)
          const pose = routePilot.frame()
          const result = await gpu.sense(pose, previous)
          if (result.blocked || !(result.gap > 0))
            throw Error(JSON.stringify({ site: site.id, samples, pose, result }))
          minGap = Math.min(minGap, result.gap)
          previous = pose.eye
          samples++
        }
        return { samples, minGap, view: routePilot.view }
      })
      console.log(query, route)
      assert.equal(route.view, 'ground')
      assert.deepEqual(errors, [])
    }
  }
  await page.goto('https://atlas.test/?site=aster&view=ground')
  const start = await frame()
  assert.ok(start.ice > 0 && start.levels > 0 && start.updates > 0)
  // Project the forward range back into the field. The same stone
  // should be at the surface, within the stopping and packing tolerance.
  assert.equal(start.reading.object, 1)
  const contact = await page.evaluate(async () => {
    const { gpu, pilot, reading } = atlas
    const pose = pilot.frame()
    const eye = pose.eye.map((x, i) => x + reading.range * pose.fw[i])
    const result = await gpu.sense({ ...pose, eye }, pose.eye)
    await gpu.sense(pose)
    return result
  })
  assert.equal(contact.nearest, 1)
  assert.ok(Math.abs(contact.propGap) < 0.003 && contact.blocked)
  console.log('Stone residual in metres', contact.propGap)
  await page.evaluate(() => atlas.redraw())
  const hover = await frame(start.frames)
  await page.evaluate(() => {
    atlas.pilot.turn(0.3, 0)
    atlas.redraw()
  })
  const turn = await frame(hover.frames)
  assert.notDeepEqual(turn.fw, start.fw)
  for (const view of [hover, turn]) {
    assert.deepEqual(view.eye, start.eye)
    assert.equal(view.updates, start.updates)
    assert.equal(view.lastUpdates, 0)
  }

  // Cross the surface in both directions with the same GPU kernel used by free flight.
  const [floor, down, up] = await page.evaluate(async () => {
    const { pilot, gpu, reading } = atlas
    const pose = { ...pilot.frame(), fw: [0, -1, 0] }
    const below = { ...pose, eye: [pose.eye[0], reading.ground - 0.01, pose.eye[2]] }
    return [await gpu.sense(pose), await gpu.sense(below, pose.eye), await gpu.sense(pose, below.eye)]
  })
  hit(floor, 0, 0.34)
  assert.ok(down.blocked && down.altitude < 0 && down.gap < 0)
  assert.ok(!up.blocked && up.altitude > 0 && up.gap > 0)

  // Look west from the cave stop. At y=4, z=8 the tunnel wall is at x ≈ -5.98.
  await page.evaluate(() => {
    atlas.jump('cave')
    atlas.pilot.target.set(-12, 4, 8)
  })
  const cave = await frame(turn.frames)
  hit(cave.reading, 2, 3.88)
  console.log('Aster', start.adapter, start.levels, 'levels,', start.ice, 'ice samples', {
    descentBlocked: down.blocked,
    reverseBlocked: up.blocked,
    floor: floor.range,
    ice: cave.reading.range,
  })

  // Exercise the actual LOD bind group as the finest layer comes and goes.
  const cycle = await page.evaluate(async () => {
    const { gpu, pilot } = atlas
    const pose = pilot.frame()
    // Start away from the cave and ground fixtures so every origin is cold.
    const records = []
    for (const h of [8.7, 4, 2, 1, 0.5, 0.25, 0.5, 1, 2, 4, 8.7]) {
      gpu.render({ ...pose, eye: [512, h, 512] }, h)
      await gpu.device.queue.onSubmittedWorkDone()
      records.push(gpu.stats.lastUpdates)
    }
    return records
  })
  assert.deepEqual(cycle, [9, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0])
  console.log('GPU level fills', cycle.join(','))
  assert.deepEqual(errors, [])
  await page.goto('https://atlas.test/?site=drift')
  const city = await frame()
  const lot = driftLots().find((b) => b.name === 'building:24,-31')
  await page.evaluate(({ x, z, rz }) => {
    atlas.jump('land')
    atlas.pilot.eye.set(x, 20, z + rz + 5)
    atlas.pilot.target.set(x, 20, z)
  }, lot)
  const tower = await frame(city.frames)
  hit(tower.reading, 3, 5)
  console.log('Drift', city.adapter, city.bodies, 'bodies, tower range', tower.reading.range)
  await page.evaluate(() => atlas.jump('orbit'))
  const initialOrbit = await frame(tower.frames)
  await page.evaluate(() => {
    window.originalDevice = atlas.gpu.device
    atlas.turn(Math.PI, 0)
  })
  const opposite = await frame(initialOrbit.frames)
  assert.ok(opposite.eye[1] < -2575000)
  await page.evaluate(() => atlas.jump('orbit'))
  const back = await frame(opposite.frames)
  await page.mouse.click(179, 120)
  await page.waitForURL(/lat=.*lon=.*tour=1/)
  await frame(back.frames)
  assert.ok(await page.evaluate(() => window.originalDevice === atlas.gpu.device))
  const dest = await page.evaluate(() => [atlas.site.id, atlas.site.lat, atlas.site.lon, !!atlas.pilot.run])
  assert.equal(dest[0], 'custom')
  assert.ok(dest[2] > 42.04 && dest[3])
  console.log('Globe tap', dest)

  await page.goto('https://atlas.test/?site=market&time=2')
  const night = await frame()
  assert.equal(night.market.actors, 10)
  assert.equal(night.market.anaTriangles, 41320)
  assert.ok(night.market.primitives >= 1548)
  hit(night.reading, 8, 8.841)
  // Stop just inside the first surface, then retreat over the same segment.
  // The held frame must be restored before another draw.
  const results = await page.evaluate(async () => {
    const { gpu, pilot } = atlas
    const saved = { ...pilot.frame(), time: 2 }
    const samples = {}
    for (const [label, x, y, z, time] of [
      ['glove', -0.5, 1.18, 4, 2.4],
      ['lowered', -0.5, 1.18, 4, 0.1],
      ['Ana', -0.89, 1.18, 4, 2],
      ['Parkie', 1.43, 1.48, 4, 2],
      ['coat', -1.92, 1.18, 4, 2],
      ['android', 3.23, 1.3, 4, 2],
      ['booth', 4.1, 0.8, 0.7, 2],
      ['dragon', -1.35, 1.65, 6, 2],
      ['changed', 0, 1.22, 9.05, 5],
    ]) {
      const pose =
        label === 'changed'
          ? { ...saved, time }
          : { ...saved, eye: [x, y, z], fw: [0, 0, -1], rt: [1, 0, 0], up: [0, 1, 0], time }
      const { object, range } = await gpu.sense(pose)
      const to = { ...pose, eye: pose.eye.map((p, i) => p + (range + 0.012) * pose.fw[i]) }
      const approach = await gpu.sense(to, pose.eye)
      const away = await gpu.sense(pose, to.eye)
      samples[label] = { object, range, blocked: approach.blocked, exit: away.blocked }
    }
    await gpu.sense(saved)
    return samples
  })
  console.log('Orchid', results)
  for (const [label, kind, distance] of [
    // Same world ray. At 0.1 s it clears Ana and reaches Squibb behind her.
    ['glove', 7, 1.023],
    ['lowered', 8, 6.064],
    ['Ana', 7, 1.011],
    ['Parkie', 9, 1.937],
    ['coat', 12, 2.198],
    ['android', 13, 2.474],
    ['booth', 14, 1.01],
    ['dragon', 8, 7.161],
    ['changed', 8, 8.493],
  ]) {
    hit(results[label], kind, distance)
    assert.ok(results[label].blocked && !results[label].exit, label)
  }
  await page.locator('[data-view=gate]').click()
  const close = await frame(night.frames)
  assert.equal(close.reading.object, 8)
  assert.equal(await page.locator('#tour span').textContent(), 'Play')
  await page.locator('[data-view=ana]').click()
  const portrait = await frame(close.frames)
  console.log('Ana portrait', portrait.reading)
  hit(portrait.reading, 7, 0.865)
  await page.locator('#tour').click()
  const live = await frame(portrait.frames)
  await frame(live.frames)
  assert.equal(await page.locator('#tour span').textContent(), 'Pause')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
