// Offline calibration from the packed mesh. The runtime only reads the
// fitted swing settings. No casts, contact queries or skin sampling there.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { measureFreeClearance } from './free-clearance.mjs'

// Try turning the elbow first. Then spread the wrist path and reserve
// some bend to keep the forearm from pointing straight out at the back.
function candidate(level) {
  const rad = Math.PI / 180
  return {
    armOut: (28 + 2 * Math.max(0, level - 2)) / 100,
    swivel: Math.min(52, 6 * level) * rad,
    reserve: Math.min(16, 1.5 * Math.max(0, level - 5)) * rad,
  }
}

export function fitFreeArms({ swingFit: previous, ...shape }) {
  // Fit at the middle speed. The other two speeds are held out for
  // validation. Use lateral clearance of 0.4% stature as a sampling margin.
  const fits = profile => {
    const { regions } = measureFreeClearance(profile)
    return regions.every(r => r.minLateralMm == null || r.minLateralMm >= 4 * profile.height)
  }
  if (fits(shape)) return shape
  // Bisect the range of settings. Keep a measured passing upper bound,
  // without assuming the sampled gaps grow at exactly the same rate.
  let low = 0, high = 28
  if (!fits({ ...shape, swingFit: candidate(high) })) throw Error('Check the arm reach of ' + shape.name)
  while (high - low > 1) {
    const middle = Math.floor((low + high) * .5)
    if (fits({ ...shape, swingFit: candidate(middle) })) high = middle
    else low = middle
  }
  return { ...shape, swingFit: candidate(high) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../../docs/studies/05-figures/walk/cast.json', import.meta.url)
  const cast = JSON.parse(readFileSync(file))
  const fitted = cast.map(fitFreeArms)
  for (const profile of fitted) if (profile.swingFit) console.log(profile.name, profile.swingFit)
  writeFileSync(file, JSON.stringify(fitted) + '\n')
}
