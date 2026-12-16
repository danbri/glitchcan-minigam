// #titancity on the globe frame and streamed by block (docs/titan-world-20261214.md, section 7):
// the sphere placement against geo-frame.js, block plans against the district plan, the block
// stream under the governor, and the merged batches of the world.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Scene, Fog, Vector3 } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { createGovernor } from '../src/engine/governor.js'
import { BLOCK_LOTS, cityBlocks, planBlock, planDistrict } from '../src/worlds/titan-city-plan.js'
import { createCityStream } from '../src/worlds/titan-city-stream.js'
import { fromSphere, onSphere, tiltAt, titanGlobe, TITAN_R } from '../src/worlds/titan-terrain.js'
import { SCALE, titanCity, toTitan } from '../src/worlds/titan-city.js'

const gen = createDriftGen()

test('Drift\'s gnomonic map on the globe frame: onSphere is geo-frame.js to the millimetre', () => {
  const G = titanGlobe(SCALE)
  assert.equal(G.body.id, 'titan')
  assert.ok(Math.abs(G.radius - TITAN_R) < 1e-6)
  for (const [x, z, h] of [[0, 0, 0], [1000, 0, 0], [-221, 48, 4], [7000, -3000, 120], [12000, 12000, 0], [-500000, 200000, 3000]]) {
    const g = toTitan(gen, x, z)
    const a = G.point(g.lon, g.lat, h),
      b = onSphere(x, z, h)
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3, [x, z, h].join())
    const back = fromSphere(b)
    assert.ok(Math.abs(back.x - x) < 1e-6 && Math.abs(back.z - z) < 1e-6 && Math.abs(back.h - h) < 1e-6)
    // up under the point: the tilt turns +y to the body's normal
    const up = new Vector3(0, 1, 0).applyQuaternion(tiltAt(x, z))
    const n = G.upAt(b)
    assert.ok(up.distanceTo(new Vector3(...n)) < 1e-9)
  }
  // 7 km out the ground is 9.5 m under the tangent plane and 3 cm nearer the centre line than the map says
  const p = onSphere(7000, 0, 0)
  assert.ok(Math.abs(p[1] + 9.515) < 0.01 && Math.abs(p[0] - 7000) < 0.05, p.join())
})

test('a block plan has the lots of the district plan, its landmark and each street piece once', () => {
  const district = planDistrict(gen, { centre: [-221, 48], radius: 600, far: 0, tubes: 0 })
  const byId = new Map(district.lots.map((l) => [l.id, l]))
  const S = BLOCK_LOTS * gen.C
  const b = planBlock(gen, Math.floor(-221 / S), Math.floor(48 / S))
  assert.ok(b.lots.length > 40 && b.parts.length > 50, JSON.stringify({ lots: b.lots.length, parts: b.parts.length }))
  for (const l of b.lots) assert.deepEqual(l, byId.get(l.id), l.id)
  assert.ok(b.stalls.length >= 6, 'the night market of market_1')
  // four blocks: no street piece or junction twice
  const seen = new Set(),
    js = new Set()
  for (const [bx, bz] of [[-2, 0], [-1, 0], [-2, 1], [-1, 1]]) {
    const p = planBlock(gen, bx, bz)
    for (const t of p.tubes) {
      const k = t.a.map((v) => v.toFixed(3)).join() + '/' + t.b.map((v) => v.toFixed(3)).join()
      assert.ok(!seen.has(k), k)
      seen.add(k)
      const len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2])
      assert.ok(len > 12.9 && len < 14)
    }
    for (const j of p.junctions) {
      const k = j.x + ',' + j.z
      assert.ok(!js.has(k))
      js.add(k)
    }
  }
  assert.ok(seen.size > 1000)
  // the whole city: about 340 blocks, 16,000 far boxes
  const blocks = cityBlocks(gen)
  assert.ok(blocks.length > 300 && blocks.length < 400, String(blocks.length))
})

test('the block stream: full detail near the eye, far boxes elsewhere, refused when the governor has no room', () => {
  const made = []
  const build = {
    far: (b) => {
      const g = new Group()
      g.userData.vertices = 24
      return g
    },
    detail: (b, plan) => {
      made.push(plan.key)
      return { object: new Group(), vertices: 20000, bytes: 100000 }
    },
  }
  const governor = createGovernor({ tier: 'desktop', vertices: 1_500_000 })
  const s = createCityStream(gen, build, { governor })
  s.update([-221, 48], 2, { perUpdate: 100 })
  const n = s.stats.detailed
  assert.ok(n >= 20 && n <= 60, JSON.stringify(s.stats))
  assert.equal(s.stats.detailed + s.stats.far, s.blocks.filter((b) => b.far).length)
  for (const b of s.blocks.filter((b) => b.shown === 'detail')) assert.ok(b.dist < s.stats.detailRadius + 1)
  // A smaller triangle allowance narrows both bands, even at the same eye.
  const detail = s.stats.detailRadius, near = s.stats.nearRadius
  const original = governor.drawScale
  governor.drawScale = () => 2
  s.update([-221, 48], 2)
  assert.equal(s.stats.detailRadius, detail / 2)
  assert.equal(s.stats.nearRadius, near / 2)
  governor.drawScale = original
  // 2 km up: no detail, all far
  s.update([-221, 48], 2000)
  assert.equal(s.stats.detailed, 0)
  // the quest tier (SSE factor 2) halves the detail radius; a vertex cap refuses detail
  const quest = createGovernor({ tier: 'quest', vertices: 100000 })
  const q = createCityStream(gen, build, { governor: quest })
  q.update([-221, 48], 2, { perUpdate: 100 })
  assert.ok(q.stats.detailRadius < 400 && q.stats.refused > 0 && q.stats.detailed <= 5, JSON.stringify(q.stats))
  s.dispose()
  q.dispose()
})

