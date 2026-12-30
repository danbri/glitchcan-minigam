import { latticeFlights } from './field-explode.js'
// Muscles, tendons and fascia as signed distance that bends with the bones, drawn by rays (WebGPU). Each brick (8 cells) is one cell of a lattice: its eight
// corners follow the bones, and in it the ray marches through the distance at rest. The right side is stored, the left side is its mirror.
// Data: scripts/layers/body-muscles-bake.mjs. Record: docs/people-body/body-sdf.md, "Muscles and tendons".
import { createCellMend } from './cell-mend.js'
import { brickAtlas } from '../brick-sdf.js'
import { brickSlopes } from './brick-slope.js'
import { muscleShapes } from './muscle-shapes.js'
import { N } from '../ana/look.js'
import { LAYER_PARTS, layer } from '../person-layers.js'
import { boneIndex } from './layer-rig.js'
import { broadBack, ownCorners } from './broad-back.js'
import { breathe, organBend, organWays, wallWays } from './breathing.js'
import { projectionWGSL } from '../planet-light.js'
import { grainWGSL, seenWGSL } from './skin-shell.js'

const common = (bricks, corners, band, row) => grainWGSL + /* wgsl */ `
@group(2) @binding(0) var atlas:texture_3d<f32>;
@group(2) @binding(1) var linear:sampler;
@group(2) @binding(2) var<storage,read> cells:array<u32>;      // 8 corners for each brick
@group(2) @binding(3) var<storage,read> placed:array<vec4f>;   // corners in the world, right side, then left side
@group(2) @binding(4) var<storage,read> still:array<vec4f>;    // corners at rest
@group(2) @binding(5) var slopes:texture_3d<f32>;               // way out of the surface at each voxel, with the neighbour bricks
const BRICKS=${bricks}u; const CORNERS=${corners}u; const BAND=${band}; const ROW=${row}u;
struct Cell{ @builtin(position) pos:vec4f, @location(0) @interpolate(perspective,centroid) p:vec3f, @location(1) @interpolate(perspective,centroid) u:vec3f, @location(2) @interpolate(flat) id:u32 }
struct Flight { a:vec4f, b:vec4f, c:vec4f, pivot:vec4u }
struct Paths { enabled:u32, groups:u32, piece:array<u32,${bricks}>, path:array<Flight> }
@group(2) @binding(6) var<storage,read> paths:Paths;
fn placeOf(id:u32,k:u32)->vec3f{
 let b=id%BRICKS; let q=placed[cells[8u*b+k]+select(0u,CORNERS,id>=BRICKS)].xyz;
 if(paths.enabled==0u){return q;}
 let f=paths.path[paths.piece[b]+select(0u,paths.groups,id>=BRICKS)];
 let pivot=placed[f.pivot.x].xyz;
 let p=vec4f(q-pivot,1.);
 return pivot+vec3f(dot(f.a,p),dot(f.b,p),dot(f.c,p));
}
fn cube(i:u32,id:u32)->vec4f{ // place in the world, a little larger than the cell, and the number of the corner
 let C=array<u32,36>(0u,2u,1u,1u,2u,3u, 4u,5u,6u,5u,7u,6u, 0u,1u,4u,1u,5u,4u, 2u,6u,3u,3u,6u,7u, 0u,4u,2u,2u,4u,6u, 1u,3u,5u,3u,7u,5u);
 let c=C[select(i,3u*(i/3u)+(3u-i%3u)%3u,id>=BRICKS)]; let p=placeOf(id,c); let o=placeOf(id,7u-c); return vec4f(p+(p-o)*.02,f32(c)); }
fn unitOf(c:u32)->vec3f{ return vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u))*1.04-.02; }
var<private> X:array<vec3f,8>;
fn placeAt(u:vec3f)->vec3f{ return mix(mix(mix(X[0],X[1],u.x),mix(X[2],X[3],u.x),u.y),mix(mix(X[4],X[5],u.x),mix(X[6],X[7],u.x),u.y),u.z); }
/** Rows of the inverse of the map from the cell (0 to 1) to the world, at u. */
fn inverseAt(u:vec3f)->mat3x3f{
 let a=mix(mix(X[1]-X[0],X[3]-X[2],u.y),mix(X[5]-X[4],X[7]-X[6],u.y),u.z); let b=mix(mix(X[2]-X[0],X[3]-X[1],u.x),mix(X[6]-X[4],X[7]-X[5],u.x),u.z); let c=mix(mix(X[4]-X[0],X[5]-X[1],u.x),mix(X[6]-X[2],X[7]-X[3],u.x),u.y);
 let d=dot(a,cross(b,c)); let e=1./select(d,1e-12,abs(d)<1e-12); return mat3x3f(cross(b,c)*e,cross(c,a)*e,cross(a,b)*e); }
fn distanceAt(id:u32,u:vec3f)->f32{ let n=id%BRICKS; let o=vec3f(vec3u(n%ROW,(n/ROW)%ROW,n/(ROW*ROW)))*9.; return BAND*textureSampleLevel(atlas,linear,(o+.5+8.*clamp(u,vec3f(0.),vec3f(1.)))/vec3f(textureDimensions(atlas)),0.).x; }
fn slope(id:u32,u:vec3f)->vec3f{ let n=id%BRICKS; let o=vec3f(vec3u(n%ROW,(n/ROW)%ROW,n/(ROW*ROW)))*9.; return textureSampleLevel(slopes,linear,(o+.5+8.*clamp(u,vec3f(0.),vec3f(1.)))/vec3f(textureDimensions(slopes)),0.).xyz; }
struct Hit{ hit:bool, back:f32, u:vec3f, way:vec3f }
/** The ray goes out of the cell at p (far side). back: how far before p the hit is. */
fn march(id:u32,p:vec3f,exit:vec3f,ray:vec3f)->Hit{
 for(var k=0u;k<8u;k++){ X[k]=placeOf(id,k); } var u=exit; for(var k=0;k<2;k++){ u+=(p-placeAt(u))*inverseAt(u); }
 let du=ray*inverseAt(u); let s=select(du,vec3f(1e-9),abs(du)<vec3f(1e-9)); let a=max((u+.02)/s,(u-1.02)/s); var back=clamp(min(a.x,min(a.y,a.z)),0.,.06);
 var q=p-ray*back; u=u-du*back; u+=(q-placeAt(u))*inverseAt(u); var hit=false;
 for(var k=0u;k<40u;k++){ let d=distanceAt(id,u); hit=d<.0004; if(d<.00006){ hit=true; break; } let step=max(d*.8,.00015); back-=step; if(back<-.0004){hit=false;break;} q+=ray*step; let I=inverseAt(u); u+=ray*step*I; u+=(q-placeAt(u))*I; }
 if(any(u<vec3f(-.03))||any(u>vec3f(1.03))){ hit=false; }
 let g=slope(id,u); let I=inverseAt(u); return Hit(hit,back,u,normalize(I*g-ray*1e-9)); }
`
/** Matt colours of a school book, linear. */
const ORGANS = { diaphragm: [0.56, 0.27, 0.22], kidneys: [0.36, 0.14, 0.12], brain: [0.62, 0.45, 0.4], lungs: [0.6, 0.36, 0.35], heart: [0.42, 0.13, 0.12], liver: [0.31, 0.13, 0.095], stomach: [0.66, 0.4, 0.27], smallbowel: [0.68, 0.45, 0.33], largebowel: [0.55, 0.31, 0.21] }
/** The file of scripts/layers/organs.py in the form of the muscles: one side only, bones by the names of the tissue volume; 255 is the head. */
function organData({ muscles, a }) { const bones = muscles.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), bone = new Uint8Array(2 * a.bone.length); for (let i = 0; i < a.bone.length; i++) bone[8 * (i >> 2) + (i & 3)] = bone[8 * (i >> 2) + 4 + (i & 3)] = a.bone[i] === 255 ? 16 : bones[a.bone[i]]; return { muscles, a: { ...a, bone } } }
/** Where a covering hides the muscles: rest pose, m. A muscle is not drawn under a covering that is whole and not cut there, because in some poses the tissue still comes through the form of the skin (record: "Under the skin in poses"). The skin has only the neck, the forearms and the hands; elsewhere it is the form in its suit, which is drawn only while the skin is whole (needsForm in person-layers.js, actor.js). */
export const coverCode = /* wgsl */ `
fn whole(k:mat4x4f,rest:vec3f)->bool{ return k[0].x>=1.&&!(any(k[2].xyz!=vec3f(0.))&&dot(k[2].xyz,rest)>k[2].w); }
fn covered(rest:vec3f)->bool{ let y=rest.y; let arm=abs(rest.z)>.178&&y<1.32; let neck=!arm&&y>1.462-.32*rest.x; let low=arm&&y<1.01;
 if(neck||low){ return whole(K[${N.skin}],rest)||(low&&y>.915&&whole(K[${N.fat}],rest))||(low&&y>.9&&whole(K[${N.shirt}],rest)); }
 return whole(K[${N.skin}],rest)||whole(K[${N.fat}],rest)||((arm||y>.98)&&whole(K[${N.shirt}],rest))||(!arm&&y<1.04&&whole(K[${N.trousers}],rest))||(y<.11&&whole(K[${N.shoes}],rest)); }
`
/** The layer number of each group, by the number of its first brick. */
const pictureCode = (sinew, numbers, colours = []) => /* wgsl */ `
@vertex fn cellVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); let w=v.xyz-F.eye.xyz; return Cell(project(w),w,unitOf(u32(v.w)),id); }
@fragment fn cellFragment(i:Cell)->Seen{
 let ray=normalize(i.p); let h=march(i.id,i.p+F.eye.xyz,i.u,ray); if(!h.hit){ discard; } let p=i.p-ray*h.back; let b=i.id%BRICKS;
 let r0=still[cells[8u*b]].xyz; var rest=r0+(still[cells[8u*b+7u]].xyz-r0)*h.u; rest.z*=select(1.,-1.,i.id>=BRICKS); ${colours.length ? '' : 'if(covered(rest)){ discard; }'} let cord=b>=${sinew}u; var layerOf=${N.sinew}; ${numbers.map(([end, n]) => `if(b<${end}u){layerOf=${n};}`).join(' ')}
 // Teaching colours, dry and matt. Hollows are darker (the distance a little outside the surface).
 let out=normalize(slope(i.id,h.u)+vec3f(1e-9)); let far=h.u+out*.16; let near=clamp(far,vec3f(0.),vec3f(1.)); // past the face of the brick the slope goes on
 let hollow=clamp((distanceAt(i.id,near)+4.*BAND*dot(far-near,slope(i.id,near)))/.0024,0.,1.);
 var tone=select(vec3f(.54,.235,.19),vec3f(.70,.67,.58),cord); ${colours.map(([end, c]) => `if(b<${end}u){tone=vec3f(${c});}`).join(' ')} tone*=(.94+.06*grain(rest*420.))*(.62+.38*hollow);
 // A weak light from the viewer, as over a drawing board, so that the side away from the window can be read.
 let c=give(standard(tone,h.way,-ray,.95,p+F.eye.xyz,i.pos.xy)+tone*${colours.length ? '0.' : '.2'}*max(dot(h.way,-ray),0.),layerOf,p,h.way,rest,i.pos.xy); let z=project(p); return seen(c,clamp(z.z/z.w,0.,1.),15u); }
`
const shadowCode = /* wgsl */ `
@vertex fn castVertex(@builtin(vertex_index) i:u32,@builtin(instance_index) id:u32)->Cell{ let v=cube(i,id); return Cell(shadowPoint(v.xyz),v.xyz,unitOf(u32(v.w)),id); }
@fragment fn castFragment(i:Cell)->@builtin(frag_depth) f32{ let ray=normalize(L.sz.xyz); let h=march(i.id,i.p,i.u,ray); if(!h.hit){discard;} return shadowPoint(i.p-ray*h.back).z; }
`

