// The shared character module (src/engine/characters/): gait, motion, crowd,
// XPBD secondary motion and props, minds and schedules, the tools' steering,
// the body renderer's level of detail, and the lantern market demo's places.
// docs/characters-20261215.md
import test from 'node:test'
import assert from 'node:assert/strict'
import { bodyParams, footSkate, poseInto, J, JOINT_COUNT, BONES } from '../src/engine/characters/gait.js'
import { Xpbd } from '../src/engine/characters/xpbd.js'
import { Crowd } from '../src/engine/characters/crowd.js'
import { dutyAt, identity, ROLES } from '../src/engine/characters/mind.js'
import { createCharacters, LOD_DEFAULTS, placeIndex } from '../src/engine/characters/system.js'
import { createBodies } from '../src/engine/characters/body.js'
import { marketPlaces, marketOptions, MARKET, PARK_Y } from '../src/worlds/lantern-market.js'

const dist = (p, a, b) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2])
const pose = (b, s) => poseInto(new Float32Array(JOINT_COUNT * 3), b, s)

test('a planted foot does not skate, for children, adults and elders, slow and fast', () => {
  for (const age of [8, 30, 50, 75, 85])
    for (const seed of [1, 2, 3]) {
      const b = bodyParams(seed * 31 + age, { age })
      for (const k of [0.5, 1, 1.4]) {
        const skate = footSkate(b, b.pace * k)
        assert.ok(skate < 0.07, `age ${age} seed ${seed} at ${k} x pace: planted foot moves ${skate.toFixed(3)} m/s`)
      }
    }
})

test('limbs keep their lengths in walk, talk, browse and sit poses', () => {
  const b = bodyParams(42, { age: 40 })
  for (const s of [
    { walk: 1, speed: 1.3, phase: 0.3 },
    { walk: 0, talk: 1, t: 2 },
    { walk: 0, browse: 1, t: 1 },
    { walk: 0, sit: 1 },
    { walk: 0.5, speed: 0.6, sit: 0.3, talk: 0.4, phase: 0.8, lookYaw: 0.8, stumble: [0.05, -0.04] },
  ]) {
    const p = pose(b, s)
    assert.ok(p.every(Number.isFinite))
    for (const [hip, knee, ankle] of [[J.lHip, J.lKnee, J.lAnkle], [J.rHip, J.rKnee, J.rAnkle]]) {
      assert.ok(Math.abs(dist(p, hip, knee) - b.thigh) < 2e-3, 'thigh ' + JSON.stringify(s))
      assert.ok(Math.abs(dist(p, knee, ankle) - b.shin) < 2e-3, 'shin ' + JSON.stringify(s))
    }
    for (const [sh, el, wr] of [[J.lShoulder, J.lElbow, J.lWrist], [J.rShoulder, J.rElbow, J.rWrist]]) {
      assert.ok(Math.abs(dist(p, sh, el) - b.upperArm) < 2e-3)
      assert.ok(Math.abs(dist(p, el, wr) - b.foreArm) < 2e-3)
    }
  }
  const sit = pose(b, { sit: 1, seat: 0.46 })
  assert.ok(Math.abs(sit[J.pelvis * 3 + 1] - 0.5) < 1e-6, 'pelvis on the seat')
})

test('state weights blend without pops: a 1% change of a weight moves no joint more than 1.5 cm', () => {
  const b = bodyParams(7)
  for (const key of ['walk', 'sit', 'talk', 'browse'])
    for (let w = 0; w < 1; w += 0.05) {
      const base = { walk: 0.3, speed: 0.5, phase: 0.4, t: 3 }
      const a = pose(b, { ...base, [key]: w })
      const c = pose(b, { ...base, [key]: w + 0.01 })
      for (let j = 0; j < JOINT_COUNT; j++) assert.ok(dist2(a, c, j) < 0.015, key + ' at ' + w.toFixed(2) + ' joint ' + j)
    }
})
const dist2 = (a, c, j) => Math.hypot(a[j * 3] - c[j * 3], a[j * 3 + 1] - c[j * 3 + 1], a[j * 3 + 2] - c[j * 3 + 2])

