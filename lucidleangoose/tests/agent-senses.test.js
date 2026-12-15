import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { startCrumble } from '../src/worlds/crumble.js'
import { AgentControls, attachAgentControls, bindXMPP } from '../src/engine/agent-control.js'
import { Speaker } from '../src/engine/speaker.js'
import { World } from '../src/engine/world.js'
import { addFlock } from '../src/worlds/flock.js'
import { addWildlife } from '../src/worlds/wildlife.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'

// Squibb's patrol in a bare world (as #moglob's placed scene builds it, worlds/moglob-patrol.js), at a chapter.
function startPatrol(world, _graph, chapter = 'trees') {
  const hooks = patrolContent(world, { host: world })
  world.patrol.seek(chapter)
  return hooks
}


const packet = (agent, fields) => ({ agent, seq: 0, sentAt: 1000, ttlMs: 500, ...fields })

test('Docklands reports local distances, filters hidden layers and validates each wildlife cue', () => {
  const world = new World()
  startPatrol(world, undefined, 'trees')
  addWildlife(world)
  const c = attachAgentControls(world, { now: () => 1000 })
  assert.deepEqual(c.list().sort(), ['fox', 'foxStreet', 'gull', 'gullStreet', 'squibb'])
  assert.equal(c.sense('gullStreet').cue, 'swoop')
  assert.equal(c.receive(packet('fox', { cue: 'swoop' })), false)
  assert.equal(c.receive(packet('fox', { cue: 'rustle' })), true)
  assert.equal(c.receive(packet('gull', { cue: 'swoop' })), true)
  assert.equal(c.receive(packet('squibb', { lure: [3, 0, 7] })), true)
  world.step(0.02)
  world.step(0.25)
  const { signals } = c.sense('squibb')
  assert.equal(signals.lure.position.length, 3)
  for (const key of ['alert', 'heat', 'fury', 'impact', 'air', 'fire', 'jaw'])
    assert.ok(Number.isFinite(signals[key]), key)
  const fox = signals.nearby.find((a) => a.agent === 'foxStreet')
  assert.ok(fox.distance > 10 && fox.distance < 20 && Math.abs(fox.bearing) <= Math.PI)
  world.show('foxStreet', false)
  assert.ok(!c.sense('squibb').signals.nearby.some((a) => a.agent === 'foxStreet'))
  assert.equal(c.sense('fox').signals.state, 'Alert')
  world.dispose()
  assert.deepEqual(c.list(), [])
})

test('Only an exact full XMPP sender controls the giant. One packet triggers one stomp', () => {
  const world = new World()
  startCrumble(world)
  let count = 0
  const cue = world.crumble.cue
  world.crumble.cue = () => {
    count++
    return cue()
  }
  const c = attachAgentControls(world, { now: () => 1000 })
  const client = new EventEmitter()
  const agent = 'crumble',
    from = 'pilot@example.org/one'
  assert.throws(() => bindXMPP(client, c, { agent, from: 'pilot@example.org' }))
  bindXMPP(client, c, { agent, from })
  const send = (jid, cue) =>
    client.emit('stanza', {
      is: (name) => name === 'message',
      attrs: { type: 'chat', from: jid },
      getChildText: () => JSON.stringify(packet(agent, { cue })),
    })
  send('pilot@example.org/two', 'stomp')
  send(from, 'rustle')
  world.step(0.01)
  assert.equal(count, 0)
  send(from, 'stomp')
  world.step(0.01)
  world.step(0.01)
  assert.equal(count, 1)
  assert.equal(c.sense(agent).signals.state, 'Winding up')
  for (let j = 0; j < 46; j++) world.step(1 / 30)
  const { signals } = c.sense(agent)
  assert.ok(signals.heavy && signals.impact > 0.65 && signals.speed < 0.01)
  world.dispose()
  assert.equal(client.listenerCount('stanza'), 0)
})

test('Bramble reports expression and speech activity without the script', () => {
  const w = new World()
  w.speaker = new Speaker()
  w.speaker.say('PRIVATE')
  const c = attachAgentControls(w)
  const sample = c.sense('bramble')
  assert.ok(sample.signals.speaking)
  assert.ok(sample.intents.includes('say'))
  assert.ok(!JSON.stringify(sample).includes('PRIVATE'))
  w.dispose()
})

test('The swift leader reports world coordinates independent of the render origin', () => {
  const w = new World()
  const flock = addFlock(w)
  const c = w.controls
  assert.deepEqual(c.list(), ['swift-0'])
  assert.equal(c.sense('swift-1'), null)
  flock.rebase({ x: 0, z: 0 }, { z: 0 }, () => 0)
  const initial = c.sense('swift-0').signals.position
  flock.rebase({ x: 0, z: -256 }, { z: 0 }, () => 0)
  assert.ok(Math.abs(initial[2] - c.sense('swift-0').signals.position[2]) < 1e-4)
  w.dispose()
})

test('Observers use detached JSON at a bounded cadence and skip busy and missed samples', async () => {
  let now = 0,
    resume
  const c = new AgentControls({ now: () => now })
  const data = { values: [1, NaN, Infinity] }
  const remove = c.register('one', { sense: () => data, look() {} })
  const sample = c.sense('one')
  assert.deepEqual(sample.signals.values, [1, null, null])
  sample.signals.values[0] = 42
  assert.equal(data.values[0], 1)
  assert.throws(() => c.observe('one', () => {}, { hz: 31 }))
  assert.throws(() => c.observe('missing', () => {}))
  const calls = []
  const off = c.observe('one', (snapshot) => {
    calls.push(snapshot.time)
    if (calls.length === 1)
      return new Promise((resolve) => {
        resume = resolve
      })
  })
  c.update(1)
  now = 400
  c.update(1)
  resume()
  await Promise.resolve()
  c.update(1)
  now += 249
  c.update(1)
  now += 10000
  c.update(1)
  off()
  now += 1000
  c.update(1)
  c.observe('one', () => calls.push(-1))
  remove()
  c.register('one', {})
  c.update(1)
  assert.deepEqual(calls, [1, 3, 5])
  c.dispose()
})
