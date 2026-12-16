// Drift City's walkers and robots as kinds of the one parametric SDF person (characters/outfits.js,
// person-field.js): Drift's mix out of doors, no robots in Earth crowds, coats in Drift's rooms, every kind at every
// level, the frame rule (a figure faces +z), the robots' proportions. Docs: docs/drift-crowd-port-20261215.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bodyParams, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { DRIFT_MIX, KINDS, PRESETS, ROBOTS } from '../src/engine/characters/outfits.js'
import { BAKE_GROUPS, bakeGroupOf, crowdProgram, dressPerson, FEATURE, personProgram, personSignals, SLOTS, tessellatePerson } from '../src/engine/characters/person-field.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { createBodies, dressPeople } from '../src/engine/characters/body.js'
import { ROOM_FLOORS, ROOM_PEOPLE, roomPlaces, TITAN_G } from '../src/worlds/titan-crowd.js'
import { TITAN_ROOMS } from '../src/worlds/titan-rooms.js'

function people(n, setting) {
  const list = [{ id: 'home:a', kind: 'home', x: 0, z: 0, door: true }]
  for (let i = 0; i < 20; i++) list.push({ id: 'spot:' + i, kind: 'spot', x: i * 3, z: 2 })
  const sys = createCharacters({ count: n, seed: 3, places: placeIndex(list, { x0: -10, z0: -10, x1: 70, z1: 10 }), startHour: 13, gravity: setting === 'earth' ? 9.81 : TITAN_G })
  const d = dressPeople(sys, setting)
  while (!d.next().done);
  return sys
}
const share = (sys, kind) => sys.people.filter((p) => p.dress.outfit === kind).length / sys.people.length

test("Drift's mix out of doors on Titan; Earth crowds keep Earth clothes and have no robots; Drift's rooms are coats", () => {
  const titan = people(3000, 'titan')
  const adults = titan.people.filter((p) => p.ident.age >= 14)
  for (const [kind, f] of Object.entries(DRIFT_MIX)) {
    const s = adults.filter((p) => p.dress.outfit === kind).length / adults.length
    assert.ok(Math.abs(s - f) < 0.035, kind + ' ' + s.toFixed(3) + ' against ' + f)
  }
  assert.equal(share(titan, 'casual') + share(titan, 'coat'), 0, 'nobody out of doors on Titan without a suit')
  const earth = people(1000, 'earth')
  for (const r of ROBOTS) assert.equal(share(earth, r), 0, r + ' on Earth')
  assert.ok(share(earth, 'casual') + share(earth, 'coat') === 1)
  const room = people(300, 'titan-indoor')
  assert.equal(share(room, 'coat'), 1)
  assert.ok(room.people.some((p) => p.dress.features & FEATURE.Scarf) && room.people.some((p) => p.dress.features & FEATURE.Beard) && room.people.some((p) => p.dress.features & FEATURE.Hat))
})

test('every kind at every level from one definition: its parts in the near and mid programs and in its bake group', () => {
  const near = crowdProgram('near', 1).slots[0].groups
  const mid = crowdProgram('mid', 1).slots[0].groups
  const prog = personProgram('mid')
  const titan = people(600, 'titan')
  const indoor = people(100, 'titan-indoor')
  for (const kind of KINDS) {
    const p = [...titan.people, ...indoor.people, ...people(60, 'earth').people].find((q) => q.dress.outfit === kind)
    assert.ok(p, 'someone is a ' + kind)
    const f = p.dress.features
    const nearParts = near.filter((g) => g.feature & f)
    const midParts = mid.filter((g) => g.feature & f)
    assert.ok(nearParts.length >= 4, kind + ' near parts ' + nearParts.length)
    assert.ok(midParts.length >= 4, kind + ' mid parts ' + midParts.length)
    // the bake of its group has triangles for its parts at far and dot
    const g = BAKE_GROUPS[bakeGroupOf(kind)]
    for (const level of ['far', 'dot']) {
      const t = tessellatePerson(prog, { sides: level === 'far' ? 6 : 3, rings: level === 'far' ? 4 : 2, keep: (part) => g[level](part) && !!(FEATURE[part] & f) })
      assert.ok(t.triangles > 20, kind + ' ' + level + ' ' + t.triangles)
    }
  }
  assert.deepEqual(Object.keys(PRESETS), KINDS)
  assert.equal(SLOTS.length, 11)
})

test("the frame rule: every kind faces +z (lamp, visor and keel in front; pack and cape behind)", () => {
  const titan = people(400, 'titan')
  for (const kind of ['loper', 'glider', 'exo', 'android']) {
    const p = titan.people.find((q) => q.dress.outfit === kind && q.ident.age >= 14)
    const w = new Float32Array(JOINT_COUNT * 3)
    poseInto(w, p.body, { walk: 1, speed: 1.2, phase: 0.3, t: 0 })
    const out = personSignals({}, w, p.body, { heading: 0, look: p.dress, palette: p.palette, t: 1, ground: 0, speed: 1.2, seed: p.k })
    const z0 = out.pelvis[2]
    if (kind === 'loper') {
      assert.ok(out.lampAt[2] > z0 + 0.1, 'the chest lamp in front')
      assert.ok(out.packAt[2] < z0 - 0.1, 'the pack behind')
    }
    if (kind === 'glider') assert.ok(out.capeAt[2] < z0 - 0.1, 'the cape behind: ' + (out.capeAt[2] - z0))
    if (kind === 'exo') assert.ok(out.packAt[2] < z0 - 0.1 && out.lWrist[2] > out.lShoulder[2] + 0.1, 'grips in front, pack behind')
    if (kind === 'android') assert.ok(out.lWrist[2] > out.lShoulder[2] + 0.1 && out.rWrist[2] > out.rShoulder[2] + 0.1, 'hands held before it')
    // turned by the heading: the same figure walking along +x has its lamp at +x
    if (kind === 'loper') {
      const o2 = personSignals({}, w.map((v, i) => (i % 3 === 0 ? w[i + 2] : i % 3 === 2 ? -w[i - 2] : v)), p.body, { heading: Math.PI / 2, look: p.dress, palette: p.palette })
      assert.ok(o2.lampAt[0] > o2.pelvis[0] + 0.1)
    }
  }
})

