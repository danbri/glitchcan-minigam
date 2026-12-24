import{p as D,f as O,c as pe}from"./ana-Cq_xoZok.js";import{p as _,N as me}from"./analytic-head-data-BZZAlo4_.js";import"./preload-helper-PPVm8Dsz.js";import"./three.module-CwhKuCZI.js";import"./three.core-_ihabr3U.js";import"./index-CR-b_jms.js";import"./depth-BBJ8Gq3n.js";import"./resolution-DzRYH9cc.js";import"./field-program-BwrRTR9X.js";import"./field-dialects-92zpLePp.js";import"./field-sample-C3xP6CMh.js";import"./gpu-lucid-UoHnXixw.js";import"./sdf-graph-CEaX5TM3.js";import"./sun-sky-Bu9EHR3N.js";import"./time-systems--2YZBOoV.js";import"./governor-CuwHxYLv.js";import"./ab-toggles-CkDpG-It.js";import"./rook-flight-BDUXPV9q.js";import"./nature-CLR9ak_1.js";import"./emissive-CshOxSaQ.js";import"./gpu-facade-_DJ84jsO.js";import"./night-windows-BvaJx4Dz.js";import"./drift-cells-CL-5i7N-.js";import"./mirror-portal-PZDzZ7El.js";import"./SimplexNoise-CP3rPkJS.js";import"./field-character-CpPUswUn.js";import"./field-fleet-Br_6wBe_.js";import"./draw-count-dc8FI4_C.js";import"./scalar-scrub-B3OguQgs.js";import"./sources-BUVQtT9X.js";import"./rook-duel-BkyIHRmQ.js";import"./webmcp-world-Dm24Z6QB.js";import"./nature-forms-Bg0aeNFg.js";import"./sdf-mesh-TuAByITN.js";import"./bake-plan-DkwQ493b.js";import"./flight-run-C2RwHKVf.js";import"./cameras-C5wmimX_.js";import"./story-vars-CDdu7rdA.js";import"./titan-places-CXpVEN-f.js";import"./story-world-DS3L98im.js";import"./earth-mirror-Bb0cXSF7.js";import"./patrol-route-DCpTWFZQ.js";import"./agent-control-BtnSSKEd.js";import"./wind-CDM5LLO-.js";import"./anatomy-xray-9s7162JH.js";import"./implicit-ChGEhWBF.js";import"./gateway-DgY17IAj.js";import"./world-DG0qzhi1.js";import"./GLTFLoader-CBbWSq3d.js";import"./lucid-CvHPJQ45.js";import"./splats-DFO-87ca.js";import"./splat-formats-Cgr8y_l7.js";import"./physics-DFaHnQz9.js";import"./planet-light-B7o2ak0a.js";import"./foot-form-CcO-6XW6.js";import"./hand-frames-B93XHDl8.js";import"./apple-BzBXhVGE.js";const ce=""+new URL("assets/ana-head-D6o1d7dL.json",document.baseURI).href,de=""+new URL("assets/ana-head-colour-CO49_zhM.jpg",document.baseURI).href,ye=""+new URL("assets/ana-head-roots-DM9yrWRc.jpg",document.baseURI).href,f={lo:[-188,-242,-112],h:8,size:[32,46,28]},Z=r=>"vec3f("+r.map(u=>u.toFixed(6)).join(",")+")",N=({at:r,n:u,m:a})=>`
const LO=${Z(f.lo)}; const CELL=${f.h.toFixed(1)}; const SIZE=vec3u(${f.size.join("u,")}u);
const REACH=${(f.h*.866*1.15).toFixed(3)}; // most that the distance changes from the middle of a cell to its corner
var<private> M:array<u32,10>; // parts that can be felt here: right shapes 0-31, 32-63, left shapes, bumps
fn num(i:u32)->f32{ return parts[${r.lids/4}u+(i>>2u)][i&3u]; }
fn smin(a:f32,b:f32,k:f32)->f32{ let h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
fn smax(a:f32,b:f32,k:f32)->f32{ return -smin(-a,-b,k); }
fn ellipsoid(o:u32,p:vec3f)->f32{
 let a=parts[o]; let b=parts[o+1u]; let c=parts[o+2u]; let q=p-a.xyz; let r=vec3f(a.w,b.w,c.w); let u=vec3f(dot(b.xyz,q),dot(c.xyz,q),dot(parts[o+3u].xyz,q))/r;
 let k=sqrt(dot(u,u)+1e-9); let v=u/r; return k*(k-1.)/sqrt(dot(v,v)+1e-12); }
fn cone(o:u32,p:vec3f)->f32{
 let a=parts[o]; let b=parts[o+1u]; let ba=b.xyz-a.xyz; let l2=dot(ba,ba); let rr=a.w-b.w; let a2=l2-rr*rr; let il=1./l2; let pa=p-a.xyz; let y=dot(pa,ba); let z=y-l2; let c=pa*l2-ba*y; let x2=dot(c,c); let y2=y*y*l2; let z2=z*z*l2; let k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k){ return sqrt(x2+z2)*il-b.w; } if(sign(y)*a2*y2<k){ return sqrt(x2+y2)*il-a.w; } return (sqrt(x2*a2*il)+y*rr)*il-a.w; }
fn shape(i:u32,side:u32,round:bool,p:vec3f)->f32{ let o=8u*i+4u*side; if(round){ return cone(o,p); } return ellipsoid(o,p); }
fn poly7(o:u32,x:f32)->f32{ return num(o)+x*(num(o+1u)+x*(num(o+2u)+x*(num(o+3u)+x*(num(o+4u)+x*(num(o+5u)+x*num(o+6u)))))); }
fn poly5(o:u32,x:f32)->f32{ return num(o)+x*(num(o+1u)+x*(num(o+2u)+x*(num(o+3u)+x*num(o+4u)))); }
// One lid: a shell round the eye ball, the crease above it, and the opening between two curves. x: distance, y: hill.
fn lid(side:u32,p:vec3f,f:vec2f)->vec2f{
 let q=vec3f(p.xy,select(p.z,-p.z,side==1u)-num(81u)); let rho=sqrt(dot(q,q)+1e-3); if(rho>40.){ return f; } let o=33u*side; let R=num(82u); let t=q.z/rho; let el=atan2(q.y,max(q.x,.5)); let w=(1.-t*t)*(1.-t*t);
 let ball=max(rho-(R+poly5(o+14u,t)+w*(el*(num(o+19u)+num(o+20u)*t)+el*el*num(o+21u))),-5.-q.x); var d=smin(f.x,ball,num(o+31u));
 let e=(el-poly5(o+22u,t))/num(o+28u); var s=(t-num(o+29u))/num(o+30u); s*=s; let r=(rho-R-2.)/6.; let hill=f.y+num(o+27u)*exp(-min(e*e+s*s+r*r,60.));
 let gap=min(smin(poly7(o,t)-el,el-poly7(o+7u,t),.06)*R,min(q.x,4.*R*min(t+.7,.94-t)))-.55*max(0.,rho-R-1.6); return vec2f(smax(d,gap,num(o+32u)),hill); }
fn mouthCut(p:vec3f)->f32{ let z=clamp(p.z/25.,-1.14,1.14); return min(smin(poly7(66u,z)-p.y,p.y-poly7(73u,z),.6)-2.*max(abs(p.z)-28.5,0.),p.x-8.); } // past the corners the curves are not fitted, so the cut closes
fn bump(i:u32,p:vec3f)->f32{ let o=${r.bumps/4}u+4u*i; let a=parts[o]; let b=parts[o+1u]; let c=parts[o+2u]; let d=parts[o+3u]; let q=p-a.xyz; let u=vec3f(dot(b.xyz,q)/a.w,dot(c.xyz,q)/b.w,dot(d.xyz,q)/c.w); let s=dot(u,u); if(s>10.){ return 0.; } return d.w*exp(-s); }
fn field(p:vec3f)->f32{
 var f=vec2f(1e6,0.); var tube=1e6;
 for(var w=0u;w<2u;w++){ var bits=M[w]|M[w+2u];
  loop{ if(bits==0u){break;} let j=firstTrailingBit(bits); bits&=bits-1u; let i=32u*w+j; let o=parts[${r.ops/4}u+i]; var d=1e6; if(((M[w]>>j)&1u)==1u){ d=shape(i,0u,o.x>.5,p); } if(((M[w+2u]>>j)&1u)==1u){ d=smin(d,shape(i,1u,o.x>.5,p),o.w); }
   if(tube<1e5){ d=smin(d,tube,1.); } if(o.z>1.5){ tube=d; continue; } tube=1e6;
   if(o.y>.5){ f.x=smax(f.x,-d,o.w); } else { f.x=smin(f.x,d,o.w); } } }
 if(p.x>-34.&&abs(p.y)<40.){ f=lid(0u,p,f); f=lid(1u,p,f); }
 for(var w=0u;w<${Math.ceil(a/32)}u;w++){ var bits=M[4u+w]; loop{ if(bits==0u){break;} let i=firstTrailingBit(bits); bits&=bits-1u; f.y+=bump(32u*w+i,p); } }
 var d=f.x+f.y; if(p.x>0.&&abs(p.y+73.)<45.&&abs(p.z)<40.){ d=smax(d,mouthCut(p),num(80u)); } return d; }
`,he=r=>`
@group(0) @binding(0) var<storage,read> parts:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> cells:array<array<u32,11>>;
${N(r)}
@compute @workgroup_size(4,4,4) fn sort(@builtin(global_invocation_id) id:vec3u){
 if(any(id>=SIZE)){ return; } let p=LO+(vec3f(id)+.5)*CELL; let at=id.x+SIZE.x*(id.y+SIZE.y*id.z); var L=array<u32,10>(); var f=1e6; let wide=2.*REACH; var tube=vec2f(1e6); var first=0u;
 for(var i=0u;i<${r.n}u;i++){ let o=parts[${r.at.ops/4}u+i]; var a=shape(i,0u,o.x>.5,p); var b=1e6; if((u32(o.z)&1u)==1u){ b=shape(i,1u,o.x>.5,p); } a=min(a,tube.x); b=min(b,tube.y); if(o.z>1.5){ tube=vec2f(a,b); continue; } tube=vec2f(1e6); let head=first; first=i+1u; let d=smin(a,b,o.w); let near=select((d-f)<(o.w+wide),(f+d)<(o.w+wide),(o.y>.5));
  if(near){ for(var j=head;j<=i;j++){ if(a<b+o.w+wide){ L[j/32u]|=1u<<(j%32u); } if(b<a+o.w+wide){ L[2u+j/32u]|=1u<<(j%32u); } } } if(o.y>.5){ f=smax(f,-d,o.w); } else { f=smin(f,d,o.w); } }
 for(var i=0u;i<${r.m}u;i++){ let o=${r.at.bumps/4}u+4u*i; let a=parts[o]; let b=parts[o+1u]; let c=parts[o+2u]; let d=parts[o+3u]; let q=p-a.xyz; let u=vec3f(dot(b.xyz,q)/a.w,dot(c.xyz,q)/b.w,dot(d.xyz,q)/c.w); let least=min(a.w,min(b.w,c.w)); let most=max(a.w,max(b.w,c.w));
  let far=sqrt(max(1.5,log(max(abs(d.w),.001)/.003))); if(length(u)-CELL*.866/least<far&&length(q)-CELL*.866<far*most){ L[4u+i/32u]|=1u<<(i%32u); } }
 M=L; let v=field(p); if(abs(v)>REACH+1.){ L=array<u32,10>(); }
 cells[at]=array<u32,11>(L[0],L[1],L[2],L[3],L[4],L[5],L[6],L[7],L[8],L[9],bitcast<u32>(v)); }
`,be=(r,u)=>`
const FEATURE=array<u32,${u.length}>(${u.map(a=>a+"u").join(",")});
const HUES=array<vec3f,8>(vec3f(.62,.62,.66),vec3f(.93,.62,.12),vec3f(.86,.30,.34),vec3f(.98,.86,.22),vec3f(.80,.16,.55),vec3f(.20,.56,.86),vec3f(.24,.72,.42),vec3f(.44,.36,.80)); // in the order of FEATURES
fn nearestPart(q:vec3f)->u32{ var best=1e6; var me=0u;
 for(var w=0u;w<2u;w++){ var bits=M[w]|M[w+2u]; loop{ if(bits==0u){break;} let j=firstTrailingBit(bits); bits&=bits-1u; let i=32u*w+j; let o=parts[${r.ops/4}u+i]; var d=1e6; if(((M[w]>>j)&1u)==1u){ d=shape(i,0u,o.x>.5,q); } if(((M[w+2u]>>j)&1u)==1u){ d=min(d,shape(i,1u,o.x>.5,q)); } d=abs(d); if(d<best){ best=d; me=i; } } }
 return me; }
fn partColour(q:vec3f)->vec3f{ let me=nearestPart(q); return HUES[FEATURE[me]]*(.72+.28*fract(f32(me)*.618034)); }`,xe=r=>`
fn marked(q:vec3f)->f32{ let k=look.mark; var on=0.;
 if((k.x|k.y)!=0u){ let i=nearestPart(q); if(((select(k.x,k.y,i>31u)>>(i&31u))&1u)==1u){ on=1.; } }
 let first=k.z&65535u; for(var i=first;i<first+(k.z>>16u);i++){ let o=${r.bumps/4}u+4u*i; let d=parts[o+3u].w; if(abs(d)>1e-6){ on=max(on,smoothstep(.15,.5,bump(i,q)/d)); } }
 if((k.w&1u)==1u){ let p=vec3f(q.xy,abs(q.z)-num(81u)); on=max(on,1.-smoothstep(5.,7.,abs(length(p)-num(82u)))*1.); if(q.x<0.){ on=0.; } }
 if((k.w&2u)==2u&&q.x>0.&&abs(q.y+73.)<45.&&abs(q.z)<40.){ on=max(on,1.-smoothstep(1.,3.,abs(mouthCut(q)))); }
 return on; }`,W=(r,u,a,p=!1)=>r.replace("@fragment fn smoothFragment(i:Face,@builtin(front_facing) front:bool)->Painted","fn smoothShade(i:Face,front:bool)->Painted")+`
@group(2) @binding(0) var<storage,read> parts:array<vec4f>;
@group(2) @binding(1) var<storage,read> cells:array<array<u32,11>>;
struct Look { steps:vec4f, more:vec4f, mark:vec4u }
@group(2) @binding(2) var<uniform> look:Look;
${N(a)}${be(a.at,a.features)}${xe(a.at)}
const MIDDLE=${Z(u)};
/** Loads the list of the cell. Returns the distance at the middle of the cell when the list is empty, else -1e6. */
fn open(p:vec3f)->f32{ let c=vec3u(clamp((p-LO)/CELL,vec3f(0.),vec3f(SIZE)-1.)); let i=c.x+SIZE.x*(c.y+SIZE.y*c.z); var any=0u; for(var k=0u;k<10u;k++){ let v=cells[i][k]; M[k]=v; any|=v; } return select(-1e6,bitcast<f32>(cells[i][10]),any==0u); }
fn around(p:vec3f)->f32{ let v=open(p); if(v>-1e5){ return v; } return field(p); }
struct Box { @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn boxVertex(@builtin(vertex_index) i:u32)->Box{
 let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i];
 let q=LO+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(SIZE)*CELL; let w=headPoint(q*.001+MIDDLE)-F.eye.xyz; return Box(project(w),w); }
struct Seen { @location(0) colour:vec4f, ${p?"@location(1) layer:u32, ":""}@builtin(frag_depth) depth:f32, @builtin(sample_mask) part:u32 }
@fragment fn headFragment(i:Box)->Seen{
 // the ray in the frame of the head, mm
 let R=mat3x3f(P.head[0].xyz,P.head[1].xyz,P.head[2].xyz); let k2=dot(P.head[0].xyz,P.head[0].xyz); let size=sqrt(k2); let ray=normalize(i.p);
 let o=(R*(F.eye.xyz-vec3f(P.head[0].w,P.head[1].w,P.head[2].w))/k2-MIDDLE)*1000.; let d=R*ray/size;
 let s=select(d,vec3f(1e-6),abs(d)<vec3f(1e-6)); let hi=LO+vec3f(SIZE)*CELL; let t0=(LO-o)/s; let t1=(hi-o)/s; let a=min(t0,t1); let b=max(t0,t1); let start=max(max(a.x,max(a.y,a.z)),0.)+.01; let end=min(b.x,min(b.y,b.z))-.01;
 let px=2.*dot(ray,F.fw.xyz)*F.fw.w/F.params.y; // width of a picture point for each mm of way
 var t=start; var hit=false; var steps=0.; var least=1e6; var close=start;
 for(var n=0;n<96;n++){ if(t>end){break;} steps+=1.; let p=o+d*t; let far=open(p);
  if(far>-1e5){ if(far<0.){ hit=t>start; least=0.; break; } t+=far-REACH; continue; }
  let v=field(p); let w=v/(px*t); if(w<least){ least=w; close=t; } if(v<max(.012,.12*px*t)){ hit=true; least=0.; break; } t+=v*${.85.toFixed(2)}; }
 // a ray that misses by less than half a picture point covers a part of it
 let cover=select(clamp(.5-least*.7,0.,1.),1.,hit); if(!hit){ t=close; } let q=o+d*t; _=open(q); let e=max(.06,.35*px*t); let K=vec2f(1.,-1.);
 var n=K.xyy*field(q+K.xyy*e)+K.yyx*field(q+K.yyx*e)+K.yxy*field(q+K.yxy*e)+K.xxx*field(q+K.xxx*e); n=normalize(n+vec3f(1e-9));
 var inMouth=0.; if(q.x>0.&&abs(q.y+73.)<45.&&abs(q.z)<30.){ inMouth=step(-.05,mouthCut(q))*step(q.x,24.); }
 var dark=1.; ${(a.nostril??-1)<0?"":`if(q.x>10.){ dark=mix(.13,1.,smoothstep(1.4,3.2,min(shape(${a.nostril}u,0u,false,q),shape(${a.nostril}u,1u,false,q)))); }`} // little light comes back out of the nostrils
 var sky=0.; let far=array<f32,5>(1.,3.,6.,10.,16.); for(var j=0;j<5;j++){ sky+=max(0.,far[j]-around(q+n*far[j]))/far[j]; } sky=clamp(1.-.16*sky,0.,1.); // steps and factor: least squares against the baked sky of the mesh
 var thick=60.; { let x=around(q-n*3.); let y=around(q-n*6.); thick=min(thick,select(60.,max(1.,2.*max(-x,0.)+1.5),x>-1.2)); thick=min(thick,select(60.,max(2.5,2.*max(-y,0.)+3.),y>-2.)); if(q.x>-40.){ thick=max(thick,8.); } } // light goes through the ears; the field has no hollow nose
 let rest=q*.001+MIDDLE; let uv=vec2f(.5+atan2(q.z,q.x+60.)/6.2831853,(125.-q.y)/292.); let dx=dpdx(uv); let root=textureSampleGrad(lines,edge,uv,dx,dpdy(uv)).b*2.-1.;
 var f:Face; f.pos=i.pos; f.p=ray*t*.001*size; f.n=headWay(n)/size; f.uv=uv; f.fold=vec2f(0.); f.kind=vec4f(inMouth,0.,sky,max(0.,(34.-q.x)*.001)); f.soft=vec4f(thick,0.,0.,0.); f.rest=rest; f.under=rest+.010*n; f.more=vec2f(0.,root);
 let made=smoothShade(f,true); let x=steps/64.; var c=select(vec4f(made.c.rgb*dark,made.c.a),vec4f(x,1.-abs(2.*x-1.),1.-x,1.),look.steps.x>.5); if(any(look.mark!=vec4u(0u))){ _=open(q); c=vec4f(mix(c.rgb,vec3f(.12,.95,.62)*(.25+.75*dot(c.rgb,vec3f(.3,.5,.2))),.62*marked(q)),c.a); } let plain=look.more.x>.5; var tint=vec3f(0.); if(plain){ _=open(q); tint=partColour(q)*(.22+.5*max(0.,dot(headWay(n)/size,normalize(vec3f(.5,.7,.4))))+.2*sky); } let z=project(f.p); let bits=array<u32,5>(0u,1u,9u,11u,15u); let part=bits[u32(cover*4.+.5)]${p?"&made.mask":""};
 if(part==0u){discard;}
 return Seen(select(c,vec4f(tint/(1.+max(tint.r,max(tint.g,tint.b))),1.),plain),${p?"made.layer,":""}clamp(z.z/z.w,0.,1.),part); }
`,K=async r=>{const u=await fetch(r);if(!u.ok)throw Error("The picture of the head did not load.");return createImageBitmap(await u.blob())};async function kt({device:r,format:u,light:a,make:p,samples:V=4},h,d,X){const P=await fetch(ce);if(!P.ok)throw Error("The numbers of the head did not load.");let b=await P.json();const[J,Q]=await Promise.all([K(de),K(ye)]),E=GPUBufferUsage,{VERTEX:M,FRAGMENT:g,COMPUTE:G}=GPUShaderStage;let i=_(b);const Y=b,$=f.size[0]*f.size[1]*f.size[2],z=p("Head · parts",i.values.byteLength,E.STORAGE),R=p("Head · cells",$*44,E.STORAGE),S=p("Head · view",48,E.UNIFORM),C=async(e,t)=>{const s=r.createShaderModule({label:e,code:t}),o=(await s.getCompilationInfo()).messages.find(n=>n.type==="error");if(o)throw Error(e+" "+o.lineNum+":"+o.linePos+" "+o.message);return s},[ee,te]=d.eyes,m=[0,1,2].map(e=>(ee.at[e]+te.at[e])/2),re=new Map([[7,D(r,[J],{label:"Head · colour"})],[8,D(r,[Q],{label:"Head · hair roots"})]]),B=h.textures.map(([e,t])=>[e,re.get(e)??t]),ae=(e,t)=>t instanceof GPUSampler?{sampler:{}}:{texture:{viewDimension:e===11?"3d":"2d"}},F=r.createBindGroupLayout({entries:[{binding:0,visibility:M|g,buffer:{}},...B.map(([e,t])=>({binding:e,visibility:g,...ae(e,t)}))]}),oe=r.createBindGroup({layout:F,entries:[{binding:0,resource:{buffer:h.uniform}},...B.map(([e,t])=>({binding:e,resource:t}))]}),I=r.createBindGroupLayout({entries:[z,R].map((e,t)=>({binding:t,visibility:M|g,buffer:{type:"read-only-storage"}})).concat({binding:2,visibility:M|g,buffer:{}})}),ie=r.createBindGroup({layout:I,entries:[z,R,S].map((e,t)=>({binding:t,resource:{buffer:e}}))}),U=r.createBindGroupLayout({entries:[{binding:0,visibility:G,buffer:{type:"read-only-storage"}},{binding:1,visibility:G,buffer:{type:"storage"}}]}),se=r.createBindGroup({layout:U,entries:[z,R].map((e,t)=>({binding:t,resource:{buffer:e}}))}),H=async(e,t,s,o)=>{const n=await C(e,t);return r.createRenderPipelineAsync({label:e,layout:r.createPipelineLayout({bindGroupLayouts:[a.layout,F,I,...s]}),vertex:{module:n,entryPoint:"boxVertex"},fragment:{module:n,entryPoint:"headFragment",targets:o},primitive:{cullMode:"front"},multisample:{count:V},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})},[ue,ne]=await Promise.all([H("Head · analytic",W(O(a.wgsl,h.shape),m,i),[],[{format:u}]),C("Head · cells",he(i)).then(e=>r.createComputePipelineAsync({label:"Head · cells",layout:r.createPipelineLayout({bindGroupLayouts:[U]}),compute:{module:e,entryPoint:"sort"}}))]);let j=null;const x={q:{},open:0,eyes:null,chest:null},le=e=>[0,1,2].flatMap(t=>[e[t],e[4+t],e[8+t],1e3*(e[t]*m[0]+e[4+t]*m[1]+e[8+t]*m[2]+e[12+t]-m[t])]),v=new Float32Array(12),L=new Uint32Array(v.buffer,32,4),A=new Float32Array(i.values.length);let y=!0;const T={get data(){return b},get parts(){return i},start:Y,shows:1,numbers:me(b),bytes:i.values.byteLength+$*44,setData(e){const t=_(e);if(t.n!==i.n||t.m!==i.m||t.nostril!==i.nostril||t.features.some((s,o)=>s!==i.features[o]))throw Error("The head must keep its list of parts: only the numbers can change.");if(!t.values.every(Number.isFinite))throw Error("These numbers do not make a head.");b=e,i=t,y=!0},ray(e,t){const{rows:s,size:o}=h.head,n=q=>{const k=[0,1,2].map(c=>q[c]/o-s[12+c]);return[0,1,2].map(c=>1e3*(s[4*c]*k[0]+s[4*c+1]*k[1]+s[4*c+2]*k[2]-m[c]))},l=n(e),w=n(t).map((q,k)=>q-l[k]),fe=Math.hypot(...w);return{from:l,way:w.map(q=>q/fe)}},mark(e){L.fill(0);for(const t of e?.shapes??[])L[t>>5]|=1<<(t&31);e?.bumps&&(L[2]=e.bumps[0]|e.bumps[1]<<16),L[3]=(e?.lids?1:0)|(e?.mouth?2:0),r.queue.writeBuffer(S,0,v)},look({steps:e=!1,parts:t=!1}={}){v[0]=e?1:0,v[4]=t?1:0,r.queue.writeBuffer(S,0,v)},async paintWith({layout:e,targets:t}){j??=await H("Head · analytic, layers",W(O(a.wgsl,h.shape,pe(3)),m,i,!0),[e],t)},update(e){const t=X(),s=le(t);for(const{m:l,i:w}of d.pull)x.q[l.id]=[d.q[2*w],d.q[2*w+1]];x.open=d.jaw.open,x.eyes=d.eyes,x.chest=s,i.pose(x);const o=i.values;if(!y)for(let l=0;l<o.length&&!y;l++)y=Math.abs(o[l]-A[l])>1e-4;if(!y)return;y=!1,A.set(o),r.queue.writeBuffer(z,0,o);const n=e.beginComputePass({label:"Head · cells"});n.setPipeline(ne),n.setBindGroup(0,se),n.dispatchWorkgroups(...f.size.map(l=>Math.ceil(l/4))),n.end()},render(e,t){t&&!j||(e.setPipeline(t?j:ue),t&&e.setBindGroup(3,t),e.setBindGroup(0,a.bindGroup),e.setBindGroup(1,oe),e.setBindGroup(2,ie),e.draw(36))}};return T.look(),T}export{kt as createAnalyticHead};
