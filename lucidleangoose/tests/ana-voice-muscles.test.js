import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { VOICE_IDS, VOICE_MUSCLES } from '../src/engine/ana/voice-muscle-list.js'
import { POINTS, RING, RINGS, STILL, VOICE_BODIES, alongOf, frameOf, placeOn, ringsOf, voiceTriangles } from '../src/engine/ana/voice-forms.js'
import { followPose, heldSound, hertz, pitchOf, voicePose } from '../src/engine/ana/voice-pose.js'
import { LAYERS, LAYER_COUNT, LAYER_PARTS, clearOf, layer, opFromShort, opToShort, packFigure, planOf, resolveFigure } from '../src/engine/person-layers.js'

const frame = frameOf([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]), by = (id, side = 0) => VOICE_BODIES.find((b) => b.id === id && b.side === side), live = { bones: 'live', joints: 'part', muscles: 'part', voice: 'live', airway: 'live' }
const at = (rings, id, u, v = 0.25, side = 0) => placeOn(rings, by(id, side), u, v), apart = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), folds = (rings) => apart(at(rings, 'vocalfolds', 0.08, 0, 1), at(rings, 'vocalfolds', 0.08, 0, -1))

test('each muscle of the voice is a part of the layer voice and has a body; no number is used twice', () => {
  for (const [n, id, label] of VOICE_MUSCLES) { const p = LAYER_PARTS.find((x) => x.id === id); assert.deepEqual([p.n, p.label, p.parent], [n, label, 'voice']); assert.ok(VOICE_BODIES.some((b) => b.part === id), id) }
  const all = [...LAYERS, ...LAYER_PARTS].map((l) => l.n); assert.equal(new Set(all).size, all.length); assert.equal(Math.max(...all), LAYER_COUNT - 1); for (const b of VOICE_BODIES) assert.ok(layer(b.part), b.part)
  for (const part of ['openers', 'joints', 'airway']) assert.ok(VOICE_BODIES.some((b) => b.part === part)) // digastric, tongue bone, cartilages
})
test('for every sound all points are finite and the tongue stays in one piece', () => {
  for (const label of 'AA AE AH AO AW AY B CH D DH DX EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' ')) {
    const rings = ringsOf(heldSound(label), frame, null); assert.equal(rings.length, RING * RINGS()); assert.ok(rings.every(Number.isFinite), label)
    for (let u = 0; u <= 1; u += 0.1) { const up = at(rings, 'tongue', u), low = at(rings, 'tongue', u, 0.75); if (u > 0.05 && u < 0.95) assert.ok(apart(up, low) > 0.25, label + ' ' + u) }
  }
  const T = voiceTriangles(); assert.ok(T.every((i) => i < POINTS)); for (const b of VOICE_BODIES) for (let i = 1; i < b.nu; i++) assert.ok(alongOf(b, i) > alongOf(b, i - 1))
})
test('the pose follows the voice: tongue, soft palate, folds, pitch', () => {
  const r = (l, o) => ringsOf(heldSound(l, o), frame, null), top = (x, u) => at(x, 'tongue', u)[1]
  assert.ok(top(r('IY'), 0.35) > top(r('AA'), 0.35) + 1); assert.ok(top(r('K'), 0.5) > top(r('T'), 0.5) + 0.5); assert.ok(top(r('T'), 0.06) > top(r('K'), 0.06) + 1); assert.ok(heldSound('IY').act.genioglossus > heldSound('AA').act.genioglossus + 0.4)
  assert.equal(heldSound('M').velum, 1); assert.equal(heldSound('AA').velum, 0); assert.ok(at(r('M'), 'palate', 0.7)[1] < at(r('AA'), 'palate', 0.7)[1] - 0.7)
  assert.ok(folds(r('AA')) < 0.12 && folds(r('S')) > 0.25 && folds(ringsOf(STILL, frame, null)) > folds(r('S')))
  const low = heldSound('AA', { hz: 75 }), high = heldSound('AA', { hz: 170 }), A = ringsOf(low, frame, null), B = ringsOf(high, frame, null), long = (x) => apart(at(x, 'vocalfolds', 0, 0, 1), at(x, 'vocalfolds', 1, 0, 1))
  assert.ok(high.act.cricothyroid > low.act.cricothyroid + 0.4 && high.act.thyrohyoid > low.act.thyrohyoid && low.act.sternothyroid > high.act.sternothyroid); assert.ok(long(B) > long(A) + 0.1); assert.ok(at(B, 'cricoid', 0)[1] > at(A, 'cricoid', 0)[1] + 0.2); assert.ok(pitchOf(75) < pitchOf(170))
})
test('a sound made with the lips has the tongue of its neighbour; silence is breathing; the pose does not jump', () => {
  const ima = heldSound('M', { beside: 'IY' }), ama = heldSound('M', { beside: 'AA' }); assert.ok(ima.top[4][1] > ama.top[4][1] + 0.5)
  assert.equal(voicePose(null), STILL); const next = followPose(STILL, heldSound('AA'), 0.016); assert.ok(next.velum < 1 && next.velum > 0.2); assert.equal(followPose(null, STILL, 0.1), STILL)
})
test('the pitch comes from the closings of the vocal folds', () => { const c = [0, 0.01, 0.02, 0.025, 0.03]; assert.ok(Math.abs(hertz(c, 0.015) - 100) < 1e-6); assert.ok(Math.abs(hertz(c, 0.026) - 200) < 1e-6); assert.equal(hertz(c, 1), 0); assert.equal(hertz(null, 0), 0); assert.equal(hertz([], 1), 0) })
test('the voice goes away with the muscles, unless a person asked for it alone, and it opens the inside', () => {
  const on = (parts) => clearOf(resolveFigure('ana', parts, { live })); assert.equal(on({}).voice, 1); assert.equal(on({ muscles: { show: { clear: 0 } } }).voice, 0); assert.equal(on({ muscles: { show: { clear: 0 } }, voice: { show: { clear: 1 } } }).tongue, 1); assert.equal(on({ tongue: { show: { clear: 0 } } }).tongue, 0)
  assert.equal(planOf(resolveFigure('ana', { skin: { show: { clear: 0 } }, muscles: { show: { clear: 0 } }, bones: { show: { clear: 0 } }, voice: { show: { clear: 1 } } }, { live }), { bones: true, muscles: true }).inside, true)
})
test('a cut can leave its other side partly clear, also in an address', () => {
  const cut = { axis: 'side', at: -0.013, keep: 'above', solid: 0.25 }, short = opToShort('cut', cut); assert.equal(short, 'xs-13a_25'); assert.deepEqual(opFromShort(short), ['cut', cut]); assert.equal(opToShort('cut', { axis: 'side', at: 0.1, keep: 'below', solid: 0 }), 'xs100')
  const K = packFigure(resolveFigure('ana', { bones: { cut } }, { live })), o = 16 * layer('bones').n; assert.ok(Math.abs(K[o + 10] + 1.25) < 1e-6); assert.ok(Math.abs(K[o + 11] - 0.013 * 1.25) < 1e-6) // z > -0.013 stays; the length of the axis over 1 is how solid the other side is
})
test('the quick view Voice cuts her left half of muscles, bones and cartilage, and bones and cartilage stay partly clear', () => {
  const panel = readFileSync(new URL('../src/person-panel.js', import.meta.url), 'utf8'), line = panel.match(/QUICK_CUTS = Object\.freeze\((.*)\)\n/)[1]; for (const id of ['muscles', 'bones', 'airway']) assert.match(line, new RegExp(id + ": \\{ axis: 'side', at: -0\\.01\\d, keep: 'above'" + (id === 'muscles' ? ' }' : ', solid: 0\\.')))
  assert.match(panel, /Voice: \[\.\.\.WORN, \.\.\.FACE, 'skin', 'fat', 'sinew'\]/)
})
