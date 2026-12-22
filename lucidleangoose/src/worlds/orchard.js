import { flightSuit } from '../../docs/studies/titan-atlas/ana.js'
import { frameWGSL } from '../engine/planet-field.js'
import { projectionWGSL } from '../engine/planet-light.js'
import { fixedLayer } from '../engine/fixed-layer.js'
import { harvest } from '../engine/orchard.js'
import { orchardFace, removeScanHead } from '../engine/orchard-face.js'
import { orchardHands } from '../engine/orchard-hands.js'
import { movingHead } from './orchard-head.js'
import { unpack } from '../../docs/studies/faces/face.js'
import commonURL from '../../docs/studies/faces/face.bin?url&inline'
import personURL from '../../docs/studies/faces/ana.bin?url&inline'
import skin from '../../docs/studies/faces/skin.jpg?url&inline'
import lines from '../../docs/studies/faces/lines.jpg?url&inline'
import handURL from '../../docs/studies/hands/hand-F.bin?url&inline'
import { grove } from './orchard-grove.js'

const code =
  frameWGSL +
  projectionWGSL +
  `
struct Crop { positions:array<vec4f,6>, displacements:array<vec4f,6> }
@group(0) @binding(1) var<uniform> fruit:Crop;
struct Fragment {
 @builtin(position) pos:vec4f,@location(0) world:vec3f,@location(1) normal:vec3f,
 @location(2) pigment:vec3f,@location(3) @interpolate(flat) mat:u32
}
fn hash(p:vec3f)->f32{
 let a=fract(p*vec3f(.1031,.103,.0973));
 let b=a+dot(a,a.yxz+33.33);
 return fract((b.x+b.y)*b.z);
}
fn grain(q:vec3f)->f32{
 let f=fract(q);let t=f*f*(3.-2.*f);let p=floor(q);
 let x=vec3f(1,0,0);let y=x.zxy;let z=x.yzx;
 return mix(mix(mix(hash(p),hash(p+x),t.x),mix(hash(p+y),hash(p+y+x),t.x),t.y),
            mix(mix(hash(p+z),hash(p+x+z),t.x),mix(hash(p+y+z),hash(p+y+x+z),t.x),t.y),t.z);
}
@vertex fn sky(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(vec2f(f32(i&1u),f32(i>>1u))*4.-1.,0.,1.);
}
const sun=vec3f(.59,.66,-.465);
@fragment fn clouds(@builtin(position) frag:vec4f)->@location(0) vec4f{
 let uv=(frag.xy/F.params.xy-.5)*vec2f(2.*F.rt.w,-2.)*F.fw.w;
 let ray=normalize(F.fw.xyz+uv.x*F.rt.xyz+uv.y*F.up.xyz);
 let dist=max(.04,ray.y);
 let sky=mix(vec3f(1.,.861,.636),vec3f(.39,.673,.775),smoothstep(-.028,.5,dist));
 let q=ray*vec3f(.7,1.,1.4)/dist;
 let haze=.74*grain(q)+.26*grain(q*3.7);
 let light=pow(sat(dot(sun,ray)),12.);
 let air=mix(sky,vec3f(1.,.952,.803),smoothstep(.48,.75,haze)*.78)+vec3f(.41,.27,.086)*light;
 let ridge=.046+.041*sin(7.*ray.x)+.058*grain(ray*vec3f(6.,0.,11.));
 let hills=mix(vec3f(.51,.57,.405),vec3f(.687,.696,.527),smoothstep(.015,.11,ray.y));
 return vec4f(mix(hills,air,smoothstep(ridge-.003,ridge+.003,ray.y)),1.);
}
@vertex fn grove(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) color:vec3f,
  @location(3) info:vec3f)->Fragment{
 let id=u32(info.y);
 var p=point;
 if(id>0u&&id<7u){p+=fruit.positions[id-1u].xyz;}
 if(id>=7u){p+=fruit.displacements[id-7u].xyz;}
 return Fragment(project(p-F.eye.xyz),p,normal,color,u32(info.x));
}
@fragment fn light(f:Fragment)->@location(0) vec4f{
 let p=f.world;
 let v=normalize(F.eye.xyz-p);
 let n=normalize(f.normal);
 let h=normalize(sun+v);
 let d=length(F.eye.xyz-p);
 let lambert=dot(n,sun);
 let mottled=grain((p-sun*p.y/sun.y)*vec3f(2.3,0.,2.3));
 let fleck=hash(floor(p*720.));
 let sunlight=.69+.31*smoothstep(.35,.64,mottled);
 var c=f.pigment;
 var lum=.66+.15*n.y+.4*sat(lambert);
 var shine=vec3f(0.);
 if(f.mat==0u){
   let shade=grain(vec3f(p.xz,0.)*1.08);
   lum=(.55+.61*shade)*sunlight;
   let centre=vec2f(.30,.33);
   let stool=length(p.xz-centre);
   let boot=length(p.xz-sign(p.z)*vec2f(.08,.154));
   lum*=.43+.57*smoothstep(.06,.15,boot);
   lum*=.58+.42*smoothstep(.18,.42,stool);
   lum*=.66+.34*smoothstep(.12,.4,length(p.xz-vec2f(-.43,.39)));
   c*=.93+.12*fleck;
 }else if(f.mat==1u){
   lum*=.79+.25*grain(p*vec3f(53.,8.,53.))+.15*fleck;
 }else if(f.mat==2u){
   let edge=pow(1.-abs(dot(n,v)),3.);
   let glow=.27*max(-lambert,0.)+.45*edge;
   lum=(.71+.44*abs(lambert)+glow)*(.61+.4*smoothstep(1.,3.3,p.y));
   shine=vec3f(.20,.115,.015)*glow;
 }else if(f.mat==3u){
   let fresnel=pow(1.-abs(dot(n,v)),4.);
   lum=.66+.48*sat(lambert)+.23*n.y;
   shine=vec3f(1.,.91,.71)*(.58*pow(sat(dot(n,h)),66.)+.16*fresnel);
   let speck=hash(floor(n*78.));
   if(speck>.991){shine+=vec3f(.21,.23,.105);}
   // Fruit in the basket receives much less skylight.
   if(p.y<.875){lum*=.65;}
 }else{
   lum*=.86+.15*grain(p*vec3f(109.,34.,10.))+.1*fleck;
   if(p.y<.72){lum*=.64;}
   if(dot(p.xz-vec2f(.30,.33),n.xz)<0.){lum*=.76;}
 }
 let warm=vec3f(1.10,1.,.84);
 let lit=c*lum*warm*sunlight+shine+vec3f(.035,.026,.025);
 let fog=1.-exp(-.054*max(0.,d-2.6));
 let air=mix(vec3f(.8,.79,.618),vec3f(1.,.83,.539),sat(dot(-v,sun)));
 return vec4f(mix(lit,air,fog),1.);
}
`
const views = {
  harvest: [[1.24, 1.38, 2.39], [0.21, 1.18, 0.19], 0.343],
  hand: [[1.014, 1.493, 1.696], [0.277, 1.306, 0.212], 0.305],
  portrait: [[0.632, 1.52, -0.028], [0.073, 1.601, 0.044], 0.372],
  fingers: [[0.692, 1.296, 0.936], [0.427, 1.34, 0.302], 0.252],
  basket: [[0.645, 2.018, 0.67], [0.296, 0.843, 0.33], 0.252],
  path: [[1.659, 1.28, 3.42], [0.146, 0.937, 0.17], 0.39],
  bough: [[-0.463, 1.315, 1.63], [0.261, 1.365, 0.177], 0.39],
}
export async function orchard(canvas, host, q, route, world) {
  const { device, format } = host
  const { default: url } = await import('../../docs/studies/picture-house/heath-human-F.bin?url&inline')
  const U = GPUBufferUsage,
    T = GPUTextureUsage
  const make = (label, size, usage) => device.createBuffer({ label, size, usage: usage | U.COPY_DST })
  const asset = (label, data, usage) => {
    const b = make(label, data.byteLength, usage)
    device.queue.writeBuffer(b, 0, data)
    return b
  }
  const bind = (pipeline, resources) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: resources.flatMap((r, binding) =>
        r ? [{ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r }] : [],
      ),
    })
  const frame = make('Orchard · view', 192, U.UNIFORM)
  const gaze = make('Attention', 16, U.UNIFORM)
  const crop = make('Apple centres and bending stems', 192, U.UNIFORM)
  const module = device.createShaderModule({ code, label: 'September · grove' })
  const pipeline = (back) =>
    device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: {
        module,
        entryPoint: back ? 'sky' : 'grove',
        buffers: back
          ? []
          : [
              {
                arrayStride: 48,
                attributes: [0, 1, 2, 3].map((i) => ({
                  format: 'float32x3',
                  offset: i * 12,
                  shaderLocation: i,
                })),
              },
            ],
      },
      fragment: { module, entryPoint: back ? 'clouds' : 'light', targets: [{ format }] },
      depthStencil: {
        format: 'depth32float',
        depthWriteEnabled: !back,
        depthCompare: back ? 'always' : 'greater',
      },
    })
  const error = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error')
  if (error) throw Error('Grove ' + error.lineNum + ' ' + error.message)
  const [shared, person, hands] = await Promise.all(
    [commonURL, personURL, handURL].map(async (path) => (await fetch(path)).arrayBuffer()),
  )
  const shape = [unpack(shared), unpack(person)]
  let actor = orchardFace(...shape)
  const load = Promise.all([
    movingHead({ device, format, asset, bind, frame, face: actor.face, skin, lines }),
    pipeline(true),
    pipeline(false),
    flightSuit({
      device,
      hdr: format,
      frames: [frame],
      flame: gaze,
      asset,
      bind,
      make,
      url,
      picking: (suit) => orchardHands(removeScanHead(suit), hands),
      measurement: make('Probe', 96, U.STORAGE),
      sweep: make('Sweep', 16, U.STORAGE),
    }),
  ])
  let picking = harvest({ observe: actor.observe })
  const geometry = grove(picking.fruit, picking.basket)
  const vertices = asset('Orchard · leaves, bark, weave', geometry.vertices, U.VERTEX)
  const indices = asset('Orchard · triangles', geometry.indices, U.INDEX)
  const [head, sky, objects, ana] = await load
  const background = bind(sky, [frame]),
    plants = bind(objects, [frame, crop])
  const fixed = fixedLayer(device, format, { maxShift: 0.032 })
  route.clearLayers = fixed.invalidate
  const stats = (route.stats = {
    layer: fixed.stats,
    triangles: geometry.indices.length / 3,
    ana: ana.triangles + head.triangles,
    head: head.triangles,
  })
  route.views = Object.keys(views)
  route.view = Object.hasOwn(views, q.get('view')) ? q.get('view') : 'harvest'
  route.pose = () => ({ camera: views[route.view][0], target: views[route.view][1] })
  route.lensFor = (a) => views[route.view][2] * Math.max(1, 0.78 / a)
  route.restart = (breeze = 1) => {
    actor = orchardFace(...shape)
    picking = harvest({ breeze, observe: actor.observe })
    route.picking = picking
  }
  route.picking = picking
  picking.advance(Math.min(24, Math.max(0, Number(q.get('time') || 0.64) || 0)))
  world.animate((t, dt) => picking.advance(dt))
  world.cleanup(() => fixed.release())
  let z
  route.render = ({ eye, rt, up, fw, f }) => {
    const { width: w, height: h } = canvas
    const color = host.context.getCurrentTexture()
    if (z?.width !== w || z.height !== h) {
      z?.destroy()
      z = device.createTexture({
        size: [w, h],
        format: 'depth32float',
        usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING | T.COPY_SRC | T.COPY_DST,
      })
    }
    const { time, drive, grip, fruit } = picking
    const data = new Float32Array(48)
    data.set([...eye, time, ...fw, f, ...rt, w / h, ...up, 0])
    data.set([...drive.q, grip, w, h, 0, 0], 40)
    head.update(actor, data)
    ana.grasp(grip)
    device.queue.writeBuffer(frame, 0, data)
    device.queue.writeBuffer(gaze, 0, new Float32Array([...picking.eye, 0]))
    const apples = new Float32Array(48)
    for (const a of fruit) {
      apples.set([...a.p, 1], a.id * 4)
      if (a.state === 'tree')
        apples.set(
          a.p.map((x, i) => x - a.base[i]),
          24 + a.id * 4,
        )
    }
    device.queue.writeBuffer(crop, 0, apples)
    const cmd = device.createCommandEncoder()
    const compute = cmd.beginComputePass()
    ana.pose(compute)
    compute.end()
    ana.light(cmd, head.shadow)
    const open = (op) =>
      cmd.beginRenderPass({
        colorAttachments: [
          { view: color.createView(), loadOp: op, storeOp: 'store', clearValue: [0.6, 0.74, 0.83, 1] },
        ],
        depthStencilAttachment: {
          view: z.createView(),
          depthLoadOp: op,
          depthStoreOp: 'store',
          depthClearValue: 0,
        },
      })
    function foliage(pass, first, end) {
      pass.setPipeline(objects)
      pass.setBindGroup(0, plants)
      pass.setVertexBuffer(0, vertices)
      pass.setIndexBuffer(indices, 'uint32')
      pass.drawIndexed(end - first, 1, first)
    }
    const draw = () => {
      const p = open('clear')
      p.setPipeline(sky)
      p.setBindGroup(0, background)
      p.draw(3)
      foliage(p, 0, geometry.fixed)
      p.end()
    }
    if (color.usage & T.COPY_DST && color.usage & T.COPY_SRC && host.mode() !== 'source')
      fixed.draw(cmd, { eye, rt, up, fw, f }, color, z, 0, draw, host.mode() === 'live')
    else draw()
    const live = open('load')
    foliage(live, geometry.fixed, geometry.indices.length)
    ana.render(live, 0)
    head.render(live, ana.shadow)
    live.end()
    device.queue.submit([cmd.finish()])
    Object.assign(stats, {
      time,
      phase: picking.phase,
      count: picking.count,
      grip,
      blinks: actor.reflex.blinks.length,
      effort: actor.reflex.signal.effort,
      eyes: actor.face.eyes.map(({ yaw, pitch, closed }) => ({ yaw, pitch, closed: !!closed })),
      work: drive.work,
      gap: picking.graspError,
    })
    route.onHarvest?.(picking)
    return z
  }
  return route.pose()
}
