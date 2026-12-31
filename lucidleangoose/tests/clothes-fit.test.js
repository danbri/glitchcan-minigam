// The data file of the clothes (public/characters/ana-clothes-fit.bin) belongs to the mesh that figure() makes, its stored normals are those of its triangles, and the boots are light. Record: docs/people-body/garments.md.
import test from 'node:test'
import assert from 'node:assert/strict'
import { dressed, plain } from '../scripts/garments/figure-node.mjs'

const { turnWrong } = await import('../src/engine/ana/clothes-fit.js') // after figure-node.mjs, which sets the addresses of the files
const SHOES = 5, clothes = (p) => p >= 2 && p <= 4, [before, after, hands, handsBefore] = [await plain(), await dressed(), await dressed(true), await plain(true)]
const n = before.userData.n, a = after.userData, index = after.geometry.index.array, first = n, points = Array.from(a.part.subarray(n)).filter((p) => p === SHOES).length / 2
const angle = (u, v) => (Math.acos(Math.min(1, u.reduce((s, x, k) => s + x * v[k], 0) / (Math.hypot(...u) * Math.hypot(...v) || 1))) * 180) / Math.PI
const at = (list, i) => Array.from(list.subarray(3 * i, 3 * i + 3))

/** Normals of the triangles, the same for points at one place and in one part. */
function normals(pos, tri, part) {
  const count = pos.length / 3, seen = new Map(), id = new Uint32Array(count), sum = new Float64Array(3 * count)
  for (let i = 0; i < count; i++) { const k = [0, 1, 2].map((c) => Math.round(pos[3 * i + c] * 2e4)).join() + ',' + part[i]; if (!seen.has(k)) seen.set(k, i); id[i] = seen.get(k) }
  for (let t = 0; t < tri.length; t += 3) {
    const [p, q, r] = [0, 1, 2].map((k) => at(pos, tri[t + k])), u = q.map((v, k) => v - p[k]), v = r.map((x, k) => x - p[k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) sum[3 * id[tri[t + k]] + c] += w[c]
  }
  return (i) => { const v = [0, 1, 2].map((c) => sum[3 * id[i] + c]), l = Math.hypot(...v) || 1; return v.map((x) => x / l) }
}

test('the stored normals are those of the source mesh plus the change of the triangles', () => {
  const tri = before.geometry.index.array, b = before.userData, was = normals(before.userData.pos, tri, b.part), is = normals(a.pos.slice(0, 3 * n), tri, b.part), drawn = new Set(index), stitched = normals(a.pos, index, a.part)
  // The field fit and the adjacent triangle ring are checked separately (tests/wrist.test.js).
  const wrist = (i) => a.part[i] === 1 && Math.abs(at(a.pos, i)[1] - 0.875) < 0.100 && Math.abs(at(a.pos, i)[2]) > 0.15
  // later steps move the collar (collar.js, which turns its normals itself) and the cloth and skin in the cuff (arm-in-sleeve.js, out of sight): tests/collar.test.js
  const later = (i) => { const [x, y, z] = at(before.userData.pos, i); return (y > 1.4 && Math.hypot(x, z) < 0.16) || (Math.abs(z) > 0.14 && y > 0.98 && y < 1.11) }
  let most = 0, moved = 0, far = 0, soft = 0, turned = 0, kept = 0
  for (let i = 0; i < n; i++) {
    if (!drawn.has(i)) continue
    const old = at(before.userData.pos, i), now = at(a.pos, i); if (old.every((v, k) => v === now[k])) continue
    const u = was(i), v = is(i), want = at(before.userData.nor, i).map((x, k) => x + v[k] - u[k]); moved++; far = Math.max(far, ...old.map((x, k) => Math.abs(x - now[k])))
    const e = angle(want, at(a.nor, i)); if (later(i)) kept++; else if (wrist(i)) { soft++; turned = Math.max(turned, angle(stitched(i), at(a.nor, i))) } else if (e > most) most = e
  }
  assert.ok(moved > 12000, moved + ' points moved'); assert.ok(far > 0.02 && far < 0.2, far + ' m'); assert.ok(most < 0.5, most + ' degrees')
  assert.ok(kept < 5500, kept + ' points of the later steps'); assert.ok(soft > 500 && soft < 1500 && turned < 25, `${soft} points at the wrist, differing from stitched faces by up to ${turned} degrees`)
})

test('body 3 with real hands gets the same clothes', () => {
  assert.notDeepEqual(handsBefore.userData.pos, before.userData.pos, 'the hands differ, so this test can fail')
  const h = hands.userData; for (let i = 0; i < a.n; i++) if (clothes(a.part[i]) || i >= n) for (let k = 0; k < 3; k++) { assert.ok(Math.abs(h.pos[3 * i + k] - a.pos[3 * i + k]) < 1e-6); assert.equal(h.nor[3 * i + k], a.nor[3 * i + k]) }
})

test('the boots: about 1,000 triangles each, mirror images, with normals that point out', () => {
  const boots = []; for (let t = 0; t < index.length; t += 3) if (index[t] >= first && index[t] < first + 2 * points) boots.push(Array.from(index.subarray(t, t + 3)))
  assert.ok(boots.length > 1800 && boots.length <= 2200, boots.length + ' triangles'); assert.ok(boots.every((t) => t.every((i) => a.part[i] === SHOES)))
  assert.ok(!index.some((i) => i < first && a.part[i] === SHOES), 'the old shoes are not drawn')
  let out = 0
  for (const [p, q, r] of boots) { const [x, y, z] = [p, q, r].map((i) => at(a.pos, i)), u = y.map((v, k) => v - x[k]), v = z.map((w, k) => w - x[k]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = [0, 1, 2].map((k) => [p, q, r].reduce((s, i) => s + a.nor[3 * i + k], 0)); if (angle(w, m) < 60) out++ }
  assert.ok(out / boots.length > 0.97, out + ' of ' + boots.length)
  for (let i = 0; i < points; i++) for (const list of [a.pos, a.nor]) { const [r, l] = [at(list, first + i), at(list, first + points + i)]; assert.deepEqual(l, [r[0], r[1], r[2] ? -r[2] : l[2]]) }
  const box = (k, f) => f(...Array.from({ length: points }, (_, i) => a.pos[3 * (first + i) + k] * 1000)); assert.ok(Math.abs(box(1, Math.min)) < 0.5, 'the sole is on the floor'); assert.ok(box(0, Math.max) - box(0, Math.min) > 276 && box(0, Math.max) - box(0, Math.min) < 280, 'length, mm')
})

test('each point has its largest weight first, and the weights make one', () => {
  for (let i = 0; i < a.n; i++) { const w = a.wt.subarray(6 * i, 6 * i + 6); for (let k = 1; k < 6; k++) assert.ok(w[k] <= w[k - 1]); assert.ok(Math.abs(w.reduce((s, v) => s + v, 0) - 1) < 1e-4) }
})

test('no triangle of the clothes is wound against all its neighbours', () => {
  // Such a triangle was a dark blue hole in the trousers in a wide step (24887, at the crotch).
  const { pos } = after.userData, source = before.geometry.index.array.slice(), now = index.slice(); assert.ok(turnWrong(source, before.userData.pos) > 0, 'the source mesh has some, so this test can fail')
  const t = Array.from({ length: now.length / 3 }, (_, i) => 3 * i).find((i) => [[61, 818, 9], [87, 843, 17], [75, 839, 20]].every((p) => [0, 1, 2].some((k) => p.every((v, c) => Math.abs(1000 * pos[3 * now[i + k] + c] - v) < 1)))); assert.ok(t >= 0)
  const [p, q, r] = [0, 1, 2].map((k) => at(pos, now[t + k])), u = q.map((v, k) => v - p[k]), v = r.map((x, k) => x - p[k]), way = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; assert.ok(way[2] < 0, 'the inner side of the left thigh looks to the right leg')
  assert.equal(turnWrong(now, pos), 0)
})
