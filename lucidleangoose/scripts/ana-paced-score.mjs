// Summarise paced3 rows, preserving a separate group per sensory condition.
// Usage: node scripts/ana-paced-score.mjs <run>/seed-*/selection.txt
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

for (const path of process.argv.slice(2)) {
  const rows = readFileSync(path, 'utf8').trim().split('\n').map(s => s.split(' ').map(Number))
  assert.ok(rows.length && rows.every(r => r.length === 13 && r.every(Number.isFinite)), path)
  const cases = cut => rows.filter(r => r[4] === cut).sort((a,b) => a[0] - b[0])
  const ids = cut => cases(cut).map(r => r.slice(0, 4))
  assert.equal(new Set(ids(0).map(r => r[0])).size, ids(0).length)
  for (const cut of new Set(rows.map(r => r[4]))) {
    assert.deepEqual(ids(cut), ids(0))
    const subset = cases(cut)
    const sum = j => subset.reduce((s,r) => s+r[j], 0)
    const avg = j => Number((sum(j)/subset.length).toFixed(5))
    console.log(JSON.stringify({path, cut, count: subset.length, pass: sum(6), falls: sum(5),
      meanAbsTicks: avg(7), reach: avg(8), drift: avg(9), wrist: avg(10), rms: avg(11), loss: avg(12)}))
  }
}