test('no two people move alike: bodies, paces and phases differ', () => {
  const bs = Array.from({ length: 50 }, (_, k) => bodyParams(1000 + k, { age: 20 + k }))
  const paces = new Set(bs.map((b) => b.pace.toFixed(3)))
  assert.ok(paces.size > 45)
  const a = pose(bs[0], { walk: 1, speed: 1.2, phase: 0.25 })
  const c = pose(bs[1], { walk: 1, speed: 1.2, phase: 0.25 })
  assert.ok(dist2(a, c, J.lWrist) > 0.01)
  // in a running system the gait phases spread out
  const places = smallPlaces()
  const sys = createCharacters({ count: 24, seed: 4, places, startHour: 19 })
  const fr = []
  for (let f = 0; f < 1800; f++) {
    sys.update(1 / 60)
    if (f % 300 === 299) fr.push(...sys.people.filter((p) => p.speed > 0.4).map((p) => p.phase % 1))
  }
  const walkers = fr
  const mean = fr.reduce((s, v) => s + v, 0) / fr.length
  const sd = Math.sqrt(fr.reduce((s, v) => s + (v - mean) ** 2, 0) / fr.length)
  assert.ok(walkers.length > 10 && sd > 0.2, 'phases spread: sd ' + sd.toFixed(2))
})

test('feet follow uneven ground (each foot on the ground under it)', () => {
  const places = smallPlaces()
  const slope = (x) => 0.15 * x
  const sys = createCharacters({ count: 1, seed: 2, places, groundAt: (x) => slope(x), startHour: 19 })
  const p = sys.people[0]
  p.heading = 0 // facing +z: left foot at +x
  p.mind.goal = { kind: 'wait', from: 'agent', until: 1e9 }
  sys.update(1 / 60, { eye: [p.x, 1.6, p.z] })
  const w = p.world
  const dl = w[J.lAnkle * 3 + 1] - slope(w[J.lAnkle * 3])
  const dr = w[J.rAnkle * 3 + 1] - slope(w[J.rAnkle * 3])
  assert.ok(Math.abs(dl - dr) < 0.01, 'both ankles the same height over their own ground: ' + dl.toFixed(3) + ' ' + dr.toFixed(3))
})

function smallPlaces() {
  const list = []
  for (let i = 0; i < 4; i++) {
    const x = -6 + i * 4
    list.push({ id: 'stall:' + i, kind: 'stall', x, z: 0, face: 0, width: 2.4, front: [x, 1.2], back: [x, -1.1], box: [x - 1.2, -0.5, x + 1.2, 0.5], counter: [x - 1.2, 0, -0.5, x + 1.2, 0.95, 0.5], lanterns: [[x, 2.4, 0.6, 0.35]], props: [[x, 1.02, 0, 0.06]] })
  }
  list.push({ id: 'bench:0', kind: 'bench', x: 0, z: 6, face: 0, seat: [0, 6.1] })
  list.push({ id: 'home:a', kind: 'home', x: -15, z: 10, door: true }, { id: 'home:b', kind: 'home', x: 15, z: 10, door: true })
  list.push({ id: 'work:a', kind: 'work', x: 0, z: -15, door: true })
  return placeIndex(list, { x0: -10, z0: -4, x1: 10, z1: 8 })
}

test('motion: starts, turns and stops within its limits', () => {
  const sys = createCharacters({ count: 1, seed: 9, places: smallPlaces(), startHour: 19, brain: 'agent' })
  const p = sys.people[0]
  Object.assign(p, { x: -8, z: 3, heading: Math.PI, speed: 0 })
  sys.steer(p.id, { goal: 'place:bench:0' })
  let maxAcc = 0,
    maxTurn = 0,
    last = { s: 0, h: p.heading }
  const dt = 1 / 72
  for (let f = 0; f < 72 * 20; f++) {
    sys.update(dt)
    maxAcc = Math.max(maxAcc, Math.abs(p.speed - last.s) / dt)
    maxTurn = Math.max(maxTurn, Math.abs(Math.atan2(Math.sin(p.heading - last.h), Math.cos(p.heading - last.h))) / dt)
    last = { s: p.speed, h: p.heading }
  }
  assert.ok(maxAcc <= 2.25, 'acceleration ' + maxAcc.toFixed(2))
  assert.ok(maxTurn <= 3.25, 'turn rate ' + maxTurn.toFixed(2))
  const bench = sys.places.get('bench:0')
  assert.ok(Math.hypot(p.x - bench.x, p.z - bench.z) < 1, 'arrived')
  assert.ok(p.speed < 0.05, 'stopped')
})

