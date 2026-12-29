// Head and neck as signed distance, drawn by rays (WebGPU). The distance is in the rest pose (brick-sdf.js). A cage of thin prisms round the skin, three
// tetrahedra each, follows the points of the face (25 pairs of muscles, jaw, neck). In one tetrahedron the map from the world to the rest pose is linear: the
// ray goes through it and marches there. Skull, jaw bone and neck bones are stiff: each has its own bricks and one matrix. Record: docs/people-body/body-sdf.md.
import { brickAtlas, brickWGSL } from '../brick-sdf.js'
import { DIRECT, N } from '../ana/look.js'
import { personWGSL } from '../ana/skin.js'
import { projectionWGSL } from '../planet-light.js'

// The end of a fragment: what give() of look.js makes, and the depth of the place that the ray hit.
export const seenWGSL = (layers) => layers
  ? 'struct Seen{ @location(0) c:vec4f, @location(1) layer:u32, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }\nfn seen(a:Painted,d:f32,m:u32)->Seen{ return Seen(a.c,a.layer,a.mask&m,d); }\nfn openBy(layer:u32)->vec4f{ return K[layer][2]; }\n'
  : 'struct Seen{ @location(0) c:vec4f, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }\nfn seen(a:Painted,d:f32,m:u32)->Seen{ return Seen(a.c,m,d); }\nfn openBy(layer:u32)->vec4f{ return vec4f(0.); }\n'
const TYPES = { Uint8Array, Uint16Array, Uint32Array, Int8Array, Float32Array }
/** bytes: ana-head-skin.bin (or a file of bones in the same format), packed with gzip (scripts/layers/head-sdf.mjs). */
export async function readHeadSdf(bytes) {
  const b = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), view = new DataView(b)
  if (view.getUint32(0) !== 0x4c475331) throw Error('Not a distance file')
  const size = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, size))), a = {}
  for (const [k, [at, n, type]] of Object.entries(head.arrays)) a[k] = new TYPES[type](b, 8 + size + at, n)
  head.bodies.forEach((body, i) => { body.map = a['map' + i]; body.kept = Array.from({ length: body.count }, (_, j) => a['bricks' + i].subarray(729 * j, 729 * j + 729)) })
  return { ...head, a }
}

