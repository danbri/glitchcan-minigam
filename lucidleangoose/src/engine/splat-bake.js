// Lucid's SDF-to-Gaussians workflow. Author the field, then freeze a pose
// for the splat renderer. No proxy mesh, screen capture or camera occlusion.
import { Box3, Color, Quaternion, Vector3 } from 'three'
import { sampleField } from './field-sample.js'
import { lowerLucid } from './gpu-lucid.js'
import { createFieldWGSL } from './wgsl.js'
import { fittedSplat, splatAsset } from './splat-library.js'
import { MAX_SPLATS } from './splat-formats.js'
import { bakeBricks } from './splat-bake-bricks.js'
import { bakeEdges } from './bake-plan.js'
export { createSplatBakeCache } from './splat-bake-bricks.js'

const V = Vector3
const zAxis = new V(0, 0, 1)
const key = new V(-0.42, 0.84, 0.54).normalize()
const pause = () => new Promise((resume) => setTimeout(resume, 0))

function gridFor(actor, resolution, bounds) {
  if (!Number.isInteger(resolution) || resolution < 8 || resolution > 112)
    throw new RangeError('Choose a resolution of 8–112 cells')
  let box = bounds ?? actor.boundingBox ?? actor.geometry?.boundingBox
  if (actor.lucidField && !bounds) {
    // Lucid also supports infinite fields. Frame those with the authored
    // camera target and radius, excluding the optional gallery floor.
    const r = actor.material.uniforms.lcRadius.value
    box = new Box3().setFromCenterAndSize(box.getCenter(new V()), new V().setScalar(2.6 * r))
  }
  if (!box?.isBox3 || box.isEmpty()) throw new Error('No visible field to bake')
  const size = box.getSize(new V())
  const h = Math.max(...size.toArray()) / resolution
  if (!(h > 0 && Number.isFinite(h))) throw new Error('Expected finite field bounds')
  // Keep one exterior sample on both sides. Centre the domain so mirrored
  // features have equal sampling density.
  const [nx, ny, nz] = size.toArray().map((s) => Math.ceil(s / h) + 3)
  const origin = box.getCenter(new V()).addScaledVector(new V(nx - 1, ny - 1, nz - 1), -h * 0.5)
  return { nx, ny, nz, h, origin, count: nx * ny * nz, box: box.clone() }
}

// Freeze uniforms before the first await. Each lattice vertex is evaluated
// once on WebGPU, with the same compiler and active layers as the viewport.
async function gpuSamples(device, actor, grid) {
  if (!device) throw new Error('Baking a Lucid graph requires WebGPU')
  let code, params
  if (actor.lucidField) {
    const field = lowerLucid(actor.lucidField)
    code = field.code
    params = new Float32Array(field.names.length * 4)
    field.names.forEach((name, i) => {
      const v = actor.material.uniforms[name].value
      if (Array.isArray(v)) params.set(v, 4 * i)
      else params[4 * i] = v
    })
  } else {
    const field = createFieldWGSL(actor.toGraph())
    code = field.code + '\nfn lucidMap(p:vec3f)->vec4f{return field(p).wxyz;}'
    params = field.data
  }
  const { nx, ny, origin, h, count } = grid
  const size = count * 16
  const module = device.createShaderModule({
    label: 'SDF → Gaussian field samples',
    code:
      code +
      /* wgsl */ `
    @group(0) @binding(1) var<storage,read_write> samples:array<vec4f>;
    @compute @workgroup_size(64)
    fn bakeField(@builtin(global_invocation_id) id:vec3u) {
      let i = id.x;
      if(i >= arrayLength(&samples)) { return; }
      let q = vec3u(i % ${nx}u, (i / ${nx}u) % ${ny}u, i / ${nx * ny}u);
      let p = vec3f(${origin.toArray().join(',')}) + vec3f(q) * ${h};
      samples[i] = lucidMap(p);
    }
  `,
  })
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module, entryPoint: 'bakeField' },
  })
  const buffers = []
  function buffer(size, usage) {
    const b = device.createBuffer({ size, usage })
    buffers.push(b)
    return b
  }
  try {
    const output = buffer(size, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC)
    const read = buffer(size, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST)
    const entries = [{ binding: 1, resource: { buffer: output } }]
    if (params.length) {
      const uniform = buffer(params.byteLength, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
      device.queue.writeBuffer(uniform, 0, params)
      entries.push({ binding: 0, resource: { buffer: uniform } })
    }
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries })
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(count / 64))
    pass.end()
    encoder.copyBufferToBuffer(output, 0, read, 0, size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    return { values: new Float32Array(read.getMappedRange().slice(0)) }
  } finally {
    for (const b of buffers) b.destroy()
  }
}

function partName(s) {
  return (
    s.layerId
      ?.slice(1)
      .split('/')
      .map((n) => n.replaceAll('~1', '/').replaceAll('~0', '~'))
      .join(' / ') || 'Surface'
  )
}

