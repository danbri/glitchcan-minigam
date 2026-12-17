// node --no-warnings scripts/carriers/transfer.mjs
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { bodyParams, J } from '../../src/engine/characters/gait.js'
import { measureContact } from '../person-body-measure.mjs'
import { all } from './profiles.mjs'
import { peakMean, trial } from './stride.mjs'

const seconds = 4
const warm = 1
const gravity = 9.81
const rate = [60, 72, 90]
const variants = [
  ['control', 0, 0],
  ['lift-only', 0.25, 0],
  ['land-only', 0, 0.25],
  ['both', 0.25, 0.25],
]
const profiles = all.filter(({ name }) => !['II', 'III', 'IV'].includes(name))
const read = (name) => {
  const rows = readFileSync(
    new URL(`../../docs/people-ankle-${name}-20261216.csv`, import.meta.url),
    'utf8',
  )
    .trim()
    .split(/\r?\n/)
    .map((row) => row.split(','))
  const header = rows.shift()
  return rows.map((row) => {
    assert.equal(row.length, header.length, `Malformed ${name} CSV row`)
    return Object.fromEntries(header.map((key, column) => [key, row[column]]))
  })
}
const street = (row, cohort, pace, turn) => {
  const seed = Number(row.seed),
    age = Number(row.age),
    hz = Number(row.Hz)
  assert.ok(Number.isInteger(seed) && age > 0 && Number.isFinite(age) && rate.includes(hz))
  assert.ok(pace > 0 && Number.isFinite(pace) && Number.isFinite(turn))
  return {
    cohort,
    caseId: `${cohort}:${seed}:${age}:${pace}:${hz}:${turn}`,
    seed,
    age,
    hz,
    pace,
    turn,
    kg: 0,
  }
}
const cases = [
  ...profiles.flatMap((profile) =>
    rate.flatMap((hz) =>
      [0, 0.25, 0.5, 0.75].map((phaseFrames) => ({
        cohort: 'cast',
        caseId: `cast:${profile.name}:${hz}:${phaseFrames}`,
        profile,
        hz,
        phaseFrames,
        kg: 10,
      })),
    ),
  ),
  ...read('after').map((row) => street(row, 'street-original', Number(row.pace_multiplier), 0)),
  ...read('turns')
    .filter((row) => row.tree === 'candidate')
    .map((row) => street(row, 'street-turned-fast', Number(row.paceMultiplier), Number(row.turnRadS))),
]
for (const [cohort, count] of [
  ['cast', 108],
  ['street-original', 84],
  ['street-turned-fast', 36],
]) {
  assert.equal(cases.filter((run) => run.cohort === cohort).length, count, cohort)
}
assert.equal(new Set(cases.map(({ caseId }) => caseId)).size, cases.length)

// Time is sampled at solver substeps. Sliding time is summed per foot
// above 2% body weight. A support gap uses the combined 2% threshold.
function reactions() {
  const sums = [],
    previous = [0, 0]
  let footPeak = 0,
    sink = 0,
    sliding = 0,
    gap = 0,
    reversals = 0
  return {
    add(legs, loads) {
      const total = loads[0] + loads[1]
      sums.push(total)
      if (total < 0.02) gap++
      for (let i = 0; i < 2; i++) {
        const leg = legs[i],
          ankle = leg.joints[2].rate
        footPeak = Math.max(footPeak, loads[i])
        sink = Math.max(sink, leg.pen)
        if (leg.sliding && loads[i] > 0.02) sliding++
        if (Math.abs(ankle) > 50 && Math.abs(previous[i]) > 50 && ankle * previous[i] < 0) reversals++
        previous[i] = ankle
      }
    },
    summary(h) {
      assert.ok(h > 0 && Math.abs(sums.length * h - seconds) < 1e-9, 'Invalid reaction sample duration')
      return { sums, footPeak, sink, slidingMs: sliding * h * 1000, gapMs: gap * h * 1000, reversals }
    },
  }
}

function percentile(values, p) {
  assert.ok(values.length, 'No stance samples')
  return values.sort((a, b) => a - b)[Math.floor(values.length * p)]
}

