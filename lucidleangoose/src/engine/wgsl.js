import { Matrix4 } from 'three'
import { compileSDF } from './sdf-graph.js'
import { DEPTH_FORMAT, REVERSED_Z } from './depth.js'

/**
 * Build a WGSL library for use in a WebGPU fragment or compute shader.
 * The graph compiler emits an expression common to GLSL and WGSL. Both
 * backends consume the exact same vec4-aligned uniform buffer.
 */
export function createFieldWGSL(graph, { group = 0, binding = 0 } = {}) {
  if (![group, binding].every((n) => Number.isSafeInteger(n) && n >= 0)) {
    throw new RangeError('Expected nonnegative integer group and binding')
  }
  const compiled = compileSDF(graph)
  const code = /* wgsl */ `
    @group(${group}) @binding(${binding})
    var<uniform> fields: array<vec4f, ${compiled.data.length / 4}>;

    fn localPoint(p: vec3f, t: vec4f, q: vec4f) -> vec3f {
      let v = (p - t.xyz) / t.w;
      return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
    }
    fn sd_sphere(p: vec3f, s: vec4f) -> f32 { return length(p) - s.x; }
    fn sd_ellipsoid(p: vec3f, s: vec4f) -> f32 {
      return (length(p / s.xyz) - 1.0) * s.w;
    }
    fn sd_box(p: vec3f, s: vec4f) -> f32 {
      let d = abs(p) - s.xyz + vec3f(s.w);
      return length(max(d, vec3f(0))) + min(max(d.x, max(d.y, d.z)), 0.0) - s.w;
    }
    fn sd_torus(p: vec3f, s: vec4f) -> f32 {
      return length(vec2f(length(p.xz) - s.x, p.y)) - s.y;
    }
    fn sd_capsule(p: vec3f, s: vec4f) -> f32 {
      let y = p.y - clamp(p.y, -s.y, s.y);
      return length(vec3f(p.x, y, p.z)) - s.x;
    }
    fn sd_cylinder(p: vec3f, s: vec4f) -> f32 {
      let d = vec2f(length(p.xz), abs(p.y)) - s.xy;
      return length(max(d, vec2f(0))) + min(max(d.x, d.y), 0.0);
    }
    fn op_union(a: vec4f, b: vec4f) -> vec4f { return select(b, a, a.w < b.w); }
    fn op_intersect(a: vec4f, b: vec4f) -> vec4f { return select(b, a, a.w > b.w); }
    fn op_subtract(a: vec4f, b: vec4f) -> vec4f {
      return vec4f(a.rgb, max(a.w, -b.w));
    }
    fn op_smoothUnion(a: vec4f, b: vec4f, k: f32) -> vec4f {
      let h = clamp(0.5 + 0.5 * (b.w - a.w) / k, 0.0, 1.0);
      let value = mix(b, a, h);
      return vec4f(value.rgb, value.w - k * h * (1.0 - h));
    }

    // Return linear RGB and the signed distance in model units.
    fn field(p: vec3f) -> vec4f { return ${compiled.expression}; }

    fn fieldNormal(p: vec3f, epsilon: f32) -> vec3f {
      let d = vec2f(epsilon, -epsilon);
      let n = d.xxx * field(p+d.xxx).w + d.yxy * field(p+d.yxy).w
            + d.yyx * field(p+d.yyx).w + d.xyy * field(p+d.xyy).w;
      return n / max(length(n), 1e-30);
    }

    // Supply a unit direction and a nonnegative ray interval.
    fn traceField(origin: vec3f, direction: vec3f, tMin: f32, tMax: f32,
                  epsilon: f32, steps: u32) -> vec4f {
      var t = tMin;
      for (var i = 0u; i < steps && t <= tMax; i++) {
        let value = field(origin + t * direction);
        if (abs(value.w) < epsilon) { return vec4f(value.rgb, t); }
        t += abs(value.w);
      }
      return vec4f(0, 0, 0, -1);
    }
  `
  return { ...compiled, code }
}

const workgroup = 64
const compute = /* wgsl */ `
  @group(0) @binding(1) var<storage, read> positions: array<vec4f>;
  @group(0) @binding(2) var<storage, read_write> samples: array<vec4f>;

  @compute @workgroup_size(${workgroup})
  fn sampleField(@builtin(global_invocation_id) id: vec3u) {
    if (id.x < arrayLength(&positions)) {
      samples[id.x] = field(positions[id.x].xyz);
    }
  }
`

