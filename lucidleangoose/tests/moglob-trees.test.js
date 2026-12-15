import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { meshSDF } from '../src/engine/sdf-mesh.js'
import { FORMS, LEVELS, bakeForm } from '../src/worlds/nature-forms.js'
import { NAMED_GREENS, PLANTING, inGreen, parseGreens, placeTrees, ringArea } from '../src/worlds/moglob-greens.js'
import { FAR_KEEP, chunkTrees, createTreeLayer, levelRanges, selectTrees, thinHash, treeOptions } from '../src/worlds/moglob-trees.js'
import { vertexBudget } from '../src/engine/vertex-budget.js'

const doc = JSON.parse(readFileSync(new URL('../public/moglob/greens.json', import.meta.url)))

test('Surface nets bake a closed, outward-facing sphere within a tenth of a cell', () => {
  const m = meshSDF((x, y, z) => Math.hypot(x, y, z) - 1, [-1.3, -1.3, -1.3, 1.3, 1.3, 1.3], 16)
  const P = m.positions,
    I = m.indices
  const vertices = P.length / 3,
    faces = I.length / 3
  // Closed genus-0 triangle mesh: F = 2V - 4.
  assert.equal(faces, 2 * vertices - 4)
  for (let i = 0; i < P.length; i += 3) assert.ok(Math.abs(Math.hypot(P[i], P[i + 1], P[i + 2]) - 1) < 0.1 * m.cell)
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]])
    const u = b.map((v, k) => v - a[k]),
      w = c.map((v, k) => v - a[k])
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
    assert.ok(n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]) > 0)
  }
  // Normals are unit and point out.
  for (let i = 0; i < P.length; i += 3)
    assert.ok(m.normals[i] * P[i] + m.normals[i + 1] * P[i + 1] + m.normals[i + 2] * P[i + 2] > 0.9)
})

test('Every tree form bakes at every level, coarser levels have fewer vertices and still reach the crown', () => {
  for (const form of FORMS) {
    const counts = LEVELS.map((_, l) => {
      const b = bakeForm(form, l)
      let top = -Infinity,
        bottom = Infinity
      for (let i = 1; i < b.positions.length; i += 3) {
        top = Math.max(top, b.positions[i])
        bottom = Math.min(bottom, b.positions[i])
      }
      // The form stands on the ground (the far proxy is the crown only) and
      // reaches near its nominal height.
      if (!LEVELS[l].proxy) assert.ok(bottom < 1.1, form.name + ' L' + l + ' bottom ' + bottom)
      assert.ok(top > form.height * 0.8, form.name + ' L' + l + ' top ' + top)
      for (const c of b.colors) assert.ok(c >= 0 && c <= 1.2)
      return b.positions.length / 3
    })
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2] && counts[2] >= counts[3], form.name + ' ' + counts)
    assert.ok(counts[2] <= 120, form.name + ' coarse level ' + counts[2])
    assert.equal(counts[3], 26)
  }
})

test('Greens: only the five OSM kinds, with the first places present', () => {
  assert.equal(doc.format, 'moglob-greens-1')
  assert.deepEqual(doc.kinds, Object.keys(PLANTING))
  assert.match(doc.credit, /OpenStreetMap contributors/)
  assert.equal(doc.source.licence, 'ODbL 1.0')
  const greens = parseGreens(doc)
  for (const g of greens) assert.ok(PLANTING[g.kind], g.kind)
  const area = (id) => ringArea(greens.find((g) => g.id === id).ring) / 1e4
  // Greenwich Park is about 74 ha (Royal Parks), all in the model box.
  assert.ok(Math.abs(area(NAMED_GREENS['Greenwich Park']) - 74.8) < 1)
  assert.ok(area(NAMED_GREENS['Mudchute Park']) > 5)
  assert.ok(area(NAMED_GREENS['Island Gardens']) > 0.8)
})

test('Placement from polygons: inside, deterministic, densest in woods, open lawns in parks', () => {
  const square = (x0, z0, s) => [x0, z0, x0 + s, z0, x0 + s, z0 + s, x0, z0 + s].map((v) => v * 10)
  const mini = {
    kinds: Object.keys(PLANTING),
    greens: [
      [0, 'w1', square(0, 0, 200)], // wood 4 ha
      [3, 'w2', square(400, 0, 200)], // park 4 ha
      [3, 'w3', square(-100, -100, 400)], // park round the wood: the wood wins there
      [2, 'w4', square(800, 0, 100), [square(830, 30, 40)]], // scrub with a hole
    ],
  }
  const greens = parseGreens(mini)
  const a = placeTrees(greens),
    b = placeTrees(greens)
  assert.deepEqual(a, b)
  const per = (id) => [...a.green].filter((n) => greens[n].id === id).length
  for (let i = 0; i < a.count; i++) assert.ok(inGreen(greens[a.green[i]], a.x[i], a.z[i]))
  // A 6.5 m lattice kept at 0.9 gives about 850 trees on 4 ha.
  assert.ok(per('w1') > 700 && per('w1') < 1000, 'wood ' + per('w1'))
  // A park keeps groves and edge belts on a 13 m lattice: well under the 237 lattice points.
  assert.ok(per('w2') > 40 && per('w2') < 200, 'park ' + per('w2'))
  // No park tree inside the wood.
  for (let i = 0; i < a.count; i++)
    if (greens[a.green[i]].id === 'w3') assert.ok(!inGreen(greens[0], a.x[i], a.z[i]))
  // Nothing in the scrub's hole.
  for (let i = 0; i < a.count; i++)
    if (greens[a.green[i]].id === 'w4') assert.ok(!(a.x[i] > 830 && a.x[i] < 870 && a.z[i] > 30 && a.z[i] < 70))
  // Forms follow the kind.
  for (let i = 0; i < a.count; i++)
    if (greens[a.green[i]].kind === 'natural=scrub') assert.match(FORMS[a.form[i]].name, /shrub/)
})

