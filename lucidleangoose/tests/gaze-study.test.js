import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mark } from '../scripts/delivery/return.mjs'
import { angles } from '../scripts/delivery/portrait.mjs'

const root = new URL('../docs/studies/05-figures/',import.meta.url)
const read = path => readFileSync(new URL(path,root))
const hash = path => createHash('sha256').update(read(path)).digest('hex')
const capture = JSON.parse(read('gaze/capture.json'))

test('the comparison uses the same five cameras, poses and draws at most one extra batch', () => {
  assert.equal(hash('ape.json'),capture.sourceHash)
  assert.equal(hash('ape-face.bin'),capture.shellHash)
  assert.deepEqual(capture.inputs,{reach:0,grip:116,throw:470})
  assert.equal(capture.hz,72)
  for (const name of [...Object.keys(angles),'release']) {
    const a=capture.before.find(v=>v.view===name)
    const b=capture.after.find(v=>v.view===name)
    assert.ok(a&&b)
    assert.equal(mark(a.filmFrame).tick,a.tick)
    for (const k of ['filmFrame','tick','head','hand','parcel','camera']) assert.deepEqual(b[k],a[k])
    assert.ok(b.calls<=a.calls+1)
    assert.ok(b.triangles<=a.triangles)
    assert.equal(hash('gaze/before-'+name+'.jpg'),a.sha256)
    assert.equal(hash('gaze/after-'+name+'.jpg'),b.sha256)
  }
})

test('the original release frame is the source of the concept still', () => {
  const release=capture.before.find(v=>v.view==='release')
  assert.equal(release.filmFrame,222)
  assert.equal(release.sha256,'7d2df49b390de4ea5eaf0ec5b0040287f129bc48c38ccd9a9192b2daa0556b1b')
  assert.equal(hash('gaze/concept.png'),'9c24b9789481a3357b58997b431e1bda0a3d78f092624c2b7539b5ab555729b4')
  assert.match(read('gaze/prompt.txt').toString(),/release|let go/)
})
