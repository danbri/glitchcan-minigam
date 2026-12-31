import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FEATURES, NUMBERS, featureOf, pack } from '../src/engine/ana/analytic-head-data.js'
import { headWGSL, sortWGSL } from '../src/engine/ana/analytic-head-wgsl.js'
import { resolveFigure } from '../src/engine/person-layers.js'

const data = JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))), eyes = () => [0, 1].map(() => ({ up: data.turn.rest[0], low: data.turn.rest[1] }))
const near = (a, b, e = 1e-3) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < e, i + ': ' + v + ' ' + b[i]))

test('the parts fit the lists of the cells, and the shaders have no hole', () => {
  const p = pack(data); assert.ok(p.n <= 64 && p.m <= 192 && NUMBERS(data) > 300); assert.ok(p.values.every(Number.isFinite))
  for (const text of [headWGSL('', [0, 0, 0], p), headWGSL('', [0, 0, 0], p, true), sortWGSL(p)]) assert.doesNotMatch(text, /undefined|NaN|\[object/)
})
test('a face at rest has the numbers of the list, and a left muscle is the mirror image of the right one', () => {
  const p = pack(data), rest = p.values.slice(); p.pose({ eyes: eyes() }); near(p.values, rest)
  const L = data.lids && p.at.lids, one = Object.keys(data.full).find((m) => data.moves[m]?.length), f = data.full[one]
  p.pose({ q: { [one]: [f, 0] }, eyes: eyes() }); const left = p.values.slice(); p.pose({ q: { [one]: [0, f] }, eyes: eyes() }); const right = p.values
  assert.ok(left.some((v, i) => Math.abs(v - rest[i]) > 0.1))
  data.shapes.forEach((s, i) => { if (s.s === 'pair') { const o = 32 * i; near([right[o], right[o + 1], right[o + 2]], [left[o + 16], left[o + 17], -left[o + 18]]) } })
  near(right.slice(L, L + 33), left.slice(L + 33, L + 66))
})
test('the lower neck goes with the chest and the face does not', () => {
  const p = pack(data), rest = p.values.slice(); p.pose({ eyes: eyes(), chest: [1, 0, 0, 5, 0, 1, 0, 0, 0, 0, 1, 0] }); const i = data.shapes.findIndex((s) => s.n === 'collar'), nose = data.shapes.findIndex((s) => s.n === 'nose tip')
  assert.ok(Math.abs(p.values[32 * i] - rest[32 * i] - 5) < 0.01); assert.equal(p.values[32 * nose], rest[32 * nose])
})
test('the legacy head field inspection control applies only to skin', () => {
  const list = resolveFigure('ana', { skin: { form: { analytic: 1 } }, shirt: { form: { analytic: 1 } } }); assert.ok(list.find((l) => l.id === 'skin').ops.form); assert.ok(!list.find((l) => l.id === 'shirt').ops.form)
  assert.ok(!resolveFigure('ana', { skin: { form: { analytic: 0 } } }).find((l) => l.id === 'skin').ops.form)
})
test('each shape of the head has a feature with a name', async () => {
  const { FEATURES, featureOf } = await import('../src/engine/ana/analytic-head-data.js'), all = featureOf(data)
  assert.equal(all.length, data.shapes.length); assert.ok(all.every(Boolean)); assert.deepEqual(Object.keys(FEATURES).filter((f) => !all.includes(f)), [])
})

test('the exploded head gives each live operand and reflected side its own space', async()=>{
  const {faceLayout}=await import('../src/engine/ana/inspect-gpu.js')
  const targets=faceLayout(pack(data))
  assert.ok(targets.every(Number.isFinite))
  for(let i=0;i<targets.length;i+=4){
    const r=targets[i+3]
    assert.equal(r>0,i%8===0||data.shapes[i>>3].s==='pair')
    if(!r)continue
    for(let j=0;j<i;j+=4)if(targets[j+3]){
      const d=Math.hypot(targets[i+1]-targets[j+1],targets[i+2]-targets[j+2])
      assert.ok(d>r+targets[j+3]-.01,'overlap '+i/4+' and '+j/4)
    }
  }
})