test('Placement on the real data: Greenwich Park, Mudchute and Island Gardens have trees', () => {
  const greens = parseGreens(doc)
  const trees = placeTrees(greens)
  assert.ok(trees.count > 20_000 && trees.count < 40_000, 'trees ' + trees.count)
  const count = (id) => [...trees.green].filter((n) => greens[n].id === id).length
  assert.ok(count(NAMED_GREENS['Greenwich Park']) > 800)
  assert.ok(count(NAMED_GREENS['Mudchute Park']) > 100)
  assert.ok(count(NAMED_GREENS['Island Gardens']) > 10)
})

// A row of trees along x, one form, for the selection tests.
function row(n, step = 10) {
  return {
    count: n,
    x: Float64Array.from({ length: n }, (_, i) => i * step),
    z: new Float64Array(n),
    form: new Uint8Array(n),
    height: new Float32Array(n).fill(12),
    yaw: new Float32Array(n),
    tone: new Float32Array(n),
    green: new Uint32Array(n),
  }
}
const verts = [[1000, 200, 50, 20]]

test('LOD selection: the level follows the distance, nearest first', () => {
  const trees = row(300)
  const ranges = levelRanges('lod', 2400)
  assert.deepEqual(ranges, [40, 140, 600, 2400])
  const pick = selectTrees(trees, verts, [0, 2, 0], { ranges, cap: Infinity })
  const [l0, l1, l2, l3] = pick.lists[0]
  assert.deepEqual(l0, [0, 1, 2, 3]) // 0..30 m (eye 2 m up: 40 m is 40.05 m away)
  assert.equal(l1.length, 10) // 40..130 m
  assert.equal(l2.length, 46) // 140..590 m
  assert.equal(l3.length, 240 - 60) // to 2,400 m: trees 60..239
  assert.equal(pick.vertices, 4 * 1000 + 10 * 200 + 46 * 50 + 180 * 20)
  // Styles: blob draws the coarsest level only, fine the nearest only.
  const blob = selectTrees(trees, verts, [0, 2, 0], { ranges: levelRanges('blob', 2400), cap: Infinity })
  assert.equal(blob.lists[0][3].length, 240)
  const fine = selectTrees(trees, verts, [0, 2, 0], { ranges: levelRanges('fine', 2400), cap: Infinity })
  assert.equal(fine.lists[0][0].length, 240)
  // Past the far range: no tree.
  const short = selectTrees(trees, verts, [0, 2, 0], { ranges: levelRanges('lod', 500), cap: Infinity })
  assert.equal(short.instances, 50) // 0..490 m; 500 m is 500.004 m from an eye 2 m up
  // Chunks give the same answer.
  const chunked = selectTrees(trees, verts, [0, 2, 0], { ranges, cap: Infinity, chunks: chunkTrees(trees) })
  assert.deepEqual(chunked.lists, pick.lists)
})

test('Far thinning keeps about 40 % of far proxies and none of the near trees', () => {
  const trees = row(300)
  const ranges = levelRanges('lod', 2400)
  const all = selectTrees(trees, verts, [0, 2, 0], { ranges, cap: Infinity })
  const thin = selectTrees(trees, verts, [0, 2, 0], { ranges, cap: Infinity, thin: true })
  assert.deepEqual(thin.lists[0].slice(0, 3), all.lists[0].slice(0, 3))
  const kept = thin.lists[0][3].length / all.lists[0][3].length
  assert.ok(Math.abs(kept - FAR_KEEP) < 0.1, 'kept ' + kept)
  for (const i of thin.lists[0][3]) assert.ok(thinHash(i) < FAR_KEEP)
})

