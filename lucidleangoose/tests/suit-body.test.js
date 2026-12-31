import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readBricks } from '../src/engine/brick-sdf.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT, KINDS, PARTS, SKIN, UNDERWEAR, breathWay, cornersWGSL, fatWGSL, markOf, planeOf, poseSuit, posing, surfaceBinding, suitShadowWGSL, suitWGSL } from '../src/engine/ana/suit-body.js'
import { BREATH } from '../src/engine/characters/breathing.js'
import { fleshOf } from '../scripts/layers/flesh.mjs'
import { picture } from '../scripts/sdf-body/picture-check.mjs'
import { SAMPLES } from '../src/engine/ana/look.js'

const bones = (m) => { const M = new Float32Array(12 * 110); for (let i = 0; i < 110; i++) M.set(m, 12 * i); return M }, rest = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
test('the suit has finite numbers, and its box goes from the feet to the neck', () => {
  const v = poseSuit(bones(rest)); assert.equal(v.length, 4 * COUNT); assert.ok(v.every(Number.isFinite)); assert.ok(v[1] < 0.01 && v[5] > 1.45 && v[5] < 1.6)
})
test('a nearly straight knee preserves the signed bend after f32 rounding',()=>{
  const {arcs,frames}=surfaceBinding()
  for(const [region,angle] of [[1,.00015],[2,-.00015]]){
    const m=bones(rest), [start,,thigh]=arcs.slice(8*region)
    const c=Math.cos(angle), s=Math.sin(angle)
    m.set([c,-s,0,0,s,c,0,0,0,0,1,0],12*thigh)
    assert.equal(m[12*thigh],1) // The diagonal has lost the bend.
    const field=poseSuit(m)
    for(const j of [0,(frames-1)/2,frames-1]){
      const y=field[4*(start+4*j+1)+1]
      assert.ok(Math.abs(y-Math.sin(angle*j/(frames-1)))<1e-8)
    }
  }
})
test('SDF surface binding has independent writers, joint curves and complete bounds on both sides', () => {
  const { rest, ops, arcs, samples, frames } = surfaceBinding()
  for (const a of [rest, ops, arcs, samples]) assert.ok(a.every(Number.isFinite))
  assert.equal(rest.length, 4 * COUNT)
  assert.equal(ops.length % 20, 0)
  assert.equal(frames <= 32, true)
  assert.equal(arcs.length, 5 * 8)
  const claimed = new Set()
  function mark(row, n) {
    for (let q = row; q < row + n; q++) {
      assert.ok(Number.isInteger(q) && q >= 12 && q < COUNT, 'invalid field row ' + q)
      assert.ok(!claimed.has(q), 'overlapping field writes at ' + q)
      claimed.add(q)
    }
  }
  for (let i = 0; i < ops.length; i += 20) {
    const [q, kind, a, b] = ops.subarray(i, i + 4)
    assert.ok([0, 1, 2, 3].includes(kind))
    assert.ok(a >= 0 && a < 110 && b >= 0 && b < 110)
    if (kind === 3) mark(ops[i + 5], 2)
    else mark(q, kind === 2 ? 4 : 3)
  }
  let next = 0
  for (let i = 0; i < arcs.length; i += 8) {
    mark(arcs[i], 4 * frames)
    assert.equal(arcs[i + 4], next)
    assert.ok(arcs[i + 5] > next)
    next = arcs[i + 5]
  }
  assert.equal(8 * next, samples.length)
})
test('only the parts that no garment covers are drawn', () => {
  const ends = [10, 14, 30, 36]
  assert.deepEqual(PARTS.drawn({ top: true, legs: false, feet: false }, ends), [[0, 14]]); assert.deepEqual(PARTS.drawn({ top: false, legs: true, feet: false }, ends), [[10, 30]])
  assert.deepEqual(PARTS.drawn({ top: true, legs: true, feet: true }, ends), [[0, 36]]); assert.deepEqual(PARTS.drawn({ top: true, legs: false, feet: true }, ends), [[0, 14], [30, 36]])
})
/** covered() of the shader: mm inside the hem of the underwear. */
const inHem = ([x, y, z0]) => {
  const U = UNDERWEAR, z = Math.abs(z0), ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t, d = U.elbow.map((v, k) => v - U.shoulder[k]), q = [x, y, z].map((v, k) => v - U.shoulder[k]), dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0), t = Math.max(0, Math.min(1, dot(q, d) / dot(d, d)))
  const arm = Math.hypot(...q.map((v, k) => v - t * d[k])) - U.arm, neck = y < U.neck ? (Math.hypot(z / U.wide, (y - U.neck) / mix(U.back, U.front, ease(-20, 20, x))) - 1) * 60 : z - U.wide, side = mix(U.side[0], U.side[1], ease(U.side[2], U.side[3], y)) - z
  return Math.max(Math.min(y - U.top, arm, neck, side), Math.min(U.waist - y, y - U.leg, arm))
}
for (const what of ['suit', ...KINDS]) test('the stored ' + what + ' is made from the body numbers of today, and its cage lies on it', async () => {
  const raw = readFileSync(new URL((what === 'suit' ? '../scripts/sdf-body/' : '../public/characters/') + `ana-${what}.bin`, import.meta.url)), d = await readHeadSdf(raw), { points, cage, kind } = d.a
  assert.equal(d.mark, markOf(what)); assert.equal(cage.length, 3 * d.ends.at(-1)); assert.equal(kind.length, d.ends.at(-1))
  // The underwear is cloth only inside its hem: more than 12 mm inside it a corner lies on the cloth.
  let most = 0, many = 0; for (let i = 0; i < points.length; i += 12) { const p = [0, 1, 2].map((k) => points[i + k]); if (what === 'underwear' && inHem(p) < 12) continue; many++; most = Math.max(most, Math.abs(readBricks(d.bodies[0], p.map((v) => v / 1000)))) }
  assert.ok(many > 300, many + ' corners')
  assert.ok(most < 0.004, 'a corner is ' + most + ' m from the surface')
})
test('the suit goes with the bones, and a larger person has a larger box', () => {
  const a = poseSuit(bones(rest)), b = poseSuit(bones([1, 0, 0, 2, 0, 1, 0, 0, 0, 0, 1, 0])), c = poseSuit(bones([1.1, 0, 0, 0, 0, 1.1, 0, 0, 0, 0, 1.1, 0]))
  assert.ok(Math.abs(b[0] - a[0] - 2) < 1e-4 && Math.abs(b[5] - a[5]) < 1e-5); assert.ok(Math.abs(c[5] - 1.1 * a[5]) < 1e-4 && Math.abs(c[3] - 1.1) < 1e-6)
})
test('skin and underwear of one picture share the work of the pose, with their own parts and the breath of now', () => {
  const M = bones([1, 0, 0, 2, 0, 1, 0, 0, 0, 0, 1, 0]), share = posing(), a = { top: true, legs: false, feet: false, under: { legs: true } }, b = { top: true, legs: true, feet: true }
  for (const [need, air] of [[a, 0.2], [b, 0.3], [a, 0]]) assert.deepEqual(share(M, new Float32Array(4 * COUNT), need, air), poseSuit(M, undefined, need, air))
  M[7] = 0.1; assert.deepEqual(share(M, new Float32Array(4 * COUNT), b, 0), poseSuit(M, undefined, b)); assert.notDeepEqual(share(M, new Float32Array(4 * COUNT), b, 0), poseSuit(bones(rest), undefined, b))
})
test('in a quiet breath the skin gains the air that goes in, about 0.5 l, and neck, arms and hips stay', async () => {
  const { points, cage } = (await readHeadSdf(readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url)))).a, at = (i, k = 0) => [0, 1, 2].map((q) => points[12 * i + k + q])
  let litres = 0; for (let t = 0; t < cage.length; t += 3) {
    const c = [0, 1, 2].map((k) => cage[t + k]), [p, q, r] = c.map((i) => at(i)), way = c.map((i) => breathWay(at(i), points[12 * i + 3])), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], out = at(c[0], 4)
    litres += (Math.sign(n[0] * out[0] + n[1] * out[1] + n[2] * out[2]) * [0, 1, 2].reduce((s, k) => s + (n[k] * (way[0][k] + way[1][k] + way[2][k])) / 6, 0) * BREATH.QUIET) / 1e6
  }
  assert.ok(litres > 0.4 && litres < 0.6, litres + ' l')
  for (let i = 0; i < points.length / 12; i++) { const p = at(i), way = Math.hypot(...breathWay(p, points[12 * i + 3])) * BREATH.QUIET; assert.ok(way < 8, way + ' mm at ' + p); if (p[1] + 0.32 * p[0] > 1432 || points[12 * i + 3] === 1 || p[1] < 945) assert.ok(way < 0.1, way + ' mm at ' + p) }
  assert.ok(breathWay([115, 1060, 0])[0] * BREATH.QUIET < 6, 'room under the clothes at the navel')
})
test('the shaders have no hole, and a garment that is there hides the body', () => {
  for (const t of [suitWGSL(''), suitShadowWGSL(''), cornersWGSL]) assert.doesNotMatch(t, /undefined|NaN|\[object/)
  assert.match(suitWGSL(''), /\(worn&&[^;]*\{ discard;/); // under a part-clear garment both go back, and the underwear stays 3 to 4 mm before the skin, as without a garment
  const back = (kind) => +/,(\.\d+),K\[over\]\[0\]\.x>0\.\|\|/.exec(suitWGSL('', 2, kind, [0.5, 0.3, 0.2]))[1]; assert.equal(back('skin'), 0.03); assert.ok(back('underwear') <= 0.027 && back('underwear') > 0.02)
})
test('with the shoes on, the points of the leg just above the shoe line go with the legs', () => {
  const line = cornersWGSL.match(/select\(6u,4u,p\.rest\.y<([\d.]+)\),p\.rest\.y<([\d.]+)\)/)
  assert.ok(line && +line[2] - +line[1] === 30, 'the band above the shoe line belongs to the legs and to the feet')
})
test('the plane of the slice goes with the pelvis, and the side of the viewer is away', () => {
  const M = [1, 0, 0, 3, 0, 1, 0, 0, 0, 0, 1, 0], near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, a + ' and ' + b))
  near(planeOf({ axis: 'side', at: 0.5 }, M, [3, 1, 4]), [0, 0, 1, 0]); near(planeOf({ axis: 'side', at: 0.5 }, M, [3, 1, -4]), [0, 0, -1, 0])
  near(planeOf({ axis: 'front', at: 1 }, M, [9, 1, 0]), [1, 0, 0, 3.15]); near(planeOf({ axis: 'height', at: 0 }, M, [0, 2, 0]), [0, 1, 0, 0.02])
})
test('in an empty brick a ray may step one cell, but not the band', async () => {
  // The outer corners of the cage in empty bricks: how far is the surface, straight in? Rays: scripts/sdf-body/march-check.mjs.
  const { a, bodies: [b] } = await readHeadSdf(readFileSync(new URL('../scripts/sdf-body/ana-suit.bin', import.meta.url))), mm = 1000 * b.h, band = 1000 * b.band, deep = []
  for (let i = 0; i < a.thick.length / 2; i++) { const at = (off) => readBricks(b, [0, 1, 2].map((k) => (a.points[12 * i + k] + a.points[12 * i + 4 + k] * off) / 1000)), out = a.thick[2 * i]; if (at(out) < 0.999 * b.band) continue; let way = 0; while (way < 40 && at(out - way) > 0) way += 0.25; deep.push(way) }
  assert.ok(Math.min(...deep) >= mm, 'the surface is at least a cell away: ' + Math.min(...deep)); assert.ok(deep.some((v) => v < band), 'and nearer than the band')
  const code = suitWGSL(''); assert.equal(code.match(/for\(var s=0u;s<28u;s\+\+\)\{ let was=t;/g).length, code.match(/t\+=select\(max\(d,\.03\),B\.lo\.w\*1000\.,d\+lift>=999\.\*B\.more\.x\)\/fast;/g).length)
})
test('the picture of the leg has no hole of single samples', async () => {
  // The skin, which the app draws (the suit is only for the bake tools). The whole legs from one side; other sides: scripts/sdf-body/picture-check.mjs. A few single samples (a quarter of a pixel) stay at the edge between two prisms, and their number changes with each cage: 0 to 8 in a view of this size (docs/people-body/garments.md, "Faults").
  const part = { kind: 'skin' }, [before, now] = [await picture({ rule: 'before', ...part }), await picture({ rule: 'now', ...part })]
  assert.ok(before.empty + before.behind > 10, 'the old rules have holes here, so this test can fail: ' + JSON.stringify(before)); assert.ok(now.pixels < now.hits / 25000 && now.pixels < before.pixels / 5, JSON.stringify(now) + ' before ' + JSON.stringify(before)); assert.ok(now.hits < 1.25 * before.hits, now.hits + ' hits, before ' + before.hits)
  for (const kind of KINDS) assert.match(suitWGSL('', 2, kind, [0.6, 0.4, 0.3]), /covers==15u/); assert.match(fatWGSL(''), /covers==15u/)
  const code = suitWGSL(''); assert.match(code, /inner=i\.tet%3u==0u;/); assert.match(code, /let deep=max\(\.1,select\(3\.,1\.,covers==15u\)\*px\*1000\.\);/); assert.match(code, /\|\|d>-deep;/); assert.match(code, /if\(d<1\.3\*\(end-was\)\*fast\)/); for (const c of [code, fatWGSL('')]) assert.match(c, /if\(!hit&&d>=\.05&&t<end\)/, 'a ray that used up its steps reads the end of the prism'); assert.match(code, /@interpolate\(perspective,centroid\) p:/); assert.equal(SAMPLES, 4, 'covers==15u is a whole pixel')
})
test('the search of the skin without the far side of the body shows the same surface', async () => {
  for (const from of [[-0.8, 0.05, 0], [0.5, 0.3, 0.6]]) {
    const [all, near] = [await picture({ from, kind: 'skin', depths: true, size: [260, 320] }), await picture({ from, kind: 'skin', depths: true, cull: true, size: [260, 320] })]; let other = 0, seen = 0
    all.far.forEach((z, i) => { if (z < Infinity) { seen++; other += Math.abs(z - near.far[i]) > 1e-3 || near.far[i] === Infinity } }); assert.ok(near.marches < 0.8 * all.marches, near.marches + ' of ' + all.marches); assert.equal(other, 0, other + ' of ' + seen)
  }
})
test('the slice shows the stored distance of the suit, not the distance functions of the body', () => {
  const t = suitWGSL(''), cut = t.slice(t.indexOf('// The slice:'), t.indexOf('let bary=b0+db*t')); assert.match(cut, /d=formAt\(p0\+dp\*t\)/); assert.match(t, /fn formAt\(q:vec3f\)->f32\{ return bricksAt\(suit\.bricks/); assert.doesNotMatch(t, /fn body\(/)
})
test('her skin is whole under every garment: neck, trunk, hips, legs, toes and both forearms', async () => {
  const d = (await readHeadSdf(readFileSync(new URL('../public/characters/ana-skin.bin', import.meta.url)))).bodies[0], at = (x, y, z) => readBricks(d, [x / 1000, y / 1000, z / 1000])
  for (const [name, inside, out] of [['neck', [-10, 1440, 0], [120, 1440, 0]], ['chest', [0, 1250, 60], [250, 1250, 60]], ['waist', [0, 1110, 0], [0, 1110, 190]], ['hips', [0, 930, 60], [0, 930, 260]], ['knee', [-6, 509, 86], [120, 509, 86]], ['foot', [60, 30, 85], [60, 150, 85]], ['forearm', [-20, 960, 231], [60, 960, 231]]])
    for (const side of [1, -1]) { const a = [...inside], b = [...out]; a[2] *= side; b[2] *= side; assert.ok(at(...a) < 0, name + ' is there'); assert.ok(at(...b) > 0, name + ' ends') }
})
test('each stored form has its own layer: the skin hides under whole underwear, the underwear is only cloth', () => {
  for (const what of KINDS) for (const t of [suitWGSL('', 2, what, [0.5, 0.3, 0.2]), suitShadowWGSL('', what)]) assert.doesNotMatch(t, /undefined|NaN|\[object/, what)
  assert.match(suitWGSL('', 2, 'skin', [0.5, 0.3, 0.2]), /covered\(rest\)>4\./); assert.match(suitWGSL('', 2, 'underwear'), /\|\|covered\(rest\)<=0\./)
  assert.doesNotMatch(suitShadowWGSL('', 'skin'), /there\(K\[\d+\]\[0\]\.x,at/, 'the shadow of the whole body does not depend on one layer')
  assert.equal(PARTS.of('leg', 300, 330, 'underwear'), -1); assert.equal(PARTS.of('leg', 300, 330, 'skin'), 2)
})
test('the fat goes from the skin to the first muscle, never far into one', async () => {
  const open = (f) => readFileSync(new URL('../public/characters/' + f, import.meta.url)), { a } = await readHeadSdf(open('ana-skin.bin')), n = a.points.length / 12, flesh = fleshOf(open('ana-body-muscles.bin'))
  assert.equal(a.fat.length, n, 'one thickness for each point of the cage: run scripts/sdf-body/fat.mjs'); assert.match(readFileSync(new URL('../scripts/sdf-body/fat.mjs', import.meta.url), 'utf8'), RegExp(`STEP = 0\\.2, SKIN = ${SKIN},`))
  const part = (f) => { const l = []; for (let i = 0; i < n; i++) if (f(...a.points.subarray(12 * i, 12 * i + 3), a.points[12 * i + 4])) l.push(a.fat[i] * 0.2 - SKIN); return l.sort((x, y) => x - y)[l.length >> 1] }
  const calf = part((x, y, z, front) => y > 200 && y < 400 && front < 0), belly = part((x, y, z, front) => y > 1000 && y < 1150 && front > 0.5 && Math.abs(z) < 90); assert.ok(calf > 2 && calf < 9, 'calf ' + calf); assert.ok(belly > calf && belly < 25, 'belly ' + belly)
  let deep = 0, all = 0; for (let i = 0; i < n; i += 5) { const p = [0, 1, 2].map((k) => (a.points[12 * i + k] - a.points[12 * i + 4 + k] * a.fat[i] * 0.2) / 1000), d = flesh([p[0], p[1], Math.abs(p[2])]); all++; if (d !== null && d < -0.002) deep++ }
  assert.ok(deep / all < 0.05, `${deep} of ${all} points of the inner side are more than 2 mm in a muscle`)
})
test('a plane through the fat shows its thickness, and the garment goes away only where skin and fat are both cut away', () => {
  const t = fatWGSL(''); assert.doesNotMatch(t, /undefined|NaN|\[object/); assert.match(t, /side==0u&&\(\(worn/, 'a cut side stays below a garment'); assert.match(suitWGSL('', 2, 'underwear'), /\|\|bared\(rest\)\|\|\(worn[^{]*\{ discard;/)
  assert.match(t, /return \(K\[\d+u\]\[0\]\.x>0\.\|\|K\[\d+u\]\[0\]\.x>0\.\)&&!stays\(\d+u,p\)&&!stays\(\d+u,p\)/)
})
