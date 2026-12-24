// The front of Ana's bare feet, from the ball to the toes: a stiff body in bricks of 1 mm, drawn by rays, because a gap of 1 to 3 mm between two toes is lost in the cells of 4 mm of the stored skin (suit-body.js).
// It goes with the bone of the foot. The right foot is stored, the left one is its mirror image. In front of SEAM this surface owns the place, behind it the stored skin; at the seam both hold the same numbers.
// Form: ../characters/foot-form.js. Data: scripts/sdf-body/feet.mjs. Record: docs/people-body/feet.md.
import { brickAtlas, brickWGSL } from '../brick-sdf.js'
import { SEAM, liveNailWGSL, nailWGSL } from '../characters/foot-form.js'
import { readHeadSdf } from '../characters/skin-shell.js'
import { N, layered } from './look.js'

/** Below this height (mm, rest pose) and in front of SEAM the feet own the skin. The foot is stiff there (onFoot in suit-body.js). */
export const TOP = 57
/** A surface that is moved out or in by more than this is not in the bricks: then the stored skin draws the toes too, mm. */
export const MOVED = 0.5
/** WGSL: true where the feet draw in place of the stored skin or its fat. row: number of the layer in K. */
export const ownedWGSL = (row) => `(rest.x>${SEAM}.&&rest.y<${TOP}.&&abs(K[${row}][1].w)<${MOVED / 1000})`

