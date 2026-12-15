import { isHdrFormat, sceneOutputWGSL } from './scene-output.js'
// Rookstorm. WebGPU simulates and bins the flock. One indirect draw per mesh
// level, with no buffer readback or CPU traversal of individual birds.
import { rookModel } from '../worlds/rook-model.js'
import { squads, birdsPerSquad, liteSquads, roosts } from '../worlds/rook-flight.js'
import { REVERSED_Z, depthCompare } from './depth.js'

const total = squads * birdsPerSquad * 2
const stride = 48
const frames = 12
const common = /* wgsl */ `
struct Frame {
 vp:mat4x4f, eyeTime:vec4f, pixels:vec4f, first:vec4f, second:vec4f, rival:vec4f, head:vec4f, storm:array<vec4f,2>, screen:vec4f,
}
@group(0) @binding(0) var<uniform> frame:Frame;
`
const compute =
  common +
  /* wgsl */ `
struct Guide { point:vec4f, drift:vec4f }
struct Rook { p:vec4f, v:vec4f }
struct Feather { p:vec4f, v:vec4f, shade:vec4f }
struct Args { count:u32, instances:atomic<u32>, start:u32, base:i32, offset:u32 }
@group(0) @binding(1) var<storage,read> guides:array<Guide>;
@group(0) @binding(2) var<storage,read_write> state:array<Rook>;
@group(0) @binding(3) var<storage,read_write> visible:array<Feather>;
@group(0) @binding(4) var<storage,read_write> commands:array<Args>;
struct Spark { clip:vec4f, trail:vec4f, tint:vec4f }
@group(0) @binding(5) var<storage,read_write> lights:array<Spark>;
var<workgroup> neighbours:array<Rook,${birdsPerSquad}>;
fn random01(x:u32)->f32{
 var z=x*747796405u+2891336453u;
 z=((z>>((z>>28u)+4u))^z)*277803737u;
 return f32((z>>22u)^z)*2.32830643e-10;
}
@compute @workgroup_size(${birdsPerSquad})
fn flock(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) n:u32){
 let side=group.y;
 let storm=frame.storm[side]; // luminosity, throb phase, orbit blend, accumulated angle
 let knot=storm.z;
 let index=group.x+${squads}u*side;
 let id=index*${birdsPerSquad}u+n;
 let guide=guides[index];
 let go=guide.point.xyz;
 let now=frame.eyeTime.w;
 let lite=frame.pixels.z>.5;
 let elapsed=frame.pixels.y;
 let w=random01(id*5u);
 let r=vec3f(random01(id*5u+1u),random01(id*5u+2u),random01(id*5u+3u));
 let z=random01(id*5u+4u);
 let seed=(r-.5)*vec3f(.87,.71,.9);
 var p=state[id].p.xyz;
 var v=state[id].v.xyz;
 let init=state[id].p.w<.5 || frame.pixels.w>.5;
 if(init){
   p=go+seed*guide.point.w;
   v=guide.drift.xyz+vec3f(.2,.05,0.);
 }
 neighbours[n]=Rook(vec4f(p,1.),vec4f(v,1.));
 workgroupBarrier();
 // Bound neighbourhood cost. Close contacts dominate the steering, while
 // the moving guide keeps each wave coherent as it traverses the chasm.
 var separation=vec3f(0.);
 var centroid=vec3f(0.);
 var alignment=vec3f(0.);
 var count=0.;
 if(elapsed>0.){
   let stepN=select(1u,2u,lite);
   for(var i=0u;i<${birdsPerSquad}u;i+=stepN){
     let other=neighbours[(i+n)%${birdsPerSquad}u];
     let delta=p-other.p.xyz;
     let d2=dot(delta,delta);
     let influence=max(0.,1.-d2*4.);
     separation+=delta*max(0.,1.-d2*24.)/(d2+.002);
     centroid-=delta*influence;
     alignment+=(other.v.xyz-v)*influence;
     count+=influence;
   }
   let wind=sin(now*(1.42+w)+6.28*r);
   // Split long frames while reusing the one neighbourhood scan. Walk the
   // guide forward across those intervals instead of chasing its endpoint.
   let steer=(centroid*6.+alignment*2.1)/max(1.,count)+separation*mix(1.04,.24,knot);
   let steps=max(1u,u32(ceil(elapsed*(15.+knot*20.))));
   let dt=elapsed/f32(steps);
   for(var s=0u;s<steps;s++){
     let goal=go-guide.drift.xyz*(elapsed-f32(s+1u)*dt);
     let off=goal-p+(seed+.127*wind)*guide.point.w;
     // Tighten tracking in fast turns so neighbouring knots keep their
     // own angular momentum. Soft flocking still happens inside each knot.
     let a=off*mix(36.,96.,knot)+(guide.drift.xyz-v)*mix(8.6,16.,knot)+steer;
     v+=a*dt;
     v*=min(1.,max(5.6,1.5*length(guide.drift.xyz)+1.8)/max(length(v),.001));
     p+=v*dt;
     // Stay above the parapets and split around the two figures.
     var floorY=min(frame.first.y,frame.second.y)+.15;
     for(var j=0u;j<2u;j++){
       let home=select(frame.first,frame.second,j==1u);
       var gap=p-home.xyz;
       floorY=max(floorY,home.y+.15-max(0.,length(gap.xz)-.8)*1.5);
       gap.y-=clamp(gap.y,.1,frame.rival.w);
       let d=max(.0001,length(gap));
       let norm=gap/d;
       if(d<.53){
         v+=norm*(.53-d)*dt*45.;
         p+=norm*max(0.,.33-d);
       }
     }
     if(p.y<floorY){p.y=floorY; v.y=abs(v.y)*.74;}
   }
 }
 state[id]=Rook(vec4f(p,1.),vec4f(v,0.));
 // Keep cohorts simulated when a layer is hidden or the eye looks away.
 if(select(frame.first.w,frame.second.w,side==1u)<.5){return;}
 let h=frame.vp*vec4f(p,1.);
 // Use a common centre for both eyes. Thin the flock softly in the
 // controller's reach, with a clear sight line to the rival while aiming.
 var detail=1.;
 if(frame.head.w>0.){
    let q=(p-frame.head.xyz)/frame.rival.w;
    let d=max(.001,length(q));
    if(d<.49){return;}
    let sight=normalize(frame.second.xyz+vec3f(0.,.72*frame.rival.w,0.)-frame.head.xyz);
    let centre=smoothstep(.945,.992,dot(q/d,sight))*(1.-smoothstep(1.52,2.6,d));
    let density=mix(.32,1.,smoothstep(.68,2.26,d))*(1.-.99*centre);
    detail=smoothstep(-.068,.05,density-random01(id+5423u))*mix(.5,1.,smoothstep(.48,2.18,d));
    if(detail<.04){return;}
 }
 let span=(.104+.078*z)*select(1.,1.24,lite)*sqrt(frame.rival.w)*detail;
 let margin=vec2f(abs(frame.vp[0].x)+abs(frame.vp[2].x),abs(frame.vp[1].y)+abs(frame.vp[2].y)) * span;
 if(h.w<.12 || any(abs(h.xy)>vec2f(h.w)+margin) || h.z>h.w){return;}
 let px=span*frame.pixels.x/h.w;
 if(px<.66 || px<1.75*w){return;}
 // Stagger detail transitions across the flock without per-frame noise.
 let cost=px*(.87+.26*r.x)*select(1.,.64,lite);
 let tier=select(select(0u,1u,cost>9.5),2u,cost>38.);
 let k=tier*${total}u+atomicAdd(&commands[tier].instances,1u);
 let pace=now*(2.48+1.7*w)+storm.w*.20;
 let glide=smoothstep(.66,.94,sin(now*2.+r.x*30.));
 let phase=fract(pace+z+.11*sin(pace*2.))*${frames}.;
 let dir=normalize(v+vec3f(.008,.007,-.006));
 let bank=clamp((guide.drift.x*dir.z-guide.drift.z*dir.x)*.46+.32*sin(now*3.+6.28*w),-1.1,1.1);
 let rim=select(vec3f(.18,.71,1.),frame.rival.xyz,side==1u);
 let ember=smoothstep(.82,1.,r.y);
 let shine=(.097+.18*guide.drift.w)*(.16+.84*ember);
 var shade=mix(vec3f(.005,.007,.014),rim,shine+ember*(.32+guide.drift.w*.4));
 if(storm.x>.003){
   // Crest travels from knot to knot. Stable per-bird phase and selection
   // keep lights attached to each body through LOD and stereo transitions.
   let pulse=.5+.5*sin(storm.y+f32(group.x%3u)*2.0944);
   let wave=.5+.5*sin(storm.y*.74-f32(group.x)*2.4+1.25*r.z);
   let glitter=.5+.5*sin(now*(4.2+w*5.5)+17.*r.x+storm.y*.52);
   let hot=storm.x*(.47+.35*pulse+.52*wave*wave)*(.51+.49*glitter);
   let tail=random01(id+17591u);
   let neon=select(mix(vec3f(.03,.56,1.),vec3f(.25,1.,.69),r.z),mix(frame.rival.xyz,vec3f(1.,.78,.37),r.z*.52),side==1u);
   shade+=neon*hot*(.042+.19*ember);
   let density=select(.151,.32,lite)*mix(.48,1.,min(1.,storm.x));
   if(tail<density){
      let energy=hot*smoothstep(0.,.24,1.-tail/density)*detail;
      let d=frame.vp*vec4f(dir,0.);
      let projected=(d.xy-d.w*h.xy/h.w)*frame.screen.xy;
      let tangent=projected/max(.0001,length(projected));
      let radius=clamp(px*(.98+.16*hot),3.4,select(27.,18.,lite));
      let path=radius*clamp(.12*length(v)/frame.rival.w,.22,1.76);
      let at=atomicAdd(&commands[3].instances,1u);
      lights[at]=Spark(h,vec4f(tangent,path,radius),vec4f(neon,energy));
      shade+=neon*energy*.9;
   }
 }
 // Store glide weight in the length of the direction, leaving the
 // compact instance record at three vec4s.
 visible[k]=Feather(vec4f(p,span),vec4f(dir*(1.-.5*glide),bank),vec4f(shade,phase));
}
`
const render =
  common +
  /* wgsl */ `
@group(0) @binding(1) var<storage,read> poses:array<vec4f>;
struct Vary {@builtin(position) clip:vec4f,@location(0) tint:vec3f}
@vertex fn wing(@builtin(vertex_index) index:u32,
 @location(0) p:vec4f,@location(1) v:vec4f,@location(2) shade:vec4f)->Vary{
 let glide=saturate(2.-2.*length(v.xyz));
 let forward=normalize(v.xyz);
 let phase=shade.w;
 let j=index*${frames}u;
 let a=u32(phase);
 let stroke=mix(poses[j+a],poses[j+(a+1u)%${frames}u],fract(phase));
 let pose=mix(stroke,poses[j],glide);
 let side=normalize(vec3f(v.z+.00001,0.,-v.x));
 let rise=cross(forward,side);
 let across=side*cos(v.w)+rise*sin(v.w);
 let up=cross(forward,across);
 let pt=p.xyz+p.w*(pose.x*across+pose.y*up+pose.z*forward);
 var o:Vary;
 o.clip=frame.vp*vec4f(pt,1.);
 let edge=smoothstep(.11,.53,abs(pose.x));
 let tone=clamp(pose.w*18.+edge*.37,0.,1.4);
 let pearl=shade.rgb*(.22+tone)+pose.w*vec3f(.17,.22,.31);
 o.tint=pow(max(vec3f(.0001),pearl),vec3f(.46));
 return o;
}
@fragment fn plumage(i:Vary)->@location(0) vec4f{return vec4f(sceneOut(i.tint),1.);}
`

