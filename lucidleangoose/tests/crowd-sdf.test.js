// The people as one parametric SDF definition (characters/person-field.js), drawn live near and baked far
// (characters/body.js), the low-gravity lope, levels by size on screen with a cross-fade, a district built in
// steps, market queues and groups, and street routes on the footways. Docs: docs/characters-20261215.md, section 11.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bodyParams, gaitShape, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { BAKE_GROUPS, crowdProgram, FEATURE, OUTFITS, PARAMS, personLook, personProgram, personSignals, standSignals, tessellatePerson } from '../src/engine/characters/person-field.js'
import { characterSteps, createCharacters, placeIndex } from '../src/engine/characters/system.js'
import { createBodies, FADE } from '../src/engine/characters/body.js'
import { loopOf, loopPlaces, loopRouteOf } from '../src/worlds/street-crowd.js'
import { TITAN_G } from '../src/worlds/titan-crowd.js'

test('one definition: a near slot has tight regions per part, the mid level fewer primitives, joints and girths apart', () => {
  const near = crowdProgram('near', 2)
  const mid = crowdProgram('mid', 2)
  const prims = (c) => c.slots[0].groups.reduce((n, g) => n + g.shapes, 0)
  assert.ok(prims(mid) < prims(near), prims(mid) + ' < ' + prims(near))
  // every part is its own region (tight bounds for the depth test and the march)
  for (const part of ['Torso', 'Head', 'ArmL', 'ArmR', 'LegL', 'LegR']) assert.ok(near.slots[0].groups.some((g) => g.part === part), part)
  for (const g of near.slots[0].groups) assert.equal(g.feature, FEATURE[g.part] ?? 0)
  // the right-side joints are points, the girths numbers (no name shared)
  assert.equal(new Set(PARAMS).size, PARAMS.length)
  const s = standSignals()
  for (const j of ['rHip', 'rKnee', 'rAnkle', 'rElbow', 'rWrist', 'rShoulder']) assert.equal(s[j].length, 3, j)
  assert.ok(Math.abs(s.rHip[0] + s.lHip[0] - 2 * s.pelvis[0]) < 0.02, 'hips either side of the pelvis')
  assert.ok(s.head[1] > 1.5 && s.head[1] < 1.7 && s.pelvis[1] > 0.8 && s.pelvis[1] < 0.95)
})

test('the bakes come from the same definition: closed, outward-facing, a pivot and part on every vertex', () => {
  // each bake group (people; robots) keeps its own parts of the one definition
  for (const g of Object.values(BAKE_GROUPS)) {
    const b = tessellatePerson(personProgram('mid'), { sides: 6, rings: 4, keep: g.far })
    assert.ok(b.triangles > 200 && b.triangles < 1000, String(b.triangles))
  }
  const t = tessellatePerson(personProgram('mid'), { sides: 6, rings: 4, keep: BAKE_GROUPS.people.far })
  let against = 0
  for (let i = 0; i < t.index.length; i += 3) {
    const v = [0, 1, 2].map((k) => t.index[i + k])
    const P = v.map((j) => [t.position[j * 3], t.position[j * 3 + 1], t.position[j * 3 + 2]])
    const u = [0, 1, 2].map((a) => P[1][a] - P[0][a]), w = [0, 1, 2].map((a) => P[2][a] - P[0][a])
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    const j = v[0]
    if (n[0] * t.normal[j * 3] + n[1] * t.normal[j * 3 + 1] + n[2] * t.normal[j * 3 + 2] < 0) against++
  }
  assert.equal(against, 0)
  assert.equal(t.wall.length / 4, t.position.length / 3)
  const dot = tessellatePerson(personProgram('mid'), { sides: 4, rings: 2, keep: (p) => ['Torso', 'Head', 'LegL', 'LegR'].includes(p) })
  assert.ok(dot.triangles < t.triangles / 2)
})

