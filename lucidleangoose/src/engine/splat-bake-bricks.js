// Incremental narrow band for bounded fields. Inspired by Dreams' editable
// distance blocks. Each brick owns 8³ cells and a shared face of samples at
// the positive end of each axis. Samples use GLOBAL lattice coordinates so
// adjacent bricks get identical answers even when built on different frames.
import { Vector3 } from 'three'
import { sampleField } from './field-sample.js'

const SIDE = 8
// Maximum retained typed data per cache, excluding operand keys and metadata.
const CACHE_BYTES = 16 * 1024 * 1024
const histories = new WeakMap()
/** One reusable bake domain. stats.samples counts distance lattice probes. */
export function createSplatBakeCache() {
  return {
    get stats() {
      return histories.get(this)?.stats
    },
    clear() {
      histories.delete(this)
    },
  }
}
const recent = createSplatBakeCache()

// Snapshot before yielding so animation cannot change a partially baked
// pose. Compare the actual operands, not counters tied to one compilation.
// This enables reuse after a node edit reconstructs the whole program.
function region(source, { origin, h, nx, ny, nz }) {
  const shapes = source.shapes.map((s) => {
    const copy = { ...s }
    for (const [name, value] of Object.entries(s)) if (value?.clone) copy[name] = value.clone()
    return copy
  })
  const { op, k } = source
  const lo = source.bounds.min
    .clone()
    .sub(origin)
    .divideScalar(h)
    .floor()
    .addScalar(-2)
    .max(new Vector3())
  const hi = source.bounds.max
    .clone()
    .sub(origin)
    .divideScalar(h)
    .ceil()
    .addScalar(2)
    .min(new Vector3(nx - 1, ny - 1, nz - 1))
  const geometry = JSON.stringify([
    op,
    k,
    lo,
    hi,
    shapes.map((s) => [s.type, s.center, s.size, s.quat.toArray(), s.a, s.b, s.c]),
  ])
  const paint = JSON.stringify(shapes.map((s) => [s.layerId, s.color, s.endColor, s.emit]))
  return {
    lo,
    hi,
    geometry,
    paint,
    groups: [{ op, k, shapes }],
    parts: shapes.map((s) => ({ groups: [{ shapes: [s] }] })),
  }
}

function partition(program, grid) {
  const { nx, ny, nz, h } = grid
  const bricks = new Map()
  const panels = []
  for (const source of program.visibleGroups ?? program.groups) {
    const g = region(source, grid)
    const { lo, hi } = g
    const shapes = g.groups[0].shapes
    if (shapes.length === 1 && shapes[0].type === 'membrane' && shapes[0].size.x < h) {
      panels.push({ groups: [g], panel: shapes[0] })
      continue
    }
    // A vertex on a boundary belongs to both adjoining bricks.
    const first = (n) => Math.max(0, Math.floor((n - 1) / SIDE) * SIDE)
    for (let z = first(lo.z); z <= hi.z && z < nz - 1; z += SIDE)
      for (let y = first(lo.y); y <= hi.y && y < ny - 1; y += SIDE)
        for (let x = first(lo.x); x <= hi.x && x < nx - 1; x += SIDE) {
          const id = x + nx * (y + ny * z)
          let b = bricks.get(id)
          if (!b) {
            b = {
              x,
              y,
              z,
              nx: Math.min(SIDE + 1, nx - x),
              ny: Math.min(SIDE + 1, ny - y),
              nz: Math.min(SIDE + 1, nz - z),
              groups: [],
            }
            bricks.set(id, b)
          }
          b.groups.push(g)
        }
  }
  // Traverse in spatial order. A neighbouring block can reuse its negative
  // face, including at edges where three face-sharing blocks meet.
  const ordered = new Map([...bricks].sort(([a], [b]) => a - b))
  panels.forEach((panel, i) => ordered.set(-i - 1, panel))
  return ordered
}

