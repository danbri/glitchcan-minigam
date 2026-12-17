// node --no-warnings scripts/carriers/measure.mjs
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { all as profiles } from './profiles.mjs'
import { spanRatio, trial } from './stride.mjs'

const loadsKg = [0, 5, 10],
  strengths = [1, 1.5, 2],
  checkHz = [60, 90]
const speed = 1.15
const dest = new URL('../../docs/studies/05-figures/carriers.json', import.meta.url)
const round = (value, digits = 6) => Number(value.toFixed(digits))
const issues = []

function measure(profile, strength, hz, loads) {
  const takes = loads.map((kg) => {
    const label = `${profile.name}, ${kg} kg, strength ${strength}, ${hz} Hz`
    const { report } = trial(profile, { kg, strength, hz, speed })
    const { impulse, ...metrics } = report
    for (const [key, value] of Object.entries({ ...metrics, ...impulse })) {
      assert.ok(Number.isFinite(value), `${label}: nonfinite ${key}`)
    }
    if (report.falls !== 0 || impulse.reset !== 0) {
      issues.push(`${label}: ${report.falls} falls, ${impulse.reset} N s reset impulse`)
    }
    return report
  })
  const base = takes[0]
  assert.equal(base.kg, 0)
  return takes.map((take) => ({ ...take, pairedSagMm: (base.handHeight - take.handHeight) * 1000 }))
}

assert.equal(profiles.length, 12)
const results = profiles.map((profile) => {
  const at72Hz = strengths.flatMap((strength) => measure(profile, strength, 72, loadsKg))
  const rateCheck = checkHz.flatMap((hz) => measure(profile, 1, hz, [0, 10]))
  assert.ok(
    [...at72Hz, ...rateCheck].every((take) => take.mass === at72Hz[0].mass),
    `${profile.name}: mass changed`,
  )
  const {
    name,
    height,
    frame: { shoulders, hips },
  } = profile
  return {
    name,
    heightM: height,
    shoulderWidthM: height * shoulders,
    hipWidthM: height * hips,
    at72Hz,
    rateCheck,
  }
})

const rateComparison = checkHz.map((hz) => {
  const pairs = results.map((profile) => ({
    name: profile.name,
    baseZero: profile.at72Hz.find((take) => take.strength === 1 && take.kg === 0),
    checkZero: profile.rateCheck.find((take) => take.hz === hz && take.kg === 0),
    base: profile.at72Hz.find((take) => take.strength === 1 && take.kg === 10),
    check: profile.rateCheck.find((take) => take.hz === hz && take.kg === 10),
  }))
  const deltas = pairs.map(({ name, base, check }) => ({
    name,
    sagMm: check.pairedSagMm - base.pairedSagMm,
    elbowLimit: check.elbowLimit - base.elbowLimit,
  }))
  const worstSag = deltas.reduce((worst, row) =>
    Math.abs(row.sagMm) > Math.abs(worst.sagMm) ? row : worst,
  )
  return {
    hz,
    meanSagDeltaMm: deltas.reduce((sum, row) => sum + row.sagMm, 0) / deltas.length,
    maxAbsSagDeltaMm: Math.abs(worstSag.sagMm),
    worstSagProfile: worstSag.name,
    maxAbsZeroLoadHeightDeltaMm: Math.max(
      ...pairs.map(
        ({ baseZero, checkZero }) => Math.abs(checkZero.handHeight - baseZero.handHeight) * 1000,
      ),
    ),
    maxAbsElbowLimitDelta: Math.max(...deltas.map((row) => Math.abs(row.elbowLimit))),
  }
})

const data = {
  title: 'Carriers',
  schemaVersion: 1,
  nodeVersion: process.version,
  command: 'node --no-warnings scripts/carriers/measure.mjs',
  protocol: {
    speedMps: speed,
    warmupS: 1,
    measuredS: 4,
    loadRampS: 0.5,
    wristSpanOverHeight: spanRatio,
    main: { hz: 72, loadsKg, strengths },
    rateCheck: { hz: checkHz, loadsKg: [0, 10], strength: 1 },
    assumptions: [
      'Every profile uses age 34, build 0.5, and gait seed 57. Only authored stature and shoulder and hip widths set the body shape.',
      'Strength independently scales peak sagittal shoulder, elbow, and wrist muscle force for every shape while preserving its body mass and frame.',
      'The carry gesture targets the same fractional wrist separation at every load. A prescribed downward force of half the total weight acts at each mid-hand, with no rigid box constraint.',
      'Paired sag is unloaded minus loaded mean hand height for the same profile, strength, and control rate. Positive sag is a drop.',
      'Elbow limit is the fraction of sampled elbow flexor activations at or above 0.99 across both arms. The impulse residual is stored at full precision.',
    ],
  },
  results,
  rateComparison,
}
writeFileSync(
  dest,
  JSON.stringify(
    data,
    (key, value) => (typeof value === 'number' && key !== 'residual' ? round(value) : value),
    2,
  ) + '\n',
)

console.log('72 Hz, paired sag in mm and elbow limit as a fraction of samples')
console.table(
  results.flatMap(({ name, at72Hz }) =>
    strengths.map((strength) => {
      const [, five, ten] = at72Hz.filter((take) => take.strength === strength)
      return {
        profile: name,
        strength,
        sag5Mm: round(five.pairedSagMm, 2),
        elbow5: round(five.elbowLimit, 3),
        sag10Mm: round(ten.pairedSagMm, 2),
        elbow10: round(ten.elbowLimit, 3),
      }
    }),
  ),
)
console.log('Base strength relative to 72 Hz, with sag and elbow limit measured at 10 kg')
console.table(
  rateComparison.map((row) => ({
    ...row,
    meanSagDeltaMm: round(row.meanSagDeltaMm, 2),
    maxAbsSagDeltaMm: round(row.maxAbsSagDeltaMm, 2),
    maxAbsZeroLoadHeightDeltaMm: round(row.maxAbsZeroLoadHeightDeltaMm, 2),
    maxAbsElbowLimitDelta: round(row.maxAbsElbowLimitDelta, 3),
  })),
)
assert.deepEqual(issues, [], 'Falls or reset impulses in the carrier sweep')
