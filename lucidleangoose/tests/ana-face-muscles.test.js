import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { FACE_MUSCLES, faceMusclePart } from '../src/engine/ana/face-muscle-list.js'
import { activationOf, moved, pointsOf, readFaceMuscles, trianglesOf } from '../src/engine/ana/face-muscles-data.js'
import { VOICE_BODIES } from '../src/engine/ana/voice-forms.js'
import { faceMuscles } from '../src/engine/ana/anatomy.js'
import { LAYER_PARTS, clearOf, resolveFigure } from '../src/engine/person-layers.js'
import { Face, JAW, unpack } from '../docs/studies/faces/face.js'
import { Reflexes } from '../docs/studies/faces/drive.js'
import { heal } from '../docs/studies/faces/hair.js'
import { ANA_FACE } from '../scripts/layers/ana-face.mjs'

const get = (f) => { const b = readFileSync(new URL('../' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }, faces = 'docs/studies/faces/', FILE = 'public/characters/ana-face-muscles.bin'
const file = await readFaceMuscles(get(FILE)), ids = JSON.parse(readFileSync(new URL('../' + faces + 'muscles.json', import.meta.url))).muscles.map((m) => m.id)
const newFace = () => { const f = new Face(unpack(get(faces + 'face.bin')), unpack(get(faces + 'ana.bin')), ANA_FACE); f.openLook = true; heal(f); f.pose(); return f }
const run = (mouth) => { const face = newFace(), r = new Reflexes(face, 33); r.signal.mouth = mouth; for (let i = 0; i < 90; i++) { r.step(1 / 60); face.step(1 / 60) } face.pose(); return face }

test('every muscle of the face physics is a part of the layer Muscles and has a body on each side', () => {
  assert.deepEqual(FACE_MUSCLES.map(([, id]) => id).sort(), [...ids].sort())
  for (const [n, id, label] of FACE_MUSCLES) {
    const part = LAYER_PARTS.find((p) => p.id === faceMusclePart(id)); assert.deepEqual([part.n, part.label, part.parent], [n, label, 'muscles'])
    if (id === 'openers') assert.equal(VOICE_BODIES.filter((b) => b.part === 'openers').length, 2, 'the digastric is drawn with the tongue bone (voice-forms.js), and only there')
    assert.deepEqual(file.muscles.filter((m) => m.id === id).map((m) => m.side).sort(), id === 'openers' ? [] : [0, 1], id)
  }
  const on = clearOf(resolveFigure('ana', { masseter: { show: { clear: 0 } } }, { live: { muscles: 'part' } })); assert.equal(on.masseter, 0); assert.equal(on.temporalis, on.muscles)
})
test('the file fits the face: triangles in range, a point at rest stays at its place, the file is small', () => {
  const face = newFace(), points = pointsOf(file, face), T = trianglesOf(file.muscles); assert.ok(T.every((i) => i < file.count)); assert.ok(statSync(new URL('../' + FILE, import.meta.url)).size < 400000)
  let far = 0; for (let i = 0; i < file.count; i += 7) { const p = moved(points, i, face, 0); far = Math.max(far, Math.hypot(p[0] - points[16 * i], p[1] - points[16 * i + 1], p[2] - points[16 * i + 2])) } assert.ok(far < 0.0025, far * 1000 + ' mm') // the resting face has a little tone
})
test('the jaw carries the insertion of the masseter and not its origin; activation makes a muscle thicker', () => {
  const face = run({ jaw: 0.3, shut: 0, open: 1, round: 0 }), rest = newFace(), points = pointsOf(file, rest), m = file.muscles.find((x) => x.id === 'masseter' && !x.side), j = m.nv >> 1, way = (i) => { const k = m.first + i + m.nu * j, a = moved(points, k, rest, 0), b = moved(points, k, face, 0); return Math.hypot(...a.map((v, r) => v - b[r])) }
  assert.ok(way(0) < 0.0005, 'origin'); assert.ok(way(m.nu - 1) > 0.008, 'insertion')
  const k = m.first + (m.nu >> 1) + m.nu * j, a = moved(points, k, rest, 0), b = moved(points, k, rest, 1); assert.ok(Math.hypot(...a.map((v, r) => v - b[r])) > 0.0005)
})
test('while speech holds the jaw, the openers have the load that the jaw model needs', () => {
  const face = run({ jaw: 0.3, shut: 0, open: 1, round: 0 }); face.jaw.speed = 0; const load = activationOf(face, 'openers', 0, JAW)
  assert.ok(Math.abs(load - (JAW.stiff * 0.3) / (2 * JAW.arm.openers * JAW.force.openers)) < 1e-6); assert.equal(activationOf(face, 'masseter', 0, JAW), face.act[2 * face.at.masseter]); assert.equal(activationOf(face, 'cartilage', 0, JAW), 0)
  assert.ok(activationOf(face, 'depressorLabii', 1, JAW) > 0.9)
})
test('the Anatomy panel has 50 muscles of face and jaw with a name, a place, an activation and a force', () => {
  const list = faceMuscles(newFace(), (p) => p); assert.equal(list.length, 50); assert.equal(new Set(list.map((m) => m.id)).size, 50)
  for (const m of list) { assert.match(m.name, /^(Left|Right) [a-z]/); assert.ok(m.at.length === 3 && m.at.every(Number.isFinite), m.id); assert.ok(m.activation >= 0 && m.activation <= 1 && m.fmax > 0 && Number.isFinite(m.force), m.id) }
})
test('the ends of the muscles are on their bones: also the temporalis on the jaw bone, and the tip of the tongue is behind the lower teeth', async () => {
  const { ON_BONE, endOf } = await import('../scripts/face-muscles/check.mjs'), points = pointsOf(file, newFace())
  for (const [id, end, bone] of ON_BONE) for (const m of file.muscles.filter((x) => x.id === id)) { const [least] = endOf(points, m, end, bone); assert.ok(least < 1.5, `${id} ${end ? 'insertion' : 'origin'} ${m.side}: ${least} mm from the ${bone}`) }
  const { near, M } = await import('../scripts/face-muscles/head.mjs'), { STILL, VOICE_BODIES, alongOf, frameOf, placeOn, ringsOf } = await import('../src/engine/ana/voice-forms.js'), rings = ringsOf(STILL, frameOf(M), null), b = VOICE_BODIES.find((x) => x.id === 'tongue')
  for (let i = 0; i < 12; i++) for (let j = 0; j < b.nv; j++) assert.ok(near('mandible', placeOn(rings, b, alongOf(b, i), j / b.nv).slice(0, 3)) > -0.0005, 'tongue in the jaw bone, row ' + i)
})
