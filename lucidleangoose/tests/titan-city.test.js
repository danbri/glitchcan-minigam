// #titancity: Drift City rebuilt on the engine (docs/titan-world-20261214.md).
// The plan, the landscape, the people, the coordinates and the tool surface,
// in Node with a stand-in world (no GPU).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Fog, PerspectiveCamera, Scene, Vector3 } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { titanSkyAt } from '../src/engine/titan-time.js'
import { BLOCK_LOTS, planBlock, planDistrict, tubeOff, TUBE_Y } from '../src/worlds/titan-city-plan.js'
import { createTitanTerrain, curvatureDrop, fromSphere, onSphere, TITAN_R, titanGlobe } from '../src/worlds/titan-terrain.js'
import { residents, walkerAt, route } from '../src/worlds/titan-people.js'
import { bakeTitanForm, TITAN_FORMS } from '../src/worlds/titan-forms.js'
import {
  cityGraph,
  DEFAULT_INSTANT,
  DISTRICT,
  fromTitan,
  HAZE_HIGH,
  iauToLocal,
  lanternStrings,
  SCALE,
  smogOf,
  STRING,
  skyAt,
  titanCity,
  toTitan,
} from '../src/worlds/titan-city.js'

const gen = createDriftGen()
const plan = planDistrict(gen, DISTRICT)

test('the city centre is Drift City at 58 N, 42 E (IAU_2015:60600), and the gnomonic map goes both ways', () => {
  const c = toTitan(gen, 0, 0)
  assert.ok(Math.abs(c.lat - 58) < 1e-9 && Math.abs(c.lon - 42) < 1e-9, JSON.stringify(c))
  for (const [x, z] of [[-221, 48], [5000, -3000], [-12000, 9000]]) {
    const g = toTitan(gen, x, z)
    const back = fromTitan(gen, g.lon, g.lat)
    assert.ok(Math.hypot(back[0] - x, back[1] - z) < 1e-3, x + ',' + z + ' -> ' + back)
  }
  // 1 km east is 1 km on the 2,575 km sphere: about 0.0412 degrees of longitude at 58 N
  const e = toTitan(gen, 1000, 0)
  const km = ((e.lon - 42) * Math.PI) / 180 * TITAN_R * Math.cos((58 * Math.PI) / 180)
  assert.ok(Math.abs(km - 1000) < 2, String(km))
  assert.equal(fromTitan(gen, 42 + 180, -58), null)
})

test('the Sun of titan-utc in local axes agrees with its azimuth and elevation', () => {
  const s = skyAt(gen, DEFAULT_INSTANT)
  const r = titanSkyAt(Date.parse(DEFAULT_INSTANT), 42, 58)
  const local = iauToLocal(gen, r.sun)
  assert.ok(Math.abs(Math.asin(local[1]) * 180 / Math.PI - r.sun_elevation_deg) < 0.05)
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(local[i] - s.sun[i]) < 2e-3, i + ': ' + local + ' vs ' + s.sun)
  assert.equal(s.look, 'day')
  assert.ok(r.sun_elevation_deg > 20)
  assert.throws(() => skyAt(gen, 'not a time'), RangeError)
})

test('the district plan: buildings, tubes beside city lots, market stalls, signs, a skyline', () => {
  const st = plan.stats
  assert.ok(st.lots > 1000 && st.parts > 1500, JSON.stringify(st))
  assert.ok(st.tubes > 1000 && st.junctions > 100 && st.stalls >= 6 && st.signs > 100 && st.far > 1000, JSON.stringify(st))
  for (const p of plan.parts) assert.ok([p.x, p.y, p.z, p.sx, p.sy, p.sz].every(Number.isFinite), JSON.stringify(p))
  // every tube piece is 13 m along its street and about TUBE_Y up
  for (const t of plan.tubes.slice(0, 500)) {
    const len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1], t.b[2] - t.a[2])
    assert.ok(len > 12.9 && len < 14, String(len))
    assert.ok(Math.abs(t.a[1] - TUBE_Y) <= 2.5)
  }
  const off = tubeOff(gen, 3, 0, 1, 100)
  assert.equal(off.length, 2)
  // the market at Drift's market_1 is in the plan
  assert.ok(plan.stalls.some((s) => Math.hypot(s.x - -221, s.z - 87) < 30))
  // the posters include the Org's notices (poster 4: sign off, 5: the emblem)
  assert.ok(plan.signs.some((s) => s.kind === 'poster'))
  // ids are Drift's lot addresses
  assert.match(plan.lots[0].id, /^building:-?\d+,-?\d+$/)
})

