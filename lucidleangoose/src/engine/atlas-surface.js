// A retained, view-local lattice. Each texel is a colour + reversed-depth
// sample. Positions are reconstructed at draw time, never read back to JS.
// See Planet.lean for the camera convention and raster-centre identities.
import { worldSamples } from './world-samples.js'
import { Matrix4 } from 'three'
import { DEPTH_CLEAR, DEPTH_FORMAT, depthCompare, reverseDepth } from './depth.js'

export const surfaceModes = ['live', 'points', 'depth', 'source', 'survey', 'trail']
export function lensOf(projection) {
  const m = projection.elements
  return [m[0], m[5], -m[8], -m[9], -m[10], m[14]]
}

export function projectionOf(camera, lens) {
  if (lens == null) return reverseDepth(camera.projectionMatrix.clone())
  const k = 1 / lens
  return new Matrix4().set(k / camera.aspect, 0, 0, 0, 0, k, 0, 0, 0, 0, 0, 0.018, 0, 0, -1, 0)
}

const shader = `
struct Camera {
  relative:mat4x4f, // projection(new) * view(new) * world(old)
  lens:vec4f, // x/y scale, off-axis centre
  z:vec4f, // A, B, mode, stride
}
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var surface:texture_depth_2d;
@group(0) @binding(2) var<uniform> C:Camera;
fn forward(d:f32)->f32{return C.z.y/max(1e-20,d-C.z.x);}
fn hit(pixel:vec2i,d:f32)->vec3f{
 let uv=(vec2f(pixel)+.5)/vec2f(textureDimensions(surface));
 let ndc=(uv-.5)*vec2f(2.,-2.);
 return vec3f((ndc-C.lens.zw)/C.lens.xy,-1.)*forward(d);
}
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
}
@fragment fn light(@builtin(position) pos:vec4f)->@location(0) vec4f{
 let p=vec2i(pos.xy);
 let c=textureLoad(colour,p,0);
 let d=textureLoad(surface,p,0);
 if(C.z.z==3.){return c;}
 if(C.z.z==2.){
   if(d<=0.){return vec4f(.016,.03,.065,1.);}
   let level=log2(1.+forward(d));
   let band=.65+.35*cos(level*12.);
   return vec4f(mix(vec3f(.97,.74,.32),vec3f(.09,.6,.77),smoothstep(0.,6.,level))*band,1.);
 }
 if(d<=0.){return c;}
 // Local contact from pairs of opposing depth samples. Compare with
 // the tangent at the pixel. A planar slope cancels in reciprocal depth.
 let edge=vec2i(textureDimensions(surface))-1;
 let r=clamp(i32(round(f32(edge.y)*.005)),1,6);
 let slope=d-C.z.x;
 var cavity=0.;
 for(var i=0;i<4;i++){
   let dir=array<vec2i,4>(vec2i(1,0),vec2i(0,1),vec2i(1,1),vec2i(1,-1))[i]*r;
   if(any(p<abs(dir))||any(p+abs(dir)>edge)){continue;}
   let a=textureLoad(surface,p+dir,0);
   let b=textureLoad(surface,p-dir,0);
   let gap=(a+b-2.*d)/slope;
   let jump=max(abs(a-d),abs(b-d))/slope;
   cavity+=smoothstep(.001,.026,gap)*(1.-smoothstep(.055,.14,jump));
 }
 return vec4f(c.rgb*(1.-.033*cavity),c.a);
}
struct Disc {
 @builtin(position) clip:vec4f,
 @location(0) rgb:vec3f,
 @location(1) local:vec2f
}
@vertex fn surfel(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Disc{
 let size=textureDimensions(surface);
 let stride=u32(C.z.w);
 let width=(size.x+stride-1u)/stride;
 let p=vec2i(vec2u(id%width,id/width)*stride);
 let d=textureLoad(surface,p,0);
 let q=vec2f(f32(i&1u),f32(i>>1u))*2.-1.;
 if(d<=0.){return Disc(vec4f(0.,0.,-1.,1.),vec3f(0.),q);}
 let h=hit(p,d);
 let centre=C.relative*vec4f(h,1.);
 let radius=clamp(-h.z/max(.0001,centre.w),.5,5.)*C.z.w*1.7;
 let clip=vec4f(centre.xy+q*radius*centre.w/vec2f(size),centre.zw);
 return Disc(clip,textureLoad(colour,p,0).rgb,q);
}
@fragment fn splat(s:Disc)->@location(0) vec4f{
 if(dot(s.local,s.local)>1.){discard;}
 return vec4f(s.rgb,1.);
}
@group(0) @binding(3) var<storage,read_write> samplePoint:vec4f;
@compute @workgroup_size(1) fn query(){
 let p=vec2i(samplePoint.xy);
 let d=textureLoad(surface,p,0);
 samplePoint=select(vec4f(0.),vec4f(hit(p,d),d),d>0.);
}`