/**
 * Compile a reusable compute pipeline. encode() keeps samples on-device.
 * sample() is a convenience for CPU callers and includes an async readback.
 */
export async function createFieldSampler(device, graph) {
  const field = createFieldWGSL(graph)
  const module = device.createShaderModule({ label: 'Lucid Goose SDF', code: field.code + compute })
  const pipeline = await device.createComputePipelineAsync({
    label: 'Lucid Goose SDF sampling',
    layout: 'auto',
    compute: { module, entryPoint: 'sampleField' },
  })
  const { maxBufferSize, maxStorageBufferBindingSize, maxComputeWorkgroupsPerDimension } = device.limits
  const maxPoints = Math.min(
    maxBufferSize / 16,
    maxStorageBufferBindingSize / 16,
    maxComputeWorkgroupsPerDimension * workgroup,
  )
  const buffer = (size, usage) => device.createBuffer({ size, usage })
  const uniform = buffer(field.data.byteLength, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST)
  device.queue.writeBuffer(uniform, 0, field.data)
  let disposed = false

  function validate(count) {
    if (disposed) throw new Error('Field sampler has been disposed')
    if (!Number.isInteger(count) || count < 0 || count > maxPoints) {
      throw new RangeError('Expected up to ' + maxPoints + ' positions')
    }
  }

  // Input and output are disjoint GPU storage buffers. The explicit binding
  // sizes keep spare capacity out of arrayLength, including the last workgroup.
  function encode(encoder, input, output, count) {
    validate(count)
    if (!count) return
    const size = count * 16
    if (input === output || input.size < size || output.size < size) {
      throw new RangeError('Expected distinct buffers with 16 bytes per point')
    }
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniform } },
        { binding: 1, resource: { buffer: input, size } },
        { binding: 2, resource: { buffer: output, size } },
      ],
    })
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(count / workgroup))
    pass.end()
  }

  async function sample(points) {
    const nested = Array.isArray(points[0])
    const count = nested ? points.length : points.length / 3
    validate(count)
    if (!count) return new Float32Array()
    const packed = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      const p = nested ? points[i] : points
      const offset = nested ? 0 : i * 3
      if (nested && p?.length !== 3) throw new TypeError('Expected XYZ triples')
      for (let j = 0; j < 3; j++) {
        const value = p[offset + j]
        if (!Number.isFinite(value)) throw new TypeError('Expected finite XYZ coordinates')
        packed[4 * i + j] = value
      }
    }

    const size = packed.byteLength
    const allocated = []
    function temporary(usage) {
      const b = buffer(size, usage)
      allocated.push(b)
      return b
    }
    try {
      const input = temporary(GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
      const output = temporary(GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC)
      const readback = temporary(GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ)
      device.queue.writeBuffer(input, 0, packed)
      const encoder = device.createCommandEncoder()
      encode(encoder, input, output, count)
      encoder.copyBufferToBuffer(output, 0, readback, 0, size)
      device.queue.submit([encoder.finish()])
      await readback.mapAsync(GPUMapMode.READ)
      const result = new Float32Array(readback.getMappedRange()).slice()
      readback.unmap()
      return result
    } finally {
      for (const b of allocated) b.destroy()
    }
  }

  return {
    sample,
    encode,
    maxPoints,
    bounds: field.bounds,
    toGraph: field.toGraph,
    setNodes(patches) {
      validate(0)
      field.setNodes(patches)
      device.queue.writeBuffer(uniform, 0, field.data)
    },
    dispose() {
      disposed = true
      uniform.destroy()
    },
  }
}