test('the landscape pyramid: refines near the eye, curvature applied, the city floor flat', () => {
  const terrain = createTitanTerrain(gen)
  terrain.update([-221, 30, 48], 600)
  assert.ok(terrain.stats.drawn > 10 && terrain.stats.maxLevel === 5, JSON.stringify(terrain.stats))
  const g0 = terrain.groundAt(-221, 48)
  assert.ok(Math.abs(g0 + curvatureDrop(-221, 48)) < 0.01, String(g0))
  // 10 km out the sphere drops about 19.4 m
  assert.ok(Math.abs(curvatureDrop(10000, 0) - 1e8 / (2 * TITAN_R)) < 1e-9)
  terrain.dispose()
})

test('people: each has a home and a workplace in the plan, and walks between them on the pavements', () => {
  const people = residents(gen, plan.lots, 60)
  assert.equal(people.length, 60)
  const ids = new Set(plan.lots.map((l) => l.id))
  for (const p of people) {
    assert.ok(ids.has(p.home) && ids.has(p.work), p.id)
    assert.match(p.id, /^person:\d+$/)
  }
  const p = people[0]
  const { walk, atWork, cycle, offset } = p.timetable
  const start = walkerAt(p, -offset)
  assert.equal(start.at, 'to work')
  const there = walkerAt(p, -offset + walk + atWork / 2)
  assert.equal(there.at, 'at work')
  const end = p.route.pts.at(-1)
  assert.ok(Math.hypot(there.x - end[0], there.z - end[1]) < 1e-6)
  assert.ok(walkerAt(p, -offset + cycle - 1).at === 'at home')
  // routes run along street lines, axis by axis
  const r = route(gen, plan.lots.find((l) => l.id === p.home), plan.lots.find((l) => l.id === p.work))
  for (let i = 1; i < r.pts.length; i++) assert.ok(r.pts[i][0] === r.pts[i - 1][0] || r.pts[i][1] === r.pts[i - 1][1])
  const graph = cityGraph(plan, people)
  assert.ok(graph.buildings.get(p.home).homes.includes(p.id))
  assert.ok(graph.buildings.get(p.work).workers.includes(p.id))
})

test('the baked SDF forms give indexed triangle meshes', () => {
  for (const name of Object.keys(TITAN_FORMS)) {
    const b = bakeTitanForm(name, 16)
    assert.ok(b.positions.length > 100 && b.indices.length % 3 === 0, name)
  }
})

// A stand-in world and player: enough of world.js and player.js for the world to build and its tools to run.
function standIn() {
  const scene = new Scene()
  scene.fog = new Fog('#b77a4c', 2, 220)
  const world = {
    scene,
    revision: 0,
    preset: {},
    objects: new Map(),
    pins: [],
    systems: [],
    cleanups: [],
    add(id, o) {
      scene.add(o)
      this.objects.set(id, o)
      return o
    },
    animate(f) {
      this.systems.push(f)
    },
    pin(p) {
      this.pins.push(p)
    },
    cleanup(f) {
      this.cleanups.push(f)
    },
  }
  return world
}