test('crowd: bodies part by mass, keep out of stalls, and report bumps', () => {
  const crowd = new Crowd()
  crowd.addBox(-1, -1, 1, 1, 'stall:x')
  const a = { x: 3, z: 0, vx: 1, vz: 0, r: 0.25, mass: 80, active: true }
  const b = { x: 3.3, z: 0, vx: -1, vz: 0, r: 0.25, mass: 40, active: true }
  const c = { x: 0.9, z: 0, vx: -1, vz: 0, r: 0.25, mass: 60, active: true }
  const ev = crowd.solve([a, b, c], null, 2)
  assert.ok(b.x - a.x >= 0.5 - 1e-6)
  assert.ok(3 - a.x < b.x - 3.3, 'the lighter one moved further')
  assert.ok(c.x >= 1.25 - 1e-6, 'out of the stall')
  assert.ok(ev.some((e) => e.b === 1 && e.speed > 1))
  assert.ok(ev.some((e) => e.b === 'stall:x'))
  // the person is not pushed
  const d = { x: 0, z: 5, vx: 0, vz: 0, r: 0.25, mass: 60, active: true }
  const person = { x: 0.1, z: 5, r: 0.3 }
  crowd.solve([d], person, 1)
  assert.equal(person.x, 0.1)
  assert.ok(Math.hypot(d.x - person.x, d.z - person.z) >= 0.55 - 1e-6)
})

test('xpbd: a lantern swings at its length and settles; a knocked prop falls and sleeps on the ground', () => {
  const ph = new Xpbd({ groundAt: () => 0 })
  const a = ph.add(0, 2.4, 0, { mass: 0 })
  const b = ph.add(0, 2.05, 0, { mass: 0.4 })
  ph.link(a, b)
  ph.boxes.push([-1, 0, -0.5, 1, 0.95, 0.5])
  const prop = ph.add(0, 1.02, 0, { mass: 0.3, radius: 0.06, friction: 0.2 })
  for (let i = 0; i < 120; i++) ph.step(1 / 60)
  assert.ok(Math.abs(ph.p[prop * 3 + 1] - 1.01) < 0.01, 'the prop rests on the counter')
  ph.step(1 / 60)
  ph.push(b, 1.5, 0, 0)
  let maxLen = 0
  for (let i = 0; i < 60; i++) {
    ph.step(1 / 60)
    maxLen = Math.max(maxLen, Math.abs(Math.hypot(ph.p[b * 3] - 0, ph.p[b * 3 + 1] - 2.4) - 0.35))
  }
  assert.ok(maxLen < 0.01, 'string length kept: ' + maxLen)
  assert.ok(ph.p[b * 3] !== 0, 'it swung')
  ph.push(prop, 2.5, 1, 0)
  for (let i = 0; i < 300; i++) ph.step(1 / 60)
  assert.ok(Math.abs(ph.p[prop * 3 + 1] - 0.06) < 0.005, 'on the ground: ' + ph.p[prop * 3 + 1])
  assert.ok(ph.p[prop * 3] > 1, 'off the counter')
  assert.equal(ph.awake[prop], 0, 'asleep')
})

