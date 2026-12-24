import { atlasSurface, lensOf } from './atlas-surface.js'
import { fixedLayer } from './fixed-layer.js'
import { finishPass } from './gpu-finish.js'
import { finishSettings } from './looks.js'
import { sceneOutputWGSL, sceneTarget } from './scene-output.js'
import { sharedGovernor } from './governor.js'
import { registerToggle } from './ab-toggles.js'
import { stylePass } from './gpu-style.js'
import { createWorldGPU } from './gpu-world.js'
import { Frustum, Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import { fieldShaderSource, portableFieldShaderSource } from './field-shader.js'
import { materialVersion } from './materials.js'
import { compileField } from './field-program.js'
import { dirtySpans, residentRecords } from './field-residency.js'
import { packBounds, packPrimitive } from './field-portable.js'
import { chooseFields, fieldPreference } from './field-mode.js'
import { createCalderaGPU } from '../worlds/gpu-caldera.js'
import { createFireGPU } from '../worlds/gpu-fire.js'
import { AFTER, FIELDS, SCENE, frameTiming, timingOptions } from './gpu-timing.js'
import { DEPTH_CLEAR, DEPTH_FORMAT, FAR_Z, depthCompare, reverseDepth } from './depth.js'
import { originOf } from './floating-origin.js'
import { actorFieldState, baseFieldState, fieldActors } from './field-actors.js'
import { countDraws, tagTopology } from './draw-count.js'
import { peekGovernor } from './governor.js'
import { wantsXRAdapter } from './quest-xr.js'
import { createFieldUpsample, fieldScale, halfSize } from './field-upsample.js'
import { FLEET_HEADER, packFleet, poseFloats } from './field-fleet.js'

const background = /* wgsl */ `
struct Varying{@builtin(position) position:vec4f, @location(0) uv:vec2f}
@vertex fn vert(@builtin(vertex_index) idx:u32)->Varying {
 let uv=vec2f(f32(idx&1u),f32(idx>>1u))*2.;
 return Varying(vec4f(uv*2.-1.,${FAR_Z},1),uv);
}
@fragment fn frag(v:Varying)->@location(0) vec4f{ return vec4f(sceneOut(studio(v)),1.); }
fn studio(v:Varying)->vec3f{
 let p=(v.uv-vec2f(.43,.62))*vec2f(1.4,1.);
 let haze=exp(-dot(p,p)*3.2);
 let sun=exp(-dot(v.uv-vec2f(.19,.72),v.uv-vec2f(.19,.72))*9.);
 var c=mix(vec3f(.034,.073,.12),vec3f(.206,.45,.48),haze);
 c+=sun*vec3f(.28,.194,.112)+.016*sin(p.x*4.+p.y*6.);
 return c;
}`
let current
// The bare transform of a float scene target with no finish node: the neutral curve, nothing else (looks.js).
const BARE = finishSettings(null, 'neutral')
// One depth convention for every pass (reversed Z, float32): depth.js.
const depthFormat = DEPTH_FORMAT
async function acquire() {
  if (!navigator.gpu)
    throw Error(
      'This scene requires WebGPU. Open Lucid Goose in a WebGPU browser over HTTPS or localhost.',
    )
  // An XR-compatible adapter where the browser has XRGPUBinding (quest-xr.js), for the native WebGPU XR layer.
  // If the browser has none, use an ordinary adapter (the XR copy path).
  const xrAdapter = wantsXRAdapter()
    ? await navigator.gpu.requestAdapter({ powerPreference: 'high-performance', xrCompatible: true }).catch(() => null)
    : null
  const adapter = xrAdapter ?? (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }))
  if (!adapter)
    throw Error('No WebGPU adapter available. Enable hardware acceleration or try an updated browser.')
  // Timestamps for the performance report. Request the feature only where
  // the adapter has it; ?gputime=off requests nothing.
  const timestamps = timingOptions().request && adapter.features?.has('timestamp-query')
  // A float scene target of 32 bits a pixel where the adapter can render to one (scene-output.js).
  const small = adapter.features?.has('rg11b10ufloat-renderable')
  const requiredFeatures = [...(timestamps ? ['timestamp-query'] : []), ...(small ? ['rg11b10ufloat-renderable'] : [])]
  const device = await adapter.requestDevice(requiredFeatures.length ? { requiredFeatures } : undefined)
  tagTopology(device)
  device.lost.then(() => {
    current = null
  })
  const readback =
    adapter.info?.isFallbackAdapter && new URLSearchParams(location.search).has('offscreen')
  const displayFormat = readback ? 'rgba8unorm' : navigator.gpu.getPreferredCanvasFormat()
  // The scene's target: linear light in a float target, or display levels in 8 bits on the Quest tier. Every
  // scene pipeline is made for it; the finish (gpu-finish.js) writes the display format.
  const scene = sceneTarget({ tier: sharedGovernor().stats().tier, displayFormat, features: device.features })
  const format = scene.format
  const sky = device.createShaderModule({ code: background + sceneOutputWGSL(scene.hdr) })
  const [fields, studio] = await Promise.all([
    chooseFields(
      fieldPreference(navigator.userAgent, adapter.info, location.search),
      (mode) => fieldPipelines(device, format, mode),
      probeFields,
    ),
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module: sky, entryPoint: 'vert' },
      fragment: { module: sky, entryPoint: 'frag', targets: [{ format }] },
      depthStencil: { depthWriteEnabled: false, depthCompare: 'always', format: depthFormat },
    }),
  ])
  return {
    ...fields,
    displayFormat,
    scene,
    software: !!adapter.info?.isFallbackAdapter,
    xrCompatible: !!xrAdapter,
    adapter: [adapter.info?.vendor, adapter.info?.architecture].filter(Boolean).join(' '),
    readback,
    studio,
  }
}
// flags.profile selects the measurement variant of the shader (per-region
// counters, field-shader.js); the plain variant is made at start, the other
// when first used. A change of the material library (a model's own materials,
// materials.js) makes new variants: the shader includes the compiled library.
// The field pass blends premultiplied colour (field-shader.js surfaceFragment): an opaque finish writes alpha 1
// and replaces; gel finishes and bodies under water (env 7) blend over what is drawn before them.
const PREMULTIPLIED = { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } }
/** The rows of a texture copy without their padding, as opaque RGBA. swap: the copy is BGRA. */
export function tightPixels(from, w, h, pitch, swap) {
  const to = new Uint8ClampedArray(4 * w * h)
  for (let y = 0; y < h; y++) to.set(from.subarray(y * pitch, y * pitch + 4 * w), 4 * w * y)
  for (let i = 0; i < to.length; i += 4) {
    if (swap) [to[i], to[i + 2]] = [to[i + 2], to[i]]
    to[i + 3] = 255
  }
  return to
}
async function fieldPipelines(device, format, fieldMode) {
  const portable = fieldMode === 'portable'
  const variants = new Map()
  function variant(flags = {}) {
    const key = (flags.profile ? 'profile' : '') + ' materials ' + materialVersion()
    let v = variants.get(key)
    if (v) return v
    // variants of an older library are no longer drawn
    for (const k of variants.keys()) if (!k.endsWith(' materials ' + materialVersion())) variants.delete(k)
    const module = device.createShaderModule({
      code: (portable ? portableFieldShaderSource : fieldShaderSource)(!!flags.profile, /float/.test(format)),
      label: 'Lucid bounded fields · ' + fieldMode + (key ? ' · ' + key : ''),
    })
    const base = {
      label: 'Lucid raymarch · ' + fieldMode + (key ? ' · ' + key : ''),
      layout: 'auto',
      vertex: { module, entryPoint: portable ? 'quad' : 'proxy' },
      fragment: { module, entryPoint: portable ? 'trace' : 'march', targets: [{ format, blend: PREMULTIPLIED }] },
      primitive: portable ? { topology: 'triangle-strip', cullMode: 'none' } : { cullMode: 'front' },
      depthStencil: { depthWriteEnabled: true, depthCompare: depthCompare('less'), format: depthFormat },
    }
    v = { module, base, draw: null, reflected: null, many: null }
    variants.set(key, v)
    return v
  }
  const plain = variant()
  const [compute, draw] = await Promise.all([
    portable
      ? null
      : device.createComputePipelineAsync({
          layout: 'auto',
          compute: { module: plain.module, entryPoint: 'prepare' },
        }),
    device.createRenderPipelineAsync(plain.base),
  ])
  plain.draw = draw
  function fieldDraw(flipped, flags) {
    const v = variant(flags)
    v.draw ??= device.createRenderPipeline(v.base)
    if (portable || !flipped) return v.draw
    return (v.reflected ??= device.createRenderPipeline({
      ...v.base,
      primitive: { cullMode: 'front', frontFace: 'cw' },
    }))
  }
  // Instanced fields (field-fleet.js): the same module, entry points that read a pose per instance.
  // flipped: a mirrored view (Earth -1: the projection's x negated) turns the proxies' winding round.
  function fieldDrawMany(flags, flipped = false) {
    const v = variant(flags)
    const many = {
      ...v.base,
      label: v.base.label + ' · instanced',
      vertex: { module: v.module, entryPoint: portable ? 'quadMany' : 'proxyMany' },
      fragment: { module: v.module, entryPoint: portable ? 'traceMany' : 'marchMany', targets: [{ format, blend: PREMULTIPLIED }] },
    }
    if (portable || !flipped) return (v.many ??= device.createRenderPipeline(many))
    return (v.manyReflected ??= device.createRenderPipeline({ ...many, primitive: { cullMode: 'front', frontFace: 'cw' } }))
  }
  return { device, format, fieldMode, compute, fieldDraw, fieldDrawMany }
}

