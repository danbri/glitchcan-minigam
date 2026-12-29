// Combine per-seed results without treating short falls as smooth full trials.
import { readdirSync, readFileSync } from 'node:fs'
const dir = process.argv[2]
const mean = (a) => (a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null)
console.log('case wins retained gripping longestTicks falls earlyN metres3 jerk3 metres12 jerk12 radiusCm steps closestCm nearTicks liftCm halfCmS beatCmS excessCmS peakBendDeg3 secondsOver45Deg3')
for (const name of readdirSync(dir)
  .filter((n) => n.endsWith('.jsonl'))
  .sort()) {
  const rows = readFileSync(dir + '/' + name, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l))
  if (rows.length !== 6) continue
  const early = rows.filter((r) => r.motion),
    full = rows.filter((r) => !r.fall)
  // Older snapshots lack these measurements. Keep missing values distinct from zero.
  const metric = (key, scale = 1, samples = full) => samples.length && samples.every(r => Number.isFinite(r[key]))
    ? mean(samples.map(r => scale * r[key])) : '-'
  const motion = early.map(r => r.motion)
  console.log(
    name.slice(0, -6),
    rows.filter((r) => r.win).length,
    rows.filter((r) => r.retained).length,
    rows.filter((r) => r.longest).length,
    Math.max(...rows.map((r) => r.longest)),
    rows.length - full.length,
    early.length,
    mean(early.map((r) => r.motion.metres)),
    mean(early.map((r) => r.motion.jerk)),
    mean(full.map((r) => r.travel)),
    mean(full.map((r) => r.jerk)),
    metric('radius', 100), metric('steps'), metric('min', 100), metric('nearTicks'), metric('lift', 100),
    metric('half', 100), metric('beat', 100), metric('excess', 100),
    metric('peakBend', 1, motion), metric('secondsOver45', 1, motion),
  )
}