test('minds: roles, schedules, needs and memory', () => {
  assert.equal(dutyAt('worker', 10), 'work')
  assert.equal(dutyAt('worker', 3), 'home')
  assert.equal(dutyAt('stallholder', 19), 'work')
  assert.equal(dutyAt('elder', 23), 'home')
  const ids = Array.from({ length: 200 }, (_, k) => identity(5, k))
  for (const r of ROLES.filter((r) => r !== 'stallholder')) assert.ok(ids.some((i) => i.role === r), r)
  for (const i of ids) assert.ok(!('name' in i), 'no names')
  // at ten in the morning the workers go in at their doors; the hungry eat and remember it
  const sys = createCharacters({ count: 30, seed: 3, places: smallPlaces(), startHour: 10, hoursPerSecond: 0 })
  for (let f = 0; f < 60 * 90; f++) sys.update(1 / 60)
  const workers = sys.people.filter((p) => p.ident.role === 'worker')
  assert.ok(workers.length > 0)
  assert.ok(workers.filter((p) => p.indoors).length >= workers.length * 0.8, 'workers at work: ' + workers.filter((p) => p.indoors).length + '/' + workers.length)
  assert.ok(sys.people.some((p) => p.mind.memory.some((m) => m.what === 'ate')), 'someone ate')
  assert.ok(sys.people.every((p) => p.mind.memory.length <= 8))
})

test('tools: goals, talk, say, release; the agent brain waits for goals', () => {
  const sys = createCharacters({ count: 12, seed: 8, places: smallPlaces(), startHour: 19, brain: 'agent' })
  for (let f = 0; f < 120; f++) sys.update(1 / 60)
  assert.ok(sys.people.every((p) => !p.mind.goal), 'no rule goals under the agent brain')
  const [a, b] = sys.people.filter((p) => !p.indoors)
  const r = sys.steer(a.id, { goal: 'talk:' + b.id, say: 'Fresh pears today?' })
  assert.equal(r.sent.goal, 'talk:' + b.id)
  for (let f = 0; f < 60 * 15; f++) sys.update(1 / 60)
  assert.equal(a.activity, 'talk')
  assert.equal(b.activity, 'talk')
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.6)
  assert.equal(sys.describe(a).said, undefined, 'the line has been said and is over')
  assert.ok(a.mind.memory.some((m) => m.what === 'said a line'))
  sys.steer(a.id, { goal: 'sit:bench:0' })
  for (let f = 0; f < 60 * 25; f++) sys.update(1 / 60)
  assert.equal(a.activity, 'sit')
  assert.ok(a.w.sit > 0.9)
  assert.throws(() => sys.steer(a.id, { goal: 'fly' }), /Unknown goal/)
  assert.throws(() => sys.steer('nobody', { goal: 'home' }), /Unknown character/)
  assert.throws(() => sys.steer(a.id, { goal: 'talk:' + a.id }), /another character/)
  assert.equal(sys.steer(a.id, { action: 'stop' }).released, true)
  const d = sys.describe(b)
  for (const k of ['id', 'name', 'role', 'age', 'needs', 'goal', 'memory', 'home', 'work', 'metres']) assert.ok(k in d, k)
})

test('level of detail and the CPU budget: the size thresholds grow under a tiny budget; every person drawn once, at most four draws', () => {
  const places = smallPlaces()
  const sys = createCharacters({ count: 40, seed: 6, places, startHour: 19, lod: { budgetMs: 0.001 } })
  for (let f = 0; f < 200; f++) sys.update(1 / 60, { eye: [0, 1.6, 2] })
  assert.ok(sys.stats.nearPx > LOD_DEFAULTS.nearPx && sys.stats.midPx > LOD_DEFAULTS.midPx, 'fewer people near and mid')
  const bodies = createBodies(sys)
  const c = bodies.update()
  const out = sys.people.filter((p) => !p.indoors && p.lod !== 'hidden').length
  assert.equal(c.near + c.mid + c.far + c.dot, out, 'each person at one level (no fade under way)')
  assert.equal(c.people, out)
  assert.ok(c.near <= bodies.slots.near && c.mid <= bodies.slots.mid, 'the live SDF slots are capped')
  assert.ok(c.draws <= 4)
  bodies.dispose()
})

