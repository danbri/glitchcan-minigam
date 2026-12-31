// Bake frictionless scapulothoracic contact from the bone SDFs.
// The fitted girdle has two parallel hinge axes per side. Work in the
// chest frame, so the gap depends on just two angles. No pose inputs.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { readBricks } from '../../src/engine/brick-sdf.js'
import rig from '../../src/engine/ana/bone-rig.json' with { type: 'json' }

const radians = Math.PI / 180
const target = new URL('../../src/engine/characters/muscle-body/scapular-contact.json', import.meta.url)

// Linear zero crossings on all grid edges, visiting each edge once.
function surface(b) {
  const points = []
  const [nx, ny] = b.size
  for (const [i, id] of b.map.entries()) {
    if (id < 2) continue
    const samples = b.kept[id - 2]
    const block = [i % nx, Math.floor(i / nx) % ny, Math.floor(i / (nx * ny))]
    for (let k = 0; k < 512; k++) {
      const p = [k % 8, (k >> 3) % 8, k >> 6]
      const j = p[0] + 9 * p[1] + 81 * p[2]
      for (let r = 0; r < 3; r++) {
        const a = samples[j], z = samples[j + [1, 9, 81][r]]
        if ((a < 0) === (z < 0)) continue
        points.push(p.map((v, d) => b.lo[d] + b.h * (8 * block[d] + v + (d === r ? a / (a - z) : 0))))
      }
    }
  }
  return points
}

export async function scapularGap() {
  const file = await readHeadSdf(readFileSync(new URL('../../public/characters/ana-body-bones.bin', import.meta.url)))
  const blade = file.bodies.find(b => b.name === 'scapula')
  const chest = file.bodies.filter(b => b.name === 'chest')
  const points = surface(blade)
  const { sc, ac } = rig
  // Mirror the blade, sample the full (asymmetric) thorax on both sides.
  // Rotate about AC first, then about SC, as in hand.rs::attach_girdles.
  function distance(q) {
    let nearest = chest[0].band
    for (const rib of chest) {
      if (q.some((x, j) => x < rib.lo[j] || x >= rib.lo[j] + 8 * rib.h * rib.size[j])) continue
      nearest = Math.min(nearest, readBricks(rib, q))
    }
    return nearest
  }
  // Independent replay with the actual world palette. No inferred angles
  // or fitted pivots enter this measurement. Distances saturate at band.
  function measured(side, trunk, shoulder) {
    const scale2 = trunk[0]**2 + trunk[1]**2 + trunk[2]**2
    let nearest = Infinity
    for (const [x, y, z] of points) {
      const d = [0, 4, 8].map(i => shoulder[i]*x + shoulder[i+1]*y
        + shoulder[i+2]*z*(1-2*side) + shoulder[i+3] - trunk[i+3])
      const local = [0, 1, 2].map(j => (trunk[j]*d[0] + trunk[j+4]*d[1] + trunk[j+8]*d[2]) / scale2)
      nearest = Math.min(nearest, distance(local))
    }
    return nearest
  }
  function gap(side, elevation, upward, stride = 1) {
    const c = Math.cos(elevation), s = Math.sin(elevation)
    const C = Math.cos(elevation + upward), S = Math.sin(elevation + upward)
    const dy = ac[1] - sc[1], dz = ac[2] - sc[2]
    const y = sc[1] + c * dy + s * dz, z = sc[2] - s * dy + c * dz
    let nearest = Infinity
    for (let i = 0; i < points.length; i += stride) {
      const p = points[i], v = p[1] - ac[1], w = p[2] - ac[2]
      const q = [p[0], y + C * v + S * w, (1 - 2 * side) * (z - S * v + C * w)]
      nearest = Math.min(nearest, distance(q))
    }
    return nearest
  }
  return { gap, measured, margin: blade.h, count: points.length }
}

// Two supporting lines approximate the curved minimum elevation. Each
// row is elevation + slope * upward >= intercept. Pick the least excess
// squared clearance covering all boundary samples on each interval.
function fit(samples) {
  let best
  for (let split = 2; split < samples.length - 1; split++) {
    const rows = [samples.slice(0, split), samples.slice(split)].map(group => {
      let line
      for (let j = 0; j <= 200; j++) {
        const slope = j / 200
        const values = group.map(([x, y]) => y + x * slope)
        const intercept = Math.max(...values)
        const cost = values.reduce((s, v) => s + (intercept - v) ** 2, 0)
        if (!line || cost < line.cost) line = { slope, intercept, cost }
      }
      return [line.slope, line.intercept]
    })
    const cost = samples.reduce((s, [x, y]) => s + (Math.max(...rows.map(([a, b]) => b - x * a)) - y) ** 2, 0)
    if (!best || cost < best.cost) best = { rows, cost }
  }
  return best.rows
}

async function bake() {
  const { gap, margin, count } = await scapularGap()
  const sides = []
  for (const side of [0, 1]) {
    const samples = []
    for (let deg = -8; deg <= 31; deg++) {
      const x = deg * radians
      let lo = -10 * radians, hi = 27 * radians
      // Coarse search, then verify the boundary on the full surface.
      for (let k = 0; k < 10; k++) {
        const mid = (lo + hi) / 2
        if (gap(side, mid, x, 12) < margin) lo = mid
        else hi = mid
      }
      while (gap(side, hi, x) < margin) {
        hi += .1 * radians
        if (hi > 27 * radians) throw Error('No scapular clearance')
      }
      samples.push([x, hi])
    }
    const rows = fit(samples)
    const low = Math.min(...samples.map(([x]) => gap(side, Math.max(...rows.map(([a,b]) => b - a*x)), x)))
    console.log({ side, count, rows, low })
    if (low < margin - 1e-6 || rows.some(([, b]) => b >= 0)) throw Error('Invalid scapular contact fit')
    sides.push(rows)
  }
  writeFileSync(target, JSON.stringify({ margin, sides }, null, 2) + '\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await bake()