function pigment(s, p, out) {
  out.copy(s.color)
  if (s.endColor) {
    const ab = new V().subVectors(s.c, s.a)
    const t = new V().subVectors(p, s.a).dot(ab) / Math.max(1e-20, ab.lengthSq())
    out.lerp(s.endColor, Math.max(0, Math.min(1, t)))
  }
  return out.multiplyScalar(1 + Math.max(0, s.emit))
}

// Matching the field shader, cutters inherit the uncut pigment. A smooth
// union mixes the two pigments with the same weight as its distance.
function paint(group, p, rgb) {
  const { shapes, op, k } = group.groups[0]
  let owner = shapes[0]
  pigment(owner, p, rgb)
  if (shapes.length > 1 && (op === 'union' || op === 'smoothUnion')) {
    let d = sampleField(group.parts[0], p)
    const color = new V()
    for (let j = 1; j < shapes.length; j++) {
      const b = sampleField(group.parts[j], p)
      const t = k > 0 ? Math.min(1, Math.max(0, 0.5 + (0.5 * (d - b)) / k)) : Number(d > b)
      if (t > 0) rgb.lerp(pigment(shapes[j], p, color), t)
      if (t > 0.5) owner = shapes[j]
      d = d * (1 - t) + b * t - k * t * (1 - t)
    }
  }
  return partName(owner)
}

const corners = Array.from({ length: 8 }, (_, i) => new V(i & 1, (i >> 1) & 1, i >> 2))

// A thin, finite SDF panel can lie entirely between two sample planes.
// Cover its medial triangle directly, retaining the authored thickness.
function panelSamples(s, { h, box }, emit) {
  let { a, b, c } = s
  if (c.distanceToSquared(a) > a.distanceToSquared(b)) [b, c] = [c, b]
  if (b.distanceToSquared(c) > a.distanceToSquared(b)) [a, c] = [c, a]
  const ab = new V().subVectors(b, a)
  const n = new V().crossVectors(ab, new V().subVectors(c, a))
  if (n.lengthSq() < 1e-18) return
  const rows = Math.ceil(n.length() / ab.length() / h)
  if ((rows * ab.length()) / h > MAX_SPLATS * 2) throw new RangeError('Use wider field bounds')
  n.normalize()
  if (n.y < 0) n.negate()
  const p = new V()
  for (let i = 0; i < rows; i++) {
    const t = (i + 0.5) / rows
    const count = Math.ceil(((1 - t) * ab.length()) / h)
    for (let j = 0; j < count; j++) {
      p.lerpVectors(a, c, t).addScaledVector(ab, ((1 - t) * (j + 0.5)) / count)
      if (box.containsPoint(p)) emit(partName(s), p, n, s.color, Math.max(h * 0.11, s.size.x * 0.63))
    }
  }
}

function recorder(h) {
  const buckets = new Map()
  const color = new Color(),
    q = new Quaternion()
  let count = 0
  function emit(part, p, n, rgb, depth = h * 0.15) {
    if (++count > MAX_SPLATS) throw new RangeError('Reduce the bake resolution')
    if (!buckets.has(part)) buckets.set(part, [])
    q.setFromUnitVectors(zAxis, n)
    const light = 0.39 + 0.16 * n.y + 0.8 * Math.max(0, n.dot(key))
    color.setRGB(rgb.x, rgb.y, rgb.z).multiplyScalar(light).convertLinearToSRGB()
    const sat = (n) => Math.min(1, Math.max(0, n))
    buckets
      .get(part)
      .push(
        p.x,
        p.y,
        p.z,
        q.x,
        q.y,
        q.z,
        q.w,
        h * 0.64,
        h * 0.64,
        depth,
        sat(color.r),
        sat(color.g),
        sat(color.b),
        0.96,
      )
  }
  return {
    emit,
    finish() {
      for (const [key, rows] of buckets) buckets.set(key, new Float32Array(rows))
      return buckets
    },
  }
}

// Even bits of a cell mask, in y,z order. Slides one column along x.
// Bake.slidingMask verifies the combination below for all 256 sign choices.
function column(values, i, dy, dz) {
  return (
    +(values[i] < 0) +
    4 * (values[i + dy] < 0) +
    16 * (values[i + dz] < 0) +
    64 * (values[i + dy + dz] < 0)
  )
}