test('Budget: the cap demotes far trees first, then drops; never over the cap', () => {
  const trees = row(300)
  const ranges = levelRanges('lod', 2400)
  for (const cap of [0, 49, 50, 5000, 12_000, 20_000, 40_000]) {
    const pick = selectTrees(trees, verts, [0, 2, 0], { ranges, cap })
    assert.ok(pick.vertices <= cap, cap + ': ' + pick.vertices)
    // The nearest trees keep the finest level the cap allows.
    if (pick.lists[0][0].length) assert.equal(pick.lists[0][0][0], 0)
  }
  const tight = selectTrees(trees, verts, [0, 2, 0], { ranges, cap: 9_000 })
  assert.ok(tight.demoted > 0 || tight.dropped > 0)
  // Drawn trees are the nearest ones: every dropped tree is farther than every drawn one.
  const drawn = tight.lists[0].flat()
  assert.equal(Math.max(...drawn), drawn.length - 1)
  // Instance cap.
  assert.equal(selectTrees(trees, verts, [0, 2, 0], { ranges, cap: Infinity, maxInstances: 40 }).instances, 40)
  // Frustum test: only trees ahead (x > 0) past 30 m.
  const ahead = selectTrees(row(300, -10), verts, [0, 2, 0], { ranges, cap: Infinity, visible: (x) => x > 0 })
  assert.equal(ahead.instances, 4) // 0, -10, -20, -30 m are near enough to keep
})

test('The layer reports to the shared vertex budget and stays inside its share', () => {
  const greens = parseGreens(doc)
  const trees = placeTrees(greens, { only: (g) => g.id === NAMED_GREENS['Greenwich Park'] })
  const budget = vertexBudget(1_000_000)
  budget.pool('cells').set(700_000)
  const layer = createTreeLayer({ trees, groundAt: () => 30, budget, options: treeOptions('#moglob') })
  // Eye in Greenwich Park, at head height over the ground.
  const cx = trees.x.reduce((a, b) => a + b) / trees.count,
    cz = trees.z.reduce((a, b) => a + b) / trees.count
  assert.ok(layer.update([cx, 32, cz]))
  const s = layer.stats()
  assert.ok(s.instances > 500, 'instances ' + s.instances)
  // Share 0.12 of 1,000,000, and the total stays under 0.95 of the cap.
  assert.ok(s.vertices <= 120_000)
  assert.equal(budget.report().trees, s.vertices)
  assert.ok(budget.total() <= 950_000)
  assert.ok(s.draws <= FORMS.length * LEVELS.length)
  // Other pools grow: the trees give way at the next update, down to their
  // reserve (half the share).
  budget.pool('cells').set(850_000)
  layer.update([cx + 0.1, 32, cz])
  assert.ok(budget.total() <= 950_000, 'total ' + budget.total())
  budget.pool('cells').set(1_000_000)
  layer.update([cx + 0.2, 32, cz])
  assert.ok(layer.stats().vertices <= 60_000 && layer.stats().vertices > 55_000, 'reserve ' + layer.stats().vertices)
  // Trees stand on groundAt (less the 0.15 m sink).
  const mesh = layer.root.children.find((m) => m.count > 0)
  assert.ok(Math.abs(mesh.instanceMatrix.array[13] - 29.85) < 1e-4)
  // From 1.5 km away the default style merges far chunks: a few draws, no instances there.
  budget.pool('cells').set(0)
  // At most six chunks are built an update; the rest follow on the next ones.
  for (let i = 0; i < 10; i++) layer.update([cx - 1500, 60, cz])
  const far = layer.stats()
  // Far thinning keeps about 40 % of the far trees (FAR_KEEP).
  assert.ok(far.merged > 0 && far.mergedTrees > 300, JSON.stringify(far))
  assert.equal(far.instances, 0)
  assert.equal(budget.report().trees, far.vertices)
  const chunk = layer.root.children.find((m) => !m.isInstancedMesh && m.visible)
  const pos = chunk.geometry.attributes.position
  let low = Infinity
  for (let i = 0; i < pos.count; i++) low = Math.min(low, pos.getY(i))
  assert.ok(low > 29.85 && low < 40, 'far crowns stand over the ground: ' + low)
  // The instanced style draws the same far trees as instances.
  const inst = createTreeLayer({ trees, groundAt: () => 30, budget: vertexBudget(1_000_000), options: treeOptions('#moglob', false, { style: 'instanced' }) })
  inst.update([cx - 1500, 60, cz])
  // (Chunks are taken whole by their nearest edge, trees one by one: within 10 %.)
  assert.equal(inst.stats().merged, 0)
  assert.equal(inst.stats().levels[3], inst.stats().instances)
  assert.ok(Math.abs(inst.stats().instances / far.mergedTrees - 1) < 0.1)
  assert.ok(Math.abs(inst.stats().vertices / far.vertices - 1) < 0.1)
  inst.dispose()
  // ?trees=0 and the style options.
  assert.equal(treeOptions('#moglob?trees=0').on, false)
  assert.equal(treeOptions('#moglob', false, { style: 'blob' }).style, 'blob')
  assert.equal(treeOptions('#moglob', false, { style: 'nonsense' }).style, 'lod')
  // ?treestyle was a look flag: removed on 2026-12-15 (the URL no longer picks a style)
  assert.equal(treeOptions('#moglob?treestyle=blob').style, 'lod')
  layer.dispose()
  assert.equal(budget.report().trees, 0)
})
