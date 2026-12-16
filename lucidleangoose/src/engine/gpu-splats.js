import { isHdrFormat } from './scene-output.js'
import { AdditiveBlending, Color, Matrix4, MathUtils } from 'three'
import { buildSplatLOD, lodSlots } from './splat-lod.js'
import { age, gravity } from '../worlds/breach.js'
import { depthCompare } from './depth.js'

// Keep createSplats' four-texel layout intact. Static clouds only upload once.
// A small sorted instance stream interleaves records from different objects.
const shader = /* wgsl */ `
struct Record {
  center: vec4f,
  rotation: vec4f,
  sigma: vec4f,
  paint: vec4f,
}
struct Cloud {
  mvp: mat4x4f,
  viewport: vec4f, // width, height, opacity, additive
  haze: vec4f, // sRGB, density
  range: vec4f, // fog near/far, enabled, point mode
}
@group(0) @binding(0) var<storage,read> rows: array<Record>;
@group(0) @binding(1) var<storage,read> clouds: array<Cloud>;

struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) color: vec4f,
  @location(2) @interpolate(flat) style: vec2f,
}

fn rotate(q: vec4f, axis: vec3f) -> vec3f {
  return axis + 2. * cross(q.xyz, cross(q.xyz,axis) + q.w * axis);
}

fn project(m: mat4x4f, clip: vec4f, axis: vec3f, size: vec2f) -> vec2f {
  let d = m * vec4f(axis, 0.);
  // At the eye plane a lateral, entirely off-screen tower can otherwise
  // produce an enormous Jacobian and cover the entire image. Linearize
  // within a small guard band of this eye's own (possibly skewed) frustum.
  let ndc = clamp(clip.xy / clip.w,vec2f(-1.3),vec2f(1.3));
  return (d.xy - d.w * ndc) * (.5 * size / clip.w);
}

@vertex fn quad(@builtin(vertex_index) i:u32, @location(0) key:vec2u) -> Vertex {
  let row = rows[key.x];
  let cloud = clouds[key.y];
  let m = cloud.mvp;
  let clip = m * vec4f(row.center.xyz, 1.);
  var v: Vertex;
  if (clip.w <= 0. || clip.z < 0. || clip.z > clip.w || row.paint.w <= 0.) {
    v.position = vec4f(0.,0.,2.,1.);
    return v;
  }
  let corner = vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.;
  let size = cloud.viewport.xy;
  let mode = cloud.range.w;
  var offset: vec2f;
  v.color = row.paint;
  v.color.a *= cloud.viewport.z;
  v.style = vec2f(mode, cloud.viewport.w);
  if (mode == 0.) {
    var q = row.rotation;
    if (dot(q,q) > 1e-12) { q = normalize(q); }
    else { q = vec4f(0.,0.,0.,1.); }
    let x = project(m,clip,rotate(q,vec3f(row.sigma.x,0.,0.)),size);
    let y = project(m,clip,rotate(q,vec3f(0.,row.sigma.y,0.)),size);
    let z = project(m,clip,rotate(q,vec3f(0.,0.,row.sigma.z)),size);
    // Cholesky factor of J R diag(sigma^2) R^T J^T plus subpixel filtering.
    let u = vec3f(x.x,y.x,z.x);
    let w = vec3f(x.y,y.y,z.y);
    let filterVariance = .13 * (1. + row.sigma.w);
    let a = sqrt(dot(u,u) + filterVariance);
    let b = dot(u,w) / a;
    let c = sqrt(max(.001, dot(w,w) + filterVariance - b*b));
    // Avoid shading imperceptible tails of large, very diffuse mist.
    // Keep the full 3-sigma support for bright or opaque records.
    var support = 3.;
    if (v.color.a < .088) {
      support = sqrt(2.*log(max(1.,1024.*v.color.a)));
    }
    v.local = corner * support;
    offset = mat2x2f(a,b,0.,c) * v.local;
  } else {
    // Point sprites use the same depth order and premultiplied blend as clouds.
    v.local = corner;
    offset = .5 * row.sigma.x * corner;
    if (mode == 1.) {
      let axis = row.rotation.xy;
      v.local = vec2f(dot(corner,axis),1.95*dot(corner,vec2f(-axis.y,axis.x)));
    }
  }
  if (cloud.range.z > 0.) {
    let d = cloud.haze.w * clip.w;
    let f = select(smoothstep(cloud.range.x,cloud.range.y,clip.w),1.-exp(-d*d),cloud.haze.w > 0.);
    v.color = vec4f(mix(v.color.rgb,cloud.haze.rgb,f),v.color.a);
  }
  v.position = clip + vec4f(2. * offset * clip.w / size,0.,0.);
  return v;
}

@fragment fn paint(v:Vertex) -> @location(0) vec4f {
  let r2 = dot(v.local,v.local);
  var alpha = v.color.a;
  if (v.style.x == 0.) {
    if (r2 > 9.) { discard; }
    alpha *= exp(-.5*r2);
  } else if (v.style.x == 1.) {
    alpha *= 1. - smoothstep(.12,1.,sqrt(r2));
  } else if (v.style.x == 2. || v.style.x==4.) {
    alpha *= exp(-26.*r2) + .12*exp(-4.*r2);
  }
  var rgb = v.color.rgb;
  if(v.style.x==4.){
    rgb+=vec3f(.77,1.14,.96)*exp(-134.*r2);
  }
  if (SRGB_TARGET) {
    rgb = select(rgb/12.92, pow((rgb+.055)/1.055,vec3f(2.4)),rgb>vec3f(.04045));
  }
  // Zero destination attenuation for additive lights, normal over for clouds.
  return vec4f(rgb * alpha, select(alpha,0.,v.style.y > 0.));
}`

