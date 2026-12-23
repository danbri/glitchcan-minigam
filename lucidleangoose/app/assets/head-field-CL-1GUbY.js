import{A as K}from"./ana-C1ifvkOU.js";import{l as Q}from"./layer-rig-N7GNJRIE.js";import{p as Z}from"./planet-light-B7o2ak0a.js";import"./index-2vR3RaNi.js";import"./drive-D3XoiAAP.js";const ee=8,y=ee+1;function te(r){const s=r.reduce((l,m)=>l+m.kept.length,0),o=Math.min(200,Math.max(1,Math.ceil(Math.cbrt(s)))),n=[o*y,o*y,Math.max(1,Math.ceil(s/o/o))*y],i=new Int8Array(n[0]*n[1]*n[2]),c=[];let u=0;for(const l of r){c.push(u);for(const m of l.kept){const f=[u%o,Math.floor(u/o)%o,Math.floor(u/o/o)].map(t=>t*y);u++;for(let t=0;t<y;t++)for(let b=0;b<y;b++)i.set(m.subarray(y*(b+y*t),y*(b+y*t)+y),f[0]+n[0]*(f[1]+b+n[1]*(f[2]+t)))}}return{data:i,size:n,row:o,first:c,bricks:s}}const re=(r,s,o,n)=>`
struct Bricks{ lo:vec4f, size:vec4u, more:vec4f }
@group(${r}) @binding(${s}) var brickAtlas:texture_3d<f32>;
@group(${r}) @binding(${o}) var brickLinear:sampler;
@group(${r}) @binding(${n}) var<storage,read> brickMap:array<u32>;
fn brickId(b:Bricks,c:vec3u)->u32{ let i=b.size.w+c.x+b.size.x*(c.y+b.size.y*c.z); return (brickMap[i>>1u]>>(16u*(i&1u)))&65535u; }
fn bricksAt(b:Bricks,p:vec3f)->f32{
 let g=(p-b.lo.xyz)/b.lo.w; let c=vec3u(clamp(floor(g/8.),vec3f(0.),vec3f(b.size.xyz)-1.)); let id=brickId(b,c);
 if(id<2u){return select(b.more.x,-b.more.x,id==1u);}
 let n=id-2u+u32(b.more.y); let r=u32(b.more.z); let o=vec3f(vec3u(n%r,(n/r)%r,n/(r*r)))*9.;
 return b.more.x*textureSampleLevel(brickAtlas,brickLinear,(o+.5+clamp(g-8.*vec3f(c),vec3f(0.),vec3f(8.)))/vec3f(textureDimensions(brickAtlas)),0.).x; }
fn bricksWay(b:Bricks,p:vec3f,e:f32)->vec3f{ let x=vec2f(e,0.);
 return vec3f(bricksAt(b,p+x.xyy)-bricksAt(b,p-x.xyy),bricksAt(b,p+x.yxy)-bricksAt(b,p-x.yxy),bricksAt(b,p+x.yyx)-bricksAt(b,p-x.yyx)); }
`,ae={Uint16Array,Int8Array,Float32Array};async function ie(r){const s=await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),o=new DataView(s);if(o.getUint32(0)!==1279742769)throw Error("Not a distance file");const n=o.getUint32(4,!0),i=JSON.parse(new TextDecoder().decode(new Uint8Array(s,8,n))),c={};for(const[u,[l,m,f]]of Object.entries(i.arrays))c[u]=new ae[f](s,8+n+l,m);return i.bodies.forEach((u,l)=>{u.map=c["map"+l],u.kept=Array.from({length:u.count},(m,f)=>c["bricks"+l].subarray(729*f,729*f+729))}),{...i,a:c}}const N=re(2,0,1,2)+`
struct Cut{ plane:vec4f, more:vec4f } // plane: the side with dot(n,p)>w is taken away. more: on, steps shown, part of a pixel
@group(2) @binding(3) var<uniform> cut:Cut;
@group(2) @binding(4) var<storage,read> bodies:array<Bricks>;
fn gone(p:vec3f)->bool{ return cut.more.x>.5&&dot(cut.plane.xyz,p)>cut.plane.w; }
fn heat(n:f32)->vec4f{ let x=n/24.; return vec4f(x,1.-abs(2.*x-1.),1.-x,1.); }
`,oe=r=>`
struct Corner{ id:u32, base:u32, out:f32, into:f32 }
@group(2) @binding(5) var<storage,read> cage:array<Corner>;
@group(2) @binding(6) var<storage,read> still:array<vec4f>;  // for each point of the cage: rest place, rest normal
@group(2) @binding(7) var<storage,read> now:array<f32>;      // the moved points of the face
@group(2) @binding(8) var<storage,read> nowWay:array<f32>;
@group(2) @binding(9) var<storage,read> fixed:array<f32>;    // 12 numbers: uv, kind, soft, more
fn three(i:u32)->vec3f{ return vec3f(now[3u*i],now[3u*i+1u],now[3u*i+2u]); }
fn threeWay(i:u32)->vec3f{ return vec3f(nowWay[3u*i],nowWay[3u*i+1u],nowWay[3u*i+2u]); }
fn kindOf(i:u32)->vec4f{ let o=12u*i+2u; return vec4f(fixed[o],fixed[o+1u],fixed[o+2u],fixed[o+3u]); }
fn softOf(i:u32)->vec4f{ let o=12u*i+6u; return vec4f(fixed[o],fixed[o+1u],fixed[o+2u],fixed[o+3u]); }
// Corner of a prism: 0 to 2 inside, 3 to 5 outside. The three tetrahedra use the corners in the order of the point numbers, so neighbours fit.
fn cornerOf(tet:u32,k:u32)->vec2u{
 let T=array<u32,12>(0u,1u,2u,5u, 0u,1u,4u,5u, 0u,3u,4u,5u); let p=tet/3u; let v=T[4u*(tet%3u)+k]; let a=cage[3u*p].base; let b=cage[3u*p+1u].base; let c=cage[3u*p+2u].base;
 var lo=0u; var hi=0u; if(b<a){lo=1u;} if(c<min(a,b)){lo=2u;} if(b>a){hi=1u;} if(c>max(a,b)){hi=2u;} let order=vec3u(lo,3u-lo-hi,hi); return vec2u(3u*p+order[v%3u],v/3u); }
fn restOf(q:vec2u)->vec3f{ let c=cage[q.x]; return still[2u*q.x].xyz+still[2u*q.x+1u].xyz*select(-c.into,c.out,q.y==1u); }
struct Tet{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) bary:vec4f, @location(2) @interpolate(flat) tet:u32, @location(3) @interpolate(flat) g1:vec3f, @location(4) @interpolate(flat) g2:vec3f, @location(5) @interpolate(flat) g3:vec3f, @location(6) @interpolate(flat) cap:u32 }
@vertex fn shellVertex(@builtin(vertex_index) i:u32)->Tet{
 let tet=i/12u; let f=(i%12u)/3u; var w=array<vec3f,4>(); for(var k=0u;k<4u;k++){ let q=cornerOf(tet,k); let c=cage[q.x]; w[k]=facePlace(three(c.id)+threeWay(c.id)*select(-c.into,c.out,q.y==1u),kindOf(c.id),softOf(c.id))-F.eye.xyz; }
 let a=w[1]-w[0]; let b=w[2]-w[0]; let c=w[3]-w[0]; let det=dot(a,cross(b,c));
 // the face that is opposite to corner f, turned so that its front looks outward
 let FACES=array<u32,12>(1u,2u,3u, 0u,3u,2u, 0u,1u,3u, 0u,2u,1u); var n=i%3u; if(det<0.&&n>0u){n=3u-n;} let k=FACES[3u*f+n];
 var bary=vec4f(0.); bary[k]=1.; var o:Tet; o.pos=select(project(w[k]),vec4f(0.),abs(det)<1e-15); o.p=w[k]; o.bary=bary; o.tet=tet; let e=1./select(det,1.,det==0.); o.g1=cross(b,c)*e; o.g2=cross(c,a)*e; o.g3=cross(a,b)*e; o.cap=select(0u,1u,tet%3u==2u&&f==0u); return o; }
struct Seen{ @location(0) colour:vec4f, @builtin(frag_depth) depth:f32 }
@fragment fn shellFragment(i:Tet)->Seen{
 let B=bodies[0]; let ray=normalize(i.p); let d3=vec3f(dot(i.g1,ray),dot(i.g2,ray),dot(i.g3,ray)); let db=vec4f(-d3.x-d3.y-d3.z,d3); let b0=i.bary;
 var q:array<vec2u,4>; var r=mat4x3f(); for(var k=0u;k<4u;k++){ q[k]=cornerOf(i.tet,k); r[k]=restOf(q[k]); }
 let p0=r*b0; let dp=r*db; let fast=max(length(dp),1e-3); var end=1e9; for(var k=0u;k<4u;k++){ if(db[k]<-1e-6){ end=min(end,-b0[k]/db[k]); } }
 var t=0.; var hit=false; var steps=0.; var d=bricksAt(B,p0);
 if(d<=0.){ hit=i.cap==1u||d>-.00006; } else { for(var s=0u;s<24u;s++){ steps+=1.; t+=max(d,.00002)/fast; if(t>end+.001/fast){break;} d=bricksAt(B,p0+dp*t); if(d<.00003){ hit=t<=end+.00001/fast; break; } } }
 let b=b0+db*t; let rest=p0+dp*t; let p=i.p+ray*t;
 let g=bricksWay(B,rest,.0009); let gw=g*r; let n=normalize(i.g1*(gw.y-gw.x)+i.g2*(gw.z-gw.x)+i.g3*(gw.w-gw.x)+ray*1e-9);
 // the values of the skin at this place, from the three corners of the cage triangle
 var f:Face; var place=vec3f(0.); var way=vec3f(0.); f.uv=vec2f(0.); f.kind=vec4f(0.); f.soft=vec4f(0.); f.more=vec2f(0.); f.fold=vec2f(0.);
 for(var k=0u;k<4u;k++){ let id=cage[q[k].x].id; let w=b[k]; let o=12u*id; f.uv+=w*vec2f(fixed[o],fixed[o+1u]); f.kind+=w*kindOf(id); f.soft+=w*softOf(id); f.more+=w*vec2f(fixed[o+10u],fixed[o+11u]); place+=w*three(id); way+=w*threeWay(id); f.fold+=w*vec2f(fold[2u*id],fold[2u*id+1u]); }
 f.pos=i.pos; f.p=p; f.n=n; f.rest=place; f.under=place+.010*normalize(way+vec3f(1e-9)); var c=faceShade(f,true).c; c=select(c,heat(steps),cut.more.y>.5); let z=project(p);
 if(!hit||gone(p+F.eye.xyz)){discard;}
 return Seen(c,clamp(z.z/z.w,0.,1.)); }
`,ne=`
struct Piece{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
struct Rows{ a:vec4f, b:vec4f, c:vec4f }
@group(2) @binding(5) var<storage,read> pieces:array<Rows>;
@vertex fn boneVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Piece{
 let B=bodies[id]; let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i];
 let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.,1.); let m=pieces[id]; let w=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q))-F.eye.xyz; return Piece(project(w),w,id); }
struct Seen{ @location(0) colour:vec4f, @builtin(frag_depth) depth:f32 }
fn grain(x:vec3f)->f32{ let i=floor(x); let f=fract(x); let u=f*f*(3.-2.*f); var s=0.; for(var k=0u;k<8u;k++){ let o=vec3f(f32(k&1u),f32((k>>1u)&1u),f32(k>>2u)); let q=fract((i+o)*.3183099+.1)*17.; let w=mix(1.-u,u,o); s+=w.x*w.y*w.z*fract(q.x*q.y*q.z*(q.x+q.y+q.z)); } return s; }
@fragment fn boneFragment(i:Piece)->Seen{
 let B=bodies[i.id]; let m=pieces[i.id]; let ray=normalize(i.p); let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let k2=dot(m.a.xyz,m.a.xyz); let off=vec3f(m.a.w,m.b.w,m.c.w);
 let o=R*(F.eye.xyz-off)/k2; let d=R*ray/k2; let hi=B.lo.xyz+vec3f(B.size.xyz)*B.lo.w*8.; let s=select(d,vec3f(1e-9),abs(d)<vec3f(1e-9)); let t0=(B.lo.xyz-o)/s; let t1=(hi-o)/s; let a=min(t0,t1); let e=max(t0,t1);
 var t=max(max(a.x,max(a.y,a.z)),0.)+1e-5; let end=min(e.x,min(e.y,e.z)); var flat=false;
 if(cut.more.x>.5){ let side=dot(cut.plane.xyz,F.eye.xyz)-cut.plane.w; let run=dot(cut.plane.xyz,ray); if(side>0.){ if(run<0.){ let x=-side/run; if(x>t){ t=x; flat=true; } } else { t=1e9; } } }
 var hit=false; let cell=B.lo.w*8.; var steps=0.;
 for(var n=0u;n<160u;n++){ if(t>end){break;} steps+=1.; let p=o+d*t; let c=vec3u(clamp(floor((p-B.lo.xyz)/cell),vec3f(0.),vec3f(B.size.xyz)-1.)); let id=brickId(B,c);
  if(id==1u){ hit=true; break; }
  if(id==0u){ let w=B.lo.xyz+(vec3f(c)+select(vec3f(0.),vec3f(1.),s>vec3f(0.)))*cell; let x=(w-o)/s; t=max(t,min(x.x,min(x.y,x.z)))+1e-5; flat=false; continue; }
  let v=bricksAt(B,p); if(v<.00005){ hit=true; break; } flat=false; t+=max(v*.95,.0001); }
 let rest=o+d*t; var n=normalize(bricksWay(B,rest,.0009)*R+ray*1e-9); if(flat){ n=cut.plane.xyz; } let p=ray*t;
 let ivory=vec3f(.80,.71,.55)*(.86+.14*grain(rest*500.)); let inside=vec3f(.72,.60,.44)*(.80+.30*grain(rest*900.)); let c=film(standard(select(ivory,inside,flat),n,-ray,.6,p+F.eye.xyz,i.pos.xy)); let near=p-ray*.0002; let z=project(near);
 if(!hit||gone(p+F.eye.xyz-cut.plane.xyz*.00002)){discard;}
 return Seen(select(vec4f(c,1.),heat(steps*.3),cut.more.y>.5),clamp(z.z/z.w,0.,1.)); }
// The cut through the head: distance to the skin gives the layers. The map to the rest pose is the one of the skull, so a moved jaw or cheek is not exact here.
struct Plane{ @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn cutVertex(@builtin(vertex_index) i:u32)->Plane{ let n=cut.plane.xyz; let u=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9))); let v=cross(n,u); let m=pieces[1]; let q=vec4f(.02,1.6,0.,1.); let c=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); let at=c-n*(dot(n,c)-cut.plane.w);
 let s=vec2f(f32(i&1u),f32(i>>1u))*2.-1.; let w=at+(u*s.x+v*s.y)*.26-F.eye.xyz; return Plane(project(w),w); }
@fragment fn cutFragment(i:Plane)->@location(0) vec4f{
 let m=pieces[1]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let rest=R*(i.p+F.eye.xyz-vec3f(m.a.w,m.b.w,m.c.w))/dot(m.a.xyz,m.a.xyz); let d=bricksAt(bodies[0],rest);
 let c=mix(vec3f(.56,.36,.26),vec3f(.62,.47,.36)*(.88+.2*grain(rest*350.)),smoothstep(.0014,.0018,-d)); let out=film(standard(c,cut.plane.xyz,normalize(-i.p),.8,i.p+F.eye.xyz,i.pos.xy));
 if(d>=0.||cut.more.x<.5||dot(cut.plane.xyz,F.eye.xyz)<cut.plane.w){discard;} return vec4f(out,1.); }
`;async function ce({device:r,format:s,asset:o,light:n,person:i,data:c,samples:u=4}){const l=GPUBufferUsage,{VERTEX:m,FRAGMENT:f}=GPUShaderStage,t=c.a,b=t.cage.length/3,z=i.dup,w=i.points,x=te(c.bodies),$=r.limits.maxTextureDimension3D;if(Math.max(...x.size)>$)throw Error("The distance bricks do not fit in this GPU");const R=r.createTexture({label:"Head · distance",size:x.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:R},x.data,{bytesPerRow:x.size[0],rowsPerImage:x.size[1]},x.size);const O=c.bodies.reduce((e,a)=>e+a.map.length,0),G=new Uint16Array(O+(O&1)),A=new ArrayBuffer(48*c.bodies.length);let U=0;c.bodies.forEach((e,a)=>{G.set(e.map,U),new Float32Array(A,48*a,4).set([...e.lo,e.h]),new Uint32Array(A,48*a+16,4).set([...e.size,U]),new Float32Array(A,48*a+32,4).set([e.band,x.first[a],x.row,0]),U+=e.map.length});const E=new ArrayBuffer(16*t.cage.length),M=new Float32Array(8*t.cage.length);for(let e=0;e<t.cage.length;e++){const a=t.cage[e],d=a<w?a:z[a-w];new Uint32Array(E,16*e,2).set([a,d]),new Float32Array(E,16*e+8,2).set([t.out[e],t.in[e]]),M.set(t.rest.subarray(3*d,3*d+3),8*e),M.set(t.normal.subarray(3*d,3*d+3),8*e+4)}const F=new Float32Array(8),P=new Float32Array(12*c.bodies.length),B=(e,a)=>o("Head · "+e,a,l.STORAGE),C=o("Head · cut",F,l.UNIFORM),W=B("bones",P),I=[R.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),B("maps",G),C,B("bodies",new Uint8Array(A))],L={skin:[B("cage",new Uint8Array(E)),B("rest",M),i.moving[0],i.moving[1],i.still,i.moving[2]],bone:[W]},X=(e,a)=>a instanceof GPUSampler?{sampler:{}}:a instanceof GPUBuffer?{buffer:{type:e===3?"uniform":"read-only-storage"}}:{texture:{sampleType:"float",viewDimension:"3d"}},_=async(e,a,d,S)=>{const h=r.createBindGroupLayout({entries:e.map((g,k)=>({binding:k,visibility:m|f,...X(k,g)}))}),v=r.createBindGroup({layout:h,entries:e.map((g,k)=>({binding:k,resource:g instanceof GPUBuffer?{buffer:g}:g}))}),p=r.createShaderModule({label:"Head · distance",code:d}),T=(await p.getCompilationInfo()).messages.find(g=>g.type==="error");if(T)throw Error("Head field "+T.lineNum+":"+T.linePos+" "+T.message);const Y=r.createPipelineLayout({bindGroupLayouts:[n.layout,a,h]});return{group:v,pipes:await Promise.all(S.map(([g,k,J])=>r.createRenderPipelineAsync({label:"Head · "+k,layout:Y,vertex:{module:p,entryPoint:g},fragment:{module:p,entryPoint:k,targets:[{format:s}]},primitive:J,multisample:{count:u},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})))}},j=i.wgsl(n.wgsl).replace(/@fragment fn faceFragment\(i:Face,@builtin\(front_facing\) front:bool\)->Painted/,"fn faceShade(i:Face,front:bool)->Painted");if(!j.includes("fn faceShade"))throw Error("The skin shader changed: skin-shell.js needs its fragment stage");const D=r.createBindGroupLayout({entries:[]}),V=r.createBindGroup({layout:D,entries:[]}),H=await _([...I,...L.skin],i.group.layout,j+N+`@group(2) @binding(10) var<storage,read> fold:array<f32>;
`+oe(),[["shellVertex","shellFragment",{cullMode:"back"}]]),q=await _([...I,...L.bone],D,n.wgsl+(/fn project\(/.test(n.wgsl)?"":Z)+N+ne,[["boneVertex","boneFragment",{cullMode:"front"}],["cutVertex","cutFragment",{topology:"triangle-strip"}]]);return{bricks:x.bricks,bytes:x.data.length+G.byteLength,tetrahedra:3*b,shows:{skin:1,bone:1},look({plane:e=null,steps:a=!1}={}){F.set([...e??[0,0,0,0],e?1:0,a?1:0,0,0]),r.queue.writeBuffer(C,0,F)},update(e,a){c.bodies.forEach((d,S)=>{if(d.matrix<0)return;const h=e.subarray(12*d.matrix,12*d.matrix+12);if(d.name!=="mandible"||!a)return void P.set(h,12*S);for(let v=0;v<3;v++)for(let p=0;p<4;p++)P[12*S+4*v+p]=h[4*v]*a[p]+h[4*v+1]*a[4+p]+h[4*v+2]*a[8+p]+(p===3?h[4*v+3]:0)}),r.queue.writeBuffer(W,0,P)},render(e){e.setBindGroup(0,n.bindGroup),this.shows.bone&&(e.setBindGroup(1,V),e.setBindGroup(2,q.group),e.setPipeline(q.pipes[0]),e.draw(36,c.bodies.length-1,0,1)),this.shows.skin&&(F[4]&&(e.setBindGroup(1,V),e.setBindGroup(2,q.group),e.setPipeline(q.pipes[1]),e.draw(4)),e.setPipeline(H.pipes[0]),e.setBindGroup(1,i.group.group),e.setBindGroup(2,H.group),e.draw(36*b))}}}const ue=K["ana-head-sdf.bin"];async function ye(r,s,o){const n=await fetch(ue);if(!n.ok)throw Error("The distance field of the head did not load.");const i=await ie(await n.arrayBuffer()),c=s.face.rest;let u=0;for(let t=0;t<i.a.base.length;t++)u=Math.max(u,Math.abs(i.a.base[t]-c[t]));if(u>5e-4)throw Error("The distance field is of an older face ("+(1e3*u).toFixed(1)+" mm away): run scripts/layers/head-sdf.mjs");const l=await ce({...r,person:s.surface,data:i}),m=Q(i.rest,o),f=new Float32Array(12);return{...l,render:t=>l.render(t),get shows(){return l.shows},update(){const t=s.surface.jaw,b=t.elements??t;for(let z=0;z<3;z++)for(let w=0;w<4;w++)f[4*z+w]=b[4*w+z];l.update(m(s.matrices),f)}}}export{ye as createHeadField};