/** breath: breathField() of breathing.js. data: readHeadSdf() of ana-body-muscles.bin, or of the organs. light: ../ana/light.js. */
export async function muscleBodies({ device, asset, light, data, breath = null, samples = 4 }) {
  const single = !!data.muscles.single; data = single ? organData(data) : ownCorners(data)
  const U = GPUBufferUsage, { VERTEX: V, FRAGMENT: S } = GPUShaderStage, { groups, band } = data.muscles, { corner, cell, bricks } = data.a, count = cell.length / 8, corners = corner.length / 3
  const atlas = brickAtlas([{ kept: Array.from({ length: count }, (_, i) => bricks.subarray(729 * i, 729 * i + 729)) }])
  if (Math.max(...atlas.size) > device.limits.maxTextureDimension3D) throw Error('The muscles do not fit in this GPU')
  const texture = device.createTexture({ label: 'Muscles · distance', size: atlas.size, dimension: '3d', format: 'r8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); device.queue.writeTexture({ texture }, atlas.data, { bytesPerRow: atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const ways = brickSlopes({ cell, bricks, parts: groups.map((g) => g.first) }).map((s) => brickAtlas([{ kept: Array.from({ length: count }, (_, i) => s.subarray(729 * i, 729 * i + 729)) }]).data), slopes = new Int8Array(4 * atlas.data.length); for (let i = 0; i < atlas.data.length; i++) for (let k = 0; k < 3; k++) slopes[4 * i + k] = ways[k][i]
  const wayOut = device.createTexture({ label: 'Muscles · slope', size: atlas.size, dimension: '3d', format: 'rgba8snorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); device.queue.writeTexture({ texture: wayOut }, slopes, { bytesPerRow: 4 * atlas.size[0], rowsPerImage: atlas.size[1] }, atlas.size)
  const rest = new Float32Array(4 * corners); for (let i = 0; i < corners; i++) rest.set(corner.subarray(3 * i, 3 * i + 3), 4 * i)
  const placed = new Float32Array(8 * corners), store = (l, d) => asset('Muscles · ' + l, d, U.STORAGE), places = store('places', placed)
  const flights=latticeFlights({groups,cell,corner,single})
  const paths=store('field transforms',flights.data)
  let spread=0
  const list = [texture.createView(), device.createSampler({ magFilter: 'linear', minFilter: 'linear' }), store('cells', cell), places, store('rest', rest), wayOut.createView(), paths]
  const layout = device.createBindGroupLayout({ entries: list.map((r, binding) => ({ binding, visibility: V | S, ...(r instanceof GPUSampler ? { sampler: {} } : r instanceof GPUBuffer ? { buffer: { type: 'read-only-storage' } } : { texture: { viewDimension: '3d' } }) })) })
  const group = device.createBindGroup({ layout, entries: list.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r })) }), empty = device.createBindGroupLayout({ entries: [] }), nothing = device.createBindGroup({ layout: empty, entries: [] })
  const check = async (code) => { const module = device.createShaderModule({ label: 'Muscles · distance', code }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Muscles ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message); return module }
  const pipe = async (code, [v, f], first, more, o) => { const module = await check(code); return device.createRenderPipelineAsync({ label: 'Muscles · ' + f, layout: device.createPipelineLayout({ bindGroupLayouts: [first, empty, layout, ...more] }), vertex: { module, entryPoint: v }, fragment: { module, entryPoint: f, targets: o.targets }, primitive: { cullMode: 'front' }, multisample: { count: o.count }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: o.compare } }) }
  const shared = common(count, corners, band, atlas.row), sinew = groups.find((g) => g.kind === 'sinew')?.first ?? count, cast = await pipe(light.shadowWgsl + shared + shadowCode, ['castVertex', 'castFragment'], light.shadowLayout, [], { targets: [], count: 1, compare: 'less' })
  const shapes = muscleShapes({ groups, lean: data.muscles.lean, a: data.a }), muscles = groups.filter((g) => g.kind !== 'sinew'), id = new Map(groups.map((g) => [g, g.kind === 'sinew' ? 'sinew' : single ? g.name : LAYER_PARTS[muscles.indexOf(g)].id])) // the parts have the order of the groups
  if (!single && muscles.length !== LAYER_PARTS.length) throw Error('The groups of muscles and the parts of the layer are not the same')
  const restOf = (s) => { const p = new Float32Array(3 * corners), [side, low, high] = data.muscles.lean ?? [0, 0, 1]; for (let i = 0; i < corners; i++) { p.set(corner.subarray(3 * i, 3 * i + 3), 3 * i); p[3 * i + 2] = s * p[3 * i + 2] + side * Math.min(1, Math.max(0, (p[3 * i + 1] - low) / (high - low))) } return p }
  const bothSides = () => { const all = new Float32Array(8 * corners); [1, -1].forEach((s, l) => { const p = restOf(s); for (let i = 0; i < corners; i++) all.set(p.subarray(3 * i, 3 * i + 3), 4 * (i + l * corners)) }); return all }
  const sides = single ? [1] : [1, -1], bonesOf = (s) => Uint8Array.from({ length: 4 * corners }, (_, i) => data.a.bone[8 * (i >> 2) + (s < 0 ? 4 : 0) + (i & 3)])
  const air = breath && sides.map((s) => { const bones = bonesOf(s); return single ? { bones, bend: organBend(breath, data.muscles, data.a), ways: organWays(breath, data.muscles, data.a) } : wallWays(breath, restOf(s), bones, data.a.share) })
  const back = single ? [] : sides.map((side) => broadBack({ own: data.own, cell, rest: restOf(side), bones: bonesOf(side), shares: data.a.share, side }))
  let painted = null, project = null, join = null, mend = null; const shown = new Set(groups.map((g) => g.name))
  const draw = (pass, on) => { pass.setBindGroup(1, nothing); pass.setBindGroup(2, group); for (const g of groups) if (g.count && shown.has(g.name) && on[id.get(g)] > 0) { pass.draw(36, g.count, 0, g.first); if (!single) pass.draw(36, g.count, 0, g.first + count) } }
  return {
    explode(amount) {
      if(spread===amount)return
      spread=amount
      device.queue.writeBuffer(paths,0,flights.update(amount))
    },
    get painted() { return !!painted }, groups, shapes, bricks: count, corners, bytes: 5 * atlas.data.length + cell.byteLength, places: placed,
    /** Which groups are drawn: names, or null for all. */
    show(names) { shown.clear(); for (const g of groups) if (!names || names.includes(g.name)) shown.add(g.name) },
    /** M: 12 numbers for each matrix (layer-rig.js). lattice: live solver binding; without it the muscles follow the bones and keep their volume by width. amount: breaths above the end of a quiet breath out. */
    update(M, lattice = null, amount = 0) {
      if (lattice) {
        project ??= lattice.bind(sides.map((s,i)=>({
          rest:restOf(s), bones:bonesOf(s), shares:data.a.share, air:air?.[i], back:back[i],
        })), places)
        project(amount)
        return
      }
      shapes.place(M, placed)
      back.forEach((b, s) => b.move(M, placed, s * corners))
      air?.forEach((a, s) => breathe(a, amount, M, a.bones, data.a.share, placed, s * corners))
      device.queue.writeBuffer(places, 0, placed)
    },
    /** Hold the muscles under the skin of the pose (skin-join.js), then figure(matrices of the figure, air) for each picture and settle(cmd) before its passes. */
    async joinSkin() { join = await (await import('./skin-join.js')).createSkinJoin({ device }, { places, cells: list[2], rest: bothSides(), count: { corners, cells: count } }) },
    /** Put cells right that a movement turns over (cell-mend.js); figure() and settle() as for the join. */
    async mendCells() { mend = await createCellMend({ device }, { places, cells: list[2], rest: bothSides(), count: { corners, cells: count } }) },
    figure(matrices, air = 0, surfacePose = null) { join?.update(matrices, air, surfacePose); mend?.update(matrices) },
    settle(cmd) { join?.place(cmd); mend?.place(cmd) },
    /** wgsl: layered(3) of ../ana/look.js, layout: its table, targets: colour and number. */
    async paintWith({ wgsl, layout: table, targets }) { painted = await pipe(light.wgsl + (/fn project\(/.test(light.wgsl) ? '' : projectionWGSL) + wgsl + shared + seenWGSL(true) + (single ? '' : coverCode) + pictureCode(sinew, muscles.map((g, i) => [g.first + g.count, layer(id.get(g)).n + 'u']).reverse(), single ? groups.map((g) => [g.first + g.count, ORGANS[g.name].join()]).reverse() : []), ['cellVertex', 'cellFragment'], light.layout, [table], { targets, count: samples, compare: 'greater' }) },
    /** on: clearOf() of person-layers.js. table: the bind group of the numbers. */
    renderLayered(pass, on, table) { if (!painted) return; pass.setPipeline(painted); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(3, table); draw(pass, on) },
    /** In the shadow pass of light.js. */
    shadow(pass, on) { pass.setPipeline(cast); pass.setBindGroup(0, light.shadowBindGroup); draw(pass, on) },
  }
}