// Use the stance windows from measureContact. The cast walks straight
// at fixed speed, so its world frame only adds the route translation.
function castDrift(series, feet, hz, speed, beta) {
  const slips = [],
    toes = [],
    toeStart = [null, null],
    stance = [null, null]
  for (const [f, { joints, phase }] of series.entries()) {
    const z = ((f + warm * hz) * speed) / hz
    for (let side = 0; side < 2; side++) {
      const foot = feet[f][side]
      const p = phase + side * 0.5 - Math.floor(phase + side * 0.5)
      const toe = (side ? J.rToe : J.lToe) * 3
      if (p > 0.15 * beta && p < 0.75 * beta) {
        const point = [joints[toe], joints[toe + 2] + z]
        if (toeStart[side])
          toes.push(Math.hypot(point[0] - toeStart[side][0], point[1] - toeStart[side][1]))
        else toeStart[side] = point
      } else toeStart[side] = null

      if (p >= beta && p <= 0.97) {
        const window = stance[side]
        if (window?.samples > 1) {
          slips.push(
            Math.max(
              0,
              ...Object.values(window.soles).map(([x0, x1, z0, z1]) => Math.hypot(x1 - x0, z1 - z0)),
            ),
          )
        }
        stance[side] = null
      } else if (foot.contact) {
        const window = (stance[side] ??= { samples: 0, soles: {} })
        window.samples++
        if (p > 0.97 || p < 0.9 * beta) {
          const x = foot.x + joints[J.pelvis * 3] - foot.trunkX
          const wz = foot.z + joints[J.pelvis * 3 + 2] - foot.trunkZ + z
          const bound = (window.soles[foot.sole] ??= [x, x, wz, wz])
          bound[0] = Math.min(bound[0], x)
          bound[1] = Math.max(bound[1], x)
          bound[2] = Math.min(bound[2], wz)
          bound[3] = Math.max(bound[3], wz)
        }
      }
    }
  }
  return { toeP95: percentile(toes, 0.95), slipP50: percentile(slips, 0.5) }
}

function runCast({ profile, hz, kg, phaseFrames }, edge) {
  const observer = reactions(),
    feet = [],
    speed = 1.15
  let h, beta
  const { report, series } = trial(profile, {
    hz,
    kg,
    speed,
    seconds,
    record: true,
    bench: {
      phaseFrames,
      attach({ body, person, h: step, steps, warm: warmFrames }) {
        assert.equal(warmFrames, warm * hz)
        if (edge) body.swingEdge = edge
        h = step
        const { sim } = person,
          before = sim.solve.onContactStep
        const legs = ['hindL', 'hindR'].map((limb) => sim.limb(limb))
        const weight = person.body.trunk.mass * gravity
        let tick = 0
        sim.solve.onContactStep = (duration) => {
          before(duration)
          if (++tick <= warmFrames * steps) return
          observer.add(
            legs,
            legs.map((leg) => (leg.contact ? leg.force[1] / weight : 0)),
          )
          if (tick % steps) return
          beta = person.body.gait.duty
          feet.push(
            legs.map((leg) => ({
              contact: !!leg.contact,
              x: leg.end[0],
              z: leg.end[2],
              sole: leg.soleIdx ?? 0,
              trunkX: sim.trunk.x,
              trunkZ: sim.trunk.z,
            })),
          )
        }
      },
    },
  })
  const { sums, ...contact } = observer.summary(h)
  assert.equal(feet.length, series.length)
  assert.equal(sums.length, report.samples)
  assert.ok(Math.abs(peakMean(sums, h) * report.mass * gravity - report.peak50N) < 1e-7)
  return {
    speed,
    peak50N: report.peak50N,
    ...contact,
    ...castDrift(series, feet, hz, speed, beta),
    falls: report.falls,
    catchFraction: report.assist,
  }
}