function sampleBrick(grid, brick, id, bricks, stats) {
  const { origin, h } = grid
  const { x, y, z, nx, ny, nz, groups } = brick
  const values = new Float32Array(nx * ny * nz).fill(Infinity)
  const winners = new Uint16Array(values.length)
  const p = new Vector3()
  // Local winner IDs allow geometry reuse when an unrelated layer changes
  // the global group order. Translate only IDs crossing a brick boundary.
  for (let i = 0; i < groups.length; i++) groups[i].localIndex = i
  function share(neighbor, to, from) {
    const { values: field, winners: ids } = neighbor.face
    values[to] = field[from]
    if (field[from] !== Infinity) winners[to] = neighbor.groups[ids[from]].localIndex
  }
  const left = x > 0 && bricks.get(id - SIDE)
  const below = y > 0 && bricks.get(id - grid.nx * SIDE)
  const back = z > 0 && bricks.get(id - grid.nx * grid.ny * SIDE)
  if (left?.face) for (let i = 0; i < ny * nz; i++) share(left, i * nx, (i + 1) * left.nx - 1)
  if (below?.face)
    for (let k = 0; k < nz; k++)
      for (let i = 0; i < nx; i++) share(below, nx * ny * k + i, ((k + 1) * below.ny - 1) * nx + i)
  if (back?.face) for (let i = 0; i < nx * ny; i++) share(back, i, (back.nz - 1) * nx * ny + i)
  const startX = x + (left?.face ? 1 : 0),
    startY = y + (below?.face ? 1 : 0),
    startZ = z + (back?.face ? 1 : 0)
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i]
    const x0 = Math.max(startX, g.lo.x),
      x1 = Math.min(x + nx - 1, g.hi.x)
    const y0 = Math.max(startY, g.lo.y),
      y1 = Math.min(y + ny - 1, g.hi.y)
    const z0 = Math.max(startZ, g.lo.z),
      z1 = Math.min(z + nz - 1, g.hi.z)
    stats.samples += (x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1)
    for (let c = z0; c <= z1; c++)
      for (let b = y0; b <= y1; b++) {
        let index = x0 - x + nx * (b - y + ny * (c - z))
        for (let a = x0; a <= x1; a++, index++) {
          p.set(a, b, c).multiplyScalar(h).add(origin)
          const d = sampleField(g, p)
          if (d < values[index]) {
            values[index] = d
            winners[index] = i
          }
        }
      }
  }
  // Empty and fully solid bricks retain just the ordered operand signatures.
  brick.face = { values, winners }
  if (!values.some((d) => d < 0) || values.every((d) => d < 0)) return null
  return brick.face
}

const same = (prior, groups, k) =>
  prior?.length === groups.length && groups.every((g, i) => g[k] === prior[i])

// Commit a new cache only after processing the complete pose. A cancellation
// or caller mutating their returned asset never tears a previous snapshot.
export async function* bakeBricks(program, grid, cache = recent, signal, extract) {
  if (cache === true) cache = recent
  if (cache && typeof cache !== 'object') throw new TypeError('Expected a splat bake cache')
  const domain = JSON.stringify([grid.nx, grid.ny, grid.nz, grid.origin, grid.h, grid.box])
  const last = histories.get(cache)
  const prior = last?.domain === domain ? last.entries : null
  const entries = new Map()
  const stats = {
    bricks: 0,
    reused: 0,
    repainted: 0,
    resampled: 0,
    samples: 0,
    surfaceBricks: 0,
    panels: 0,
    bytes: 0,
  }
  let deadline = performance.now() + 8
  const bricks = partition(program, grid)
  for (const [id, brick] of bricks) {
    signal?.throwIfAborted()
    stats.bricks++
    const { groups, panel } = brick
    if (panel) stats.panels++
    const old = prior?.get(id)
    const unchanged = same(old?.geometry, groups, 'geometry')
    let entry = old
    if (unchanged && same(old.paint, groups, 'paint')) {
      stats.reused++
    } else {
      if (unchanged) stats.repainted++
      else stats.resampled++
      const samples = panel
        ? null
        : unchanged
          ? old.samples
          : sampleBrick(grid, brick, id, bricks, stats)
      const records = panel || samples ? extract(brick, samples) : null
      entry = {
        geometry: groups.map((g) => g.geometry),
        paint: groups.map((g) => g.paint),
        samples,
        records,
      }
    }
    if (entry.samples) {
      brick.face = entry.samples
      stats.surfaceBricks++
    }
    let bytes = (entry.samples?.values.byteLength ?? 0) + (entry.samples?.winners.byteLength ?? 0)
    if (entry.records) {
      for (const rows of entry.records.values()) bytes += rows.byteLength
      yield entry.records
    }
    if (cache && stats.bytes + bytes <= CACHE_BYTES) {
      stats.bytes += bytes
      entries.set(id, entry)
    }
    if (performance.now() > deadline) {
      await new Promise((resume) => setTimeout(resume, 0))
      signal?.throwIfAborted()
      deadline = performance.now() + 8
    }
  }
  signal?.throwIfAborted()
  if (cache && stats.bytes) histories.set(cache, { domain, entries, stats: Object.freeze(stats) })
}