test('the world: the whole city in a few merged draws, on the globe frame', async () => {
  const scene = new Scene()
  scene.fog = new Fog('#b77a4c', 2, 220)
  const world = { scene, revision: 0, preset: {}, objects: new Map(), pins: [], systems: [], cleanups: [] }
  world.add = (id, o) => (scene.add(o), world.objects.set(id, o), o)
  world.animate = (f) => world.systems.push(f)
  world.pin = (p) => world.pins.push(p)
  world.cleanup = (f) => world.cleanups.push(f)
  const view = await titanCity(world)
  try {
    assert.equal(world.globe.body.id, 'titan')
    assert.equal(world.originOptions.vertical, true)
    // the batches are rebuilt a few chunks a frame (mesh-batch.js time slice): let them catch up
    const camera = new PerspectiveCamera(55, 1.6, 0.05, 8000)
    const controls = { target: new Vector3() }
    camera.position.fromArray(view.camera)
    controls.target.fromArray(view.target)
    for (let i = 0; i < 60 && (i < 3 || world.titanCity.stats().batch.pending); i++) world.stream.update(camera, controls, 0.016)
    const st = world.titanCity.stats()
    assert.ok(st.blocks.detailed >= 20, JSON.stringify(st.blocks))
    // the merged city: a mesh per shape and material in each chunk (4 x 4 blocks of detail, 8 x 8 of far boxes);
    // a detailed block draws its core and one band (near or mid), and its far boxes are hidden
    assert.equal(st.batch.pending, 0)
    assert.ok(st.batch.items === 2 * st.blocks.detailed + st.blocks.far, JSON.stringify({ batch: st.batch, blocks: st.blocks }))
    assert.ok(st.blocks.near >= 1 && st.blocks.near < st.blocks.detailed, JSON.stringify(st.blocks))
    // every draw of the scene that the renderer sees (the source roots are hidden): under the Quest guide's 100
    let draws = 0
    scene.traverseVisible((o) => {
      if (o.isMesh && (o.count ?? 1) > 0) draws++
    })
    assert.ok(draws <= 100, 'draws ' + draws)
    // a camera on the far side of the city brings the detail with it
    camera.position.fromArray(onSphere(2500, -2600, 40).map((v) => v * SCALE))
    controls.target.fromArray(onSphere(2600, -2700, 0).map((v) => v * SCALE))
    for (let i = 0; i < 60; i++) world.stream.update(camera, controls, 0.016)
    const e = world.titanCity.stats()
    assert.ok(e.blocks.detailed >= 20 && Math.hypot(e.eye.x - 2500, e.eye.z + 2600) < 1, JSON.stringify(e))
    assert.ok(e.batch.pending === 0 && e.batch.meshes <= 100, JSON.stringify(e.batch))
    void view
  } finally {
    world.cleanups.forEach((f) => f())
  }
})

test('levels of detail: tube spans follow the same runs with fewer pieces; walkers fade', async () => {
  const { tubeSpans, tubeOff } = await import('../src/worlds/titan-city-plan.js')
  const { createFader } = await import('../src/worlds/titan-city.js')
  const S = BLOCK_LOTS * gen.C
  const b = planBlock(gen, Math.floor(-221 / S), Math.floor(48 / S))
  assert.ok(b.tubeRuns.length > 0)
  // every 13 m piece lies on a run; the spans cover the runs end to end
  const len13 = b.tubes.length * 13
  for (const step of [26, 52]) {
    const spans = tubeSpans(gen, b.tubeRuns, step)
    assert.ok(spans.length < b.tubes.length / (step / 13) + 1e-9 + b.tubeRuns.length * 2, step + ': ' + spans.length)
    const along = spans.reduce((t, p) => t + Math.abs(p.ax === 0 ? p.b[2] - p.a[2] : p.b[0] - p.a[0]), 0)
    assert.ok(Math.abs(along - len13) < 1e-6, along + ' ' + len13)
    for (const p of spans) {
      const kid = p.ax === 0 ? p.k : p.k + 7777
      const a = p.ax === 0 ? p.a[2] : p.a[0]
      const lanes = [0, 1].map((l) => tubeOff(gen, kid, p.ax, l, a)[1])
      assert.ok(lanes.some((y) => Math.abs(y - p.a[1]) < 1e-9), 'span ends on a lane')
    }
  }
  // the fader: a new item comes in from 0, a dropped one goes out to 0 and leaves the list
  const f = createFader()
  f.sync([{ id: 'a' }], true)
  assert.equal(f.list[0].w, 1)
  f.sync([{ id: 'b' }])
  f.step(0.5)
  assert.deepEqual(f.list.map((e) => [e.item.id, e.w]), [['a', 0.5], ['b', 0.5]])
  f.step(0.5)
  assert.deepEqual(f.list.map((e) => [e.item.id, e.w]), [['b', 1]])
})

test('the sky takes its air from the body: Titan keeps its orange haze to 150 km and has a broad orange limb', async () => {
  const { globeData } = await import('../src/engine/gpu-ocean.js')
  const G = titanGlobe(SCALE)
  const data = new Float32Array(128)
  const at = (h) => new Vector3(...G.point(42, 58, h).map((v) => v * SCALE))
  globeData(G, at(100e3), data)
  assert.equal(data[83], 0, 'hazy sky at 100 km')
  assert.ok(Math.abs(data[81] - 0.08) < 1e-6 && data[82] === 1, 'orange limb, 8 % of R')
  globeData(G, at(400e3), data)
  assert.ok(data[83] > 0.3 && data[83] < 0.9, String(data[83]))
  globeData(G, at(800e3), data)
  assert.equal(data[83], 1)
})
