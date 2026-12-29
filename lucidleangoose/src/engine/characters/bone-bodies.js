// Stiff bones as signed distance, drawn by rays (WebGPU): each body has its own bricks (../brick-sdf.js) and one matrix. A pair is stored once, for the
// right side; the left side is its mirror. Data: scripts/layers/body-bones.mjs. Movement: layer-rig.js. Record: docs/people-body/body-sdf.md.
import { brickAtlas, brickWGSL } from '../brick-sdf.js'
import { N } from '../ana/look.js'
import { projectionWGSL } from '../planet-light.js'
import { grainWGSL, seenWGSL } from './skin-shell.js'

const common = (breath) => brickWGSL(2, 0, 1, 2) + grainWGSL + (breath ?? 'fn breathRibs(p:vec3f)->vec3f{ return vec3f(0.); }\n') + /* wgsl */ `
struct Piece{ a:vec4f, b:vec4f, c:vec4f, who:vec4u, air:vec4f } // air: the breath that bends this piece (breathing.js); who: number of the bricks; 1: cartilage; 1: mirror; 1: away
@group(2) @binding(3) var<storage,read> bodies:array<Bricks>;
@group(2) @binding(4) var<storage,read> pieces:array<Piece>;
fn corner(i:u32,id:u32)->vec3f{ // of the box of a piece, in the world
 let m=pieces[id]; let B=bodies[m.who.x]; let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u);
 if(m.who.w==1u){ return vec3f(0.); }
 let c=C[select(i,3u*(i/3u)+(3u-i%3u)%3u,m.who.z==1u)]; let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.+(vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))-.5)*.026*m.air.x,1.); return vec3f(dot(m.a,q),dot(m.b,q),dot(m.c,q)); }
/** The place at rest of a place of the ribs in the breath. */
fn unbreathe(p:vec3f,b:f32)->vec3f{ if(b==0.){ return p; } let q=p-b*breathRibs(p); return p-b*breathRibs(q); }
struct Hit{ hit:bool, t:f32, rest:vec3f, way:vec3f }
var<private> openPlane:vec4f; // the cut of the layer (rest pose): the ray begins at it
// from, ray: in the world. first: where the ray may start.
fn march(id:u32,origin:vec3f,ray:vec3f,first:f32,fine:f32)->Hit{
 let m=pieces[id]; let B=bodies[m.who.x]; let R=mat3x3f(m.a.xyz,m.b.xyz,m.c.xyz); let k2=dot(m.a.xyz,m.a.xyz); let o=R*(origin-vec3f(m.a.w,m.b.w,m.c.w))/k2; let d=R*ray/k2;
 let grow=.013*m.air.x; let lo=B.lo.xyz-grow; let hi=B.lo.xyz+vec3f(B.size.xyz)*B.lo.w*8.; let bent=m.air.x>0.; let s=select(d,vec3f(1e-9),abs(d)<vec3f(1e-9)); let t0=(lo-o)/s; let t1=(hi+grow-o)/s; let a=min(t0,t1); let e=max(t0,t1);
 var t=max(max(a.x,max(a.y,a.z)),first)+1e-5; var end=min(e.x,min(e.y,e.z)); var hit=false; let cell=B.lo.w*8.; var start=-1.;
 if(any(openPlane.xyz!=vec3f(0.))){ let ax=openPlane.xyz*vec3f(1.,1.,select(1.,-1.,m.who.z==1u)); let g=dot(ax,o)-openPlane.w; let run=dot(ax,d); let x=select(1e9,-g/run,run*g<0.); if(g<=0.){ end=min(end,x); } else if(x>t){ t=x+1e-5; start=t; } }
 for(var n=0u;n<160u;n++){ if(t>end){break;} let p=unbreathe(o+d*t,m.air.x); if(bent&&(any(p<B.lo.xyz)||any(p>=hi))){ t+=.001; continue; } let c=vec3u(clamp(floor((p-B.lo.xyz)/cell),vec3f(0.),vec3f(B.size.xyz)-1.)); let k=brickId(B,c);
  if(k==1u){ hit=true; break; }
  if(k==0u){ let w=B.lo.xyz+(vec3f(c)+select(vec3f(0.),vec3f(1.),s>vec3f(0.)))*cell; if(bent){ let x=(w-p)/s; t+=max(.9*min(x.x,min(x.y,x.z)),.0008); continue; } let x=(w-o)/s; t=max(t,min(x.x,min(x.y,x.z)))+1e-5; continue; }
  let v=bricksAt(B,p); if(v<fine){ hit=true; break; } t+=max(v*select(.95,.85,bent),.0001); }
 let rest=unbreathe(o+d*t,m.air.x); let flat=t==start; return Hit(hit,t,rest,normalize(select(bricksWay(B,rest,1.3*B.lo.w)*R,(openPlane.xyz*vec3f(1.,1.,select(1.,-1.,m.who.z==1u)))*R,flat)+ray*1e-9)); }
`
const pictureCode = /* wgsl */ `
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn boxVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id)-F.eye.xyz; return Box(project(w),w,id); }
@fragment fn boxFragment(i:Box)->Seen{
 let ray=normalize(i.p); let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; openPlane=openBy(select(${N.bones},${N.joints},pieces[i.id].who.y==1u)); let h=march(i.id,F.eye.xyz,ray,0.,max(.00005,.3*px)); // a bone that is thinner than a picture point stays in one piece
 let B=bodies[pieces[i.id].who.x]; let p=ray*h.t;
 // Bone is matt and slightly warm, cartilage is cooler and smoother. Hollows are darker (the distance a little outside the surface).
 let gristle=pieces[i.id].who.y==1u; let hollow=clamp(bricksAt(B,h.rest+normalize(bricksWay(B,h.rest,B.lo.w)+vec3f(1e-9))*.0028)/.0026,0.,1.);
 let tone=select(vec3f(.78,.72,.62)*(.95+.05*grain(h.rest*350.)),vec3f(.47,.54,.55),gristle)*(.55+.45*hollow);
 let c=give(standard(tone,h.way,-ray,select(.92,.85,gristle),p+F.eye.xyz,i.pos.xy),select(${N.bones},${N.joints},gristle),p,h.way,(h.rest-normalize(openPlane.xyz+vec3f(1e-9))*.0001*step(.5,length(openPlane.xyz)))*vec3f(1.,1.,select(1.,-1.,pieces[i.id].who.z==1u)),i.pos.xy); let z=project(p-ray*.0002);
 if(!h.hit){discard;} return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`
