import{D as Be,N,p as Fe,A as ne}from"./ana-qQ1aPywO.js";import{l as Ae}from"./layer-rig-N7GNJRIE.js";import{p as Ge}from"./planet-light-B7o2ak0a.js";import"./index-Q4VyIvz8.js";import"./drive-D3XoiAAP.js";const Pe=8,h=Pe+1;function Se(r){const f=r.reduce((y,x)=>y+x.kept.length,0),c=Math.min(200,Math.max(1,Math.ceil(Math.cbrt(f)))),n=[c*h,c*h,Math.max(1,Math.ceil(f/c/c))*h],o=new Int8Array(n[0]*n[1]*n[2]),s=[];let i=0;for(const y of r){s.push(i);for(const x of y.kept){const m=[i%c,Math.floor(i/c)%c,Math.floor(i/c/c)].map(u=>u*h);i++;for(let u=0;u<h;u++)for(let v=0;v<h;v++)o.set(x.subarray(h*(v+h*u),h*(v+h*u)+h),m[0]+n[0]*(m[1]+v+n[1]*(m[2]+u)))}}return{data:o,size:n,row:c,first:s,bricks:f}}const Te=(r,f,c,n)=>`
struct Bricks{ lo:vec4f, size:vec4u, more:vec4f }
@group(${r}) @binding(${f}) var brickAtlas:texture_3d<f32>;
@group(${r}) @binding(${c}) var brickLinear:sampler;
@group(${r}) @binding(${n}) var<storage,read> brickMap:array<u32>;
fn brickId(b:Bricks,c:vec3u)->u32{ let i=b.size.w+c.x+b.size.x*(c.y+b.size.y*c.z); return (brickMap[i>>1u]>>(16u*(i&1u)))&65535u; }
fn bricksAt(b:Bricks,p:vec3f)->f32{
 let g=(p-b.lo.xyz)/b.lo.w; let c=vec3u(clamp(floor(g/8.),vec3f(0.),vec3f(b.size.xyz)-1.)); let id=brickId(b,c);
 if(id<2u){return select(b.more.x,-b.more.x,id==1u);}
 let n=id-2u+u32(b.more.y); let r=u32(b.more.z); let o=vec3f(vec3u(n%r,(n/r)%r,n/(r*r)))*9.;
 return b.more.x*textureSampleLevel(brickAtlas,brickLinear,(o+.5+clamp(g-8.*vec3f(c),vec3f(0.),vec3f(8.)))/vec3f(textureDimensions(brickAtlas)),0.).x; }
fn bricksWay(b:Bricks,p:vec3f,e:f32)->vec3f{ let x=vec2f(e,0.);
 return vec3f(bricksAt(b,p+x.xyy)-bricksAt(b,p-x.xyy),bricksAt(b,p+x.yxy)-bricksAt(b,p-x.yxy),bricksAt(b,p+x.yyx)-bricksAt(b,p-x.yyx)); }
`,ie=r=>r?`struct Seen{ @location(0) c:vec4f, @location(1) layer:u32, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }
fn seen(a:Painted,d:f32,m:u32)->Seen{ return Seen(a.c,a.layer,a.mask&m,d); }
`:`struct Seen{ @location(0) c:vec4f, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }
fn seen(a:Painted,d:f32,m:u32)->Seen{ return Seen(a.c,m,d); }
`,Ee={Uint16Array,Int8Array,Float32Array};async function qe(r){const f=await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),c=new DataView(f);if(c.getUint32(0)!==1279742769)throw Error("Not a distance file");const n=c.getUint32(4,!0),o=JSON.parse(new TextDecoder().decode(new Uint8Array(f,8,n))),s={};for(const[i,[y,x,m]]of Object.entries(o.arrays))s[i]=new Ee[m](f,8+n+y,x);return o.bodies.forEach((i,y)=>{i.map=s["map"+y],i.kept=Array.from({length:i.count},(x,m)=>s["bricks"+y].subarray(729*m,729*m+729))}),{...o,a:s}}const $=Te(2,0,1,2)+`
struct Cut{ plane:vec4f, more:vec4f } // plane: the side with dot(n,p)>w is taken away. more: on, steps shown, last stage for the measurement of time
@group(2) @binding(3) var<uniform> cut:Cut;
@group(2) @binding(4) var<storage,read> bodies:array<Bricks>;
fn pixel(d:vec3f)->f32{ return 2.*dot(d,F.fw.xyz)*F.fw.w/F.params.y; }
fn gone(p:vec3f)->bool{ return cut.more.x>.5&&dot(cut.plane.xyz,p)>cut.plane.w; }
fn heat(n:f32)->vec4f{ let x=n/24.; return vec4f(x,1.-abs(2.*x-1.),1.-x,1.); }
`,ue=`
fn cornerOf(tet:u32,k:u32)->vec2u{ let T=array<u32,12>(0u,1u,2u,5u, 0u,1u,4u,5u, 0u,3u,4u,5u); let v=T[4u*(tet%3u)+k]; return vec2u(3u*(tet/3u)+v%3u,v/3u); }
fn restOf(q:vec2u)->vec3f{ return still[2u*q.x+q.y].xyz; }
fn placedOf(q:vec2u)->vec3f{ return placed[2u*q.x+q.y].xyz-F.eye.xyz; }
`,Oe=r=>r+`
struct Corner{ id:u32, base:u32, out:f32, into:f32 }
@group(0) @binding(0) var<storage,read> cage:array<Corner>;
@group(0) @binding(1) var<storage,read> now:array<f32>;      // the moved points of the face
@group(0) @binding(2) var<storage,read> nowWay:array<f32>;
@group(0) @binding(3) var<storage,read> fixed:array<f32>;    // 12 numbers: uv, kind, soft, more
@group(0) @binding(4) var<storage,read_write> placed:array<vec4f>;
@compute @workgroup_size(64) fn placeAll(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=arrayLength(&cage)){return;} let c=cage[g.x]; let i=c.id; let o=12u*i; let kind=vec4f(fixed[o+2u],fixed[o+3u],fixed[o+4u],fixed[o+5u]); let soft=vec4f(fixed[o+6u],fixed[o+7u],fixed[o+8u],fixed[o+9u]);
 let p=vec3f(now[3u*i],now[3u*i+1u],now[3u*i+2u]); let n=vec3f(nowWay[3u*i],nowWay[3u*i+1u],nowWay[3u*i+2u]);
 placed[2u*g.x]=vec4f(facePlace(p-n*c.into,kind,soft),1.); placed[2u*g.x+1u]=vec4f(facePlace(p+n*c.out,kind,soft),1.); }
`,Ue=ue+`
@group(2) @binding(5) var<storage,read> still:array<vec4f>;  // for each corner: rest place inside and outside
@group(2) @binding(6) var<storage,read> placed:array<vec4f>;
struct Tet{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) bary:vec4f, @location(2) @interpolate(flat) tet:u32, @location(3) @interpolate(flat) g1:vec3f, @location(4) @interpolate(flat) g2:vec3f, @location(5) @interpolate(flat) g3:vec3f, @location(6) @interpolate(flat) cap:u32 }
@vertex fn shellVertex(@builtin(vertex_index) i:u32)->Tet{
 let tet=i/12u; let f=(i%12u)/3u; var w=array<vec3f,4>(); for(var k=0u;k<4u;k++){ w[k]=placedOf(cornerOf(tet,k)); }
 let a=w[1]-w[0]; let b=w[2]-w[0]; let c=w[3]-w[0]; let det=dot(a,cross(b,c));
 // the face that is opposite to corner f, turned so that its front looks outward
 let FACES=array<u32,12>(1u,2u,3u, 0u,3u,2u, 0u,1u,3u, 0u,2u,1u); var n=i%3u; if(det<0.&&n>0u){n=3u-n;} let k=FACES[3u*f+n];
 var bary=vec4f(0.); bary[k]=1.; var o:Tet; o.pos=select(project(w[k]),vec4f(0.),abs(det)<1e-15); o.p=w[k]; o.bary=bary; o.tet=tet; let e=1./select(det,1.,det==0.); o.g1=cross(b,c)*e; o.g2=cross(c,a)*e; o.g3=cross(a,b)*e; o.cap=select(0u,1u,tet%3u==2u&&f==0u); return o; }
struct Found{ @location(0) tet:u32, @builtin(frag_depth) depth:f32 }
@fragment fn findFragment(i:Tet)->Found{
 if(cut.more.z>2.5){ discard; return Found(0u,0.); }
 let B=bodies[0]; let ray=normalize(i.p); let d3=vec3f(dot(i.g1,ray),dot(i.g2,ray),dot(i.g3,ray)); let db=vec4f(-d3.x-d3.y-d3.z,d3); let b0=i.bary;
 var r=mat4x3f(); for(var k=0u;k<4u;k++){ r[k]=restOf(cornerOf(i.tet,k)); }
 let p0=r*b0; let dp=r*db; let fast=max(length(dp),1e-3); let px=1.5*pixel(i.p); var end=1e9; var below=false; for(var k=0u;k<4u;k++){ if(db[k]<-1e-6){ let x=-b0[k]/db[k]; if(x<end){ end=x; below=k==3u&&i.tet%3u==0u; } } }
 // At some places the surface lies a little below the inner side of its prism: a ray that goes out there may go on for 2 mm.
 let through=end; if(below){ end+=.002; }
 // the middle of a picture point can lie outside a small tetrahedron that covers some of its samples: px lets such a ray through.
 var t=0.; var hit=false; var d=bricksAt(B,p0);
 if(d<=0.){ hit=i.cap==1u||d>-max(.00006,px); } else { for(var s=0u;s<24u;s++){ t+=max(d,.00002)/fast; if(t>max(end,0.)+px+.001/fast){break;} d=bricksAt(B,p0+dp*t); if(d<.00003){ hit=t<=max(end,0.)+px; break; } } }
 // A ray that leaves at the inner side has met the skin. Where the bricks are too coarse for the skin (edge of the lids), it stops at the cage.
 if(!hit&&below){ hit=true; t=max(through,0.); }
 let p=i.p+ray*t; let z=project(p); if(!hit||gone(p+F.eye.xyz)){ discard; } return Found(i.tet+1u,clamp(z.z/z.w,0.,1.)); }
`,_e=ue+`
@group(2) @binding(5) var<storage,read> still:array<vec4f>;  // w: number of the point
@group(2) @binding(6) var<storage,read> placed:array<vec4f>;
@group(2) @binding(7) var<storage,read> now:array<f32>;
@group(2) @binding(8) var<storage,read> nowWay:array<f32>;
@group(2) @binding(9) var<storage,read> fixed:array<f32>;
@group(2) @binding(10) var<storage,read> fold:array<f32>;
@group(2) @binding(11) var foundTet:texture_multisampled_2d<u32>;
@group(2) @binding(12) var foundDepth:texture_depth_multisampled_2d;
fn three(i:u32)->vec3f{ return vec3f(now[3u*i],now[3u*i+1u],now[3u*i+2u]); }
fn threeWay(i:u32)->vec3f{ return vec3f(nowWay[3u*i],nowWay[3u*i+1u],nowWay[3u*i+2u]); }
fn four(o:u32)->vec4f{ return vec4f(fixed[o],fixed[o+1u],fixed[o+2u],fixed[o+3u]); }
// The smallest of the four weights of a place in a tetrahedron: below 0 outside.
fn inside(tet:u32,p:vec3f)->f32{ let o=placedOf(cornerOf(tet,0u)); let a=placedOf(cornerOf(tet,1u))-o; let b=placedOf(cornerOf(tet,2u))-o; let c=placedOf(cornerOf(tet,3u))-o; let det=dot(a,cross(b,c)); if(abs(det)<1e-15){return -1e8;} let v=vec3f(dot(cross(b,c),p-o),dot(cross(c,a),p-o),dot(cross(a,b),p-o))/det; return min(min(v.x,v.y),min(v.z,1.-v.x-v.y-v.z)); }
@vertex fn wholeVertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn colourFragment(@builtin(position) pos:vec4f)->Seen{
 let at=vec2i(pos.xy); var mask=0u; var tet=0u; var depth=0.; var ids:array<u32,4>; var zs:array<f32,4>; var same=true;
 for(var s=0;s<4;s++){ let id=textureLoad(foundTet,at,s).r; ids[s]=id; if(id>0u){ if(mask!=0u&&id!=tet+1u){ same=false; } mask|=1u<<u32(s); zs[s]=textureLoad(foundDepth,at,s); if(zs[s]>depth){ depth=zs[s]; tet=id-1u; } } }
 if(mask==0u){ discard; return seen(Painted(),0.,0u); }
 // one picture point to the right and down, in metres of the world at this depth
 let size=vec2f(textureDimensions(foundTet)); var far=.018/depth; let ndc=vec2f(pos.x/size.x*2.-1.,1.-pos.y/size.y*2.); var X=F.rt.xyz*F.rt.w*F.fw.w*far; var Y=F.up.xyz*F.fw.w*far; var p=F.fw.xyz*far+X*ndc.x+Y*ndc.y;
 // Samples of one pixel can be in different tetrahedra: take the one that holds the middle of the pixel, of those at the front (3 mm).
 var way=p/far; if(!same){ let front=.018/depth; var best=-1e9; for(var s=0u;s<4u;s++){ if(ids[s]==0u||.018/zs[s]>front+.003){ continue; } let v=way*(.018/zs[s]); let m=inside(ids[s]-1u,v); if(m>best){ best=m; tet=ids[s]-1u; depth=zs[s]; } } far=.018/depth; p=way*far; X=F.rt.xyz*F.rt.w*F.fw.w*far; Y=F.up.xyz*F.fw.w*far; }
 if(cut.more.z>1.5){ var flat:Painted; flat.c=vec4f(.5); return seen(flat,depth,mask); }
 var q:array<vec2u,4>; var r=mat4x3f(); var w=array<vec3f,4>(); for(var k=0u;k<4u;k++){ q[k]=cornerOf(tet,k); r[k]=restOf(q[k]); w[k]=placedOf(q[k]); }
 let a=w[1]-w[0]; let b=w[2]-w[0]; let c=w[3]-w[0]; let det=dot(a,cross(b,c)); let e=1./select(det,1e-15,abs(det)<1e-15); let G=mat3x3f(cross(b,c)*e,cross(c,a)*e,cross(a,b)*e);
 let b3=(p-w[0])*G; let bary=vec4f(1.-b3.x-b3.y-b3.z,b3); let rest=r*bary;
 // Normal: the moved normals of the cage, which are continuous, and on them the small difference between the field and the cage at rest.
 var flat0=vec3f(0.); var flat1=vec3f(0.); for(var k=0u;k<4u;k++){ let c=q[k].x; flat0+=bary[k]*normalize(still[2u*c+1u].xyz-still[2u*c].xyz); flat1+=bary[k]*normalize(placed[2u*c+1u].xyz-placed[2u*c].xyz); }
 let g=normalize(bricksWay(bodies[0],rest,.0018)+vec3f(1e-9)); let gw=(g-normalize(flat0))*r; let n=normalize(normalize(flat1)+G*(gw.yzw-gw.x));
 // The step of the texture for one picture point comes from the ray, not from the next pixel, which can lie in another tetrahedron.
 let flatness=min(dot(p,n),-.12*length(p)); wx=X*2./size.x; wx-=p*dot(wx,n)/flatness; wy=-Y*2./size.y; wy-=p*dot(wy,n)/flatness; let bx=wx*G; let by=wy*G; let dx=vec4f(-bx.x-bx.y-bx.z,bx); let dy=vec4f(-by.x-by.y-by.z,by); gx=vec2f(0.); gy=vec2f(0.);
 // the values of the skin at this place, from the corners of the cage
 var f:Face; var place=vec3f(0.); var out=vec3f(0.); f.uv=vec2f(0.); f.kind=vec4f(0.); f.soft=vec4f(0.); f.more=vec2f(0.); f.fold=vec2f(0.);
 for(var k=0u;k<4u;k++){ let id=u32(still[2u*q[k].x].w); let s=bary[k]; let o=12u*id; let uv=vec2f(fixed[o],fixed[o+1u]); f.uv+=s*uv; gx+=dx[k]*uv; gy+=dy[k]*uv; f.kind+=s*four(o+2u); f.soft+=s*four(o+6u); f.more+=s*vec2f(fixed[o+10u],fixed[o+11u]); place+=s*three(id); out+=s*threeWay(id); f.fold+=s*vec2f(fold[2u*id],fold[2u*id+1u]); }
 f.pos=pos; f.p=p; f.n=n; f.rest=place; f.under=place+.010*normalize(out+vec3f(1e-9)); return seen(faceShade(f,true),depth,mask); }
`;function Re(r){const f=(s,i)=>s==="tiny"?i==="mm/20."?["gx*size/20.","gy*size/20."]:["R*(gx*size)/27.4","R*(gy*size)/27.4"]:i.startsWith("vec2f(p.x*2.")?["gx*vec2f(2.,1.)","gy*vec2f(2.,1.)"]:["gx","gy"];let c="",n=0;const o=/textureSample\((picture|lines|own|zones|tiny),(edge|wrap),/g;for(let s;s=o.exec(r);){let i=o.lastIndex,y=1;for(;y;){const m=r[i++];y+=m==="("?1:m===")"?-1:0}const x=r.slice(o.lastIndex,i-1);c+=r.slice(n,s.index)+`textureSampleGrad(${s[1]},${s[2]},${x},${f(s[1],x)})`,n=i,o.lastIndex=i}return`var<private> gx:vec2f; var<private> gy:vec2f; var<private> wx:vec3f; var<private> wy:vec3f;
`+(c+r.slice(n)).replace(/dpdx\(uv\)/g,"gx").replace(/dpdy\(uv\)/g,"gy").replace(/dpdx\(p\)/g,"wx").replace(/dpdy\(p\)/g,"wy")}const Le=`
struct Piece{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
struct Rows{ a:vec4f, b:vec4f, c:vec4f }
@group(2) @binding(5) var<storage,read> pieces:array<Rows>;
@vertex fn boneVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Piece{
 let B=bodies[id]; let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i];
 let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.,1.); let m=pieces[id]; let w=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q))-F.eye.xyz; return Piece(project(w),w,id); }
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
 let ivory=vec3f(.80,.71,.55)*(.86+.14*grain(rest*500.)); let inside=vec3f(.92,.86,.68)*(.88+.16*grain(rest*900.)); var c=give(standard(select(ivory,inside,flat),n,-ray,.6,p+F.eye.xyz,i.pos.xy),${N.bones},p,n,rest,i.pos.xy); if(cut.more.y>.5){ c.c=heat(steps*.3); } let near=p-ray*.0002; let z=project(near);
 if(!hit||gone(p+F.eye.xyz-cut.plane.xyz*.00002)){discard;}
 return seen(c,clamp(z.z/z.w,0.,1.),15u); }
// The cut through the head: distance to the skin gives the layers. The map to the rest pose is the one of the skull, so a moved jaw or cheek is not exact here.
struct Plane{ @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn cutVertex(@builtin(vertex_index) i:u32)->Plane{ let n=cut.plane.xyz; let u=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9))); let v=cross(n,u); let m=pieces[0]; let q=vec4f(.02,1.6,0.,1.); let c=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); let at=c-n*(dot(n,c)-cut.plane.w);
 let s=vec2f(f32(i&1u),f32(i>>1u))*2.-1.; let w=at+(u*s.x+v*s.y)*.26-F.eye.xyz; return Plane(project(w),w); }
@fragment fn cutFragment(i:Plane)->Painted{
 let m=pieces[0]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let rest=R*(i.p+F.eye.xyz-vec3f(m.a.w,m.b.w,m.c.w))/dot(m.a.xyz,m.a.xyz); let d=bricksAt(bodies[0],rest);
 let c=mix(vec3f(.72,.46,.33),vec3f(.50,.27,.23)*(.92+.12*grain(rest*350.)),smoothstep(.0014,.0018,-d)); let out=give(standard(c,cut.plane.xyz,normalize(-i.p),.8,i.p+F.eye.xyz,i.pos.xy),select(${N.skin},${N.muscles},d<-.0016),i.p,cut.plane.xyz,rest,i.pos.xy);
 if(d>=0.||cut.more.x<.5||dot(cut.plane.xyz,F.eye.xyz)<cut.plane.w){discard;} return out; }
`;async function We({device:r,format:f,asset:c,light:n,person:o,data:s,samples:i=4}){const y=GPUBufferUsage,{VERTEX:x,FRAGMENT:m}=GPUShaderStage,u=s.a,v=u.cage.length/3,T=o.dup,w=o.points,b=Se(s.bodies),le=r.limits.maxTextureDimension3D;if(Math.max(...b.size)>le)throw Error("The distance bricks do not fit in this GPU");const j=r.createTexture({label:"Head · distance",size:b.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:j},b.data,{bytesPerRow:b.size[0],rowsPerImage:b.size[1]},b.size);const X=s.bodies.reduce((e,t)=>e+t.map.length,0),E=new Uint16Array(X+(X&1)),F=new ArrayBuffer(48*s.bodies.length);let q=0;s.bodies.forEach((e,t)=>{E.set(e.map,q),new Float32Array(F,48*t,4).set([...e.lo,e.h]),new Uint32Array(F,48*t+16,4).set([...e.size,q]),new Float32Array(F,48*t+32,4).set([e.band,b.first[t],b.row,0]),q+=e.map.length});const O=new ArrayBuffer(16*u.cage.length),A=new Float32Array(8*u.cage.length),U=e=>e<w?e:T[e-w],_=Uint32Array.from(u.cage,(e,t)=>t);for(let e=0;e<_.length;e+=3)_.subarray(e,e+3).sort((t,a)=>U(u.cage[t])-U(u.cage[a]));_.forEach((e,t)=>{const a=u.cage[e],l=U(a),p=u.out[e],g=u.in[e];new Uint32Array(O,16*t,2).set([a,l]),new Float32Array(O,16*t+8,2).set([p,g]);for(let d=0;d<3;d++)A[8*t+d]=u.rest[3*l+d]-g*u.normal[3*l+d],A[8*t+4+d]=u.rest[3*l+d]+p*u.normal[3*l+d];A[8*t+3]=a});const G=new Float32Array(8),P=new Float32Array(12*s.bodies.length),z=(e,t)=>c("Head · "+e,t,y.STORAGE),Y=c("Head · cut",G,y.UNIFORM),J=z("bones",P),R=[j.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),z("maps",E),Y,z("bodies",new Uint8Array(F))],L=[z("rest",A),r.createBuffer({label:"Head · corners",size:32*u.cage.length,usage:y.STORAGE})],ce=[o.moving[0],o.moving[1],o.still,o.moving[2]],fe=(e,t)=>t instanceof GPUSampler?{sampler:{}}:t instanceof GPUBuffer?{buffer:{type:e===3?"uniform":"read-only-storage"}}:{texture:t.many??{sampleType:"float",viewDimension:"3d"}},W=r.createBindGroupLayout({entries:[]}),C=r.createBindGroup({layout:W,entries:[]}),M=e=>{const t=r.createBindGroupLayout({entries:e.map((a,l)=>({binding:l,visibility:x|m,...fe(l,a)}))});return{layout:t,group:r.createBindGroup({layout:t,entries:e.map((a,l)=>({binding:l,resource:de(a)}))})}},de=e=>e instanceof GPUBuffer?{buffer:e}:e.view??e,K=M([...R,...L]),I=M([...R,J]),pe=["faceFragment","smoothFragment"].join("|"),V=async e=>{const t=r.createShaderModule({label:"Head · distance",code:e}),a=(await t.getCompilationInfo()).messages.find(l=>l.type==="error");if(a)throw Error("Head field "+a.lineNum+":"+a.linePos+" "+a.message);return t},Q=n.wgsl+(/fn project\(/.test(n.wgsl)?"":Ge);let B=[0,0],k={},D=null;const Z=(e,t)=>{if(B[0]===e&&B[1]===t)return;B=[e,t],k.id?.destroy(),k.depth?.destroy();const a=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING;k={id:r.createTexture({label:"Head · number",size:B,format:"r16uint",sampleCount:i,usage:a}),depth:r.createTexture({label:"Head · depth",size:B,format:"depth32float",sampleCount:i,usage:a})},D=M([...R,...L,...ce,{view:k.id.createView(),many:{sampleType:"uint",multisampled:!0}},{view:k.depth.createView(),many:{sampleType:"depth",multisampled:!0}}])};Z(4,4);const H=await r.createComputePipelineAsync({label:"Head · corners",layout:"auto",compute:{module:await V(Oe(Fe)),entryPoint:"placeAll"}}),ye=[r.createBindGroup({layout:H.getBindGroupLayout(0),entries:[z("cage",new Uint8Array(O)),o.moving[0],o.moving[1],o.still,L[1]].map((e,t)=>({binding:t,resource:{buffer:e}}))}),r.createBindGroup({layout:H.getBindGroupLayout(1),entries:[{binding:0,resource:{buffer:o.values}}]})],ee=await V(Q+$+Ue),me=await r.createRenderPipelineAsync({label:"Head · find",layout:r.createPipelineLayout({bindGroupLayouts:[n.layout,W,K.layout]}),vertex:{module:ee,entryPoint:"shellVertex"},fragment:{module:ee,entryPoint:"findFragment",targets:[{format:"r16uint"}]},primitive:{cullMode:"back"},multisample:{count:i},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}}),te=async(e,t,a)=>{const l=o.wgsl(e).replace(new RegExp(`@fragment fn (?!${o.fragment})(${pe})\\(`),"@fragment fn other(").replace("@fragment fn "+o.fragment+"(i:Face,@builtin(front_facing) front:bool)->Painted","fn faceShade(i:Face,front:bool)->Painted");if(!l.includes("fn faceShade"))throw Error("The skin shader changed: skin-shell.js needs its fragment stage");const p=async(xe,be,ge,he)=>{const ae=await V(ge),we=r.createPipelineLayout({bindGroupLayouts:[n.layout,xe,be,...a?[a]:[]]});return Promise.all(he.map(([ke,oe,ze])=>r.createRenderPipelineAsync({label:"Head · "+oe,layout:we,vertex:{module:ae,entryPoint:ke},fragment:{module:ae,entryPoint:oe,targets:t},primitive:ze,multisample:{count:i},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})))},[g,d]=await Promise.all([p(o.group.layout,D.layout,Re(l)+$+ie(!!a)+_e,[["wholeVertex","colourFragment",{}]]),p(W,I.layout,Q+e+$+ie(!!a)+Le,[["boneVertex","boneFragment",{cullMode:"front"}],["cutVertex","cutFragment",{topology:"triangle-strip"}]])]);return{skin:g[0],bone:d[0],cut:d[1]}},ve=await te(Be,[{format:f}]);let S=null;const re=(e,t,a)=>{const l=s.bodies.length-1;l&&(a.skull||a.neck)&&(e.setBindGroup(1,C),e.setBindGroup(2,I.group),e.setPipeline(t.bone),a.skull&&e.draw(36,2,0,1),a.neck&&e.draw(36,l-2,0,3)),a.skin&&(G[4]&&(e.setBindGroup(1,C),e.setBindGroup(2,I.group),e.setPipeline(t.cut),e.draw(4)),e.setPipeline(t.skin),e.setBindGroup(1,o.group.group),e.setBindGroup(2,D.group),e.draw(3))};return{bricks:b.bricks,bytes:b.data.length+E.byteLength,tetrahedra:3*v,shows:{skin:1,skull:1,neck:1},look({plane:e=null,steps:t=!1,stop:a=0}={}){G.set([...e??[0,0,0,0],e?1:0,t?1:0,a,0]),r.queue.writeBuffer(Y,0,G)},update(e,t){s.bodies.forEach((a,l)=>{const p=e.subarray(12*a.matrix,12*a.matrix+12);if(a.name!=="mandible"||!t)return void P.set(p,12*l);for(let g=0;g<3;g++)for(let d=0;d<4;d++)P[12*l+4*g+d]=p[4*g]*t[d]+p[4*g+1]*t[4+d]+p[4*g+2]*t[8+d]+(d===3?p[4*g+3]:0)}),r.queue.writeBuffer(J,0,P)},prepare(e,t,a){if(!this.shows.skin)return;Z(t,a);const l=e.beginComputePass({label:"Head · corners"});l.setPipeline(H),ye.forEach((g,d)=>l.setBindGroup(d,g)),l.dispatchWorkgroups(Math.ceil(u.cage.length/64)),l.end();const p=e.beginRenderPass({label:"Head · find",colorAttachments:[{view:k.id.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:k.depth.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:0}});p.setPipeline(me),p.setBindGroup(0,n.bindGroup),p.setBindGroup(1,C),p.setBindGroup(2,K.group),p.draw(36*v),p.end()},render(e){e.setBindGroup(0,n.bindGroup),re(e,ve,this.shows)},async paintWith({wgsl:e,layout:t,targets:a}){S=await te(e,a,t)},get layered(){return!!S},renderLayered(e,t,a){S&&(e.setBindGroup(0,n.bindGroup),e.setBindGroup(3,a),re(e,S,t))}}}const se=async r=>{if(!ne[r])return null;const f=await fetch(ne[r]);if(!f.ok)throw Error("The distance field of the head did not load.");return qe(await f.arrayBuffer())};async function He(r,f,c){const[n,o]=await Promise.all([se("ana-head-skin.bin"),se("ana-head-bones.bin")]),s=f.face.rest;if(!n)throw Error("No data for the skin of the head");let i=0;for(let v=0;v<n.a.base.length;v++)i=Math.max(i,Math.abs(n.a.base[v]-s[v]));if(i>5e-4)throw Error("The distance field is of an older face ("+(1e3*i).toFixed(1)+" mm away): run scripts/layers/head-sdf.mjs");const y={...n,bodies:[...n.bodies,...o?.bodies??[]]},x=await We({...r,person:f.surface,data:y}),m=o&&Ae(o.rest,c),u=new Float32Array(12);return Object.assign(x,{bones:!!o,move:x.update,update(){const v=f.surface.jaw,T=v.elements??v;for(let w=0;w<3;w++)for(let b=0;b<4;b++)u[4*w+b]=T[4*b+w];x.move(m?m(f.matrices):f.matrices,u)}})}export{He as createHeadField};
