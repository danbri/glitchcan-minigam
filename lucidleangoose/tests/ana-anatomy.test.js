import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hingeAngles, readAna } from '../src/engine/ana/anatomy.js'
import table from '../src/engine/ana/anatomy-table.json' with { type: 'json' }
import { anatomySummary, partsOf } from '../src/engine/characters/anatomy-view.js'

const load = async (f) => (await WebAssembly.instantiate(readFileSync(new URL('../docs/studies/' + f, import.meta.url)), {})).instance.exports
const pointer = (links) => (b, p) => [0, 1, 2].map((r) => links[12 * b + r] + p[0] * links[12 * b + 3 + 3 * r] + p[1] * links[12 * b + 4 + 3 * r] + p[2] * links[12 * b + 5 + 3 * r])

test('the angles from the turns of the links are the angles of the solver, while she reaches into the bin', async () => {
  const w = await load('rummage/ana.wasm'), net = readFileSync(new URL('../docs/studies/rummage/people-policy.bin', import.meta.url))
  const room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(net); w.bin_learned(); w.bin_who(0); w.bin_inner(0, -1, 0); w.bin_new(0, 1, 0.67, 1, 1, 0); w.bin_place(-2)
  const coupled = new Set([1, 2, 9, 30]); let most = 0
  for (let n = 0; n < 60; n++) {
    w.bin_step(); if (n % 12) continue
    const s = new Float32Array(w.memory.buffer, w.bin_state(), 1040).slice(), links = s.subarray(24, 228), felt = new Float32Array(w.memory.buffer, w.bin_felt(), 346).slice()
    const state = readAna({ links, muscles: s.subarray(228, 290), loads: Float32Array.from({ length: 62 }, (_, m) => felt[63 + 3 * m]) }, pointer(links)); assert.equal(state.joints.length, 31); assert.equal(state.muscles.length, 62)
    for (const j of state.joints) { const k = +j.id.slice(5); if (coupled.has(k)) continue; const q = 0.5 * (j.lo + j.hi) + 0.5 * felt[253 + k] * (j.hi - j.lo); assert.ok(Math.abs(q - j.angle) < 0.004, j.name + ' ' + q + ' ' + j.angle); most = Math.max(most, Math.abs(j.angle)) }
    assert.ok(state.muscles.some((m) => m.force > 50)); assert.ok(partsOf(state).every((x) => x.name && !/undefined|NaN/.test(JSON.stringify(x))))
  }
  assert.ok(most > 0.5)
})
test('a push: loads of the standing body, and the summary for the tool', async () => {
  const w = await load('ana-push/ana.wasm'); w.ana_who(0); w.ana_stand(1); const p = w.ana_tick(240), s = new Float32Array(w.memory.buffer, p, 512).slice(), links = s.subarray(4, 208), loads = new Float32Array(w.memory.buffer, w.ana_sense() + 4 * 148, 62).slice()
  const state = readAna({ links, muscles: s.subarray(208, 270), loads }, pointer(links)); assert.ok(loads.every((x, m) => x >= 0 && x <= s[208 + m] * 1.41 + 1e-3)); assert.ok(loads.some((x) => x > 0.01))
  const told = anatomySummary(state); assert.equal(told.muscles.length, 62); assert.match(told.note, /no line of action/)
  const quiet = readAna({ links, muscles: s.subarray(208, 270) }, pointer(links)); assert.equal(quiet.muscles[0].force, null); assert.match(quiet.note, /does not give the forces/); anatomySummary(quiet)
  assert.equal(readAna({ links: new Float32Array(588).fill(1), muscles: [], real: true }, () => [0, 0, 0]).muscles.length, 0)
})
test('two solutions of a shoulder: the one inside the limits', () => {
  const t = (r, k, q) => { const o = r.map((x) => x.slice()), i = (k + 1) % 3, j = (k + 2) % 3; for (let n = 0; n < 3; n++) { o[n][i] = Math.cos(q) * r[n][i] + Math.sin(q) * r[n][j]; o[n][j] = Math.cos(q) * r[n][j] - Math.sin(q) * r[n][i] } return o }
  const h = table.hinges.slice(3, 6), want = [0.2, 1.9, 0.3], I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], R = h.reduce((r, x, n) => t(r, x[2], want[n] * x[3]), I), got = hingeAngles(R, h.map((x) => x[2]), h.map((x) => x[3]), h.map((x) => x[4]))
  got.forEach((x, i) => assert.ok(Math.abs(x - want[i]) < 1e-9, got.join()))
})

