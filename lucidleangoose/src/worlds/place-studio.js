// The studio of Ana: a plain floor and, far behind her, a wall of warm grey canvas that the lens does not see sharp: only wide, uneven tones are in it. One of the places of worlds/ana.js; what a place has: worlds/ana-places.js.
import { SAMPLES } from '../engine/ana/look.js'
import { STUDIO } from '../engine/ana/light.js'

/** Cells of the grid of the wall, across and up. Largest error against the exact wall in the usual views: 0.9 of 255 (32 cells: 1.9). */
const GRID = 48
export const floorCode = (light, out) => light + out + `
struct Ground { @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn ground(@builtin(vertex_index) i:u32)->Ground{ let q=vec2f(f32(i&1u),f32(i>>1u))*36.-18.; let p=vec3f(q.x,0.,q.y)-F.eye.xyz; return Ground(project(p),p); }
fn line(x:vec2f,w:vec2f)->f32{ let d=abs(fract(x*2.-.5)-.5)/max(w*2.,vec2f(1e-5)); return 1.-min(min(d.x,d.y),1.); }
@fragment fn floorLight(i:Ground)->Level{
 let p=i.p+F.eye.xyz; let w=fwidth(p.xz); let inside=step(max(abs(p.x),abs(p.z)),6.01); let grid=line(p.xz,w)*(1.-smoothstep(.12,.5,max(w.x,w.y)))*inside*.22;
 let pool=.30+.70*exp(-dot(p.xz,p.xz)/7.); let c=standard(vec3f(.200,.159,.125)*pool,vec3f(0.,1.,0.),normalize(-i.p),.95,p,i.pos.xy)*(1.+.16*grid);
 let far=smoothstep(3.,11.,length(p.xz)); var o=c; if(far>0.){ o=mix(c,backdrop(normalize(i.p)),far); } return level(film(o),1.,i.pos.xy); }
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
@fragment fn wallLight(i:Wall)->Level{ let g=fract(52.9829*fract(dot(i.pos.xy,vec2f(.06711,.00584))))-.5; return level(film(i.c)+g/255.,1.,i.pos.xy); }
`
export const light = STUDIO
export async function build({ device }, ana) {
  return {
    async paint(out, targets) {
      const module = device.createShaderModule({ label: 'Ana · floor', code: floorCode(ana.light.wgsl, out) }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error')
      if (wrong) throw Error('Ana · floor ' + wrong.lineNum + ' ' + wrong.message)
      const pipe = (vertex, fragment, topology, depthWriteEnabled, depthCompare) => device.createRenderPipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: [ana.light.layout] }), vertex: { module, entryPoint: vertex }, fragment: { module, entryPoint: fragment, targets }, primitive: { topology }, multisample: { count: SAMPLES }, depthStencil: { format: 'depth32float', depthWriteEnabled, depthCompare } })
      const [floor, wall] = await Promise.all([pipe('ground', 'floorLight', 'triangle-strip', true, 'greater'), pipe('wallVertex', 'wallLight', 'triangle-list', false, 'equal')])
      return { floor, wall }
    },
    prepare() {},
    draw(pass, { floor, wall }) { pass.setPipeline(floor); pass.setBindGroup(0, ana.light.bindGroup); pass.draw(4); pass.setPipeline(wall); pass.draw(6 * GRID * GRID) },
  }
}
