import test from 'node:test'
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const contactHz = 720
const gravity = 9.81

function until(game, predicate, label) {
  for (let frame = 0; frame <= 8 * delivery.hz; frame++) {
    if (predicate()) return
    game.step()
  }
  assert.fail(label)
}

function checkFlight(game) {
  const { launch, parcel } = game
  const time = game.elapsed - launch.time
  const ticks = Math.round(time * contactHz)
  assert.ok(ticks > 0 && Math.abs(time - ticks / contactHz) < 1e-9)
  for (let axis = 0; axis < 3; axis++) {
    const acceleration = axis === 1 ? -gravity : 0
    const velocity = launch.velocity[axis] + acceleration * ticks / contactHz
    // The parcel integrates velocity before position at each contact tick.
    const position = launch.position[axis] + launch.velocity[axis] * ticks / contactHz +
      acceleration * ticks * (ticks + 1) / (2 * contactHz ** 2)
    assert.ok(Math.abs(parcel.velocity[axis] - velocity) < 1e-9, `Flight velocity on axis ${axis}`)
    assert.ok(Math.abs(parcel.position[axis] - position) < 1e-9, `Flight position on axis ${axis}`)
  }
}

function playMatch(hit) {
  const game = createDelivery()
  const rig = game.ape.sim
  assert.equal(delivery.rounds, 5)
  for (let round = 1; round <= delivery.rounds; round++) {
    assert.equal(game.phase, 'ready')
    assert.equal(game.shot, round - 1)
    assert.equal(game.results.length, round - 1)
    assert.equal(game.score, hit ? round - 1 : 0)
    assert.equal(game.ape.sim, rig)
    assert.equal(typeof game.cue, 'boolean')
    const parcel = game.parcel

    until(game, () => {
      assert.equal(game.phase, 'ready')
      assert.equal(game.parcel, parcel)
      assert.equal(parcel.state, 'held')
      assert.equal(game.results.length, round - 1)
      const nearMiddle = Math.abs(game.bot[2] - delivery.middle) < 0.045
      return hit ? game.cue : nearMiddle && !game.cue
    }, `Waiting for ${hit ? 'the cue' : 'an off-cue bot crossing'}`)

    assert.equal(game.fire(), true)
    assert.equal(game.fire(), false)
    assert.equal(game.shot, round)
    let beforeRelease
    until(game, () => {
      if (game.phase === 'air') return true
      assert.equal(game.phase, 'swing')
      assert.equal(parcel.state, 'held')
      assert.equal(game.results.length, round - 1)
      beforeRelease = { time: game.elapsed, position: [...parcel.position], velocity: [...parcel.velocity] }
      return false
    }, 'Waiting for the grip to release the parcel')
    const { time, position, velocity } = game.launch
    assert.deepEqual({ time, position, velocity }, beforeRelease)
    assert.equal(game.fire(), false)
    assert.ok(Math.hypot(...game.launch.rate)>1)
    assert.deepEqual(game.parcel.angularMomentum,game.launch.momentum)
    assert.notDeepEqual(game.parcel.rotation,game.launch.rotation)

    for (let frame = 0; frame < 3; frame++) {
      assert.equal(game.phase, 'air')
      assert.equal(game.parcel, parcel)
      assert.equal(parcel.state, 'released')
      assert.equal(game.results.length, round - 1)
      checkFlight(game)
      game.step()
    }

    until(game, () => {
      if(game.results.length===round)return true
      assert.deepEqual(parcel.angularMomentum,game.launch.momentum)
      checkFlight(game)
      return false
    }, 'Waiting for the delivery verdict')
    assert.deepEqual(parcel.angularMomentum,[0,0,0])
    assert.ok(Math.abs(parcel.position[1]-parcel.radius-(hit?delivery.deck:0))<1e-9)
    assert.equal(game.results.at(-1).hit, hit)
    assert.equal(game.score, hit ? round : 0)
    until(game, () => game.phase === (round === delivery.rounds ? 'done' : 'ready'), 'Waiting for the next round or match end')
  }

  assert.equal(game.ape.sim, rig)
  assert.deepEqual(game.results.map(result => result.hit), Array(delivery.rounds).fill(hit))
  const snapshot = () => ({
    phase: game.phase, tick: game.tick, elapsed: game.elapsed, bot: [...game.bot], score: game.score,
    shot: game.shot, rigTime: rig.time, parcel: [...game.parcel.position], results: structuredClone(game.results)
  })
  const done = snapshot()
  assert.equal(game.fire(), false)
  for (let frame = 0; frame < 10; frame++) game.step()
  assert.deepEqual(snapshot(), done)
}

test('following the cue delivers all five parcels in one match', () => playMatch(true))
test('firing off cue misses all five parcels in one match', () => playMatch(false))

test('early and late cue inputs survive six display cadences', () => {
  for(const hz of [24,30,60,72,90,120])for(const late of [false,true]){
    const game=createDelivery()
    let prior=0
    for(let frame=0;frame<40*hz&&game.phase!=='done';frame++){
      const tick=Math.floor(frame*delivery.hz/hz)
      while(game.tick<tick&&game.phase!=='done')game.step()
      const offset=Math.abs(game.lead)
      if(game.cue&&(!late||(offset>prior&&offset>.244)))game.fire()
      prior=offset
    }
    assert.equal(game.score,5,hz+' Hz '+(late?'late':'early'))
    assert.equal(game.phase,'done')
  }
})
