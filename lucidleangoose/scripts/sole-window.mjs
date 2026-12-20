// Run in each checkout with the same walker-response.mjs observer.
// node scripts/sole-window.mjs > /tmp/window.csv
// node scripts/sole-window.mjs --thresholds docs/people-body/descent-trials.json
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { traceCrossing } from './walker-response.mjs'

// Treat each solver reaction as constant until the next tick. The maximum
// integral has at least one endpoint at a tick boundary. Check both ends
// because 50 ms may be a non-integer number of ticks.
export function peakMean(samples, ticks) {
  assert.ok(ticks >= 1 && ticks <= samples.length)
  const n = Math.floor(ticks), part = ticks - n
  let sum = 0, peak = 0
  for (let i=0; i<samples.length; i++) {
    sum += samples[i]
    if (i >= n) sum -= samples[i-n]
    if (i+1 < n) continue
    const extra = Math.max(samples[i-n] ?? 0, samples[i+1] ?? 0)
    peak = Math.max(peak, sum + part*extra)
  }
  return peak / ticks
}

function measure(hz, seed, carry, direction, entry) {
  const { rows } = traceCrossing(hz,seed,carry,direction,entry,3*hz,6*hz-1)
  const perFrame = rows.length / (6*hz)
  assert.ok(Number.isInteger(perFrame) && perFrame > 0)
  const ticksPerSecond = hz*perFrame
  let avg = 0, peak = 0, total = 0
  for (const side of ['left','right']) {
    const samples = []
    for (const r of rows) if (r.side === side) {
      assert.equal(r.tick,1+samples.length%perFrame)
      assert.equal(r.frame,3*hz+Math.floor(samples.length/perFrame))
      samples.push(r.load)
      total += r.load
      peak = Math.max(peak,r.load)
    }
    assert.equal(samples.length,3*ticksPerSecond)
    avg = Math.max(avg,peakMean(samples,ticksPerSecond/20))
  }
  return [perFrame,peak,avg.toFixed(4),(total/ticksPerSecond).toFixed(5)]
}

function* cases(flag, file) {
  if (flag === '--thresholds') {
    // Recheck both improvements and regressions against the same paired file.
    const { crossing, rows } = JSON.parse(readFileSync(file, 'utf8'))
    const load = crossing.indexOf('peakBW'), step = crossing.indexOf('maxSoleStepMm')
    assert.ok(load >= 0 && step >= 0)
    for (const [hz,seed,carry,direction,entry,a,b] of rows) {
      if (entry === 'turn') continue
      if ((a[load] > 6) !== (b[load] > 6) || (a[step] > 60) !== (b[step] > 60))
        yield [hz,seed,carry,direction,entry]
    }
    return
  }
  assert.equal(flag, undefined)
  for (const hz of [60,72,90]) for (let seed=158; seed<=169; seed++)
    for (const carry of [0,1]) for (const direction of [-1,1]) for (const entry of ['approach','appear'])
      yield [hz,seed,carry,direction,entry]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log('hz,seed,carry,direction,entry,ticksPerFrame,peakBW,peak50msBW,twoFootImpulseBWs')
  for (const trial of cases(...process.argv.slice(2)))
    console.log([...trial,...measure(...trial)].join(','))
}