const lodCentre = new Vector3()
/** The bounds' diameter seen from the actor-local eye (state 16-18) covers under `min` pixels (pixels a radian). */
function tooSmall(bounds, state, pixels, min) {
  bounds.getCenter(lodCentre)
  const r = 0.5 * bounds.min.distanceTo(bounds.max)
  const d = Math.hypot(state[16] - lodCentre.x, state[17] - lodCentre.y, state[18] - lodCentre.z)
  return d > r && ((2 * r) / d) * pixels < min
}
const kinds = { ellipsoid: 0, taper: 1, membrane: 2, box: 3, torus: 4, sweep: 5, cone: 6, bell: 7 }

// capacity > 0: an instanced batch for up to `capacity` instances of the program (field-fleet.js).
export function regionBatch(gpu, program, flipped, capacity = 0) {
  const { device, compute } = gpu
  const portable = gpu.fieldMode === 'portable'
  const extended = portable ? new Float32Array(52) : null
  const unproject = portable ? new Matrix4() : null
  const rays = portable ? new Matrix4() : null
  const uniforms = device.createBuffer({
    label: 'Field actor camera',
    size: portable ? 208 : 144,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  const stride = portable ? 32 : 12
  // A sparse actor can alternate a few moving groups with large hidden
  // layers. Allow up to twelve spans on large primitive tables only.
  const primitives = residentRecords(program.count, 24, program.count >= 256 ? 12 : 4)
  const regions = residentRecords(program.groups.length, stride)
  const data = primitives.data,
    meta = regions.data
  const blocks = new Array(program.count)
  const versions = new Float64Array(program.count)
  const make = (size, label) =>
    device.createBuffer({ size, label, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
  const shapes = make(data.byteLength, 'Lucid field parameters')
  // each slot's rest record (field-rest.js recordRest), written when its primitive is packed: the hair's frame
  const restData = new Float32Array(program.count * 8)
  const rests = make(restData.byteLength, 'Field rest frames')
  const restOf = new Array(program.count)
  const restWrites = dirtySpans(restData, 8)
  const ranges = make(meta.byteLength, 'Local Boolean operations')
  const boxBytes = 96
  const boxes = portable ? null : make(program.groups.length * boxBytes, 'Computed ray intervals')
  const bind = (pipe, bindings) =>
    device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: bindings.map(([binding, buffer, offset = 0]) => ({
        binding,
        resource: { buffer, offset },
      })),
    })
  // Each 64-lane workgroup covers 64 x 48 bytes of Range and 64 x 96
  // bytes of Box. Both are multiples of the WebGPU storage alignment
  // (256 bytes), so we can start preparation at the first changed block.
  // Only materialize offsets actually used by this actor and device.
  const inputs = []
  function intervalWindow(block) {
    return (inputs[block] ??= bind(compute, [
      [1, shapes],
      [2, ranges, block * 64 * stride * 4],
      [4, boxes, block * 64 * boxBytes],
    ]))
  }
  const poses = capacity ? new Float32Array(FLEET_HEADER + capacity * poseFloats(portable)) : null
  const lot = poses ? new Uint32Array(poses.buffer, 0, FLEET_HEADER) : null
  const fleet = poses ? make(poses.byteLength, 'Field fleet poses') : null
  // One pipeline and bind group per shader variant (plain, profile); each binds
  // that frame's scene depth copy (a new view after a resize); profile, its counters.
  const outputs = new Map()
  let tally = null,
    tallyRead = null,
    tallyBusy = false
  const tallyWords = program.groups.length * 8
  function output(flags, depthView) {
    const key = flags.profile ? 'profile' : ''
    const o = outputs.get(key)
    // a new pipeline when a model's materials changed the library (materials.js useMaterials)
    const pipe = capacity ? gpu.fieldDrawMany(flags, flipped) : gpu.fieldDraw(flipped, flags)
    if (o && o.depthView === depthView && o.pipe === pipe) return o
    if (flags.profile && !tally) {
      tally = device.createBuffer({
        label: 'Field profile counters',
        size: tallyWords * 4,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
      })
      tallyRead = device.createBuffer({ size: tallyWords * 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    }
    const entries = [
      [0, uniforms],
      [1, shapes],
      [2, ranges],
      [8, rests],
      ...(portable ? [] : [[3, boxes]]),
      ...(fleet ? [[5, fleet]] : []),
    ].map(([binding, buffer]) => ({ binding, resource: { buffer } }))
    entries.push({ binding: 6, resource: depthView })
    if (flags.profile) entries.push({ binding: 7, resource: { buffer: tally } })
    const made = { pipe, group: device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries }), depthView }
    outputs.set(key, made)
    return made
  }
  const profile = { frames: 0, regions: null }
  const planes = new Frustum()
  const inView = g => planes.intersectsBox(g.bounds)
  let count = 0,
    instances = 1
  return {
    program,
    flipped,
    capacity,
    // many: { instances, light } of field-fleet.js, for an instanced batch.
    // pixels: the field target's pixels a radian (level of detail by screen size: program.minPixels, the scene
    // document's lod.minPixels; a region whose bounds' diameter projects under it is not drawn)
    encode(encoder, state, clip, many = null, pixels = 0, perRegion = true) {
      // Frustum planes in actor coordinates. Bounds include the outward
      // smooth-union margin, so a joint just inside the frame survives.
      if (clip) planes.setFromProjectionMatrix(clip, WebGPUCoordinateSystem)
      count = 0
      const groups = program.visibleGroups ?? program.groups
      // Keep the full-quality draw intact at the edge of the view. Reject
      // only an entirely absent actor, using this eye and this pose. A GPU
      // solver must still run, and a fleet has no single actor-space clip.
      if (clip && !perRegion && !program.gpuSkin && !groups.some(inView)) return
      let first = Infinity,
        end = 0
      const minPixels = pixels > 0 ? (program.minPixels ?? 0) : 0
      for (const g of groups) {
        if (clip && perRegion && !inView(g)) continue
        if (minPixels && tooSmall(g.bounds, state, pixels, minPixels)) continue
        // Keep the draw list dense and in author order. A different frustum
        // or a hidden part can move a region, but not its primitive block.
        let slot = g.offset
        const replaced = blocks[slot] !== g
        if (regions.needsPack(count, g, g.boundsVersion, replaced)) {
          first = Math.min(first, count)
          end = count + 1
          const j = count * stride
          if (portable) {
            packBounds(g, meta, j)
            g.min.toArray(meta, j + 24)
            g.max.toArray(meta, j + 28)
          } else {
            g.min.toArray(meta, j)
            g.max.toArray(meta, j + 4)
          }
          // lower.w: a dithered cross-fade of the region (field-shader.js ditherCut; 0 none)
          meta[j + 3] = g.fade ?? 0
          meta[j + 8] = g.offset
          meta[j + 9] = g.shapes.length
          meta[j + 10] = g.op === 'smoothUnion' ? 1 : g.op.endsWith('ubtract') ? 2 : 3
          meta[j + 11] = g.op.startsWith('smooth') ? g.k : 0
        }
        count++
        if (!replaced && versions[slot] === g.version) continue
        blocks[slot] = g
        versions[slot] = g.version
        for (const s of g.shapes) {
          const i = slot * 24
          if (s.rest && restOf[slot] !== s) {
            restOf[slot] = s
            restData.set(s.rest, slot * 8)
            restWrites.mark(slot * 8)
          }
          if (!primitives.needsPack(slot++, s, s.version)) continue
          if (s.type === 'taper' || s.type === 'cone' || s.type === 'membrane' || s.type === 'bell') {
            packPrimitive(s, data, i)
          } else if (s.type === 'sweep') {
            s.a.toArray(data, i)
            s.b.toArray(data, i + 4)
            data[i + 7] = s.size.x
            s.size.toArray(data, i + 16)
            s.c.toArray(data, i + 8)
          } else {
            s.center.toArray(data, i)
            s.quat.toArray(data, i + 4)
            s.size.toArray(data, i + 8)
            // a rounded box's edge radius (field-shader.js sd, kind 3)
            data[i + 16] = s.round ?? 0
          }
          data[i + 3] = kinds[s.type]
          data[i + 11] = s.finish
          s.color.toArray(data, i + 12)
          data[i + 15] = s.emit
          if (s.type === 'sweep') (s.endColor ?? s.color).toArray(data, i + 20)
        }
      }
      if (many) {
        instances = packFleet(poses, many, portable)
        lot[0] = count
        lot[1] = instances
        if (count && instances) device.queue.writeBuffer(fleet, 0, poses, 0, FLEET_HEADER + instances * poseFloats(portable))
      }
      if (!count) return
      if (portable && clip) {
        // Reconstruct unnormalized directions in local space with the eye
        // removed before converting to f32. Includes mirrored and scaled actors.
        extended.set(state)
        unproject.copy(clip).invert()
        rays
          .makeTranslation(-state[16], -state[17], -state[18])
          .multiply(unproject)
          .toArray(extended, 36)
      }
      else if (portable) extended.set(state)
      device.queue.writeBuffer(uniforms, 0, extended ?? state)
      primitives.flush(device.queue, shapes)
      restWrites.flush(device.queue, rests)
      const changed = regions.flush(device.queue, ranges)
      // A soft body solved on the GPU (characters/soft-runner.js) writes its primitives' records after the
      // CPU's, so the ray intervals below are prepared from the solved records, for every region.
      const skinned = program.gpuSkin?.encode(encoder, shapes, device) ?? false
      if (skinned) {
        first = 0
        end = count
      }
      // The standard shader computes local-space ray intervals independent
      // of camera, lighting and pigment. Pose changes bump boundsVersion even
      // for rotations that happen to preserve the same axis-aligned bounds.
      if (portable || (!changed && !skinned)) return
      const pass = encoder.beginComputePass()
      pass.setPipeline(compute)
      const block = Math.floor(first / 64)
      pass.setBindGroup(0, intervalWindow(block))
      pass.dispatchWorkgroups(Math.ceil(end / 64) - block)
      pass.end()
    },
    // flags: { profile } (stage.fieldOptions); depthView: the scene's depth before the fields (a copy).
    draw(pass, flags = {}, depthView = null) {
      if (!(count && instances)) return false
      const use = flags
      const { pipe, group } = output(use, depthView)
      pass.setPipeline(pipe)
      pass.setBindGroup(0, group)
      if (count && instances) pass.draw(portable ? 4 : 36, count * (capacity ? instances : 1))
      return !!use.profile && count > 0 && instances > 0
    },
    // Additional passes (Atlas reflected camera and range queries) can bind
    // these same resident shape records read-only, after encode and before disposal.
    get portableInputs() {
      if (!portable) throw Error('Expected portable field records')
      return { shapes, ranges, rests }
    },
    get count() {
      return count
    },
    get instances() {
      return capacity ? instances : 1
    },
    // Profile counters: clear before the field pass, copy after it, read when the GPU is done.
    clearTally(encoder) {
      if (tally) encoder.clearBuffer(tally)
    },
    copyTally(encoder) {
      if (!tally || tallyBusy) return false
      encoder.copyBufferToBuffer(tally, 0, tallyRead, 0, tallyWords * 4)
      return true
    },
    readTally() {
      if (!tallyRead || tallyBusy) return
      tallyBusy = true
      const n = count
      tallyRead
        .mapAsync(GPUMapMode.READ)
        .then(() => {
          const words = new Uint32Array(tallyRead.getMappedRange().slice(0))
          tallyRead.unmap()
          const names = ['invoked', 'hidden', 'missed', 'hit', 'steps', 'kept']
          const visible = program.visibleGroups ?? program.groups
          profile.regions = []
          for (let i = 0; i < n; i++) {
            const r = { region: i, shapes: visible[i]?.shapes.length ?? 0, op: visible[i]?.op ?? '' }
            names.forEach((k, j) => (r[k] = words[i * 8 + j]))
            profile.regions.push(r)
          }
          profile.frames++
        })
        .catch(() => {})
        .finally(() => (tallyBusy = false))
    },
    profile,
    dispose() {
      tally?.destroy()
      tallyRead?.destroy()
      fleet?.destroy()
      uniforms.destroy()
      shapes.destroy()
      ranges.destroy()
      boxes?.destroy()
    },
  }
}

// A shared device, but independent render targets, clocks and bind groups for
// the main player and the node preview. No CPU pixel copies on hardware GPUs.
// onLost(info): the device was lost while this stage was in use; the owner recovers (player.js) instead of
// showing an error over the view. Without it, the loss is reported as before.
export async function fieldStage(canvas, report = console.error, { onLost, atlas = false } = {}) {
  const gpu = await (current ??= acquire().catch((e) => {
    current = null
    throw e
  }))
  const { device, readback, displayFormat } = gpu
  // format: what the stage presents (the swap chain, the readback copy, an XR surface); gpu.format: the scene's.
  const format = displayFormat
  const cache = atlas ? atlasSurface(device, format) : null
  const galleryLayer = atlas ? fixedLayer(device, gpu.format, { maxShift: 0.03 }) : null
  if (cache) cache.stats.galleryLayer = galleryLayer.stats
  const context = canvas.getContext(readback ? '2d' : 'webgpu')
  if (!context) throw Error('Unable to create a WebGPU presentation surface')
  if (!readback) context.configure({ device, format, alphaMode: 'opaque' })
  const actorView = new Float32Array(36)
  const state = new Float32Array(36),
    vp = new Matrix4(),
    localVP = new Matrix4(),
    inverse = new Matrix4(),
    eye = new Vector3(),
    localEye = new Vector3(),
    projection = new Matrix4()
  const batches = []
  const timing = frameTiming(device, timingOptions())
  // Measurement only, set by scripts (scripts/sdf-overdraw-browser.mjs): profile
  // counters per field region. No URL option and no UI.
  const fieldFlags = { profile: false }
  let sceneDepth = null,
    sceneDepthView = null
  let depth,
    target,
    output,
    scenery,
    effects,
    width = 0,
    height = 0,
    pending = 0,
    reserveUntil = 0,
    disposed = false,
    serial = 0
  function invalidate() {
    galleryLayer?.release()
    sceneDepth?.destroy()
    sceneDepth = sceneDepthView = null
    depth?.destroy()
    target?.destroy()
    output?.destroy()
    output = null
  }
  function resize(w, h) {
    invalidate()
    width = w
    height = h
    const size = [width, height]
    // TEXTURE_BINDING: the finish (contact shade, haze, depth of field) and the styles read depth
    // COPY_SRC for the fields' scene depth test. Atlas can also restore the studio's cached depth.
    depth = device.createTexture({ size, format: depthFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC | (atlas ? GPUTextureUsage.COPY_DST : 0) })
    if (readback) {
      target = device.createTexture({
        size,
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      })
      output = device.createBuffer({
        size: Math.ceil(width / 64) * 256 * height,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      })
    }
  }
  let deviceLost = false
  function lost(e) {
    if (disposed) return
    // With an owner that recovers, errors caused by the loss itself (a pending readback, a failed submit) are
    // not shown: wait a moment for device.lost to settle first.
    if (!onLost) return report(e)
    setTimeout(() => {
      if (!disposed && !deviceLost) report(e)
    }, 250)
  }
  device.lost.then((info) => {
    deviceLost = true
    if (disposed) return
    if (onLost) onLost(info)
    else lost(Error('WebGPU device lost. Reload to resume. ' + info.message))
  })
  let active, layers, finisher, styler, upsampler
  // The fields at half resolution on the Quest and phone tiers (field-upsample.js); bench.half: the bench's A/B.
  const tierHalf = fieldScale(sharedGovernor().stats().tier) < 1
  const bench = { finish: true, glow: true, focus: true, half: null }
  const halfFields = () => bench.half ?? tierHalf
  const untoggles = [
    registerToggle('finish', { about: "The compositor's finish (A: the bare tone transform, B: the look)", get: () => bench.finish, set: (on) => (bench.finish = !!on) }),
    registerToggle('glow', { about: "The finish's glow (A: none, B: as the look sets it)", get: () => bench.glow, set: (on) => (bench.glow = !!on) }),
    registerToggle('focus', { about: "The finish's depth of field (A: none, B: as the look and tier set it)", get: () => bench.focus, set: (on) => (bench.focus = !!on) }),
    registerToggle('halffield', { about: 'The SDF fields at half resolution with a depth-aware upsample (A: full resolution, B: half)', get: halfFields, set: (on) => (bench.half = !!on) }),
  ]
  const validation = (e) => lost(e.error)
  device.addEventListener('uncapturederror', validation)
  function render(world, camera, economy = false, surface = null) {
    const started = performance.now()
    if (active !== world) {
      cache?.reset()
      // Some destinations draw outside this stage. Release on leaving the studio.
      if (galleryLayer && world.replaceLucid) world.cleanup(galleryLayer.release)
      layers?.dispose()
      active = world
      layers = world.atlas || (world.character && !world.preset) ? null : createWorldGPU(gpu, depthFormat)
    }
    const w = surface?.width ?? canvas.width,
      h = surface?.height ?? canvas.height
    if (w !== width || h !== height) resize(w, h)
    if (camera.coordinateSystem !== WebGPUCoordinateSystem) {
      camera.coordinateSystem = WebGPUCoordinateSystem
      camera.updateProjectionMatrix()
    }
    camera.updateWorldMatrix(true, false)
    const shared = surface ? null : cache
    const retained = shared?.target(width, height)
    if (shared?.held || world.atlas) {
      // Native passes share the device and submit before the resolve.
      // A secondary view (including the XR screen) owns its own texture.
      const display = surface?.texture ?? (readback ? target : context.getCurrentTexture())
      // A world that can give linear light takes the finish node too. The finish that nobody changed is the world's own tone.
      const chosen = !shared?.held && (!surface || surface.still) && gpu.scene.hdr && world.atlas.finishes && bench.finish ? camera.userData?.comp?.finish : null
      const finish = chosen && !chosen.untouched ? chosen : null
      if (finish) finisher ??= finishPass(device, { sceneFormat: gpu.format, displayFormat: format })
      if (world.atlas?.finishes) { const f = camera.userData?.comp?.finish; world.atlas.plain = !!f?.plain; world.atlas.simple = !!f?.simple; world.atlas.film = f?.film /* none: the world's own start */; if (finish) finish.film ??= world.atlas.ownFilm } // the world without its start look, or with a simple one
      const z = shared?.held ? null : world.atlas.draw(camera, retained ?? display, finish && finisher.target(width, height))
      const encoder = device.createCommandEncoder()
      if (finish && world.atlas.lit) finisher.resolve(encoder, retained ?? display, finish, { depth: z, camera: world.atlas.finishes, time: performance.now() / 1000 })
      if (shared) shared.resolve(encoder, display, z, camera, world.atlas?.lens, world.unitsPerMetre)
      const pitch = Math.ceil(width / 64) * 256
      if (readback && !surface)
        encoder.copyTextureToBuffer({ texture: target }, { buffer: output, bytesPerRow: pitch }, [width, height])
      device.queue.submit([encoder.finish()])
      world.renderedBy = 'webgpu'
      submittedFrame(surface, started, timing.channel(surface ? 'headset' : 'page'), pitch)
      return
    }
    eye.setFromMatrixPosition(camera.matrixWorld)
    // Reversed Z for every pass (depth.js). The camera's own projection stays
    // standard for three.js picking and culling; x, y and w are unchanged.
    reverseDepth(projection.copy(camera.projectionMatrix))
    vp.multiplyMatrices(projection, camera.matrixWorldInverse)
    // vp and eye stay absolute (doubles). Products with object matrices are
    // formed in doubles, so fields and splats are actor-relative already;
    // layers that upload world positions use view.origin (floating-origin.js).
    const origin = originOf(world)
    origin.update(eye)
    const view = {
      vp,
      eye,
      origin: origin.origin,
      camera,
      world,
      scene: world.scene,
      width,
      height,
      mirrored: false,
      economy,
      preset: world.preset,
      time: world.time,
      programs: [],
      ...world.fieldView?.(),
    }
    const outdoors = view.environment === 'caldera'
    const patrol = view.environment === 'docklands'
    if (outdoors) scenery ??= createCalderaGPU(device, gpu.format, depthFormat, view.economy)
    if (outdoors || patrol) effects ??= createFireGPU(device, gpu.format, depthFormat)
    // The fields' pixel footprint follows the target they march in (half height on the Quest and phone tiers).
    const half = !surface?.still && halfFields()
    const fieldHeight = half ? halfSize(width, height)[1] : height
    baseFieldState(state, view, economy, fieldHeight)
    const channel = surface ? 'headset' : 'page'
    const encoder = device.createCommandEncoder()
    const counts = countDraws(encoder)
    const timed = timing.begin(channel, encoder)
    layers?.prepare(encoder, view)
    // The planar mirror pass (if any) is begun in prepare: the main pass is what follows.
    const mirrorTriangles = counts.triangles
    world.crumble?.level?.(eye, camera, height)
    for (const c of world.fieldCharacters ?? []) c.level?.(eye, camera, height)
    const list = fieldActors(view)
    while (batches.length > list.length) batches.pop().dispose()
    world.renderedBy = 'webgpu'
    for (let i = 0; i < list.length; i++) {
      const { program, matrix, flipped, fleet } = list[i]
      const capacity = fleet?.capacity ?? 0
      if (batches[i]?.program !== program || batches[i].flipped !== flipped || batches[i].capacity !== capacity) {
        batches[i]?.dispose()
        batches[i] = regionBatch(gpu, program, flipped, capacity)
      }
      batches[i].name = program.name ?? list[i].object?.name ?? null
      if (fleet) {
        // One draw for every instance: poses in each instance's frame, light in env 5 (field-fleet.js).
        fleet.view(vp, eye)
        batches[i].encode(encoder, actorFieldState(actorView, state, list[i], { world, eye, camera, height: fieldHeight }), null, fleet)
        continue
      }
      // Evaluate rays in actor space. Project the hit through the full
      // hierarchy so its depth compares directly with the other world layers.
      if (matrix) {
        localVP.multiplyMatrices(vp, matrix).toArray(state)
        localEye.copy(eye).applyMatrix4(inverse.copy(matrix).invert()).toArray(state, 16)
      } else {
        vp.toArray(state)
        eye.toArray(state, 16)
      }
      const perRegion = economy || gpu.fieldMode === 'portable'
      batches[i].encode(encoder, actorFieldState(actorView, state, list[i], { world, eye, camera, height: fieldHeight }),
        matrix ? localVP : vp, null, 0.5 * fieldHeight * projection.elements[5], perRegion)
    }
    const destination = surface?.texture ?? (readback ? target : context.getCurrentTexture())
    const outputTexture = retained ?? destination
    // The compositor's choices for this camera (src/compositor-view.js, docs/compositor-20261215.md): the finish
    // (tone map, glow, grade: looks.js finishSettings) and a drawing style after it (gpu-style.js). A float scene
    // target always goes through the finish (with no finish node: the bare transform); an 8-bit one (Quest) only
    // when the graph has a finish. A headset's eyes take the compositor's xr settings (no style).
    const page = !surface || surface.still // a still (self.still) has the finish and style of the page
    const comp = page ? camera.userData?.comp : null
    const hdr = gpu.scene.hdr
    // Under the water (world.underwater, the eye; the optics from the compositor's layers: world.water, looks.js
    // WATERS): the finish fogs the picture by the water between the eye and each pixel, on every tier.
    const water = page && world.water && world.underwater?.(eye) ? world.water : null
    const settings = !page ? (hdr ? self.xrFinish ?? null : null) : comp?.finish ?? (water ? BARE : null)
    const finishing = hdr || !!settings
    if (finishing) finisher ??= finishPass(device, { sceneFormat: gpu.format, displayFormat: format })
    else finisher?.release()
    if (comp?.style) styler ??= stylePass(device, format)
    else styler?.release()
    const styled = comp?.style ? styler.target(width, height) : null
    const texture = finishing ? finisher.target(width, height) : styled ?? outputTexture
    let finish = finishing ? settings ?? BARE : null
    // bench-only switches (?benchab=finish, ?benchab=glow): A is the bare transform, or the finish with no glow
    if (finish && !bench.finish) finish = BARE
    else if (finish?.glow && !bench.glow) finish = { ...finish, glow: null }
    if (finish?.focus && !bench.focus) finish = { ...finish, focus: false }
    if (finish && water) finish = { ...finish, water }
    // ?gputime=split ends the pass before and after the SDF field draws, so
    // the fields get their own timestamps. Depth is stored and loaded across
    // the cuts, so the image is the same; only the tile traffic differs.
    const split = !!timed && timing.split
    // the finish's contact shade, haze and depth of field, and the styles, read the scene's depth
    const readDepth = !!shared || (finishing && finisher.needsDepth(finish)) || !!styled
    const colorView = texture.createView(),
      depthView = depth.createView()
    function scenePass(index, first, last) {
      return encoder.beginRenderPass({
        colorAttachments: [
          {
            view: colorView,
            loadOp: first ? 'clear' : 'load',
            storeOp: 'store',
            clearValue: [0.04, 0.065, 0.12, 1],
          },
        ],
        depthStencilAttachment: {
          view: depthView,
          depthClearValue: DEPTH_CLEAR,
          depthLoadOp: first ? 'clear' : 'load',
          // No later pass samples depth. Avoid spilling the tile on mobile GPUs.
          depthStoreOp: last && !readDepth ? 'discard' : 'store',
        },
        ...(timed && index >= 0 && { timestampWrites: timed.writes(index) }),
      })
    }
    // The scene depth test of the region fields (field-shader.js sceneStop) reads
    // the meshes' depth: end the pass before them, copy depth, go on in a new pass.
    const cut = batches.some((b) => b.count > 0 && b.instances > 0)
    // Half resolution (field-upsample.js): the fields get their own pass at half size, so with timestamps the
    // three passes are always timed apart (no extra cut is made for it).
    const low = cut && half
    const apart = split || (low && !!timed)
    const profiled = []
    function drawScene() {
      let pass = scenePass(SCENE, true, !split && !cut)
      if (outdoors) {
        if (view.landscape) scenery.draw(pass, view)
      } else if (!view.preset || view.preset.customSky) {
        pass.setPipeline(gpu.studio)
        pass.draw(3)
      }
      let depthCopy = null
      if (low) {
        layers?.draw(pass, view, true)
        pass.end()
        upsampler ??= createFieldUpsample(device, gpu.format, depthFormat)
        const t = upsampler.prepare(encoder, depth, width, height)
        if (fieldFlags.profile) for (const batch of batches) batch.clearTally(encoder)
        const fieldPass = encoder.beginRenderPass(upsampler.fieldPass(t, timed?.writes(FIELDS)))
        layers?.drawFields(fieldPass, view)
        for (const batch of batches) if (batch.draw(fieldPass, fieldFlags, t.meshView)) profiled.push(batch)
        fieldPass.end()
        pass = scenePass(apart ? AFTER : -1, false, true)
        upsampler.composite(pass, t)
      } else {
        if (split || cut) {
          layers?.draw(pass, view, true)
          pass.end()
          if (cut) {
            sceneDepth ??= device.createTexture({
              label: 'Scene depth for the SDF fields',
              size: [width, height],
              format: depthFormat,
              usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
            })
            sceneDepthView ??= sceneDepth.createView()
            encoder.copyTextureToTexture({ texture: depth }, { texture: sceneDepth }, [width, height])
            depthCopy = sceneDepthView
            if (fieldFlags.profile) for (const batch of batches) batch.clearTally(encoder)
          }
          pass = split ? scenePass(FIELDS, false, false) : scenePass(-1, false, true)
          layers?.drawFields(pass, view)
        } else layers?.draw(pass, view)
        for (const batch of batches) if (batch.draw(pass, fieldFlags, depthCopy)) profiled.push(batch)
        if (split) {
          pass.end()
          pass = scenePass(AFTER, false, true)
        }
      }
      if (timed) timing.apart = apart
      layers?.finish(pass, view)
      if (outdoors && view.effects) effects.draw(pass, view)
      if (patrol && view.effects && (view.pose.fire > 0.001 || view.lure.visible)) {
        const model = view.actor.matrixWorld
        effects.draw(pass, {
          ...view,
          vp: localVP.multiplyMatrices(vp, model),
          eye: localEye.copy(eye).applyMatrix4(inverse.copy(model).invert()),
        })
      }
      // Placed scenes' fires (worlds/placed.js world.fires: Squibb in Stromboli), in the dragon's own frame as the
      // patrol's; one a frame (the fire pass has one uniform buffer), the first that burns.
      if (!patrol && !outdoors && world.fires?.size) {
        for (const f of world.fires) {
          const fire = f()
          if (!(fire.pose.fire > 0.001)) continue
          effects ??= createFireGPU(device, gpu.format, depthFormat)
          const model = fire.actor.matrixWorld
          effects.draw(pass, {
            ...view,
            ...fire,
            vp: localVP.multiplyMatrices(vp, model),
            eye: localEye.copy(eye).applyMatrix4(inverse.copy(model).invert()),
          })
          break
        }
      }
      pass.end()
    }
    // openLucid's single editable studio field has fixed lights. Keep the
    // compositor and Atlas presentation live, outside the cached scene pass.
    const artwork = shared && world.replaceLucid && world.objects.get('sdf')
    if (
      artwork?.lucidField && !artwork.lucidAnimated && artwork.visible && artwork.material.visible &&
      view.environment === 'studio' && !view.preset && !world.globe && !view.scene.fog &&
      world.objects.size === 1 && !list.length && !world.fires?.size &&
      camera.isPerspectiveCamera && texture !== styled
    ) {
      // The gallery and its inspector shift the lens centre even in landscape.
      const m = camera.matrixWorld.elements
      const lens = lensOf(projection)
      const frame = {
        eye: eye.toArray(), rt: m.slice(0, 3), up: m.slice(4, 7), fw: m.slice(8, 11).map((x) => -x),
        lens: lens.slice(0, 4), depth: lens.slice(4),
      }
      const revision = [world.revision, artwork.id, artwork.editRevision, artwork.material.version, ...artwork.matrixWorld.elements].join('/')
      galleryLayer.draw(encoder, frame, texture, depth, revision, drawScene, shared.mode === 'live')
    } else {
      if (galleryLayer?.stats.bytes) galleryLayer.release()
      drawScene()
    }
    const tallied = profiled.filter((b) => b.copyTally(encoder))
    view.readDriftPick?.(encoder)
    if (finishing)
      finisher.resolve(encoder, styled ?? outputTexture, finish, {
        depth: readDepth ? depth : null,
        camera,
        metres: comp?.styleFrame?.metres ?? 1,
        dpr: comp?.styleFrame?.dpr ?? 1,
        time: performance.now() / 1000,
      })
    if (styled) styler.resolve(encoder, outputTexture, comp.style, depth, camera, comp.styleFrame)
    shared?.resolve(encoder, destination, depth, camera, null, world.unitsPerMetre)
    const pitch = Math.ceil(width / 64) * 256
    if (readback && !surface)
      encoder.copyTextureToBuffer({ texture: target }, { buffer: output, bytesPerRow: pitch }, [
        width,
        height,
      ])
    timing.finish(timed, encoder)
    const submitted = performance.now()
    device.queue.submit([encoder.finish()])
    timing.collect(timed)
    for (const b of tallied) b.readTally()
    const stats = timing.channel(channel)
    stats.encode.add(performance.now() - started)
    stats.draws.add(counts.draws)
    stats.triangles.add(counts.triangles)
    stats.indirect = counts.indirect
    // The drawn-triangle budget of the governor's tier (docs/draw-calls-20261214.md, section 9).
    // A compositor panel (self.panel) is not the main view: its triangles are not the tier's budget.
    if (!self.panel) peekGovernor()?.drawn(counts.triangles - mirrorTriangles)
    submittedFrame(surface, submitted, stats, pitch)
  }
  function submittedFrame(surface, submitted, stats, pitch) {
    pending++
    if (!readback || surface) {
      device.queue
        .onSubmittedWorkDone()
        .catch(lost)
        .finally(() => {
          pending--
          const now = performance.now()
          const elapsed = now - submitted
          stats.queue.add(elapsed)
          if (pending === 0) {
            // A long job may have starved the system compositor. Leave a
            // short gap after completion before accepting more headset work.
            reserveUntil = elapsed > 30 ? now + Math.min(12, elapsed * 0.18) : 0
          }
        })
      return
    }
    // Dawn software adapters can compute and render offscreen on machines
    // without a presentable swap chain. Only presentation uses Canvas2D here.
    const copy = output,
      stamp = ++serial
    copy
      .mapAsync(GPUMapMode.READ)
      .then(() => {
        if (disposed || stamp !== serial) return
        const pixels = new Uint8ClampedArray(copy.getMappedRange())
        const image = new ImageData(width, height)
        for (let y = 0; y < height; y++)
          image.data.set(pixels.subarray(y * pitch, y * pitch + width * 4), y * width * 4)
        copy.unmap()
        context.putImageData(image, 0, 0)
      })
      .catch(lost)
      .finally(() => pending--)
  }
  const self = {
    device,
    format,
    atlas: cache,
    galleryLayer,
    /** The scene target (scene-output.js): { hdr, format, bytes, why }. */
    scene: gpu.scene,
    /** The finish of a headset's eyes on a float target (compositor-view.js sets it; null: the bare transform). */
    xrFinish: null,
    software: gpu.software,
    xrCompatible: gpu.xrCompatible,
    adapter: gpu.adapter,
    fieldMode: gpu.fieldMode,
    fieldTest: gpu.fieldTest,
    fieldWarning: gpu.fieldWarning,
    readback,
    render,
    /** One picture of the world from a camera at a size of its own, as ImageData. The page's picture does not change. */
    async still(world, camera, w, h) {
      const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
      const texture = device.createTexture({ label: 'Still', size: [w, h], format, usage })
      const pitch = Math.ceil(w / 64) * 256
      const copy = device.createBuffer({ label: 'Still', size: pitch * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
      try {
        render(world, camera, false, { still: true, texture, width: w, height: h })
        const encoder = device.createCommandEncoder({ label: 'Still' })
        encoder.copyTextureToBuffer({ texture }, { buffer: copy, bytesPerRow: pitch }, [w, h])
        device.queue.submit([encoder.finish()])
        await copy.mapAsync(GPUMapMode.READ)
        return new ImageData(tightPixels(new Uint8Array(copy.getMappedRange()), w, h, pitch, /^bgra/.test(format)), w, h)
      } finally {
        texture.destroy()
        copy.destroy()
      }
    },
    timing,
    fieldOptions: fieldFlags,
    /** The SDF fields march at half resolution (field-upsample.js; the Quest and phone tiers). */
    get halfFields() {
      return halfFields()
    },
    /** The last profile counters of each region batch (fieldOptions.profile). */
    fieldProfile() {
      return batches.map((b, i) => ({
        batch: i,
        name: b.name,
        primitives: b.program.count,
        active: b.count,
        instances: b.instances,
        regions: b.count ? b.profile.regions : [],
        frames: b.profile.frames,
      }))
    },
    get headsetBusy() {
      return pending > 0 || performance.now() < reserveUntil
    },
    get pending() {
      return pending
    },
    get busy() {
      return pending >= (gpu.software ? 1 : 2)
    },
    dispose() {
      disposed = true
      cache?.dispose()
      device.removeEventListener('uncapturederror', validation)
      layers?.dispose()
      for (const batch of batches) batch.dispose()
      invalidate()
      scenery?.dispose()
      effects?.dispose()
      finisher?.dispose()
      upsampler?.dispose()
      for (const u of untoggles) u()
      styler?.release()
      timing.dispose()
      if (!readback) context.unconfigure()
    },
  }
  return self
}

// Two separated silhouettes exercise both single-primitive and blended
// regions through the same bindings, uniforms, clipping and depth as a scene.
async function probeFields(gpu) {
  const sphere = (x) => ({
    type: 'sphere',
    params: { r: 0.44 },
    transform: { translate: [x, 0, 0] },
    material: { color: [0.8, 0.5, 0.2] },
  })
  const program = compileField({
    fieldVersion: 1,
    root: {
      type: 'union',
      children: [
        sphere(-0.76),
        { type: 'smoothUnion', k: 0.09, children: [sphere(0.65), sphere(0.87)] },
      ],
    },
  })
  const { device, format } = gpu
  const camera = new PerspectiveCamera(50, 2, 0.1, 10)
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.position.z = 3
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const projection = reverseDepth(camera.projectionMatrix.clone())
  const clip = new Matrix4().multiplyMatrices(projection, camera.matrixWorldInverse)
  const state = new Float32Array(36)
  clip.toArray(state)
  camera.position.toArray(state, 16)
  state[33] = 0.0005
  const batch = regionBatch(gpu, program, false)
  const size = [48, 24]
  const color = device.createTexture({
    format,
    size,
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  })
  const depth = device.createTexture({
    format: depthFormat,
    size,
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  })
  // Nothing in front: a new texture reads zero, the far plane.
  const scene = device.createTexture({ format: depthFormat, size, usage: GPUTextureUsage.TEXTURE_BINDING })
  // The scene target's bytes a pixel (8-bit or rg11b10ufloat: 4; rgba16float: 8); rows padded to 256 bytes.
  const bpp = /16float/.test(format) ? 8 : 4
  const row = 512
  const result = device.createBuffer({
    size: size[1] * row,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  })
  try {
    const encoder = device.createCommandEncoder()
    batch.encode(encoder, state, clip)
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        { view: color.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] },
      ],
      depthStencilAttachment: {
        view: depth.createView(),
        depthClearValue: DEPTH_CLEAR,
        depthLoadOp: 'clear',
        depthStoreOp: 'discard',
      },
    })
    batch.draw(pass, {}, scene.createView())
    pass.end()
    encoder.copyTextureToBuffer({ texture: color }, { buffer: result, bytesPerRow: row }, size)
    device.queue.submit([encoder.finish()])
    await result.mapAsync(GPUMapMode.READ)
    const pixels = new Uint8Array(result.getMappedRange())
    const count = [0, 0]
    for (let y = 0; y < size[1]; y++)
      for (let x = 0; x < size[0]; x++) {
        const offset = row * y + bpp * x
        // 8-bit: alpha and some green; a float target (cleared to 0): any bits set in the pixel
        const hit = bpp === 4 && !/float/.test(format) ? pixels[offset + 3] && pixels[offset + 1] > 4 : pixels.subarray(offset, offset + bpp).some((b) => b)
        if (hit) count[Number(x >= 24)]++
      }
    const ok = count.every((n) => n >= 20 && n <= 130)
    return { ok, summary: (ok ? 'pass ' : 'failed ') + count.join('/') + ' pixels' }
  } finally {
    batch.dispose()
    color.destroy()
    depth.destroy()
    scene.destroy()
    result.destroy()
  }
}