test('a person\'s parameters: features left out are not written; heights and builds differ', () => {
  const p = { k: 3, ident: { age: 30 }, coat: false, bag: false, body: bodyParams(3, { age: 30 }) }
  const look = personLook(p, 'titan')
  assert.ok(OUTFITS.includes(look.outfit))
  const b = bodyParams(5, { age: 30 })
  const w = new Float32Array(JOINT_COUNT * 3)
  poseInto(w, b, { walk: 1, speed: 1.3, phase: 0.2, t: 0 })
  const out = personSignals({}, w, b, { look: { outfit: 'casual', features: 0 }, palette: Object.fromEntries(['skin', 'upper', 'lower', 'hair', 'shoe', 'coat', 'hat', 'glass', 'card'].map((n) => [n, [0.5, 0.5, 0.5]])) })
  assert.equal(out.collarAt, undefined, 'no suit, no collar position')
  assert.equal(out.packAt, undefined)
  assert.ok(out.wHip > 0 && out.wShoe > 0)
  const heights = new Set(Array.from({ length: 20 }, (_, k) => bodyParams(k, { age: 20 + k * 3 }).H.toFixed(2)))
  assert.ok(heights.size > 10)
})

test('a seated coat lies on the thighs: the hem near the knees and never longer than the coat', () => {
  const b = bodyParams(7, { age: 40 })
  const w = new Float32Array(JOINT_COUNT * 3)
  poseInto(w, b, { sit: 1, speed: 0, phase: 0, t: 0 })
  const pal = Object.fromEntries(['skin', 'upper', 'lower', 'hair', 'shoe', 'coat', 'hat', 'glass', 'card'].map((n) => [n, [0.5, 0.5, 0.5]]))
  // a secondary-physics hem far behind the seat (a pendulum pushed out by the bench) is not used when seated
  const P = [w[0], w[1], w[2]]
  const out = personSignals({}, w, b, { look: { outfit: 'coat', features: FEATURE.Skirt }, palette: pal, hem: [P[0], P[1] - 0.1, P[2] - 1.2] })
  const d = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])
  const knees = [0, 1, 2].map((i) => (out.lKnee[i] + out.rKnee[i]) / 2)
  assert.ok(d(out.hem, knees) < 0.1 * b.H, 'the hem at the knees')
  assert.ok(d(out.hem, out.waist) <= 0.36 * b.H + 1e-6)
  // standing with a wild physics hem: clamped to the coat's length
  poseInto(w, b, { walk: 1, speed: 1.3, phase: 0.2, t: 0 })
  const st = personSignals({}, w, b, { look: { outfit: 'coat', features: FEATURE.Skirt }, palette: pal, hem: [w[0] + 3, w[1], w[2]] })
  assert.ok(d(st.hem, st.waist) <= 0.36 * b.H + 1e-6)
  // Cross the old hard switch from standing to sitting in small increments.
  let previous
  for (let i = 0; i <= 100; i++) {
    poseInto(w, b, { sit:i/100, speed:0, phase:0, t:0 })
    const now = personSignals({}, w, b, { look:{ outfit:'coat', features:FEATURE.Skirt }, palette:pal, hem:[.03,-.02] })
    if (previous) {
      assert.ok(d(now.hem, previous.hem) < .02*b.H)
      assert.ok(Math.abs(now.wHem - previous.wHem) < .01*b.H)
    }
    previous = now
  }
})

test("Titan's gravity (owner, 2026-12-15: 'Some lope along like on moon'): a walk at the ordinary pace, a short lope only at a run or for a few, none indoors", () => {
  const earth = bodyParams(11, { age: 30 })
  const v = earth.pace
  assert.equal(gaitShape(earth, v).flight, 0)
  assert.equal(gaitShape(earth, 2.4).flight, 0, 'no lope on Earth at a run either')
  // the fastest walk is Froude 0.75 of the gravity: 0.95 m/s on Titan; the preferred pace under it
  let lopers = 0
  for (let seed = 1; seed <= 200; seed++) {
    const t = bodyParams(seed, { age: 30, gravity: TITAN_G })
    assert.ok(t.pace < t.walkMax, 'a pace under the fastest walk: ' + t.pace + ' ' + t.walkMax)
    assert.ok(t.walkMax > 0.85 && t.walkMax < 1.05, 'walkMax ' + t.walkMax)
    if (t.loper) lopers++
    else assert.equal(gaitShape(t, t.pace).flight, 0, 'walks at its pace')
    // at a run (1.6 x walkMax) everybody lopes, with a short float: a heavy suit, not a moon hop
    const run = gaitShape(t, 1.6 * t.walkMax)
    assert.ok(run.k > 0.99 && run.flight > 0.2 && run.flight < 0.5, 'float ' + run.flight)
    assert.ok(run.apex < 0.05, 'apex ' + run.apex)
    // indoors no lope at all
    assert.equal(gaitShape(bodyParams(seed, { age: 30, gravity: TITAN_G, indoors: true }), 1.6 * t.walkMax).flight, 0)
  }
  assert.ok(lopers > 15 && lopers < 50, 'a minority lope at their pace: ' + lopers)
  // the walk: legs nearly straight at mid-stance, a bob of a few centimetres, the pelvis about 0.52 H
  const t = bodyParams(12, { age: 30, gravity: TITAN_G })
  const w = new Float32Array(JOINT_COUNT * 3)
  const ys = []
  for (let i = 0; i < 40; i++) {
    poseInto(w, t, { walk: 1, speed: t.pace, phase: i / 40, t: 0 })
    ys.push(w[1])
  }
  const bob = Math.max(...ys) - Math.min(...ys)
  assert.ok(bob > 0.015 && bob < 0.06, 'bob ' + bob)
  const mean = ys.reduce((a, b) => a + b, 0) / ys.length / t.H
  assert.ok(mean > 0.5 && mean < 0.54, 'pelvis / H ' + mean)
})