// Evaluate ballistic droplets alongside depth keys, so spray and mist can
// occlude one another. Keep velocity in camera space for streak orientation.
function pointData(rows, object, view, modelView, mode) {
  const { geometry, material } = object
  const { position, color, velocity, traits } = geometry.attributes
  const { clamp, smoothstep } = MathUtils
  const tint = new Color()
  const p = view.camera.projectionMatrix.elements[5] * view.height * 0.5
  const m = modelView.elements
  for (let i = 0, j = 0; i < position.count; i++, j += 16) {
    let x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i),
      t = 0
    rows[j + 15] = 0
    if (mode === 1) {
      t = age(material.uniforms.tau.value, traits.getX(i))
      y += (velocity.getY(i) - 0.5 * gravity * t) * t
      if (t >= 2.37 || y <= -0.08) continue
      x += velocity.getX(i) * t
      z += velocity.getZ(i) * t
    }
    const depth = -(m[2] * x + m[6] * y + m[10] * z + m[14])
    if (depth <= 0) continue
    rows[j] = x
    rows[j + 1] = y
    rows[j + 2] = z
    let alpha = 1
    if (mode === 1) {
      const size = (p * traits.getY(i)) / Math.max(0.5, depth)
      const dx = velocity.getX(i),
        dy = velocity.getY(i) - gravity * t,
        dz = velocity.getZ(i)
      const u = m[0] * dx + m[4] * dy + m[8] * dz + 0.001
      const v = m[1] * dx + m[5] * dy + m[9] * dz - 0.001
      const len = Math.sqrt(u * u + v * v) || 1
      rows[j + 4] = u / len
      rows[j + 5] = v / len
      rows[j + 8] = clamp(1.45 * size, 1.14, 26)
      const h = traits.getZ(i)
      alpha =
        smoothstep(y, -0.08, 0.12) * (0.18 + 0.66 * Math.min(size, 1)) * (1 - smoothstep(t, 1.64, 2.37))
      tint.setRGB((0.55 + 1.11 * h) * h, (0.82 + 0.83 * h) * h, (1 + 0.41 * h) * h).convertLinearToSRGB()
    } else {
      if (material.color) tint.copy(material.color)
      else tint.setRGB(1, 1, 1)
      if (color && material.vertexColors) {
        tint.r *= color.getX(i)
        tint.g *= color.getY(i)
        tint.b *= color.getZ(i)
        if (color.itemSize === 4) alpha = color.getW(i)
      }
      if ((mode === 2 || mode === 4) && view.preset?.night) {
        const street = object.userData.quay
        const strong = object.userData.nightLights
        const red = tint.r > tint.g * 5
        const factor = clamp(150 / depth, 0.54, 2.1)
        rows[j + 8] = clamp(
          view.height * (street ? 0.0085 : strong ? 0.022 : 0.017) * factor,
          street ? 2.4 : 4.2,
          35,
        )
        alpha *= 1 - smoothstep(depth, 191, 325)
        if (object.userData.runningLights) {
          rows[j + 8] = clamp(view.height * 0.011 * factor, 3, 16)
        } else if (street) {
          tint.setRGB(1.44, 0.88, 0.44)
          alpha *= 0.52 + 0.42 * Math.sin(i * 149.2) ** 2
        } else if (red) {
          tint.setRGB(1.5, 0.034, 0.021)
          alpha *= strong ? 1.1 : 0.87
        }
      } else if (mode === 2) {
        rows[j + 8] = clamp(470 / Math.max(1, depth), 2, 18)
        alpha *= smoothstep(-depth, -190, -60)
      } else {
        rows[j + 8] =
          (material.size ?? 1) * (material.sizeAttenuation === false ? 1 : (view.height * 0.5) / depth)
        tint.convertLinearToSRGB()
      }
    }
    tint.toArray(rows, j + 12)
    rows[j + 15] = alpha
  }
}

