import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createBallStrike, nearestTaper } from '../src/engine/characters/ball-strike.js'
import { createBarHand } from '../src/engine/characters/bar-hand.js'
import { createApeReach, createApeStance } from '../src/worlds/crumb-ape-reach.js'

const h = 1 / 720
const vec = array => new Vector3().fromArray(array)
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} vs ${expected}`)
}
function nearVector(actual, expected) {
  assert.ok(actual.distanceTo(expected) < 1e-10, `${actual.toArray()} vs ${expected.toArray()}`)
}

test('nearest taper finds an interior tangent, endpoints and the closest link in a union', () => {
  const link = { id: 'taper', A: [0, 0, 0], B: [2, 0, 0], r1: 0.25, r2: 0.75 }
  const far = { ...link, id: 'far', A: [0, 4, 0], B: [2, 4, 0] }
  const normal = new Vector3(-0.25, Math.sqrt(1 - 0.25 ** 2), 0)
  const point = new Vector3(1, 0, 0).addScaledVector(normal, 0.8)
  const n = []
  near(nearestTaper(point.toArray(), [far, link], n), 0.8 - (link.r1 + link.r2) / 2)
  assert.equal(n.id, link.id)
  nearVector(vec(n), normal)
  near(nearestTaper([-1, 0, 0], [link], n), 1 - link.r1)
  nearVector(vec(n), new Vector3(-1, 0, 0))
  near(nearestTaper([3, 0, 0], [link], n), 1 - link.r2)
  nearVector(vec(n), new Vector3(1, 0, 0))
})

test('nearest taper handles coincident endpoints and containment by the larger end', () => {
  const nested = { A: [0, 0, 0], B: [0.1, 0, 0], r1: 0.1, r2: 0.4 }
  const n = []
  near(nearestTaper([0.1, 0.5, 0], [nested], n), 0.1)
  nearVector(vec(n), new Vector3(0, 1, 0))
  const coincident = { ...nested, B: nested.A }
  near(nearestTaper([0, 0, 0], [coincident], n), -0.4)
  near(vec(n).length(), 1)
})

function strikeRig() {
  const { sim, grip, name } = createApeReach({ hz: 72, side: -1, point: [-0.36, 0.6, 0.8] }, createApeStance({ grounded: true }))
  const hand = createBarHand(grip, sim.limb(name).side, 0)
  hand.pose(sim, null, 0, 1)
  const n = new Vector3(2, 1, 3).normalize()
  // Support point of the curled hand along n, found from its endpoint spheres.
  const surface = hand.links.flatMap(link => [[link.A, link.r1], [link.B, link.r2]])
    .map(([centre, radius]) => vec(centre).addScaledVector(n, radius))
    .reduce((outer, p) => p.dot(n) > outer.dot(n) ? p : outer)
  const mass = 0.45, radius = 0.11, depth = 0.006
  const ball = { state: 'air', mass, radius, inertia: 0.4 * mass * radius ** 2,
    position: surface.addScaledVector(n, radius - depth).toArray(),
    velocity: [0, 0, 0], rotation: [0, 0, 0, 1], rate: [0, 0, 0],
  }
  return { ball, depth, n, sim, strike: createBallStrike(sim, grip, hand, ball) }
}

test('a strike reacts at one shared point and transfers linear and angular impulse', () => {
  const { ball, depth, n, sim, strike } = strikeRig()
  const start = vec(ball.position)
  const incoming = new Vector3(0, 1, 0).cross(n).normalize().addScaledVector(n, -2)
  incoming.toArray(ball.velocity)
  const gravity = new Vector3(0, -9.81 * h, 0)
  strike.step(h, true)
  near(strike.depth, depth)
  nearVector(vec(strike.normal), n)
  assert.ok(strike.normalN > 0)
  const point = vec(strike.point)
  nearVector(vec(strike.load.position), point)
  const handForce = vec(strike.force)
  const ballImpulse = vec(ball.velocity).sub(incoming).sub(gravity).multiplyScalar(ball.mass)
  nearVector(ballImpulse, handForce.clone().multiplyScalar(-h))
  const ballMoment = point.clone().sub(start).cross(ballImpulse)
  assert.ok(ballMoment.length() > 0, 'Off-axis friction spins the ball')
  nearVector(vec(ball.rate).multiplyScalar(ball.inertia), ballMoment)
  const trunkMoment = point.clone().sub(new Vector3(sim.trunk.x, sim.trunk.y, sim.trunk.z)).cross(handForce)
  near(strike.pitchTorque, trunkMoment.dot(new Vector3(Math.cos(sim.trunk.roll), Math.sin(sim.trunk.roll), 0)))
  near(strike.rollTorque, trunkMoment.z)
})

test('a rapidly separating ball receives gravity alone even during overlap', () => {
  const { ball, depth, n, strike } = strikeRig()
  const outgoing = n.multiplyScalar(40)
  outgoing.toArray(ball.velocity)
  strike.step(h, true)
  near(strike.depth, depth)
  assert.ok(strike.speed > 0)
  assert.equal(strike.normalN, 0)
  near(vec(strike.force).length(), 0)
  near(vec(ball.rate).length(), 0)
  nearVector(vec(ball.velocity), outgoing.add(new Vector3(0, -9.81 * h, 0)))
})
