// node scripts/carriers/free-clearance.mjs [A,II|all] [frameStride=6] [vertexStride=4] [speed=1.15] [compliance=1.65] [--unfitted] [--hands]
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { bindFigure } from './skin.mjs'
import { trial } from './stride.mjs'

const walk = new URL('../../docs/studies/05-figures/walk/', import.meta.url)
const cell = 0.025
const smooth = MathUtils.smoothstep
const band = (p, low, middle, high) => smooth(p, low, middle) * (1 - smooth(p, middle, high))

// Match the tissue() branches in skin.mjs for the measured vertices.
// Each coefficient scales one of frame.offset's actor-space metre vectors.
function tissueWeights(bone, { x, y, z }) {
  if (bone < 2) {
    const front = smooth(z, -0.048, 0.052)
    const middle = 1 - smooth(Math.abs(x), 0.065, 0.145)
    return [
      [0, band(y, 0.50, 0.614, 0.729) * (0.28 + 0.72 * front) * middle],
      [3, band(y, 0.627, 0.727, 0.808) * (0.30 + 0.55 * front) * middle],
      [6, band(y, 0.415, 0.52, 0.625) * (0.85 - 0.58 * front)],
    ]
  }
  const side = bone >= 8 ? 1 : 0
  const part = bone - 2 - 6 * side
  if (part === 0) return [[3 * (3 + side), 0.72 * band(y, 0.29, 0.405, 0.53)]]
  if (part === 1) return [[3 * (5 + side), 0.63 * band(y, 0.064, 0.197, 0.286)]]
  if (part === 3) return [[3 * (7 + side), 0.74 * band(y, 0.621, 0.696, 0.798)]]
  if (part === 4) return [[3 * (9 + side), 0.55 * band(z, 0.006, 0.073, 0.148)]]
  return []
}

function parts(profile, vertexStride, hands) {
  const data = readFileSync(new URL(profile.name + '.bin', walk))
  if (data.toString('ascii', 0, 4) !== 'LGW1') throw new Error('Missing LGW1 surface')
  const count = data.readUInt32LE(4)
  const vertices = new Array(count)
  const regions = profile.limbs.flatMap(({ s, elbow, wrist }) => {
    const start = new Vector3(...elbow)
    const axis = new Vector3(...wrist).sub(start)
    const side = s > 0 ? 'left' : 'right'
    if (hands) return [{ side, part: 'palmAndFingers', start, axis, low: 1.02, high: 2, candidates: 0, vertices: [] }]
    return [
      { side, part: 'elbow', start, axis, low: -0.23, high: 0.25, candidates: 0, vertices: [] },
      { side, part: 'midForearm', start, axis, low: 0.25, high: 0.75, candidates: 0, vertices: [] },
    ]
  })
  for (let i = 0; i < count; i++) {
    const p = 8 + i * 12
    const a = data[p + 9], b = data[p + 10], blend = data[p + 11] / 255
    // bake.mjs gives torso vertices the pelvis/torso pair even when the
    // weight is entirely on the torso. Head vertices have the torso alone.
    const isTorso = a === 0 && b === 1
    const isLeg = (a >= 2 && a <= 4) || (a >= 8 && a <= 10)
    const isArm = (a >= 5 && a <= 7) || (a >= 11 && a <= 13)
    if (!isArm && !(hands ? isLeg : isTorso)) continue
    const rest = new Vector3(data.readInt16LE(p), data.readInt16LE(p + 2), data.readInt16LE(p + 4)).divideScalar(20000)
    let region
    if (isArm) {
      const side = a >= 11 ? 'right' : 'left'
      region = regions.find(r => {
        if (r.side !== side) return false
        const toPoint = rest.clone().sub(r.start)
        const t = toPoint.dot(r.axis) / r.axis.lengthSq()
        return t >= r.low && t < r.high &&
          (hands || toPoint.addScaledVector(r.axis, -Math.max(0, t)).lengthSq() <= 0.065 ** 2)
      })
      if (!region || region.candidates++ % vertexStride !== 0) continue
    }
    const tissue = isTorso ? tissueWeights(a, rest) : [
      ...tissueWeights(a, rest).map(([index, weight]) => [index, weight * (1 - blend)]),
      ...tissueWeights(b, rest).map(([index, weight]) => [index, weight * blend]),
    ]
    const vertex = { rest, a, b, blend, tissue, point: new Vector3() }
    if (!isArm) vertices[i] = vertex
    else region.vertices.push(vertex)
  }
  // Keep left and right legs closed and separate for the parity test.
  const triangles = hands ? [[], []] : [[]]
  for (let i = 8 + count * 12; i < data.length; i += 6) {
    const first = vertices[data.readUInt16LE(i)]
    const b = vertices[data.readUInt16LE(i + 2)]
    const c = vertices[data.readUInt16LE(i + 4)]
    if (!first || !b || !c) continue
    const group = hands && first.a >= 8 ? 1 : 0
    triangles[group].push([first.point, b.point, c.point])
  }
  if (triangles.some(t => !t.length) || regions.some(r => !r.vertices.length)) throw new Error('Missing target or arm geometry')
  return { target: vertices.filter(Boolean), triangles, regions }
}