const FINISH = {
  skin: { row: N.skin, deep: 0, code: `let nail=nailAt(vec3f(at.xy,abs(at.z))); let f=skinLight(at,n,-ray,p+F.eye.xyz,i.pos.xy,vec4f(6.,open,skinForm(at)),mix(vec3f(1.),vec3f(1.15,1.08,1.1),nail.x)*mix(vec3f(1.),vec3f(.74,.62,.6),nail.y*.75)*mix(vec3f(1.),vec3f(1.06,1.2,1.24),nail.z),skinNear(at,p)); var made=litBy(give(f.c+nail.x*(plain(vec3f(0.),n,-ray,.26,.05,1.)),${N.skin},p,n,at*.001,i.pos.xy),f.fall);` },
  fat: { row: N.fat, deep: 2, code: `if(sliced){ n=normalize((own.xyz*vec3f(1.,1.,side))*R); } let made=give(standard(select(vec3f(.76,.57,.24)*(.45+.55*open),vec3f(.82,.65,.32),sliced),n,-ray,.95,p+F.eye.xyz,i.pos.xy),${N.fat},p,n,at*.001-select(vec3f(0.),own.xyz*.001,sliced),i.pos.xy);`,
    // A plane through the fat has a face here too: the ray starts on it.
    start: `let own=K[${N.fat}][2]; let ow=vec3f(own.xy,own.z*side); if(any(own.xyz!=vec3f(0.))){ let a0=dot(ow,o)-own.w; let a1=dot(ow,d); let x=-a0/a1; if(a0>0.){ if(a1>=0.){ t=1e9; } else if(x>t){ t=x; onPlane=true; } } else if(a1>0.){ end=min(end,x); } }` },
}
/** light: text of light.js. kind: skin or fat. material: skinMaterialWGSL() with finished(), for the skin. live: the nails of an edited foot, from their buffer. */
export const feetWGSL = (light, group = 2, kind = 'skin', material = '', live = false) => (kind === 'skin' ? 'diagnostic(off,derivative_uniformity);\n' : '') + light + layered(group) + brickWGSL(1, 0, 1, 2) + material + (kind === 'skin' ? (live ? liveNailWGSL(1, 4) : nailWGSL) + '\nfn tipTint(q:vec3f)->vec3f{ return vec3f(1.); }\n' : '') + `
struct Feet{ bricks:Bricks, rows:array<vec4f,6>, plane:vec4f } // rows: place of the right foot, then of the left foot. plane: way and place (m) of the plane of a slice; the side that it points to is away
@group(1) @binding(3) var<uniform> feet:Feet;
struct Box{ @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) @interpolate(flat) id:u32 }
struct Seen { @location(0) colour:vec4f, @location(1) layer:u32, @builtin(frag_depth) depth:f32, @builtin(sample_mask) part:u32 }
@vertex fn feetVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Box{
 let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u); let c=C[select(i,3u*(i/3u)+(3u-i%3u)%3u,id==1u)]; let B=feet.bricks;
 let q=vec4f(B.lo.xyz+vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*vec3f(B.size.xyz)*B.lo.w*8.,1.); let r=3u*id; let w=vec3f(dot(feet.rows[r],q),dot(feet.rows[r+1u],q),dot(feet.rows[r+2u],q))-F.eye.xyz; return Box(project(w),w,id); }
@fragment fn feetFragment(i:Box)->Seen{
 let ray=normalize(i.p); let r=3u*i.id; let m=array<vec4f,3>(feet.rows[r],feet.rows[r+1u],feet.rows[r+2u]); let R=mat3x3f(m[0].xyz,m[1].xyz,m[2].xyz); let k2=dot(m[0].xyz,m[0].xyz); let o=R*(F.eye.xyz-vec3f(m[0].w,m[1].w,m[2].w))/k2; let d=R*ray/k2; let B=feet.bricks;
 // The ray in the frame of the foot. It starts at the box, at the seam or at the plane of a slice, always outside the skin: a ray that starts inside comes through the stored skin or through the cut, and those are drawn there.
 let lo=vec3f(max(B.lo.x,${SEAM / 1000}),B.lo.yz); let hi=min(B.lo.xyz+vec3f(B.size.xyz)*B.lo.w*8.,vec3f(9.,${TOP / 1000},9.)); let s=select(d,vec3f(1e-9),abs(d)<vec3f(1e-9)); let t0=(lo-o)/s; let t1=(hi-o)/s; let a=min(t0,t1); let e=max(t0,t1); var end=min(e.x,min(e.y,e.z)); let side=select(1.,-1.,i.id==1u); let cell=B.lo.w*8.;
 var t=max(max(a.x,max(a.y,a.z)),0.); let fall=dot(feet.plane.xyz,ray); let far=feet.plane.w-dot(feet.plane.xyz,F.eye.xyz); if(any(feet.plane.xyz!=vec3f(0.))&&far<0.){ t=max(t,select(1e9,far/fall,fall<0.)); } var onPlane=false; var sliced=false; ${FINISH[kind].start ?? ''} t+=1e-5;
 let px=2.*dot(i.p,F.fw.xyz)*F.fw.w/F.params.y; let fine=max(.00004,.25*px); let sink=${(FINISH[kind].deep / 1000).toFixed(4)}; var hit=false; var from0=true;
 for(var n=0u;n<96u;n++){ if(t>end){break;} let q=o+d*t; let c=vec3u(clamp(floor((q-B.lo.xyz)/cell),vec3f(0.),vec3f(B.size.xyz)-1.)); let k=brickId(B,c); if(k==1u){ sliced=onPlane&&from0; hit=!from0||sliced; break; }
  if(k==0u){ let w=B.lo.xyz+(vec3f(c)+select(vec3f(0.),vec3f(1.),s>vec3f(0.)))*cell; let x=(w-o)/s; t=max(t,min(x.x,min(x.y,x.z)))+1e-5; from0=false; continue; }
  let v=bricksAt(B,q)+sink; if(v<fine){ sliced=onPlane&&from0; hit=!from0||sliced||v>-.0012; break; } from0=false; t+=max(v*.95,.00006); }
 let q=o+d*t; let at=vec3f(q.xy,q.z*side)*1000.; let p=ray*t; let g=bricksWay(B,q,.0013); let way=normalize(g+vec3f(1e-9)); var n=normalize(way*R+ray*1e-9); n=normalize(n-ray*max(0.,.04-dot(n,-ray)));
 let open=clamp(.5*(bricksAt(B,q+way*.0014)+sink)/.0014+.5*(bricksAt(B,q+way*.0033)+sink)/.0033,.1,1.); // less sky and light in the gaps between the toes
 ${FINISH[kind].code}
 let z=project(p); if(!hit||made.mask==0u||abs(K[${FINISH[kind].row}][1].w)>=${MOVED / 1000}){ discard; } return Seen(made.c,made.layer,clamp(z.z/z.w,0.,1.),made.mask); }
`

