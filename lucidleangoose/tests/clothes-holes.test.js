// No hole in the shirt of Ana, in the recorded poses: node --test tests/clothes-holes.test.js. The counts: scripts/garments/holes.mjs. Record: docs/people-body/garments.md, "Two holes at the left shoulder".
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plain, rest, root, who } from '../scripts/garments/figure-node.mjs'
import { count, covered, neckMesh, posed, recorded, seams, upper, widest } from '../scripts/garments/holes.mjs'

const { clothesMesh } = await import(new URL('src/engine/ana/clothes-mesh.js', root)), { oldHead } = await import(new URL('docs/studies/faces/shirt.js?v=4', root)), mesh = await clothesMesh(who, await rest()), a = mesh.userData, index = mesh.geometry.index.array
const triangles = (list) => Array.from({ length: list.length / 3 }, (_, t) => [...list.slice(3 * t, 3 * t + 3)]), name = (t) => [...t].sort((x, y) => x - y).join()
/** Six triangles at the back of the left shoulder. The app took them for old hair until December 2026. */
const LOST = ['4472,4473,4475', '4473,4475,4476', '4581,4585,4586', '4585,4586,4587', '4471,4585,4587', '4471,4472,4587']

test('no cloth of the shirt is missing above the belt', () => {
  const lines = upper(a, index), all = new Set(triangles(index).map(name)); assert.deepEqual(LOST.filter((t) => !all.has(t)), [])
  assert.equal(lines.length, 2, 'the neck, and one small triangle at the edge of the neck opening'); assert.ok(lines[0].long > 0.9 && lines[0].low > 1.4, 'the neck'); assert.ok(lines[1].edges === 3 && lines[1].long < 0.05)
  // the count sees the old fault
  const old = triangles(index).filter((t) => !LOST.includes(name(t))).flat(), found = upper(a, old); assert.equal(found.length, 3); assert.ok(found[1].edges === 10 && found[1].low > 1.37 && found[1].high < 1.41)
})
test('hair and cloth are told apart before the fit, and head.js takes nothing more from the stored mesh', async () => {
  const b = (await plain()).userData, old = oldHead(b, who), l = new Map(a.lists.flatMap(([k, t]) => triangles(t).map((q) => [name(q), k]))); assert.equal(a.headless, true)
  for (const [q, k] of l) { const t = q.split(',').map(Number); if (t.every((i) => i < b.n)) assert.ok(!old(k, t), 'an old head triangle in the file: ' + q) }
  const text = readFileSync(new URL('docs/studies/faces/head.js', root), 'utf8'); assert.equal(text.split('!a.headless').length - 1, 3, 'the head, the hair, and the fit of the hair')
})
test('the shirt stays whole in falls, dance, a forward reach and with the arms up', { timeout: 110000 }, async () => {
  const poses = await recorded(), kept = Object.fromEntries(Object.entries(poses).map(([n, all]) => [n, all.length > 5 ? [all.at(-1), all[all.length >> 1]] : all])), r = count(a, index, kept); assert.ok(r.places > 1000 && r.covered > 400 && r.through === 0)
  // these points are at the rim of the collar when the neck leans; in the dance they were 5 with the old collar too
  for (const [n, q] of Object.entries(r.poses)) { assert.ok(q.seam < 2e-4, `${n}: a seam opens ${(1000 * q.seam).toFixed(1)} mm`); assert.ok(q.bare <= (n === 'dance' ? 5 : 4), `${n}: ${q.bare} neck points lose their cloth`); assert.equal(q.through, 0, n + ': the neck comes through the collar') }
  // the counts see a fault: the front points of the collar go with the head again, and a neck that is 15 mm thicker
  const M = poses['fall to the right side'].at(-1), wt = a.wt.slice(), bone = a.bone.slice(), list = seams(a, index), tip = list.find((l) => a.pos[3 * l[0] + 1] > 1.52 && l.some((i) => i >= a.sewn) && l.some((i) => i < a.sewn)); assert.ok(tip, 'a seam at the front point of the collar')
  a.wt.fill(0, 6 * tip[0], 6 * tip[0] + 6); a.wt[6 * tip[0]] = 1; a.bone[6 * tip[0]] = 16; assert.ok(widest(list, posed(a, M))[0] > 0.02); a.wt.set(wt); a.bone.set(bone)
  const neck = neckMesh(), thick = { ...neck, pos: Float32Array.from(neck.pos, (v, i) => v + 0.015 * neck.nor[i]) }; assert.ok(covered(thick, a, index, posed(a, M), M).filter((v) => v & 2).length > 10)
})