const cellKey = (y, z) => y + ',' + z

// Bin projected triangle bounds, then intersect an X-parallel ray with
// every candidate triangle by solving its barycentric coordinates in YZ.
function indexTriangles(triangles) {
  const grid = new Map()
  for (const tri of triangles) {
    const [a, b, c] = tri
    const by = b.y - a.y, bz = b.z - a.z, cy = c.y - a.y, cz = c.z - a.z
    const determinant = by * cz - bz * cy
    if (Math.abs(determinant) < 1e-12) continue
    const face = { a, b, c, by, bz, cy, cz, inverse: 1 / determinant }
    const maxY = Math.floor(Math.max(a.y, b.y, c.y) / cell)
    const maxZ = Math.floor(Math.max(a.z, b.z, c.z) / cell)
    for (let y = Math.floor(Math.min(a.y, b.y, c.y) / cell); y <= maxY; y++) {
      for (let z = Math.floor(Math.min(a.z, b.z, c.z) / cell); z <= maxZ; z++) {
        const key = cellKey(y, z)
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(face)
      }
    }
  }
  return grid
}

function clearance(grid, point, hits) {
  hits.length = 0
  const candidates = grid.get(cellKey(Math.floor(point.y / cell), Math.floor(point.z / cell)))
  if (!candidates) return Infinity
  for (const { a, b, c, by, bz, cy, cz, inverse } of candidates) {
    const y = point.y - a.y, z = point.z - a.z
    const u = (y * cz - z * cy) * inverse
    const v = (by * z - bz * y) * inverse
    if (u >= 0 && v >= 0 && u + v <= 1) hits.push(a.x + u * (b.x - a.x) + v * (c.x - a.x))
  }
  hits.sort((a, b) => a - b)
  let nearest = Infinity
  let right = 0
  let crossings = 0
  for (let i = 0; i < hits.length; i++) {
    nearest = Math.min(nearest, Math.abs(hits[i] - point.x))
    if (i > 0 && hits[i] - hits[i - 1] <= 1e-7) continue
    crossings++
    if (hits[i] > point.x) right++
  }
  // A tangency or seam can leave an odd number of distinct hits. That
  // ray has no reliable inside/outside classification.
  if (crossings % 2) return Infinity
  return right % 2 === 0 ? nearest : -nearest
}

/**
 * Test posed arm vertices against the torso, or each hand against its leg, in stature units
 * until reporting lateral distances in mm. Null means no sampled ray in
 * that region crossed the torso. This samples vertices and frames, so it
 * can miss a contact that falls strictly between both.
 */