// A fullscreen triangle supplies NDC coordinates. Intersect the ray with
// the local box before evaluating the graph, then write projected hit depth.
const raster = (nearZ, farZ) => /* wgsl */ `
  struct View {
    clipFromLocal: mat4x4f,
    localFromClip: mat4x4f,
    lower: vec4f,
    upper: vec4f,
  }
  @group(0) @binding(1) var<uniform> view: View;

  struct Vertex {
    @builtin(position) position: vec4f,
    @location(0) ndc: vec2f,
  }
  @vertex fn screen(@builtin(vertex_index) i: u32) -> Vertex {
    let corners = array(vec2f(-1,-1), vec2f(3,-1), vec2f(-1,3));
    return Vertex(vec4f(corners[i],0,1), corners[i]);
  }

  struct Surface {
    @location(0) color: vec4f,
    @builtin(frag_depth) depth: f32,
  }
  @fragment fn surface(inVertex: Vertex) -> Surface {
    let nearH = view.localFromClip * vec4f(inVertex.ndc, ${nearZ}, 1);
    let farH = view.localFromClip * vec4f(inVertex.ndc, ${farZ}, 1);
    let origin = nearH.xyz / nearH.w;
    let span = farH.xyz / farH.w - origin;
    let direction = normalize(span);
    let inv = 1.0 / select(direction, vec3f(1e-10), abs(direction) < vec3f(1e-10));
    let a = (view.lower.xyz - origin) * inv;
    let b = (view.upper.xyz - origin) * inv;
    let lo = min(a,b);
    let hi = max(a,b);
    let start = max(max(lo.x, lo.y), max(lo.z, 0.0));
    let end = min(min(hi.x, hi.y), min(hi.z, length(span)));
    if (start > end) { discard; }
    let epsilon = view.lower.w;
    let hit = traceField(origin, direction, start, end, epsilon, u32(view.upper.w));
    if (hit.w < 0.0) { discard; }
    let p = origin + direction * hit.w;
    let clip = view.clipFromLocal * vec4f(p,1);
    let n = fieldNormal(p,epsilon);
    let light = normalize(vec3f(0.6,1.0,0.5));
    let rgb = hit.rgb * (0.35 + max(0.0, dot(n,light)));
    return Surface(vec4f(rgb,1), clip.z / clip.w);
  }
`

/**
 * Draw one model into an existing WebGPU render pass. Depth follows the
 * engine convention (reversed Z, depth32float; depth.js) unless
 * `reversedZ: false` asks for conventional Z (near 0, 'less', clear 1).
 * `clipFromLocal` must then be built with the matching projection.
 */
export async function createFieldRenderer(
  device,
  graph,
  { format = 'bgra8unorm', depthFormat = DEPTH_FORMAT, steps = 80, reversedZ = REVERSED_Z } = {},
) {
  if (!Number.isInteger(steps) || steps < 1 || steps > 1024)
    throw new RangeError('Expected 1 to 1024 steps')
  const field = createFieldWGSL(graph)
  const code = field.code + (reversedZ ? raster(1, 0) : raster(0, 1))
  const module = device.createShaderModule({ label: 'Lucid Goose SDF surface', code })
  const pipeline = await device.createRenderPipelineAsync({
    layout: 'auto',
    vertex: { module, entryPoint: 'screen' },
    fragment: { module, entryPoint: 'surface', targets: [{ format }] },
    depthStencil: { format: depthFormat, depthCompare: reversedZ ? 'greater' : 'less', depthWriteEnabled: true },
  })
  const view = new Float32Array(40)
  const inverse = new Matrix4()
  const buffers = [field.data, view].map((data) =>
    device.createBuffer({
      size: data.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    }),
  )
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })),
  })
  device.queue.writeBuffer(buffers[0], 0, field.data)
  let disposed = false
  return {
    bounds: field.bounds,
    toGraph: field.toGraph,
    draw(pass, clipFromLocal) {
      if (disposed) throw new Error('Field renderer has been disposed')
      const { min, max } = field.bounds
      const epsilon = min.distanceTo(max) * 0.00018
      clipFromLocal.toArray(view)
      inverse.copy(clipFromLocal).invert().toArray(view, 16)
      min.toArray(view, 32)
      view[35] = epsilon
      max.toArray(view, 36)
      view[39] = steps
      device.queue.writeBuffer(buffers[1], 0, view)
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.draw(3)
    },
    setNodes(patches) {
      if (disposed) throw new Error('Field renderer has been disposed')
      field.setNodes(patches)
      device.queue.writeBuffer(buffers[0], 0, field.data)
    },
    dispose() {
      disposed = true
      for (const b of buffers) b.destroy()
    },
  }
}
