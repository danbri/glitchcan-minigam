import { Matrix4, Vector3 } from 'three'
import { regionBatch } from '../field-gpu.js'
import { portableFieldShaderSource } from '../field-shader.js'
import { compileField } from '../field-program.js'
import { parkiePose } from '../../worlds/parkie-pose.js'
import dragon from '../../../public/dragon/squibb.json' with { type: 'json' }
import keeper from '../../../public/characters/parkie.json' with { type: 'json' }
import { settler } from './settlers.js'

// Use the field renderer itself for range, including its subtraction, sweeps,
// tapered capsules and membrane profiles. Results compete with the terrain.
const queries = `
// Supply the same lamp and night levels as a fleet instance. The sun has
// already been rotated into the actor frame in camera().
@fragment fn night(input:Tile)->Fragment {
 pose.turn=vec4f(0.,0.,0.,1.);
 pose.light=vec4f(.95,.14,0.,0.);
 var hit=traceAt(input,input.id,camera.vp,camera.eye.xyz);
 // m_tone encodes display levels. Recover its linear output before the
 // Wharf HDR pass applies the river's exposure and transfer function.
 if(camera.control.x==4.){
   let a=max(.0001,hit.color.a);
   let x=pow(max(hit.color.rgb/a,vec3f(0.)),vec3f(2.2));
   let radiance=min(x,vec3f(.6))-.4*log(clamp((1.-x)*2.5,vec3f(.001),vec3f(1.)));
   hit.color=vec4f(radiance*a,hit.color.a);
 }
 return hit;
}
struct Query { before:vec4f, aim:vec4f }
@group(0) @binding(3) var<uniform> probe:Query;
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
@group(0) @binding(4) var<storage,read_write> result:Record;
// A retreat from Parkie used to hit a different part of the same body.
// Compare union minima in micrometres, as in Planet.actor_escape/actor_stop.
struct Sweep {old:atomic<i32>,along:atomic<i32>}
@group(0) @binding(9) var<storage,read_write> sweep:Sweep;
@compute @workgroup_size(1)
fn resolveContact(){
 if(atomicLoad(&sweep.along)+10<atomicLoad(&sweep.old)){atomicOr(&result.blocked,4u);}
}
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
     atomicMin(&sweep.old,i32(old*1e6));
     for(var i=1;i<=8;i++){
       let q=mix(probe.before.xyz,eye,f32(i)*.125);
       let gap=regionDistance(g.info,q)*scale;
       atomicMin(&sweep.along,i32(gap*1e6));
     }
   }
 }
 let span=slab(eye,dir,g.low.xyz,g.high.xyz);
 if(span.y<=max(0.,span.x)){return;}
 let t=traceInterval(g.info,eye,dir,max(.00001,span.x),span.y);
 if(t>=0.){atomicMin(&result.ray,(u32(min(t*scale,20000.)*1000.)<<4u)|k);}
}
`

// The moth's light travels with its wings, including in the mirror.
export function moth(t) {
  return new Vector3(
    0.53 + 0.16 * Math.sin(t * 0.62),
    2.07 + 0.29 * Math.cos(t * 1.24) + 0.068 * Math.sin(4.1 * t),
    1.42 + 0.22 * Math.cos(t * 0.62),
  )
}
const axis = new Vector3(0, 1, 0)
export function position(model, code, x, z, yaw, scale = 1) {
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
        head: [0.18 + 0.23 * follow, 3.83 + 0.12 * breath - 0.18 * follow, 4.12],
        neck: [0.12, 3.91 + 0.085 * breath, 3.65],
        headTurn: [10 + 5 * follow + 2 * breath, 12 + 15 * follow, 3 - 6 * follow],
        spread: 0.43 + 0.035 * breath,
        beat: 0.085 * breath,
        blink: Math.pow(Math.max(0, Math.sin(t * 1.27 + 1.3)), 150),
        fire: 0.16 + 0.39 * follow,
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
          look: -0.18 + 0.25 * Math.sin(t * 0.62),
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
      [-1.92, 1.68, 2.41, 1, 'coat'],
      [-2.74, 1.17, 2.2, 2, 'suit'],
      [3.23, 1.21, -1.76, 3, 'android'],
      [-3.5, -2.0, 1, 5, 'coat'],
      [4, -2.3, -0.98, 7, 'suit'],
      [-5.4, 1, -1.5, 8, 'android'],
      [4.72, 1.43, -1.71, 9, 'coat'],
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
export function viewMatrix({ eye, rt, up, fw }, f, aspect) {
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
  moth(frame.time || 0)
    .applyMatrix4(actor.inverse)
    .toArray(data, 20)
  data[23] = 1.04
  if (actor.code === 12) sun.set(-0.46, 0.66, 0.74).normalize()
  sun.toArray(data, 24)
  data.set([0.84, 0.63, 0.45, 0.56], 28)
  data[32] = actor.code === 8 ? 1 : 5
  if (actor.code !== 8) {
    data.set([0.17, 0.34, 0.64, 1], 20)
    data.set([0.91, 0.56, 0.32, actor.code === 9 ? 0.55 : 0.38], 28)
  }
  if (actor.animal) {
    new Vector3(-932.3, 5.8, 19.3).applyMatrix4(actor.inverse).toArray(data, 20)
    data[23] = frame.lamp
    new Vector3(...frame.key).applyAxisAngle(axis, -actor.yaw).toArray(data, 24)
    data.set(frame.tint, 28)
    data.set([4, 0, actor.yaw, actor.animal], 32)
  }
  data[33] = (actor.animal ? 2 * f : 0.17) / h
  data[34] = actor.yaw
  if (!actor.animal) data[35] = actor.code === 8 ? 0 : 0.88
  new Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z).multiply(clip.invert()).toArray(data, 36)
  return data
}

