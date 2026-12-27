import{f as ue,m as ae}from"./ana-CssvMq5R.js";import{c as pe,m as de}from"./company-DfLp5d9P.js";import"./three.module-B_kofrnT.js";import{m as ve}from"./titan-market-BI8EIsdO.js";import{a1 as me,aa as ye,a2 as le,V as T,Q as ie,a9 as xe}from"./three.core-D198Xm33.js";import{o as he,b as ge}from"./planet-light-B7o2ak0a.js";import"./heath-wardrobe-CKrDzMb8.js";import"./resolution-CF3-8MC1.js";import"./field-program-D6IJeS5W.js";import"./field-dialects-92zpLePp.js";import"./field-sample-DDuuYsxO.js";import"./depth-BBJ8Gq3n.js";import"./looks-Bxf8-Yh8.js";import"./gpu-lucid-B4qYY5ST.js";import"./sdf-graph-CnAD5U-P.js";import"./sun-sky-Bu9EHR3N.js";import"./time-systems--2YZBOoV.js";import"./governor-CuwHxYLv.js";import"./ab-toggles-CkDpG-It.js";import"./rook-flight-DpIVVRm6.js";import"./nature-uY2sBdKR.js";import"./emissive-CshOxSaQ.js";import"./gpu-facade-_DJ84jsO.js";import"./night-windows-BvaJx4Dz.js";import"./drift-cells-CL-5i7N-.js";import"./mirror-portal-tLS5sLoI.js";import"./SimplexNoise-CP3rPkJS.js";import"./field-character-iOzhfqBT.js";import"./field-fleet-8E3vkoV-.js";import"./draw-count-dc8FI4_C.js";import"./scalar-scrub-B3OguQgs.js";import"./parkie-pose-D3QGUbFa.js";import"./squibb-BuuBIISS.js";import"./person-field-BYj4ae98.js";function be(){const z=[],$=[],N=[],C=new me,D=new ye(.5,14,10),G=new le(.5,.5,1,16),ee=new le(.5,.5,1,6),Y=new T(0,1,0),P=new T,h=new T,R=[.78,.42,.15],Z=[.34,.173,.128],H=[.062,.079,.128],O=[.145,.218,.283],V=[.14,1.2,1.57],_=[2.5,1.25,.36],Q=[1.86,.19,.37],A=(e=0,t=0)=>new ie().setFromEuler(new xe(t,e,0,"YXZ"));function m(e,t,i,r,a,u,c,v,l=0,b=A()){const x=e.attributes.position,S=e.attributes.normal,n=z.length/10;for(let o=0;o<x.count;o++)P.set(x.getX(o)*a,x.getY(o)*u,x.getZ(o)*c).applyQuaternion(b),h.set(S.getX(o)/a,S.getY(o)/u,S.getZ(o)/c).normalize().applyQuaternion(b),z.push(t+P.x,i+P.y,r+P.z,h.x,h.y,h.z,...v,l);for(const o of e.index.array)$.push(n+o)}function y(...e){m(C,...e)}function F(...e){m(D,...e)}function g(e,t,i,r,a=0,u=ee){const c=new T(...e).lerp(new T(...t),.5),v=new T(...t).sub(new T(...e));m(u,...c.toArray(),i,v.length(),i,r,a,new ie().setFromUnitVectors(Y,v.normalize()))}function M(e,t,i,r,a,u){N.push(e,t,i,0,r*.5,a*.5,u*.5,0)}let J=8129;const f=()=>((J=Math.imul(J,1664525)+1013904223|0)>>>0)/4294967296;function j(e,t,i,r,a,u=!1){const c=[.038+.043*f(),.064+.051*f(),.127+.066*f()];y(e,r*.5,t,i,r,a,c,u?4:3),M(e,r*.5,t,i,r,a);for(let l=0;l<=4;l++)y(e+i*(l/4-.5),r*.5,t+a*.5,.19,r+.4,.4,O);const v=2+Math.floor(f()*5);for(let l=0;l<v;l++){const b=r*(.21+.7*l/v);y(e,b,t,i+.42,.44,a+.45,H),(l===v-1||l===1)&&y(e,b+.13,t,i+.44,.055,a+.48,l===1?V:Q,2)}for(let l=0;l<3;l++)y(e,r+.75+l*1.35,t,i*(.94-.19*l),1.51,a*(.94-.17*l),c,l===1?3:0);g([e,r,t],[e,r+7,t],.105,O),F(e,r+7,t,.28,.32,.28,Q,2)}j(9,-33,10.8,26,8,!0),j(-4,-43,11,19,9),j(-14,-33,6,23,9);for(const e of[-1,1]){for(let t=0;t<8;t++)j(e*(16+5*f()),22-t*9,7+f()*4,10+f()*28,8);for(let t=0;t<9;t++)j(e*(27+16*f()),24-t*10,9+f()*5,20+f()*50,9);for(let t=0;t<5;t++)j(e*(6+t*10),-58-12*f(),9,30+f()*28,10);j(6*e,34,11,21+f()*17,10)}function E(e,t,i,r,a){let u;for(let c=0;c<=r;c++){const v=c/r,l=e.map((s,p)=>s*(1-v)+t[p]*v);l[1]-=4*i*v*(1-v),u&&g(u,l,.022,H),u=l;const[b,x,S]=l,n=a&&c%3===1,o=n?.29:.092;if(m(ee,b,x-o*.5,S,.036,o,.036,O),n){m(G,b,x-o-.21,S,.32,.46,.32,c%2?Q:_,6);for(const s of[-.24,.24])m(G,b,x-o-.21+s,S,.34,.055,.34,Z);g([b,x-o-.42,S],[b,x-o-.69,S],.033,Q)}else F(b,x-o-.06,S,.112,.16,.112,c%8===0?V:_,2)}}for(const e of[-1,1]){for(const t of[-12,-3,5]){const i=6.7*e;g([i,0,t],[i,5.8,t],.112,O),M(i,2.9,t,.13,5.8,.13),m(G,i,5.68,t,.24,.31,.24,R)}E([6.7*e,5.5,5],[6.7*e,5,-3],.69,13,!0),E([6.7*e,5,-3],[6.7*e,5.4,-12],.75,14,!0),E([3.8*e,5.28,6],[7.1*e,3.82,-2],.52,14,!1)}E([-11,7.2,-12],[11,7.5,-12],1.65,30,!0),E([-12,9.8,-17],[12,8.1,-17],2,44,!1),E([-8,7.7,1.1],[8,6.8,1.1],1.26,27,!1);const W=e=>[e,7.6+.073*e,-18+.52*e];for(let e=0;e<=25;e++){const t=-27+e*2.2,[i,r,a]=W(t),u=c=>[i-.52*Math.cos(c)*1.13,r+1.27*Math.sin(c),a+Math.cos(c)*1.13];for(let c=0;c<20;c++)g(u(c*Math.PI/10),u((c+1)*Math.PI/10),.088,O);e%5===0&&g([t,0,a],[t,r-1,a],.45,O)}for(const e of[-1.24,1.24,-1.07]){const t=i=>W(i).map((r,a)=>a===1?r+e:r);g(t(-27),t(28),e===-1.24?.32:.067,e===-1.07?V:O,e===-1.07?2:0)}const L=W(0);F(...L,5.3,1.48,1.46,[.36,.48,.61],7,A(-.48)),F(L[0],L[1]+.14,L[2],4.84,.8,1.56,[1.55,.7,.17],8,A(-.48));const X=[];for(const e of[-1,1])for(let t=0;t<6;t++)X.push({x:e*6.9,z:4.18-t*3.06,ry:-e*Math.PI/2,s:f(),colour:[2,0,1,3,2,4][t],kind:["bowls","lamps","crates","jars","bowls","lamps"][t]});for(let e=0;e<5;e++)X.push({x:(e-2)*3,z:-14.4,ry:0,s:f(),colour:e,kind:"lamps"});const q=ve({stalls:X});for(const[e,t,i]of[["boxes",C,0],["strips",C,2],["cylinders",G,5],["lamps",D,2],["lanterns",G,6]])for(const r of q[e]){const a=e==="lamps",u=a?_:r.tint;m(t,r.x,r.y+(e==="cylinders"?r.sy/2:0),r.z,r.sx,r.sy,r.sz,u,i,A(r.ry)),e==="boxes"&&r.sy===1&&M(r.x,r.y,r.z,r.ry?r.sz:r.sx,r.sy,r.ry?r.sx:r.sz)}for(const e of q.awnings){const t=A(e.ry,e.rx);m(C,e.x,e.y,e.z,e.sx,.042,e.sz,e.tint,1,t);const i=new T(0,-.066,e.sz/2).applyQuaternion(t);F(e.x+i.x,e.y+i.y,e.z+i.z,e.sx*1.05,.29,.05,e.tint,1,A(e.ry))}for(const e of X){const t=A(e.ry),i=(r,a,u)=>new T(r,a,u).applyQuaternion(t).add(new T(e.x,0,e.z)).toArray();y(...i(0,1.86,.8),1.11,.26,.042,Z,0,t);for(let r=0;r<7;r++)y(...i(r*.13-.39,1.86,.832),.07,.064+.09*f(),.018,R,2,t);for(let r=0;r<12;r++)y(...i((r-5.5)*.199,.47,.556),.174,.8,.025,[.41,.124+.06*f(),.051],0,t);if(e.kind==="crates")for(let r=0;r<30;r++)F(...i((f()-.5)*2,1.32+f()*.11,f()*.6-.3),.18,.16,.18,r%2?[.88,.36,.02]:[.64,.07,.02])}const I=[];for(const[e,t]of[[-4.14,.55],[4.1,-.62],[-4.9,-4.2],[4.85,3.5]])m(G,e,.56,t,.24,1.12,.24,O),m(G,e,.085,t,.73,.17,.73,H),m(G,e,1.11,t,.79,.14,.79,Z),m(G,e,1.33,t,.26,.28,.26,_,6),F(e,1.5,t,.28,.09,.28,R),M(e,.58,t,.62,1.16,.62),I.push(e,t,.56,.56);for(const e of[-1,1])F(e*.069,.035,0,.163,.105,.012,[3.9,1.69,.27],9,new ie().setFromAxisAngle(new T(0,0,1),e*.61)),F(e*.049,-.025,0,.108,.065,.009,[2.4,.46,.13],9),F(e*.096,.059,.008,.037,.036,.01,[.62,.073,.04],9),g([0,.044,0],[e*.03,.095,.02],.004,_,9);return F(0,0,.006,.026,.13,.026,[3.7,2.54,.39],9),{contacts:I,vertices:new Float32Array(z),indices:new Uint32Array($),solids:new Float32Array(N)}}const we=he+`
// Materials authored in display RGB with headroom. Preserve falloff before bloom.
@group(0) @binding(6) var<uniform> moth:vec4f;
@group(0) @binding(7) var<storage,read> shadows:array<vec4f>;
struct Vary {
 @builtin(position) clip:vec4f,
 @location(0) p:vec3f,
 @location(1) n:vec3f,
 @location(2) @interpolate(flat) ink:vec4f
}
@vertex fn setVS(@location(0) a:vec3f,@location(1) n:vec3f,@location(2) ink:vec4f)->Vary {
 var p=a;
 let kind=i32(ink.a);
 if(kind==9){
   let wing=.63+.61*sin(17.*F.eye.w);
   let turn=.47+.36*sin(F.eye.w*2.);
   let x=a.x*cos(wing);
   let z=a.z+abs(a.x)*sin(wing);
   p=moth.xyz+vec3f(x*cos(turn)+z*sin(turn),a.y,z*cos(turn)-x*sin(turn));
 }
 if(kind==7||kind==8){
   let x=fract(F.eye.w*.057+.38)*54.-27.;
   p+=x*vec3f(1.,.073,.52);
 }
 return Vary(project(p-F.eye.xyz),p,n,ink);
}
fn heart(x:i32,y:i32)->bool{
 let u=abs(x);
 return (y==4&&u>=2&&u<=3)||(y==3&&u>=1&&u<=4)||(y<=2&&y>=-6&&u<=min(5,6+y));
}
fn mist(c:vec3f,p:vec3f)->vec3f{
 let v=p-F.eye.xyz;
 let orange=pow(sat(.5+.5*dot(normalize(v),vec3f(-.72,.03,-.69))),5.);
 let dust=mix(vec3f(.16,.343,.503),vec3f(.62,.34,.23),orange);
 return mix(c,dust,(1.-exp(-.034*max(0.,length(v)-6.)))*.87);
}
@fragment fn setFS(s:Vary)->@location(0) vec4f{
 let p=s.p;
 let n=normalize(s.n);
 let kind=i32(s.ink.a);
 let ambient=.62+.23*n.y;
 let facing=sat(dot(n,normalize(vec3f(-.5,.46,.35))));
 let shine=pow(sat(dot(reflect(normalize(p-F.eye.xyz),n),F.sun.xyz)),12.);
 let nearLamp=exp(-abs(abs(p.x)-6.)*.88)*(.66+.34*cos((p.z-1.12)*2.05));
 let light=vec3f(.57,.69,.9)*ambient+vec3f(1.,.53,.18)*(facing*.46+nearLamp*1.38);
 var c=s.ink.rgb*light+vec3f(.11,.26,.37)*shine;
 if(kind==1){
  c=s.ink.rgb*(.79+.14*cos(p.x*32.+p.z*32.))*vec3f(1.,.78,.61);
 }else if(kind==2||kind==8||kind==9){c=s.ink.rgb;}
 else if(kind==6){
   c=s.ink.rgb*(.98+.19*cos(p.y*94.))*(.9+.24*max(0.,n.y));
 }else if(kind==5||kind==7){
   c+=vec3f(.074,.18,.26)+shine*vec3f(.58,.39,.214);
 }else if(kind==3||kind==4){
  let pt=vec2f(select(p.z,p.x,abs(n.z)>.5)-9.,p.y-15.);
  let cell=pt*vec2f(1.31,1.09)+.5;
  let id=vec2i(floor(cell));
  let r=abs(fract(cell)-.5);
  let pane=1.-smoothstep(.326,.381,max(r.x,r.y));
  let h=h3(vec3i(id,i32(round(dot(n,p)*5.))));
  let lit=rand(h);
  let section=rand(h3(vec3i(vec2i(floor(cell/vec2f(4.,6.))),16)));
  let tone=mix(vec3f(1.58,.793,.26),vec3f(.145,.796,1.15),step(.53,section));
  let colour=mix(tone,vec3f(1.,.13,.46),step(.86,section));
  c+=vec3f(.018,.031,.055)*(.5+.5*sin(p.y*6.85));
  c+=pane*select(.022,.31+.49*rand(h+3u),lit>.87-.12*section)*colour;
  if(kind==4&&abs(n.z)>.5&&abs(id.y)<8){
    c=s.ink.rgb*.55;
    if(heart(id.x,id.y)){c+=vec3f(2.4,.46,.93)*(.41+.9*pane)*(.9+.09*sin(F.eye.w*1.6));}
  }
 }
 if(kind==0){c*=.85+.31*noise3(p*vec3f(13.,.6,13.));}
 return vec4f(mist(c,p),1.);
}

@fragment fn vault(s:Canvas)->@location(0) vec4f{
 let ray=view(s.uv);
 let a=sat(ray.y);
 let dusk=pow(sat(.5+.5*dot(ray,vec3f(-.66,0.,-.74))),5.);
 let low=mix(vec3f(.27,.418,.548),vec3f(1.,.482,.163),dusk);
 let blue=mix(vec3f(.047,.153,.275),vec3f(.018,.036,.115),a);
 var sky=mix(low,blue,smoothstep(.02,.51,a));
 let nebula=clouds(ray*vec3f(3.,18.,3.)/(.5+a));
 sky+=vec3f(.52,.227,.147)*(.22+dusk)*(nebula-.28);
 sky+=pow(rand(h3(vec3i(ray*480.))),560.)*smoothstep(.15,.59,a);
 sky=saturn(ray,sky,.32);
 return vec4f(sky,1.);
}

@group(0) @binding(1) var picture:texture_2d<f32>;
@group(0) @binding(2) var mirror:texture_2d<f32>;
@group(0) @binding(3) var depth:texture_depth_2d;
@group(0) @binding(4) var linearFilter:sampler;
@group(0) @binding(5) var blur:texture_2d<f32>;
fn occlusion(p:vec2f)->f32{
 var o=1.;
 for(var i=0u;i<arrayLength(&shadows);i++){
   let v=(p-shadows[i].xy)/shadows[i].zw;
   o*=1.-.88*exp(-dot(v,v));
 }
 return o;
}
fn paving(x:vec2f,uv:vec2f,rd:vec3f)->vec3f{
 let p=vec3f(x.x,0.,x.y);
 let slab=x/vec2f(2.3,1.64)+vec2f(floor(x.y/1.64)*.5,0.);
 let grid=abs(fract(slab)-.5);
 let edge=max(grid.x,grid.y);
 let joint=smoothstep(.49,.498,edge);
 let coarse=noise3(p*.49);
 let fine=noise3(p*18.);
 let frost=noise3(p*76.);
 let wet=smoothstep(.33,.76,.75*coarse+.25*noise3(p*2.4)+.16*(fine-.5));
 let rough=1.-wet;
 let offset=vec2f(frost-.5,fine-.5)*(.003+.022*rough+.015*joint);
 let refl=textureSampleLevel(mirror,linearFilter,uv+offset,0.).rgb;
 let strip=exp(-pow(abs(abs(x.x)-5.7),2.)*.24);
 let a=vec3f(.15,.221,.298)*(.72+.38*coarse)+strip*vec3f(.52,.208,.069)*(.68+.22*cos(x.y*2.06));
 let seam=(smoothstep(.48,.492,edge)-joint);
 let shade=occlusion(x);
 let spec=.21+.51*wet+.21*pow(1.-abs(rd.y),4.);
 let snow=smoothstep(.74,1.,frost*.5+fine*.36+coarse*.38-.13*wet);
 var c=mix(a,refl,spec)*(.78+.32*fine+.08*frost);
 c+=vec3f(.22,.28,.34)*snow+.092*seam;
 c*=shade*(1.-.5*joint);
 return mist(c,p);
}
// A reduced image carries the luminance of the lamps across the silhouette.
@fragment fn sparks(s:Canvas)->@location(0) vec4f{
 let uv=s.uv*vec2f(.5,-.5)+.5;
 let dx=1./vec2f(textureDimensions(picture));
 var c=vec3f(0.);
 for(var x=-1;x<=1;x++){
  for(var y=-1;y<=1;y++){
    let a=textureSampleLevel(picture,linearFilter,uv+vec2f(f32(x),f32(y))*dx*1.5,0.).rgb;
    c+=a*smoothstep(.72,1.38,max(a.x,max(a.y,a.z)));
  }
 }
 return vec4f(c/9.,1.);
}
fn glow(uv:vec2f,axis:vec2f)->vec3f{
 var sum=vec3f(0.);
 var weight=0.;
 for(var i=-8;i<=8;i++){
   let k=f32(i);
   let w=exp(-k*k*.0625);
   sum+=textureSampleLevel(blur,linearFilter,uv+k*axis,0.).rgb*w;
   weight+=w;
 }
 return sum/weight;
}
@fragment fn streak(s:Canvas)->@location(0) vec4f{
 return vec4f(glow(s.uv*vec2f(.5,-.5)+.5,vec2f(1./f32(textureDimensions(blur).x),0.)),1.);
}
@fragment fn finish(s:Canvas)->@location(0) vec4f{
 let d=view(s.uv);
 let uv=s.uv*vec2f(.5,-.5)+.5;
 let t=textureLoad(depth,vec2i(s.pos.xy),0);
 let beyond=.018/max(t*dot(d,F.fw.xyz),.00000001);
 let floorDist=F.eye.y/max(.000001,-d.y);
 let ground=d.y<0.&&floorDist<beyond;
 var c=textureSampleLevel(picture,linearFilter,uv,0.).rgb;
 if(ground){c=paving(F.eye.xz+floorDist*d.xz,uv,d);}
 let bloom=glow(uv,vec2f(0.,1./f32(textureDimensions(blur).y)));
 c+=bloom*select(.95,.19,ground);
 // Flakes cross the view in world space. Seed each sheet by depth.
 for(var j=0;j<4;j++){
   let dist=2.4+4.55*f32(j);
   if(dist>min(floorDist,beyond)){break;}
   let v=d*dist+F.eye.xyz;
   let speed=.27+.11*f32(j);
   let q=v.xy*vec2f(.84,.78)+vec2f(.12*F.eye.w+.16*sin(F.eye.w*.94+v.y),F.eye.w*speed)+v.z*.24;
   let h=h3(vec3i(vec2i(floor(q)),j));
   let f=fract(q)-.14-.72*vec2f(rand(h),rand(h+1u));
   let lum=pow(rand(h+2u),3.);
   c+=vec3f(.75,.89,1.)*lum*(1.-smoothstep(.002,.007+.008*lum,length(f)))*.91;
 }
 let grain=rand(h3(vec3i(vec2i(s.pos.xy),99)))-.5;
 let shoulder=max(c-vec3f(.74),vec3f(0.));
 c=min(vec3f(.74),c)+.26*(1.-exp(-shoulder*3.8));
 c*=1.02-.125*dot(s.uv,s.uv);
 return vec4f(c+.014*grain,1.);
}
`,ke=ge+`
struct Record {values:array<vec4f,4>,gap:atomic<u32>,ray:atomic<u32>,blocked:atomic<u32>}
struct Bounds {centre:vec4f,extent:vec4f}
@group(0) @binding(1) var<storage,read> solids:array<Bounds>;
@group(0) @binding(2) var<storage,read_write> result:Record;
fn boxGap(d:vec3f,e:vec3f)->f32{
 let a=abs(d)-e;
 return length(max(a,vec3f(0.)))+min(max(a.x,max(a.y,a.z)),0.);
}
fn hit(p:vec3f,d:vec3f,e:vec3f)->vec2f{
 let inv=1./select(vec3f(1.e-10),d,abs(d)>vec3f(1.e-10));
 let a=(-e-p)*inv;let b=(e-p)*inv;
 let low=min(a,b);let high=max(a,b);
 return vec2f(max(low.x,max(low.y,low.z)),min(high.x,min(high.y,high.z)));
}
@compute @workgroup_size(32)
fn check(@builtin(global_invocation_id) id:vec3u){
 if(id.x>=arrayLength(&solids)){return;}
 let b=solids[id.x];
 let v=F.eye.xyz-b.centre.xyz;
 let e=b.extent.xyz;
 let gap=boxGap(v,e);
 atomicMin(&result.gap,(u32(clamp(20.+gap,0.,1000.)*10000.)<<4u)|14u);
 let prior=F.previous.xyz-b.centre.xyz;
 let seg=hit(prior,v-prior,e+.06);
 if(seg.x<1. && seg.y>0. && seg.x<seg.y && (seg.x>0. || gap<boxGap(prior,e)-.0001)){atomicOr(&result.blocked,8u);}
 let ray=hit(v,F.fw.xyz,e);
 if(ray.x>=0. && ray.x<=ray.y){atomicMin(&result.ray,(u32(min(ray.x,20000.)*1000.)<<4u)|14u);}
}
`;async function ot({device:z,format:$,measurement:N,uniform:C,make:D,write:G,anaURL:ee}){const Y="rgba16float",P=be(),h=GPUBufferUsage;function R(n,o,s){const p=D(n,o.byteLength,s|h.COPY_DST);return G(p,o),p}const Z=R("Orchid Walk",P.vertices,h.VERTEX),H=R("Orchid indices",P.indices,h.INDEX),O=R("Orchid obstacles",P.solids,h.STORAGE),V=D("Mirror frame",192,h.UNIFORM|h.COPY_DST),_=z.createSampler({minFilter:"linear",magFilter:"linear"}),Q=pe(z,Y,N),A=z.createShaderModule({code:we,label:"Orchid Walk · Lanterns"}),m=z.createShaderModule({code:ke,label:"Orchid Walk · Ranges"});for(const n of[A,m]){const o=(await n.getCompilationInfo()).messages.filter(s=>s.type==="error");if(o.length)throw Error("Orchid Walk "+o[0].lineNum+" "+o[0].message)}const y=(n,o)=>z.createBindGroup({layout:n.getBindGroupLayout(0),entries:o.flatMap((s,p)=>s?[{binding:p,resource:s instanceof GPUBuffer?{buffer:s}:s}]:[])}),F={arrayStride:40,attributes:["float32x3","float32x3","float32x4"].map((n,o)=>({format:n,shaderLocation:o,offset:o*12}))};function g(n,o=!1,s=!1){return z.createRenderPipelineAsync({layout:"auto",label:n,vertex:{module:A,entryPoint:s?"setVS":"screen",buffers:s?[F]:[]},fragment:{module:A,entryPoint:n,targets:[{format:n==="finish"?$:Y}]},...o?{depthStencil:{format:"depth32float",depthCompare:s?"greater":"always",depthWriteEnabled:s}}:{}})}const[M,J,f,j,E,W,L]=await Promise.all([Q,g("vault",!0),g("setFS",!0,!0),g("sparks"),g("streak"),g("finish"),z.createComputePipelineAsync({layout:"auto",compute:{module:m,entryPoint:"check"}})]),X=y(L,[C,O,N]),q=D("Lamp moth",16,h.UNIFORM|h.COPY_DST),I=await ue({url:ee,device:z,hdr:Y,asset:R,make:D,bind:y,frames:[C,V],flame:q,measurement:N,sweep:M.sweep}),e=R("Contact shade",new Float32Array([...M.contacts,...P.contacts,ae[0],ae[2],.42,.48]),h.STORAGE),t=[C,V].map(n=>[y(J,[n]),y(f,[n,null,null,null,null,null,q])]),i=GPUTextureUsage;let r="",a,u,c=[],v=[];function l(n,o,s=!1,p=!1){const w=z.createTexture({size:[n,o],format:s?"depth32float":Y,usage:i.TEXTURE_BINDING|i.RENDER_ATTACHMENT|(s?p?i.COPY_DST:i.COPY_SRC:0)});return v.push(w),{tex:w,view:w.createView()}}function b(n,o){r!==n+":"+o&&(r=n+":"+o,v.forEach(s=>s.destroy()),v=[],a=[1,.375].map(s=>{const p=Math.ceil(n*s),w=Math.ceil(o*s);return{w:p,h:w,c:l(p,w),z:l(p,w,!0),occluder:l(p,w,!0,!0)}}),c=[0,1].map(()=>l(Math.ceil(n/4),Math.ceil(o/4))),u=[y(j,[null,a[0].c.view,null,null,_]),y(E,[null,null,null,null,_,c[0].view]),y(W,[C,a[0].c.view,a[1].c.view,a[0].z.view,_,c[1].view,null,e])])}function x(n,o,s,p="clear"){return n.beginRenderPass({colorAttachments:[{view:o,loadOp:p,storeOp:"store",clearValue:[0,0,0,1]}],...s?{depthStencilAttachment:{view:s.view,depthClearValue:0,depthLoadOp:p,depthStoreOp:"store"}}:{}})}const S=(n,o,s)=>{n.setPipeline(o),n.setBindGroup(0,s),n.draw(3)};return{summary:{actors:M.actors.length+1,anaTriangles:I.triangles,regions:M.actors.reduce((n,o)=>n+o.program.visibleGroups.length,0),primitives:M.actors.flatMap(n=>n.program.visibleGroups).reduce((n,o)=>n+o.shapes.length,0),obstacles:P.solids.length/8},sense(n,o,s,p,w,K,re){o.setPipeline(L),o.setBindGroup(0,X),o.dispatchWorkgroups(Math.ceil(P.solids.length/256)),G(q,new Float32Array([...de(s.time||0).toArray(),1])),M.beginSweep(),I.sense(o),M.update(n,o,s,p,s.time||0,w,K,re)},render(n,o,s,p,w,K,re){b(w,K),I.light(n);for(let k=0;k<2;k++){const d=a[k],U=([se,ce,fe])=>[se,-ce,fe],oe=k?{eye:U(s.eye),fw:U(s.fw),rt:U(s.rt),up:U(s.up),time:s.time}:s;k&&re(oe,oe.eye,w,K,0,!1,V);const B=x(n,d.c.view,d.z);S(B,J,t[k][0]),B.setPipeline(f),B.setBindGroup(0,t[k][1]),B.setVertexBuffer(0,Z),B.setIndexBuffer(H,"uint32"),B.drawIndexed(P.indices.length),I.render(B,k),B.end(),n.copyTextureToTexture({texture:d.z.tex},{texture:d.occluder.tex},[d.w,d.h]);const ne=x(n,d.c.view,d.z,"load");let te=0;if(k&&s.up[1]>.001){const se=(s.fw[1]-Math.abs(s.rt[1])*p*w/K)/(2*p*s.up[1]);te=Math.min(d.h,Math.max(0,Math.floor((.5+se-.04)*d.h)-2))}te<d.h&&(ne.setScissorRect(0,te,d.w,d.h-te),M.render(ne,k,oe,p,d.w,d.h,d.occluder.view)),ne.end()}for(const[k,d]of[j,E,W].entries()){const U=x(n,k<2?c[k].view:o);S(U,d,u[k]),U.end()}return a[0].z.tex}}}export{ot as nightMarket};
