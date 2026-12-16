import {
  Box3,
  DataTexture,
  FloatType,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  BufferAttribute,
  RedIntegerFormat,
  RGBAFormat,
  ShaderMaterial,
  Sphere,
  UniformsLib,
  UniformsUtils,
  UnsignedIntType,
  Vector3,
  Vector4,
} from 'three'
import { FLOATS_PER_SPLAT, MAX_SPLATS, decodeSplat, decodeCompressedPly } from './splat-formats.js'
export { FLOATS_PER_SPLAT, decodeSplat, decodeCompressedPly }

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  uniform highp usampler2D sortedIds;
  uniform highp sampler2D gaussians;
  uniform vec4 viewportPx;
  uniform int cloudSize;
  varying vec2 localSigma;
  varying vec4 paint;

  vec3 rotateBy(vec4 q, vec3 v) {
    return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  }

  // Differentiate perspective division along each transformed 1σ axis.
  vec2 derivative(mat4 mvp, vec4 clip, vec3 axis) {
    vec4 d = mvp * vec4(axis, 0.);
    return (d.xy - d.w * (clip.xy / clip.w)) * (0.5 * viewportPx.zw / clip.w);
  }

  void main() {
    int slot = 256*gl_InstanceID + gl_VertexID/4;
    if(slot >= cloudSize){
      gl_Position = vec4(0.,0.,2.,1.);
      return;
    }
    int id = int(texelFetch(sortedIds, ivec2(slot % 1024, slot / 1024), 0).r);
    ivec2 uv0 = ivec2((id % 256) * 4, id / 256);
    // Expired mist can cover a lot of screen as it diffuses. Skip fully
    // transparent records before expanding their projected ellipses.
    paint = texelFetch(gaussians, uv0 + ivec2(3,0), 0);
    if (paint.a <= 0.) {
      gl_Position = vec4(0.,0.,2.,1.);
      return;
    }
    vec3 center = texelFetch(gaussians, uv0, 0).xyz;
    vec4 mvPosition = modelViewMatrix * vec4(center, 1.);
    vec4 clip = projectionMatrix * mvPosition;
    if (clip.w <= 0. || abs(clip.z) > clip.w) {
      gl_Position = vec4(0., 0., 2., 1.);
      return;
    }
    vec4 q = texelFetch(gaussians, uv0 + ivec2(1,0), 0);
    q = dot(q,q) > 1.e-12 ? normalize(q) : vec4(0.,0.,0.,1.);
    vec3 sigma = texelFetch(gaussians, uv0 + ivec2(2,0), 0).xyz;
    mat4 mvp = projectionMatrix * modelViewMatrix;
    vec2 x = derivative(mvp, clip, rotateBy(q, vec3(sigma.x, 0., 0.)));
    vec2 y = derivative(mvp, clip, rotateBy(q, vec3(0., sigma.y, 0.)));
    vec2 z = derivative(mvp, clip, rotateBy(q, vec3(0., 0., sigma.z)));

    // Factor the screen covariance with Cholesky. A small low-pass filter
    // keeps the ellipse positive definite even for edge-on surfels.
    mat2 cov = outerProduct(x,x) + outerProduct(y,y) + outerProduct(z,z) + mat2(0.13);
    float a = sqrt(cov[0][0]);
    float b = cov[0][1] / a;
    float c = sqrt(max(0.001, cov[1][1] - b*b));
    localSigma = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1) * 6. - 3.;
    vec2 pixel = mat2(a, b, 0., c) * localSigma;
    gl_Position = clip + vec4(2. * pixel * clip.w / viewportPx.zw, 0., 0.);
    #include <fog_vertex>
  }