function line(n = 300) {
  const list = [{ id: 'home:a', kind: 'home', x: -300, z: 0, door: true }]
  for (let i = 0; i < 40; i++) list.push({ id: 'spot:' + i, kind: 'spot', x: i * 5, z: 0 })
  return createCharacters({ count: n, seed: 8, places: placeIndex(list, { x0: -10, z0: -10, x1: 210, z1: 10 }), startHour: 13, hoursPerSecond: 0 })
}

test('levels by size on screen: a bigger view (more pixels a metre) draws the same people at higher levels', () => {
  const a = line(), b = line()
  for (let f = 0; f < 20; f++) {
    a.update(1 / 60, { eye: [0, 1.7, -3], pxPerM: 400 })
    b.update(1 / 60, { eye: [0, 1.7, -3], pxPerM: 1600 })
  }
  const rank = { near: 3, mid: 2, far: 1, dot: 0, hidden: -1 }
  const sum = (s) => s.people.reduce((n, p) => n + (p.indoors ? 0 : rank[p.lod]), 0)
  assert.ok(sum(b) > sum(a), sum(b) + ' > ' + sum(a))
})

test('a level change cross-fades: both levels drawn for FADE seconds, with dither codes of opposite sign', () => {
  const sys = line(60)
  for (let f = 0; f < 10; f++) sys.update(1 / 60, { eye: [0, 1.7, -3] })
  const bodies = createBodies(sys)
  bodies.update({ dt: 0 })
  const p = sys.people.find((q) => !q.indoors && q.dl === 'far')
  assert.ok(p, 'someone drawn far')
  p.lod = 'dot'
  let c = bodies.update({ dt: 0.01 })
  assert.ok(c.fading >= 1)
  assert.equal(p.fl, 'far')
  assert.equal(p.dl, 'dot')
  for (let i = 0; i < 40; i++) c = bodies.update({ dt: FADE / 20 })
  assert.equal(p.fl, null, 'the fade is over')
  // the whole set fading out gives its live programs back at once
  bodies.fadeAll(-1)
  c = bodies.update({ dt: 0.01 })
  assert.equal(c.near + c.mid, 0)
  assert.equal(c.regions, 0)
  bodies.dispose()
})

test('a district in steps: the generator yields many times and builds the same people as createCharacters', () => {
  const list = [{ id: 'home:a', kind: 'home', x: 0, z: 0, door: true }, { id: 'spot:a', kind: 'spot', x: 4, z: 4 }]
  const opts = { count: 1000, seed: 5, places: placeIndex(list, { x0: -20, z0: -20, x1: 20, z1: 20 }), startHour: 13 }
  const g = characterSteps(opts)
  let r,
    steps = 0
  while (!(r = g.next()).done) steps++
  assert.ok(steps >= 6, String(steps))
  const whole = createCharacters(opts)
  assert.deepEqual(r.value.people.map((p) => [p.x, p.z, p.body.H]), whole.people.map((p) => [p.x, p.z, p.body.H]))
})

