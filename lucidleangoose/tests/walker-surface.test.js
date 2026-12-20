import test from 'node:test'
import assert from 'node:assert/strict'
import { createBodies, FADE } from '../src/engine/characters/body.js'
import { createCharacters, placeIndex } from '../src/engine/characters/system.js'

const dt = 1 / 72
const distance = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]))
const points = shape => [shape.center, shape.size, shape.quat, shape.a, shape.b].flatMap(v => v?.toArray() ?? [])

function fieldSnapshot(program) {
  return program.visibleGroups.map(group => group.shapes.map(shape => points(shape)))
}

test('the live near walker deforms its surface without moving hands, shoes or joints', t => {
  const places = placeIndex([{ id: 'home:test', kind: 'home', x: 0, z: 0 }],
    { x0: -20, x1: 20, z0: -20, z1: 20 })
  const system = createCharacters({ count: 1, seed: 9, brain: 'agent', places, hoursPerSecond: 0, lod: { bodies: 1 } })
  const walker = system.people[0]
  Object.assign(walker, { indoors: false, heading: 0, x: 0, z: 0, coat: false, carry: 0 })
  const bodies = createBodies(system, { world: { renderedBy: 'webgpu' }, tier: 'quest' })
  t.after(() => { bodies.dispose(); system.dispose() })
  const program = bodies.programs.near
  function step(eye) {
    system.update(dt, { eye, pxPerM: 400 })
    bodies.update({ dt })
  }
  for (let i = 0; i < 12; i++) step()
  assert.equal(walker.speed, 0)
  assert.equal(walker.dl, 'near')
  const slot = walker.sdf.near
  const movingParts = new Set()
  let strongest = 0, calfDifference = 0

  function inspect() {
    assert.equal(walker.sdf.near, slot)
    const surface = walker.nearBody?.surface
    assert.equal(surface?.offset.length, 33, 'The normal near walker has a live surface response')
    const [left, right] = ['lCalfR','rCalfR'].map(key => [...program.signals['p'+slot+'_'+key]])
    calfDifference = Math.max(calfDifference, distance(left,right))
    const volume = a => a[0]*a[1]*a[2]
    assert.ok(Math.abs(volume(left)/volume(right)-1)<1e-6)
    bodies.update({dt:0})
    assert.deepEqual([...program.signals['p'+slot+'_lCalfR']],left)
    assert.deepEqual([...program.signals['p'+slot+'_rCalfR']],right)
    const offset = surface.offset.slice()
    assert.ok(offset.every(Number.isFinite))
    strongest = Math.max(strongest, Math.hypot(...offset))
    const groups = program.visibleGroups.slice()
    assert.ok(groups.length > 0)
    const topology = groups.map(g => g.shapes.slice())
    const active = fieldSnapshot(program)
    assert.ok(active.flat(2).every(Number.isFinite))
    const anchors = new Map()
    for (const [part, a, b] of [
      ['ArmL', 'lWrist', 'lHand'], ['ArmR', 'rWrist', 'rHand'],
      ['LegL', 'lHeel', 'lToe'], ['LegR', 'rHeel', 'rToe'],
    ]) {
      const groupIndex = groups.findIndex(g => g.shapes[0].layerId.endsWith('/' + part))
      const signal = key => program.signals[`p${slot}_${key}`]
      const i = groups[groupIndex].shapes.findIndex(s => s.type === 'taper' &&
        distance(s.a.toArray(), signal(a)) < 1e-8 && distance(s.b.toArray(), signal(b)) < 1e-8)
      assert.ok(i >= 0, `Find the ${part} ${a}–${b} taper on its anchors`)
      anchors.set(part, [groupIndex, i, [...signal(a)], [...signal(b)], a, b])
    }
    const local = walker.pose.slice(), world = walker.world.slice()
    try {
      surface.offset.fill(0)
      bodies.update({ dt: 0 })
      assert.deepEqual(program.visibleGroups, groups)
      const neutral = fieldSnapshot(program)
      for (const [i, group] of groups.entries()) {
        assert.equal(program.visibleGroups[i], group)
        assert.equal(group.shapes.length, topology[i].length)
        group.shapes.forEach((shape, k) => assert.equal(shape, topology[i][k]))
        const part = group.shapes[0].layerId.split('/').at(-1)
        if (active[i].some((shape, k) => distance(shape, neutral[i][k]) > 1e-6)) movingParts.add(part)
      }
      for (const [part, [group, shape, first, second, a, b]] of anchors) {
        assert.deepEqual(active[group][shape], neutral[group][shape], `${part} hand or shoe is rigid`)
        assert.deepEqual(program.signals[`p${slot}_${a}`], first)
        assert.deepEqual(program.signals[`p${slot}_${b}`], second)
      }
      assert.deepEqual(walker.pose, local)
      assert.deepEqual(walker.world, world)
    } finally {
      surface.offset.set(offset)
      bodies.update({ dt: 0 })
    }
  }

  system.steer(walker.id, { move: [0, 1], duration_s: 2 })
  for (let i = 0; i < 54; i++) {
    step()
    if (i % 9 === 8) inspect()
  }
  assert.ok(walker.speed > 0.5)
  const heading = walker.heading
  system.steer(walker.id, { move: [0.7, 1], duration_s: 1 })
  for (let i = 0; i < 24; i++) {
    step()
    if (i % 8 === 7) inspect()
  }
  assert.ok(Math.abs(walker.heading - heading) > 0.1)
  system.steer(walker.id, { action: 'stop' })
  for (let i = 0; i < 60; i++) {
    step()
    if (i % 12 === 11) inspect()
  }
  assert.ok(walker.speed < 0.05)
  assert.ok(calfDifference > .001, 'Left and right fields flex independently')
  assert.ok(strongest > 1e-4, 'Moving joints excite the surface')
  for (const part of ['Torso', 'ArmL', 'ArmR', 'LegL', 'LegR']) {
    assert.ok(movingParts.has(part), `${part} responds in the rendered near field`)
  }

  const oldResponse = walker.nearBody.surface
  for (let i = 0; i < Math.ceil(FADE / dt) + 3; i++) step([walker.x + 10, 1.7, walker.z])
  assert.equal(walker.dl, 'mid')
  assert.equal(walker.sdf.near, -1)
  assert.equal(walker.nearBody, null)
  assert.equal(program.visibleGroups.length, 0)
  for (let i = 0; i < 4 && !walker.nearBody; i++) step()
  assert.equal(walker.sdf.near, slot)
  assert.ok(walker.nearBody?.surface)
  assert.notEqual(walker.nearBody.surface, oldResponse)
  assert.ok(walker.nearBody.surface.offset.every(value => value === 0), 'A reclaimed slot starts with a resting surface')
  step([1e4, 0, 1e4])
  assert.equal(walker.nearBody, null, 'A direct jump to hidden also releases the surface')
})