export function surfaceCells(grid, block, { values, winners }, emit, start = 0, end = block.nz - 1) {
  const { origin, h } = grid
  const { nx, ny, x: x0 = 0, y: y0 = 0, z: z0 = 0, groups } = block
  const stride = winners ? 1 : 4
  const dy = nx * stride,
    dz = dy * ny
  const offsets = corners.map((c) => stride * (c.x + nx * (c.y + ny * c.z)))
  const d = new Float64Array(8)
  const p = new V(),
    edge = new V(),
    n = new V(),
    rgb = new V()
  for (let z = start; z < end; z++) {
    for (let y = 0; y < ny - 1; y++) {
      let base = y * dy + z * dz
      let left = column(values, base, dy, dz)
      for (let x = 0; x < nx - 1; x++, base += stride) {
        const right = column(values, base + stride, dy, dz)
        const mask = left + 2 * right
        left = right
        if (!mask || mask === 255) continue
        for (let i = 0; i < 8; i++) d[i] = values[base + offsets[i]]
        // Surface nets without triangles. Average all edge crossings in the
        // cell and orient the narrow Gaussian axis along its SDF gradient.
        n.set(
          d[1] - d[0] + d[3] - d[2] + d[5] - d[4] + d[7] - d[6],
          d[2] - d[0] + d[3] - d[1] + d[6] - d[4] + d[7] - d[5],
          d[4] - d[0] + d[5] - d[1] + d[6] - d[2] + d[7] - d[3],
        )
        if (!(n.lengthSq() > 0 && Number.isFinite(n.lengthSq()))) continue
        n.normalize()
        p.set(0, 0, 0)
        let closest = Infinity,
          best = 0
        const edges = bakeEdges[mask]
        for (let j = 0; j < edges.length; j++) {
          const a = edges[j] >>> 3,
            b = edges[j] & 7
          const t = d[a] / (d[a] - d[b])
          p.add(edge.lerpVectors(corners[a], corners[b], t))
          const i = t < 0.5 ? a : b
          if (Math.abs(d[i]) < closest) {
            closest = Math.abs(d[i])
            best = base + offsets[i]
          }
        }
        p.multiplyScalar(1 / edges.length)
          .add(edge.set(x + x0, y + y0, z + z0))
          .multiplyScalar(h)
          .add(origin)
        if (!grid.box.containsPoint(p)) continue
        const part = winners ? paint(groups[winners[best]], p, rgb) : 'Surface'
        if (!winners) rgb.fromArray(values, best + 1)
        emit(part, p, n, rgb)
      }
    }
  }
}

async function* bakeGPU(device, actor, grid, signal) {
  const samples = await gpuSamples(device, actor, grid)
  signal?.throwIfAborted()
  const output = recorder(grid.h)
  let deadline = performance.now() + 8
  for (let z = 0; z < grid.nz - 1; z++) {
    surfaceCells(grid, grid, samples, output.emit, z, z + 1)
    if (performance.now() > deadline) {
      await pause()
      signal?.throwIfAborted()
      deadline = performance.now() + 8
    }
  }
  yield output.finish()
}

async function assemble(name, chunks) {
  const buckets = new Map()
  let count = 0
  for await (const records of chunks)
    for (const [part, rows] of records) {
      count += rows.length / 14
      if (count > MAX_SPLATS) throw new RangeError('Reduce the bake resolution')
      if (!buckets.has(part)) buckets.set(part, [])
      buckets.get(part).push(rows)
    }
  if (!count)
    throw new Error('No surface crossings. Show a field layer or increase the bake resolution.')
  const data = new Float32Array(count * 14)
  const parts = []
  let cursor = 0
  for (const [name, records] of buckets) {
    const start = cursor / 14
    for (const rows of records) {
      data.set(rows, cursor)
      cursor += rows.length
    }
    parts.push({ name, start, count: cursor / 14 - start })
  }
  return { ...splatAsset(name, data), parts }
}

/**
 * Freeze the current local pose and retain the authoring graph for reuse.
 * Bounded actors reuse the most recent bake. Pass a createSplatBakeCache()
 * handle for independent histories or false for a fresh sample. Setting a
 * fixed local Box3 in bounds keeps the lattice stable on extent edits.
 */
export async function bakeSplats(
  actor,
  { device, name = actor.name || 'SDF', resolution = 64, bounds, signal, cache } = {},
) {
  signal?.throwIfAborted()
  const grid = gridFor(actor, resolution, bounds)
  const source = actor.toLucid?.() ?? actor.toGraph?.()
  function extract(brick, samples) {
    const output = recorder(grid.h)
    if (brick.panel) panelSamples(brick.panel, grid, output.emit)
    else surfaceCells(grid, brick, samples, output.emit)
    return output.finish()
  }
  const chunks = actor.program
    ? bakeBricks(actor.program, grid, cache, signal, extract)
    : bakeGPU(device, actor, grid, signal)
  const asset = await assemble(name, chunks)
  signal?.throwIfAborted()
  if (source) asset.source = source
  return asset
}

export async function bakeSplatScene(actor, options) {
  const asset = await bakeSplats(actor, options)
  return {
    meridianWorld: 'splats',
    version: 1,
    title: asset.name,
    assets: [asset],
    objects: [fittedSplat(0, asset)],
  }
}
