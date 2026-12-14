import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { Physics } from '../src/engine/physics.js'
import { createLucidRig } from '../src/engine/physics-lucid.js'
import { createSDF, fromLucid } from '../src/engine/sdf.js'
import { createBuoy } from '../src/worlds/buoy.js'

function close(a, b, epsilon = 1e-6) {
  assert.ok(Math.abs(a - b) < epsilon, `${a} differs from ${b} by more than ${epsilon}`)
}

test('fixed stepping stays consistent at 6 and 90 FPS and caps pauses', () => {
  function fall(hz) {
    const p = new Physics(),
      ball = new Group()
    p.add(ball, { shape: 'sphere', radius: 0.2, mass: 1 })
    let ticks = 0
    const unsubscribe = p.beforeStep(() => ticks++)
    for (let i = 0; i < hz; i++) p.step(1 / hz)
    close(p.time, 1)
    const y = ball.position.y
    unsubscribe()
    assert.equal(p.step(100), 30)
    assert.equal(ticks, 120)
    assert.throws(() => p.step(NaN))
    p.dispose()
    return y
  }
  close(fall(6), fall(90))
  close(fall(144), -4.93, 0.02)
})

test('parented render transforms map to world colliders and Y-up plane', () => {
  const physics = new Physics(),
    parent = new Group(),
    ball = new Group()
  parent.position.set(2, 3, 4)
  parent.rotation.z = Math.PI / 2
  parent.scale.setScalar(2)
  parent.add(ball)
  ball.position.x = 1
  const body = physics.add(ball, { shape: 'sphere', radius: 0.5, mass: 1 })
  close(body.position.y, 5)
  physics.add(new Group(), { shape: 'plane' })
  for (let i = 0; i < 20; i++) physics.step(0.1)
  const worldPosition = ball.getWorldPosition(new Vector3())
  close(worldPosition.y, 0.5, 0.01)
  close(worldPosition.x, 2)
  close(ball.rotation.z, 0)
})

test('transformed SDF contacts, restitution, and unregister', () => {
  const field = createSDF({ root: 'a', nodes: { a: { type: 'sphere', radius: 1 } } })
  field.position.y = -1
  field.scale.setScalar(2)
  const p = new Physics({ gravity: [0, 0, 0] }),
    ball = new Group()
  ball.position.y = 1.4
  const body = p.add(ball, { shape: 'sphere', radius: 0.5, mass: 1, velocity: [0, -1, 0] })
  const unbind = p.addSDF(field, { restitution: 0.4 })
  p.step(p.dt)
  close(ball.position.y, 1.5)
  close(body.velocity.y, 0.4, 0.001)
  unbind()
  body.velocity.y = -1
  p.step(0.1)
  close(ball.position.y, 1.4, 0.001)
  field.dispose()
})

test('distance links bind named bodies and removal cleans up', () => {
  const physics = new Physics(),
    obj = new Group()
  obj.position.set(0, -2, 0)
  physics.add(new Group(), { shape: 'box', halfExtents: [1, 1, 1], id: 'tower' })
  physics.add(obj, { shape: 'cylinder', radius: 0.3, height: 0.4, mass: 1, id: 'hook' })
  physics.link({ type: 'distance', a: 'tower', b: 'hook' })
  physics.step(0.2)
  close(obj.position.y, -2, 0.001)
  physics.remove('tower')
  assert.equal(physics.world.constraints.length, 0)
  physics.step(0.2)
  assert.ok(obj.position.y < -2.1)
  physics.dispose()
  assert.equal(physics.world.bodies.length, 0)
  assert.throws(() => physics.link({ a: 'tower', b: 'hook' }), /endpoints/)
})

test('Lucid phase targets animate SDF transforms through XPBD at variable cadence', () => {
  const doc = {
    params: { speed: { value: Math.PI * 2 } },
    rig: {
      phase: {
        gait: {
          driver: { expr: 'mul', args: ['time', 'speed'] },
          followers: { lift: { waveform: 'step', amplitude: 1 } },
        },
      },
    },
    physics: {
      gravity: [0, 0, 0],
      dt: 0.01,
      bodies: [
        { name: 'foot', pos: [0, 0, 0] },
        { name: 'body', pos: [0, 2, 0] },
      ],
      distanceConstraints: [{ bodyA: 'foot', bodyB: 'body' }],
      positionConstraints: [{ body: 'foot', rigTarget: 'gait_lift', compliance: 0 }],
    },
    root: {
      type: 'union',
      children: ['foot', 'body'].map((key) => ({
        type: 'transform',
        transform: { translate: { var: 'phys_' + key } },
        child: { type: 'sphere', params: { r: 0.2 } },
      })),
    },
  }
  const mesh = createSDF(fromLucid(doc))
  const rig = createLucidRig(doc, mesh)
  rig.step(0.21)
  rig.step(0.19)
  close(mesh.distanceLocal(new Vector3(0, 1, 0)), -0.2)
  close(mesh.distanceLocal(new Vector3(0, 3, 0)), -0.2, 0.001)
  for (let i = 0; i < 4; i++) rig.step(0.15)
  close(mesh.distanceLocal(new Vector3()), -0.2)
  mesh.dispose()
})

test('wave station floats and the suspended instrument remains attached', () => {
  const physics = new Physics()
  const buoy = createBuoy({
    physics,
    position: [1, 10, 2],
    heightAt: (x, z, t) => 10 + 0.3 * Math.sin(2 * t + x),
  })
  const [hull, payload] = buoy.children
  for (let i = 0; i < 60; i++) physics.step(1 / 6)
  close(hull.position.y, 9.62, 0.35)
  const craneTip = hull.localToWorld(new Vector3(1.83, 2.75, 0))
  const cableTop = payload.localToWorld(new Vector3(0, 1.15, 0))
  close(craneTip.distanceTo(cableTop), 0, 0.02)
  buoy.dispose()
  assert.equal(physics.world.bodies.length, 0)
  assert.equal(physics.callbacks.size, 0)
})

test('hinge motors and fixed locks drive the bound objects', () => {
  const physics = new Physics({ gravity: [0, 0, 0] })
  const anchor = new Group(),
    rotor = new Group(),
    arm = new Group()
  arm.position.x = 1
  physics.add(anchor, { id: 'origin', shape: 'sphere', radius: 0.1 })
  physics.add(rotor, { id: 'rotor', shape: 'sphere', radius: 0.1, mass: 1 })
  physics.add(arm, { id: 'arm', shape: 'sphere', radius: 0.1, mass: 1 })
  const motor = physics.link({
    a: 'origin',
    b: 'rotor',
    type: 'hinge',
    axisA: [0, 1, 0],
    axisB: [0, 1, 0],
  })
  motor.enableMotor()
  motor.setMotorSpeed(1)
  physics.link({ a: 'rotor', b: 'arm', type: 'lock' })
  for (let i = 0; i < 15; i++) physics.step(0.1)
  close(arm.position.length(), 1, 0.01)
  assert.ok(Math.abs(arm.position.z) > 0.9)
  close(arm.position.y, 0)
  physics.dispose()
})
