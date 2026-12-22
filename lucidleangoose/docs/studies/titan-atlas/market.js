import { flightSuit, mark } from './ana.js'
import { company, moth } from './company.js'
import { orchid } from './orchid.js'
import { lamplight } from './lamplight.js'
import { basis } from '../../../src/engine/planet-field.js'

// Counter and building bounds come from the same pieces as the scenery.
const obstacles =
  basis +
  `
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
struct Bounds {centre:vec4f,extent:vec4f}
@group(0) @binding(1) var<storage,read> solids:array<Bounds>;
@group(0) @binding(2) var<storage,read_write> result:Record;
fn boxGap(d:vec3f,e:vec3f)->f32{
 let a=abs(d)-e;
 return length(max(a,vec3f(0.)))+min(max(a.x,max(a.y,a.z)),0.);
}
fn hit(p:vec3f,d:vec3f,e:vec3f)->vec2f{
 let inv=1./select(vec3f(1.e-10),d,abs(d)>vec3f(1.e-10));
 let a=(-e-p)*inv;let b=(e-p)*inv;
 let low=min(a,b);let high=max(a,b);
 return vec2f(max(low.x,max(low.y,low.z)),min(high.x,min(high.y,high.z)));
}
@compute @workgroup_size(32)
fn check(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&solids)){return;}
 let b=solids[id.x];
 let v=F.eye.xyz-b.centre.xyz;
 let e=b.extent.xyz;
 let gap=boxGap(v,e);
 atomicMin(&result.gap,(u32(clamp(20.+gap,0.,1000.)*10000.)<<4u)|14u);
 let prior=F.previous.xyz-b.centre.xyz;
 let seg=hit(prior,v-prior,e+.06);
 if(seg.x<1. && seg.y>0. && seg.x<seg.y && (seg.x>0. || gap<boxGap(prior,e)-.0001)){atomicOr(&result.blocked,8u);}
 let ray=hit(v,F.fw.xyz,e);
 if(ray.x>=0. && ray.x<=ray.y){atomicMin(&result.ray,(u32(min(ray.x,20000.)*1000.)<<4u)|14u);}
}
`

