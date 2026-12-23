// Head and neck as signed distance, drawn by rays (WebGPU). The distance is in the rest pose (brick-sdf.js). A cage of thin prisms round the skin, three
// tetrahedra each, follows the points of the face (25 pairs of muscles, jaw, neck). In one tetrahedron the map from the world to the rest pose is linear: the
// ray goes through it and marches there. Skull, jaw bone and neck bones are stiff: each has its own bricks and one matrix. Record: docs/people-body/body-sdf.md.
import { brickAtlas, brickWGSL } from '../brick-sdf.js'
import { DIRECT, N } from '../ana/look.js'
import { projectionWGSL } from '../planet-light.js'

// The end of a fragment: what give() of look.js makes, and the depth of the place that the ray hit.
const seenWGSL = (layers) => layers
  ? 'struct Seen{ @location(0) c:vec4f, @location(1) layer:u32, @builtin(sample_mask) mask:u32, @builtin(frag_depth) depth:f32 }\nfn seen(a:Painted,d:f32)->Seen{ return Seen(a.c,a.layer,a.mask,d); }\n'
  : 'struct Seen{ @location(0) c:vec4f, @builtin(frag_depth) depth:f32 }\nfn seen(a:Painted,d:f32)->Seen{ return Seen(a.c,d); }\n'
const TYPES = { Uint16Array, Int8Array, Float32Array }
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
const skinCode = (count) => /* wgsl */ `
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
@fragment fn shellFragment(i:Tet)->Seen{
 if(cut.more.z>2.5){ discard; var no:Seen; return no; }
 let B=bodies[0]; let ray=normalize(i.p); let d3=vec3f(dot(i.g1,ray),dot(i.g2,ray),dot(i.g3,ray)); let db=vec4f(-d3.x-d3.y-d3.z,d3); let b0=i.bary;
 var q:array<vec2u,4>; var r=mat4x3f(); for(var k=0u;k<4u;k++){ q[k]=cornerOf(i.tet,k); r[k]=restOf(q[k]); }
 let p0=r*b0; let dp=r*db; let fast=max(length(dp),1e-3); let px=1.5*pixel(i.p); var end=1e9; for(var k=0u;k<4u;k++){ if(db[k]<-1e-6){ end=min(end,-b0[k]/db[k]); } }
 // the middle of a picture point can lie outside a small tetrahedron that covers some of its samples: px lets such a ray through.
 var t=0.; var hit=false; var steps=0.; var d=bricksAt(B,p0);
 if(d<=0.){ hit=i.cap==1u||d>-max(.00006,px); } else { for(var s=0u;s<24u;s++){ steps+=1.; t+=max(d,.00002)/fast; if(t>max(end,0.)+px+.001/fast){break;} d=bricksAt(B,p0+dp*t); if(d<.00003){ hit=t<=max(end,0.)+px; break; } } }
 let b=b0+db*t; let rest=p0+dp*t; let p=i.p+ray*t; let z=project(p); var c:Painted;
 // Shade only where the ray hits: more than ten tetrahedra can lie on one ray. A neighbour in the group of 2 x 2 points that misses here can disturb the mip level.
 if(hit&&cut.more.z>1.5){ c.c=vec4f(.5); } else if(hit&&!gone(p+F.eye.xyz)){
 let g=bricksWay(B,rest,.0018); let gw=g*r; let n=normalize(i.g1*(gw.y-gw.x)+i.g2*(gw.z-gw.x)+i.g3*(gw.w-gw.x)+ray*1e-9);
 // the values of the skin at this place, from the three corners of the cage triangle
 var f:Face; var place=vec3f(0.); var way=vec3f(0.); f.uv=vec2f(0.); f.kind=vec4f(0.); f.soft=vec4f(0.); f.more=vec2f(0.); f.fold=vec2f(0.);
 for(var k=0u;k<4u;k++){ let id=cage[q[k].x].id; let w=b[k]; let o=12u*id; f.uv+=w*vec2f(fixed[o],fixed[o+1u]); f.kind+=w*kindOf(id); f.soft+=w*softOf(id); f.more+=w*vec2f(fixed[o+10u],fixed[o+11u]); place+=w*three(id); way+=w*threeWay(id); f.fold+=w*vec2f(fold[2u*id],fold[2u*id+1u]); }
 f.pos=i.pos; f.p=p; f.n=n; f.rest=place; f.under=place+.010*normalize(way+vec3f(1e-9)); c=faceShade(f,true); if(cut.more.y>.5){ c.c=heat(steps); }
 } else { discard; }
 return seen(c,clamp(z.z/z.w,0.,1.)); }
`
const boneCode = /* wgsl */ `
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
 return seen(c,clamp(z.z/z.w,0.,1.)); }
// The cut through the head: distance to the skin gives the layers. The map to the rest pose is the one of the skull, so a moved jaw or cheek is not exact here.
struct Plane{ @builtin(position) pos:vec4f, @location(0) p:vec3f }
@vertex fn cutVertex(@builtin(vertex_index) i:u32)->Plane{ let n=cut.plane.xyz; let u=normalize(cross(n,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.9))); let v=cross(n,u); let m=pieces[0]; let q=vec4f(.02,1.6,0.,1.); let c=vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); let at=c-n*(dot(n,c)-cut.plane.w);
 let s=vec2f(f32(i&1u),f32(i>>1u))*2.-1.; let w=at+(u*s.x+v*s.y)*.26-F.eye.xyz; return Plane(project(w),w); }
@fragment fn cutFragment(i:Plane)->Painted{
 let m=pieces[0]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let rest=R*(i.p+F.eye.xyz-vec3f(m.a.w,m.b.w,m.c.w))/dot(m.a.xyz,m.a.xyz); let d=bricksAt(bodies[0],rest);
 let c=mix(vec3f(.72,.46,.33),vec3f(.50,.27,.23)*(.92+.12*grain(rest*350.)),smoothstep(.0014,.0018,-d)); let out=give(standard(c,cut.plane.xyz,normalize(-i.p),.8,i.p+F.eye.xyz,i.pos.xy),select(${N.skin},${N.muscles},d<-.0016),i.p,cut.plane.xyz,rest,i.pos.xy);
 if(d>=0.||cut.more.x<.5||dot(cut.plane.xyz,F.eye.xyz)<cut.plane.w){discard;} return out; }
`

