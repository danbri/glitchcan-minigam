import { Matrix4, Vector3 } from 'three'
import { regionBatch } from '../../../src/engine/field-gpu.js'
import { portableFieldShaderSource } from '../../../src/engine/field-shader.js'
import { compileField } from '../../../src/engine/field-program.js'
import { parkiePose } from '../../../src/worlds/parkie-pose.js'
import dragon from '../../../public/dragon/squibb.json' with { type: 'json' }
import keeper from '../../../public/characters/parkie.json' with { type: 'json' }
import { settler } from './settlers.js'

// Use the field renderer itself for range, including its subtraction, sweeps,
// tapered capsules and membrane profiles. Results compete with the terrain.
const queries = `
struct Query { before:vec4f, aim:vec4f }
@group(0) @binding(3) var<uniform> probe:Query;
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
@group(0) @binding(4) var<storage,read_write> result:Record;
@compute @workgroup_size(32)
fn check(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&regions)){return;}
 let g=regions[id.x];
 if(g.info.y<1.){return;}
 let eye=camera.eye.xyz;
 let dir=probe.aim.xyz;
 let k=u32(probe.aim.w);
 let scale=probe.before.w;
 let bound=length(max(max(g.low.xyz-eye,eye-g.high.xyz),vec3f(0.)))*scale;
 let delta=eye-probe.before.xyz;
 if(bound<max(3.,length(delta)*scale+.1)){
   let d=regionDistance(g.info,eye)*scale;
   atomicMin(&result.gap,(u32(clamp(20.+d,0.,1000.)*10000.)<<4u)|k);
   if(bound<length(delta)*scale+.1 && length(delta)>0.){
     let old=regionDistance(g.info,probe.before.xyz)*scale;
     for(var i=1;i<=8;i++){
       let q=mix(probe.before.xyz,eye,f32(i)*.125);
       let gap=regionDistance(g.info,q)*scale;
       if(gap<.055 && gap<old-.00001){atomicOr(&result.blocked,4u);break;}
     }
   }
 }
 let span=slab(eye,dir,g.low.xyz,g.high.xyz);
 if(span.y<=max(0.,span.x)){return;}
 let t=traceInterval(g.info,eye,dir,max(.00001,span.x),span.y);
 if(t>=0.){atomicMin(&result.ray,(u32(min(t*scale,20000.)*1000.)<<4u)|k);}
}
`

const lamp = new Vector3(-2, 4.2, 3)
const axis = new Vector3(0, 1, 0)
function position(model, code, x, z, yaw, scale = 1) {
  const matrix = new Matrix4()
    .makeRotationY(yaw)
    .scale(new Vector3(scale, scale, scale))
    .setPosition(x, 0, z)
  return { ...model, code, scale, yaw, matrix, inverse: matrix.clone().invert() }
}
function cast() {
  const s = compileField(dragon),
    p = compileField(keeper)
  const squibb = {
    program: s,
    pose(t) {
      const breath = Math.sin(t * 1.53)
      const follow = 0.5 + 0.5 * Math.sin(t * 0.62)
      s.update({
        head: [0.22 + 0.15 * follow, 3.87 + 0.11 * breath - 0.13 * follow, 4.12],
        neck: [0.12, 3.91 + 0.085 * breath, 3.65],
        headTurn: [10 + 5 * follow + 2 * breath, 12 + 15 * follow, 3 - 6 * follow],
        spread: 0.43 + 0.035 * breath,
        beat: 0.085 * breath,
        blink: Math.pow(Math.max(0, Math.sin(t * 1.27 - 1)), 150),
        jaw: 0.2 + 0.064 * breath,
        lookX: 0.41 * follow,
        lookY: -0.32,
        breath: 0.54 + 0.4 * breath,
        wind: 0.13 * Math.cos(t * 1.2),
      })
    },
  }
  const parkie = {
    program: p,
    pose(t) {
      p.update(
        parkiePose({
          time: t,
          look: 0.28 * Math.sin(t),
          wave: 0.19 + 0.56 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.62), 3),
          scowl: 0.18,
        }),
      )
    },
  }
  return [
    position(squibb, 8, -1.35, -3.4, 0.135, 0.78),
    position(parkie, 9, 1.43, 1.64, -0.9, 1),
    ...[
      [-1.92, 1.68, 1.76, 1, 'coat'],
      [-2.74, 1.17, 1.28, 2, 'suit'],
      [2.62, 0.7, -1.0, 3, 'android'],
      [-3.5, -2.0, 1, 5, 'coat'],
      [4, -2.3, -2, 7, 'suit'],
      [-5.4, 1, -1.5, 8, 'android'],
      [5.38, 1.1, 1.2, 9, 'coat'],
    ].map(([x, z, yaw, seed, kind]) => {
      const model = settler(kind, seed)
      return position(
        {
          ...model,
          pose(t) {
            model.pose(t, 0.18 * Math.sin(0.91 * t + seed), 0.32 * Math.max(0, Math.sin(0.72 * t + seed)))
          },
        },
        kind === 'android' ? 13 : 12,
        x,
        z,
        yaw,
      )
    }),
  ]
}