test('the market: a queue at a stall (two at the counter, the rest in a line), and talk in groups', () => {
  const st = { id: 'stall:q', kind: 'stall', x: 0, z: 0, face: 0, width: 2.4, front: [0, 1.2], back: [0, -1.1], box: [-1.2, -0.5, 1.2, 0.5], counter: [-1.2, 0, -0.5, 1.2, 0.95, 0.5] }
  const list = [st, { id: 'home:a', kind: 'home', x: 0, z: 30, door: true }]
  const sys = createCharacters({ count: 6, seed: 3, places: placeIndex(list, { x0: -15, z0: -5, x1: 15, z1: 15 }), startHour: 13, brain: 'agent', hoursPerSecond: 0 })
  sys.people.forEach((p, i) => {
    Object.assign(p, { x: -6 + i * 2.4, z: 6, indoors: false, active: true })
    p.mind.indoors = false
    sys.steer(p.id, { goal: 'eat:stall:q', duration_s: 5 })
  })
  for (let f = 0; f < 72 * 12; f++) sys.update(1 / 72, { eye: [0, 1.7, 8] })
  const at = sys.people.filter((p) => p.qi >= 0 && p.qi < 2)
  const waiting = sys.people.filter((p) => p.qi >= 2)
  assert.ok(at.length <= 2 && waiting.length >= 2, at.length + ' at the counter, ' + waiting.length + ' waiting')
  for (const p of waiting) assert.ok(Math.hypot(p.x - st.front[0], p.z - st.front[1]) > 1.2, 'a queue, not a scrum at the counter')
})

test('street routes keep to the footways: doors on the loop\'s outside, the last leg square off the pavement', () => {
  const pts = [[0, 0], [100, 0], [100, 60], [0, 60]]
  const loop = loopOf(pts)
  assert.equal(loop.outside, 1)
  const inside = (x, z) => x > 0 && x < 100 && z > 0 && z < 60
  const places = loopPlaces(loop, { avoid: inside })
  for (const p of places.list) assert.ok(!inside(p.x, p.z), p.id + ' is not on the grass')
  const route = loopRouteOf(loop, 4.5)
  const door = places.byKind('home')[0]
  const way = route(50, -4.5, door.x, door.z)
  // every leg stays off the inside (sampled along each leg)
  let prev = [50, -4.5]
  for (const q of way) {
    for (let u = 0; u <= 1; u += 0.1) assert.ok(!inside(prev[0] + (q[0] - prev[0]) * u - 0.01, prev[1] + (q[1] - prev[1]) * u - 0.01) || Math.min(prev[0], q[0]) < 5 || Math.min(prev[1], q[1]) < 5 || Math.max(prev[0], q[0]) > 95 || Math.max(prev[1], q[1]) > 55, 'a leg across the middle')
    prev = q
  }
})

test('street bakes drop only triangles the outfit flags collapse, with a full bake for a mixed crowd', () => {
  const street = line(60), mixed = line(60)
  const a = createBodies(street)
  // A non-street feature must select the full bake even if the other people wear coats.
  for (const p of mixed.people) p.dress = personLook(p)
  mixed.people[0].dress.features |= FEATURE.Bubble
  const b = createBodies(mixed)
  const c = createBodies(line(20))
  try {
    for (const level of ['far', 'dot']) {
      const mesh = bodies => bodies.root.getObjectByName('Characters · ' + level).geometry
      const light = mesh(a), full = mesh(b)
      assert.equal(mesh(c), light, 'shared across districts')
      assert.ok(light.index.count < full.index.count * 0.8, level)
      assert.ok(full.attributes.panel.array.some((v, i) => i % 4 === 1 && v === FEATURE.Bubble))
      const visible = (g, flags) => {
        const { position, normal, wall, panel } = g.attributes, data = []
        for (const j of g.index.array) {
          const bit = panel.getY(j)
          if (bit && !(flags & bit)) continue
          for (const a of [position, normal, wall, panel])
            for (let k = 0; k < a.itemSize; k++) data.push(a.array[j * a.itemSize + k])
        }
        return data
      }
      const flags = new Set(street.people.map(p => p.dress.features))
      for (const mask of flags) assert.deepEqual(visible(light, mask), visible(full, mask), level + ' outfit ' + mask)
    }
  } finally {
    a.dispose()
    b.dispose()
    c.dispose()
  }
})