test('the world builds without a GPU, and its tools speak IAU_2015:60600 and titan-utc', async () => {
  const world = standIn()
  const view = await titanCity(world)
  assert.equal(world.expedition, undefined, 'the world must not use the expedition frame path')
  assert.ok(world.titanCity && world.stream?.update)
  assert.equal(view.label, 'Night market')
  assert.ok(view.viewpoints.length >= 6)
  assert.ok(world.pins.length > 3)
  // the shared camera stands in for player.js
  const camera = new PerspectiveCamera(55, 1.6, 0.05, 8000)
  camera.position.fromArray(view.camera)
  const controls = { target: new Vector3().fromArray(view.target) }
  camera.lookAt(controls.target)
  globalThis.player = { camera, controls }
  try {
    world.stream.update(camera, controls, 0.016)
    for (const f of world.systems) f(1, 1)
    const api = world.titanCity.api
    const v = api.call('get_view')
    assert.equal(v.at.crs, 'IAU_2015:60600')
    assert.ok(Math.abs(v.at.lat - 58) < 0.05 && Math.abs(v.at.lon - 42) < 0.05)
    assert.equal(v.district, 'neon strip')
    assert.equal(v.clock.instant, DEFAULT_INSTANT)
    const f = api.call('features_at', {})
    assert.equal(f.crs, 'IAU_2015:60600')
    assert.ok(f.places.some((p) => p.id === 'market_1'))
    const d = api.call('describe_view')
    assert.match(d.text, /Drift City/)
    assert.ok(api.call('find_places', { query: 'market' }).places.length > 0)
    // go_to a place and a point, instantly
    api.call('go_to', { place: 'roof_1', instant: true })
    assert.ok(Math.abs(camera.position.y / SCALE - 52) < 30, String(camera.position.y / SCALE))
    const g = toTitan(gen, 500, -500)
    const r = api.call('go_to', { lat: g.lat, lon: g.lon, alt_m: 200, instant: true })
    assert.ok(Math.abs(r.local.x - 500) < 0.01 && Math.abs(r.local.z + 500) < 0.01)
    // street to orbit: any point of Titan, the eye up to 10,000 km, on the globe frame (IAU_2015:60600)
    const o = api.call('go_to', { lat: 0, lon: 0, alt_m: 400000, instant: true })
    assert.equal(o.ground_m, 0)
    const up = api.call('get_view')
    // the eye is 72 km south of the target (pitched down 80 degrees): 1.4 degrees of latitude
    assert.ok(Math.abs(up.at.lat + 1.39) < 0.1 && Math.abs(up.at.lon) < 0.01, JSON.stringify(up.at))
    assert.ok(Math.abs(up.at.alt - 400000) < 2000, String(up.at.alt))
    world.stream.update(camera, controls, 0.016)
    // the horizon of Titan from 400 km: 1,490 km
    assert.ok(camera.far / SCALE > 1.49e6, 'the globe camera reaches the horizon: far ' + camera.far)
    assert.equal(world.titanCity.stats().blocks.detailed, 0)
    assert.throws(() => api.call('go_to', { lat: 0, lon: 0, alt_m: 2e7 }), /alt_m/)
    api.call('go_to', { place: 'roof_1', instant: true })
    world.stream.update(camera, controls, 0.016)
    // set_time: a look, and a sun direction from titan-utc
    assert.equal(api.call('set_time', { time: 'night' }).look, 'night')
    assert.equal(world.preset.stars, 0.8)
    const sky = titanSkyAt(Date.parse(DEFAULT_INSTANT), 42, 58)
    const t = api.call('set_time', { sun_iau: sky.sun, look: 'day', instant: DEFAULT_INSTANT })
    assert.ok(Math.abs(t.sun.elevation_deg - sky.sun_elevation_deg) < 0.2, JSON.stringify(t))
    for (const f of world.systems) f(2, 1)
    assert.ok(world.titanCity.stats().walking > 0, JSON.stringify(world.titanCity.stats()))
    // methane snow: a look with flakes
    assert.equal(api.call('set_time', { time: 'snow' }).look, 'snow')
    world.stream.update(camera, controls, 0.016)
    assert.ok(world.titanCity.stats().snow)
    assert.ok(world.preset.haze.density > 0 && world.preset.haze.falloff > 0)
    // Drift's orbit (place=orbit): 1,500 km up, the sun 40 degrees up (or less when it is nearer the zenith), looking
    // down at the sphere
    api.call('set_time', { sun_iau: sky.sun, look: 'day', instant: DEFAULT_INSTANT })
    assert.equal(api.call('go_to', { place: 'orbit', instant: true }).going_to, 'orbit')
    const ov = api.call('get_view')
    assert.ok(Math.abs(ov.at.alt - 1.5e6) < 2000, String(ov.at.alt))
    assert.ok(ov.at.view.el < -50, JSON.stringify(ov.at.view))
    assert.ok(api.call('find_places', { query: 'orbit' }).places.some((p) => p.id === 'orbit'))
    // a look camera of the registry: go_to moves it and leaves the person's view where it is
    const look = new PerspectiveCamera(50, 1.5, 0.05, 8000)
    const entry = { id: 'look:agent', object: look, target: new Vector3() }
    const before = camera.position.clone()
    api.call('go_to', { place: 'market_1' }, { camera: entry })
    assert.ok(camera.position.equals(before))
    const lv = api.call('get_view', {}, { camera: entry })
    assert.ok(Math.hypot(lv.local.x - -221, lv.local.z - 48) < 80, JSON.stringify(lv.local))
  } finally {
    delete globalThis.player
    world.cleanups.forEach((f) => f())
  }
})

