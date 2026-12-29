// The studio of Ana: a plain floor and, far behind her, a wall of warm grey canvas that the lens does not see sharp: only wide, uneven tones are in it. One of the places of worlds/ana.js; what a place has: worlds/ana-places.js.
import { SAMPLES } from '../engine/ana/look.js'
import { STUDIO } from '../engine/ana/light.js'

/** Cells of the grid of the wall, across and up. Largest error against the exact wall in the usual views: 0.9 of 255 (32 cells: 1.9). */
const GRID = 48
export const floorCode = (light, out) => light + out + `
struct Ground { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) surface:vec3f }
@vertex fn ground(@location(0) q:vec3f,@location(1) surface:vec3f)->Ground{
 let p=q-F.eye.xyz; return Ground(project(p),p,surface); }
fn line(x:vec2f,w:vec2f)->f32{ let d=abs(fract(x*2.-.5)-.5)/max(w*2.,vec2f(1e-5)); return 1.-min(min(d.x,d.y),1.); }
@fragment fn floorLight(i:Ground)->Level{
 let p=i.p+F.eye.xyz; let w=fwidth(p.xz); let inside=step(max(abs(p.x),abs(p.z)),6.01); let grid=line(p.xz,w)*(1.-smoothstep(.12,.5,max(w.x,w.y)))*inside*.22;
 let pool=.30+.70*exp(-dot(p.xz,p.xz)/7.);
 let lateral=abs(p.z); let aa=max(w.y,.001);
 let lane=1.-smoothstep(.50-aa,.50+aa,lateral);
 let edge=1.-smoothstep(.012-aa,.012+aa,abs(lateral-.50));
 let marks=1.-smoothstep(.008-w.x,.008+max(w.x,.001),abs(fract(p.x+.5)-.5));
 let rubber=mix(vec3f(.061,.095,.091),vec3f(.085,.216,.190),lane);
 // Lighter crests and quarter-metre markings make small changes of grade visible.
 let grade=.78+.44*smoothstep(-.018,.018,p.y);
 let ticks=1.-smoothstep(.006-w.x,.006+max(w.x,.001),abs(fract(p.x*4.+.5)-.5)*.25);
 let short=ticks*lane*smoothstep(.39,.40,lateral);
 let track=mix(rubber*grade,vec3f(.75,.58,.30),max(edge,max(short,lane*marks*.65)));
 let albedo=mix(vec3f(.200,.159,.125)*pool,track,i.surface.z);
 let c=standard(albedo,normalize(vec3f(i.surface.xy,0.)),normalize(-i.p),.95,p,i.pos.xy)*(1.+.16*grid);
 let far=smoothstep(3.,11.,length(p.xz)); var o=c; if(far>0.){ o=mix(c,backdrop(normalize(i.p)),far); } return lit(o,i.pos.xy); }
// A round wall 7 m from the middle of the floor: canvas painted by hand, out of focus, so nothing smaller than about 0.4 m is in it. It stands in the world and does not turn with the camera.
// The light of the window falls on it from the side, less near the top.
fn backdrop(d:vec3f)->vec3f{
 let e=F.eye.xyz; let a=max(dot(d.xz,d.xz),1e-4); let b=dot(e.xz,d.xz); let t=(sqrt(max(b*b-a*(dot(e.xz,e.xz)-49.),0.))-b)/a; let q=e+d*t; let h=clamp(q.y,-3.,9.); let u=vec3f(q.x,h,q.z);
 let bend=sin(dot(u,vec3f(.71,.93,-.62))+2.1); let cloth=.58*sin(dot(u,vec3f(1.13,-1.31,1.27))+1.7*bend+.7)+.42*sin(dot(u,vec3f(-1.9,2.3,2.1))-1.2*bend+4.);
 let to=normalize(L.sunTo.xz+vec2f(1e-4)); let side=-dot(q.xz,to)/7.; let lit=(.60+.40*smoothstep(-.6,1.,side))*(1.-.32*smoothstep(1.4,5.5,h))*(1.-.25*smoothstep(1.2,-.4,h));
 return vec3f(.275,.218,.172)*lit*(1.+.12*cloth)*vec3f(1.+.015*bend,1.,.975-.025*bend); }
// Its tones are wide, so they are worked out at the corners of a grid over the picture and the GPU mixes between them: the wall is most of a picture of her whole body.
struct Wall { @builtin(position) pos:vec4f, @location(0) c:vec3f }
@vertex fn wallVertex(@builtin(vertex_index) i:u32)->Wall{ let k=i%6u; let cell=vec2u((i/6u)%${GRID}u,i/${6 * GRID}u); let at=cell+vec2u(select(0u,1u,k==1u||k==2u||k==4u),select(0u,1u,k==2u||k==4u||k==5u)); let q=vec2f(at)*${(2 / GRID).toFixed(6)}-1.;
 return Wall(vec4f(q,0.,1.),backdrop(normalize(F.fw.xyz+F.fw.w*(q.x*F.rt.w*F.rt.xyz+q.y*F.up.xyz)))); }
@fragment fn wallLight(i:Wall)->Level{ return lit(i.c,i.pos.xy); }
`
export const light = STUDIO
// XY cross sections come straight from the solver. Duplicate the edge at
// each change of slope so each segment keeps its own contact normal.
export function groundStrip(profile) {
  const points = [[-18, 0], ...(profile || []), [18, 0]], vertices = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], slope = (b[1] - a[1]) / (b[0] - a[0])
    for (const [x, y] of [a, b]) for (const z of [-18, 18]) vertices.push(x, y, z, -slope, 1, profile ? 1 : 0)
  }
  return new Float32Array(vertices)
}
export async function build({ device, asset }, ana) {
  const buffers = [{ arrayStride: 24, attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'float32x3' },
  ] }]
  let profile, strip, count
  return {
    async paint(out, targets) {
      const module = device.createShaderModule({ label: 'Ana · floor', code: floorCode(ana.light.wgsl, out) }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error')
      if (wrong) throw Error('Ana · floor ' + wrong.lineNum + ' ' + wrong.message)
      const pipe = (vertex, fragment, topology, depthWriteEnabled, depthCompare) => device.createRenderPipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: [ana.light.layout] }), vertex: { module, entryPoint: vertex, buffers: vertex === 'ground' ? buffers : [] }, fragment: { module, entryPoint: fragment, targets }, primitive: { topology }, multisample: { count: SAMPLES }, depthStencil: { format: 'depth32float', depthWriteEnabled, depthCompare } })
      const [floor, wall] = await Promise.all([pipe('ground', 'floorLight', 'triangle-strip', true, 'greater'), pipe('wallVertex', 'wallLight', 'triangle-list', false, 'equal')])
      return { floor, wall }
    },
    prepare() {
      if (strip && profile === ana.state.terrain) return
      profile = ana.state.terrain
      const data = groundStrip(profile)
      strip?.destroy()
      strip = asset('Ana · ground', data, GPUBufferUsage.VERTEX)
      count = data.length / 6
    },
    draw(pass, { floor, wall }) { pass.setPipeline(floor); pass.setBindGroup(0, ana.light.bindGroup); pass.setVertexBuffer(0, strip); pass.draw(count); pass.setPipeline(wall); pass.draw(6 * GRID * GRID) },
  }
}
