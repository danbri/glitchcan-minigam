// The swing of the shirt tail and of the trouser legs: node --test tests/hem.test.js. Rule: src/engine/ana/hem-swing.js; checks with all numbers: scripts/garments/hem-check.mjs. Record: docs/people-body/garments.md, "Hem and turn-ups".
import test from 'node:test'
import assert from 'node:assert/strict'
import { CALM, EDGES, HOLD, hemSwing, swingShares, swungAt, swungWGSL } from '../src/engine/ana/hem-swing.js'
import { PERSON, bodyWGSL, castLayersWGSL, castWGSL } from '../src/engine/ana/skin.js'
import { moves } from '../scripts/garments/figure-node.mjs'
import { SCENES, postures, posed, stage, swing, through, turnedNormals, worst } from '../scripts/garments/hem-check.mjs'

const s = await stage(), { a, share, index, joints } = s, size = (w) => Math.max(...w.map((e) => Math.hypot(...e)))
/** A body that stands upright at x: the matrices of all bones. */
const upright = (x) => { const M = new Float32Array(12 * 130); for (let b = 0; b < 130; b++) { M[12 * b] = M[12 * b + 5] = M[12 * b + 10] = 1; M[12 * b + 3] = x } return M }

test('only the tail of the shirt and the lower legs of the trousers swing', () => {
  const drawn = new Set(index), kinds = {}; let tail = 0, legs = 0
  for (const i of drawn) { const y = a.pos[3 * i + 1]; if (!share[i]) continue; kinds[a.part[i]] = (kinds[a.part[i]] ?? 0) + 1; if (share[i] > 0) { tail++; assert.ok(y > 0.9 && y < 1.12, 'tail at ' + y) } else { legs++; assert.ok(a.part[i] === 3 && y < 0.36, 'leg at ' + y) } }
  assert.deepEqual(Object.keys(kinds), ['2', '3']); assert.ok(tail > 1000 && legs > 800, tail + ' ' + legs)
  assert.ok(Math.max(...share) === 127 && Math.min(...share) <= -120)
})
test('a point at a triangle: in, out, beside and behind', () => {
  const P = Float64Array.of(0, 0, 0, 0.02, 0, 0, 0, 0, 0.02), up = Float64Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0), t = [[0, 1, 2]]
  assert.ok(Math.abs(through([0.005, 0.01, 0.005], [0.005, -0.01, 0.005], t, P, up) - 0.01) < 1e-9); assert.equal(through([0.005, -0.01, 0.005], [0.005, 0.01, 0.005], t, P, up), 0, 'out')
  assert.equal(through([-0.005, 0.01, -0.005], [-0.005, -0.01, -0.005], t, P, up), 0, 'on the other side of the corner'); assert.equal(through([0.005, 0.03, 0.005], [0.005, 0.01, 0.005], t, P, up), 0, 'before it')
})
test('after a stop the edge swings back one time and is still in one second', () => {
  for (const calm of [false, true]) {
    const hem = hemSwing(joints), way = []; let x = 0; for (let i = 0; i < 150; i++) { if (i < 30) x += 0.8 / 60; hem.step(1 / 60, upright(x), calm); way.push(hem.ways.map((e) => e[0])) }
    for (const e of [0, 1, 2]) { const v = way.map((w) => w[e]); assert.ok(Math.max(...v.map(Math.abs)) > (calm ? 0.0005 : 0.004), 'it moves'); assert.ok(Math.max(...v.map(Math.abs)) <= EDGES[e].most); assert.ok(v.slice(90).every((q) => Math.abs(q) < 2e-4), 'still after 1 s: ' + v.slice(90, 96)); const turns = v.slice(30).filter((q, i, l) => i && Math.abs(q) > 1e-4 && Math.sign(q) !== Math.sign(l.slice(0, i).filter((r) => Math.abs(r) > 1e-4).at(-1) ?? q)).length; assert.ok(turns <= 2, turns + ' changes of side') }
  }
  assert.ok(CALM > 2)
})
test('on her own movements: a limit, a rest, and the same at 30 and 60 pictures a second', { timeout: 60000 }, async () => {
  for (const name of ['stand', 'step', 'fall']) {
    const [task, t, at] = SCENES[name], r = await moves(task, t, 240, at, true, { recovery: false }), [w240, w60, w30] = [1, 4, 8].map((each) => swing(r, 240, a.meet, each)), all = w60.map(size), calm = swing(r, 240, a.meet, 4, true).map(size)
    if (name === 'fall') assert.ok(r.fell, 'the scene is a fall'); if (name === 'stand') { assert.ok(Math.max(...all) < 2e-4, 'still when she stands'); continue }
    assert.ok(Math.max(...all) > 0.008 && Math.max(...all) <= EDGES[0].most, name + ' ' + Math.max(...all)); assert.ok(Math.max(...all.slice(-60)) < 1e-4, name + ': still in the last second'); assert.ok(Math.max(...calm) < 0.75 * Math.max(...all), 'less with reduced motion')
    for (const [w, k] of [[w60, 4], [w30, 8]]) assert.ok(Math.max(...w.flatMap((q, i) => q.map((e, j) => Math.hypot(e[0] - w240[i * k][j][0], e[1] - w240[i * k][j][1])))) < 0.0025, name + ': another way at ' + 240 / k)
  }
})
test('a jump to another place and a pause give no swing', () => {
  const hem = hemSwing(joints); hem.step(1 / 60, upright(0)); hem.step(1 / 60, upright(3)); assert.deepEqual([...hem.values.slice(0, 2)], [0, 0])
  hem.step(1 / 60, upright(3.02)); const v = [...hem.values]; hem.step(0, upright(3.05)); assert.deepEqual([...hem.values], v); assert.ok(HOLD > 0)
})
test('the longest way in any direction goes into nothing: trousers, belt, arms, hands, other leg', { timeout: 110000 }, async () => {
  const all = await postures(10), at = (name, ...times) => times.map((t) => all[name][Math.round(10 * t)]), pick = [...at('dance', 1, 1.5), ...at('bin', 2.5, 5.7, 8.7), ...at('fall to the left', 1.2, 1.5, 2), ...at('fall to the right', 1.5, 1.9), ...at('fall to the front', 1.5, 2.5), ...at('step', 1.5), all.reach[0], all.sit[0], all.squat[0]], free = {}, held = {}; assert.ok(pick.every(Boolean))
  for (const M of pick) { const before = posed(a, share, M, null), N = turnedNormals(a, M), grids = new Map(); for (let k = 0; k < 8; k += 1) for (const [how, sum] of [[s.free, free], [s.held, held]]) { const r = worst(s, how, M, (k * Math.PI) / 4, before, N, grids); for (const [what, v] of Object.entries(r)) if (what !== 'left') sum[what] = Math.max(sum[what] ?? 0, v[1]) } }
  for (const [what, d] of Object.entries(held)) assert.ok(d < 0.0005, `${what}: ${(1000 * d).toFixed(1)} mm`)
  assert.ok(free['tail to arm and hand'] > 0.003 && free['tail to trousers'] > 0.003 && Math.max(free['left to other leg'], free['right to other leg']) > 0.003, 'the check sees the contact without the limit: ' + JSON.stringify(free))
})
test('picture and both shadows use one rule, the same as in the checks', () => {
  assert.deepEqual(PERSON.find(([k]) => k === 'hem'), ['hem', 3]); const picture = bodyWGSL('', null, [0.5, 0.3, 0.2]); for (const code of [picture, castWGSL(''), castLayersWGSL('')]) assert.equal(code.split('fn swung(').length, 2)
  // the shader text as JavaScript
  const body = swungWGSL.slice(swungWGSL.indexOf('{') + 1, swungWGSL.lastIndexOf('}')), P = (v) => ({ hem: [0, 1, 2].map((i) => v.slice(4 * i, 4 * i + 4)) }), select = (no, yes, when) => (when ? yes : no)
  const js = body.replace('return vec4f(0.);', 'return [0,0,0,0];').replace('let o=normalize(p.xz-s.zw);', 'let l0=Math.hypot(p[0]-s[2],p[2]-s[3]); let o=[(p[0]-s[2])/l0,(p[2]-s[3])/l0];').replace('dot(o,s.xy)', '(o[0]*s[0]+o[1]*s[1])').replace('return vec4f(o*l,l,', 'return [o[0]*l,o[1]*l,l,').replace(/\);\s*$/, '];').replaceAll('p.z', 'p[2]').replaceAll('0u', '0').replaceAll('1u', '1').replaceAll('2u', '2').replace('max(', 'Math.max(').replaceAll('abs(', 'Math.abs(').replace('sqrt(', 'Math.sqrt(')
  const shader = new Function('p', 'share', 'P', 'select', js), values = Float32Array.of(0.09, -0.05, 0, 0, 0.03, 0.1, joints[12][0], joints[12][2], -0.08, 0.02, joints[15][0], joints[15][2]); let seen = 0
  for (let i = 0; i < a.n; i += 7) { const p = [a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]], q = share[i] / 127, g = shader(p, q, P([...values]), select), c = swungAt(p, q, values); assert.ok(Math.hypot(g[0] - c.out[0] * c.way, g[1] - c.out[1] * c.way) < 1e-9); seen += +(c.way > 1e-4) } assert.ok(seen > 50)
})
