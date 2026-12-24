// The old apple trees of the orchard: growth (src/engine/apple-tree.js) and geometry (src/worlds/orchard-trees.js). Run: node --test tests/apple-tree.test.js
import assert from 'node:assert/strict'
import test from 'node:test'
import { PERSON, PLACES, growAppleTree, inSpace, leavesOf, relight } from '../src/engine/apple-tree.js'
import { APPLE, BARK, CORNER, LEAF, MOST_FRUIT, STALK, VIEW, nearValues, orchardTrees, plain, windOf } from '../src/worlds/orchard-trees.js'

const spaces = [PERSON[0], ...VIEW], AT = [1.75, 0, -1.35], own = (seed) => growAppleTree({ seed, at: AT, wishes: PLACES, spaces })
const LIST = [[1.8, -1.37, true, true], [-1.73, -3.94, true, false], [-5.67, -5.92, true, false], [-9.39, -8.47, false, false], [-13.45, -10.65, false, false], [-17.7, -13.28, false, false], [-22.91, -16.26, false, false], [-2.18, 2.31, true, true], [-5.81, -0.19, true, false], [-9.79, -2.32, false, false], [-13.59, -4.92, false, false], [-17.87, -7.11, false, false], [-22.98, -10.26, false, false], [2.12, -7.11, false, false], [-1.63, -9.8, false, false], [-5.84, -11.72, false, false], [-10.11, -14.71, false, false], [-16.06, -18.01, false, false], [-6.71, 5.44, false, false], [-10.46, 2.75, false, false], [-14.85, 0.73, false, false], [-19.46, -2.47, false, false], [-25.58, -5.87, false, false], [-1.37, -15.34, false, false], [-7.64, -18.48, false, false], [-15.23, 6.08, false, false], [-22.31, 2.34, false, false]]
const trees = [1, 2, 3, 4, 5, 6].map(own), orchard = orchardTrees(LIST)