test('the people of Drift City are the shared characters round the eye: pavements, levels of detail, the tools', async () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'location')
  Object.defineProperty(globalThis, 'location', { value: { hash: '#titancity?place=market_1&crowd=600' }, configurable: true })
  const world = standIn()
  try {
    const view = await titanCity(world)
    assert.ok(world.characterSystem, 'world.characterSystem')
    const camera = new PerspectiveCamera(55, 1.6, 0.05, 8000)
    camera.position.fromArray(view.camera)
    globalThis.player = { camera, controls: { target: new Vector3().fromArray(view.target) } }
    for (let k = 0; k < 20; k++) for (const f of world.systems) f(k * 0.1, 0.1)
    const sys = world.characterSystem.system
    assert.equal(sys.people.length, 600)
    const st = world.characterSystem.stats()
    assert.equal(st.people, 600)
    assert.ok(st.near + st.mid > 0 && st.dot > 0, 'every level in use: ' + JSON.stringify(st))
    assert.ok(world.titanCity.stats().walking > 0)
    const near = world.characterSystem.characters(12)
    assert.ok(near.length > 0)
    // near the market, and at head height over Titan's ground there (the eye stands at 1.7 m)
    for (const c of near) {
      const at = new Vector3().fromArray(c.at)
      assert.ok(at.distanceTo(camera.position) / SCALE < 320, JSON.stringify(c.at))
      const l = fromSphere(at.clone().divideScalar(SCALE).toArray())
      assert.ok(Math.abs(l.h - world.groundAt(l.x * SCALE, l.z * SCALE) / SCALE - 1.6) < 0.6, JSON.stringify(l))
    }
    // steer_character's packet reaches them
    const r = world.characterSystem.steer({ id: near[0].id, say: 'Cold out.' })
    assert.equal(r.sent.say, 'Cold out.')
  } finally {
    delete globalThis.player
    if (had) Object.defineProperty(globalThis, 'location', had)
    else delete globalThis.location
  }
})

test("the night market's look (section 10): strings of lanterns, Drift's street smog, stone beside the markets", () => {
  // strings: three along the aisle, a lantern every 0.7 m hanging 0.25 m under its wire, no pole in the aisle
  const s = { x: 100, y: 4.2, z: 50 }
  const str = lanternStrings(s)
  assert.ok(str.lanterns.length >= 90, 'a continuous band: ' + str.lanterns.length)
  for (const l of str.lanterns) {
    assert.ok(Math.abs(l.wire - l.y - STRING.drop) < 1e-9)
    assert.ok(l.y > 3.2 && l.y < 5.2, 'over the stalls (2.9 m) and under 5.2 m: ' + l.y)
    assert.ok(Math.abs(l.x - s.x) <= 11 && Math.abs(l.z - s.z) <= 2.3)
  }
  for (const p of str.poles) assert.ok(Math.abs(p.z - s.z) > 2 || Math.abs(p.x - s.x) >= 11, 'no pole stands in the aisle')
  const gaps = str.lanterns.filter((l) => l.row === 1).map((l) => l.x).sort((a, b) => a - b)
  for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] - gaps[i - 1] < 0.75)
  // Drift's smog (fogParts' second term): 0.02 W (0.3 + neon) per metre, denser at night, a lilac-grey colour
  const day = smogOf('day', 1),
    night = smogOf('night', 1)
  assert.ok(Math.abs(day.density - 0.02 * 0.35 * 1.3) < 1e-12)
  assert.ok(Math.abs(night.density - 0.02 * 1.35 * 1.3) < 1e-12)
  assert.ok(smogOf('day', 0).density < day.density)
  assert.ok(day.color[2] > day.color[0] && day.color.every((c) => c > 0.3 && c < 0.8), JSON.stringify(day.color))
  // Drift's noises where the smog is: hue 0 its violet, 1 its teal; the patch noise scales the neon by 0.7 to 1.3
  const violet = smogOf('night', 0.5, { hue: 0, patch: 0.5 }),
    teal = smogOf('night', 0.5, { hue: 1, patch: 0.5 })
  assert.ok(violet.color[0] > teal.color[0] && teal.color[1] > violet.color[1], JSON.stringify([violet.color, teal.color]))
  assert.ok(smogOf('night', 0.5, { hue: 0.5, patch: 1 }).density > smogOf('night', 0.5, { hue: 0.5, patch: 0 }).density)
  // the haze aloft: Drift's space view, vertical optical depth 0.5 + 0.07 x 2 km
  const od = HAZE_HIGH.reduce((a, l) => a + l.density / l.falloff, 0)
  assert.ok(Math.abs(od - 0.64) < 1e-9, String(od))
  // Drift's old buildings are stone, and so are the low towers on a night market's side
  let stone = 0,
    sides = 0
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const pl = planBlock(gen, i, j, { tubes: false })
      const typ2 = new Set(pl.lots.filter((l) => l.typ === 2).map((l) => l.x + ',' + l.z))
      for (const p of pl.parts.filter((p) => p.mesh === 'wall' && p.stone)) {
        stone++
        if (!typ2.has(p.x + ',' + p.z)) sides++
      }
      for (const l of pl.lots.filter((l) => l.typ === 2)) assert.ok(pl.parts.some((p) => p.stone && p.x === l.x && p.z === l.z), 'old building in stone')
    }
  assert.ok(stone > 0 && sides > 0, 'stone walls ' + stone + ', of them on a market side ' + sides)
  assert.equal(BLOCK_LOTS, 8)
})

