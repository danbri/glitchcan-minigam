// node scripts/ape-press.mjs > docs/studies/05-figures/ape-press.json
// The two takes use the same approach and long shift. The intervention
// begins at the request to reach. No change to the belt or braking.
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import assert from 'node:assert/strict'
import { hull, supportMargin } from '../src/engine/characters/whole-body.js'
import { bodyFor, choices } from './ape-swing.mjs'
import { aims } from './ape-grip.mjs'
import { variants, encode } from './ape-handover.mjs'
import { cases } from './ape-release.mjs'
import { reserveCases } from './ape-reserve.mjs'
import { shifts } from './ape-shift.mjs'
import { stopTrial } from './ape-stop.mjs'

export const pressFraction = 0.12
const clock = 720
const samples = 7 * clock
const mm = v => Math.round(v * 1000)
const limbs = ['foreL','foreR','hindL','hindR']

export function pressTrial({top,phase,side,hz}, press, capture = false, onPose) {
  const aim = { ...aims.track, support: 'both' }
  if (press) aim.press = pressFraction
  let tick = 0, firstFree = null, go = null, bothLow = 0, otherLow = 0
  let peakRequest = 0, requestSum = 0, peakNormal = 0, minimum = Infinity
  let least = Infinity, leastTick = 0, firstGap = null, outside = 0
  // Secondary diagnostic added after viewing the reserve miss. The
  // original verdict allows a loaded reaching hand until 2.5 seconds.
  const waiting = { ticks:0, sparse:0, outside:0, first:null, worst:0 }
  const trace = capture ? [] : undefined
  const otherName = side > 0 ? 'foreR' : 'foreL'
  const result = stopTrial({top,phase,side,hz,method:'short',base:bodyFor('ease'),
    lead:choices.ease.lead, ...variants.both, shift:shifts.long, aim,
    observe(ape, stage) {
      const {wb,sim,name,loaded,parcel} = ape
      onPose?.(tick, ape)
      const hand = sim.limb(name), other = sim.limb(otherName)
      if (wb.state.going[name]) go ??= tick
      if (!loaded(other)) otherLow++
      const request = wb.goals.press?.requestN ?? 0
      peakRequest = Math.max(peakRequest, request)
      requestSum += request
      for (const limb of sim.limbs) peakNormal = Math.max(peakNormal, limb.force[1])
      const free = !loaded(hand)
      if (free) {
        firstFree ??= tick
        minimum = Math.min(minimum, other.force[1])
        if (!loaded(other)) {
          bothLow++
          firstGap ??= tick
        }
      }
      // Match the combined projection in holdTrial. During reach and
      // release only Crumb contributes. Two pads give no support triangle.
      const unscored = stage === 'reach' && tick < 1800 && !free
      if (free || trace || unscored) {
        const c = wb.centreOfMass()
        if (stage === 'loaded' && parcel.state === 'held') {
          const ratio = parcel.mass / (wb.mass + parcel.mass)
          for (const i of [0,2]) c[i] += ratio * (parcel.position[i] - c[i])
        }
        const planted = sim.limbs.filter(loaded)
        const margin = planted.length < 3 ? null :
          supportMargin(hull(planted.map(l => [l.end[0],l.end[2]])), [c[0],c[2]])
        if (unscored) {
          waiting.ticks++
          if (margin === null) waiting.sparse++
          else if (margin <= 0) {
            waiting.outside++
            waiting.worst = Math.min(waiting.worst, margin)
          }
          if (margin === null || margin <= 0) waiting.first ??= tick
        }
        if (free && margin !== null) {
          if (margin <= 0) outside++
          if (margin < least) {
            least = margin
            leastTick = tick
          }
        }
        if (trace) {
          const pads = limbs.map(n => sim.limb(n))
          const mask = pads.reduce((m,l,i) => m | (+loaded(l) << i), 0)
          trace.push([mask, Math.round(request), margin === null ? null : Math.round(1e5 * margin),
            mm(c[0]), mm(c[2]), ...pads.flatMap(l => [mm(l.end[0]),mm(l.end[2]),Math.round(l.force[1])])])
        }
      }
      tick++
    }
  })
  const { actualPhase, ready, delay, transfer, trial, ok } = result
  const { held, limited, initialPad, peakPad } = trial
  const bad = [trial.phases.reach.bad, trial.bad, trial.phases.release.bad]
  assert.equal(tick, samples)
  assert.ok(Number.isFinite(least) && Number.isFinite(minimum))
  assert.ok(bothLow + outside <= bad[0] + bad[1] + bad[2])
  return { actualPhase, ready, delay, low:transfer.low, firstFree, go, otherLow, bothLow, firstGap,
    outside, least, leastTick, minimum, peakNormal, peakRequest, requestNs:requestSum / clock,
    held, limited, initialPad, peakPad, bad, ok, waiting, trace }
}

export function pair(row) {
  const { top, phase, side, hz } = row
  // Three tuning examples. After scoring, also keep the one reserve
  // regression for inspection. Only capture changes, never the command.
  const scene = top === 2 && phase === 3/16 && side === 1 && hz === 60 ? 'reach' :
    top === 1.3 && phase === 9/16 && side === 1 && hz === 60 ? 'hold' :
    top === 1.55 && phase === 13/16 && side === -1 && hz === 90 ? 'release' :
    top === 1.42 && phase === 25/32 && side === -1 && hz === 60 ? 'reserve' : null
  const plain = pressTrial(row, false, !!scene)
  const press = pressTrial(row, true, !!scene)
  for (const key of ['actualPhase','ready','delay','low']) assert.equal(plain[key], press[key])
  const result = { top, phase, side, hz, plain, press }
  if (scene) {
    const focus = plain.firstGap ?? press.firstGap ?? plain.leastTick
    const start = Math.min(samples - clock - 1, Math.max(0, focus - clock / 2))
    for (const take of [plain, press]) take.trace = take.trace.slice(start, start + clock + 1)
    Object.assign(result, { scene, focus, start })
  }
  return result
}

function batch(rows) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {workerData:{pressRows:rows}})
    worker.once('error', reject)
    worker.once('message', resolve)
    worker.once('exit', code => { if (code) reject(Error('Worker exit ' + code)) })
  })
}
if (!isMainThread && parentPort && Array.isArray(workerData?.pressRows)) {
  parentPort.postMessage(workerData.pressRows.map(pair))
} else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const known = cases(), rows = [...known, ...reserveCases()]
  const n = Math.ceil(rows.length / 4)
  const jobs = []
  for (let i = 0; i < rows.length; i += n) jobs.push(batch(rows.slice(i, i + n)))
  const results = (await Promise.all(jobs)).flat()
  const baseline = JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-shift.json', import.meta.url)))
    .results.filter(r => r.timing === 'long')
  assert.equal(known.length, baseline.length)
  for (const [i, old] of baseline.entries()) {
    const r = results[i]
    for (const key of ['top','phase','side','hz']) assert.equal(r[key], old[key])
    for (const key of ['ok','bad','held','limited','go']) assert.deepEqual(r.plain[key], old[key])
    assert.equal(+r.plain.peakPad.toFixed(8), old.peakPad)
  }
  console.log(encode({clock, pressFraction, known:known.length, results}))
}