// Add a single compacted indirect draw for emissive feathers. The projected
// streak length follows the bird, not the refresh rate or a previous eye.
const lantern =
  common +
  /* wgsl */ ` 
struct Glow {
 @builtin(position) clip:vec4f,
 @location(0) offset:vec2f,
 @location(1) tint:vec4f,
 @location(2) extent:f32
}
@vertex fn streak(@builtin(vertex_index) index:u32, @location(0) h:vec4f,
 @location(1) trail:vec4f,@location(2) tint:vec4f)->Glow{
 let quad=vec2f(f32(index&1u),f32(index>>1u))*2.-1.;
 let extent=trail.z/trail.w;
 let offset=vec2f(quad.x+min(quad.x,0.)*extent,quad.y);
 let pixel=(offset.x*trail.xy+offset.y*vec2f(-trail.y,trail.x))*trail.w;
 var o:Glow;
 // A small bias toward the eye (reversed Z: toward 1; depth.js).
 o.clip=h+vec4f(pixel*h.w/frame.screen.xy,${REVERSED_Z ? '.00012' : '-.00012'},0.);
 o.offset=offset;o.extent=extent;o.tint=tint;
 return o;
}
@fragment fn glow(i:Glow)->@location(0) vec4f{
 let p=i.offset;
 let r2=dot(p,p);
 let core=exp(-r2*119.);
 let aura=exp(-r2*5.8);
 let wick=p.x-clamp(p.x,-i.extent,0.);
 let filament=exp(-(wick*wick+p.y*p.y)*121.)*smoothstep(-i.extent,.02,p.x);
 let rgb=i.tint.rgb*(.29*aura+.61*filament)+core*vec3f(.78,1.,.92);
 return vec4f(sceneOut(rgb*i.tint.w),0.);
}
`