const shadowCode = /* wgsl */ `
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{ let w=corner(i,id); return Box(shadowPoint(w),w,id); }
@fragment fn castFragment(i:Box)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p-ray*2.,ray,0.,.0005); if(!h.hit){discard;} return shadowPoint(i.p+ray*(h.t-2.)).z; }
`

/** breath: breathField() of breathing.js, for the pieces of the chest. data: readHeadSdf() of a file of body-bones.mjs. light: ../ana/light.js. index(name, left) => the number of the matrix of a bone. */
export async function boneBodies({ device, asset, light, data, index, breath = null, samples = 4 }) {
  const U = GPUBufferUsage, { VERTEX: V, FRAGMENT: S } = GPUShaderStage, atlas = brickAtlas(data.bodies)
  if (Math.max(...atlas.size) > device.limits.maxTextureDimension3D) throw Error('The bones do not fit in this GPU')
  const texture = device.createTexture({ label: 'Bones · distance', size: atlas.size, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
  device.queue.writeTexture({ texture }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const total = data.bodies.reduce((s, b) => s + b.map.length, 0), maps = new Uint16Array(total + (total & 1)), head = new ArrayBuffer(48 * data.bodies.length); let at = 0
  data.bodies.forEach((b, i) => { maps.set(b.map, at); new Float32Array(head, 48 * i, 4).set([...b.lo, b.h]); new Uint32Array(head, 48 * i + 16, 4).set([...b.size, at]); new Float32Array(head, 48 * i + 32, 4).set([b.band, atlas.first[i], atlas.row, 0]); at += b.map.length })
  // Bones first, then cartilage, so that each layer is one range of pieces.
  const pieces = data.bodies.flatMap((b, i) => [0, ...(b.pair ? [1] : [])].map((left) => ({ i, left, gristle: b.kind === 'cartilage', matrix: index(b.name, left) }))).sort((a, b) => a.gristle - b.gristle), bones = pieces.filter((p) => !p.gristle).length
  const bytes = new ArrayBuffer(80 * pieces.length), rows = new Float32Array(bytes), whole = new Uint32Array(bytes); pieces.forEach((p, k) => new Uint32Array(bytes, 80 * k + 48, 4).set([p.i, +p.gristle, p.left, +(data.bodies[p.i].name === 'shod')]))
  const store = (l, d) => asset('Bones · ' + l, d, U.STORAGE), rowBuffer = store('places', new Uint8Array(bytes)), list = [texture.createView(), device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), store('maps', maps), store('bodies', new Uint8Array(head)), rowBuffer]
  const layout = device.createBindGroupLayout({ entries: list.map((r, binding) => ({ binding, visibility: V | S, ...(r instanceof GPUSampler ? { sampler: {} } : r instanceof GPUBuffer ? { buffer: { type: 'read-only-storage' } } : { texture: { viewDimension: '3d' } }) })) })
  const group = device.createBindGroup({ layout, entries: list.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })) }), empty = device.createBindGroupLayout({ entries: [] }), nothing = device.createBindGroup({ layout: empty, entries: [] })
  const check = async (code) => { const module = device.createShaderModule({ label: 'Bones · distance', code }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Bones ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message); return module }
  const pipe = async (code, [v, f], first, more, rest) => { const module = await check(code); return device.createRenderPipelineAsync({ label: 'Bones · ' + f, layout: device.createPipelineLayout({ bindGroupLayouts: [first, empty, layout, ...more] }), vertex: { module, entryPoint: v }, fragment: { module, entryPoint: f, targets: rest.targets }, primitive: { cullMode: 'front' }, multisample: { count: rest.count }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: rest.compare } }) }
  const cast = await pipe(light.shadowWgsl + common(breath?.wgsl) + shadowCode, ['castVertex', 'castFragment'], light.shadowLayout, [], { targets: [], count: 1, compare: 'less' })
  let painted = null
  const draw = (pass, on) => { pass.setBindGroup(1, nothing); pass.setBindGroup(2, group); if (on.bones) pass.draw(36, bones); if (on.joints) pass.draw(36, pieces.length - bones, 0, bones) }
  return {
    get painted() { return !!painted },
    bricks: atlas.bricks, bytes: atlas.data.length + maps.byteLength, pieces: pieces.length,
    /** Opaque hand surfaces enclose all palm and digit pieces, including their shadows. */
    coverHands(closed) {
      pieces.forEach((p, k) => {
        const name = data.bodies[p.i].name
        if (name === 'palm' || name.startsWith('finger:')) whole[20 * k + 15] = +closed
      })
    },
    /** The foot bones in her shoe (heel up) or flat. */
    shoes(on) { pieces.forEach((p, k) => { const n = data.bodies[p.i].name; if (n === 'foot' || n === 'shod') whole[20 * k + 15] = +(on === (n === 'foot')) }) },
    /** M: 12 numbers for each matrix (layer-rig.js). air: breaths above the end of a quiet breath out. */
    update(M, air = 0) {
      pieces.forEach((p, k) => { const o = 20 * k; rows.set(M.subarray(12 * p.matrix, 12 * p.matrix + 12), o); if (p.left) for (const c of [2, 6, 10]) rows[o + c] *= -1; rows[o + 16] = breath && data.bodies[p.i].name === 'chest' ? air : 0 })
      device.queue.writeBuffer(rowBuffer, 0, bytes)
    },
    /** wgsl: layered(3) of ../ana/look.js, layout: its table, targets: colour and number. */
    async paintWith({ wgsl, layout: table, targets }) { painted = await pipe(light.wgsl + (/fn project\(/.test(light.wgsl) ? '' : projectionWGSL) + wgsl + common(breath?.wgsl) + seenWGSL(true) + pictureCode, ['boxVertex', 'boxFragment'], light.layout, [table], { targets, count: samples, compare: 'greater' }) },
    /** on: { bones, joints }: is each layer there. table: the bind group of the numbers. */
    renderLayered(pass, on, table) { if (!painted) return; pass.setPipeline(painted); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(3, table); draw(pass, on) },
    /** In the shadow pass of light.js. */
    shadow(pass, on) { pass.setPipeline(cast); pass.setBindGroup(0, light.shadowBindGroup); draw(pass, on) },
  }
}
