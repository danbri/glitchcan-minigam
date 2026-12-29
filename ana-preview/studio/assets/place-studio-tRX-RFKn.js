import{$ as v,a0 as y}from"./ana-W8ox8_2z.js";import"./preload-helper-PPVm8Dsz.js";import"./three.module-B_kofrnT.js";import"./three.core-D198Xm33.js";import"./index-CMW6nDLU.js";import"./depth-BBJ8Gq3n.js";import"./resolution-DZk5MQzd.js";import"./field-program-CirZij7n.js";import"./field-sample-DDuuYsxO.js";import"./gpu-lucid-B4qYY5ST.js";import"./sdf-graph-CnAD5U-P.js";import"./sun-sky-Bu9EHR3N.js";import"./time-systems--2YZBOoV.js";import"./governor-CuwHxYLv.js";import"./ab-toggles-CkDpG-It.js";import"./rook-flight-DpIVVRm6.js";import"./nature-uY2sBdKR.js";import"./emissive-CshOxSaQ.js";import"./gpu-facade-_DJ84jsO.js";import"./night-windows-BvaJx4Dz.js";import"./drift-cells-CL-5i7N-.js";import"./mirror-portal-tLS5sLoI.js";import"./SimplexNoise-CP3rPkJS.js";import"./field-character-iOzhfqBT.js";import"./field-fleet-8E3vkoV-.js";import"./draw-count-dc8FI4_C.js";import"./scalar-scrub-B3OguQgs.js";import"./sources-BUVQtT9X.js";import"./rook-duel-DImWkjyo.js";import"./webmcp-world-DSkae2S3.js";import"./nature-forms-PPY1F1H4.js";import"./sdf-mesh-TuAByITN.js";import"./bake-plan-DkwQ493b.js";import"./flight-run-BzAmo2EV.js";import"./cameras-DbnbNqTh.js";import"./story-vars-BqijbFxO.js";import"./titan-places-DPtxavbX.js";import"./story-world-BJW12yRl.js";import"./earth-mirror-NCsI3mEg.js";import"./patrol-route-Dee29bvC.js";import"./agent-control-BtnSSKEd.js";import"./wind-CDM5LLO-.js";import"./anatomy-xray-DLcsSouf.js";import"./implicit-dUj-LNzl.js";import"./gateway-DgY17IAj.js";import"./world-DWU1biI7.js";import"./GLTFLoader-DEBskuD6.js";import"./lucid-CR34ZW1h.js";import"./splats-DN1oAKCW.js";import"./splat-formats-Cgr8y_l7.js";import"./physics-XCf0uHwG.js";import"./planet-light-B7o2ak0a.js";import"./hand-frames-CuqaEL4k.js";import"./apple-BzBXhVGE.js";const s=48,z=(e,i)=>e+i+`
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
@vertex fn wallVertex(@builtin(vertex_index) i:u32)->Wall{ let k=i%6u; let cell=vec2u((i/6u)%${s}u,i/${6*s}u); let at=cell+vec2u(select(0u,1u,k==1u||k==2u||k==4u),select(0u,1u,k==2u||k==4u||k==5u)); let q=vec2f(at)*${(2/s).toFixed(6)}-1.;
 return Wall(vec4f(q,0.,1.),backdrop(normalize(F.fw.xyz+F.fw.w*(q.x*F.rt.w*F.rt.xyz+q.y*F.up.xyz)))); }
@fragment fn wallLight(i:Wall)->Level{ return lit(i.c,i.pos.xy); }
`,qt=v;function k(e){const i=[[-18,0],...e||[],[18,0]],o=[];for(let n=1;n<i.length;n++){const a=i[n-1],r=i[n],m=(r[1]-a[1])/(r[0]-a[0]);for(const[t,p]of[a,r])for(const l of[-18,18])o.push(t,p,l,-m,1,e?1:0)}return new Float32Array(o)}async function Lt({device:e,asset:i},o){const n=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}];let a,r,m;return{async paint(t,p){const l=e.createShaderModule({label:"Ana · floor",code:z(o.light.wgsl,t)}),c=(await l.getCompilationInfo()).messages.find(f=>f.type==="error");if(c)throw Error("Ana · floor "+c.lineNum+" "+c.message);const d=(f,h,b,g,w)=>e.createRenderPipelineAsync({layout:e.createPipelineLayout({bindGroupLayouts:[o.light.layout]}),vertex:{module:l,entryPoint:f,buffers:f==="ground"?n:[]},fragment:{module:l,entryPoint:h,targets:p},primitive:{topology:b},multisample:{count:y},depthStencil:{format:"depth32float",depthWriteEnabled:g,depthCompare:w}}),[u,x]=await Promise.all([d("ground","floorLight","triangle-strip",!0,"greater"),d("wallVertex","wallLight","triangle-list",!1,"equal")]);return{floor:u,wall:x}},prepare(){if(r&&a===o.state.terrain)return;a=o.state.terrain;const t=k(a);r?.destroy(),r=i("Ana · ground",t,GPUBufferUsage.VERTEX),m=t.length/6},draw(t,{floor:p,wall:l}){t.setPipeline(p),t.setBindGroup(0,o.light.bindGroup),t.setVertexBuffer(0,r),t.draw(m),t.setPipeline(l),t.draw(6*s*s)}}}export{Lt as build,z as floorCode,k as groundStrip,qt as light};
