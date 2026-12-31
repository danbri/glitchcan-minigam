// Conservative screening on paired trials. A pass still needs replay review.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [ref, ...runs] = process.argv.slice(2).map((file) => JSON.parse(readFileSync(file, 'utf8')))
assert.ok(!ref.fingers && !ref.external && runs.length)
const paired = ({ rows }) => rows.map(({ seed, rim, junk }) => [seed, rim, junk])
let failed = false
for (const trial of runs) {
  assert.deepEqual(paired(trial), paired(ref))
  assert.equal(trial.file, ref.file)
  assert.ok(trial.fingers && !trial.external)
  const reasons = []
  const lower = [
    'fall',
    'wrist45',
    'wristStop',
    'leftStop',
    'thumbHyper',
    'oddDigits',
    'emptyPress',
    'latePress',
    'fastPip',
    'idleCurl',
    'accRms',
  ]
  const higher = ['grip', 'lift', 'retained', 'longestSec', 'reachM']
  for (const key of [...lower, ...higher]) {
    const a = ref.means[key],
      b = trial.means[key]
    assert.ok(Number.isFinite(a) && Number.isFinite(b), 'missing ' + key)
    // Allow 5% variation in peak reach, preserving a motion floor.
    if (lower.includes(key) ? b > a : b < a * (key === 'reachM' ? 0.95 : 1)) reasons.push(key)
  }
  if (!trial.totals.retained) reasons.push('no continuous hold')
  if (!trial.totals.lift) reasons.push('no lift')
  failed ||= reasons.length > 0
  console.log(JSON.stringify({ policy: trial.fingers, split: trial.split, reasons }))
}
if (failed) process.exitCode = 1