export async function company(device, format, measurement, actors = cast()) {
  // All nine are planted in this scene. Project the dragon's toe centres
  // instead of casting a single shadow under its belly.
  const contacts = []
  for (const a of actors) {
    const x = a.matrix.elements[12],
      z = a.matrix.elements[14]
    if (a.animal) continue
    if (a.code === 8) {
      contacts.push(x, z, 2.34, 3.46)
      for (const g of a.program.visibleGroups) {
        const s = g.shapes[0]
        if (!s.layerId.endsWith('/Paw/Toe')) continue
        const c = s.center.clone().applyMatrix4(a.matrix)
        contacts.push(c.x, c.z, 0.24, 0.48)
      }
    } else contacts.push(x, z, a.code === 9 ? 0.61 : 0.39, 0.45)
  }
  const module = device.createShaderModule({
    label: 'Orchid Walk · Lucid fields',
    code: portableFieldShaderSource() + queries,
  })
  const errors = (await module.getCompilationInfo()).messages.filter((m) => m.type === 'error')
  if (errors.length) throw Error('Orchid fields ' + errors[0].lineNum + ' ' + errors[0].message)
  const [pipeline, test, resolve] = await Promise.all([
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'quad' },
      fragment: { module, entryPoint: 'night', targets: [{ format }] },
      primitive: { topology: 'triangle-strip' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' },
    }),
    device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'check' } }),
    device.createComputePipelineAsync({
      layout: 'auto',
      compute: { module, entryPoint: 'resolveContact' },
    }),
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
  const sweep = device.createBuffer({ size: 8, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
  const initial = new Int32Array([55000, 55000])
  const resolveGroup = bind(resolve, [null, null, null, null, measurement, null, null, null, null, sweep])
  const gpu = { device, fieldMode: 'portable' }
  for (const actor of actors) {
    actor.batch = regionBatch(gpu, actor.program, false)
    const { shapes, ranges, rests } = actor.batch.portableInputs
    const query = (actor.query = uniform(32))
    actor.views = Array.from({ length: actor.animal ? 3 : 2 }, () => uniform(208))
    actor.test = bind(test, [
      actor.views[0],
      shapes,
      ranges,
      query,
      measurement,
      null,
      null,
      null,
      rests,
      sweep,
    ])
    actor.groups = []
    actor.bind = (i, depth) =>
      bind(pipeline, [actor.views[i], shapes, ranges, null, null, null, depth, null, rests])
  }
  return {
    actors,
    contacts,
    sweep,
    beginSweep() {
      device.queue.writeBuffer(sweep, 0, initial)
    },
    update(cmd, pass, frame, previous, t, f, w, h) {
      for (const a of actors) {
        a.pose(t, frame)
        if (a.absent) continue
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
      pass.setPipeline(resolve)
      pass.setBindGroup(0, resolveGroup)
      pass.dispatchWorkgroups(1)
    },
    render(pass, i, frame, f, w, h, depth) {
      pass.setPipeline(pipeline)
      for (const a of actors) {
        if (a.absent) continue
        device.queue.writeBuffer(a.views[i], 0, camera(a, frame, f, w, h))
        if (a.groups[i]?.depth !== depth) a.groups[i] = { depth, bind: a.bind(i, depth) }
        pass.setBindGroup(0, a.groups[i].bind)
        pass.draw(4, a.batch.count)
      }
    },
  }
}