// The field and disc passes use identical perspective and reversed depth.
// A reflected view changes handedness, but positive forward depth stays positive.
function viewMatrix({ eye, rt, up, fw }, f, aspect) {
  const row = (a, s) => [...a.map((v) => v / s), -a.reduce((d, v, i) => d + v * eye[i], 0) / s]
  return new Matrix4().set(...row(rt, f * aspect), ...row(up, f), 0, 0, 0, 0.018, ...row(fw, 1))
}
function camera(actor, frame, f, w, h) {
  const clip = viewMatrix(frame, f, w / h).multiply(actor.matrix)
  const origin = new Vector3(...frame.eye).applyMatrix4(actor.inverse)
  const data = new Float32Array(52)
  clip.toArray(data)
  origin.toArray(data, 16)
  const sun = new Vector3(-0.65, 0.74, 0.4).normalize().applyAxisAngle(axis, -actor.yaw)
  lamp.clone().applyMatrix4(actor.inverse).toArray(data, 20)
  data[23] = 1.8
  sun.toArray(data, 24)
  data.set([0.84, 0.63, 0.45, 0.56], 28)
  data[32] = actor.code === 8 ? 1 : actor.code === 9 ? 5 : 4
  if (actor.code === 9) data.set([0.47, 0.57, 0.79, 1], 20)
  data[33] = 0.17 / h
  data[34] = actor.yaw
  data[35] = actor.code === 9 ? 0.74 : 0
  new Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z).multiply(clip.invert()).toArray(data, 36)
  return data
}

export async function company(device, format, measurement) {
  const actors = cast()
  const module = device.createShaderModule({
    label: 'Orchid Walk · Lucid fields',
    code: portableFieldShaderSource() + queries,
  })
  const errors = (await module.getCompilationInfo()).messages.filter((m) => m.type === 'error')
  if (errors.length) throw Error('Orchid fields ' + errors[0].lineNum + ' ' + errors[0].message)
  const [pipeline, test] = await Promise.all([
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'quad' },
      fragment: { module, entryPoint: 'trace', targets: [{ format }] },
      primitive: { topology: 'triangle-strip' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' },
    }),
    device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'check' } }),
  ])
  const bind = (pipe, resources) =>
    device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: resources.flatMap((buffer, binding) =>
        buffer ? [{ binding, resource: binding === 6 ? buffer : { buffer } }] : [],
      ),
    })
  const uniform = (size) =>
    device.createBuffer({ size, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const gpu = { device, fieldMode: 'portable' }
  for (const actor of actors) {
    actor.batch = regionBatch(gpu, actor.program, false)
    const { shapes, ranges, rests } = actor.batch.portableInputs
    const query = (actor.query = uniform(32))
    actor.views = [uniform(208), uniform(208)]
    actor.test = bind(test, [actor.views[0], shapes, ranges, query, measurement, null, null, null, rests])
    actor.groups = []
    actor.bind = (i, depth) =>
      bind(pipeline, [actor.views[i], shapes, ranges, null, null, null, depth, null, rests])
  }
  return {
    actors,
    update(cmd, pass, frame, previous, t, f, w, h) {
      for (const a of actors) {
        a.pose(t)
        const data = camera(a, frame, f, w, h)
        a.batch.encode(cmd, data.subarray(0, 36), null)
        const point = new Vector3(...previous).applyMatrix4(a.inverse)
        const d = new Vector3(...frame.fw).transformDirection(a.inverse)
        device.queue.writeBuffer(a.query, 0, new Float32Array([...point, a.scale, ...d, a.code]))
        device.queue.writeBuffer(a.views[0], 0, data)
        pass.setPipeline(test)
        pass.setBindGroup(0, a.test)
        pass.dispatchWorkgroups(Math.ceil(a.batch.count / 32))
      }
    },
    render(pass, i, frame, f, w, h, depth) {
      pass.setPipeline(pipeline)
      for (const a of actors) {
        device.queue.writeBuffer(a.views[i], 0, camera(a, frame, f, w, h))
        if (a.groups[i]?.depth !== depth) a.groups[i] = { depth, bind: a.bind(i, depth) }
        pass.setBindGroup(0, a.groups[i].bind)
        pass.draw(4, a.batch.count)
      }
    },
  }
}
