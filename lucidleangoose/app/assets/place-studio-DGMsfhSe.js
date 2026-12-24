import{v as s,x as m}from"./ana-Cw1qMeah.js";import"./index-C9eG8zXc.js";import"./planet-light-B7o2ak0a.js";import"./foot-form-CcO-6XW6.js";import"./hand-frames-88j7gP_s.js";const w=(t,l)=>t+l+`
struct Ground { @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn ground(@builtin(vertex_index) i:u32)->Ground{ let q=vec2f(f32(i&1u),f32(i>>1u))*36.-18.; let p=vec3f(q.x,0.,q.y)-F.eye.xyz; return Ground(project(p),p); }
fn line(x:vec2f,w:vec2f)->f32{ let d=abs(fract(x*2.-.5)-.5)/max(w*2.,vec2f(1e-5)); return 1.-min(min(d.x,d.y),1.); }
@fragment fn floorLight(i:Ground)->Level{
 let p=i.p+F.eye.xyz; let w=fwidth(p.xz); let inside=step(max(abs(p.x),abs(p.z)),6.01); let grid=line(p.xz,w)*(1.-smoothstep(.12,.5,max(w.x,w.y)))*inside*.22;
 let pool=.30+.70*exp(-dot(p.xz,p.xz)/7.); let c=standard(vec3f(.0742,.1559,.1500)*pool,vec3f(0.,1.,0.),normalize(-i.p),.95,p,i.pos.xy)*(1.+.35*grid);
 let wall=backdrop(normalize(i.p)); return level(film(mix(c,wall,smoothstep(3.,11.,length(p.xz)))),1.,i.pos.xy); }
// The wall behind her: painted cloth, brighter behind the middle, dark at the top and at the sides.
fn backdrop(d:vec3f)->vec3f{ let u=d-F.fw.xyz*dot(d,F.fw.xyz); let glow=exp(-dot(u,u)*5.); let y=exp(-pow((d.y-.02)*2.6,2.)); return vec3f(.020,.045,.048)+vec3f(.052,.098,.096)*glow*y; }
struct Wall { @builtin(position) pos:vec4f, @location(0) d:vec3f }
@vertex fn wallVertex(@builtin(vertex_index) i:u32)->Wall{ let q=vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.; let d=F.fw.xyz+F.fw.w*(q.x*F.rt.w*F.rt.xyz+q.y*F.up.xyz); return Wall(vec4f(q,0.,1.),d); }
@fragment fn wallLight(i:Wall)->Level{ let g=fract(52.9829*fract(dot(i.pos.xy,vec2f(.06711,.00584))))-.5; return level(film(backdrop(normalize(i.d)))+g/255.,1.,i.pos.xy); }
`,z=s;async function F({device:t},l){return{async paint(e,r){const i=t.createShaderModule({label:"Ana · floor",code:w(l.light.wgsl,e)}),o=(await i.getCompilationInfo()).messages.find(n=>n.type==="error");if(o)throw Error("Ana · floor "+o.lineNum+" "+o.message);const a=(n,d,u,c,x)=>t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[l.light.layout]}),vertex:{module:i,entryPoint:n},fragment:{module:i,entryPoint:d,targets:r},primitive:{topology:u},multisample:{count:m},depthStencil:{format:"depth32float",depthWriteEnabled:c,depthCompare:x}}),[p,f]=await Promise.all([a("ground","floorLight","triangle-strip",!0,"greater"),a("wallVertex","wallLight","triangle-list",!1,"equal")]);return{floor:p,wall:f}},prepare(){},draw(e,{floor:r,wall:i}){e.setPipeline(r),e.setBindGroup(0,l.light.bindGroup),e.draw(4),e.setPipeline(i),e.draw(3)}}}export{F as build,w as floorCode,z as light};
