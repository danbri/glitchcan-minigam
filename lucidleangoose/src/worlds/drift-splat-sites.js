// A small view of Drift's Old Town for the splat renderer. All positions use
// Drift's axes (x east, z south) translated to the Assembly Hall, in metres.
import { createDriftGen } from '../engine/titan-gen.js'
import { planDistrict } from './titan-city-plan.js'

const gen = createDriftGen()
const centre = gen.DESIGN.hall.block.map((b) => (b + 0.5) * gen.BIG)
const [eastX, north, eastZ] = gen.geoN(...centre)
const degrees = 180 / Math.PI

/** IAU_2015:60600 degrees, longitude positive east. */
export const HALL = Object.freeze({ lat: Math.asin(north) * degrees, lon: Math.atan2(eastZ, eastX) * degrees })

// Collapse each building to a turret (0), box (1), faceted tower (2),
// dome (3) or spire (4). Use the plan's roof and rotation for the silhouette.
function kindOf(parts) {
  const base = parts[0]
  if (base.mesh === 'crystal') return 4
  if (base.mesh === 'round' || base.mesh === 'organic') return 0
  return base.ry || parts.some((p) => p.mesh === 'gable') ? 2 : 1
}

/** One footprint per building, with half widths rx/rz and linear RGB. */
export function driftLots() {
  const [ox, oz] = centre
  const { lots, parts } = planDistrict(gen, { centre, radius: 12 * gen.C, tubes: 0, far: 0 })
  const byPosition = new Map()
  for (const part of parts) {
    const key = part.x + ',' + part.z
    if (!byPosition.has(key)) byPosition.set(key, [])
    byPosition.get(key).push(part)
  }

  // The generator reserves many cells for this landmark. Take the footprint
  // once from its podium and the height from the design table.
  const hall = byPosition.get(centre.join(',')).find((p) => p.mesh === 'wall')
  const sites = [{
    x: 0, z: 0, rx: hall.sx / 2, rz: hall.sz / 2, height: gen.DESIGN.hall.top,
    kind: 3, color: hall.tint, name: 'Assembly Hall',
  }]
  for (const lot of lots) {
    // Only standing towers and stone buildings. Keep the open avenue, woods
    // and ruins clear. Drift's far skyline supplies widths for baked forms too.
    if (![1, 2, 3, 8].includes(lot.typ)) continue
    const building = byPosition.get(lot.x + ',' + lot.z)
    const [, rx, rz] = gen.farInfo(lot.cx, lot.cz)
    sites.push({
      x: lot.x - ox, z: lot.z - oz, rx, rz, height: lot.top,
      kind: kindOf(building), color: building[0].tint, name: lot.id,
    })
  }
  return sites
}
