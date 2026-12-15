// The crowds on the shared characters (docs/characters-20261215.md, section 10): Drift City's district,
// the street loops of Canary Wharf and Moglob, big movers, the levels of detail from full bodies to dots.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS } from '../src/worlds/titan-city-plan.js'
import { PAVEMENT } from '../src/worlds/titan-people.js'
import { crowdTier, pavementRoute, titanDistrictPlaces } from '../src/worlds/titan-crowd.js'
import { loopOf, loopPlaces, loopRouteOf, mountStreetCrowd, streetCrowdOptions } from '../src/worlds/street-crowd.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { createBodies } from '../src/engine/characters/body.js'

const gen = createDriftGen()

test('Drift City: a route keeps to the pavement lines of the street grid', () => {
  const C = gen.C
  const route = pavementRoute(C, 0, 0)
  const onLine = (v) => {
    const r = (((v % C) + C) % C)
    return Math.abs(r - PAVEMENT) < 1e-6 || Math.abs(r - (C - PAVEMENT)) < 1e-6
  }
  for (const [x0, z0, x1, z1] of [[5, 7, 130, -60], [-200, 40, -10, 300], [12, 12, 13, 14]]) {
    const pts = route(x0, z0, x1, z1)
    assert.deepEqual(pts[pts.length - 1], [x1, z1])
    // every leg but the first and the last runs along a pavement line (x or z constant on a line)
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b] = [pts[i - 1], pts[i]]
      assert.ok((Math.abs(a[0] - b[0]) < 1e-9 && onLine(a[0])) || (Math.abs(a[1] - b[1]) < 1e-9 && onLine(a[1])), JSON.stringify(pts))
    }
  }
})

test('Drift City: the district round a block has homes, workplaces, stalls and spots; tiers name their numbers', () => {
  const S0 = BLOCK_LOTS * gen.C
  const { places, mx, mz } = titanDistrictPlaces(gen, Math.floor(-221 / S0), Math.floor(48.4 / S0))
  for (const k of ['home', 'work', 'stall', 'spot']) assert.ok(places.byKind(k).length > 0, k)
  assert.ok(Math.abs(mx + 221) < S0 && Math.abs(mz - 48.4) < S0)
  assert.equal(crowdTier('desktop').count, 2000)
  assert.ok(crowdTier('quest').count < 2000 && crowdTier('quest').lod.budgetMs < crowdTier('desktop').lod.budgetMs)
})

test('street loops: places on both pavements, routes along the loop on the walker\'s left, ?crowd=', () => {
  const pts = [[0, 0], [100, 0], [100, 60], [0, 60]]
  const loop = loopOf(pts)
  assert.equal(loop.L, 320)
  const places = loopPlaces(loop)
  assert.ok(places.byKind('spot').length >= 30 && places.byKind('home').length && places.byKind('work').length)
  const route = loopRouteOf(loop, 4.5)
  const way = route(10, 0, 90, 60)
  // the shorter way round: along the top and down the right side, never across the middle
  for (const [x, z] of way.slice(0, -1)) assert.ok(Math.min(Math.abs(z), Math.abs(z - 60), Math.abs(x), Math.abs(x - 100)) <= 4.6, x + ',' + z)
  assert.equal(streetCrowdOptions('#moglob?crowd=1500').count, 1500)
  assert.equal(streetCrowdOptions('#patrol?people=0'), null)
  assert.ok(streetCrowdOptions('#patrol', 'quest').count < streetCrowdOptions('#patrol').count)
})

