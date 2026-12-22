// The anatomy debug view (docs/anatomy-panel-20261215.md): the adapter's state, the inner field and its layers,
// the colours, the compositor's x-ray setting, the character clock, and the cost when off.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Group } from 'three'
import { createCrumbleC } from '../src/worlds/crumble-c-body.js'
import { compileField } from '../src/engine/field-program.js'
import { ANATOMY_LAYERS, anatomySummary, formatLayers, heat, innerChannels, innerFieldDoc, jointDirection, parseLayers, partsOf, readAnatomy } from '../src/engine/characters/anatomy-view.js'
import { GHOST_FADE, PLAIN_LOOK, characterClock, registerAnatomy } from '../src/engine/characters/anatomy-xray.js'
import { fromShort, normalise, presetGraph, setXray, toShort, xrayOf } from '../src/engine/compositor.js'

const walking = (() => {
  let sim = null
  return () => {
    if (sim) return sim
    sim = createCrumbleC({ settle: 1 })
    for (let i = 0; i < 180; i++) sim.step(1 / 60, { speed: 3.8 })
    return sim
  }
})()

test('the adapter reads every part of Crumble with its kind, density and state', () => {
  const sim = walking()
  const s = readAnatomy(sim, { id: 'crumble', name: 'Crumble', height: 19 })
  assert.equal(s.joints.length, 14, '12 limb joints and the neck pitch and turn')
  assert.equal(s.muscles.length, sim.muscles.length)
  const drawn = s.muscles.filter((m) => m.drawn)
  assert.equal(drawn.length, 26)
  assert.equal(s.tendons.length, 2 * drawn.length)
  assert.equal(s.fat.length, 8)
  assert.ok(s.bones.length >= 12 + 4)
  for (const x of partsOf(s)) {
    assert.ok(x.id && x.name && x.kind, JSON.stringify(x).slice(0, 80))
    assert.ok(x.density > 900 && x.density < 2000, x.id)
  }
  // a muscle: activation 0..1, force from the Hill model, the line of action from insertion toward origin
  for (const m of drawn) {
    assert.ok(m.activation >= 0 && m.activation <= 1)
    assert.ok(m.force >= 0 && m.force_share >= 0)
    const d = [m.origin[0] - m.insertion[0], m.origin[1] - m.insertion[1], m.origin[2] - m.insertion[2]]
    const l = Math.hypot(...d)
    assert.ok(Math.abs(d[0] / l - m.direction[0]) < 0.01 && Math.abs(d[1] / l - m.direction[1]) < 0.01, m.id)
    assert.ok(Math.abs(m.length_ratio - m.length / m.rest_length) < 1e-3)
  }
  // walking moves the muscles: some fire, some rest
  assert.ok(Math.max(...drawn.map((m) => m.activation)) > 0.5)
  assert.ok(Math.min(...drawn.map((m) => m.activation)) < 0.2)
  // fat lags its home on the CPU path
  assert.equal(s.soft, 'cpu')
  assert.ok(s.fat.some((f) => f.lag > 0.01))
  // tendon tension is the muscle's force (in series)
  const t = s.tendons[0]
  assert.equal(t.tension, s.muscles.find((m) => m.id === t.muscle).force)
})

test('a joint’s sector: the bone direction at its angle is the segment as simulated', () => {
  const sim = walking()
  const s = readAnatomy(sim, { height: 19 })
  const limb = sim.limbs[0]
  for (let k = 0; k < 3; k++) {
    const j = s.joints.find((x) => x.id === limb.joints[k].name)
    const a = sim.trunkPoint(limb.points[k]),
      b = sim.trunkPoint(limb.points[k + 1])
    const d = jointDirection(j, j.angle)
    const seg = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const l = Math.hypot(...seg)
    // the splay of the upper arm is small (0.06): the directions agree within it
    assert.ok(Math.abs(d[1] - seg[1] / l) < 0.08 && Math.abs(d[2] - seg[2] / l) < 0.08, 'joint ' + j.id)
    assert.ok(j.lo < j.hi)
  }
})

test('the inner field: one definition per layer, every channel from the state, layers hide alone', () => {
  const sim = walking()
  const s = readAnatomy(sim, { height: 19 })
  const doc = innerFieldDoc(s)
  assert.deepEqual(Object.keys(doc.defs), ['Bones', 'Sinew', 'Fat', 'Muscles', 'Joints'])
  const p = compileField(doc)
  assert.equal(p.count, s.bones.length + s.tendons.length + s.fat.length + s.muscles.filter((m) => m.drawn).length + s.joints.length)
  const ch = innerChannels(s, {})
  for (const name of Object.keys(doc.channels)) assert.ok(name in ch || name === 'softReach', name)
  p.update(ch)
  const all = p.visibleGroups.length
  p.setLayerVisibility([['/Sinew', false], ['/Fat', false]])
  assert.equal(p.visibleGroups.length, all - s.tendons.length - s.fat.length)
  p.setLayerVisibility([['/Bones', false], ['/Muscles', false], ['/Joints', false]])
  assert.equal(p.visibleGroups.length, 0)
  // GPU-moved parts carry the soft skin's node ids and a reach
  const reached = innerFieldDoc(s, { reach: { bicL: 0.5, belly: 0.4 } })
  const bic = reached.defs.Muscles.children.find((n) => n.id === 'bicL')
  assert.deepEqual(bic.params.reach, { expr: 'mul', args: [0.5, { var: 'softReach' }] })
})