/**
 * person: { moving: [place, normal, fold], still, group: { layout, group }, wgsl } of src/engine/ana/person.js; the buffers have the usage STORAGE.
 * light: src/engine/ana/light.js. data: readHeadSdf().
 */
export async function headField({ device, format, asset, light, person, data, samples = 4 }) {
  const U = GPUBufferUsage, { VERTEX: V, FRAGMENT: S } = GPUShaderStage, a = data.a, count = a.cage.length / 3, dup = person.dup, n = person.points
  const atlas = brickAtlas(data.bodies), limit = device.limits.maxTextureDimension3D
  if (Math.max(...atlas.size) > limit) throw Error('The distance bricks do not fit in this GPU')
  const texture = device.createTexture({ label: 'Head · distance', size: atlas.size, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  device.queue.writeTexture({ texture }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const total = data.bodies.reduce((s, b) => s + b.map.length, 0), maps = new Uint16Array(total + (total & 1)), head = new ArrayBuffer(48 * data.bodies.length); let at = 0
  data.bodies.forEach((b, i) => { maps.set(b.map, at); new Float32Array(head, 48 * i, 4).set([...b.lo, b.h]); new Uint32Array(head, 48 * i + 16, 4).set([...b.size, at]); new Float32Array(head, 48 * i + 32, 4).set([b.band, atlas.first[i], atlas.row, 0]); at += b.map.length })
  const corners = new ArrayBuffer(16 * a.cage.length), still = new Float32Array(8 * a.cage.length)
  for (let i = 0; i < a.cage.length; i++) { const id = a.cage[i], base = id < n ? id : dup[id - n]; new Uint32Array(corners, 16 * i, 2).set([id, base]); new Float32Array(corners, 16 * i + 8, 2).set([a.out[i], a.in[i]]); still.set(a.rest.subarray(3 * base, 3 * base + 3), 8 * i); still.set(a.normal.subarray(3 * base, 3 * base + 3), 8 * i + 4) }
  const cut = new Float32Array(8), rows = new Float32Array(12 * data.bodies.length), store = (l, d) => asset('Head · ' + l, d, U.STORAGE), cutBuffer = asset('Head · cut', cut, U.UNIFORM), rowBuffer = store('bones', rows)
  const shared = [texture.createView(), device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), store('maps', maps), cutBuffer, store('bodies', new Uint8Array(head))], own = { skin: [store('cage', new Uint8Array(corners)), store('rest', still), person.moving[0], person.moving[1], person.still, person.moving[2]], bone: [rowBuffer] }
  const kind = (b, r) => (r instanceof GPUSampler ? { sampler: {} } : r instanceof GPUBuffer ? { buffer: { type: b === 3 ? 'uniform' : 'read-only-storage' } } : { texture: { sampleType: 'float', viewDimension: '3d' } })
  const empty = device.createBindGroupLayout({ entries: [] }), nothing = device.createBindGroup({ layout: empty, entries: [] })
  const place = (list) => { const layout = device.createBindGroupLayout({ entries: list.map((r, b) => ({ binding: b, visibility: V | S, ...kind(b, r) })) }); return { layout, group: device.createBindGroup({ layout, entries: list.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })) }) } }
  const ofSkin = place([...shared, ...own.skin]), ofBone = place([...shared, ...own.bone]), names = ['faceFragment', 'smoothFragment'].join('|')
  // out: the text with give(). table: the layout of the numbers of the layers, or nothing for the usual picture.
  const paint = async (out, targets, table) => {
    const face = person.wgsl(out).replace(new RegExp(`@fragment fn (?!${person.fragment})(${names})\\(`), '@fragment fn other(').replace('@fragment fn ' + person.fragment + '(i:Face,@builtin(front_facing) front:bool)->Painted', 'fn faceShade(i:Face,front:bool)->Painted')
    if (!face.includes('fn faceShade')) throw Error('The skin shader changed: skin-shell.js needs its fragment stage')
    const make = async (first, layout, code, pipes) => {
      const module = device.createShaderModule({ label: 'Head · distance', code }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Head field ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message)
      const all = device.createPipelineLayout({ bindGroupLayouts: [light.layout, first, layout, ...(table ? [table] : [])] })
      return Promise.all(pipes.map(([v, f, primitive]) => device.createRenderPipelineAsync({ label: 'Head · ' + f, layout: all, vertex: { module, entryPoint: v }, fragment: { module, entryPoint: f, targets }, primitive, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } })))
    }
    const [skin, bone] = await Promise.all([
      make(person.group.layout, ofSkin.layout, 'diagnostic(off,derivative_uniformity);\n' + face + common + seenWGSL(!!table) + '@group(2) @binding(10) var<storage,read> fold:array<f32>;\n' + skinCode(count), [['shellVertex', 'shellFragment', { cullMode: 'back' }]]),
      make(empty, ofBone.layout, light.wgsl + (/fn project\(/.test(light.wgsl) ? '' : projectionWGSL) + out + common + seenWGSL(!!table) + boneCode, [['boneVertex', 'boneFragment', { cullMode: 'front' }], ['cutVertex', 'cutFragment', { topology: 'triangle-strip' }]])])
    return { skin: skin[0], bone: bone[0], cut: bone[1] }
  }
  const usual = await paint(DIRECT, [{ format }]); let layers = null
  const draw = (pass, pipes, on) => {
    const pieces = data.bodies.length - 1
    if (pieces && (on.skull || on.neck)) { pass.setBindGroup(1, nothing); pass.setBindGroup(2, ofBone.group); pass.setPipeline(pipes.bone); if (on.skull) pass.draw(36, 2, 0, 1); if (on.neck) pass.draw(36, pieces - 2, 0, 3) }
    if (!on.skin) return
    if (cut[4]) { pass.setBindGroup(1, nothing); pass.setBindGroup(2, ofBone.group); pass.setPipeline(pipes.cut); pass.draw(4) }
    pass.setPipeline(pipes.skin); pass.setBindGroup(1, person.group.group); pass.setBindGroup(2, ofSkin.group); pass.draw(36 * count)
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
    render(pass) { pass.setBindGroup(0, light.bindGroup); draw(pass, usual, this.shows) },
    /** Paint with layer numbers. wgsl: layered(3) of ../ana/look.js, layout: its table, targets: colour and number. */
    async paintWith({ wgsl, layout, targets }) { layers = await paint(wgsl, targets, layout) },
    /** on: { skin, skull, neck }. table: the bind group of the numbers. */
    renderLayered(pass, on, table) { if (!layers) return; pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(3, table); draw(pass, layers, on) },
  }
}
