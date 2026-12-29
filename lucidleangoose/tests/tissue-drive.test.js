import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathGroups, workOf } from '../src/engine/ana/tissue-drive.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { person } from '../src/engine/characters/muscle-body/model.js'
import { articulatedPaths } from '../src/engine/characters/muscle-body/paths.js'
import { stiffnessRows } from '../src/engine/characters/swing-gpu.js'
import { swingStiffness } from '../src/engine/characters/swing.js'
import hands from '../src/engine/ana/hand-table.json' with { type: 'json' }

test('the installed field accounts for all 150 muscle paths exactly once, on the correct side', async () => {
  const bytes = readFileSync(new URL('../public/characters/ana-tissue.bin', import.meta.url))
  const { volume } = await readHeadSdf(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
  const paths = articulatedPaths(person())
  const groups = pathGroups(volume.groups)
  assert.deepEqual(groups.flat().sort((a,b) => a-b), Array.from({length:150}, (_,i) => i))
  for (const [row, indices] of groups.entries()) {
    for (const i of indices) {
      const left = i < paths.length ? paths[i].side < 0 : i < 142 ? i >= 107 : i >= 146
      assert.equal(+left, row % 2)
    }
  }
  const names = group => groups[2*volume.groups.indexOf(group)].map(i => paths[i].name)
  assert.deepEqual(names('upper arm front'), ['Biceps brachii, long head','Biceps brachii, short head','Brachialis'])
  assert.deepEqual(names('shin'), ['Tibialis anterior'])
  const hand = groups[2*volume.groups.indexOf('hand')].map(i => hands.pulls[i-72][0])
  assert.ok(hand.every(n => /interosseous|opponens|short thumb (abductor|flexor)|thumb adductor/.test(n)))
  assert.throws(() => workOf(volume.groups, new Float32Array(62)), /complete path/)
})

test('left pronation changes the left forearm only, including on release', () => {
  const groups = ['forearm','hand','foot','sinew arm']
  const a = new Float32Array(150)
  const i = hands.pulls.findIndex(([name]) => name === 'pronators')
  assert.ok(i >= 0)
  a[107+i] = 1
  const v = workOf(groups,a)
  assert.ok(v[1] > 0)
  assert.ok(v.every((x,k) => k === 1 || x === 0))
  assert.ok(workOf(groups, a.fill(0)).every(x => x === 0))
})

test('GPU coefficient rows include passive entries and every contributor to a shared edge', () => {
  const t = { rest: [10,7,9], changes: [
    { at:[2,0], value:[-2,6] }, { at:[0,2], value:[1,-4] },
  ] }
  const { rows, terms } = stiffnessRows(t)
  const base = new Float32Array(rows.buffer), value = new Float32Array(terms.buffer)
  for (const work of [[0,1],[0.5,0.25],[0,0]]) {
    const expected = swingStiffness(t,work,new Float32Array(t.rest.length))
    const result = Float32Array.from(t.rest, (_,i) => {
      let v = base[2*i]
      for (let k = rows[2*i+1]; k < rows[2*i+3]; k++) v += work[terms[2*k]]*value[2*k+1]
      return v
    })
    assert.deepEqual(result,expected)
  }
})
