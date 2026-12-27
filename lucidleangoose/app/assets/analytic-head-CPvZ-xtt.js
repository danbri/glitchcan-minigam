import{H as L,l as we,o as B,q as Q,t as ee,u as ke}from"./ana-mqeqkOIE.js";import{p as te,N as ge}from"./analytic-head-data-B4BabL_P.js";import"./preload-helper-PPVm8Dsz.js";import"./three.module-B_kofrnT.js";import"./three.core-D198Xm33.js";import"./index-CLNdb4Jb.js";import"./depth-BBJ8Gq3n.js";import"./resolution-DZk5MQzd.js";import"./field-program-CirZij7n.js";import"./field-sample-DDuuYsxO.js";import"./gpu-lucid-B4qYY5ST.js";import"./sdf-graph-CnAD5U-P.js";import"./sun-sky-Bu9EHR3N.js";import"./time-systems--2YZBOoV.js";import"./governor-CuwHxYLv.js";import"./ab-toggles-CkDpG-It.js";import"./rook-flight-DpIVVRm6.js";import"./nature-uY2sBdKR.js";import"./emissive-CshOxSaQ.js";import"./gpu-facade-_DJ84jsO.js";import"./night-windows-BvaJx4Dz.js";import"./drift-cells-CL-5i7N-.js";import"./mirror-portal-tLS5sLoI.js";import"./SimplexNoise-CP3rPkJS.js";import"./field-character-iOzhfqBT.js";import"./field-fleet-8E3vkoV-.js";import"./draw-count-dc8FI4_C.js";import"./scalar-scrub-B3OguQgs.js";import"./sources-BUVQtT9X.js";import"./rook-duel-DImWkjyo.js";import"./webmcp-world-2F2ZWSLh.js";import"./nature-forms-PPY1F1H4.js";import"./sdf-mesh-TuAByITN.js";import"./bake-plan-DkwQ493b.js";import"./flight-run-BzAmo2EV.js";import"./cameras-DbnbNqTh.js";import"./story-vars-DU1JeasI.js";import"./titan-places-DPtxavbX.js";import"./story-world-BEZ4Q859.js";import"./earth-mirror-NCsI3mEg.js";import"./patrol-route-Dee29bvC.js";import"./agent-control-BtnSSKEd.js";import"./wind-CDM5LLO-.js";import"./anatomy-xray-Dv8T7tyN.js";import"./implicit-dUj-LNzl.js";import"./gateway-DgY17IAj.js";import"./world-DWU1biI7.js";import"./GLTFLoader-DEBskuD6.js";import"./lucid-CR34ZW1h.js";import"./splats-DN1oAKCW.js";import"./splat-formats-Cgr8y_l7.js";import"./physics-XCf0uHwG.js";import"./planet-light-B7o2ak0a.js";import"./hand-frames-xX9AfoFr.js";import"./apple-BzBXhVGE.js";const R=56;function ze(t,n,i,m,E){const a=[],s=[];for(let u=0;u<n;u++){const f=[0,1,2].map(o=>1e3*(t[3*u+o]-E[o]));f[0]<-45||f[1]<-122||f[1]>52||!i(u)||m.some(o=>Math.hypot(...o.map((g,y)=>1e3*(t[3*u+y]-g)))<19)||(a.push([u,f]),s.push(.4+Math.min(1.6,Math.hypot((f[0]-18)/1.6,f[1]+73,Math.max(0,Math.abs(f[2])-18))/32)))}const x=new Float64Array(a.length).fill(1e9),l=[];let h=a.reduce((u,[,f],o)=>Math.hypot(f[0]-20,f[1]+73,f[2]-25)<Math.hypot(a[u][1][0]-20,a[u][1][1]+73,a[u][1][2]-25)?o:u,0);for(;l.length<Math.min(R,a.length);){l.push(a[h][0]);let u=-1;const f=a[h][1];for(let o=0;o<a.length;o++)x[o]=Math.min(x[o],Math.hypot(...a[o][1].map((g,y)=>g-f[y]))/s[o]),x[o]>u&&(u=x[o],h=o)}return l}function qe(t,n,i,m,E){let a=0;return n.forEach((s,x)=>{for(let l=0;l<3;l++){const h=1e3*(m[3*s+l]-i[3*s+l]);t[8*x+l]=1e3*(m[3*s+l]-E[l]),t[8*x+4+l]=h,a=Math.max(a,Math.abs(h))}}),t[3]=a>.05?1:0,t}const Le=`fn atRest(p:vec3f)->vec3f{ if(look.marks[0].w<.5||p.x<-60.||p.y<-150.){ return p; } var all=0.; var way=vec3f(0.); for(var i=0u;i<${R}u;i++){ let d=p-look.marks[2u*i].xyz; let k=dot(d,d)+6.; let w=1./(k*k); all+=w; way+=w*look.marks[2u*i+1u].xyz; }
 let eye=length(vec3f(p.xy,abs(p.z)-EYES.w*1000.)); return p-way/all*smoothstep(15.,20.,eye)*smoothstep(-60.,-40.,p.x)*smoothstep(-150.,-125.,p.y); } // the lids have their own numbers`,Ee=""+new URL("assets/ana-head-D6o1d7dL.json",document.baseURI).href,Me=""+new URL("assets/ana-head-colour-CO49_zhM.jpg",document.baseURI).href,Pe=""+new URL("assets/ana-head-roots-DM9yrWRc.jpg",document.baseURI).href,k={lo:[-188,-242,-112],h:8,size:[32,46,28]},ie=t=>"vec3f("+t.map(n=>n.toFixed(6)).join(",")+")",se=({at:t,n,m:i})=>`
const LO=${ie(k.lo)}; const CELL=${k.h.toFixed(1)}; const SIZE=vec3u(${k.size.join("u,")}u);
const REACH=${(k.h*.866*1.15).toFixed(3)}; // most that the distance changes from the middle of a cell to its corner
var<private> M:array<u32,10>; // parts that can be felt here: right shapes 0-31, 32-63, left shapes, bumps
fn num(i:u32)->f32{ return parts[${t.lids/4}u+(i>>2u)][i&3u]; }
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
fn bump(i:u32,p:vec3f)->f32{ let o=${t.bumps/4}u+4u*i; let a=parts[o]; let b=parts[o+1u]; let c=parts[o+2u]; let d=parts[o+3u]; let q=p-a.xyz; let u=vec3f(dot(b.xyz,q)/a.w,dot(c.xyz,q)/b.w,dot(d.xyz,q)/c.w); let s=dot(u,u); if(s>10.){ return 0.; } return d.w*exp(-s); }
fn field(p:vec3f)->f32{
 var f=vec2f(1e6,0.); var tube=1e6;
 for(var w=0u;w<2u;w++){ var bits=M[w]|M[w+2u];
  loop{ if(bits==0u){break;} let j=firstTrailingBit(bits); bits&=bits-1u; let i=32u*w+j; let o=parts[${t.ops/4}u+i]; var d=1e6; if(((M[w]>>j)&1u)==1u){ d=shape(i,0u,o.x>.5,p); } if(((M[w+2u]>>j)&1u)==1u){ d=smin(d,shape(i,1u,o.x>.5,p),o.w); }
   if(tube<1e5){ d=smin(d,tube,1.); } if(o.z>1.5){ tube=d; continue; } tube=1e6;
   if(o.y>.5){ f.x=smax(f.x,-d,o.w); } else { f.x=smin(f.x,d,o.w); } } }
 if(p.x>-34.&&abs(p.y)<40.){ f=lid(0u,p,f); f=lid(1u,p,f); }
 for(var w=0u;w<${Math.ceil(i/32)}u;w++){ var bits=M[4u+w]; loop{ if(bits==0u){break;} let i=firstTrailingBit(bits); bits&=bits-1u; f.y+=bump(32u*w+i,p); } }
 var d=f.x+f.y; if(p.x>0.&&abs(p.y+73.)<45.&&abs(p.z)<40.){ d=smax(d,mouthCut(p),num(80u)); } return d; }
`,Se=t=>`
@group(0) @binding(0) var<storage,read> parts:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> cells:array<array<u32,11>>;
${se(t)}
@compute @workgroup_size(4,4,4) fn sort(@builtin(global_invocation_id) id:vec3u){
 if(any(id>=SIZE)){ return; } let p=LO+(vec3f(id)+.5)*CELL; let at=id.x+SIZE.x*(id.y+SIZE.y*id.z); var L=array<u32,10>(); var f=1e6; let wide=2.*REACH; var tube=vec2f(1e6); var first=0u;
 for(var i=0u;i<${t.n}u;i++){ let o=parts[${t.at.ops/4}u+i]; var a=shape(i,0u,o.x>.5,p); var b=1e6; if((u32(o.z)&1u)==1u){ b=shape(i,1u,o.x>.5,p); } a=min(a,tube.x); b=min(b,tube.y); if(o.z>1.5){ tube=vec2f(a,b); continue; } tube=vec2f(1e6); let head=first; first=i+1u; let d=smin(a,b,o.w); let near=select((d-f)<(o.w+wide),(f+d)<(o.w+wide),(o.y>.5));
  if(near){ for(var j=head;j<=i;j++){ if(a<b+o.w+wide){ L[j/32u]|=1u<<(j%32u); } if(b<a+o.w+wide){ L[2u+j/32u]|=1u<<(j%32u); } } } if(o.y>.5){ f=smax(f,-d,o.w); } else { f=smin(f,d,o.w); } }
 for(var i=0u;i<${t.m}u;i++){ let o=${t.at.bumps/4}u+4u*i; let a=parts[o]; let b=parts[o+1u]; let c=parts[o+2u]; let d=parts[o+3u]; let q=p-a.xyz; let u=vec3f(dot(b.xyz,q)/a.w,dot(c.xyz,q)/b.w,dot(d.xyz,q)/c.w); let least=min(a.w,min(b.w,c.w)); let most=max(a.w,max(b.w,c.w));
  let far=sqrt(max(1.5,log(max(abs(d.w),.001)/.003))); if(length(u)-CELL*.866/least<far&&length(q)-CELL*.866<far*most){ L[4u+i/32u]|=1u<<(i%32u); } }
 M=L; let v=field(p); if(abs(v)>select(REACH+1.,45.,p.y<-60.)){ // at the neck the skin can lie away from the head: the body has a share (joined)
  L=array<u32,10>(); }
 cells[at]=array<u32,11>(L[0],L[1],L[2],L[3],L[4],L[5],L[6],L[7],L[8],L[9],bitcast<u32>(v)); }
`,je=(t,n)=>`
const FEATURE=array<u32,${n.length}>(${n.map(i=>i+"u").join(",")});
const HUES=array<vec3f,8>(vec3f(.62,.62,.66),vec3f(.93,.62,.12),vec3f(.86,.30,.34),vec3f(.98,.86,.22),vec3f(.80,.16,.55),vec3f(.20,.56,.86),vec3f(.24,.72,.42),vec3f(.44,.36,.80)); // in the order of FEATURES
fn nearestPart(q:vec3f)->u32{ var best=1e6; var me=0u;
 for(var w=0u;w<2u;w++){ var bits=M[w]|M[w+2u]; loop{ if(bits==0u){break;} let j=firstTrailingBit(bits); bits&=bits-1u; let i=32u*w+j; let o=parts[${t.ops/4}u+i]; var d=1e6; if(((M[w]>>j)&1u)==1u){ d=shape(i,0u,o.x>.5,q); } if(((M[w+2u]>>j)&1u)==1u){ d=min(d,shape(i,1u,o.x>.5,q)); } d=abs(d); if(d<best){ best=d; me=i; } } }
 return me; }
fn partColour(q:vec3f)->vec3f{ let me=nearestPart(q); return HUES[FEATURE[me]]*(.72+.28*fract(f32(me)*.618034)); }`,$e=t=>`
fn marked(q:vec3f)->f32{ let k=look.mark; var on=0.;
 if((k.x|k.y)!=0u){ let i=nearestPart(q); if(((select(k.x,k.y,i>31u)>>(i&31u))&1u)==1u){ on=1.; } }
 let first=k.z&65535u; for(var i=first;i<first+(k.z>>16u);i++){ let o=${t.bumps/4}u+4u*i; let d=parts[o+3u].w; if(abs(d)>1e-6){ on=max(on,smoothstep(.15,.5,bump(i,q)/d)); } }
 if((k.w&1u)==1u){ let p=vec3f(q.xy,abs(q.z)-num(81u)); on=max(on,1.-smoothstep(5.,7.,abs(length(p)-num(82u)))*1.); if(q.x<0.){ on=0.; } }
 if((k.w&2u)==2u&&q.x>0.&&abs(q.y+73.)<45.&&abs(q.z)<40.){ on=max(on,1.-smoothstep(1.,3.,abs(mouthCut(q)))); }
 return on; }`,Re=t=>we(2,3,4,5)+`
@group(2) @binding(6) var<uniform> trunk:Bricks;
const MIDDLE=${ie(t)};
/** The place in the rest pose of a place in the frame of the head, mm: the neck goes with the chest, more from top to bottom (CHEST). */
fn unposed(p:vec3f)->vec3f{ if(p.y>${B[1]+45}.){ return p; } let a=P.chest[0]; let b=P.chest[1]; let c=P.chest[2]; let at=p*.001+MIDDLE; var r=p;
 for(var i=0;i<4;i++){ let s=1.-smoothstep(${B[0]}.,${B[1]}.,r.y); if(s<=0.){ r=p; continue; }
  let x=mix(vec3f(1.,0.,0.),a.xyz,s); let y=mix(vec3f(0.,1.,0.),b.xyz,s); let z=mix(vec3f(0.,0.,1.),c.xyz,s); let v=at-s*vec3f(a.w,b.w,c.w); let yz=cross(y,z); r=((yz*v.x+cross(z,x)*v.y+cross(x,y)*v.z)/dot(x,yz)-MIDDLE)*1000.; }
 return r; }
/** The rest place in the numbers of the body, mm. */
fn trunkPlace(p:vec3f)->vec3f{ return (unposed(p)*.001+MIDDLE)*P.e.z*1000.; }
/** True where the body has a share in the field. */
fn inJoin(p:vec3f)->bool{ return P.whole.x>.5&&p.y<-40.&&overNeck(trunkPlace(p))<${L.to}.; }
/** The one field: h is the distance of the head at p. */
fn joined(p:vec3f,h:f32)->f32{ if(P.whole.x<.5||p.y>=-40.){ return h; } let r=trunkPlace(p); let w=smoothstep(${L.from}.,${L.to}.,overNeck(r)); if(w>=1.){ return h; } return mix(bricksAt(trunk,r*.001)*1000./P.e.z,h,w); }
`,re="sunlitFrom(p,n,i.pos.xy,CLOTH_EDGE)",oe=(t,n,i,m=!1)=>t.replace("@fragment fn smoothFragment(i:Face,@builtin(front_facing) front:bool)->Painted","fn smoothShade(i:Face,front:bool)->Painted").replace(re,re.replace("(p,","(p+L.sunTo.xyz*i.soft.y,")).replaceAll("textureSample(picture,edge,","pictureAt(picture,").replaceAll("textureSample(lines,edge,","pictureAt(lines,")+`
// The neighbour point can lie on another surface: its place in the picture is then far away, and the mean of the picture (hair and lips) gave dark points along jaw, ear and nose.
var<private> step1:f32=1.;
fn stepOf(d:vec2f)->vec2f{ let l=length(d); return select(d,d*step1/max(l,1e-9),l>12.*step1); }
fn pictureAt(t:texture_2d<f32>,uv:vec2f)->vec4f{ return textureSampleGrad(t,edge,uv,stepOf(dpdx(uv)),stepOf(dpdy(uv))); }
@group(2) @binding(0) var<storage,read> parts:array<vec4f>;
@group(2) @binding(1) var<storage,read> cells:array<array<u32,11>>;
struct Look { steps:vec4f, more:vec4f, mark:vec4u, marks:array<vec4f,${2*R}> }
@group(2) @binding(2) var<uniform> look:Look;
${se(i)}${je(i.at,i.features)}${$e(i.at)}${Re(n)}
/** Loads the list of the cell. Returns the distance at the middle of the cell when the list is empty, else -1e6. */
fn open(p:vec3f)->f32{ let c=vec3u(clamp((p-LO)/CELL,vec3f(0.),vec3f(SIZE)-1.)); let i=c.x+SIZE.x*(c.y+SIZE.y*c.z); var any=0u; for(var k=0u;k<10u;k++){ let v=cells[i][k]; M[k]=v; any|=v; } return select(-1e6,bitcast<f32>(cells[i][10]),any==0u); }
${Le}
fn skinOf(p:vec3f)->f32{ return joined(p,field(p)); }
fn around(p:vec3f)->f32{ let v=open(p); if(v>-1e5){ return joined(p,v); } return joined(p,field(p)); }
struct Box { @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn boxVertex(@builtin(vertex_index) i:u32)->Box{
 let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i];
 let q=LO+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(SIZE)*CELL; let w=headPoint(q*.001+MIDDLE)-F.eye.xyz; return Box(project(w),w); }
struct Seen { @location(0) colour:vec4f, ${m?"@location(1) layer:u32, ":""}@builtin(frag_depth) depth:f32, @builtin(sample_mask) part:u32 }
@fragment fn headFragment(i:Box)->Seen{
 // the ray in the frame of the head, mm
 let R=mat3x3f(P.head[0].xyz,P.head[1].xyz,P.head[2].xyz); let k2=dot(P.head[0].xyz,P.head[0].xyz); let size=sqrt(k2); let ray=normalize(i.p);
 let o=(R*(F.eye.xyz-vec3f(P.head[0].w,P.head[1].w,P.head[2].w))/k2-MIDDLE)*1000.; let d=R*ray/size;
 let s=select(d,vec3f(1e-6),abs(d)<vec3f(1e-6)); let hi=LO+vec3f(SIZE)*CELL; let t0=(LO-o)/s; let t1=(hi-o)/s; let a=min(t0,t1); let b=max(t0,t1); let start=max(max(a.x,max(a.y,a.z)),0.)+.01; let end=min(b.x,min(b.y,b.z))-.01;
 let px=2.*dot(ray,F.fw.xyz)*F.fw.w/F.params.y; // width of a picture point for each mm of way
 var t=start; var hit=false; var steps=0.; var least=1e6; var close=start;
 for(var n=0;n<96;n++){ if(t>end){break;} steps+=1.; let p=o+d*t; let far=open(p);
  if(inJoin(p)){ var h=far; if(far<=-1e5){ h=field(p); } let v=joined(p,h); let w=v/(px*t); if(w<least){ least=w; close=t; } if(v<max(.012,.12*px*t)){ hit=true; least=0.; break; } t+=v*.5; continue; } // the join bends the distance: shorter steps
  if(far>-1e5){ if(far<0.){ hit=t>start; least=0.; break; } t+=far-REACH; continue; }
  let v=field(p); let w=v/(px*t); if(w<least){ least=w; close=t; } if(v<max(.012,.12*px*t)){ hit=true; least=0.; break; } t+=v*${.85.toFixed(2)}; }
 // a ray that misses by less than half a picture point covers a part of it
 // a ray that goes along the jaw uses all its steps before the neck behind: full cover, or the background shows as light points
 let cover=select(clamp(.5-least*.7,0.,1.),1.,hit||(t<=end&&least<.7)); if(!hit){ t=close; } let q=o+d*t; _=open(q); var e=max(.06,.35*px*t); if(P.whole.x>.5&&q.y<-40.){ e=mix(max(e,3.),e,smoothstep(${L.from}.,${L.to}.,overNeck(trunkPlace(q)))); } /* the stored body has cells of 4 mm: its slope comes from 3 mm, as in suit-body.js */ let K=vec2f(1.,-1.);
 var n=K.xyy*skinOf(q+K.xyy*e)+K.yyx*skinOf(q+K.yyx*e)+K.yxy*skinOf(q+K.yxy*e)+K.xxx*skinOf(q+K.xxx*e); n=normalize(n+vec3f(1e-9)); { let l=normalize(d); n=normalize(n-l*max(0.,.04+dot(n,l))); } // never away from the eye
 var inMouth=0.; if(q.x>0.&&abs(q.y+73.)<45.&&abs(q.z)<30.){ inMouth=step(-.05,mouthCut(q))*step(q.x,24.); }
 var dark=1.; ${(i.nostril??-1)<0?"":`if(q.x>10.){ dark=mix(.13,1.,smoothstep(1.4,3.2,min(shape(${i.nostril}u,0u,false,q),shape(${i.nostril}u,1u,false,q)))); }`} // little light comes back out of the nostrils
 var sky=0.; let far=array<f32,5>(1.,3.,6.,10.,16.); for(var j=0;j<5;j++){ sky+=max(0.,far[j]-around(q+n*far[j]))/far[j]; } sky=clamp(1.-.16*sky,0.,1.); // steps and factor: least squares against the baked sky of the mesh
 var thick=60.; { let x=around(q-n*3.); let y=around(q-n*6.); thick=min(thick,select(60.,max(1.,2.*max(-x,0.)+1.5),x>-1.2)); thick=min(thick,select(60.,max(2.5,2.*max(-y,0.)+3.),y>-2.)); if(q.x>-40.){ thick=max(thick,8.); } } // light goes through the ears; the field has no hollow nose
 let r0=atRest(unposed(q)); let rest=r0*.001+MIDDLE; let uv=vec2f(.5+atan2(r0.z,r0.x+60.)/6.2831853,(125.-r0.y)/292.); let over=select(1e3,overNeck(rest*P.e.z*1000.),q.y<-40.); if(P.whole.x>.5){ sky=mix(1.,sky,smoothstep(0.,30.,over)); } /* the skin of the body has no shade of the sky at the line */ step1=px*t/292.; let root=pictureAt(lines,uv).b*2.-1.;
 var f:Face; f.pos=i.pos; f.p=ray*t*.001*size; f.n=headWay(n)/size; f.uv=uv; f.fold=vec2f(0.); f.kind=vec4f(inMouth,0.,sky,max(0.,(34.-q.x)*.001)); f.soft=vec4f(thick,${(L.shadow/1e3).toFixed(3)}*smoothstep(0.,20.,over)*(1.-smoothstep(60.,85.,over)),0.,0.); f.rest=rest; f.under=rest+.010*n; f.more=vec2f(0.,root);
 let made=smoothShade(f,true); let x=steps/64.; var c=select(vec4f(made.c.rgb*dark,made.c.a),vec4f(x,1.-abs(2.*x-1.),1.-x,1.),look.steps.x>.5); if(any(look.mark!=vec4u(0u))){ _=open(q); c=vec4f(mix(c.rgb,vec3f(.12,.95,.62)*(.25+.75*dot(c.rgb,vec3f(.3,.5,.2))),.62*marked(q)),c.a); } let plain=look.more.x>.5; var tint=vec3f(0.); if(plain){ _=open(q); tint=partColour(q)*(.22+.5*max(0.,dot(headWay(n)/size,normalize(vec3f(.5,.7,.4))))+.2*sky); } let z=project(f.p); let bits=array<u32,5>(0u,1u,9u,11u,15u); let part=bits[u32(cover*4.+.5)]${m?"&made.mask":""};
 if(part==0u){discard;}
 return Seen(select(c,vec4f(tint/(1.+max(tint.r,max(tint.g,tint.b))),1.),plain),${m?"made.layer,":""}clamp(z.z/z.w,0.,1.),part); }
`,ae=async t=>{const n=await fetch(t);if(!n.ok)throw Error("The picture of the head did not load.");return createImageBitmap(await n.blob())};async function Ct({device:t,format:n,light:i,make:m,samples:E=4},a,s,x){const l=await fetch(Ee);if(!l.ok)throw Error("The numbers of the head did not load.");let h=await l.json();const[u,f]=await Promise.all([ae(Me),ae(Pe)]),o=GPUBufferUsage,{VERTEX:g,FRAGMENT:y,COMPUTE:I}=GPUShaderStage;let d=te(h);const ne=h,H=k.size[0]*k.size[1]*k.size[2],G=m("Head · parts",d.values.byteLength,o.STORAGE),A=m("Head · cells",H*44,o.STORAGE),C=m("Head · view",48+32*R,o.UNIFORM),O=async(e,r)=>{const p=t.createShaderModule({label:e,code:r}),c=(await p.getCompilationInfo()).messages.find(v=>v.type==="error");if(c)throw Error(e+" "+c.lineNum+":"+c.linePos+" "+c.message);return p},[ue,le]=s.eyes,w=[0,1,2].map(e=>(ue.at[e]+le.at[e])/2),fe=new Map([[7,Q(t,[u],{label:"Head · colour"})],[8,Q(t,[f],{label:"Head · hair roots"})]]),U=a.textures.map(([e,r])=>[e,fe.get(e)??r]),pe=(e,r)=>r instanceof GPUSampler?{sampler:{}}:{texture:{viewDimension:e===11?"3d":"2d"}},D=t.createBindGroupLayout({entries:[{binding:0,visibility:g|y,buffer:{}},...U.map(([e,r])=>({binding:e,visibility:y,...pe(e,r)}))]}),ce=t.createBindGroup({layout:D,entries:[{binding:0,resource:{buffer:a.uniform}},...U.map(([e,r])=>({binding:e,resource:r}))]}),_=t.createBindGroupLayout({entries:[G,A].map((e,r)=>({binding:r,visibility:g|y,buffer:{type:"read-only-storage"}})).concat({binding:2,visibility:g|y,buffer:{}},{binding:3,visibility:y,texture:{viewDimension:"3d"}},{binding:4,visibility:y,sampler:{}},{binding:5,visibility:y,buffer:{type:"read-only-storage"}},{binding:6,visibility:y,buffer:{}})}),N={texture:t.createTexture({label:"Head · no body",size:[1,1,1],dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING}).createView(),sampler:t.createSampler({magFilter:"linear",minFilter:"linear"}),map:m("Head · no map",16,o.STORAGE),numbers:m("Head · no numbers",48,o.UNIFORM)},W=e=>t.createBindGroup({layout:_,entries:[...[G,A,C].map((r,p)=>({binding:p,resource:{buffer:r}})),{binding:3,resource:e.texture},{binding:4,resource:e.sampler},{binding:5,resource:{buffer:e.map}},{binding:6,resource:{buffer:e.numbers,size:48}}]});let K=W(N),Z=null;const V=t.createBindGroupLayout({entries:[{binding:0,visibility:I,buffer:{type:"read-only-storage"}},{binding:1,visibility:I,buffer:{type:"storage"}}]}),me=t.createBindGroup({layout:V,entries:[G,A].map((e,r)=>({binding:r,resource:{buffer:e}}))}),J=async(e,r,p,c)=>{const v=await O(e,r);return t.createRenderPipelineAsync({label:e,layout:t.createPipelineLayout({bindGroupLayouts:[i.layout,D,_,...p]}),vertex:{module:v,entryPoint:"boxVertex"},fragment:{module:v,entryPoint:"headFragment",targets:c},primitive:{cullMode:"front"},multisample:{count:E},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})},[de,he]=await Promise.all([J("Head · analytic",oe(ee(i.wgsl,a.shape),w,d),[],[{format:n}]),O("Head · cells",Se(d)).then(e=>t.createComputePipelineAsync({label:"Head · cells",layout:t.createPipelineLayout({bindGroupLayouts:[V]}),compute:{module:e,entryPoint:"sort"}}))]);let T=null;const M={q:{},open:0,eyes:null,chest:null},ye=e=>[0,1,2].flatMap(r=>[e[r],e[4+r],e[8+r],1e3*(e[r]*w[0]+e[4+r]*w[1]+e[8+r]*w[2]+e[12+r]-w[r])]),P=new Float32Array(12),F=new Uint32Array(P.buffer,32,4),X=new Float32Array(d.values.length);let q=!0;const ve=ze(s.rest,s.n,e=>s.common.a.part[e]===0,s.eyes.map(e=>e.at),w),be=new Float32Array(8*R),Y={get data(){return h},get parts(){return d},start:ne,shows:1,numbers:ge(h),bytes:d.values.byteLength+H*44,setData(e){const r=te(e);if(r.n!==d.n||r.m!==d.m||r.nostril!==d.nostril||r.features.some((p,c)=>p!==d.features[c]))throw Error("The head must keep its list of parts: only the numbers can change.");if(!r.values.every(Number.isFinite))throw Error("These numbers do not make a head.");h=e,d=r,q=!0},ray(e,r){const{rows:p,size:c}=a.head,v=j=>{const $=[0,1,2].map(z=>j[z]/c-p[12+z]);return[0,1,2].map(z=>1e3*(p[4*z]*$[0]+p[4*z+1]*$[1]+p[4*z+2]*$[2]-w[z]))},b=v(e),S=v(r).map((j,$)=>j-b[$]),xe=Math.hypot(...S);return{from:b,way:S.map(j=>j/xe)}},mark(e){F.fill(0);for(const r of e?.shapes??[])F[r>>5]|=1<<(r&31);e?.bumps&&(F[2]=e.bumps[0]|e.bumps[1]<<16),F[3]=(e?.lids?1:0)|(e?.mouth?2:0),t.queue.writeBuffer(C,0,P)},look({steps:e=!1,parts:r=!1}={}){P[0]=e?1:0,P[4]=r?1:0,t.queue.writeBuffer(C,0,P)},async paintWith({layout:e,targets:r}){T??=await J("Head · analytic, layers",oe(ee(i.wgsl,a.shape,ke(3)),w,d,!0),[e],r)},update(e){const r=x(),p=ye(r);for(const{m:b,i:S}of s.pull)M.q[b.id]=[s.q[2*S],s.q[2*S+1]];M.open=s.jaw.open,M.eyes=s.eyes,M.chest=p,d.pose(M);const c=d.values;if(!q)for(let b=0;b<c.length&&!q;b++)q=Math.abs(c[b]-X[b])>1e-4;if(!q)return;q=!1,X.set(c),t.queue.writeBuffer(G,0,c),t.queue.writeBuffer(C,48,qe(be,ve,s.rest,s.pos,w));const v=e.beginComputePass({label:"Head · cells"});v.setPipeline(he),v.setBindGroup(0,me),v.dispatchWorkgroups(...k.size.map(b=>Math.ceil(b/4))),v.end()},join(e){e!==Z&&(Z=e,K=W(e??N))},render(e,r){r&&!T||(e.setPipeline(r?T:de),r&&e.setBindGroup(3,r),e.setBindGroup(0,i.bindGroup),e.setBindGroup(1,ce),e.setBindGroup(2,K),e.draw(36))}};return Y.look(),Y}export{Ct as createAnalyticHead};