export async function nightMarket({ device, format, measurement, uniform, make, write, anaURL }) {
  const hdr = 'rgba16float'
  const city = orchid()
  const U = GPUBufferUsage
  function asset(label, data, usage) {
    const b = make(label, data.byteLength, usage | U.COPY_DST)
    write(b, data)
    return b
  }
  const vertices = asset('Orchid Walk', city.vertices, U.VERTEX)
  const indices = asset('Orchid indices', city.indices, U.INDEX)
  const walls = asset('Orchid obstacles', city.solids, U.STORAGE)
  const alternate = make('Mirror frame', 192, U.UNIFORM | U.COPY_DST)
  const sampler = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const actors = company(device, hdr, measurement)
  const module = device.createShaderModule({ code: lamplight, label: 'Orchid Walk · Lanterns' })
  const contact = device.createShaderModule({ code: obstacles, label: 'Orchid Walk · Ranges' })
  for (const m of [module, contact]) {
    const errors = (await m.getCompilationInfo()).messages.filter((x) => x.type === 'error')
    if (errors.length) throw Error('Orchid Walk ' + errors[0].lineNum + ' ' + errors[0].message)
  }
  const bind = (pipe, resources) =>
    device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: resources.flatMap((r, binding) =>
        r ? [{ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r }] : [],
      ),
    })
  const source = {
    arrayStride: 40,
    attributes: ['float32x3', 'float32x3', 'float32x4'].map((format, shaderLocation) => ({
      format,
      shaderLocation,
      offset: shaderLocation * 12,
    })),
  }
  function pipeline(entryPoint, depth = false, geo = false) {
    return device.createRenderPipelineAsync({
      layout: 'auto',
      label: entryPoint,
      vertex: { module, entryPoint: geo ? 'setVS' : 'screen', buffers: geo ? [source] : [] },
      fragment: { module, entryPoint, targets: [{ format: entryPoint === 'finish' ? format : hdr }] },
      ...(depth
        ? {
            depthStencil: {
              format: 'depth32float',
              depthCompare: geo ? 'greater' : 'always',
              depthWriteEnabled: geo,
            },
          }
        : {}),
    })
  }
  const [cast, sky, street, sparks, streak, finish, probe] = await Promise.all([
    actors,
    pipeline('vault', true),
    pipeline('setFS', true, true),
    pipeline('sparks'),
    pipeline('streak'),
    pipeline('finish'),
    device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module: contact, entryPoint: 'check' },
    }),
  ])
  const checks = bind(probe, [uniform, walls, measurement])
  const flame = make('Lamp moth', 16, U.UNIFORM | U.COPY_DST)
  const ana = await flightSuit({
    url: anaURL,
    device,
    hdr,
    asset,
    make,
    bind,
    frames: [uniform, alternate],
    flame,
    measurement,
    sweep: cast.sweep,
  })
  const footprints = asset(
    'Contact shade',
    new Float32Array([...cast.contacts, ...city.contacts, mark[0], mark[2], 0.42, 0.48]),
    U.STORAGE,
  )
  const back = [uniform, alternate].map((u) => [
    bind(sky, [u]),
    bind(street, [u, null, null, null, null, null, flame]),
  ])
  const T = GPUTextureUsage
  let dimensions = '',
    layers,
    post,
    lights = [],
    textures = []
  function surface(w, h, depth = false, sample = false) {
    const tex = device.createTexture({
      size: [w, h],
      format: depth ? 'depth32float' : hdr,
      usage: T.TEXTURE_BINDING | T.RENDER_ATTACHMENT | (depth ? (sample ? T.COPY_DST : T.COPY_SRC) : 0),
    })
    textures.push(tex)
    return { tex, view: tex.createView() }
  }
  function resize(w, h) {
    if (dimensions === w + ':' + h) return
    dimensions = w + ':' + h
    textures.forEach((t) => t.destroy())
    textures = []
    layers = [1, 0.375].map((s) => {
      const x = Math.ceil(w * s),
        y = Math.ceil(h * s)
      return { w: x, h: y, c: surface(x, y), z: surface(x, y, true), occluder: surface(x, y, true, true) }
    })
    lights = [0, 1].map(() => surface(Math.ceil(w / 4), Math.ceil(h / 4)))
    post = [
      bind(sparks, [null, layers[0].c.view, null, null, sampler]),
      bind(streak, [null, null, null, null, sampler, lights[0].view]),
      bind(finish, [
        uniform,
        layers[0].c.view,
        layers[1].c.view,
        layers[0].z.view,
        sampler,
        lights[1].view,
        null,
        footprints,
      ]),
    ]
  }
  function open(cmd, view, depth, loadOp = 'clear') {
    return cmd.beginRenderPass({
      colorAttachments: [{ view, loadOp, storeOp: 'store', clearValue: [0, 0, 0, 1] }],
      ...(depth
        ? {
            depthStencilAttachment: {
              view: depth.view,
              depthClearValue: 0,
              depthLoadOp: loadOp,
              depthStoreOp: 'store',
            },
          }
        : {}),
    })
  }
  const run = (pass, pipe, group) => {
    pass.setPipeline(pipe)
    pass.setBindGroup(0, group)
    pass.draw(3)
  }
  return {
    summary: {
      actors: cast.actors.length + 1,
      anaTriangles: ana.triangles,
      regions: cast.actors.reduce((v, a) => v + a.program.visibleGroups.length, 0),
      primitives: cast.actors
        .flatMap((a) => a.program.visibleGroups)
        .reduce((v, g) => v + g.shapes.length, 0),
      obstacles: city.solids.length / 8,
    },
    sense(cmd, pass, frame, previous, f, w, h) {
      pass.setPipeline(probe)
      pass.setBindGroup(0, checks)
      pass.dispatchWorkgroups(Math.ceil(city.solids.length / 256))
      write(flame, new Float32Array([...moth(frame.time || 0).toArray(), 1]))
      // All contact writers share a single minimum before cast.update resolves it.
      cast.beginSweep()
      ana.sense(pass)
      cast.update(cmd, pass, frame, previous, frame.time || 0, f, w, h)
    },
    render(cmd, target, frame, f, w, h, constants) {
      resize(w, h)
      ana.light(cmd)
      for (let i = 0; i < 2; i++) {
        const l = layers[i]
        const reflect = ([x, y, z]) => [x, -y, z]
        const view = i
          ? {
              eye: reflect(frame.eye),
              fw: reflect(frame.fw),
              rt: reflect(frame.rt),
              up: reflect(frame.up),
              time: frame.time,
            }
          : frame
        if (i) constants(view, view.eye, w, h, 0, false, alternate)
        const front = open(cmd, l.c.view, l.z)
        run(front, sky, back[i][0])
        front.setPipeline(street)
        front.setBindGroup(0, back[i][1])
        front.setVertexBuffer(0, vertices)
        front.setIndexBuffer(indices, 'uint32')
        front.drawIndexed(city.indices.length)
        ana.render(front, i)
        front.end()
        cmd.copyTextureToTexture({ texture: l.z.tex }, { texture: l.occluder.tex }, [l.w, l.h])
        const fields = open(cmd, l.c.view, l.z, 'load')
        // Only the lower part of the mirror can reach the paving. Include
        // distortion, filtering and a margin for a slightly tilted horizon.
        let top = 0
        if (i && frame.up[1] > 0.001) {
          const edge = (frame.fw[1] - (Math.abs(frame.rt[1]) * f * w) / h) / (2 * f * frame.up[1])
          top = Math.min(l.h, Math.max(0, Math.floor((0.5 + edge - 0.04) * l.h) - 2))
        }
        if (top < l.h) {
          fields.setScissorRect(0, top, l.w, l.h - top)
          cast.render(fields, i, view, f, l.w, l.h, l.occluder.view)
        }
        fields.end()
      }
      for (const [i, pipeline] of [sparks, streak, finish].entries()) {
        const pass = open(cmd, i < 2 ? lights[i].view : target)
        run(pass, pipeline, post[i])
        pass.end()
      }
      return layers[0].z.tex
    },
  }
}
