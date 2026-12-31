// A weight-only decision uses the held-out trials already collected in
// practice. The curriculum's full recovery test still has its own meaning.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { compare, initial, validate } from './ana-ctrnn.mjs'
import { checkedWeights } from '../src/engine/ana/ctrnn-gpu.js'
import { cohort } from './ana-cohort.mjs'
import { checkPolicy } from './ana-check-policy.mjs'

export function improvement({base, snapshot, reference, candidate}) {
  const current = initial()
  assert.deepEqual(base, current.actor, 'Stale weights')
  assert.equal(snapshot.kind, current.kind)
  const actor = [...checkedWeights(validate(snapshot).actor)]
  assert.equal(reference.stage, 'reference')
  assert.equal(candidate.stage, 'candidate')
  for (const field of ['id','seed','updates','samples','push','impact','objects','conditions','level']) {
    assert.ok(reference[field] != null)
    assert.deepEqual(reference[field], candidate[field], 'Unmatched '+field)
  }
  assert.deepEqual(reference.conditions,cohort(reference.seed,reference.id,true,reference.level),
    'Expected held-out conditions')
  assert.equal(candidate.updates, snapshot.updates)
  assert.equal(candidate.samples, snapshot.samples)
  const a = reference.stats, b = candidate.stats
  for (const trial of [reference,candidate]) {
    assert.equal(trial.stats.length, 6)
    assert.equal(trial.push.length, 6)
    assert.equal(trial.objects.length, 6)
    assert.ok(!trial.request && !trial.practice)
    for (const s of trial.stats) {
      assert.equal(s.ticks, 2159)
      for (const field of ['reward','headN','selfHeadN','fingerHold','speed','rms','peak','slip'])
        assert.ok(Number.isFinite(s[field]), 'Invalid '+field)
    }
  }
  if (actor.every((v,i)=>v===base[i])) return false
  if (compare(a.slice(0,3),b.slice(0,3)).some(f=>f!=='no reward gain')) return false
  let gain = 0
  for (let i=3;i<6;i++) {
    const old = a[i], next = b[i]
    if (!old.grounded || !next.grounded || !next.riseTicks || next.fingerHold>=24 ||
        next.headN>old.headN || next.selfHeadN>old.selfHeadN) return false
    for (const key of ['satAt','plantedAt','transferredAt','shiftedAt','liftedAt','recovered'])
      if (old[key] && !next[key]) return false
    // A harder impact can make the feet register "transfer" while
    // leaving more weight on the seat. Use the measured unloading.
    if (Number.isFinite(old.lightestSeat) &&
        (!Number.isFinite(next.lightestSeat) || next.lightestSeat>old.lightestSeat)) return false
    gain += next.reward - old.reward
  }
  return Number.isFinite(gain) && gain>0
}

if (import.meta.main) {
  checkPolicy()
  const pair = JSON.parse(readFileSync(process.argv[2],'utf8'))
  assert.ok(improvement(pair), 'No measured improvement over this default')
  const actor = [...checkedWeights(pair.snapshot.actor)]
  writeFileSync(new URL('../src/engine/ana/stance.json',import.meta.url),JSON.stringify(actor)+'\n')
  console.log('Accepted paired recovery gain',pair.reference.seed,pair.reference.id)
}
