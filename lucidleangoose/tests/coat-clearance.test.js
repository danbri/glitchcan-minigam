import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { walkCoat, wallGap } from '../scripts/coat-clearance.mjs'
import { bodyParams, J, JOINT_COUNT, poseInto } from '../src/engine/characters/gait.js'
import { coatClearance, personProgram, standSignals, tessellatePerson } from '../src/engine/characters/person-field.js'
import { regionDistance } from '../src/engine/field-sample.js'

test('the coat clears both sleeves and hands through a turn and a stop', () => {
  for (const [seed, hz, route] of [
    [10, 90, { stop:true }], [2, 60, { turn:true, stop:true }], [28, 72, { range:true, turn:true }],
  ]) {
    const row = walkCoat(seed, hz, { ...route, wall:true })
    assert.equal(row.frames, hz * (route.stop ? 3 : 2))
    assert.equal(row.falls, 0)
    assert.equal(row.overlaps, 0, JSON.stringify(row))
    assert.equal(row.breaches, 0, JSON.stringify(row))
    assert.ok(row.minMm.every(gap => gap > 1), JSON.stringify(row))
  }
})

const skirt = program => program.groups.find(g => g.shapes[0].layerId.endsWith('/Skirt'))

test('both fields and the far mesh stop at the two coat planes, even on a tilt', () => {
  const pose = standSignals()
  for (const level of ['near', 'mid']) {
    const program = personProgram(level)
    const group = skirt(program)
    assert.equal(group.shapes.length, 1)
    const [s] = group.shapes
    assert.equal(s.type, 'cone')
    assert.equal(s.size.x, pose.wWaist)
    assert.equal(s.size.z, pose.wHem)
    const axis = s.b.clone().sub(s.a).normalize()
    for (const [end, sign] of [[s.a,-1], [s.b,1]]) {
      assert.ok(Math.abs(regionDistance(group, end)) < 1e-6)
      assert.ok(Math.abs(regionDistance(group, end.clone().addScaledVector(axis, sign*.01)) - .01) < 1e-6)
    }
    if (level !== 'mid') continue
    const mesh = tessellatePerson(program, { keep:name => name === 'Skirt' })
    assert.equal(mesh.triangles, 24)
    for (let i = 0; i < mesh.position.length; i += 3) {
      const vertex = new Vector3().fromArray(mesh.position, i)
      assert.ok(s.bounds.containsPoint(vertex))
      assert.ok(Math.abs(regionDistance(group, vertex)) < 1e-6)
      const height = vertex.sub(s.a).dot(axis)
      assert.ok(Math.min(Math.abs(height), Math.abs(height - 2*s.size.y)) < 1e-6)
    }
  }
})

test('the ring check finds a shallow crossing between samples but permits a leg below the hem', () => {
  const coat = skirt(personProgram('near')).shapes[0]
  const axis = coat.b.clone().sub(coat.a).normalize()
  const x = new Vector3(-axis.y, axis.x, 0).normalize()
  const z = new Vector3().crossVectors(axis, x)
  const centre = coat.b.clone().addScaledVector(axis, .03)
  const leg = { shapes:[{ type:'ellipsoid', center:centre, quat:coat.quat, size:new Vector3(.06,.06,.06) }] }
  assert.ok(wallGap(coat, leg, leg) > 0)
  assert.ok(wallGap(coat, leg, leg, true) < 0)
  const r = coat.size.z + .059
  centre.copy(coat.b).addScaledVector(x, r*Math.cos(Math.PI/48)).addScaledVector(z, r*Math.sin(Math.PI/48))
  assert.ok(wallGap(coat, leg, leg) < 0)
})

test('a swinging hem widens only the outside arm and releases both arms for other tasks', () => {
  const body = bodyParams(234)
  const pose = state => {
    const points = new Float32Array(JOINT_COUNT * 3)
    poseInto(points, body, { phase:.32, walk:1, speed:1.15, ...state })
    return points
  }
  const fit = { handClearance:coatClearance(body), freeHands:1 }
  const neutral = pose(fit)
  const outside = pose({ ...fit, hemSide:.04 })
  assert.ok(outside[3*J.lWrist] > neutral[3*J.lWrist] + .03)
  const right = 3*J.rShoulder
  assert.deepEqual(outside.slice(right), neutral.slice(right))
  for (const task of ['carry','sit','talk','browse']) {
    const action = { [task]:1 }
    assert.deepEqual(pose({ ...fit, ...action, hemSide:.04, freeHands:0 }), pose(action))
  }
})
