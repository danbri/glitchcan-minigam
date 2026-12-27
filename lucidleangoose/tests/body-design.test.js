import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { CONTROLS, GIRTH, PRESETS, clean, designText, facts, partFor, readDesign, solve, wanted } from '../src/engine/characters/body-design.js'
import { WOMEN } from '../src/engine/characters/adult-check.js'
import { tape } from '../src/engine/characters/body-tape.js'
import { skinShapes } from '../src/engine/characters/skin-shapes.js'
import { headData, headTree } from '../src/engine/ana/head-doc.js'
import { FIRST } from '../src/engine/ana/foot-doc.js'
import { firstShapes, poseSuit, reshape } from '../src/engine/ana/suit-body.js'

const names = Object.keys(GIRTH), looks = CONTROLS[0].controls.map((c) => c.id), girth = (r, n) => r.cuts[n].girth, first = solve({})
const ends = (v) => Object.fromEntries(CONTROLS[0].controls.map((c) => [c.id, v < 0 ? c.min : c.max]))

test('the tape reads what the stored measurement of the finished skin reads', () => {
  const m = JSON.parse(readFileSync(new URL('../src/engine/characters/ana-measures.json', import.meta.url))).measures
  for (const [n, k] of Object.entries({ waist: 'waist girth', belly: 'navel girth', hip: 'hip girth', thigh: 'thigh girth', calf: 'calf girth', upper: 'upper arm girth', fore: 'forearm girth' })) assert.ok(Math.abs(girth(first, n) - m[k]) < 4, n + ' ' + girth(first, n) + ' ' + m[k])
})
test('no design is the present body, and each design has the same parts in the same order', () => {
  const list = (s) => [s.trunk, ...s.limbs.map((l) => l.parts)].map((l) => l.map((p) => p.t + p.n)), M = new Float32Array(1320); for (let b = 0; b < 110; b++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * b)
  assert.deepEqual(first.shapes, firstShapes())
  for (const d of [...Object.values(PRESETS), ends(100), ends(-100)]) { const { shapes } = solve(d); assert.deepEqual(list(shapes), list(first.shapes)); reshape(shapes); assert.ok(poseSuit(M).every(Number.isFinite)); reshape(firstShapes()) }
})
test('the tape reads the wanted girths', () => {
  for (const [n, d] of Object.entries({ ...PRESETS, waist: { waist: -40 }, mixed: { soft: 40, thigh: -30, upper: 25 } })) { const r = solve(d); for (const k of names) assert.ok(Math.abs(girth(r, k) - r.want[k]) < 4, `${n} ${k}: ${girth(r, k)} for ${r.want[k]}`) }
})
test('one part changes alone', () => {
  for (const n of names.filter((k) => k !== 'fore')) { const r = solve({ [n]: 40 }); for (const k of names) assert.ok(Math.abs(girth(r, k) - girth(first, k) - (k === n ? 40 : 0)) < 4, `${n} changes ${k} by ${girth(r, k) - girth(first, k)}`) }
})
test('a slider that moves in small steps ends near the full solution', () => {
  let r = solve({}); for (let v = 10; v <= 80; v += 10) r = solve({ soft: v, muscle: v / 2 }, { from: r, passes: 1 }); const full = solve({ soft: 80, muscle: 40 }); for (const k of names) assert.ok(Math.abs(girth(r, k) - girth(full, k)) < 14, k + ' ' + girth(r, k) + ' ' + girth(full, k))
})
// The neck: 12 mm of girth are 2 mm of radius; head and body agree to 3.5 mm at their join.
test('every end of the controls stays an adult body, and neck, ankles and wrists keep their size', () => {
  const T0 = tape(skinShapes()), arm = T0.across(1.97).girth, foot = T0.thigh(120, 80, [-8, 120, 78]).girth, neck = T0.trunk(1500).girth, least = { waist: 'waist girth', hip: 'hip girth', thigh: 'thigh girth', calf: 'calf girth', upper: 'upper arm girth', bust: 'chest girth' }
  const all = [...CONTROLS[0].controls.flatMap((c) => [{ [c.id]: c.min }, { [c.id]: c.max }]), ends(100), ends(-100), { ...ends(-100), curves: 200 }, { ...ends(-100), ...Object.fromEntries(names.map((n) => [n, -400])) }]
  for (const d of all) {
    const r = solve(d), t = tape(r.shapes), text = JSON.stringify(d); for (const [n, k] of Object.entries(least)) { const [mean, sd] = WOMEN[k]; assert.ok(girth(r, n) > mean - 2 * sd, `${text} ${n} ${girth(r, n)}`) }
    assert.ok(r.cuts.hip.wide > WOMEN['hip width'][0] - 2 * WOMEN['hip width'][1], text + ' hip width'); assert.ok(r.numbers.breast >= 0.84, text)
    assert.ok(Math.abs(t.trunk(1500).girth - neck) < 12, text + ' neck ' + t.trunk(1500).girth + ' ' + neck); assert.ok(Math.abs(t.thigh(120, 80, [-8, 120, 78]).girth - foot) < 6, text + ' ankle ' + t.thigh(120, 80, [-8, 120, 78]).girth + ' ' + foot); assert.ok(Math.abs(t.across(1.97).girth - arm) < 6, text + ' wrist ' + t.across(1.97).girth + ' ' + arm)
  }
})
test('what an observer reads goes the right way', () => {
  const f = (d) => facts(solve(d)), a = f({}); assert.ok(Math.abs(a.weight - 71.3) < 0.01 && a.fat > 27 && a.fat < 33)
  assert.ok(f({ soft: 60 }).weight > a.weight + 4 && f({ soft: 60 }).fat > a.fat + 4); assert.ok(f({ soft: -60 }).fat < a.fat - 3); assert.ok(f({ curves: 60 }).waistToHip < a.waistToHip - 0.02); assert.ok(f({ muscle: 60 }).upper > a.upper + 1)
  assert.ok(solve({ seat: 100 }).cuts.hip.back < first.cuts.hip.back - 5)
})
test('a part control and the text of a link', () => {
  assert.equal(wanted({ soft: 30, waist: partFor({ soft: 30 }, 'waist', 800) }).waist.toFixed(0), '800'); assert.deepEqual(readDesign('soft.40_muscle.-20_waist.-30'), { soft: 40, muscle: -20, waist: -30 }); assert.equal(designText({ soft: 40, waist: -30, muscle: 0 }), 'soft.40_waist.-30'); assert.deepEqual(readDesign('soft.900_no.3_x_waist.a'), { soft: 300 }); assert.deepEqual(clean({ soft: NaN }), {})
})
test('the tree of the shared editor starts from the designed body', () => {
  const head = JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))), { shapes } = solve({ soft: 50 }), base = { ...head, toes: FIRST, body: shapes }; assert.deepEqual(headData(headTree(base).doc, base).body, shapes)
})
test('undo and compare give the body of the start back, and the empty design is the body before any design', async () => {
  const { START, startShapes } = await import('../src/engine/ana/start-body.js'); let text = null
  const { createDesign } = await import('../src/engine/ana/design.js'), d = createDesign({ revision: 0 }, (t) => { text = t }); assert.equal(d.shapes, startShapes()); assert.deepEqual(d.value, START); d.change('soft', 40); assert.notEqual(d.shapes, startShapes()); assert.match(text, /^soft\.40_/); d.compare(true); assert.equal(d.shapes, startShapes()); d.compare(false); d.replace(d.start); assert.equal(d.shapes, startShapes()); assert.equal(text, ''); d.replace({}); assert.equal(d.shapes, firstShapes()); assert.equal(text, 'soft.0'); d.text(text); assert.equal(d.shapes, firstShapes())
})
test('the ends of the tape controls are reached', () => {
  for (const { id: n } of CONTROLS[1].controls.filter((c) => c.kind === 'girth')) for (const mm of GIRTH[n].limits) { const r = solve({ [n]: partFor({}, n, mm) }); assert.ok(Math.abs(girth(r, n) - mm) < 30, `${n}: ${girth(r, n)} for ${mm}`) }
})