/** host: { device, light, make, samples, code }. table: { layout, targets } of look.js. file: address of ana-feet.bin. material: text of the skin. */
export async function createFeet({ device, light, make, samples = 4, code }, table, file, material) {
  const got = await fetch(file); if (!got.ok) throw Error('The stored form of her feet did not load.')
  const { bodies: [b] } = await readHeadSdf(await got.arrayBuffer()), atlas = brickAtlas([b]), U = GPUBufferUsage, V = GPUShaderStage
  const texture = device.createTexture({ label: 'Ana · feet, distance', size: atlas.size, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); device.queue.writeTexture({ texture }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const map = new Uint16Array(b.map.length + (b.map.length & 1)), head = new ArrayBuffer(160), rows = new Float32Array(head, 48, 28); map.set(b.map); new Float32Array(head, 0, 4).set([...b.lo, b.h]); new Uint32Array(head, 16, 4).set([...b.size, 0]); new Float32Array(head, 32, 4).set([b.band, 0, atlas.row, 0])
  const maps = make('Ana · feet, map', map.byteLength, U.STORAGE), numbers = make('Ana · feet, numbers', head.byteLength, U.UNIFORM); device.queue.writeBuffer(maps, 0, map); device.queue.writeBuffer(numbers, 0, head)
  const nails = make('Ana · feet, nails', 480, U.UNIFORM), list = [texture.createView(), device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), maps, numbers, nails]
  const layout = device.createBindGroupLayout({ entries: list.map((r, binding) => ({ binding, visibility: V.VERTEX | V.FRAGMENT, ...(binding === 0 ? { texture: { viewDimension: '3d' } } : binding === 1 ? { sampler: {} } : { buffer: { type: binding > 2 ? 'uniform' : 'read-only-storage' } }) })) })
  const bound = () => device.createBindGroup({ layout, entries: list.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })) }); let group = bound(), editor = null
  const pipe = async (kind, live = false) => { const module = await code('Ana · feet, ' + kind, feetWGSL(light.wgsl, 2, kind, kind === 'skin' ? material : '', live)); return device.createRenderPipelineAsync({ label: 'Ana · feet, ' + kind, layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table.layout] }), vertex: { module, entryPoint: 'feetVertex' }, fragment: { module, entryPoint: 'feetFragment', targets: table.targets }, primitive: { cullMode: 'front' }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } }) }
  const pipes = { skin: await pipe('skin') }; let fat = null
  return {
    bytes: atlas.data.length + map.byteLength, bricks: atlas.bricks,
    fat: () => (fat ??= pipe('fat').then((p) => { pipes.fat = p })),
    /** The feet from an edited list of toes (foot-editor.js), without a new pipeline for each edit. deep: SKIN of suit-body.js. changed(): a new picture is necessary. */
    edit: (deep, changed = () => {}) => (editor ??= (async () => {
      const [{ createFootEditor }, seen] = await Promise.all([import('./foot-editor.js'), pipe('skin', true)]), { nailNumbers, TOES } = await import('../characters/foot-form.js'), row = atlas.row, cells = b.size[0] * b.size[1] * b.size[2]
      // Space for all bricks of the box: a toe can need others than the stored ones.
      const full = [atlas.size[0], atlas.size[1], 9 * Math.ceil(cells / row / row)], wide = device.createTexture({ label: 'Ana · feet, live distance', size: full, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
      device.queue.writeTexture({ texture: wide }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size); device.queue.writeBuffer(nails, 0, nailNumbers(TOES))
      list[0] = wide.createView(); group = bound(); pipes.skin = seen
      return createFootEditor(b, deep, ({ bricks, map: next, nails: plates }) => {
        for (const [n, made] of bricks) device.queue.writeTexture({ texture: wide, origin: [n % row, Math.floor(n / row) % row, Math.floor(n / row / row)].map((v) => 9 * v) }, made, { bytesPerRow: 9, rowsPerImage: 9 }, [9, 9, 9])
        if (next) { map.set(next); device.queue.writeBuffer(maps, 0, map) } device.queue.writeBuffer(nails, 0, plates); changed()
      })
    })().catch((e) => { editor = null; throw e })),
    /** M: 12 numbers for each bone (figure.js), m. plane: 4 numbers of the slice, or null. */
    update(M, plane) { rows.set(M.subarray(144, 156), 0); rows.set(M.subarray(180, 192), 12); for (const c of [2, 6, 10]) rows[12 + c] *= -1; rows.set(plane ?? [0, 0, 0, 1], 24); device.queue.writeBuffer(numbers, 48, rows) },
    /** The line from a to b (world, m) in the rest place of the right foot and of the left one, mm: [{ from, way }]. */
    rays: (a, b) => [0, 12].map((o) => { const size = rows[o] ** 2 + rows[o + 1] ** 2 + rows[o + 2] ** 2, into = (p) => [0, 1, 2].map((c) => (1000 / size) * [0, 1, 2].reduce((s, r) => s + rows[o + 4 * r + c] * (p[r] - rows[o + 4 * r + 3]), 0)), from = into(a), d = into(b).map((v, k) => v - from[k]), l = Math.hypot(...d); return { from, way: d.map((v) => v / l) } }),
    /** kind: skin or fat. */
    render(pass, group2, kind) { if (!pipes[kind]) return; pass.setPipeline(pipes[kind]); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, group); pass.setBindGroup(2, group2); pass.draw(36, 2) },
  }
}