test('skill WASM snapshots keep 84 muscles and their SDF sites with each pose', async () => {
  const { sample, network } = await import('../src/engine/ana/skill-paths.js')
  const { tune } = await import('../src/engine/ana/transfer.js')
  for (const task of ['bin', 'pick', 'dance']) {
    const dance = task === 'dance', folder = dance ? 'dance/' : 'rummage/'
    const w = await load(folder + (dance ? 'dance' : 'ana') + '-paths.wasm')
    const bytes = readFileSync(new URL('../docs/studies/' + folder + task + '-paths.bin', import.meta.url))
    const prefix = dance ? 'd_' : 'bin_', size = dance ? 460 : 1040
    const at = w[prefix+'room'](bytes.length)
    new Uint8Array(w.memory.buffer, at, bytes.length).set(bytes)
    assert.notEqual(w[prefix+'learned'](), 0)
    w[prefix+'who'](0)
    if (dance) w.d_new(1)
    else if (task === 'pick') w.bin_tree(0, 18, 0, 1, 0)
    else w.bin_new(0, 1, 0.67, 1, 1, 0)
    tune(w, task)
    const frame = () => {
      w[prefix+'step'](0)
      return sample(w, w[prefix+'state'](), size)
    }
    const first = frame(), links = first.subarray(24, 228), net = network(first, size)
    const saved = net.force.slice()
    assert.notDeepEqual(network(frame(), size).force, saved)
    assert.deepEqual(net.force, saved)
    const state = readAna({ links, network: net }, pointer(links))
    assert.equal(state.muscles.length, 84)
    assert.ok(state.muscles.every(m => m.sites.length === m.attachments.length && m.sites.flat().every(Number.isFinite)))
    assert.ok(state.muscles.some(m => m.force > 0))
  }
})

test('Hands exposes both solver hands and tendon routes independently of body motor channels', async () => {
  const { handAnatomy } = await import('../src/engine/ana/hand-anatomy.js')
  const w = await load('hands/hands.wasm')
  w.hand_who(0)
  w.hand_pose(0, 1)
  w.hand_pose(1, 4)
  w.hand_step(140)
  const offset = w.hand_state()
  const s = new Float32Array(w.memory.buffer, offset, 1193 + 68 * 37).slice()
  const task = { links: s.subarray(0, 588), real: true, handAnatomy: point => handAnatomy(w, s, point) }
  const a = readAna(task, pointer(task.links))
  assert.equal(a.joints.length, 71)
  assert.equal(a.bones.length, 45) // helper rotations and split forearm are grouped
  assert.equal(a.muscles.length, 68)
  const names = new TextDecoder().decode(new Uint8Array(w.memory.buffer, w.hand_names(), w.hand_names_len())).split('\n')
  const ids = partsOf(a).map(p => p.id)
  assert.equal(ids.length, new Set(ids).size)
  for (const [side, prefix] of ['Right ', 'Left '].entries()) {
    const muscles = a.muscles.filter(m => m.name.startsWith(prefix))
    assert.deepEqual(muscles.map(m => m.name.slice(prefix.length)), names)
    assert.ok(muscles.some(m => m.force > 0))
    assert.ok(muscles.every(m => m.sites.length >= 2 && m.sites.flat().every(Number.isFinite)))
    const joints = a.joints.slice(25+23*side,48+23*side)
    for (const [i,j] of joints.entries()) {
      assert.equal(j.angle, Math.PI/180*s[956+23*side+i])
      assert.equal(j.hi, Math.PI/180*w.hand_range(side,i,1))
      assert.ok(Math.abs(Math.hypot(...j.plane.v)-1)<1e-5)
    }
  }
  assert.notEqual(a.joints[28].angle,a.joints[51].angle)
  assert.equal(anatomySummary(a).muscles.length,68)
})
