import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LAYERS, clothesOffset, layerState, layerSurfaces, muscleList, muscleWork, peel, readLayers, visibleLayers } from '../src/engine/characters/body-layers.js'
import { COUNT, EXTRA, NM, SPINE, boneIndex, carry, layerRig } from '../src/engine/characters/layer-rig.js'

const bytes = readFileSync(new URL('../public/characters/ana-layers.bin', import.meta.url))
const file = readLayers(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), S = layerSurfaces(file)
const joints = [[0, .962, 0], [-.02, 1.082, 0], [-.009, 1.379, .184], [-.021, 1.1005, .225], [-.018, .8641, .235], [-.018, .8, .235], [-.018, .8, .235], [-.018, .8, .235],
  [-.009, 1.379, -.184], [-.021, 1.1005, -.225], [0, .962, .0935], [-.0055, .5092, .086], [0, .082, .0772], [0, .962, -.0935], [-.0055, .5092, -.086], [0, .082, -.0772], [0, 1.465, 0]]
const still = () => { const M = new Float32Array(12 * NM); for (let b = 0; b < NM; b++) for (const k of [0, 5, 10]) M[12 * b + k] = 1; return M }
/** Turn bones about the z axis (forward bend is negative) at a place. */
function bend(M, list, angle, p) { const c = Math.cos(angle), s = Math.sin(angle); for (const b of list) M.set([c, -s, 0, p[0] - c * p[0] + s * p[1], s, c, 0, p[1] - s * p[0] - c * p[1], 0, 0, 1, 0], 12 * b); return M }

test('underwear stays with skin and fat, and a person starts dressed', () => {
  assert.deepEqual(layerState(), { clothes: 1, skin: 1, fat: 1, muscle: 1, bone: 1 })
  for (let n = 0; n <= LAYERS.length + 2; n++) { const v = visibleLayers(peel(n)); assert.equal(v.underwear, Math.max(v.skin, v.fat)); assert.ok(Object.values(peel(n)).some((x) => x === 1)) }
  assert.equal(visibleLayers({ skin: .3, fat: 0 }).underwear, .3)
  assert.equal(visibleLayers({ clothes: 0 }).muscle, 0)
})

test('surfaces are complete', () => {
  for (const [name, g] of Object.entries(S)) {
    const n = g.position.length / 3
    assert.ok(g.position.every(Number.isFinite), name)
    assert.ok(g.index.every((i) => i < n), name)
    assert.equal(g.bones.length, 4 * n)
    assert.ok(g.bones.every((b) => b < COUNT), name)
    for (let i = 0; i < n; i++) { const s = g.weights[4 * i] + g.weights[4 * i + 1] + g.weights[4 * i + 2] + g.weights[4 * i + 3]; assert.ok(Math.abs(s - 255) <= 3, name + ' weight ' + s) }
  }
  assert.ok(clothesOffset(file).every(Number.isFinite))
})

test('at rest every bone of the rig keeps its place', () => {
  const m = layerRig(file.rest, joints)(still())
  for (let b = NM; b < COUNT; b++) for (const p of [[0, 1, 0], [.1, .5, -.2]]) carry(m, b, p).forEach((v, k) => assert.ok(Math.abs(v - p[k]) < 1e-5, EXTRA[b - NM]))
})

test('the spine shares a bend and stays joined', () => {
  const upper = [1, 2, 3, 4, 5, 6, 7, 8, 9, 16, ...Array.from({ length: NM - 17 }, (_, i) => 17 + i)]
  const m = layerRig(file.rest, joints)(bend(still(), upper, -.9, joints[1]))
  for (let v = 0; v < SPINE; v++) { const p = file.rest.disc[v] ?? file.rest.disc.at(-1), a = carry(m, v ? NM + v - 1 : 0, p), b = carry(m, NM + v, p); if (v < SPINE - 1) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .012, 'disc ' + v) }
  const turn = Array.from({ length: 6 }, (_, v) => -Math.asin(m[12 * (NM + v) + 4]))
  for (let i = 1; i < 6; i++) assert.ok(turn[i] >= turn[i - 1] - 1e-6 && turn[i] - turn[i - 1] < .45)
})

test('muscles take their work from the solver, and say when there is none', () => {
  const list = muscleList(file), work = muscleWork(list, new Float32Array(62).fill(.5))
  assert.ok(list.some((m, i) => m.drive.length && work[i] > .2) && list.some((m, i) => !m.drive.length && work[i] === -1))
  assert.ok(work.every((w) => w === -1 || (w >= 0 && w <= 1)))
  assert.equal(boneIndex('femur', 1), 13)
  assert.throws(() => boneIndex('tail'))
})
