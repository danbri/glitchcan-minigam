// The hair of Ana: the locks do not depend on the form of the face, the stored cuts belong to this groom, and the checks of her hair that need no GPU.
// Lessons: skill faces, "The edge of the hair" and "Hair".
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { FULL, cutsOf, faceHair, fieldsOf, groom } from '../docs/studies/faces/hair.js'
import { ANA, readFaceFile, restingFace } from '../scripts/hair-model.mjs'
import { withCollar } from '../scripts/check-hair-collar.mjs'

const fields = fieldsOf(readFaceFile('ana.hair.bin')), same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i])
const locks = (g) => Uint16Array.from({ length: g.N }, (_, n) => g.a[4 * n + 3])

test('a new form of the mouth or of the whole face does not arrange the locks again', () => {
  const face = restingFace(), g = groom(ANA, face, fields), short = faceHair(ANA, face, 2200)
  const mouth = (f) => { for (const i of [...f.common.a.lipU, ...f.common.a.lipL]) { f.rest[3 * i] += 0.002; f.rest[3 * i + 1] -= 0.003 } }
  for (const [name, other] of [['mouth', restingFace({}, mouth)], ['half of the forms', restingFace({ soft: 0.5 })], ['no forms', restingFace({ soft: 0, wide: 1 })], ['another age, left and right differ', restingFace({ age: 0.6, uneven: 1 })]]) {
    assert.ok(!same(face.rest, other.rest), name + ': the face is another one')
    const h = groom(ANA, other, fields), s = faceHair(ANA, other, 2200)
    assert.deepEqual([h.N, h.G, h.C], [g.N, g.G, g.C], name)
    assert.ok(same(h.b, g.b), name + ': chances and lengths of the strands')
    assert.ok(same(locks(h), locks(g)), name + ': the lock of each strand')
    assert.ok(same(h.rest, g.rest) && same(h.long, g.long), name + ': the guides')
    assert.ok(same(s.tri, short.tri) && same(s.info, short.info) && same(s.ids, short.ids), name + ': brows and short hairs')
    if (name === 'mouth') assert.ok(same(h.a, g.a) && same(h.clumps, g.clumps), 'far from the mouth no root moves')
    // the roots go with the skin: at most as far as the skin moves
    let skin = 0; for (let i = 0; i < 3 * face.n; i += 3) skin = Math.max(skin, Math.hypot(...[0, 1, 2].map((k) => other.rest[i + k] - face.rest[i + k])))
    for (let c = 0; c < g.C; c++) assert.ok(Math.hypot(...[0, 1, 2].map((k) => h.clumps[16 * c + k] - g.clumps[16 * c + k])) <= skin + 1e-6, name)
  }
})

test('the stored cuts are those of this groom (if not: node scripts/store-hair-cuts.mjs)', async () => {
  const face = restingFace(), dressed = await withCollar(fields)
  for (const most of [2 * FULL, FULL]) {
    const g = groom(ANA, face, fields, most), own = groom(ANA, face, dressed, most)
    assert.ok(same(cutsOf(own), fields.cuts[most]), most + ' strands: ana.hair.bin is old')
    assert.ok(g.stored && !own.stored && same(g.a, own.a) && same(g.b, own.b), most + ' strands')
    assert.ok(fields.cuts[most].length < 40000)
  }
})

test('the checks of her hair: edge, front, side, floor, movement, collar', async () => {
  const jobs = ['edge', 'motion', 'side', 'front', 'floor', 'collar'], bad = []
  const run = (name) => new Promise((ok) => execFile(process.execPath, [fileURLToPath(new URL(`../scripts/check-hair-${name}.mjs`, import.meta.url))], { encoding: 'utf8', maxBuffer: 1e7 }, (error, out) => { if (error || !/all checks pass/.test(out)) bad.push(`check-hair-${name}.mjs\n${out}\n${error?.stderr ?? ''}`); ok() }))
  const line = async () => { while (jobs.length) await run(jobs.shift()) }
  await Promise.all([line(), line()])
  assert.equal(bad.join('\n'), '')
})
