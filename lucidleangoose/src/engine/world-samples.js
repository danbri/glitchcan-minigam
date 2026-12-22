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

const code = `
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
@group(0) @binding(4) var<storage,read> cloud:array<Hit>;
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
