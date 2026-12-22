// Frozen, world-space survey. GPU-only writes. See Planet.retained_ring,
// camera rebasing and the reversed-depth merge lemmas in lean/Planet.lean.
import { Matrix4, Vector3 } from 'three'
import { DEPTH_FORMAT, depthCompare } from './depth.js'

export const capacity = 524288
export function grid(width, height) {
  let stride = Math.max(1, Math.ceil(Math.sqrt((width * height) / capacity)))
  const size = () => Math.ceil(width / stride) * Math.ceil(height / stride)
  while (size() > capacity) stride++
  const count = size()
  return { stride, count, bytes: count * 16 + 128 }
}

// Translate in double precision before uploading a region. This matters at
// planetary coordinates, even if the baseline is just a few centimetres.
export function rebased(matrix, origin) {
  const m = matrix.clone()
  return m.setPosition(new Vector3().setFromMatrixPosition(m).sub(origin))
}

// Both a live static layer and a survey use the same rebased world hits.
const captureWGSL = `
struct View{
 matrix:mat4x4f,
 lens:vec4f,
 info:vec4f,
 eye:vec4f,
 size:vec4f
}
struct Hit{p:vec3f,c:u32}
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var surface:texture_depth_2d;
@group(0) @binding(2) var<uniform> view:View;
@group(0) @binding(3) var<storage,read_write> points:array<Hit>;
@compute @workgroup_size(64) fn capture(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&points)){return;}
 let stride=u32(view.info.z);
 let columns=(u32(view.size.x)+stride-1u)/stride;
 let pixel=vec2i(vec2u(id.x%columns,id.x/columns)*stride);
 let d=textureLoad(surface,pixel,0);
 let ndc=((vec2f(pixel)+.5)/view.size.xy-.5)*vec2f(2.,-2.);
 let ray=vec3f((ndc-view.lens.zw)/view.lens.xy,-1.);
 let rgb=textureLoad(colour,pixel,0).rgb;
 // A zero-depth background is a direction. Translation must not move it.
 if(!(d>0. && d>view.info.x)){
   points[id.x]=Hit((view.matrix*vec4f(ray,0.)).xyz,pack4x8unorm(vec4f(rgb,0.)));
   return;
 }
 let forward=view.info.y/(d-view.info.x);
 let p=view.matrix*vec4f(ray*forward,1.);
 points[id.x]=Hit(p.xyz,pack4x8unorm(vec4f(rgb,1.)));
}
@group(0) @binding(4) var<storage,read> cloud:array<Hit>;`

const code =
  captureWGSL +
  `
struct Disc{
 @builtin(position) pos:vec4f,
 @location(0) rgb:vec3f,
 @location(1) q:vec2f
}
// A single contiguous vertex stream per slot avoids one tiny instance per hit.
@vertex fn project(@builtin(vertex_index) vertex:u32)->Disc{
 let hit=cloud[vertex/6u];
 let i=array<u32,6>(0,1,2,2,1,3)[vertex%6u];
 let sky=(hit.c>>24u)==0u;
 var centre=view.matrix*vec4f(hit.p,select(1.,0.,sky));
 if(sky){centre.z=1e-25*centre.w;}
 let q=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
 if(centre.w<=0.){
    return Disc(vec4f(0.,0.,-1.,1.),vec3f(0.),q);
 }
 let depth=select(dot(hit.p-view.eye.xyz,view.lens.xyz),1.,sky);
 let radius=clamp(depth/centre.w*view.size.z,.5,5.)*view.info.z*1.62;
 let clip=vec4f(centre.xy+q*radius*centre.w/view.size.xy,centre.zw);
 return Disc(clip,unpack4x8unorm(hit.c).rgb,q);
}
@fragment fn splat(d:Disc)->@location(0) vec4f{
 if(dot(d.q,d.q)>1.){discard;}
 return vec4f(d.rgb,1.);
}`