export function atlasSurface(device, format) {
  const T = GPUTextureUsage,
    U = GPUBufferUsage
  const module = device.createShaderModule({ label: 'Atlas · retained surface', code: shader })
  const stats = { frames: 0, captures: 0, reused: 0, samples: 0, mode: 'live' }
  const world = worldSamples(device, format, stats)
  const uniform = device.createBuffer({ size: 96, usage: U.UNIFORM | U.COPY_DST })
  const pipe = (vertex, fragment, discs = false) =>
    device.createRenderPipeline({
      layout: 'auto',
      label: 'Atlas ' + fragment,
      vertex: { module, entryPoint: vertex },
      fragment: { module, entryPoint: fragment, targets: [{ format }] },
      ...(discs
        ? {
            primitive: { topology: 'triangle-strip' },
            depthStencil: { format: DEPTH_FORMAT, depthWriteEnabled: true, depthCompare: depthCompare('less') },
          }
        : {}),
    })
  const live = pipe('screen', 'light')
  const cloud = pipe('surfel', 'splat', true)
  const query = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'query' } })
  let image,
    depth,
    points,
    frame,
    mode = 'live',
    group,
    prior
  function reset() {
    world.reset()
    frame = group = prior = depth = null
    points?.destroy()
    points = null
  }
  function target(width, height) {
    if (image?.width !== width || image.height !== height) {
      reset()
      image?.destroy()
      image = device.createTexture({
        label: 'Atlas · colour',
        size: [width, height],
        format,
        usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_SRC | T.COPY_DST,
      })
    }
    return image
  }
  const entries = () => [
    { binding: 1, resource: depth.createView() },
    { binding: 2, resource: { buffer: uniform } },
  ]
  function resolve(encoder, out, z, camera, lens, units = 1) {
    const proj = projectionOf(camera, lens)
    const pipeline = mode === 'points' || mode === 'trail' ? cloud : live
    if (z) {
      if (depth !== z) group = null
      depth = z
      frame = { matrix: camera.matrixWorld.clone(), lens: lensOf(proj) }
      if (mode === 'survey') world.record(encoder, image, depth, frame, units)
      stats.captures++
    } else stats.reused++
    const { width, height } = image
    const stride = pipeline === cloud ? Math.max(1, Math.ceil(Math.sqrt((width * height) / 530000))) : 1
    const count = Math.ceil(width / stride) * Math.ceil(height / stride)
    const relative = proj.clone().multiply(camera.matrixWorldInverse.clone().multiply(frame.matrix))
    device.queue.writeBuffer(
      uniform,
      0,
      new Float32Array([...relative.elements, ...frame.lens, surfaceModes.indexOf(mode), stride]),
    )
    if (!group || prior !== pipeline) {
      group = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: image.createView() }, ...entries()],
      })
      prior = pipeline
    }
    const spec = {
      colorAttachments: [
        { view: out.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0.012, 0.024, 0.042, 1] },
      ],
    }
    if (pipeline === cloud) {
      points ??= device.createTexture({
        size: [width, height],
        format: DEPTH_FORMAT,
        usage: T.RENDER_ATTACHMENT,
      })
      spec.depthStencilAttachment = {
        view: points.createView(),
        depthLoadOp: 'clear',
        depthStoreOp: 'discard',
        depthClearValue: DEPTH_CLEAR,
      }
    }
    const pass = encoder.beginRenderPass(spec)
    const replay = mode === 'trail' && stats.slots > 0
    if (replay) world.draw(pass, camera, proj)
    else {
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      if (pipeline === cloud) pass.draw(4, count)
      else pass.draw(3)
    }
    pass.end()
    stats.frames++
    stats.samples = replay ? stats.worldSamples : count
    stats.mode = mode
  }
  // A pick reads one record on demand. It describes the visible depth
  // surface of the capture, not transparent overlays or occluded geometry.
  async function probe(u = 0.5, v = 0.5) {
    if (!frame || !(u >= 0 && u < 1 && v >= 0 && v < 1)) return null
    const snapshot = frame
    const result = device.createBuffer({ size: 16, usage: U.STORAGE | U.COPY_SRC | U.COPY_DST })
    const read = device.createBuffer({ size: 16, usage: U.MAP_READ | U.COPY_DST })
    try {
      device.queue.writeBuffer(
        result,
        0,
        new Float32Array([Math.floor(image.width * u), Math.floor(image.height * v), 0, 0]),
      )
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(query)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: query.getBindGroupLayout(0),
          entries: [...entries(), { binding: 3, resource: { buffer: result } }],
        }),
      )
      pass.dispatchWorkgroups(1)
      pass.end()
      encoder.copyBufferToBuffer(result, 0, read, 0, 16)
      device.queue.submit([encoder.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const [x, y, z, d] = new Float32Array(read.getMappedRange())
      if (!d) return null
      const m = snapshot.matrix.elements
      return {
        point: [0, 1, 2].map((i) => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12]),
        range: Math.hypot(x, y, z),
        depth: d,
      }
    } finally {
      read.destroy()
      result.destroy()
    }
  }
  return {
    target,
    resolve,
    probe,
    stats,
    reset,
    get mode() {
      return mode
    },
    set mode(value) {
      if (!surfaceModes.includes(value) || value === mode) return
      if (value === 'live' || value === 'survey' || value === 'source' || value === 'depth') world.reset()
      mode = value
    },
    get held() {
      return (mode === 'points' || mode === 'trail') && !!frame
    },
    dispose() {
      reset()
      image?.destroy()
      uniform.destroy()
    },
  }
}
