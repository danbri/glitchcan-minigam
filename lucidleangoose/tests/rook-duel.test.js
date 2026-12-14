import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createDuel, rivals } from '../src/worlds/rook-duel.js'
import { towers } from '../src/worlds/rook-towers.js'

function save(initial = null) {
  const data = new Map([['lucid-goose.rookstorm.towers.v1', initial]])
  return { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) }
}

function run(game, seconds) {
  while (seconds > 1e-8) {
    const dt = Math.min(seconds, 0.1)
    game.step(game.time + dt, dt)
    seconds -= dt
  }
}

function ready(count = 1) {
  const game = createDuel(save(String(count)))
  run(game, 2)
  assert.equal(game.phase, 'ready')
  return game
}

function win(game) {
  for (let i = 0; i < 300 && !game.ended; i++) {
    game.cast(1)
    if (game.danger < 0.4) game.guard()
    run(game, 0.1)
  }
  assert.equal(game.hp[1], 0)
  assert.ok(game.hp[0] > 0)
  assert.ok(game.spells.every((s) => !s.active))
}

test('All seven victories add a roof, preserve old roofs and improve the player on advancement', () => {
  const storage = save()
  const game = createDuel(storage)
  assert.equal(rivals.length, 7)
  assert.equal(towers.length, 8)
  for (const [index, rival] of rivals.entries()) {
    assert.equal(game.level, index)
    assert.equal(game.rival, rival)
    assert.equal(game.home, towers[index])
    assert.equal(game.next, towers[index + 1])
    assert.equal(game.start(index + 1), false)
    assert.equal(game.phase, 'rising')
    assert.equal(game.cast(1), false)
    assert.equal(game.guard(), false)
    assert.equal(game.advance(), false)
    const [hp, bonus] = [game.hp[0], game.bonus]
    run(game, 0.8)
    assert.ok(game.wake > 0 && game.wake < 1)
    run(game, 8)
    assert.equal(game.phase, 'ready')
    assert.equal(game.wake, 1)
    assert.equal(game.danger, Infinity)
    win(game)
    assert.equal(game.phase, index === 6 ? 'complete' : 'won')
    assert.deepEqual(game.owned, towers.slice(0, index + 2))
    assert.equal(game.cast(1), false)
    const restored = createDuel(storage)
    assert.deepEqual(restored.owned, game.owned)
    assert.equal(restored.level, Math.min(6, index + 1))
    assert.ok(game.advance())
    assert.ok(game.hp[0] > hp)
    assert.ok(game.bonus > bonus)
  }
  assert.equal(game.level, 0)
  win(game)
  assert.deepEqual(createDuel(storage).owned, towers)
})

test('Losing and retrying a higher duel restores both wizards and retains ownership', () => {
  const storage = save('4')
  const game = createDuel(storage)
  run(game, 2)
  assert.ok(game.cast(0.4, undefined, game.aim.clone().negate()))
  run(game, 50)
  assert.equal(game.phase, 'lost')
  assert.equal(game.hp[0], 0)
  assert.equal(game.hp[1], game.limit[1])
  assert.ok(game.advance())
  assert.equal(game.phase, 'rising')
  assert.equal(game.level, 3)
  assert.equal(createDuel(storage).count, 4)
  assert.equal(game.result, null)
  assert.deepEqual(game.hp, game.limit)
  assert.ok(game.spells.every((s) => !s.active && !s.cool && !s.ward))
  assert.equal(game.elapsed, 0)
})

test('Invalid saves and denied storage still allow a local campaign', () => {
  for (const initial of ['NaN', '0', '-1', '1.5', '9']) {
    assert.equal(createDuel(save(initial)).count, 1)
  }
  const denied = () => {
    throw new Error('denied')
  }
  const game = createDuel({ getItem: denied, setItem: denied })
  win(game)
  assert.equal(game.stored, false)
  assert.equal(game.count, 2)
  assert.ok(game.advance())
  assert.equal(game.level, 1)
})

test('Holding at a controller origin previews the throw and allows cancellation before committing', () => {
  const game = ready()
  const origin = game.pointAt(0).add(new Vector3(0.1, 0.25, 0.3))
  const dir = game.pointAt(1).sub(origin).normalize()
  assert.ok(game.hold(0.8, origin, dir))
  assert.ok(game.charging && game.aimValid)
  assert.equal(game.power, 0.8)
  assert.ok(game.aimPoint.distanceTo(game.pointAt(1)) < 1e-6)
  game.releaseHold()
  assert.equal(game.charging, false)
  assert.equal(game.power, 0)
  assert.equal(game.phase, 'ready')
  assert.ok(game.cast(1, origin, dir))
  assert.deepEqual(game.spells[0].from, origin)
  assert.equal(game.cast(1), false)
  assert.equal(game.castSerial, 1)
  run(game, game.spells[0].duration + 0.05)
  assert.equal(game.hp[1], game.limit[1] - 34)
  assert.equal(game.impactSerial, 1)
  assert.equal(game.cast(1), false)
  run(game, 0.5)
  assert.ok(game.cast(0.5))
})