test('The far and dot chest reaches inside both the head and the suit helmet with its existing cap', () => {
  const reference = standSignals(), mid = personProgram('mid')
  for (const [sides, rings, triangles] of [[6, 4, 60], [3, 2, 18]]) {
    const part = name => tessellatePerson(mid, { sides, rings, keep: k => k === name })
    const torso = part('Torso')
    assert.equal(torso.triangles, triangles)
    const top = Math.max(...torso.position.filter((v, i) => i % 3 === 1))
    const cap = []
    for (let i = 0; i < torso.position.length; i += 3) {
      if (torso.position[i + 1] === top) cap.push(torso.position.slice(i, i + 3))
    }
    assert.equal(cap.length, sides)
    for (const p of cap) for (let i = 0; i < 3; i++)
      assert.ok(Math.abs(p[i] - (reference.neck[i] + reference.head[i]) / 2) < 1e-6)
    for (const name of ['Head', 'Bubble', 'Helmet']) {
      const bottom = Math.min(...part(name).position.filter((v, i) => i % 3 === 1))
      assert.ok(top - bottom > 0.03, name + ' overlap in metres ' + (top - bottom))
    }
  }
})

test('the first frame of a crowd fade draws only the previous level, including an immediate return', () => {
  const sys = line(1)
  for (let f = 0; f < 10; f++) sys.update(1 / 60, { eye: [0, 1.7, -3] })
  const p = sys.people[0], bodies = createBodies(sys)
  p.indoors = false
  p.lastPose = 0
  const show = (lod, dt = 1 / 72) => {
    p.lod = lod
    return bodies.update({ dt })
  }
  for (const [from, to] of [['near', 'mid'], ['mid', 'far'], ['far', 'dot'], ['dot', 'far'], ['far', 'mid'], ['mid', 'near']]) {
    show('hidden')
    assert.equal(show(from)[from], 1)
    const c = show(to)
    assert.equal(c.fading, 1)
    assert.equal(c[from], 1)
    assert.equal(c[to], 0, from + ' to ' + to)
    assert.equal(show(to, 0)[to], 0, 'a paused fade keeps the same image')
    assert.equal(show(from).fading, 0, 'return before an incoming pixel appeared')
    assert.equal(c[from], 1)
    assert.equal(c[to], 0)
    show(to)
    show(to, FADE / 2)
    assert.equal(c[from], 1)
    assert.equal(c[to], 1)
    show(to, FADE / 2)
    assert.equal(c[from], 0)
    assert.equal(c[to], 1)
    assert.equal(c.fading, 0)
  }
  bodies.dispose()
})

test('reversing a partly visible person keeps both dither masks and the district hands back its actual level', () => {
  const sys = line(1), p = sys.people[0]
  p.indoors = false
  p.lastPose = 0
  p.lod = 'near'
  const bodies = createBodies(sys)
  const change = (lod, dt) => {
    p.lod = lod
    bodies.update({ dt })
  }
  const masks = () => ['near', 'mid'].map(level => bodies.programs[level].visibleGroups[0].fade)
  change('mid', 0)
  change('mid', FADE / 4)
  assert.deepEqual(masks(), [-0.25, 0.25])
  change('near', 0)
  assert.deepEqual(masks(), [-0.25, 0.25])
  change('near', FADE / 8)
  assert.deepEqual(masks(), [-0.125, 0.125])
  change('mid', 0)
  assert.deepEqual(masks(), [-0.125, 0.125])
  change('mid', FADE)
  bodies.fadeAll(1)
  change('near', FADE)
  assert.equal(p.fl, null)
  change('far', 1 / 72)
  assert.equal(p.fl, 'near')
  assert.equal(bodies.counts.near, 1)
  assert.equal(bodies.counts.mid, 0)
  bodies.dispose()
})

test('skipping a level before it appears gives a needed live slot to a waiting person', () => {
  const sys = line(33)
  for (const [i, p] of sys.people.entries()) {
    p.indoors = false
    p.lastPose = 0
    p.px = 100
    p.lod = i < 32 ? 'mid' : 'far'
  }
  const bodies = createBodies(sys)
  const [first] = sys.people, last = sys.people.at(-1)
  assert.equal(bodies.counts.mid, bodies.slots.mid)
  first.lod = 'far'
  bodies.update({ dt: 1 / 72 })
  first.lod = 'dot'
  last.lod = 'mid'
  sys.people.reverse() // the waiting person is now first
  bodies.update({ dt: 1 / 72 })
  assert.ok(last.sdf.mid >= 0)
  assert.equal(first.sdf.mid, -1)
  assert.equal(first.dl, 'dot')
  bodies.dispose()
})