export function worldSamples(device, format, stats) {
  const U = GPUBufferUsage
  const slots = []
  let compute,
    render,
    origin,
    number = 0
  function init() {
    const module = device.createShaderModule({ label: 'Atlas · world samples', code })
    compute = device.createComputePipeline({
      layout: 'auto',
      compute: { module, entryPoint: 'capture' },
    })
    render = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'project' },
      fragment: { module, entryPoint: 'splat', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
      depthStencil: {
        format: DEPTH_FORMAT,
        depthWriteEnabled: true,
        depthCompare: depthCompare('less'),
      },
    })
  }
  function update() {
    stats.slots = slots.length
    stats.worldSamples = slots.reduce((n, s) => n + s.count, 0)
    stats.worldBytes = slots.reduce((n, s) => n + s.bytes, 0)
  }
  function reset() {
    for (const s of slots) {
      s.buffer.destroy()
      s.uniform.destroy()
    }
    slots.length = number = 0
    origin = null
    update()
  }
  function allocate(width, height) {
    const slot = grid(width, height)
    slot.buffer = device.createBuffer({
      label: 'World XYZ · RGBA8',
      size: slot.count * 16,
      usage: U.STORAGE,
    })
    slot.uniform = device.createBuffer({ size: 128, usage: U.UNIFORM | U.COPY_DST })
    slot.group = device.createBindGroup({
      layout: render.getBindGroupLayout(0),
      entries: [
        { binding: 2, resource: { buffer: slot.uniform } },
        { binding: 4, resource: { buffer: slot.buffer } },
      ],
    })
    return slot
  }
  function write(s, matrix, lens, scale) {
    device.queue.writeBuffer(
      s.uniform,
      0,
      new Float32Array([
        ...matrix.elements,
        ...lens,
        s.lens[4],
        s.lens[5],
        s.stride,
        0,
        ...s.eye,
        0,
        s.width,
        s.height,
        scale,
        0,
      ]),
    )
  }
  function record(encoder, image, depth, frame, units) {
    const { width, height } = image
    const { matrix, lens } = frame
    origin ??= new Vector3().setFromMatrixPosition(matrix)
    const m = rebased(matrix, origin)
    const eye = new Vector3().setFromMatrixPosition(m)
    const forward = new Vector3().setFromMatrixColumn(m, 2).negate()
    const up = new Vector3().setFromMatrixColumn(m, 1)
    // Ignore jitter or tiny pans so three consecutive frames don't evict
    // the entire baseline. Keep optically distinct views at the same eye.
    if (
      slots.some(
        (s) =>
          eye.distanceTo(s.eye) < 0.18 * units &&
          forward.dot(s.forward) > 0.996 &&
          up.dot(s.up) > 0.996 &&
          lens.every((x, i) => Math.abs(x - s.lens[i]) < 0.001),
      )
    )
      return
    if (!render) init()
    const i = number++ % 3
    const s = (slots[i] ??= allocate(width, height))
    Object.assign(s, { width, height, eye, forward, up, lens })
    write(s, m, lens.slice(0, 4), 1)
    const pass = encoder.beginComputePass()
    pass.setPipeline(compute)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: compute.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: image.createView() },
          { binding: 1, resource: depth.createView() },
          { binding: 2, resource: { buffer: s.uniform } },
          { binding: 3, resource: { buffer: s.buffer } },
        ],
      }),
    )
    pass.dispatchWorkgroups(Math.ceil(s.count / 64))
    pass.end()
    update()
  }
  function draw(pass, camera, proj) {
    const m = proj.clone().multiply(rebased(camera.matrixWorld, origin).invert())
    pass.setPipeline(render)
    for (const s of slots) {
      write(s, m, [...s.forward, 0], proj.elements[5] / s.lens[1])
      pass.setBindGroup(0, s.group)
      pass.draw(6 * s.count)
    }
  }
  update()
  return { record, draw, reset }
}

// A live layer keeps its original colour texture, including HDR and alpha.
// Bin one hit per pixel with a portable 32-bit atomic. Only the competition
// uses a quantised rank. Reconstruct the winner's floating depth for actors.
// See the key range, decode and ordering proofs in lean/.
export const liveCapacity = 2 ** 21
const liveCode =
  captureWGSL +
  `
@group(0) @binding(5) var<storage,read_write> bins:array<atomic<u32>>;
@group(0) @binding(6) var<storage,read> winners:array<u32>;

fn local(hit:Hit)->vec3f{
 return (view.matrix*vec4f(hit.p,select(0.,1.,(hit.c>>24u)!=0u))).xyz;
}
fn depthOf(hit:Hit,q:vec3f)->f32{
 return select(0.,view.info.x+view.info.y/q.z,(hit.c>>24u)!=0u);
}
@compute @workgroup_size(64) fn scatter(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&cloud)){return;}
 let hit=cloud[id.x];
 let q=local(hit);
 if(!(q.z>0.)){return;}
 let ndc=q.xy*view.lens.xy/q.z+view.lens.zw;
 let p=(ndc*vec2f(.5,-.5)+.5)*view.size.xy;
 if(any(p<vec2f(0.))||any(p>=view.size.xy)){return;}
 var rank=1u; // zero is empty, one is sky
 if((hit.c>>24u)!=0u){
   let d=depthOf(hit,q);
   if(!(d>0. && d<=1.)){return;}
   rank=2u+u32(clamp(2045.+log2(d)*64.,0.,2045.));
 }
 let pixel=u32(p.y)*u32(view.size.x)+u32(p.x);
 atomicMax(&bins[pixel],(rank<<21u)|id.x);
}

@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(vec2f(f32(i&1u),f32(i>>1u))*4.-1.,0.,1.);
}
struct Surface{ @location(0) color:vec4f, @builtin(frag_depth) depth:f32 }
fn nearestBackground(p:vec2i,best:u32)->u32{
 if(any(p<vec2i(0))||any(p>=vec2i(view.size.xy))){return best;}
 let v=winners[u32(p.y)*u32(view.size.x)+u32(p.x)];
 return select(best,v,v!=0u && (best==0u||v<best));
}
@fragment fn resolve(@builtin(position) pos:vec4f)->Surface{
 let w=u32(view.size.x);
 let p=vec2i(pos.xy);
 var key=winners[u32(p.y)*w+u32(p.x)];
 let covered=key!=0u;
 // Newly exposed strips take colour from behind the silhouette, never
 // invented depth that could hide a live hand, animal or wave.
 if(!covered){
   for(var r=1;r<=32;r*=2){
     key=nearestBackground(p+vec2i(r,0),key);
     key=nearestBackground(p-vec2i(r,0),key);
     key=nearestBackground(p+vec2i(0,r),key);
     key=nearestBackground(p-vec2i(0,r),key);
     if(key!=0u){break;}
   }
   if(key==0u){return Surface(textureLoad(colour,p,0),0.);}
 }
 let i=key&0x1fffffu;
 let c=textureLoad(colour,vec2i(vec2u(i%w,i/w)),0);
 if(!covered){return Surface(c,0.);}
 let hit=cloud[i];
 return Surface(c,depthOf(hit,local(hit)));
}`