// Positive float32 depth bit patterns are monotone. Count all three radix
// histograms in one read, then use stable 11/11/10-bit passes. The final
// order stays in scratch. All depths keep their original precision.
function sort(ids, scratch, keys, bins, count) {
  bins.fill(0)
  for (let i = 0; i < count; i++) {
    const k = keys[ids[i]]
    bins[k & 2047]++
    bins[2048 + ((k >>> 11) & 2047)]++
    bins[4096 + (k >>> 22)]++
  }
  for (let b = 2047, low = 0, mid = 0, high = 0; b >= 0; b--) {
    const a = bins[b],
      d = bins[2048 + b],
      e = bins[4096 + b]
    bins[b] = low
    bins[2048 + b] = mid
    bins[4096 + b] = high
    low += a
    mid += d
    high += e
  }
  for (let i = 0; i < count; i++) {
    const id = ids[i]
    scratch[bins[keys[id] & 2047]++] = id
  }
  for (let i = 0; i < count; i++) {
    const id = scratch[i]
    ids[bins[2048 + ((keys[id] >>> 11) & 2047)]++] = id
  }
  for (let i = 0; i < count; i++) {
    const id = ids[i]
    scratch[bins[4096 + (keys[id] >>> 22)]++] = id
  }
}

export function createSplatsGPU(device, format, depthFormat) {
  const module = device.createShaderModule({
    label: 'Gaussian projection',
    // A float scene target takes linear light (scene-output.js), as an sRGB target does.
    code: shader.replace('SRGB_TARGET', String(format.endsWith('-srgb') || isHdrFormat(format))),
  })
  const blend = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
  const pipeline = device.createRenderPipeline({
    label: 'Ordered Gaussian clouds and particles',
    layout: 'auto',
    vertex: {
      module,
      entryPoint: 'quad',
      buffers: [
        {
          arrayStride: 8,
          stepMode: 'instance',
          attributes: [{ shaderLocation: 0, offset: 0, format: 'uint32x2' }],
        },
      ],
    },
    fragment: {
      module,
      entryPoint: 'paint',
      targets: [{ format, blend: { color: blend, alpha: blend } }],
    },
    primitive: { topology: 'triangle-strip' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: depthCompare('less-equal') },
  })
  const make = (label, size, usage = GPUBufferUsage.STORAGE) =>
    device.createBuffer({ label, size, usage: usage | GPUBufferUsage.COPY_DST })
  const pageSize = Math.floor(device.limits.maxStorageBufferBindingSize / 64)
  const bins = new Uint32Array(3 * 2048)
  const modelView = new Matrix4(),
    mvp = new Matrix4(),
    fogTint = new Color()
  const pages = [],
    runs = []
  // Counts are for one draw (one eye). Useful to distinguish raster cost
  // from a repeated depth sort or upload in the headset.
  const stats = { input: 0, visible: 0, mergedTiles: 0, culledTiles: 0, sorted: false, bytes: 0 }
  let cache = [],
    capacity = 0,
    attributes,
    params,
    cloudData,
    ids,
    scratch,
    owners,
    depths,
    keys,
    order
  function release() {
    for (const page of pages) page.buffer.destroy()
    pages.length = 0
    attributes?.destroy()
    params?.destroy()
    cache = []
    capacity = 0
  }
  function reserve(n, objects) {
    if (n <= capacity && objects * 28 <= cloudData.length) return
    release()
    capacity = n < 16384 ? 2 ** Math.ceil(Math.log2(n)) : Math.ceil(n / 4096) * 4096
    cloudData = new Float32Array(Math.max(objects, 16) * 28)
    params = make('Cloud matrices', cloudData.byteLength)
    ids = new Uint32Array(capacity)
    scratch = new Uint32Array(capacity)
    owners = new Uint32Array(capacity)
    depths = new Float32Array(capacity)
    keys = new Uint32Array(depths.buffer)
    order = new Uint32Array(capacity * 2)
    attributes = make('Sorted Gaussian IDs', order.byteLength, GPUBufferUsage.VERTEX)
    for (let start = 0; start < capacity; start += pageSize) {
      const buffer = make('Gaussian records', Math.min(pageSize, capacity - start) * 64)
      const group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer } },
          { binding: 1, resource: { buffer: params } },
        ],
      })
      pages.push({ buffer, group })
    }
  }
  function upload(rows, start, count) {
    stats.bytes += count * 64
    for (let i = 0; i < count;) {
      const index = start + i
      const offset = index % pageSize
      const len = Math.min(count - i, pageSize - offset)
      device.queue.writeBuffer(
        pages[Math.floor(index / pageSize)].buffer,
        offset * 64,
        rows,
        i * 16,
        len * 16,
      )
      i += len
    }
  }
  function draw(pass, view) {
    stats.input = stats.mergedTiles = stats.culledTiles = stats.bytes = 0
    stats.sorted = false
    const { scene, camera, vp, width, height } = view
    if (!scene) return
    view.world?.splatTiles?.update(view)
    const objects = []
    let n = 0
    scene.traverseVisible((object) => {
      if (
        !(object.splatCount || object.isPoints) ||
        !object.material.visible ||
        !camera.layers.test(object.layers)
      )
        return
      // Squibb's seed particles have a dedicated GPU fire pipeline.
      if (object.userData.runningLights && !view.preset?.night) return
      if (object.isPoints && object.geometry.attributes.seed && object.material.uniforms?.power) return
      const count = object.splatCount || object.geometry.attributes.position?.count
      if (!count) return
      objects.push(object)
      stats.input += count
      n += count + (object.splatCount ? lodSlots(count) : 0)
    })
    if (!n) {
      stats.visible = 0
      cache = []
      return
    }
    reserve(n, objects.length)
    let dirty = cache.length !== objects.length
    cache.length = objects.length
    const fog = scene.fog
    if (fog) fogTint.copy(fog.color).convertLinearToSRGB()
    let start = 0
    let indexed = false
    for (let c = 0; c < objects.length; c++) {
      const object = objects[c]
      const { material, geometry } = object
      const tex = material.uniforms?.gaussians?.value
      const count = object.splatCount || geometry.attributes.position.count
      const prev = cache[c]
      const changed =
        !tex || prev?.texture !== tex || prev.version !== tex.version || prev.start !== start
      const mode = tex
        ? 0
        : view.preset?.night &&
            !object.userData.quay &&
            material.isShaderMaterial &&
            material.blending === AdditiveBlending
          ? 4
          : geometry.attributes.traits && geometry.attributes.velocity
            ? 1
            : material.isShaderMaterial && material.blending === AdditiveBlending
              ? 2
              : 3
      object.updateWorldMatrix(true, false)
      mvp.multiplyMatrices(vp, object.matrixWorld)
      const base = c * 28
      mvp.toArray(cloudData, base)
      cloudData.set(
        [width, height, material.opacity, Number(material.blending === AdditiveBlending)],
        base + 16,
      )
      fogTint.toArray(cloudData, base + 20)
      cloudData.set(
        [fog?.density ?? 0, fog?.near ?? 0, fog?.far ?? 1, Number(!!fog && material.fog), mode],
        base + 23,
      )
      const rows =
        tex?.image.data ??
        (prev?.points?.length === count * 16 ? prev.points : new Float32Array(count * 16))
      if (!tex)
        pointData(
          rows,
          object,
          view,
          modelView.multiplyMatrices(camera.matrixWorldInverse, object.matrixWorld),
          mode,
        )
      const slots = tex ? lodSlots(count) : 0
      let lod = !changed && prev.lod
      if (changed) {
        // a cloud that rewrote part of its records (splats.js setRange) uploads that range alone
        const ranges = tex?.updateRanges
        if (prev && prev.texture === tex && prev.start === start && ranges?.length) {
          for (const r of ranges) {
            const first = Math.floor(r.start / 16),
              last = Math.min(count, Math.ceil((r.start + r.count) / 16))
            if (last > first) upload(rows.subarray(first * 16), start + first, last - first)
          }
        } else {
          upload(rows, start, count)
          owners.fill(c, start, start + count + slots)
        }
        tex?.clearUpdateRanges?.()
      }
      if (slots) {
        // Wait for three consecutive draws with identical geometry. A
        // live animation may render both eyes from one pose each frame.
        // A 24 Hz animation can repeat four times on a 90 Hz display.
        if (!lod) lod = { seen: prev?.texture === tex ? -12 : 0 }
        if (!lod.tiles && ++lod.seen >= 3 && !indexed) {
          lod.advance ??= buildSplatLOD(rows, count)
          lod.tiles = lod.advance()
          indexed = true
          if (lod.tiles) {
            lod.advance = null
            upload(lod.tiles.proxies, start + count, slots)
            dirty = true
          }
        }
        if (lod.tiles) {
          // The optical proxy models standard alpha-over at full object
          // opacity. Additive and user-faded clouds only use visibility.
          const selectionChanged = lod.tiles.select(
            mvp.elements,
            width,
            height,
            view.economy,
            material.opacity === 1 && material.blending !== AdditiveBlending,
          )
          dirty ||= selectionChanged
          stats.mergedTiles += lod.tiles.merged
          stats.culledTiles += lod.tiles.culled
        }
      }
      const [x, y, z, w] = [
        cloudData[base + 3],
        cloudData[base + 7],
        cloudData[base + 11],
        cloudData[base + 15],
      ]
      dirty ||= changed || prev.x !== x || prev.y !== y || prev.z !== z || prev.w !== w
      cache[c] = {
        lod,
        texture: tex,
        version: tex?.version,
        points: tex ? null : rows,
        rows,
        start,
        count,
        x,
        y,
        z,
        w,
      }
      start += count + slots
    }
    device.queue.writeBuffer(params, 0, cloudData, 0, objects.length * 28)
    if (dirty) {
      stats.sorted = true
      let visible = 0
      for (const { rows, start, count, x, y, z, w, lod } of cache) {
        const tiles = lod?.tiles
        if (tiles && !tiles.full) {
          const mask = tiles.visibleMask()
          for (let k = 0; k < mask.length; k++) {
            for (let bits = mask[k]; bits; bits &= bits - 1) {
              const i = k * 32 + 31 - Math.clz32(bits & -bits)
              const source = i < count ? rows : tiles.proxies
              const j = (i < count ? i : i - count) * 16
              if (source[j + 15] <= 0) continue
              const d = x * source[j] + y * source[j + 1] + z * source[j + 2] + w
              if (d <= 0) continue
              const id = start + i
              depths[id] = d
              ids[visible++] = id
            }
          }
          continue
        }
        for (let i = 0, j = 0; i < count; i++, j += 16) {
          if (rows[j + 15] <= 0) continue
          const d = x * rows[j] + y * rows[j + 1] + z * rows[j + 2] + w
          if (d <= 0) continue
          const id = start + i
          depths[id] = d
          ids[visible++] = id
        }
      }
      stats.visible = visible
      stats.bytes += visible * 8
      sort(ids, scratch, keys, bins, visible)
      runs.length = 0
      if (pages.length === 1 && visible) {
        runs.push({ page: 0, first: 0, count: visible })
        for (let i = 0; i < visible; i++) {
          const id = scratch[i]
          order[2 * i] = id
          order[2 * i + 1] = owners[id]
        }
      } else {
        let run
        for (let i = 0; i < visible; i++) {
          const id = scratch[i],
            page = Math.floor(id / pageSize)
          if (run?.page !== page) {
            run = { page, first: i, count: 0 }
            runs.push(run)
          }
          run.count++
          order[2 * i] = id % pageSize
          order[2 * i + 1] = owners[id]
        }
      }
      if (visible) device.queue.writeBuffer(attributes, 0, order, 0, visible * 2)
    }
    if (!runs.length) return
    pass.setPipeline(pipeline)
    pass.setVertexBuffer(0, attributes)
    for (const { page, first, count } of runs) {
      pass.setBindGroup(0, pages[page].group)
      pass.draw(4, count, 0, first)
    }
  }
  return { draw, dispose: release, stats }
}