test('the same seed gives the same tree, another seed gives another tree', () => {
  const again = own(1)
  assert.deepEqual(again.wood.x, trees[0].wood.x); assert.deepEqual(again.wood.radius, trees[0].wood.radius)
  assert.deepEqual(again.apples.map((a) => a.centre), trees[0].apples.map((a) => a.centre)); assert.deepEqual(leavesOf(again)[500], leavesOf(trees[0])[500])
  assert.notEqual(trees[0].wood.count, trees[1].wood.count)
})
test('the parent comes first and the wood never gets thicker outward', () => {
  for (const { wood } of trees) for (let i = 1; i < wood.count; i++) { assert.ok(wood.parent[i] < i && wood.parent[i] >= 0); assert.ok(wood.radius[i] <= wood.radius[wood.parent[i]] * 1.0001, `node ${i}`) }
})
test('an old orchard tree: short trunk, wide low crown, thick limbs that arch', () => {
  for (const { wood, stem, at } of trees) {
    let top = 0, wide = 0, down = 0, outer = 0
    for (let i = 1; i < wood.count; i++) { top = Math.max(top, wood.y[i]); const d = Math.hypot(wood.x[i] - at[0], wood.z[i] - at[2]); wide = Math.max(wide, d); if (d > 1.5 && wood.age[i] > 1 && wood.radius[i] > 0.005) { outer++; if (wood.y[i] < wood.y[wood.parent[i]]) down++ } }
    assert.ok(stem >= 0.7 && stem <= 1.5); assert.ok(top > 2.6 && top < 6, `top ${top}`); assert.ok(wide > 2 && wide < 3.8, `crown ${wide}`); assert.ok(wood.radius[1] > 0.075 && wood.radius[1] < 0.22, `trunk ${wood.radius[1]}`)
    assert.ok(down / outer > 0.25, `${down} of ${outer} pieces of the outer boughs go down`)
  }
})
test('each wished apple hangs at its place, on wood, with a stalk of 20 to 30 mm', () => {
  for (const tree of trees) {
    const held = tree.apples.filter((a) => a.wish >= 0); assert.equal(held.length, PLACES.length)
    for (const a of held) {
      assert.ok(!a.missed, `seed ${tree.seed} has no bough for ${a.centre}`); assert.ok(Math.hypot(...a.centre.map((v, k) => v - PLACES[a.wish].at[k])) < 0.01)
      const { wood } = tree; assert.ok(Math.hypot(wood.x[a.node] - a.at[0], wood.y[a.node] - a.at[1], wood.z[a.node] - a.at[2]) < 0.01); assert.ok(Math.abs(Math.hypot(...a.at.map((v, k) => v - a.centre[k])) - a.r - a.stalk) < 1e-6)
      assert.ok(a.stalk >= 0.02 && a.stalk <= 0.03); assert.ok(a.stiff >= 71 && a.stiff <= 1324); assert.ok(wood.radius[a.rootNode] >= wood.radius[a.node])
    }
  }
})
test('no wood and no leaf where she stands or in front of her face; the trunk is 1.8 m away', () => {
  for (const tree of trees) {
    const { wood } = tree, ends = tree.apples.filter((a) => a.wish >= 0).map((a) => a.at), close = (x, y, z) => ends.some((e) => Math.hypot(e[0] - x, e[1] - y, e[2] - z) < 0.13)
    for (let i = 1; i < wood.count; i++) assert.ok(!inSpace(spaces, wood.x[i], wood.y[i], wood.z[i]) || close(wood.x[i], wood.y[i], wood.z[i]), `seed ${tree.seed} node ${i}: ${[wood.x[i], wood.y[i], wood.z[i]]}`)
    for (const l of leavesOf(tree)) assert.ok(!inSpace(spaces, ...l.at.map((v, k) => v + l.way[k] * l.size * 0.5)) || close(...l.at))
  }
  assert.ok(Math.hypot(LIST[0][0], LIST[0][1]) - trees[0].wood.radius[0] > 1.8)
})
test('no leaf, spur or apple without wood', () => {
  const tree = trees[2], { wood } = tree, on = (p, i, far) => { const j = wood.parent[i], a = [wood.x[j], wood.y[j], wood.z[j]], b = [wood.x[i], wood.y[i], wood.z[i]], u = b.map((v, k) => v - a[k]), l = u.reduce((s, v) => s + v * v, 0) || 1, t = Math.min(1, Math.max(0, u.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / l)); return Math.hypot(...p.map((v, k) => v - a[k] - t * u[k])) < far + wood.radius[i] }
  for (const s of tree.spurs) assert.ok(on(s.at, s.node, 0.002)); for (const l of leavesOf(tree)) assert.ok(on(l.at, l.node, 0.13)); for (const a of tree.apples) assert.ok(on(a.at, a.node, 0.1))
})
test('leaves have the size of apple leaves and turn to the light', () => {
  const all = leavesOf(trees[0]), sizes = all.map((l) => l.size).sort((a, b) => a - b); assert.ok(sizes[0] > 0.025 && sizes.at(-1) < 0.105 && sizes[sizes.length >> 1] > 0.05 && sizes[sizes.length >> 1] < 0.09)
  const light = trees[0].light; assert.ok(all.filter((l) => l.normal.reduce((s, v, k) => s + v * light[k], 0) > 0).length > 0.8 * all.length)
})
test('the budget: 30,000 triangles in the near part, 227,900 in all (the trees before); good corners', () => {
  const { still, near, stats } = orchard; assert.ok(near.triangles <= 30000, `near ${near.triangles}`); assert.ok(still.triangles + near.triangles <= 227900, `all ${still.triangles + near.triangles}`); assert.equal(stats.level.reduce((a, b) => a + b), still.triangles + near.triangles)
  for (const m of [still, near]) {
    assert.ok(m.indices.every((i) => i < m.count)); const p = plain(m); assert.equal(p.vertices.length, 12 * m.count)
    for (let i = 0; i < m.count; i++) { const n = Math.hypot(...p.vertices.subarray(12 * i + 3, 12 * i + 6)); assert.ok(n > 0.9 && n < 1.1, `normal ${n} of ${i}`); assert.ok([BARK, LEAF, APPLE, STALK].includes(p.vertices[12 * i + 9])); assert.ok(p.vertices.subarray(12 * i, 12 * i + 3).every(Number.isFinite)) }
  }
  assert.equal(CORNER.arrayStride, 36); assert.ok(orchard.limbs.length > 100 && orchard.limbs.every((l) => l[3] > 0.01))
})
test('for a scene without the shader of the near part: the wished apples hang still, or only their boughs are there', () => {
  const far = (o) => { const v = plain(o.near).vertices; let m = 0; for (let i = 0; i < v.length; i += 12) if (v[i + 9] === APPLE) m = Math.max(m, Math.hypot(v[i] - 0.5, v[i + 1] - 1.4, v[i + 2] - 0.2)); return m }, two = LIST.slice(0, 1)
  const hung = far(orchardTrees(two, { wished: 'tree' })); assert.ok(hung > 0.1 && hung < 2.5, `${hung}`)
  const bare = orchardTrees(two, { wished: 'none' }), all = orchardTrees(two); assert.ok(bare.near.triangles < all.near.triangles); assert.equal(plain(bare.near).vertices.filter((v, i) => i % 12 === 9 && v === STALK).length, 0)
})
test('no two neighbours are the same form', () => {
  const t = orchard.trees, near = (a, b) => Math.hypot(LIST[a][0] - LIST[b][0], LIST[a][1] - LIST[b][1])
  for (let i = 1; i < t.length; i++) { const next = [...t.keys()].filter((k) => k && k !== i).sort((a, b) => near(i, a) - near(i, b))[0]; assert.ok(t[i].form !== t[next].form || Math.abs(t[i].frame.turn - t[next].frame.turn) > 0.5 || t[i].frame.mirror !== t[next].frame.mirror) }
})
test('wind: nothing tears, and in the near part only the wished limbs move', () => {
  const tree = trees[0], { wood } = tree, all = windOf(tree), still = windOf(tree, true)
  for (let i = 1; i < wood.count; i++) { const p = wood.parent[i]; for (const [m, f] of [['bough', 'a'], ['shoot', 'b']]) { assert.ok(all[m][i] - all[m][p] < 0.12); if (all[m][p] > 0) assert.equal(all[f][i], all[f][p]) } if (!wood.kind[i]) assert.equal(all.bough[i], 0) }
  assert.ok(still.bough.some((v) => v > 0.1)); assert.ok(still.bough.filter((v) => v > 0).length < wood.count / 2)
  const v = nearValues(orchard).at(2.5); orchard.fruit.forEach((f, k) => v.hang(k, [0.02, 0, 0])); assert.ok(orchard.fruit.length <= MOST_FRUIT && v.data.every(Number.isFinite)); assert.ok(Math.hypot(...v.sway(0)) < 0.1)
})
test('a turned form gets the sun in its own frame', () => { const a = relight(trees[1], [1, 0.5, 0]), b = relight(trees[1], [-1, 0.5, 0]); assert.ok(a.wood.sun.some((v, i) => Math.abs(v - b.wood.sun[i]) > 0.3)) })