`
const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float opacity;
  varying vec2 localSigma;
  varying vec4 paint;
  void main() {
    float r2 = dot(localSigma, localSigma);
    if (r2 > 9.) discard;
    gl_FragColor = sRGBTransferEOTF(paint);
    gl_FragColor.a *= opacity * exp(-0.5 * r2);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

// An O(n + bins) stable bucket sort. Camera translation adds the same
// constant to all object-space depth keys, so rotations alone invalidate it.
function depthSorter(count, ids) {
  const bins = new Uint32Array(8192)
  const depths = new Float32Array(count)
  const keys = new Uint16Array(count)
  return (rows, axis) => {
    let lo = Infinity,
      hi = -Infinity
    for (let i = 0, p = 0; i < count; i++, p += 16) {
      depths[i] = axis.x * rows[p] + axis.y * rows[p + 1] + axis.z * rows[p + 2]
      lo = Math.min(lo, depths[i])
      hi = Math.max(hi, depths[i])
    }
    const factor = (bins.length - 1) / (hi - lo || 1)
    bins.fill(0)
    for (let i = 0; i < count; i++) {
      keys[i] = (depths[i] - lo) * factor
      bins[keys[i]]++
    }
    for (let i = 0, sum = 0; i < bins.length; i++) {
      const n = bins[i]
      bins[i] = sum
      sum += n
    }
    for (let i = 0; i < count; i++) ids[bins[keys[i]]++] = i
  }
}

function texture(count, integer) {
  const height = Math.ceil(count / (integer ? 1024 : 256))
  const pixels = integer ? new Uint32Array(1024 * height) : new Float32Array(4096 * height)
  return new DataTexture(
    pixels,
    1024,
    height,
    integer ? RedIntegerFormat : RGBAFormat,
    integer ? UnsignedIntType : FloatType,
  )
}

function unpack(input) {
  const data = input?.data ?? input
  if (
    !(data instanceof Float32Array || Array.isArray(data)) ||
    !data.length ||
    data.length % FLOATS_PER_SPLAT
  ) {
    throw new TypeError('Expected a flat array of 14 floats per Gaussian')
  }
  if (Array.isArray(data) && !data.every(Number.isFinite))
    throw new TypeError('Expected numeric splat fields')
  return data instanceof Float32Array ? data : new Float32Array(data)
}

export function createSplats(input, { opacity = 1, toneMapped = false } = {}) {
  const initial = unpack(input)
  const count = initial.length / FLOATS_PER_SPLAT
  if (count > MAX_SPLATS) throw new RangeError('Split large clouds into tiles of <= 1,048,576 splats')
  const records = texture(count, false)
  const order = texture(count, true)
  const rows = records.image.data
  // Amortize per-instance driver overhead, especially on software GPUs.
  const geometry = new InstancedBufferGeometry()
  const indices = new Uint16Array(256 * 6)
  for (let i = 0; i < 256; i++) {
    const v = i * 4
    indices.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6)
  }
  geometry.setIndex(new BufferAttribute(indices, 1))
  geometry.instanceCount = Math.ceil(count / 256)
  geometry.boundingSphere = new Sphere()
  geometry.boundingBox = new Box3()
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    cloudSize: { value: count },
    viewportPx: { value: new Vector4() },
    gaussians: { value: records },
    sortedIds: { value: order },
    opacity: { value: opacity },
  }
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    fog: true,
    toneMapped,
    transparent: true,
    depthWrite: false,
    opacity,
  })
  material.addEventListener('dispose', () => {
    records.dispose()
    order.dispose()
  })
  const mesh = new Mesh(geometry, material)
  const matrix = new Matrix4()
  const axis = new Vector3()
  const previous = new Vector3()
  const sort = depthSorter(count, order.image.data)
  let dirty = true

  mesh.splatCount = count
  mesh.setData = (input) => {
    const data = unpack(input)
    if (data.length !== count * FLOATS_PER_SPLAT)
      throw new RangeError('Splat count changed, create a new mesh')
    // Validate the whole update before touching live bounds or records.
    // Every input value is Float32. Even fourteen maxima sum to a finite
    // JS Number, while an infinity or NaN makes its group non-finite.
    let xmin = Infinity,
      ymin = Infinity,
      zmin = Infinity
    let xmax = -Infinity,
      ymax = -Infinity,
      zmax = -Infinity,
      radius = 0
    for (let i = 0; i < data.length; i += 14) {
      const x = data[i],
        y = data[i + 1],
        z = data[i + 2]
      const a = data[i + 7],
        b = data[i + 8],
        c = data[i + 9]
      if (a < 0 || b < 0 || c < 0) throw new RangeError('Negative splat deviation')
      if (
        !Number.isFinite(
          x +
            y +
            z +
            (a + b + c) +
            (data[i + 3] + data[i + 4] + data[i + 5] + data[i + 6]) +
            (data[i + 10] + data[i + 11] + data[i + 12] + data[i + 13]),
        )
      ) {
        throw new TypeError('Non-finite splat field')
      }
      xmin = Math.min(xmin, x)
      ymin = Math.min(ymin, y)
      zmin = Math.min(zmin, z)
      xmax = Math.max(xmax, x)
      ymax = Math.max(ymax, y)
      zmax = Math.max(zmax, z)
      radius = Math.max(radius, a, b, c)
    }
    const box = geometry.boundingBox
    box.min.set(xmin, ymin, zmin)
    box.max.set(xmax, ymax, zmax)
    // Unroll the 14-to-16 float packing for moving fur and skinned faces.
    for (let i = 0, p = 0; i < data.length; i += 14, p += 16) {
      rows[p] = data[i]
      rows[p + 1] = data[i + 1]
      rows[p + 2] = data[i + 2]
      rows[p + 4] = data[i + 3]
      rows[p + 5] = data[i + 4]
      rows[p + 6] = data[i + 5]
      rows[p + 7] = data[i + 6]
      rows[p + 8] = data[i + 7]
      rows[p + 9] = data[i + 8]
      rows[p + 10] = data[i + 9]
      rows[p + 12] = data[i + 10]
      rows[p + 13] = data[i + 11]
      rows[p + 14] = data[i + 12]
      rows[p + 15] = data[i + 13]
    }
    box.expandByScalar(3 * radius).getBoundingSphere(geometry.boundingSphere)
    // one range, the whole cloud (setRange widens the one range it finds, so a pending full upload is never cut)
    records.clearUpdateRanges()
    records.addUpdateRange(0, count * 16)
    records.needsUpdate = true
    dirty = true
    return mesh
  }
  /**
   * Rewrite `count` Gaussians from index `first` (input: the full 14-float array, as setData takes) and upload only
   * them: texture.updateRanges for WebGL, read by gpu-splats.js for WebGPU. The bounds grow to hold the range (a
   * full-length range recomputes them). Used by moving fur (spar-coat.js) that changes a part of its records a frame.
   */
  mesh.setRange = (input, first, n) => {
    const data = unpack(input)
    if (data.length !== count * FLOATS_PER_SPLAT) throw new RangeError('Splat count changed, create a new mesh')
    if (first <= 0 && n >= count) return mesh.setData(data)
    if (!(n > 0)) return mesh
    const box = geometry.boundingBox
    let radius = 0
    for (let s = first, i = first * 14, p = first * 16; s < first + n; s++, i += 14, p += 16) {
      const x = data[i],
        y = data[i + 1],
        z = data[i + 2]
      const a = data[i + 7],
        b = data[i + 8],
        c = data[i + 9]
      if (a < 0 || b < 0 || c < 0) throw new RangeError('Negative splat deviation')
      if (!Number.isFinite(x + y + z + (a + b + c) + (data[i + 3] + data[i + 4] + data[i + 5] + data[i + 6]) + (data[i + 10] + data[i + 11] + data[i + 12] + data[i + 13])))
        throw new TypeError('Non-finite splat field')
      radius = Math.max(radius, a, b, c)
      if (x - 3 * radius < box.min.x) box.min.x = x - 3 * radius
      if (y - 3 * radius < box.min.y) box.min.y = y - 3 * radius
      if (z - 3 * radius < box.min.z) box.min.z = z - 3 * radius
      if (x + 3 * radius > box.max.x) box.max.x = x + 3 * radius
      if (y + 3 * radius > box.max.y) box.max.y = y + 3 * radius
      if (z + 3 * radius > box.max.z) box.max.z = z + 3 * radius
      rows[p] = x
      rows[p + 1] = y
      rows[p + 2] = z
      rows[p + 4] = data[i + 3]
      rows[p + 5] = data[i + 4]
      rows[p + 6] = data[i + 5]
      rows[p + 7] = data[i + 6]
      rows[p + 8] = a
      rows[p + 9] = b
      rows[p + 10] = c
      rows[p + 12] = data[i + 10]
      rows[p + 13] = data[i + 11]
      rows[p + 14] = data[i + 12]
      rows[p + 15] = data[i + 13]
    }
    box.getBoundingSphere(geometry.boundingSphere)
    // pending ranges in floats (16 a Gaussian), not yet uploaded (the renderer empties updateRanges when it uploads
    // them: WebGLTextures, gpu-splats.js); a range next to or over the last one widens it; past 64 ranges, one span
    const R = records.updateRanges
    const start = first * 16,
      end = (first + n) * 16
    const last = R[R.length - 1]
    if (last && start <= last.start + last.count && end >= last.start) {
      const e = Math.max(end, last.start + last.count)
      last.start = Math.min(start, last.start)
      last.count = e - last.start
    } else if (R.length >= 64) {
      let lo = start,
        hi = end
      for (const r of R) (lo = Math.min(lo, r.start)), (hi = Math.max(hi, r.start + r.count))
      R.length = 1
      R[0].start = lo
      R[0].count = hi - lo
    } else records.addUpdateRange(start, end - start)
    records.needsUpdate = true
    dirty = true
    return mesh
  }
  mesh.onBeforeRender = (renderer, scene, camera) => {
    renderer.getCurrentViewport(uniforms.viewportPx.value)
    uniforms.opacity.value = material.opacity
    matrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld)
    const m = matrix.elements
    axis.set(m[2], m[6], m[10]).normalize()
    if (dirty || previous.distanceToSquared(axis) > 1e-10) {
      sort(rows, axis)
      order.needsUpdate = true
      previous.copy(axis)
      dirty = false
    }
  }
  return mesh.setData(initial)
}

export async function loadSplats(url, options = {}) {
  const response = await fetch(url, { signal: options.signal })
  if (!response.ok) throw new Error('Splat request failed with HTTP ' + response.status)
  const format = options.format ?? String(url).split(/[?#]/)[0].split('.').pop().toLowerCase()
  let data
  if (format === 'ply') data = decodeCompressedPly(await response.arrayBuffer(), options)
  else if (format === 'splat') data = decodeSplat(await response.arrayBuffer(), options)
  else if (format === 'json') data = await response.json()
  else throw new Error('Unsupported splat format ' + format)
  return createSplats(data, options)
}
