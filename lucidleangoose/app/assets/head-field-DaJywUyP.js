import{N as J,D as Pe,p as Se,A as le}from"./ana-CvJYrR5C.js";import{p as Te}from"./planet-light-B7o2ak0a.js";import"./index-JXS1v4gL.js";import"./drive-CbCCXA6S.js";const qe=8,A=qe+1;function Ee(r){const c=r.reduce((x,p)=>x+p.kept.length,0),f=Math.min(200,Math.max(1,Math.ceil(Math.cbrt(c)))),n=[f*A,f*A,Math.max(1,Math.ceil(c/f/f))*A],o=new Int8Array(n[0]*n[1]*n[2]),l=[];let i=0;for(const x of r){l.push(i);for(const p of x.kept){const v=[i%f,Math.floor(i/f)%f,Math.floor(i/f/f)].map(s=>s*A);i++;for(let s=0;s<A;s++)for(let m=0;m<A;m++)o.set(p.subarray(A*(m+A*s),A*(m+A*s)+A),v[0]+n[0]*(v[1]+m+n[1]*(v[2]+s)))}}return{data:o,size:n,row:f,first:l,bricks:c}}const Oe=(r,c,f,n)=>`
struct Bricks{ lo:vec4f, size:vec4u, more:vec4f }
@group(${r}) @binding(${c}) var brickAtlas:texture_3d<f32>;
@group(${r}) @binding(${f}) var brickLinear:sampler;
@group(${r}) @binding(${n}) var<storage,read> brickMap:array<u32>;
fn brickId(b:Bricks,c:vec3u)->u32{ let i=b.size.w+c.x+b.size.x*(c.y+b.size.y*c.z); return (brickMap[i>>1u]>>(16u*(i&1u)))&65535u; }
fn bricksAt(b:Bricks,p:vec3f)->f32{
 let g=(p-b.lo.xyz)/b.lo.w; let c=vec3u(clamp(floor(g/8.),vec3f(0.),vec3f(b.size.xyz)-1.)); let id=brickId(b,c);
 if(id<2u){return select(b.more.x,-b.more.x,id==1u);}
 let n=id-2u+u32(b.more.y); let r=u32(b.more.z); let o=vec3f(vec3u(n%r,(n/r)%r,n/(r*r)))*9.;
 return b.more.x*textureSampleLevel(brickAtlas,brickLinear,(o+.5+clamp(g-8.*vec3f(c),vec3f(0.),vec3f(8.)))/vec3f(textureDimensions(brickAtlas)),0.).x; }
fn bricksWay(b:Bricks,p:vec3f,e:f32)->vec3f{ let x=vec2f(e,0.);
 return vec3f(bricksAt(b,p+x.xyy)-bricksAt(b,p-x.xyy),bricksAt(b,p+x.yxy)-bricksAt(b,p-x.yxy),bricksAt(b,p+x.yyx)-bricksAt(b,p-x.yyx)); }
`,ue=r=>r?`struct Seen{ @location(0) c:vec4f, @location(1) layer:u32, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }
fn seen(a:Painted,d:f32,m:u32)->Seen{ return Seen(a.c,a.layer,a.mask&m,d); }
`:`struct Seen{ @location(0) c:vec4f, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }
fn seen(a:Painted,d:f32,m:u32)->Seen{ return Seen(a.c,m,d); }
`,Re={Uint16Array,Int8Array,Float32Array};async function Ue(r){const c=await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),f=new DataView(c);if(f.getUint32(0)!==1279742769)throw Error("Not a distance file");const n=f.getUint32(4,!0),o=JSON.parse(new TextDecoder().decode(new Uint8Array(c,8,n))),l={};for(const[i,[x,p,v]]of Object.entries(o.arrays))l[i]=new Re[v](c,8+n+x,p);return o.bodies.forEach((i,x)=>{i.map=l["map"+x],i.kept=Array.from({length:i.count},(p,v)=>l["bricks"+x].subarray(729*v,729*v+729))}),{...o,a:l}}const K=Oe(2,0,1,2)+`
struct Cut{ plane:vec4f, more:vec4f } // plane: the side with dot(n,p)>w is taken away. more: on, steps shown, last stage for the measurement of time
@group(2) @binding(3) var<uniform> cut:Cut;
@group(2) @binding(4) var<storage,read> bodies:array<Bricks>;
fn pixel(d:vec3f)->f32{ return 2.*dot(d,F.fw.xyz)*F.fw.w/F.params.y; }
fn gone(p:vec3f)->bool{ return cut.more.x>.5&&dot(cut.plane.xyz,p)>cut.plane.w; }
fn heat(n:f32)->vec4f{ let x=n/24.; return vec4f(x,1.-abs(2.*x-1.),1.-x,1.); }
`,pe=`
fn cornerOf(tet:u32,k:u32)->vec2u{ let T=array<u32,12>(0u,1u,2u,5u, 0u,1u,4u,5u, 0u,3u,4u,5u); let v=T[4u*(tet%3u)+k]; return vec2u(3u*(tet/3u)+v%3u,v/3u); }
fn restOf(q:vec2u)->vec3f{ return still[2u*q.x+q.y].xyz; }
fn placedOf(q:vec2u)->vec3f{ return placed[2u*q.x+q.y].xyz-F.eye.xyz; }
`,_e=r=>r+`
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
`,Me=pe+`
@group(2) @binding(5) var<storage,read> still:array<vec4f>;  // for each corner: rest place inside and outside
@group(2) @binding(6) var<storage,read> placed:array<vec4f>;
struct Tet{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) bary:vec4f, @location(2) @interpolate(flat) tet:u32, @location(3) @interpolate(flat) g1:vec3f, @location(4) @interpolate(flat) g2:vec3f, @location(5) @interpolate(flat) g3:vec3f, @location(6) @interpolate(flat) cap:u32 }
@vertex fn shellVertex(@builtin(vertex_index) i:u32)->Tet{
 let tet=i/12u; let f=(i%12u)/3u; var w=array<vec3f,4>(); for(var k=0u;k<4u;k++){ w[k]=placedOf(cornerOf(tet,k)); }
 let a=w[1]-w[0]; let b=w[2]-w[0]; let c=w[3]-w[0]; let det=dot(a,cross(b,c));
 // the face that is opposite to corner f, turned so that its front looks outward
 let FACES=array<u32,12>(1u,2u,3u, 0u,3u,2u, 0u,1u,3u, 0u,2u,1u); var n=i%3u; if(det<0.&&n>0u){n=3u-n;} let k=FACES[3u*f+n];
 var bary=vec4f(0.); bary[k]=1.; var o:Tet; o.pos=select(project(w[k]),vec4f(0.),abs(det)<1e-15); o.p=w[k]; o.bary=bary; o.tet=tet; let e=1./select(det,1.,det==0.); o.g1=cross(b,c)*e; o.g2=cross(c,a)*e; o.g3=cross(a,b)*e; o.cap=select(0u,1u,tet%3u==2u&&f==0u); return o; }
struct Found{ @location(0) tet:u32, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }
@fragment fn findFragment(i:Tet)->Found{
 if(cut.more.z>2.5){ discard; return Found(0u,0u,0.); }
 let B=bodies[0]; let ray=normalize(i.p); let d3=vec3f(dot(i.g1,ray),dot(i.g2,ray),dot(i.g3,ray)); let db=vec4f(-d3.x-d3.y-d3.z,d3); let b0=i.bary;
 var r=mat4x3f(); for(var k=0u;k<4u;k++){ r[k]=restOf(cornerOf(i.tet,k)); }
 let p0=r*b0; let dp=r*db; let fast=max(length(dp),1e-3); let px=1.5*pixel(i.p); var end=1e9; var below=false; for(var k=0u;k<4u;k++){ if(db[k]<-1e-6){ let x=-b0[k]/db[k]; if(x<end){ end=x; below=k==3u&&i.tet%3u==0u; } } }
 // At some places the surface lies a little below the inner side of its prism: a ray that goes out there may go on, but not farther than half the prism.
 if(below){ end+=min(.0003,.5/max(-db.w,1.)); }
 // the middle of a picture point can lie outside a small tetrahedron that covers some of its samples: px lets such a ray through.
 var t=0.; var hit=false; var d=bricksAt(B,p0); var near=d; var slope=1.;
 if(d<=0.){ hit=i.cap==1u||d>-max(.00006,px); } else { for(var s=0u;s<24u;s++){ let step=max(d,.00002)/fast; let was=d; t+=step; if(t>max(end,0.)+px+.001/fast){break;} d=bricksAt(B,p0+dp*t); near=min(near,d); slope=(was-d)/(step*fast); if(d<.00003){ hit=t<=max(end,0.)+px; break; } } }
 // Far outside the tetrahedron the map to the rest pose means nothing: then each sample must hit inside it.
 if(hit){ let q=b0+db*t; if(min(min(q.x,q.y),min(q.z,q.w))<-.25){ hit=false; near=0.; } }
 // At the outline (a ray that only grazes the skin, or misses it by less than a pixel) each sample has its own ray, so that the edge is smooth.
 var mask=15u; if((hit&&slope<.5)||(!hit&&near<px)){ mask=0u; let at=-i.p; let middle=dot(i.p,F.fw.xyz); let e0=b0+vec4f(-dot(i.g1,at)-dot(i.g2,at)-dot(i.g3,at),dot(i.g1,at),dot(i.g2,at),dot(i.g3,at));
  for(var s=0u;s<4u;s++){ let o=(vec2f(array<vec2f,4>(vec2f(.375,.125),vec2f(.875,.375),vec2f(.125,.625),vec2f(.625,.875))[s])-.5)*2.*F.fw.w/F.params.y; let way=normalize(i.p/middle+F.rt.xyz*o.x-F.up.xyz*o.y);
   let v3=vec3f(dot(i.g1,way),dot(i.g2,way),dot(i.g3,way)); let v=vec4f(-v3.x-v3.y-v3.z,v3); var from0=0.; var to0=1e9; for(var k=0u;k<4u;k++){ let x=-e0[k]/v[k]; if(v[k]>0.){ from0=max(from0,x); } else if(v[k]<0.){ to0=min(to0,x); } }
   if(from0>to0+.00002){ continue; } var x=from0; let q0=r*e0; let dq=r*v; let quick=max(length(dq),1e-3); for(var m=0u;m<16u;m++){ let d=bricksAt(B,q0+dq*x); if(d<.00003){ mask|=1u<<s; if(!hit){ hit=true; t=x-length(i.p); } break; } x+=max(d,.00002)/quick; if(x>to0+.00002){break;} } } }
 let p=i.p+ray*t; let z=project(p); if(!hit||mask==0u||gone(p+F.eye.xyz)){ discard; } return Found(i.tet+1u,mask,clamp(z.z/z.w,0.,1.)); }
`,We=pe+`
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
 let g=normalize(bricksWay(bodies[0],rest,.0018)+vec3f(1e-9)); var more=g-normalize(flat0); more*=min(1.,.3/max(length(more),1e-6)); let gw=more*r; var turn=G*(gw.yzw-gw.x); if(length(turn)>1.6*length(more)){ turn=vec3f(0.); } let n=normalize(normalize(flat1)+turn); // in very thin tetrahedra the map is not stable: then only the normal of the cage
 // The step of the texture for one picture point comes from the ray, not from the next pixel, which can lie in another tetrahedron.
 let flatness=min(dot(p,n),-.12*length(p)); wx=X*2./size.x; wx-=p*dot(wx,n)/flatness; wy=-Y*2./size.y; wy-=p*dot(wy,n)/flatness; let bx=wx*G; let by=wy*G; let dx=vec4f(-bx.x-bx.y-bx.z,bx); let dy=vec4f(-by.x-by.y-by.z,by); gx=vec2f(0.); gy=vec2f(0.);
 // the values of the skin at this place, from the corners of the cage
 var f:Face; var place=vec3f(0.); var out=vec3f(0.); f.uv=vec2f(0.); f.kind=vec4f(0.); f.soft=vec4f(0.); f.more=vec2f(0.); f.fold=vec2f(0.);
 for(var k=0u;k<4u;k++){ let id=u32(still[2u*q[k].x].w); let s=bary[k]; let o=12u*id; let uv=vec2f(fixed[o],fixed[o+1u]); f.uv+=s*uv; gx+=dx[k]*uv; gy+=dy[k]*uv; f.kind+=s*four(o+2u); f.soft+=s*four(o+6u); f.more+=s*vec2f(fixed[o+10u],fixed[o+11u]); place+=s*three(id); out+=s*threeWay(id); f.fold+=s*vec2f(fold[2u*id],fold[2u*id+1u]); }
 f.pos=pos; f.p=p; f.n=n; f.rest=place; f.under=place+.010*normalize(out+vec3f(1e-9)); var shown=mask;
 // Clear skin ends softly above the collar: the field stops there, and its end is not a part of her.
 if(clearOf(24u)<1.){ let end=smoothstep(1.482,1.535,place.y); let t=fract(52.9829189*fract(dot(pos.xy,vec2f(.06711056,.00583715)))); let many=u32(floor(end*4.+t)); shown&=(1u<<min(many,4u))-1u; }
 return seen(faceShade(f,true),depth,shown); }
`;function Ce(r){const c=(l,i)=>l==="tiny"?i==="mm/20."?["gx*size/20.","gy*size/20."]:["R*(gx*size)/27.4","R*(gy*size)/27.4"]:i.startsWith("vec2f(p.x*2.")?["gx*vec2f(2.,1.)","gy*vec2f(2.,1.)"]:["gx","gy"];let f="",n=0;const o=/textureSample\((picture|lines|own|zones|tiny),(edge|wrap),/g;for(let l;l=o.exec(r);){let i=o.lastIndex,x=1;for(;x;){const v=r[i++];x+=v==="("?1:v===")"?-1:0}const p=r.slice(o.lastIndex,i-1);f+=r.slice(n,l.index)+`textureSampleGrad(${l[1]},${l[2]},${p},${c(l[1],p)})`,n=i,o.lastIndex=i}return`var<private> gx:vec2f; var<private> gy:vec2f; var<private> wx:vec3f; var<private> wy:vec3f;
`+(f+r.slice(n)).replace(/dpdx\(uv\)/g,"gx").replace(/dpdy\(uv\)/g,"gy").replace(/dpdx\(p\)/g,"wx").replace(/dpdy\(p\)/g,"wy")}const Le=`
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
 let rest=o+d*t; var n=normalize(bricksWay(B,rest,.0013)*R+ray*1e-9); if(flat){ n=cut.plane.xyz; } let p=ray*t;
 // Bone is matt and slightly warm. Hollows are darker (the distance a little outside the surface). The seams of the skull are fine lines in the shade, with small waves.
 let hollow=clamp(bricksAt(B,rest+normalize(bricksWay(B,rest,.0009))*.0028)/.0026,0.,1.); var ivory=vec3f(.78,.72,.62)*(.95+.05*grain(rest*350.))*(.55+.45*hollow);
 if(i.id==1u&&bodies[SEAMS].more.w>.5){ let wave=vec3f(grain(rest*420.),grain(rest.yzx*420.+7.),grain(rest.zxy*420.+3.))-.5; let fine=max(pixel(p),.0002); ivory*=mix(.62,1.,smoothstep(.0002,.0004+1.2*fine,bricksAt(bodies[SEAMS],rest+wave*.0035)-.00025)); }
 let line=max(1.4*pixel(p),.00025); let inside=mix(vec3f(.90,.86,.74)*(.95+.07*grain(rest*900.)),vec3f(.24,.15,.12),.8*clamp(1.35+bricksAt(B,rest)/line,0.,1.)); var c=give(standard(select(ivory,inside,flat),n,-ray,.92,p+F.eye.xyz,i.pos.xy),${J.bones},p,n,rest,i.pos.xy); if(cut.more.y>.5){ c.c=heat(steps*.3); } let near=p-ray*.0002; let z=project(near);
 if(!hit||gone(p+F.eye.xyz-cut.plane.xyz*.00002)){discard;}
 return seen(c,clamp(z.z/z.w,0.,1.),15u); }
// The cut through the head: distance to the skin gives the layers. The map to the rest pose is the one of the skull, so a moved jaw or cheek is not exact here.
struct Plane{ @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn cutVertex(@builtin(vertex_index) i:u32)->Plane{ let n=cut.plane.xyz; let u=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9))); let v=cross(n,u); let m=pieces[0]; let q=vec4f(.02,1.6,0.,1.); let c=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); let at=c-n*(dot(n,c)-cut.plane.w);
 let s=vec2f(f32(i&1u),f32(i>>1u))*2.-1.; let w=at+(u*s.x+v*s.y)*.26-F.eye.xyz; return Plane(project(w),w); }
@fragment fn cutFragment(i:Plane)->Painted{
 let m=pieces[0]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let rest=R*(i.p+F.eye.xyz-vec3f(m.a.w,m.b.w,m.c.w))/dot(m.a.xyz,m.a.xyz); let d=bricksAt(bodies[0],rest);
 // Like a teaching drawing: pale matt tissue, and a thin line where a layer ends. The line is 1.4 pixels wide.
 let line=max(1.4*pixel(i.p),.00025); let ink=clamp(1.-min(abs(d+line*.5),abs(d+.0016))/line+.35,0.,1.); let c=mix(mix(vec3f(.74,.55,.43),vec3f(.76,.63,.55),smoothstep(.0014,.0018,-d)),vec3f(.24,.15,.12),.8*ink); let out=give(standard(c,cut.plane.xyz,normalize(-i.p),.95,i.p+F.eye.xyz,i.pos.xy),select(${J.skin},${J.muscles},d<-.0016),i.p,cut.plane.xyz,rest,i.pos.xy);
 if(d>=0.||cut.more.x<.5||dot(cut.plane.xyz,F.eye.xyz)<cut.plane.w){discard;} return out; }
`;async function He({device:r,format:c,asset:f,light:n,person:o,data:l,samples:i=4}){const x=GPUBufferUsage,{VERTEX:p,FRAGMENT:v}=GPUShaderStage,s=l.a,m=s.cage.length/3,w=o.dup,F=o.points,B=Math.max(0,l.bodies.findIndex(e=>e.name==="seams")),h=Ee(l.bodies),_=r.limits.maxTextureDimension3D;if(Math.max(...h.size)>_)throw Error("The distance bricks do not fit in this GPU");const u=r.createTexture({label:"Head · distance",size:h.size,dimension:"3d",format:"r8snorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});r.queue.writeTexture({texture:u},h.data,{bytesPerRow:h.size[0],rowsPerImage:h.size[1]},h.size);const k=l.bodies.reduce((e,t)=>e+t.map.length,0),z=new Uint16Array(k+(k&1)),E=new ArrayBuffer(48*l.bodies.length);let M=0;l.bodies.forEach((e,t)=>{z.set(e.map,M),new Float32Array(E,48*t,4).set([...e.lo,e.h]),new Uint32Array(E,48*t+16,4).set([...e.size,M]),new Float32Array(E,48*t+32,4).set([e.band,h.first[t],h.row,+(e.name==="seams")]),M+=e.map.length});const W=new ArrayBuffer(16*s.cage.length),O=new Float32Array(8*s.cage.length),C=e=>e<F?e:w[e-F],L=Uint32Array.from(s.cage,(e,t)=>t);for(let e=0;e<L.length;e+=3)L.subarray(e,e+3).sort((t,a)=>C(s.cage[t])-C(s.cage[a]));L.forEach((e,t)=>{const a=s.cage[e],d=C(a),b=s.out[e],g=s.in[e];new Uint32Array(W,16*t,2).set([a,d]),new Float32Array(W,16*t+8,2).set([b,g]);for(let y=0;y<3;y++)O[8*t+y]=s.rest[3*d+y]-g*s.normal[3*d+y],O[8*t+4+y]=s.rest[3*d+y]+b*s.normal[3*d+y];O[8*t+3]=a});const P=new Float32Array(8),R=new Float32Array(12*l.bodies.length),S=(e,t)=>f("Head · "+e,t,x.STORAGE),Q=f("Head · cut",P,x.UNIFORM),Z=S("bones",R),H=[u.createView(),r.createSampler({magFilter:"linear",minFilter:"linear"}),S("maps",z),Q,S("bodies",new Uint8Array(E))],I=[S("rest",O),r.createBuffer({label:"Head · corners",size:32*s.cage.length,usage:x.STORAGE})],me=[o.moving[0],o.moving[1],o.still,o.moving[2]],ye=(e,t)=>t instanceof GPUSampler?{sampler:{}}:t instanceof GPUBuffer?{buffer:{type:e===3?"uniform":"read-only-storage"}}:{texture:t.many??{sampleType:"float",viewDimension:"3d"}},D=r.createBindGroupLayout({entries:[]}),V=r.createBindGroup({layout:D,entries:[]}),N=e=>{const t=r.createBindGroupLayout({entries:e.map((a,d)=>({binding:d,visibility:p|v,...ye(d,a)}))});return{layout:t,group:r.createBindGroup({layout:t,entries:e.map((a,d)=>({binding:d,resource:ve(a)}))})}},ve=e=>e instanceof GPUBuffer?{buffer:e}:e.view??e,ee=N([...H,...I]),$=N([...H,Z]),xe=["faceFragment","smoothFragment"].join("|"),j=async e=>{const t=r.createShaderModule({label:"Head · distance",code:e}),a=(await t.getCompilationInfo()).messages.find(d=>d.type==="error");if(a)throw Error("Head field "+a.lineNum+":"+a.linePos+" "+a.message);return t},te=n.wgsl+(/fn project\(/.test(n.wgsl)?"":Te);let T=[0,0],G={},X=null;const re=(e,t)=>{if(T[0]===e&&T[1]===t)return;T=[e,t],G.id?.destroy(),G.depth?.destroy();const a=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING;G={id:r.createTexture({label:"Head · number",size:T,format:"r16uint",sampleCount:i,usage:a}),depth:r.createTexture({label:"Head · depth",size:T,format:"depth32float",sampleCount:i,usage:a})},X=N([...H,...I,...me,{view:G.id.createView(),many:{sampleType:"uint",multisampled:!0}},{view:G.depth.createView(),many:{sampleType:"depth",multisampled:!0}}])};re(4,4);const Y=await r.createComputePipelineAsync({label:"Head · corners",layout:"auto",compute:{module:await j(_e(Se)),entryPoint:"placeAll"}}),he=[r.createBindGroup({layout:Y.getBindGroupLayout(0),entries:[S("cage",new Uint8Array(W)),o.moving[0],o.moving[1],o.still,I[1]].map((e,t)=>({binding:t,resource:{buffer:e}}))}),r.createBindGroup({layout:Y.getBindGroupLayout(1),entries:[{binding:0,resource:{buffer:o.values}}]})],ae=await j(te+K+Me),be=await r.createRenderPipelineAsync({label:"Head · find",layout:r.createPipelineLayout({bindGroupLayouts:[n.layout,D,ee.layout]}),vertex:{module:ae,entryPoint:"shellVertex"},fragment:{module:ae,entryPoint:"findFragment",targets:[{format:"r16uint"}]},primitive:{cullMode:"back"},multisample:{count:i},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}}),ne=async(e,t,a)=>{const d=o.wgsl(e).replace(new RegExp(`@fragment fn (?!${o.fragment})(${xe})\\(`),"@fragment fn other(").replace("@fragment fn "+o.fragment+"(i:Face,@builtin(front_facing) front:bool)->Painted","fn faceShade(i:Face,front:bool)->Painted");if(!d.includes("fn faceShade"))throw Error("The skin shader changed: skin-shell.js needs its fragment stage");const b=async(we,ke,ze,Ae)=>{const ie=await j(ze),Fe=r.createPipelineLayout({bindGroupLayouts:[n.layout,we,ke,...a?[a]:[]]});return Promise.all(Ae.map(([Be,se,Ge])=>r.createRenderPipelineAsync({label:"Head · "+se,layout:Fe,vertex:{module:ie,entryPoint:Be},fragment:{module:ie,entryPoint:se,targets:t},primitive:Ge,multisample:{count:i},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}})))},[g,y]=await Promise.all([b(o.group.layout,X.layout,Ce(d)+K+ue(!!a)+We,[["wholeVertex","colourFragment",{}]]),b(D,$.layout,te+e+K+ue(!!a)+Le.replaceAll("SEAMS",B+"u"),[["boneVertex","boneFragment",{cullMode:"front"}],["cutVertex","cutFragment",{topology:"triangle-strip"}]])]);return{skin:g[0],bone:y[0],cut:y[1]}},ge=await ne(Pe,[{format:c}]);let q=null;const oe=(e,t,a)=>{const d=l.bodies.length-1-(B>0);d&&(a.skull||a.neck)&&(!a.skin||P[4]||t===q)&&(e.setBindGroup(1,V),e.setBindGroup(2,$.group),e.setPipeline(t.bone),a.skull&&e.draw(36,2,0,1),a.neck&&e.draw(36,d-2,0,3)),a.skin&&(P[4]&&(e.setBindGroup(1,V),e.setBindGroup(2,$.group),e.setPipeline(t.cut),e.draw(4)),e.setPipeline(t.skin),e.setBindGroup(1,o.group.group),e.setBindGroup(2,X.group),e.draw(3))};return{bricks:h.bricks,bytes:h.data.length+z.byteLength,tetrahedra:3*m,shows:{skin:1,skull:1,neck:1},look({plane:e=null,steps:t=!1,stop:a=0}={}){P.set([...e??[0,0,0,0],e?1:0,t?1:0,a,0]),r.queue.writeBuffer(Q,0,P)},update(e,t){l.bodies.forEach((a,d)=>{const b=e.subarray(12*a.matrix,12*a.matrix+12);if(a.name!=="mandible"||!t)return void R.set(b,12*d);for(let g=0;g<3;g++)for(let y=0;y<4;y++)R[12*d+4*g+y]=b[4*g]*t[y]+b[4*g+1]*t[4+y]+b[4*g+2]*t[8+y]+(y===3?b[4*g+3]:0)}),r.queue.writeBuffer(Z,0,R)},prepare(e,t,a){if(!this.shows.skin)return;re(t,a);const d=e.beginComputePass({label:"Head · corners"});d.setPipeline(Y),he.forEach((g,y)=>d.setBindGroup(y,g)),d.dispatchWorkgroups(Math.ceil(s.cage.length/64)),d.end();const b=e.beginRenderPass({label:"Head · find",colorAttachments:[{view:G.id.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}],depthStencilAttachment:{view:G.depth.createView(),depthLoadOp:"clear",depthStoreOp:"store",depthClearValue:0}});b.setPipeline(be),b.setBindGroup(0,n.bindGroup),b.setBindGroup(1,V),b.setBindGroup(2,ee.group),b.draw(36*m),b.end()},render(e){e.setBindGroup(0,n.bindGroup),oe(e,ge,this.shows)},async paintWith({wgsl:e,layout:t,targets:a}){q=await ne(e,a,t)},band:s.band,get cutting(){return P[4]>0},get layered(){return!!q},renderLayered(e,t,a){q&&(e.setBindGroup(0,n.bindGroup),e.setBindGroup(3,a),oe(e,q,t))}}}const ce=async r=>{if(!le[r])return null;const c=await fetch(le[r]);if(!c.ok)throw Error("The distance field of the head did not load.");return Ue(await c.arrayBuffer())},Ie=[.93,.8,.65,.5,.36,.22,.1],fe=1,de=16,U=110;function De(r){const c=new Float32Array(12*(U+r.length));return f=>(c.set(f.subarray(0,12*U)),r.forEach((n,o)=>{const l=Ie[o],i=f.subarray(12*fe,12*fe+12),x=f.subarray(12*de,12*de+12),p=Array.from(i,(u,k)=>u+l*(x[k]-u)),v=Math.hypot(i[0],i[4],i[8]),s=u=>[p[u],p[4+u],p[8+u]],m=u=>{const k=Math.hypot(...u);return u.map(z=>z/k)},w=m(s(0)),F=s(1),B=w.reduce((u,k,z)=>u+k*F[z],0),h=m(F.map((u,k)=>u-B*w[k])),_=[w[1]*h[2]-w[2]*h[1],w[2]*h[0]-w[0]*h[2],w[0]*h[1]-w[1]*h[0]];for(let u=0;u<3;u++){const k=p[4*u]*n[0]+p[4*u+1]*n[1]+p[4*u+2]*n[2]+p[4*u+3],z=[w[u]*v,h[u]*v,_[u]*v];c.set([...z,k-z[0]*n[0]-z[1]*n[1]-z[2]*n[2]],12*(U+o)+4*u)}}),c)}async function Xe(r,c,f){const[n,o]=await Promise.all([ce("ana-head-skin.bin"),ce("ana-head-bones.bin")]),l=c.face.rest;if(!n)throw Error("No data for the skin of the head");let i=0;for(let m=0;m<n.a.base.length;m++)i=Math.max(i,Math.abs(n.a.base[m]-l[m]));if(i>5e-4)throw Error("The distance field is of an older face ("+(1e3*i).toFixed(1)+" mm away): run scripts/layers/head-sdf.mjs");o?.bodies.forEach(m=>{m.name.startsWith("neck ")&&(m.matrix=U+ +m.name.slice(5)-1)});const x={...n,bodies:[...n.bodies,...o?.bodies??[]]},p=await He({...r,person:c.surface,data:x}),v=o&&De(o.neck),s=new Float32Array(12);return Object.assign(p,{bones:!!o,move:p.update,update(){const m=c.surface.jaw,w=m.elements??m;for(let F=0;F<3;F++)for(let B=0;B<4;B++)s[4*F+B]=w[4*B+F];p.move(v?v(c.matrices):c.matrices,s)}})}export{Xe as createHeadField};