function runStreet({ seed, age, hz, pace, turn }, edge) {
  const body = bodyParams(seed, { age }),
    speed = body.pace * pace,
    observer = reactions()
  if (edge) body.swingEdge = edge
  let left,
    leftForce,
    lastTick,
    ticksPerFrame = 0
  const report = measureContact(body, {
    seconds,
    warm,
    speed,
    turn,
    dt: 1 / hz,
    roll: true,
    loads: true,
    trace(frame, tick, leg, force) {
      const key = `${frame}:${tick}`
      if (leg.name === 'hindL') {
        left = leg
        leftForce = force
        lastTick = key
      } else {
        assert.ok(leg.name === 'hindR' && key === lastTick, 'Unpaired street foot sample')
        observer.add([left, leg], [leftForce, force])
        ticksPerFrame = Math.max(ticksPerFrame, tick)
        lastTick = null
      }
    },
  })
  assert.equal(lastTick, null)
  const h = 1 / (hz * ticksPerFrame)
  const { sums, ...contact } = observer.summary(h)
  assert.equal(contact.reversals, report.loads.reversals)
  return {
    speed,
    peak50Bw: peakMean(sums, h),
    ...contact,
    toeP95: report.toeP95,
    slipP50: report.slipP50,
    falls: report.falls,
    catchFraction: report.assist,
  }
}

const metrics = {
  peak50N: 'combined_peak_50ms_n',
  peak50Bw: 'combined_peak_50ms_bw',
  footPeak: 'single_foot_peak_bw',
  toeP95: 'toe_slide_p95_m',
  slipP50: 'stance_slip_p50_m',
  slidingMs: 'sliding_foot_ms_above_2pct_bw',
  sink: 'worst_sink_m',
  gapMs: 'support_gap_ms_below_2pct_bw',
  falls: 'falls',
  catchFraction: 'catch_weight_fraction',
  reversals: 'ankle_reversals_above_50_rad_s',
}
const columns = [
  'cohort',
  'case_id',
  'variant',
  'lift_swing_fraction',
  'land_swing_fraction',
  'profile',
  'seed',
  'age_years',
  'controller_hz',
  'initial_phase_offset_frames',
  'pace_multiplier',
  'speed_m_s',
  'turn_rad_s',
  'hand_load_kg',
  ...Object.values(metrics),
]
const cohorts = [...new Set(cases.map(({ cohort }) => cohort))]
const pairs = cases.map((run) =>
  variants.map(([variant, lift, land]) => {
    const edge = variant === 'control' ? null : { lift, land }
    const result = run.profile ? runCast(run, edge) : runStreet(run, edge)
    const expected = Object.keys(metrics).filter((key) => key !== (run.profile ? 'peak50Bw' : 'peak50N'))
    for (const key of [...expected, 'speed']) {
      const value = result[key]
      assert.ok(
        Number.isFinite(value) && value >= 0,
        `${run.caseId} ${variant}: invalid ${key} (${value})`,
      )
    }
    return { run, variant, lift, land, result }
  }),
)

const csv = [columns.join(',')]
for (const pair of pairs)
  for (const { run, variant, lift, land, result } of pair) {
    csv.push(
      [
        run.cohort,
        run.caseId,
        variant,
        lift,
        land,
        run.profile?.name,
        run.seed,
        run.age,
        run.hz,
        run.phaseFrames,
        run.pace,
        result.speed,
        run.turn ?? 0,
        run.kg,
        ...Object.keys(metrics).map((key) => result[key]),
      ]
        .map((value) => (typeof value === 'number' ? Number(value.toFixed(6)) : (value ?? '')))
        .join(','),
    )
  }
assert.equal(csv.length - 1, 912)
writeFileSync(
  new URL('../../docs/studies/05-figures/transfer.csv', import.meta.url),
  csv.join('\n') + '\n',
)

const fixed = (value) => Number(value.toFixed(6))
for (const cohort of cohorts) {
  const rows = pairs.filter(([{ run }]) => run.cohort === cohort)
  console.log(
    `\n${cohort} · ${rows.length} paired cases · worse means above its own control by more than 1e-7`,
  )
  const summary = []
  for (const [index, [variant]] of variants.entries())
    for (const [key, label] of Object.entries(metrics)) {
      if (!(key in rows[0][index].result)) continue
      const values = rows.map((pair) => pair[index].result[key]).sort((a, b) => a - b)
      const mid = (values.length - 1) / 2
      const worse = rows.filter((pair) => pair[index].result[key] > pair[0].result[key] + 1e-7).length
      summary.push({
        variant,
        metric: label,
        min: fixed(values[0]),
        median: fixed((values[Math.floor(mid)] + values[Math.ceil(mid)]) / 2),
        worst: fixed(values.at(-1)),
        worse,
      })
    }
  console.table(summary)
}
