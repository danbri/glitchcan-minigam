// The live toes: document, limits, and the partial calculation against the full one and the stored file.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TOES, footForm, footMark, nailNumbers, nailWGSL } from '../src/engine/characters/foot-form.js'
import { skinShapes } from '../src/engine/characters/skin-shapes.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { FIRST, pickToe, toeNode, toeOf } from '../src/engine/ana/foot-doc.js'
import { createFootLive } from '../src/engine/ana/foot-live.js'
import { headData, headTree, useHead } from '../src/engine/ana/head-doc.js'
import { sceneToSexpr, sexprToScene } from '../src/engine/lucid-sexpr.js'
import { SKIN } from '../src/engine/ana/suit-body.js'

const read = (f) => { const b = readFileSync(new URL('../public/characters/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const file = await readHeadSdf(read('ana-feet.bin')), stored = file.bodies[0], leg = skinShapes().limbs[0].parts
const edited = () => { const t = structuredClone(FIRST); t[0].r = t[0].r.map((v) => v * 1.12); t[0].tip[1] -= 4; t[2].tip[0] += 3; t[4].r = t[4].r.map((v) => v * 0.9); return t }

test('the stored file belongs to the present toes', () => assert.equal(file.mark, footMark(footForm(leg))))
test('toes as nodes: nothing is lost, and the limits speak clearly', () => {
  FIRST.forEach((t) => assert.deepStrictEqual(toeOf(toeNode(t), t), structuredClone(t)))
  const wide = toeNode(FIRST[1]); wide.params.r2 = 40; assert.throws(() => toeOf(wide, FIRST[1]), /second toe · r2: 40 is outside/)
  const far = toeNode(FIRST[0]); far.params.tip[0] += 9; assert.throws(() => toeOf(far, FIRST[0]), /out of the space/)
  const back = toeNode(FIRST[3]); back.params.last[0] -= 11; assert.throws(() => toeOf(back, FIRST[3]), /less than 5 mm/)
})
test('the document of Ana with toes: text and numbers go both ways, and a document of the head alone still works', () => {
  const head = JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))), data = { ...head, toes: FIRST }; useHead(data)
  const { doc, places } = headTree(data); assert.deepStrictEqual(headData(doc, data), data); assert.deepStrictEqual(headData(sexprToScene(sceneToSexpr(doc)), data), data)
  assert.equal(places.get('/defs/toes/children/2').toe, 2)
  const next = structuredClone(doc); next.defs.toes.children[1].child.params.r4 = 7.4; assert.equal(headData(next, data).toes[1].r[4], 7.4); assert.equal(data.toes[1].r[4], TOES[1].r[4])
  assert.equal(headTree(head).doc.defs.toes, undefined)
})
test('an edit makes the same bricks as a full calculation, and the way back gives the stored file', () => {
  const live = createFootLive(leg, stored, SKIN), next = edited(), got = live.set(next); assert.deepStrictEqual(got.toes, [0, 2, 4]); assert.ok(got.bricks.length > 100)
  let missed = 0; for (let c = 0; c < live.map.length; c++) { const id = live.map[c], made = live.make(c); if (typeof made === 'number' ? id !== made && id !== stored.map[c] : id < 2 || made.some((v, o) => Math.abs(v - live.kept[id - 2][o]) > 1)) missed++ }
  assert.equal(missed, 0)
  const used = [...live.map].filter((v) => v > 1); assert.equal(new Set(used).size, used.length); assert.ok(Math.max(...used) - 2 < live.map.length)
  live.set(structuredClone(FIRST)); for (let c = 0; c < live.map.length; c++) { const id = live.map[c], was = stored.map[c]; if (was < 2) assert.equal(id, was); else assert.deepStrictEqual(live.kept[id - 2], stored.kept[was - 2]) }
})
test('the numbers of the nails for the shader are the ones in its text', () => {
  const n = nailNumbers(TOES), text = [...nailWGSL.matchAll(/vec3f\((-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\)/g)].map((m) => m.slice(1).map(Number)); assert.equal(n.length, 120)
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) for (let a = 0; a < 3; a++) assert.ok(Math.abs(n[24 * i + 4 * k + a] - text[5 * i + k][a]) < 1e-3)
})
test('a line from above at a toe finds this toe; a line beside the foot finds nothing', () => {
  const down = (x, z) => [{ from: [x, 400, z], way: [0, -1, 0] }]
  FIRST.forEach((t, i) => assert.equal(pickToe(FIRST, down((t.end ?? t.mid)[0], (t.end ?? t.mid)[2])), i, t.n))
  assert.equal(pickToe(FIRST, down(150, 40)), -1); assert.equal(pickToe(FIRST, down(20, 80)), -1)
})
test('each byte that the shaders of the feet read is sent to the GPU, and an edit opens with the nails', async () => {
  const { createFeet } = await import('../src/engine/ana/feet.js'), sent = new Map(), flags = new Proxy({}, { get: () => 1 }), old = {}
  class Fake { constructor(label, size) { this.label = label; this.size = size; sent.set(this, new Uint8Array(size)) } }
  const wants = { GPUBufferUsage: flags, GPUShaderStage: flags, GPUTextureUsage: flags, GPUBuffer: Fake, fetch: async () => ({ ok: true, arrayBuffer: async () => read('ana-feet.bin') }) }
  for (const k in wants) { old[k] = globalThis[k]; globalThis[k] = wants[k] }
  try {
    const make = (label, size) => new Fake(label, size), any = () => ({ createView: () => ({}) }), written = [], device = new Proxy({}, { get: (_, k) => (k === 'queue' ? { writeTexture() {}, writeBuffer(b, at, d) { sent.get(b).fill(1, at, at + d.byteLength); written.push([b.label, at, new Uint8Array(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength).slice()]) } } : k === 'createRenderPipelineAsync' ? async () => ({}) : any) })
    const feet = await createFeet({ device, light: { wgsl: '', layout: {}, bindGroup: {} }, make, code: async () => ({}) }, { layout: {}, targets: [] }, 'feet', ''); feet.update(new Float32Array(16 * 12))
    for (const [b, done] of sent) if (!/nails/.test(b.label)) assert.equal(done.indexOf(0), -1, b.label + ': byte ' + done.indexOf(0) + ' is never written')
    const first = written.find(([l, at]) => /numbers/.test(l) && at === 0), f = new Float32Array(first[2].buffer), u = new Uint32Array(first[2].buffer); assert.deepEqual([...u.slice(4, 7)], [...stored.size]); assert.ok(f[3] > 0 && f[8] > 0 && f[10] > 0)
  } finally { for (const k in old) globalThis[k] = old[k] }
})