test('Backward, upward and downward misses stay misses on impact, including below the roof', () => {
  for (const offset of [-1, 1, 0]) {
    const game = ready()
    const dir = game.aim.clone()
    if (offset) dir.setY(offset).normalize()
    else dir.negate()
    assert.ok(game.cast(1, undefined, dir))
    assert.equal(game.aimValid, false)
    run(game, game.spells[0].duration + 0.05)
    assert.equal(game.flashText, 'Missed')
    assert.deepEqual(game.hp, game.limit)
  }
})

test('Early follow-through can correct a near miss, while late or reversed steering has no effect', () => {
  const game = ready()
  const straight = game.aim.clone()
  const off = straight.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.36)
  assert.ok(game.cast(1, undefined, off))
  assert.equal(game.aimValid, false)
  const spell = game.spells[0]
  game.guide(straight.clone().negate(), 0.1)
  assert.deepEqual(spell.to, spell.aim)
  for (let i = 0; i < 5; i++) {
    run(game, 0.1)
    game.guide(straight, 0.1)
  }
  assert.ok(spell.to.distanceTo(spell.aim) <= 0.6 * game.scale)
  run(game, spell.duration * 0.8 - spell.t)
  const corrected = spell.to.clone()
  game.guide(off, 0.1)
  assert.deepEqual(spell.to, corrected)
  run(game, spell.duration - spell.t + 0.05)
  assert.ok(game.hp[1] < game.limit[1])
})

test('A timed ward deflects the incoming flock and cannot be renewed during cooldown', () => {
  const game = ready()
  game.cast(1)
  run(game, 5)
  assert.ok(game.danger > 1)
  run(game, game.danger - 0.25)
  assert.ok(game.guard())
  run(game, 0.35)
  assert.equal(game.flashText, 'Deflected!')
  assert.equal(game.hp[0], game.limit[0])
  run(game, 1.1)
  assert.equal(game.spells[0].ward, 0)
  assert.equal(game.guard(), false)
  run(game, 1.3)
  assert.ok(game.guard())
})

test('Each scripted rival signals its cast, varies flight and cadence and leaves a third-volley opening', () => {
  const patterns = new Set()
  for (const [index, rival] of rivals.entries()) {
    const game = ready(index + 1)
    game.cast(0.3)
    const foe = game.spells[1]
    run(game, 2.75 + rival.cue / 2)
    assert.ok(Math.abs(game.clouds[1].charge - 0.5) < 0.03)
    assert.equal(foe.active, false)
    let at = 2.75 + rival.cue
    const first = game.time - game.elapsed
    for (let volley = 0; volley < 3; volley++) {
      run(game, at - game.elapsed + 0.8)
      assert.ok(foe.active)
      assert.ok(Math.abs(foe.thrownAt - first - at) < 0.03)
      assert.ok(Math.abs(foe.arc / game.scale - rival.arc) < 1e-6)
      assert.equal(foe.sway, rival.sway)
      assert.equal(foe.ward > 0, !!rival.guard && volley < 2)
      at += rival.pace[volley % rival.pace.length]
    }
    patterns.add([foe.arc / game.scale, foe.sway, ...rival.pace].join('/'))
  }
  assert.equal(patterns.size, 7)
})

test('Bad or suspended frame times and non-finite controller samples cannot poison flock buffers', () => {
  const game = ready()
  const now = game.time
  const invalid = new Vector3(NaN, 0, 0)
  assert.equal(game.hold(NaN), false)
  assert.equal(game.cast(1, invalid), false)
  assert.equal(game.cast(1, undefined, invalid), false)
  assert.equal(game.cast(1, undefined, new Vector3()), false)
  assert.ok(game.cast(1))
  for (const dt of [NaN, Infinity, -Infinity, -0.1]) {
    game.step(now, dt)
    game.guide(game.aim, dt)
  }
  game.guide(invalid, 0.1)
  assert.equal(game.time, now)
  game.step(now + 500, 500)
  assert.ok(Math.abs(game.time - now - 0.5) < 1e-6)
  assert.ok(game.guides.every(Number.isFinite))
  assert.ok(game.clouds.every((c) => Number.isFinite(c.center.lengthSq())))
  assert.deepEqual(game.spells[0].to, game.spells[0].aim)
})