const common = brickWGSL(2, 0, 1, 2) + /* wgsl */ `
struct Cut{ plane:vec4f, more:vec4f } // plane: the side with dot(n,p)>w is taken away. more: on, steps shown, last stage for the measurement of time
@group(2) @binding(3) var<uniform> cut:Cut;
@group(2) @binding(4) var<storage,read> bodies:array<Bricks>;
fn pixel(d:vec3f)->f32{ return 2.*dot(d,F.fw.xyz)*F.fw.w/F.params.y; }
fn gone(p:vec3f)->bool{ return cut.more.x>.5&&dot(cut.plane.xyz,p)>cut.plane.w; }
fn heat(n:f32)->vec4f{ let x=n/24.; return vec4f(x,1.-abs(2.*x-1.),1.-x,1.); }
`
// Corner of a prism: 0 to 2 inside, 3 to 5 outside. The corners of each prism are in the order of the point numbers, so the tetrahedra of neighbours fit.
const tetWGSL = `
fn cornerOf(tet:u32,k:u32)->vec2u{ let T=array<u32,12>(0u,1u,2u,5u, 0u,1u,4u,5u, 0u,3u,4u,5u); let v=T[4u*(tet%3u)+k]; return vec2u(3u*(tet/3u)+v%3u,v/3u); }
fn restOf(q:vec2u)->vec3f{ return still[2u*q.x+q.y].xyz; }
fn placedOf(q:vec2u)->vec3f{ return placed[2u*q.x+q.y].xyz-F.eye.xyz; }
`
// First step, once for each picture: the place of each corner of the cage in the world.
const placeCode = (person) => person + /* wgsl */ `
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
`
// Second step: which tetrahedron does the ray of a sample hit, and at which depth. Four samples, no colour.
const findCode = tetWGSL + /* wgsl */ `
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
`
// Third step, in the picture: colour, once for each pixel. The samples that the head covers make the mask, so edges stay smooth.
const colourCode = tetWGSL + /* wgsl */ `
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
 let flatness=min(dot(p,n),-.12*length(p)); wx=X*2./size.x; wx-=p*dot(wx,n)/flatness; wy=-Y*2./size.y; wy-=p*dot(wy,n)/flatness; let bx=wx*G; let by=wy*G; let dx=vec4f(-bx.x-bx.y-bx.z,bx); let dy=vec4f(-by.x-by.y-by.z,by); gx=vec2f(0.); gy=vec2f(0.); rx=vec3f(0.); ry=vec3f(0.);
 // the values of the skin at this place, from the corners of the cage
 var f:Face; var place=vec3f(0.); var out=vec3f(0.); f.uv=vec2f(0.); f.kind=vec4f(0.); f.soft=vec4f(0.); f.more=vec2f(0.); f.fold=vec2f(0.);
 for(var k=0u;k<4u;k++){ let id=u32(still[2u*q[k].x].w); let s=bary[k]; let o=12u*id; let uv=vec2f(fixed[o],fixed[o+1u]); f.uv+=s*uv; gx+=dx[k]*uv; gy+=dy[k]*uv; f.kind+=s*four(o+2u); f.soft+=s*four(o+6u); f.more+=s*vec2f(fixed[o+10u],fixed[o+11u]); { let at=three(id); place+=s*at; rx+=dx[k]*at; ry+=dy[k]*at; } out+=s*threeWay(id); f.fold+=s*vec2f(fold[2u*id],fold[2u*id+1u]); }
 f.pos=pos; f.p=p; f.n=n; f.rest=place; f.under=place+.010*normalize(out+vec3f(1e-9)); var shown=mask;
 // Clear skin ends softly above the collar: the field stops there, and its end is not a part of her.
 if(clearOf(${N.skin})<1.&&!exposedTissue()){ let end=smoothstep(1.482,1.535,place.y); let t=fract(52.9829189*fract(dot(pos.xy,vec2f(.06711056,.00583715)))); let many=u32(floor(end*4.+t)); shown&=(1u<<min(many,4u))-1u; }
 return seen(faceShade(f,true),depth,shown); }
`
/** The second step for the skin: face, the shader of the mesh of the face, with its fragment stage as a function. */
export function shellWGSL(face, fragment, layers) {
  const text = face.replace(new RegExp(`@fragment fn (?!${fragment})(faceFragment|smoothFragment)\\(`), '@fragment fn other(').replace('@fragment fn ' + fragment + '(i:Face,@builtin(front_facing) front:bool)->Painted', 'fn faceShade(i:Face,front:bool)->Painted')
  if (!text.includes('fn faceShade')) throw Error('The skin shader changed: skin-shell.js needs its fragment stage')
  return withSteps(text) + common + seenWGSL(layers) + colourCode
}
/** The skin shader with texture steps that the caller gives (gx, gy: of uv; wx, wy: of the place in the world; rx, ry: of the place at rest) in place of differences between pixels. */
export function withSteps(text) {
  const step = (name, at) => (name === 'tiny' ? (at.startsWith('mm/20.') ? ['gx*size/20.', 'gy*size/20.'] : at.startsWith('mm*R/83.') ? ['(gx*size)*R/83.', '(gy*size)*R/83.'] : ['R*(gx*size)/27.4', 'R*(gy*size)/27.4']) : at.startsWith('vec2f(p.x*2.') ? ['gx*vec2f(2.,1.)', 'gy*vec2f(2.,1.)'] : ['gx', 'gy'])
  let out = '', i = 0; const start = /textureSample(Bias)?\((picture|lines|own|zones|tiny),(edge|wrap),/g
  for (let m; (m = start.exec(text)); ) { let k = start.lastIndex, deep = 1; while (deep) { const c = text[k++]; deep += c === '(' ? 1 : c === ')' ? -1 : 0 } let at = text.slice(start.lastIndex, k - 1), wide = ''; if (m[1]) { const c = at.lastIndexOf(','); wide = '*' + (2 ** +at.slice(c + 1)).toFixed(3); at = at.slice(0, c) } // a bias of the level is a longer step
    out += text.slice(i, m.index) + `textureSampleGrad(${m[2]},${m[3]},${at},${step(m[2], at).map((g) => (wide ? `(${g})${wide}` : g))})`; i = k; start.lastIndex = k }
  return 'var<private> gx:vec2f; var<private> gy:vec2f; var<private> wx:vec3f; var<private> wy:vec3f; var<private> rx:vec3f; var<private> ry:vec3f;\n' + (out + text.slice(i)).replace('vec2f(dpdxFine(h0),dpdyFine(h0))', '(vec2f(smoothHeight(uv+gx,amp),smoothHeight(uv+gy,amp))-h0)').replace(/dpdx\(uv\)/g, 'gx').replace(/dpdy\(uv\)/g, 'gy').replace(/dpdx\(p\)/g, 'wx').replace(/dpdy\(p\)/g, 'wy').replace(/fwidth\(body\)/g, '((abs(wx)+abs(wy))*P.e.z*1000.)').replace(/dpdx\(body\)/g, '(wx*P.e.z*1000.)').replace(/dpdy\(body\)/g, '(wy*P.e.z*1000.)').replace(/fwidth\(q\.z\)/g, '(abs(rx.z)+abs(ry.z))').replace(/fwidth\(mm\)/g, '((abs(gx)+abs(gy))*size)')
}
export const grainWGSL = `fn grain(x:vec3f)->f32{ let i=floor(x); let f=fract(x); let u=f*f*(3.-2.*f); var s=0.; for(var k=0u;k<8u;k++){ let o=vec3f(f32(k&1u),f32((k>>1u)&1u),f32(k>>2u)); let q=fract((i+o)*.3183099+.1)*17.; let w=mix(1.-u,u,o); s+=w.x*w.y*w.z*fract(q.x*q.y*q.z*(q.x+q.y+q.z)); } return s; }
`
// Depth of the head bones as the lamp sees them (light.js). One march, no colour.
const castCode = /* wgsl */ `
struct Piece{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
struct Rows{ a:vec4f, b:vec4f, c:vec4f }
@group(2) @binding(5) var<storage,read> pieces:array<Rows>;
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Piece{
 let B=bodies[id]; let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i];
 let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.,1.); let m=pieces[id]; let w=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); return Piece(shadowPoint(w),w,id); }
@fragment fn castFragment(i:Piece)->@builtin(frag_depth) f32{
 let B=bodies[i.id]; let m=pieces[i.id]; let ray=normalize(L.sz.xyz); let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let k2=dot(m.a.xyz,m.a.xyz); let o=R*(i.p-ray*2.-vec3f(m.a.w,m.b.w,m.c.w))/k2; let d=R*ray/k2;
 let hi=B.lo.xyz+vec3f(B.size.xyz)*B.lo.w*8.; let s=select(d,vec3f(1e-9),abs(d)<vec3f(1e-9)); let t0=(B.lo.xyz-o)/s; let t1=(hi-o)/s; let a=min(t0,t1); let e=max(t0,t1); var t=max(a.x,max(a.y,a.z))+1e-5; let end=min(e.x,min(e.y,e.z)); var hit=false; let cell=B.lo.w*8.;
 for(var n=0u;n<160u;n++){ if(t>end){break;} let p=o+d*t; let c=vec3u(clamp(floor((p-B.lo.xyz)/cell),vec3f(0.),vec3f(B.size.xyz)-1.)); let id=brickId(B,c); if(id==1u){ hit=true; break; }
  if(id==0u){ let w=B.lo.xyz+(vec3f(c)+select(vec3f(0.),vec3f(1.),s>vec3f(0.)))*cell; let x=(w-o)/s; t=max(t,min(x.x,min(x.y,x.z)))+1e-5; continue; }
  let v=bricksAt(B,p); if(v<.0005){ hit=true; break; } t+=max(v*.95,.0003); }
 if(!hit){discard;} return shadowPoint(i.p+ray*(t-2.)).z; }
`
const boneCode = grainWGSL + /* wgsl */ `
const GHOST=64u;
struct Piece{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32, @location(2) @interpolate(flat) ghost:u32 }
struct Rows{ a:vec4f, b:vec4f, c:vec4f }
@group(2) @binding(5) var<storage,read> pieces:array<Rows>;
@vertex fn boneVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) which:u32)->Piece{ let id=which%GHOST;
 let B=bodies[id]; let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[i];
 let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.,1.); let m=pieces[id]; let w=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q))-F.eye.xyz; return Piece(project(w),w,id,which/GHOST); }
@fragment fn boneFragment(i:Piece)->Seen{
 let B=bodies[i.id]; let m=pieces[i.id]; let ray=normalize(i.p); let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let k2=dot(m.a.xyz,m.a.xyz); let off=vec3f(m.a.w,m.b.w,m.c.w);
 let o=R*(F.eye.xyz-off)/k2; let d=R*ray/k2; let hi=B.lo.xyz+vec3f(B.size.xyz)*B.lo.w*8.; let s=select(d,vec3f(1e-9),abs(d)<vec3f(1e-9)); let t0=(B.lo.xyz-o)/s; let t1=(hi-o)/s; let a=min(t0,t1); let e=max(t0,t1);
 var t=max(max(a.x,max(a.y,a.z)),0.)+1e-5; var end=min(e.x,min(e.y,e.z)); var flat=false; var side=cut.plane.xyz;
 if(cut.more.x>.5){ let side=dot(cut.plane.xyz,F.eye.xyz)-cut.plane.w; let run=dot(cut.plane.xyz,ray); if(side>0.){ if(run<0.){ let x=-side/run; if(x>t){ t=x; flat=true; } } else { t=1e9; } } }
 // The cut of the layer: this body begins at the plane. The side that is cut away, when it stays partly clear, is a second drawing (ghost).
 let open=openBy(${N.bones}); if(any(open.xyz!=vec3f(0.))){ let g=dot(open.xyz,o)-open.w; let run=dot(open.xyz,d); let x=select(1e9,-g/run,run*g<0.); if((g>0.)==(i.ghost==1u)){ end=min(end,x); } else if(x>t){ t=x; flat=i.ghost==0u; side=normalize(open.xyz*R); } }
 var hit=false; let cell=B.lo.w*8.; var steps=0.;
 for(var n=0u;n<160u;n++){ if(t>end){break;} steps+=1.; let p=o+d*t; let c=vec3u(clamp(floor((p-B.lo.xyz)/cell),vec3f(0.),vec3f(B.size.xyz)-1.)); let id=brickId(B,c);
  if(id==1u){ hit=true; break; }
  if(id==0u){ let w=B.lo.xyz+(vec3f(c)+select(vec3f(0.),vec3f(1.),s>vec3f(0.)))*cell; let x=(w-o)/s; t=max(t,min(x.x,min(x.y,x.z)))+1e-5; flat=false; continue; }
  let v=bricksAt(B,p); if(v<.00005){ hit=true; break; } flat=false; t+=max(v*.95,.0001); }
 let rest=o+d*t; var n=normalize(bricksWay(B,rest,.0013)*R+ray*1e-9); if(flat){ n=side; } let p=ray*t;
 // Bone is matt and slightly warm. Hollows are darker (the distance a little outside the surface). The seams of the skull are fine lines in the shade, with small waves.
 let hollow=clamp(bricksAt(B,rest+normalize(bricksWay(B,rest,.0009))*.0028)/.0026,0.,1.); var ivory=vec3f(.78,.72,.62)*(.95+.05*grain(rest*350.))*(.55+.45*hollow);
 if(i.id==1u&&bodies[SEAMS].more.w>.5){ let wave=vec3f(grain(rest*420.),grain(rest.yzx*420.+7.),grain(rest.zxy*420.+3.))-.5; let fine=max(pixel(p),.0002); ivory*=mix(.62,1.,smoothstep(.0002,.0004+1.2*fine,bricksAt(bodies[SEAMS],rest+wave*.0035)-.00025)); }
 let line=max(1.4*pixel(p),.00025); let inside=mix(vec3f(.90,.86,.74)*(.95+.07*grain(rest*900.)),vec3f(.24,.15,.12),.8*clamp(1.35+bricksAt(B,rest)/line,0.,1.)); var c=give(standard(select(ivory,inside,flat),n,-ray,.92,p+F.eye.xyz,i.pos.xy),${N.bones},p,n,rest-normalize(open.xyz+vec3f(1e-9))*select(.0001,-.0001,i.ghost==1u)*step(.5,length(open.xyz)),i.pos.xy); if(cut.more.y>.5){ c.c=heat(steps*.3); } let near=p-ray*.0002; let z=project(near);
 if(!hit||gone(p+F.eye.xyz-cut.plane.xyz*.00002)){discard;}
 return seen(c,clamp(z.z/z.w,0.,1.),15u); }
// The cut through the head: distance to the skin gives the layers. The map to the rest pose is the one of the skull, so a moved jaw or cheek is not exact here.
struct Plane{ @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn cutVertex(@builtin(vertex_index) i:u32)->Plane{ let n=cut.plane.xyz; let u=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9))); let v=cross(n,u); let m=pieces[0]; let q=vec4f(.02,1.6,0.,1.); let c=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); let at=c-n*(dot(n,c)-cut.plane.w);
 let s=vec2f(f32(i&1u),f32(i>>1u))*2.-1.; let w=at+(u*s.x+v*s.y)*.26-F.eye.xyz; return Plane(project(w),w); }
@fragment fn cutFragment(i:Plane)->Painted{
 let m=pieces[0]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let rest=R*(i.p+F.eye.xyz-vec3f(m.a.w,m.b.w,m.c.w))/dot(m.a.xyz,m.a.xyz); let d=bricksAt(bodies[0],rest);
 // Like a teaching drawing: pale matt tissue, and a thin line where a layer ends. The line is 1.4 pixels wide.
 let line=max(1.4*pixel(i.p),.00025); let ink=clamp(1.-min(abs(d+line*.5),abs(d+.0016))/line+.35,0.,1.); let c=mix(mix(vec3f(.74,.55,.43),vec3f(.76,.63,.55),smoothstep(.0014,.0018,-d)),vec3f(.24,.15,.12),.8*ink); let out=give(standard(c,cut.plane.xyz,normalize(-i.p),.95,i.p+F.eye.xyz,i.pos.xy),select(${N.skin},${N.muscles},d<-.0016),i.p,cut.plane.xyz,rest,i.pos.xy);
 if(d>=0.||cut.more.x<.5||dot(cut.plane.xyz,F.eye.xyz)<cut.plane.w){discard;} return out; }
`

/**
 * person: { moving: [place, normal, fold], still, group: { layout, group }, wgsl } of src/engine/ana/person.js; the buffers have the usage STORAGE.
 * light: src/engine/ana/light.js. data: readHeadSdf().
 */
export async function headField({ device, format, asset, light, person, data, samples = 4 }) {
  const U = GPUBufferUsage, { VERTEX: V, FRAGMENT: S } = GPUShaderStage, a = data.a, count = a.cage.length / 3, dup = person.dup, n = person.points
  const seams = Math.max(0, data.bodies.findIndex((b) => b.name === 'seams')) // the last body: not drawn, only read
  const atlas = brickAtlas(data.bodies), limit = device.limits.maxTextureDimension3D
  if (Math.max(...atlas.size) > limit) throw Error('The distance bricks do not fit in this GPU')
  const texture = device.createTexture({ label: 'Head · distance', size: atlas.size, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  device.queue.writeTexture({ texture }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const total = data.bodies.reduce((s, b) => s + b.map.length, 0), maps = new Uint16Array(total + (total & 1)), head = new ArrayBuffer(48 * data.bodies.length); let at = 0
  data.bodies.forEach((b, i) => { maps.set(b.map, at); new Float32Array(head, 48 * i, 4).set([...b.lo, b.h]); new Uint32Array(head, 48 * i + 16, 4).set([...b.size, at]); new Float32Array(head, 48 * i + 32, 4).set([b.band, atlas.first[i], atlas.row, +(b.name === 'seams')]); at += b.map.length })
  const corners = new ArrayBuffer(16 * a.cage.length), still = new Float32Array(8 * a.cage.length), base = (id) => (id < n ? id : dup[id - n]), order = Uint32Array.from(a.cage, (_, i) => i)
  for (let i = 0; i < order.length; i += 3) order.subarray(i, i + 3).sort((x, y) => base(a.cage[x]) - base(a.cage[y]))
  order.forEach((from, i) => { const id = a.cage[from], q = base(id), high = a.out[from], low = a.in[from]; new Uint32Array(corners, 16 * i, 2).set([id, q]); new Float32Array(corners, 16 * i + 8, 2).set([high, low]); for (let k = 0; k < 3; k++) { still[8 * i + k] = a.rest[3 * q + k] - low * a.normal[3 * q + k]; still[8 * i + 4 + k] = a.rest[3 * q + k] + high * a.normal[3 * q + k] } still[8 * i + 3] = id })
  const cut = new Float32Array(8), rows = new Float32Array(12 * data.bodies.length), store = (l, d) => asset('Head · ' + l, d, U.STORAGE), cutBuffer = asset('Head · cut', cut, U.UNIFORM), rowBuffer = store('bones', rows)
  const shared = [texture.createView(), device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), store('maps', maps), cutBuffer, store('bodies', new Uint8Array(head))], places = [store('rest', still), device.createBuffer({ label: 'Head · corners', size: 32 * a.cage.length, usage: U.STORAGE })], values = [person.moving[0], person.moving[1], person.still, person.moving[2]]
  const kind = (b, r) => (r instanceof GPUSampler ? { sampler: {} } : r instanceof GPUBuffer ? { buffer: { type: b === 3 ? 'uniform' : 'read-only-storage' } } : { texture: r.many ?? { sampleType: 'float', viewDimension: '3d' } })
  const empty = device.createBindGroupLayout({ entries: [] }), nothing = device.createBindGroup({ layout: empty, entries: [] })
  const place = (list) => { const layout = device.createBindGroupLayout({ entries: list.map((r, b) => ({ binding: b, visibility: V | S, ...kind(b, r) })) }); return { layout, group: device.createBindGroup({ layout, entries: list.map((r, binding) => ({ binding, resource: texel(r) })) }) } }
  const texel = (r) => (r instanceof GPUBuffer ? { buffer: r } : r.view ?? r), ofFind = place([...shared, ...places]), ofBone = place([...shared, rowBuffer])
  // out: the text with give(). table: the layout of the numbers of the layers, or nothing for the usual picture.
  const check = async (code) => { const module = device.createShaderModule({ label: 'Head · distance', code }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Head field ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message); return module }
  const world = light.wgsl + (/fn project\(/.test(light.wgsl) ? '' : projectionWGSL)
  // the two textures of the second step, as large as the picture
  let size = [0, 0], view = {}, ofSkin = null
  const sized = (w, h) => {
    if (size[0] === w && size[1] === h) return
    size = [w, h]; view.id?.destroy(); view.depth?.destroy(); const usage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    view = { id: device.createTexture({ label: 'Head · number', size, format: 'r16uint', sampleCount: samples, usage }), depth: device.createTexture({ label: 'Head · depth', size, format: 'depth32float', sampleCount: samples, usage }) }
    ofSkin = place([...shared, ...places, ...values, { view: view.id.createView(), many: { sampleType: 'uint', multisampled: true } }, { view: view.depth.createView(), many: { sampleType: 'depth', multisampled: true } }])
  }
  sized(4, 4)
  const placeAll = await device.createComputePipelineAsync({ label: 'Head · corners', layout: 'auto', compute: { module: await check(placeCode(personWGSL)), entryPoint: 'placeAll' } })
  const cageGroups = [device.createBindGroup({ layout: placeAll.getBindGroupLayout(0), entries: [store('cage', new Uint8Array(corners)), person.moving[0], person.moving[1], person.still, places[1]].map((buffer, binding) => ({ binding, resource: { buffer } })) }), device.createBindGroup({ layout: placeAll.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: person.values } }] })]
  const findModule = await check(world + common + findCode)
  const find = await device.createRenderPipelineAsync({ label: 'Head · find', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, empty, ofFind.layout] }), vertex: { module: findModule, entryPoint: 'shellVertex' }, fragment: { module: findModule, entryPoint: 'findFragment', targets: [{ format: 'r16uint' }] }, primitive: { cullMode: 'back' }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } })
  const paint = async (out, targets, table) => {
    const face = shellWGSL(person.wgsl(out), person.fragment, !!table)
    const make = async (first, layout, code, pipes) => {
      const module = await check(code), all = device.createPipelineLayout({ bindGroupLayouts: [light.layout, first, layout, ...(table ? [table] : [])] })
      return Promise.all(pipes.map(([v, f, primitive]) => device.createRenderPipelineAsync({ label: 'Head · ' + f, layout: all, vertex: { module, entryPoint: v }, fragment: { module, entryPoint: f, targets }, primitive, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } })))
    }
    const [skin, bone] = await Promise.all([
      make(person.group.layout, ofSkin.layout, face, [['wholeVertex', 'colourFragment', {}]]),
      make(empty, ofBone.layout, world + out + common + seenWGSL(!!table) + boneCode.replaceAll('SEAMS', seams + 'u'), [['boneVertex', 'boneFragment', { cullMode: 'front' }], ['cutVertex', 'cutFragment', { topology: 'triangle-strip' }]])])
    return { skin: skin[0], bone: bone[0], cut: bone[1] }
  }
  const usual = await paint(DIRECT, [{ format }]); let layers = null
  const castModule = await check(light.shadowWgsl + common.replace(/fn pixel.*\n/, '') + castCode), cast = await device.createRenderPipelineAsync({ label: 'Head · shadow of the bones', layout: device.createPipelineLayout({ bindGroupLayouts: [light.shadowLayout, empty, ofBone.layout] }), vertex: { module: castModule, entryPoint: 'castVertex' }, fragment: { module: castModule, entryPoint: 'castFragment', targets: [] }, primitive: { cullMode: 'front' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
  const draw = (pass, pipes, on) => {
    const pieces = data.bodies.length - 1 - (seams > 0)
    if (pieces && (on.skull || on.neck) && (!on.skin || cut[4] || pipes === layers)) { /* behind closed skin nobody sees them */ pass.setBindGroup(1, nothing); pass.setBindGroup(2, ofBone.group); pass.setPipeline(pipes.bone); for (const from of on.ghost && pipes === layers ? [0, 64] : [0]) { if (on.skull) pass.draw(36, 2, 0, from + 1); if (on.neck) pass.draw(36, pieces - 2, 0, from + 3) } }
    if (!on.skin) return
    if (cut[4]) { pass.setBindGroup(1, nothing); pass.setBindGroup(2, ofBone.group); pass.setPipeline(pipes.cut); pass.draw(4) }
    pass.setPipeline(pipes.skin); pass.setBindGroup(1, person.group.group); pass.setBindGroup(2, ofSkin.group); pass.draw(3)
  }
  return {
    bricks: atlas.bricks, bytes: atlas.data.length + maps.byteLength, tetrahedra: 3 * count, shows: { skin: 1, skull: 1, neck: 1 },
    /** plane: [x, y, z, w] in the world: what lies on the side of the normal is taken away; null: no cut. steps: show the number of steps as a colour. stop: 3 only the tetrahedra, 2 also the march, 0 all (to measure the time of each). */
    look({ plane = null, steps = false, stop = 0 } = {}) { cut.set([...(plane ?? [0, 0, 0, 0]), plane ? 1 : 0, steps ? 1 : 0, stop, 0]); device.queue.writeBuffer(cutBuffer, 0, cut) },
    /** M: 12 numbers for each matrix of layer-rig.js. jaw: 12 numbers, the jaw joint in the frame of the resting head. */
    update(M, jaw) {
      data.bodies.forEach((b, i) => {
        const m = M.subarray(12 * b.matrix, 12 * b.matrix + 12)
        if (b.name !== 'mandible' || !jaw) return void rows.set(m, 12 * i)
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[12 * i + 4 * r + c] = m[4 * r] * jaw[c] + m[4 * r + 1] * jaw[4 + c] + m[4 * r + 2] * jaw[8 + c] + (c === 3 ? m[4 * r + 3] : 0)
      })
      device.queue.writeBuffer(rowBuffer, 0, rows)
    },
    /** Before the picture pass, after the face buffers of this picture are written: corners, then the tetrahedron and the depth for each sample. */
    prepare(cmd, width, height) {
      if (!this.shows.skin) return
      sized(width, height); const c = cmd.beginComputePass({ label: 'Head · corners' }); c.setPipeline(placeAll); cageGroups.forEach((g, i) => c.setBindGroup(i, g)); c.dispatchWorkgroups(Math.ceil(a.cage.length / 64)); c.end()
      const pass = cmd.beginRenderPass({ label: 'Head · find', colorAttachments: [{ view: view.id.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }], depthStencilAttachment: { view: view.depth.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } })
      pass.setPipeline(find); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, nothing); pass.setBindGroup(2, ofFind.group); pass.draw(36 * count); pass.end()
    },
    /** The bones in the shadow pass of light.js, for a picture with clear skin. */
    shadow(pass) { pass.setPipeline(cast); pass.setBindGroup(0, light.shadowBindGroup); pass.setBindGroup(1, nothing); pass.setBindGroup(2, ofBone.group); pass.draw(36, data.bodies.length - 1 - (seams > 0), 0, 1) },
    render(pass) { pass.setBindGroup(0, light.bindGroup); draw(pass, usual, this.shows) },
    /** Paint with layer numbers. wgsl: layered(3) of ../ana/look.js, layout: its table, targets: colour and number. */
    async paintWith({ wgsl, layout, targets }) { layers = await paint(wgsl, targets, layout) },
    /** Triangles of the face that stay mesh (lids, nostrils, lips, inside of the mouth): corners of the points of the face. */
    band: a.band,
    get cutting() { return cut[4] > 0 },
    get layered() { return !!layers },
    /** on: { skin, skull, neck }. table: the bind group of the numbers. */
    renderLayered(pass, on, table) { if (!layers) return; pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(3, table); draw(pass, layers, on) },
  }
}
