// The JavaScript reference of the muscle body (docs/character-physics-gpu.md). It moves as the Rust solver: scripts/muscle-body-check.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { person } from '../src/engine/characters/muscle-body/model.js'
import { createPerson, createRoom, kinematics } from '../src/engine/characters/muscle-body/solve.js'

const move = (s, x, z) => { s.x = [s.x[0] + x, s.x[1], s.x[2] + z]; kinematics(s); return s }
const finite = (r) => r.people.every((s) => s.x.every(Number.isFinite) && s.qd.every(Number.isFinite))

test('she moves as the solver of the app: a push of 60 N s, half a second', async () => {
  const w = (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/ana-push/ana.wasm', import.meta.url)), {})).instance.exports
  w.ana_who(0); w.ana_body(2); w.ana_stand(1); w.ana_steps(1); w.ana_push(60, 0)
  const s = createPerson(person()), room = createRoom({ people: [s] })
  for (let n = 0; n < 120; n++) { if (n < 24) s.ext = [60 / 24, 0, 0]; room.step(); w.ana_tick(1) }
  const a = new Float32Array(w.memory.buffer, w.ana_tick(0), 512)
  for (let b = 0; b < 17; b++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(a[4 + 12 * b + k] - s.kin.p[b][k]) < 1e-5)
})
test('one person pushed into another: they touch, and the other one gets the push', () => {
  const m = person(), a = createPerson(m), b = move(createPerson(m), 0.42, 0), room = createRoom({ people: [a, b] }); let met = 0
  for (let n = 0; n < 240; n++) { if (n < 24) a.ext = [50 / 24, 0, 0]; room.step(); met += room.contacts.some((c) => c.a < 32 && c.b >= 32 && c.b < 64 && c.lam[0] > 0) }
  assert.ok(finite(room) && met > 0, 'steps with contact: ' + met); assert.ok(b.kin.com[0] > 0.47, 'the other one is at ' + b.kin.com[0])
})
test('a ball falls on the ground and stays on it; a box stops a person', () => {
  const s = createPerson(person()), room = createRoom({ people: [s], things: [{ at: [2, 0.5, 0], mass: 0.4, inertia: [0.002, 0.002, 0.002], caps: [[[0, 0, 0], [0, 0, 0], 0.11]] }], shapes: [{ kind: 'ground' }, { kind: 'box', at: [0.55, 1, 0], half: [0.2, 1, 1] }] })
  for (let n = 0; n < 360; n++) { if (n < 24) s.ext = [60 / 24, 0, 0]; room.step() }
  assert.ok(finite(room)); assert.ok(Math.abs(room.things[0].x[1] - 0.11) < 0.01, 'ball at ' + room.things[0].x[1]); assert.ok(s.kin.p[1][0] < 0.36, 'chest at ' + s.kin.p[1][0])
})