test('a discontinuous world origin clears surface velocity and the fallback skips simulation', t => {
  for (const renderedBy of ['webgl2', 'webgpu']) {
    const places = placeIndex([{ id:'home', kind:'home', x:0, z:0 }],
      { x0:-20, x1:20, z0:-20, z1:20 })
    const sys = createCharacters({ count:1, seed:9, brain:'agent', places, hoursPerSecond:0 })
    const p = sys.people[0]
    Object.assign(p,{ indoors:false, heading:0, x:0, z:0, carry:0 })
    const world = {}
    const bodies = createBodies(sys, { world, tier:'quest' })
    t.after(() => { bodies.dispose(); sys.dispose() })
    sys.steer(p.id, { move:[0,1], duration_s:2 })
    for (let i=0; i<8; i++) {
      sys.update(dt)
      bodies.update({dt})
    }
    assert.ok(p.nearBody && !p.nearBody.surface)
    world.renderedBy = renderedBy
    for (let i=0; i<32; i++) {
      sys.update(dt)
      bodies.update({dt})
    }
    assert.ok(p.nearBody)
    const state = p.nearBody.surface
    if (renderedBy === 'webgl2') {
      assert.equal(state, undefined)
      continue
    }
    assert.ok(state.offset.some(x => Math.abs(x) > .001))
    const translated = p.world.map(x => x + 100)
    state.step(translated, dt)
    assert.ok(state.calves.every(p=>p.scale===1 && !p.rate))
    assert.ok(state.offset.every(x => x===0))
    state.step(translated, dt)
    assert.ok(state.offset.every(x => x===0))
    world.renderedBy = 'webgl2'
    bodies.update({ dt:0 })
    sys.update(dt)
    assert.ok(p.nearBody && !p.nearBody.surface)
  }
})