test('the lantern market: options, stalls inside the open part of the park, no stall overlaps another', () => {
  assert.equal(marketOptions('#london'), null)
  assert.equal(marketOptions('#london?view=aisle').count, 150)
  assert.equal(marketOptions('#london?view=aisle&chars=0').count, 0)
  assert.deepEqual(marketOptions('#london?chars=150&view=market'), { count: 150, brain: 'rules', hour: 19, rate: 1 })
  assert.equal(marketOptions('#london?chars=5000').count, 600)
  assert.equal(marketOptions('#london?chars=0').count, 0)
  assert.equal(marketOptions('#london?chars=x'), null)
  assert.equal(marketOptions('#london?chars=20&charbrain=agent&charhour=9').brain, 'agent')
  const places = marketPlaces()
  const stalls = places.byKind('stall')
  assert.ok(stalls.length >= 40)
  for (const s of stalls) {
    assert.ok(s.box[0] >= MARKET.x0 && s.box[2] <= MARKET.x1 && s.box[1] >= MARKET.z0 && s.box[3] <= MARKET.z1, s.id)
    for (const t of stalls) if (t !== s) assert.ok(s.box[2] <= t.box[0] || t.box[2] <= s.box[0] || s.box[3] <= t.box[1] || t.box[3] <= s.box[1], s.id + ' overlaps ' + t.id)
  }
  // 150 people, a minute of market: everyone stays out of the stalls' counters
  const sys = createCharacters({ count: 150, seed: 11, places, groundAt: () => PARK_Y, startHour: 19 })
  for (let f = 0; f < 60 * 60; f++) sys.update(1 / 60, { eye: [65, PARK_Y + 1.6, 161] })
  for (const p of sys.people) {
    if (p.indoors) continue
    for (const s of stalls) {
      const inside = p.x > s.box[0] + 0.05 && p.x < s.box[2] - 0.05 && p.z > s.box[1] + 0.05 && p.z < s.box[3] - 0.05
      assert.ok(!inside, p.id + ' inside ' + s.id)
    }
  }
  const acts = new Set(sys.people.map((p) => p.activity))
  for (const a of ['walk', 'browse', 'work']) assert.ok(acts.has(a), a)
})

test('world tools: list_characters and steer_character reach the shared characters (world.characterSystem)', async () => {
  const { worldTools } = await import('../src/engine/webmcp-world.js')
  const { PerspectiveCamera, Vector3 } = await import('three')
  const sys = createCharacters({ count: 10, seed: 8, places: smallPlaces(), startHour: 19 })
  sys.update(1 / 60)
  const world = {
    pins: [],
    objects: new Map(),
    layers: new Map(),
    preset: { night: false },
    setNight() {},
    characterSystem: {
      characters: (n = 12) => sys.list(0, 0, n).map((c) => ({ ...c, at: c.metres })),
      find: (id) => sys.find(id),
      steer: ({ id, ...rest }) => sys.steer(id, rest),
      head: (id) => (sys.find(id) ? [0, 1.6, 0] : null),
    },
  }
  const camera = new PerspectiveCamera(45, 1.5, 0.1, 9000)
  camera.position.set(0, 3, 12)
  const target = new Vector3()
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const player = { camera, controls: { target, update() {} }, world, view: { camera: [0, 3, 12], target: [0, 0, 0], viewpoints: [] } }
  const host = {
    player,
    worlds: [{ id: 'london', name: 'Docklands', place: 'London' }],
    current: () => ({ id: 'london' }),
    navigate() {},
    ready: () => true,
    name: (x) => x,
    now: () => 0,
    frame: () => {},
    sleep: async () => {},
    reducedMotion: () => false,
    fetchJSON: async () => {
      throw new Error('none')
    },
  }
  const api = worldTools(host)
  const list = await api.call('list_characters')
  assert.equal(list.characters.length, sys.people.filter((p) => !p.indoors).length)
  assert.ok(list.goals.includes('talk:<id>'))
  const someone = list.characters[0]
  assert.ok(someone.role && someone.needs && Array.isArray(someone.memory))
  const r = await api.call('steer_character', { id: someone.id, goal: 'sit', mood: 'playful', say: 'A good evening for it.' })
  assert.equal(r.sent.goal, 'sit')
  assert.equal(r.sent.emotion, 'happy')
  await assert.rejects(api.call('steer_character', { id: someone.id, cue: 'stomp' }), /takes no cue/)
  await assert.rejects(api.call('steer_character', { id: someone.id, goal: 'fly' }), /Unknown goal/)
  await assert.rejects(api.call('steer_character', { id: someone.id, goal: 'home', action: 'stop' }), /send it alone/)
  assert.equal((await api.call('steer_character', { id: someone.id, action: 'stop' })).released, true)
})
