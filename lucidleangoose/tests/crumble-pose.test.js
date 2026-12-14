import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Ray } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { sampleField, intersectField } from '../src/engine/field-sample.js'
import { sexprToScene } from '../src/engine/lucid-sexpr.js'
import { crumblePose, crumbleStride, crumbleStance } from '../src/worlds/crumble-pose.js'

const read = (ext) => readFileSync(new URL('../public/wildlife/crumble.' + ext, import.meta.url), 'utf8')
const doc = JSON.parse(read('json'))

test('Crumble is portable and keeps its shared Lucid templates', () => {
  assert.deepEqual(sexprToScene(read('sexpr')), doc)
  assert.deepEqual(doc.channels, JSON.parse(JSON.stringify({ sideX: 1, ...crumblePose() })))
  const program = compileField(doc)
  assert.ok(program.groups.length < 45)
  assert.equal(doc.meridianWorld, 'crumble')
  assert.ok(doc.defs.Drip && doc.defs.Spire && doc.defs.Digit)
  const head = intersectField(program, new Ray(new Vector3(0, 31, 1), new Vector3(0, -1, 0)))
  assert.ok(head.point.y > 24 && head.point.y < 27)
})

test('feet cancel root travel during stance, including the transition into a stop', () => {
  const field = compileField(doc)
  for (const [name, start] of [
    ['leftFoot', 0],
    ['rightFoot', 0.5],
  ]) {
    const from = crumbleStride * start
    const anchor = from + crumblePose({ speed: 3.8, distance: from })[name][2]
    for (let j = 0; j <= 30; j++) {
      const phase = j / 30
      const distance = from + crumbleStride * phase
      const pose = crumblePose({ distance, speed: 3.8, time: distance / 3.8 })
      const [x, y, z] = pose[name]
      if (phase <= crumbleStance) {
        assert.ok(Math.abs(z + distance - anchor) < 1e-7)
        assert.equal(y, 0)
        if (distance > 0) assert.deepEqual(crumblePose({ distance, speed: 0 })[name], pose[name])
      }
      field.update(pose)
      assert.ok(sampleField(field, new Vector3(x, y + 0.05, z - 0.11)) < 0)
      assert.ok(sampleField(field, new Vector3(x, y - 0.04, z - 0.11)) > 0)
    }
  }
})

test('a challenge raises both fists, opens the furnace and lifts only the left sole', () => {
  const field = compileField(doc)
  const rest = crumblePose(),
    show = crumblePose({ alert: 1, look: 0.62 })
  field.update(show)
  assert.ok(show.headTurn[1] > 30)
  assert.ok(show.flame > rest.flame && show.jaw > rest.jaw)
  assert.ok(show.leftFoot[1] > 1 && show.rightFoot[1] === 0)
  for (const side of ['left', 'right']) {
    const wrist = show[side + 'Wrist']
    assert.ok(wrist[1] > show.head[1])
    assert.ok(sampleField(field, new Vector3(...wrist)) < 0)
    assert.ok(sampleField(field, new Vector3(...show[side + 'Knee'])) < 0)
  }
  assert.ok(sampleField(field, new Vector3(...show.chest)) < 0)
})

test('leg and arm lengths hold through walking and a full display', () => {
  for (let i = 0; i <= 80; i++) {
    const t = i / 80
    for (const p of [
      crumblePose({ distance: t * crumbleStride, time: t * 3, speed: 3.8 }),
      crumblePose({ alert: t, time: t }),
    ]) {
      for (const side of ['left', 'right']) {
        for (const [from, to, length] of [
          ['Hip', 'Knee', 4.68],
          ['Knee', 'Ankle', 4.68],
          ['Shoulder', 'Elbow', 5.52],
          ['Elbow', 'Wrist', 5.69],
        ]) {
          const v = new Vector3(...p[side + from]),
            w = new Vector3(...p[side + to])
          assert.ok(Math.abs(v.distanceTo(w) - length) < 0.001)
        }
      }
    }
  }
})