test("Drift's robots: the android a head taller with shorter steps (not a shuffle) and no lope; the exoskeleton's hip at 1.08 m", () => {
  const titan = people(400, 'titan')
  const a = titan.people.find((p) => p.dress.outfit === 'android')
  assert.ok(Math.abs(a.body.H - 1.904) < 0.01, 'x 1.12 of 1.7 m: ' + a.body.H)
  assert.equal(a.body.lope, 0)
  const human = bodyParams(a.body.seed, { age: 35, gravity: TITAN_G })
  assert.ok(a.body.stride < human.stride * 0.95 && a.body.stride > human.stride * 0.75, 'shorter steps, not a shuffle: ' + a.body.stride)
  const e = titan.people.find((p) => p.dress.outfit === 'exo')
  assert.equal(e.body.leg, 1.08)
  assert.ok(e.body.H > 1.85 && e.body.H < 1.95)
  assert.equal(e.dress.features & FEATURE.LegL, 0, 'the rider has no legs of its own drawn (the frame walks)')
  assert.ok(e.dress.features & FEATURE.ExoLegL)
  // dressing again does not grow a body twice
  const H = a.body.H
  dressPerson(a, 'titan')
  assert.equal(a.body.H, H)
})

test("Drift's rooms have people: places inside the walls, a crowd in coats, bodies drawn", () => {
  for (const r of TITAN_ROOMS) {
    const spec = ROOM_PEOPLE[r.id]
    assert.ok(spec, r.id)
    const pl = roomPlaces(r.id)
    const [x0, x1, hw] = ROOM_FLOORS[r.id]
    for (const q of pl.list) {
      if (q.kind === 'stand') continue
      const rad = Math.hypot(q.x - 12, q.z)
      const inside = r.id === 'warmhouse_club' ? rad < hw : q.x > x0 && q.x < x1 && Math.abs(q.z) < hw
      assert.ok(inside, r.id + ' ' + q.id + ' inside the walls')
    }
    const sys = createCharacters({ count: spec.count, seed: 9, places: pl, startHour: 20, hoursPerSecond: 0, gravity: TITAN_G, start: (k, h) => spec.spots[Math.floor(h(1) * spec.spots.length)] })
    const b = createBodies(sys, { setting: 'titan-indoor', light: () => ({ sun: [0, 1, 0], key: [1, 0.8, 0.6], ambient: 0.3, zenith: [0.2, 0.15, 0.1] }) })
    for (let f = 0; f < 120; f++) sys.update(1 / 30, { eye: [2, 1.7, 0], pxPerM: 900 })
    const c = b.update({ dt: 0.03 })
    assert.ok(c.people > spec.count / 2, r.id + ' people drawn ' + c.people)
    assert.ok(sys.people.every((p) => p.dress.outfit === 'coat'))
    b.dispose()
    sys.dispose()
  }
})

test("room crowds keep off the band's stand and its apron, and leave the middle open toward the band", async () => {
  const { STAND_APRON } = await import('../src/worlds/titan-crowd.js')
  const { ROOM_BAND } = await import('../src/worlds/titan-props.js')
  const KIND = { lantern_cellar: 3, warmhouse_club: 4 }
  for (const [id, kind] of Object.entries(KIND)) {
    const spec = ROOM_PEOPLE[id]
    // every player of Drift's band stands on the stand
    for (const m of ROOM_BAND[kind]) assert.ok(m[0] > spec.stand[0] && m[0] < spec.stand[2] && m[2] > spec.stand[1] && m[2] < spec.stand[3], id + ' band on the stand')
    for (const [x] of spec.spots) assert.ok(x <= spec.stand[0] - STAND_APRON - 0.25, id + ' spot clear of the apron')
    const sys = createCharacters({ count: spec.count, seed: 7, places: roomPlaces(id), startHour: 20, hoursPerSecond: 0, gravity: TITAN_G, start: (k, r) => spec.spots[Math.floor(r(1) * spec.spots.length)] })
    let bad = 0
    for (let i = 0; i < 72 * 60; i++) {
      sys.update(1 / 72, { eye: [0, 1.6, 0], pxPerM: 800 })
      if (i % 36) continue
      for (const p of sys.people) if (!p.indoors && p.x > spec.stand[0] - STAND_APRON + 0.3 && p.z > spec.stand[1] && p.z < spec.stand[3]) bad++
    }
    assert.equal(bad, 0, id + ': people on the stand or its apron')
  }
})