test('colours and letters', () => {
  assert.ok(heat(0)[2] > heat(0)[0], 'cool at rest')
  assert.ok(heat(1)[0] > heat(1)[2], 'hot at full activation')
  assert.deepEqual(parseLayers('jmb'), ['bones', 'muscles', 'joints'])
  assert.equal(formatLayers(['joints', 'bones']), 'bj')
  assert.throws(() => parseLayers('x'))
  assert.equal(formatLayers(ANATOMY_LAYERS), 'bsfmj')
})

test('the x-ray is parts of the person character in the compositor; the older link and the older graph still work', () => {
  const g = fromShort('L.skin:ghost.anat:mjb~main@person.finish')
  assert.deepEqual(xrayOf(g), { skin: 'ghost', anatomy: 'bmj' })
  const short = toShort(g)
  assert.equal(short, 'P.character.bones:c100.joints:c100.muscles:c100.skin:c35~main@person.finish')
  assert.deepEqual(xrayOf(fromShort(short)), { skin: 'ghost', anatomy: 'bmj' })
  assert.deepEqual(xrayOf(setXray(g, { skin: 'off' })), { skin: 'off', anatomy: 'bmj' })
  assert.equal(toShort(setXray(g, { skin: 'solid', anatomy: '' })), 'main@person.finish')
  const old = normalise({ version: 2, nodes: [{ id: 's', type: 'layers', skin: 'off', anatomy: 'sb' }, { id: 'c', type: 'camera', in: { layers: ['s', 'out'] } }, { id: 'm', type: 'main', in: { view: ['c', 'out'] } }] })
  assert.deepEqual(xrayOf(old), { skin: 'off', anatomy: 'bs' })
  assert.equal(toShort(presetGraph('default')), 'default', 'the default look has no x-ray')
  assert.throws(() => fromShort('L.anat:q~main@person'), /letters/)
  assert.throws(() => normalise({ nodes: [{ id: 's', type: 'layers', skin: 'glass' }, { id: 'c', type: 'camera', in: ['s'] }, { id: 'm', type: 'main', in: ['c'] }] }))
})

test('the clock: pause, one step of 1/60 s, slow motion', () => {
  const c = characterClock()
  assert.equal(c.scale(0.02), 0.02)
  c.rate = 0.25
  assert.equal(c.scale(0.02), 0.005)
  c.paused = true
  assert.equal(c.scale(0.02), 0)
  c.stepOnce()
  assert.equal(c.scale(0.02), 1 / 60)
  assert.equal(c.scale(0.02), 0)
})

test('a provider: nothing is made or read with the plain look; the look makes the inner field and ghosts the skin', () => {
  const sim = walking()
  const world = { revision: 0 }
  const skin = compileField(JSON.parse(readFileSync(new URL('../public/wildlife/crumble.json', import.meta.url), 'utf8')))
  let reads = 0,
    hidden = false
  const object = new Group()
  const p = registerAnatomy(world, {
    id: 'crumble',
    name: 'Crumble',
    height: 19,
    object,
    read: () => {
      reads++
      return readAnatomy(sim, { height: 19 })
    },
    skins: () => [skin],
    hideSkin: (on) => (hidden = on),
  })
  assert.equal(world.anatomy.get('crumble'), p)
  for (let i = 0; i < 10; i++) p.frame()
  p.apply(PLAIN_LOOK)
  p.frame()
  assert.equal(reads, 0, 'the plain look reads nothing')
  assert.equal(p.inner, null)
  assert.equal(object.children.length, 0)
  // cost of the off path: one comparison a frame
  const t0 = performance.now()
  for (let i = 0; i < 1e5; i++) p.frame()
  const offNs = ((performance.now() - t0) / 1e5) * 1e6
  assert.ok(offNs < 2000, 'off: ' + offNs.toFixed(0) + ' ns a frame')
  p.apply({ skin: 'ghost', layers: ['muscles', 'bones'] })
  assert.ok(p.inner && p.inner.visible)
  assert.ok(skin.groups.every((g) => g.fade === GHOST_FADE))
  p.frame()
  assert.ok(reads > 0)
  assert.equal(p.inner.program.visibleGroups.length, sim.muscles.filter((m) => m.shape).length + p.state.bones.length)
  p.apply({ skin: 'off', layers: [] })
  assert.equal(hidden, true)
  assert.equal(p.inner.visible, false)
  assert.ok(skin.groups.every((g) => g.fade === 0))
  p.apply(PLAIN_LOOK)
  assert.equal(hidden, false)
  const n = reads
  p.frame()
  assert.equal(reads, n, 'back to the plain look: no reads')
})

test('the tool summary has the readout fields and says when the soft layer is on the GPU', () => {
  const sim = walking()
  const s = readAnatomy(sim, { id: 'crumble', name: 'Crumble', height: 19 })
  const out = anatomySummary(s, { kinds: ['muscles', 'joints'], part: 'bicL' })
  assert.equal(out.muscles.length, 1)
  assert.equal(out.joints.length, 0)
  for (const k of ['activation', 'force_n', 'length_m', 'rest_length_m', 'density', 'contraction_direction']) assert.ok(k in out.muscles[0], k)
  const gpu = anatomySummary({ ...s, soft: 'gpu' })
  assert.match(gpu.note, /GPU/)
})
