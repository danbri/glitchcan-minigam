import{a5 as x,aw as h}from"./suit-body-BU52Qwzk.js";import"./looks-Bxf8-Yh8.js";import"./person-layers-CIT4p85v.js";import"./hand-frames-D7HXVWJx.js";import"./three.module-B_kofrnT.js";import"./three.core-D198Xm33.js";import"./planet-light-B7o2ak0a.js";import"./preload-helper-PPVm8Dsz.js";const l=48,w=(t,o)=>t+o+`
struct Ground { @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn ground(@builtin(vertex_index) i:u32)->Ground{ let q=vec2f(f32(i&1u),f32(i>>1u))*36.-18.; let p=vec3f(q.x,0.,q.y)-F.eye.xyz; return Ground(project(p),p); }
fn line(x:vec2f,w:vec2f)->f32{ let d=abs(fract(x*2.-.5)-.5)/max(w*2.,vec2f(1e-5)); return 1.-min(min(d.x,d.y),1.); }
@fragment fn floorLight(i:Ground)->Level{
 let p=i.p+F.eye.xyz; let w=fwidth(p.xz); let inside=step(max(abs(p.x),abs(p.z)),6.01); let grid=line(p.xz,w)*(1.-smoothstep(.12,.5,max(w.x,w.y)))*inside*.22;
 let pool=.30+.70*exp(-dot(p.xz,p.xz)/7.); let c=standard(vec3f(.200,.159,.125)*pool,vec3f(0.,1.,0.),normalize(-i.p),.95,p,i.pos.xy)*(1.+.16*grid);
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
@vertex fn wallVertex(@builtin(vertex_index) i:u32)->Wall{ let k=i%6u; let cell=vec2u((i/6u)%${l}u,i/${6*l}u); let at=cell+vec2u(select(0u,1u,k==1u||k==2u||k==4u),select(0u,1u,k==2u||k==4u||k==5u)); let q=vec2f(at)*${(2/l).toFixed(6)}-1.;
 return Wall(vec4f(q,0.,1.),backdrop(normalize(F.fw.xyz+F.fw.w*(q.x*F.rt.w*F.rt.xyz+q.y*F.up.xyz)))); }
@fragment fn wallLight(i:Wall)->Level{ return lit(i.c,i.pos.xy); }
`,F=x;async function G({device:t},o){return{async paint(e,r){const i=t.createShaderModule({label:"Ana · floor",code:w(o.light.wgsl,e)}),n=(await i.getCompilationInfo()).messages.find(a=>a.type==="error");if(n)throw Error("Ana · floor "+n.lineNum+" "+n.message);const d=(a,f,p,c,m)=>t.createRenderPipelineAsync({layout:t.createPipelineLayout({bindGroupLayouts:[o.light.layout]}),vertex:{module:i,entryPoint:a},fragment:{module:i,entryPoint:f,targets:r},primitive:{topology:p},multisample:{count:h},depthStencil:{format:"depth32float",depthWriteEnabled:c,depthCompare:m}}),[s,u]=await Promise.all([d("ground","floorLight","triangle-strip",!0,"greater"),d("wallVertex","wallLight","triangle-list",!1,"equal")]);return{floor:s,wall:u}},prepare(){},draw(e,{floor:r,wall:i}){e.setPipeline(r),e.setBindGroup(0,o.light.bindGroup),e.draw(4),e.setPipeline(i),e.draw(6*l*l)}}}export{G as build,w as floorCode,F as light};
