// The studio of Ana: a plain floor and, far behind her, a wall of warm grey canvas that the lens does not see sharp: only wide, uneven tones are in it. One of the places of worlds/ana.js; what a place has: worlds/ana-places.js.
import { SAMPLES } from '../engine/ana/look.js'
import { STUDIO } from '../engine/ana/light.js'

export const floorCode = (light, out) => light + out + `
struct Ground { @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn ground(@builtin(vertex_index) i:u32)->Ground{ let q=vec2f(f32(i&1u),f32(i>>1u))*36.-18.; let p=vec3f(q.x,0.,q.y)-F.eye.xyz; return Ground(project(p),p); }
fn line(x:vec2f,w:vec2f)->f32{ let d=abs(fract(x*2.-.5)-.5)/max(w*2.,vec2f(1e-5)); return 1.-min(min(d.x,d.y),1.); }
@fragment fn floorLight(i:Ground)->Level{
 let p=i.p+F.eye.xyz; let w=fwidth(p.xz); let inside=step(max(abs(p.x),abs(p.z)),6.01); let grid=line(p.xz,w)*(1.-smoothstep(.12,.5,max(w.x,w.y)))*inside*.22;
 let pool=.30+.70*exp(-dot(p.xz,p.xz)/7.); let c=standard(vec3f(.200,.159,.125)*pool,vec3f(0.,1.,0.),normalize(-i.p),.95,p,i.pos.xy)*(1.+.16*grid);
 let wall=backdrop(normalize(i.p)); return level(film(mix(c,wall,smoothstep(3.,11.,length(p.xz)))),1.,i.pos.xy); }
// A round wall 7 m from the middle of the floor: canvas painted by hand, out of focus, so nothing smaller than about 0.4 m is in it. It stands in the world and does not turn with the camera.
// The light of the window falls on it from the side, less near the top.
fn backdrop(d:vec3f)->vec3f{
 let e=F.eye.xyz; let a=max(dot(d.xz,d.xz),1e-4); let b=dot(e.xz,d.xz); let t=(sqrt(max(b*b-a*(dot(e.xz,e.xz)-49.),0.))-b)/a; let q=e+d*t; let h=clamp(q.y,-3.,9.); let w=atan2(q.z,q.x);
 let u=vec2f(w*7.,h); let bend=vec2f(sin(u.y*.9+1.3*sin(w*3.)),sin(u.x*.7+2.1)); let v=u+.55*bend;
 let cloth=.40*sin(v.x*1.13+.7)*sin(v.y*1.31+2.)+.33*sin(v.x*2.17-v.y*1.4+4.)+.27*sin(v.x*1.7+v.y*2.9+.4);
 let to=normalize(L.sunTo.xz+vec2f(1e-4)); let side=dot(vec2f(cos(w),sin(w)),-to); let lit=(.60+.40*smoothstep(-.6,1.,side))*(1.-.32*smoothstep(1.4,5.5,h))*(1.-.25*smoothstep(1.2,-.4,h));
 return vec3f(.330,.262,.206)*lit*(1.+.13*cloth)*mix(vec3f(1.),vec3f(1.03,1.,.95),.5+.5*bend.x); }
struct Wall { @builtin(position) pos:vec4f, @location(0) d:vec3f }
@vertex fn wallVertex(@builtin(vertex_index) i:u32)->Wall{ let q=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.; let d=F.fw.xyz+F.fw.w*(q.x*F.rt.w*F.rt.xyz+q.y*F.up.xyz); return Wall(vec4f(q,0.,1.),d); }
@fragment fn wallLight(i:Wall)->Level{ let g=fract(52.9829*fract(dot(i.pos.xy,vec2f(.06711,.00584))))-.5; return level(film(backdrop(normalize(i.d)))+g/255.,1.,i.pos.xy); }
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
    draw(pass, { floor, wall }) { pass.setPipeline(floor); pass.setBindGroup(0, ana.light.bindGroup); pass.draw(4); pass.setPipeline(wall); pass.draw(3) },
  }
}