export function rookFrames(detail) {
  const first = rookModel(detail, 0)
  const count = first.attributes.position.count
  const data = new Float32Array(count * frames * 4)
  for (let n = 0; n < frames; n++) {
    const g = n ? rookModel(detail, (n * Math.PI * 2) / frames) : first
    const { position, color } = g.attributes
    for (let v = 0; v < count; v++) {
      const i = (v * frames + n) * 4
      data[i] = position.getX(v)
      data[i + 1] = position.getY(v)
      data[i + 2] = position.getZ(v)
      data[i + 3] = color.getZ(v)
    }
    g.dispose()
  }
  return { data, index: new Uint16Array(first.index.array) }
}
export function createRookGPU(device, format, depthFormat) {
  const usage = GPUBufferUsage,
    resources = []
  const buffer = (name, flags, data) => {
    const b = device.createBuffer({
      label: 'Rookstorm · ' + name,
      usage: flags | usage.COPY_DST,
      size: data.byteLength ?? data,
    })
    if (data.byteLength) device.queue.writeBuffer(b, 0, data)
    resources.push(b)
    return b
  }
  const computePipeline = device.createComputePipeline({
    layout: 'auto',
    compute: {
      module: device.createShaderModule({ label: 'Rookstorm · flocking and LOD', code: compute }),
      entryPoint: 'flock',
    },
  })
  const module = device.createShaderModule({ label: 'Rookstorm · wingbeats', code: render + sceneOutputWGSL(isHdrFormat(format)) })
  const attributes = [0, 1, 2].map((i) => ({ shaderLocation: i, offset: i * 16, format: 'float32x4' }))
  const glowModule = device.createShaderModule({
    label: 'Rookstorm · glow and slipstream',
    code: lantern + sceneOutputWGSL(isHdrFormat(format)),
  })
  const glowPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: glowModule,
      entryPoint: 'streak',
      buffers: [{ arrayStride: stride, stepMode: 'instance', attributes }],
    },
    fragment: {
      module: glowModule,
      entryPoint: 'glow',
      targets: [
        {
          format,
          blend: {
            color: { operation: 'add', srcFactor: 'one', dstFactor: 'one' },
            alpha: { operation: 'add', srcFactor: 'zero', dstFactor: 'one' },
          },
        },
      ],
    },
    primitive: { topology: 'triangle-strip' },
    depthStencil: { format: depthFormat, depthCompare: depthCompare('less-equal'), depthWriteEnabled: false },
  })
  const drawPipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module,
      entryPoint: 'wing',
      buffers: [
        {
          arrayStride: stride,
          stepMode: 'instance',
          attributes,
        },
      ],
    },
    fragment: { module, entryPoint: 'plumage', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthCompare: depthCompare('less'), depthWriteEnabled: true },
  })
  function bind(pipeline, ...buffers) {
    return device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })),
    })
  }
  const values = new Float32Array(52)
  const frame = buffer('frame', usage.UNIFORM, values)
  const guides = buffer('paths', usage.STORAGE, squads * 2 * 32)
  const state = buffer('birds', usage.STORAGE, total * 32)
  const batch = buffer('visible', usage.STORAGE | usage.VERTEX, total * stride * 3)
  const lights = buffer('fireflies', usage.STORAGE | usage.VERTEX, total * stride)
  const glowGroup = bind(glowPipeline, frame)
  const args = new Uint32Array(4 * 5)
  args[15] = 4
  let lit = false
  const levels = [0, 1, 2].map((tier) => {
    const { data, index } = rookFrames(tier)
    args[5 * tier] = index.length
    return {
      group: bind(drawPipeline, frame, buffer('poses', usage.STORAGE, data)),
      index: buffer('triangles', usage.INDEX, index),
    }
  })
  const indirect = buffer('bins', usage.STORAGE | usage.INDIRECT | usage.COPY_SRC, args)
  const group = bind(computePipeline, frame, guides, state, batch, indirect, lights)
  let last = -1,
    epoch,
    economy = null
  return {
    prepare(encoder, view) {
      const { vp, camera, world, height, eye, economy: lite } = view
      const { flight, layers } = world.rooks
      const dt = flight.time - last
      vp.toArray(values)
      eye.toArray(values, 16)
      values[19] = flight.time
      values[20] = 0.5 * height * camera.projectionMatrix.elements[5]
      values[21] = dt > 0.35 ? 0 : Math.max(dt, 0)
      values[22] = +!!lite
      values[23] = Number(
        last < 0 || dt > 0.35 || dt < 0 || (!lite && economy) || epoch !== flight.epoch,
      )
      epoch = flight.epoch
      values.set(world.rooks.rim ?? [1, 0.411, 0.082], 32)
      values[35] = flight.scale ?? 1
      values[39] = Number(world.rooks.immersive)
      world.rooks.head?.toArray(values, 36)
      values[48] = view.width * 0.5
      values[49] = view.height * 0.5
      lit = false
      for (let i = 0; i < 2; i++) {
        const c = flight.clouds[i]
        const offset = 40 + 4 * i
        values[offset] = c.light ?? 0
        values[offset + 1] = c.chargePhase ?? 0
        values[offset + 2] = (c.gather ?? 0) * (c.travel >= 0 ? Math.max(0, 1 - 3 * c.travel) : 1)
        values[offset + 3] = c.spin ?? 0
        if (layers[i].visible && values[offset] > 0.003) lit = true
        ;(flight.roosts ?? roosts)[i].toArray(values, 24 + 4 * i)
        values[27 + i * 4] = +layers[i].visible
      }
      device.queue.writeBuffer(frame, 0, values)
      device.queue.writeBuffer(guides, 0, flight.guides)
      device.queue.writeBuffer(indirect, 0, args)
      const pass = encoder.beginComputePass()
      pass.setPipeline(computePipeline)
      pass.setBindGroup(0, group)
      pass.dispatchWorkgroups(lite ? liteSquads : squads, 2)
      pass.end()
      last = flight.time
      economy = lite
    },
    draw(pass) {
      pass.setPipeline(drawPipeline)
      for (const [i, l] of levels.entries()) {
        pass.setBindGroup(0, l.group)
        pass.setVertexBuffer(0, batch, i * total * stride, total * stride)
        pass.setIndexBuffer(l.index, 'uint16')
        pass.drawIndexedIndirect(indirect, i * 20)
      }
      if (lit) {
        pass.setPipeline(glowPipeline)
        pass.setBindGroup(0, glowGroup)
        pass.setVertexBuffer(0, lights)
        pass.drawIndirect(indirect, 60)
      }
    },
    dispose() {
      for (const b of resources) b.destroy()
    },
  }
}
