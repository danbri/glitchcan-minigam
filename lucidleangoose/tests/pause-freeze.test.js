// Paused means frozen: while a character's clock is paused (the player's pause stops world.step; the anatomy panel's
// pause and a scene's own pause stop the character's clock), nothing that shapes the skin may change, and resuming
// goes on from where it stopped. Owner, 2026-12-16: "i pauses squibb and note the skin still changes inclusing big
// shape change". Docs: docs/squibb-anatomy-20261215.md section 11.1.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { World } from '../src/engine/world.js'
import { dragon, squibb } from '../src/worlds/dragon.js'
import { patrolContent } from '../src/worlds/moglob-patrol.js'
import { rooftopStand } from '../src/worlds/rooftop-stand.js'
import { startCrumble } from '../src/worlds/crumble.js'
import { addLoris } from '../src/worlds/loris.js'

// the skin's channels and the actor's placement, as one comparable string
function skinOf(program, actor) {
  const s = {}
  for (const [k, v] of Object.entries(program.signals)) s[k] = ArrayBuffer.isView(v) || Array.isArray(v) ? Array.from(v) : v
  return JSON.stringify({ s, p: actor?.position.toArray(), r: actor?.rotation.toArray() })
}
function changed(a, b) {
  const A = JSON.parse(a),
    B = JSON.parse(b)
  const out = Object.keys(A.s).filter((k) => JSON.stringify(A.s[k]) !== JSON.stringify(B.s[k]))
  if (JSON.stringify(A.p) !== JSON.stringify(B.p)) out.push('position')
  if (JSON.stringify(A.r) !== JSON.stringify(B.r)) out.push('rotation')
  return out
}
const run = (world, seconds, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) world.step(dt)
}
const dragonSkin = (world) => {
  const actor = world.objects.get('dragon')
  return skinOf(actor.children.find((c) => c.program).program, actor)
}

test('#dragon and the flight studio: step(0) and the panel pause change nothing; resume goes on', () => {
  for (const view of [null, 'flight']) {
    const w = new World()
    try {
      dragon(w, squibb, view)
      run(w, 3)
      const a = dragonSkin(w)
      for (let i = 0; i < 60; i++) w.step(0)
      assert.deepEqual(changed(a, dragonSkin(w)), [], 'step(0), view ' + view)
      w.dragon.clock.paused = true
      run(w, 2)
      assert.deepEqual(changed(a, dragonSkin(w)), [], 'paused 2 s, view ' + view)
      const t = w.dragon.clock.time
      w.dragon.clock.paused = false
      w.step(1 / 60)
      assert.ok(Math.abs(w.dragon.clock.time - t - 1 / 60) < 1e-9, 'resumes from where it stopped')
      assert.ok(changed(a, dragonSkin(w)).length > 0, 'moves again, view ' + view)
    } finally {
      w.dispose()
    }
  }
})

test('the patrol: step(0) changes nothing, in the air and on foot', () => {
  for (const chapter of ['trees', 'walk']) {
    const w = new World()
    try {
      patrolContent(w, { host: w })
      w.patrol.seek(chapter)
      run(w, 3)
      const a = dragonSkin(w)
      for (let i = 0; i < 60; i++) w.step(0)
      assert.deepEqual(changed(a, dragonSkin(w)), [], chapter)
    } finally {
      w.dispose()
    }
  }
})

test('the rooftop stand: its own pause holds Squibb and Crumble (the skins stop with the simulation)', () => {
  const w = new World()
  try {
    const hooks = rooftopStand(w, { host: w, scale: 0.1, frameCamera: () => null }, { gulls: 4 })
    hooks.control({ start: true })
    run(w, 3)
    const crumble = () => {
      const c = hooks.lend.character
      return skinOf(c.anatomy.program, null)
    }
    hooks.control({ paused: true })
    const a = dragonSkin(w),
      b = crumble()
    run(w, 2)
    assert.deepEqual(changed(a, dragonSkin(w)), [], 'Squibb')
    assert.deepEqual(changed(b, crumble()), [], 'Crumble')
    hooks.control({ paused: false })
    run(w, 0.5)
    assert.ok(changed(a, dragonSkin(w)).length > 0, 'Squibb moves again')
  } finally {
    w.dispose()
  }
})

test('Crumble and the loris: the panel pause freezes the skin (time too, not only the step)', () => {
  const w = new World()
  try {
    startCrumble(w)
    const branch = new Group()
    w.scene.add(branch)
    addLoris(w, branch)
    run(w, 3)
    const c = w.anatomy.get('crumble'),
      l = w.anatomy.get('loris')
    const near = w.objects.get('loris').children.find((x) => x.program)
    const skins = () => [skinOf(w.character.anatomy.program, null), skinOf(near.program, null)]
    c.clock.paused = l.clock.paused = true
    const a = skins()
    run(w, 2)
    const b = skins()
    a.forEach((x, i) => assert.deepEqual(changed(x, b[i]), [], 'skin ' + i))
  } finally {
    w.dispose()
  }
})

test('a story-variable event fires once while the variable stays true (it re-fired every other frame and unpaused the stand)', async () => {
  const { PLACED, placedStates } = await import('../src/engine/placed-scenes.js')
  const s = placedStates(PLACED.filter((p) => p.id === 'rooftop-stand'))
  const at = new Map([['rooftop-stand', 100]])
  const fired = []
  s.update(at, { vars: { rooftop_stand: true } })
  s.loaded('rooftop-stand')
  for (let i = 0; i < 12; i++) for (const a of s.update(at, { vars: { rooftop_stand: true } })) if (a.type === 'event') fired.push(a.event)
  assert.deepEqual(fired, ['stand'])
  // the variable false, then true again: it fires again
  s.update(at, { vars: { rooftop_stand: false } })
  s.update(at, { vars: { rooftop_stand: true } })
  s.loaded('rooftop-stand')
  for (let i = 0; i < 4; i++) for (const a of s.update(at, { vars: { rooftop_stand: true } })) if (a.type === 'event') fired.push(a.event)
  assert.deepEqual(fired, ['stand', 'stand'])
})