// The same device commonly hosts several independent views (e.g. mirrors).
const pipelines = new WeakMap()
function livePipelines(device, format) {
  let formats = pipelines.get(device)
  if (!formats) pipelines.set(device, (formats = new Map()))
  if (formats.has(format)) return formats.get(format)
  const module = device.createShaderModule({ label: 'Atlas · live world hits', code: liveCode })
  const compute = (entryPoint) =>
    device.createComputePipeline({
      layout: 'auto',
      compute: { module, entryPoint },
    })
  const resolve = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'screen' },
    fragment: { module, entryPoint: 'resolve', targets: [{ format }] },
    depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: true, depthCompare: 'always' },
  })
  const passes = { capture: compute('capture'), scatter: compute('scatter'), resolve }
  formats.set(format, passes)
  return passes
}

// Keep translations in JS doubles until subtracting the capture origin.
// The source matrix maps view-space -Z into the camera's forward direction.
// Destination rows give right, up and positive forward distance.
export function liveMatrix(frame, origin) {
  const { rt, up, fw, eye } = frame
  if (!origin) return [...rt, 0, ...up, 0, ...fw.map((v) => -v), 0, 0, 0, 0, 1]
  const offset = eye.map((v, i) => origin[i] - v)
  const dot = (a) => a.reduce((s, v, i) => s + v * offset[i], 0)
  return [
    rt[0],
    up[0],
    fw[0],
    0,
    rt[1],
    up[1],
    fw[1],
    0,
    rt[2],
    up[2],
    fw[2],
    0,
    dot(rt),
    dot(up),
    dot(fw),
    1,
  ]
}

export function liveSamples(device, color, depth) {
  const { width, height, format } = color
  const count = width * height
  if (!count || count > liveCapacity) throw new RangeError('Atlas live sample capacity')
  const { capture, scatter, resolve } = livePipelines(device, format)
  const U = GPUBufferUsage
  const buffer = (size, usage) => device.createBuffer({ size, usage })
  const cloud = buffer(count * 16, U.STORAGE)
  const bins = buffer(count * 4, U.STORAGE | U.COPY_DST)
  const original = buffer(128, U.UNIFORM | U.COPY_DST)
  const current = buffer(128, U.UNIFORM | U.COPY_DST)
  const rgb = color.createView()
  const bind = (pipeline, resources) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: Object.entries(resources).map(([key, resource]) => ({ binding: Number(key), resource })),
    })
  const record = bind(capture, {
    0: rgb,
    1: depth.createView(),
    2: { buffer: original },
    3: { buffer: cloud },
  })
  const read = { 2: { buffer: current }, 4: { buffer: cloud } }
  const project = bind(scatter, { ...read, 5: { buffer: bins } })
  const shade = bind(resolve, { 0: rgb, ...read, 6: { buffer: bins } })
  function write(uniform, frame, origin) {
    device.queue.writeBuffer(
      uniform,
      0,
      new Float32Array([
        ...liveMatrix(frame, origin),
        ...frame.lens,
        ...frame.depth,
        1,
        0,
        0,
        0,
        0,
        0,
        width,
        height,
        1,
        0,
      ]),
    )
  }
  function dispatch(encoder, pipeline, group) {
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(count / 64))
    pass.end()
  }
  return {
    bytes: 20 * count + 256,
    record(encoder, frame) {
      write(original, frame)
      dispatch(encoder, capture, record)
    },
    draw(encoder, frame, origin, c, z) {
      write(current, frame, origin)
      encoder.clearBuffer(bins)
      dispatch(encoder, scatter, project)
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: c.createView(), loadOp: 'clear', storeOp: 'store' }],
        depthStencilAttachment: {
          view: z.createView(),
          depthLoadOp: 'clear',
          depthClearValue: 0,
          depthStoreOp: 'store',
        },
      })
      pass.setPipeline(resolve)
      pass.setBindGroup(0, shade)
      pass.draw(3)
      pass.end()
    },
    release() {
      for (const b of [cloud, bins, original, current]) b.destroy()
    },
  }
}