test("Life boards on the towers Drift puts them on (scene.wgsl lifeF, lifeT), round towers as drums, Drift's ambient", async () => {
  const { lifeCode, lifeOf } = await import('../src/worlds/titan-city-plan.js')
  const { driftAmbient, DRIFT_TOD } = await import('../src/worlds/titan-city.js')
  // the code round-trips: kind, top in whole metres, the column offset
  assert.deepEqual(lifeOf(lifeCode('flat', 120.4, 7919 * 3 + 104729 * -2)), { kind: 'flat', top: 120, column: (7919 * 3 + 104729 * -2) & 63, heart: 0 })
  assert.deepEqual(lifeOf(lifeCode('round', 60, 45)), { kind: 'round', top: 60, column: 45, heart: 0 })
  // Drift's heart (egg 28) rides on the code: with a board, and on a tower with none
  const { heartCode } = await import('../src/worlds/titan-city-plan.js')
  assert.deepEqual(lifeOf(heartCode(lifeCode('flat', 1.06 * 90, 45), 90)), { kind: 'flat', top: 95, column: 45, heart: 90 })
  assert.deepEqual(lifeOf(heartCode(lifeCode('round', 70, 3), 70)), { kind: 'round', top: 70, column: 3, heart: 70 })
  assert.deepEqual(lifeOf(heartCode(null, 64)), { kind: null, top: 0, column: 0, heart: 64 })
  // the GPU reads it as a 32-bit float: the column survives at the largest heights
  assert.deepEqual(lifeOf(Math.fround(heartCode(lifeCode('flat', 1.06 * 300, 63), 300))), { kind: 'flat', top: 318, column: 63, heart: 300 })
  assert.equal(lifeOf(1).kind, null)
  // Drift's shares over a 9 x 9 block area: flat boards on half the tall stepped towers and 15 % of the low ones,
  // round boards on 85 % of the tall round towers and a quarter of the low ones; the dorms and stone have none
  const n = { flatTall: [0, 0], flatLow: [0, 0], roundTall: [0, 0], roundLow: [0, 0] }
  let drums = 0
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const pl = planBlock(gen, i, j, { tubes: false })
      for (const l of pl.lots.filter((l) => l.typ === 1 && l.zone !== 6)) {
        const parts = pl.parts.filter((p) => Math.abs(p.x - l.x) < 1e-9 && Math.abs(p.z - l.z) < 1e-9 && (p.mesh === 'wall' || p.mesh === 'round') && p.y < l.h)
        if (!parts.length || parts.some((p) => p.stone)) continue
        const life = lifeOf(parts[0].life ?? 1)
        const tall = l.h >= 43.2
        if (l.v < 0.4) {
          const k = tall ? 'flatTall' : 'flatLow'
          n[k][0]++
          if (life.kind === 'flat') {
            n[k][1]++
            assert.ok(Math.abs(life.top - 1.06 * l.h) <= 0.5, 'board from the top tier')
          }
        } else if (l.v < 0.72) {
          drums++
          assert.ok(parts.every((p) => p.mesh === 'round'), 'a round tower is a drum')
          const k = tall ? 'roundTall' : 'roundLow'
          n[k][0]++
          if (life.kind === 'round') n[k][1]++
        } else assert.equal(life.kind, null)
      }
    }
  const share = (k) => n[k][1] / n[k][0]
  assert.ok(drums > 50, 'round towers ' + drums)
  assert.ok(Math.abs(share('flatTall') - 0.5) < 0.15 && Math.abs(share('flatLow') - 0.15) < 0.1, JSON.stringify(n))
  // few round towers are tall (9 here): a looser test for them
  assert.ok(share('roundTall') > 0.6 && Math.abs(share('roundLow') - 0.25) < 0.1, JSON.stringify(n))
  // Drift's ambient: by day the down-facing light (fog 0.16 + skyHor 0.08 + bounce) is near the up-facing (skyTop 1.1)
  const day = driftAmbient(DRIFT_TOD.day)
  assert.ok(day.down[0] > 0.2 && day.down[0] < 0.25 && day.up[0] > 0.24 && day.up[0] < 0.3, JSON.stringify(day))
  const night = driftAmbient(DRIFT_TOD.night)
  assert.ok(night.up[2] > night.up[0] && night.down[1] < 0.03, JSON.stringify(night))
})
