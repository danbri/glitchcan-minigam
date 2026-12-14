import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { AgentControls, attachAgentControls, bindXMPP } from '../src/engine/agent-control.js'
import { Speaker } from '../src/engine/speaker.js'
import { dragonMind } from '../src/worlds/dragonMind.js'

const packet = (seq, fields) => ({ agent: 'hero', seq, sentAt: 1000, ttlMs: 1000, ...fields })

test('only validated, timely, strictly newer packets advance the sequence', () => {
  const c = new AgentControls({ now: () => 1200 })
  const said = []
  c.register('hero', { say: (t) => said.push(t), look() {} })
  for (const bad of [
    { seq: -1 },
    { seq: 1.1 },
    { agent: 'other' },
    { sentAt: 200 },
    { sentAt: 1451 },
    { ttlMs: 5001 },
    { ttlMs: 0 },
    { look: [NaN, 0] },
    { look: Array(2) },
    { look: [1.1, 0] },
    { move: [0, 0] },
    { release: true },
    { say: 'x'.repeat(257) },
    { unknown: 'hello' },
    { toString: true },
  ])
    assert.equal(c.receive(packet(99, { say: 'skip me', ...bad })), false)
  assert.equal(c.receive(packet(1, { say: 'first' })), true)
  assert.equal(c.receive(packet(3, { say: 'last' })), true)
  for (const seq of [2, 3]) assert.equal(c.receive(packet(seq, { say: 'late' })), false)
  assert.deepEqual(c.status('hero'), { mode: 'remote', seq: 3, remainingMs: 800 })
  c.update(0.01)
  c.update(0.01)
  assert.deepEqual(said, ['last'])
  assert.equal(c.receive(packet(4, { sentAt: 1300, say: 'ahead' })), true)
  assert.equal(c.status('hero').remainingMs, 1000)
  assert.equal(c.receive(packet(5, { release: true })), true)
  assert.equal(c.receive(packet(4, { say: 'duplicate' })), false)
  c.update(0.1)
  assert.deepEqual(said, ['last'])
  assert.equal(c.status('hero').mode, 'local')
})

test('late speech expires in the queue, motion brakes independently, then local decisions resume', () => {
  let now = 1000,
    idle = 0
  const calls = [],
    gestures = [],
    released = []
  const c = new AgentControls({ now: () => now })
  c.register('hero', {
    move: (...args) => calls.push(args),
    gesture: (name) => gestures.push(name),
    release: (key) => released.push(key),
    idle: () => idle++,
  })
  const move = [1, 1]
  c.receive(packet(1, { move }))
  move[0] = -1
  c.receive(packet(2, { gesture: 'nod', ttlMs: 30 }))
  now = 1250
  c.update(0.25)
  assert.deepEqual(gestures, [])
  assert.equal(calls[0][2], 0.1)
  assert.ok(calls[0][0] > 0.5 && Math.hypot(...calls[0].slice(0, 2)) <= 1)
  now = 1900
  c.receive(packet(3, { sentAt: now, gesture: 'ears' }))
  c.update(0.25)
  assert.ok(calls[1][0] < calls[0][0] / 2)
  now = 2000
  c.update(0.25)
  assert.deepEqual(calls.at(-1), [0, 0, 0])
  assert.deepEqual(released, ['move'])
  assert.deepEqual(gestures, ['ears'])
  assert.equal(c.status('hero').mode, 'remote')
  assert.equal(idle, 0)
  now = 3100
  c.update(10)
  c.update(0.25)
  assert.equal(idle, 1)
  assert.equal(c.status('hero').mode, 'local')
  assert.equal(c.receive(packet(2, { sentAt: now, gesture: 'blink' })), false)
})

test('crowd budgets are shared across frequencies and active controls run every frame', () => {
  const c = new AgentControls({ now: () => 1000, budget: 8 })
  const hits = new Uint16Array(120)
  for (let i = 0; i < 120; i++) {
    c.register('n' + i, { idle: () => hits[i]++, look() {} }, { hz: i < 60 ? 2 : 4, remote: false })
  }
  assert.equal(c.receive(packet(1, { agent: 'n1', look: [1, 0] })), false)
  let frames = 0
  const remove = c.register('hero', { look: () => frames++ })
  c.receive(packet(1, { look: [1, 0] }))
  for (let i = 0; i < 60; i++) assert.equal(c.update(1 / 60), 6)
  assert.equal(frames, 60)
  assert.ok(hits.every((n, i) => n === (i < 60 ? 2 : 4)))
  assert.equal(c.update(5), 8)
  remove()
  assert.equal(c.status('hero'), null)
  assert.throws(() => c.update(-1))
  c.dispose()
  assert.equal(c.update(1), 0)
})

test('XMPP pins both ends, discards malformed and delayed chat and detaches on cleanup', () => {
  const c = new AgentControls({ now: () => 1000 })
  const client = new EventEmitter()
  const from = 'pilot@example.org/device'
  const seen = []
  for (const id of ['hero', 'other']) c.register(id, { say: (t) => seen.push(t) })
  const unbind = bindXMPP(client, c, { agent: 'hero', from })
  const send = (body, attrs = {}, delay = false) =>
    client.emit('stanza', {
      is: (type) => type === 'message',
      attrs: { type: 'chat', from, ...attrs },
      getChild: () => delay,
      getChildText: () => body,
    })
  const text = JSON.stringify(packet(1, { say: 'hi' }))
  send(text, { from: 'pilot@example.org/another' })
  send(text, { type: 'groupchat' })
  send(text, {}, true)
  send(JSON.stringify(packet(1, { agent: 'other', say: 'bad route' })))
  send('{')
  send(text + ' '.repeat(2048))
  c.update(0.1)
  assert.deepEqual(seen, [])
  send(text)
  send(text)
  c.update(0.1)
  assert.deepEqual(seen, ['hi'])
  unbind()
  assert.equal(client.listenerCount('stanza'), 0)
  bindXMPP(client, c, { agent: 'hero', from })
  c.dispose()
  assert.equal(client.listenerCount('stanza'), 0)
})

test('Bramble and Squibb retain local animation and sensing under short remote goals', () => {
  let now = 1000,
    update,
    dispose
  const speaker = new Speaker().look(0.25, -0.5)
  const mind = dragonMind()
  const world = {
    speaker,
    dragon: { mind },
    animate: (f) => {
      update = f
    },
    cleanup: (f) => {
      dispose = f
    },
  }
  const c = attachAgentControls(world, { now: () => now })
  assert.ok(
    c.receive(
      packet(1, { agent: 'bramble', look: [-1, 1], say: 'Hello!', emotion: 'happy', gesture: 'ears' }),
    ),
  )
  assert.ok(c.receive(packet(1, { agent: 'squibb', look: [0.9, 0.1], lure: [2, 0, 8] })))
  update(0.1, 0.1)
  assert.equal(speaker.speaking, true)
  assert.equal(speaker.emotion, 'happy')
  assert.ok(speaker.target[0] < 0)
  assert.ok(mind.lure.visible)
  mind.advance(0.1)
  const y = mind.lure.pos.y
  now = 2500
  update(0.2, 0.1)
  assert.deepEqual(speaker.target, [0.25, -0.5])
  assert.equal(c.status('squibb').mode, 'local')
  mind.advance(0.1)
  assert.notEqual(y, mind.lure.pos.y)
  dispose()
  assert.equal(c.status('bramble'), null)
  speaker.dispose()
})