export function measureFreeClearance(profile, options = {}) {
  const {
    speed = 1.15, compliance = 1.65, frameStride = 6, vertexStride = 4,
    series = trial(profile, { free: true, kg: 0, record: true, speed, compliance }).series,
    firstFrame = 0, lastFrame = series.length - 1, tissue = true, hands = false,
  } = options
  if (![frameStride, vertexStride].every(n => Number.isInteger(n) && n > 0) ||
    ![firstFrame, lastFrame].every(Number.isInteger) ||
    firstFrame < 0 || lastFrame >= series.length || lastFrame < firstFrame)
    throw new RangeError('Invalid frame range or sampling stride')

  const { target, triangles, regions } = parts(profile, vertexStride, hands)
  const bind = bindFigure(profile, { free: true })
  const matrices = Array.from({ length: 14 }, () => new Matrix4())
  const temp = new Vector3()
  const hits = []
  function pose(vertex, response) {
    const { rest, point, a, b, blend } = vertex
    point.copy(rest).applyMatrix4(matrices[a])
    if (blend) point.lerp(temp.copy(rest).applyMatrix4(matrices[b]), blend)
    if (!response) return
    for (const [index, weight] of vertex.tissue) {
      point.addScaledVector(temp.fromArray(response, index), weight / profile.height)
    }
  }
  const summaries = regions.map(({ side, part, vertices, candidates }) => ({
    side, part, vertices: vertices.length, candidates, framesWithOverlap: 0,
    minLateralMm: null, frame: null, pointM: null,
  }))
  let frames = 0
  for (let i = firstFrame; i <= lastFrame; i += frameStride) {
    const frame = series[i]
    const bones = bind(frame)
    matrices.forEach((matrix, bone) => matrix.fromArray(bones, 16 * bone))
    const response = tissue ? frame.offset : null
    if (tissue && response?.length !== 33) throw new Error('Expected 11 tissue offsets in frame ' + i)
    for (const vertex of target) pose(vertex, response)
    const grids = triangles.map(indexTriangles)
    for (const [index, region] of regions.entries()) {
      const grid = grids[hands && region.side === 'right' ? 1 : 0]
      const summary = summaries[index]
      let overlap = false
      for (const vertex of region.vertices) {
        pose(vertex, response)
        const mm = 1000 * profile.height * clearance(grid, vertex.point, hits)
        if (mm < -0.05) overlap = true
        if (Number.isFinite(mm) && (summary.minLateralMm === null || mm < summary.minLateralMm)) {
          summary.minLateralMm = mm
          summary.frame = i
          summary.pointM = vertex.point.toArray().map(value => value * profile.height)
        }
      }
      if (overlap) summary.framesWithOverlap++
    }
    frames++
  }
  return {
    name: profile.name, frames, tissue, firstFrame, lastFrame, frameStride, vertexStride,
    ...(hands ? { legTriangles: triangles[0].length + triangles[1].length } : { torsoTriangles: triangles[0].length }),
    regions: summaries,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const unfitted = process.argv.includes('--unfitted')
  const hands = process.argv.includes('--hands')
  const [names = 'all', frameStride = '6', vertexStride = '4', speed = '1.15', compliance = '1.65'] =
    process.argv.slice(2).filter(arg => arg !== '--unfitted' && arg !== '--hands')
  const cast = JSON.parse(readFileSync(new URL('cast.json', walk)))
  const requested = names === 'all' ? cast.map(p => p.name) : names.split(',')
  for (const name of requested) {
    const profile = cast.find(p => p.name === name)
    if (!profile) throw new Error('Unknown profile ' + name)
    if (unfitted) delete profile.swingFit
    const result = measureFreeClearance(profile, {
      frameStride: +frameStride, vertexStride: +vertexStride, speed: +speed, compliance: +compliance, hands,
    })
    console.log(JSON.stringify({ speed: +speed, compliance: +compliance, ...result }))
  }
}