test('a big mover (Squibb, Crumble): people keep out of it, bump off it and watch it', () => {
  const list = [
    { id: 'home:a', kind: 'home', x: -40, z: 0, door: true },
    { id: 'spot:a', kind: 'spot', x: 0, z: 0 },
  ]
  const sys = createCharacters({ count: 40, seed: 2, places: placeIndex(list, { x0: -10, z0: -10, x1: 10, z1: 10 }), startHour: 13, hoursPerSecond: 0 })
  const mover = { id: 'squibb', x: 0, z: 0, r: 1.8, vx: 1.5, vz: 0 }
  for (let f = 0; f < 72 * 6; f++) {
    mover.x = -6 + (f / 72) * 1.5
    sys.update(1 / 72, { eye: [0, 1.7, 0], movers: [mover] })
  }
  for (const p of sys.people.filter((p) => !p.indoors)) assert.ok(Math.hypot(p.x - mover.x, p.z - mover.z) >= mover.r + p.r - 0.05, 'outside the mover')
  assert.ok(sys.people.some((p) => p.mind.memory.some((m) => m.who === 'squibb')), 'someone saw or bumped Squibb')
})

test('levels of detail: thousands of people from live SDF bodies to dots, four draws, the budget and a cap on the near band', () => {
  const list = [{ id: 'home:a', kind: 'home', x: -300, z: 0, door: true }, { id: 'spot:eye', kind: 'spot', x: 3, z: 2 }]
  for (let i = 0; i < 60; i++) list.push({ id: 'spot:' + i, kind: 'spot', x: -400 + i * 14, z: (i % 7) * 30 - 90 })
  const sys = createCharacters({ count: 2000, seed: 4, places: placeIndex(list, { x0: -400, z0: -100, x1: 440, z1: 100 }), startHour: 13, hoursPerSecond: 0 })
  const bodies = createBodies(sys)
  for (let f = 0; f < 72 * 3; f++) sys.update(1 / 72, { eye: [0, 1.7, 0] })
  const s = sys.stats
  assert.ok(s.near + s.mid > 0 && s.far > 0 && s.dot > 0, JSON.stringify([s.near, s.mid, s.far, s.dot, s.hidden]))
  const c = bodies.update()
  assert.equal(c.dot, s.dot)
  assert.ok(c.people > 1000)
  assert.ok(c.near > 0 && c.near <= bodies.slots.near, 'live SDF near people, capped: ' + c.near)
  assert.ok(c.draws <= 4, 'people in four draws at most: ' + c.draws)
  assert.equal(bodies.root.children.filter((m) => m.isInstancedMesh && /far|dot/.test(m.name)).length, 2)
  assert.equal(bodies.root.children.filter((m) => m.fieldFleet).length, 2)
  assert.ok(s.near + s.mid <= 400 / 0.97 + 1, 'the band is capped (maxBand 400): ' + (s.near + s.mid))
  assert.ok(Number.isFinite(s.bandMs) && s.bandMs <= s.ms + 1e-9)
  bodies.dispose()
})

test('the Moglob and Canary Wharf crowd mounts and serves the tools (list, steer, head, stats)', () => {
  const world = { systems: [], cleanups: [], add: (n, o) => o, animate(f) { this.systems.push(f) }, cleanup(f) { this.cleanups.push(f) }, revision: 0 }
  world.add = (_, o) => (world.root = o)
  const c = mountStreetCrowd(world, { points: [[0, 0], [200, 0], [200, 120], [0, 120]], options: { count: 300, lod: {} }, movers: () => [] })
  assert.ok(c && world.characterSystem)
  assert.ok(world.root instanceof Group)
  for (let k = 0; k < 10; k++) for (const f of world.systems) f(k * 0.1, 0.1)
  const near = world.characterSystem.characters(5)
  assert.equal(near.length, 5)
  assert.equal(world.characterSystem.steer({ id: near[0].id, goal: 'wander' }).sent.goal, 'wander')
  assert.ok(world.characterSystem.head(near[0].id))
  assert.equal(world.characterSystem.stats().people, 300)
  // a world that already has people (the lantern market of ?chars=<n>) keeps them
  assert.equal(mountStreetCrowd(world, { points: [[0, 0], [1, 0], [1, 1]], options: { count: 5, lod: {} } }), null)
})
