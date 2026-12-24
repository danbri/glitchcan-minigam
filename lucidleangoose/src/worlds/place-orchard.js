// The orchard of Ana: sky, grass, apple trees, a basket. One of the places of worlds/ana.js; what a place has: worlds/ana-places.js.
// The scenery stands still, so its picture is stored: linear light, pressed below 1 and as a square root, with the share that the sun has in it, and how much of the sun comes
// through the trees. A new picture is made only when the camera or the light map moved. Where her shadow or that of the near boughs can fall, the one map of light.js says how
// much of the sun is there, for each picture; elsewhere the shadow of the near boughs is in the store too. While the camera moves, a picture with half of the lines and four
// samples for each point is drawn; when it rests, the full one is made in PARTS pictures, so that no single picture takes long. Only the pieces inside the view are drawn
// (engine/pieces.js), the trees from near to far and then the ground. The near boughs move: first their depth, then light only for the points that are seen. Numbers: docs/people-body/orchard-pick.md, "Time of a picture".
import { PRESS, SAMPLES } from '../engine/ana/look.js'
import { sharedGovernor } from '../engine/governor.js'
import { glow, lamp, quickWGSL } from '../engine/ana/light.js'
import { CROP } from '../engine/ana/crop.js'
import { inMap, inView, pieces, runs } from '../engine/pieces.js'
import { WAY, ground } from './orchard-ground.js'
import { PERSON } from '../engine/apple-tree.js'
import { APPLE, BARK, CORNER, LEAF, STALK, VIEW, WIDE, castWGSL, nearCastWGSL, nearValues, nearWGSL, orchardTreesAway, treesWGSL } from './orchard-trees.js'

// A late summer afternoon: a warm sun from her right, a clear blue sky, dry grass that throws warm light back.
export const light = Object.freeze({ sun: lamp([0.42, 0.6, 0.68], '#ffeacf', 6.6), fill: lamp([0.9, 0.35, -0.45], '#ffeeda', 1.0), sky: glow('#eaf0f7', 2.3), ground: glow('#cdb78c', 1.8) })

/** The solver knows no trunk and no basket. Trunks stand outside of where she falls (1.7 m). The basket is on the grass at her left side, where she can see it. */
const BASKET = { x: 0.06, z: -0.9, bottom: 0.012, top: 0.147, baseRadius: 0.128, radius: 0.158, rim: 0.009 }
// Two rows along the mown way, and rows behind them: [x, z, near, tall]. a: m along the way, b: m to the right of it. The first tree has the branch that she picks from.
/** From this distance the near boughs have the simple light of twigOf and boughLit, m. */
const SIMPLE = 3.4
/** Pictures for a new full picture of the scenery after the camera moved. */
const PARTS = 6, LINKS = Array.from({ length: 17 }, (_, b) => b)
/** Free space in the first tree between her and the camera of the task 'pick' (pick.js: from). */
const SEEN = { a: [0.45, 1.0, 1.2], b: [1.35, 1.3, 3.9], r: 0.75 }
const TREES = [[-0.85, 2.1], [3.5, 2.5], [7.9, 2.2], [12.4, 2.5], [17, 2.3], [22, 2.4], [28, 2.3], [2.3, -3.4], [6.3, -2.8], [9.6, -3.0], [14.2, -2.7], [19, -3], [25, -2.9], [1.8, 7.2], [6.4, 7.6], [11, 7.1], [16.2, 7.5], [23, 7.3], [3, -8.1], [7.6, -7.7], [12.4, -8.2], [18, -7.8], [25, -8], [9, 12.5], [16, 12], [10, -13], [18, -13.4]]
  .map(([a, b], i) => [a * WAY[0] - b * WAY[1], a * WAY[1] + b * WAY[0], i < 3 || i === 7 || i === 8, i < 1 || i === 7])

/** No bough stands nearer to the camera than this, m: 1.5, and in a close view the space between the camera and her. JS and WGSL. */
const TWIG = 5, nearSide = ([x, , z]) => Math.min(1.5, Math.max(0.05, Math.hypot(x, z) - 0.55)), nearSideWGSL = 'fn nearSide(eye:vec3f)->f32{ return clamp(length(eye.xz)-.55,.05,1.5); }\n'
const material = treesWGSL + nearSideWGSL + quickWGSL + `
struct Grown { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) @interpolate(flat) kind:u32 }
@vertex fn grown(@location(0) at:vec3f,@location(1) n:vec4f,@location(2) c:vec4f)->Grown{ return Grown(project(at-F.eye.xyz),at,n.xyz,pow(c.rgb,vec3f(2.2)),u32(round(c.a*255.))); }
fn stored(l:vec3f,share:f32,frag:vec2f)->vec4f{ let g=(fract(52.9829*fract(dot(floor(frag),vec2f(.06711,.00584))))-.5)/255.; return vec4f(sqrt(press(max(l,vec3f(0.))))+g,share); }
fn haze(d:vec3f)->vec3f{ let near=sat(dot(d,L.sunTo.xyz)); return mix(vec3f(.56,.66,.50),vec3f(1.12,.94,.56),near*near); }
fn air(ray:vec3f)->vec3f{
 let h=max(.0,ray.y); var c=mix(vec3f(1.38,1.32,1.14),mix(vec3f(.50,.82,1.22),vec3f(.13,.33,.80),smoothstep(.16,.75,h)),smoothstep(-.01,.24,h)); c+=vec3f(1.5,1.,.5)*pow(sat(dot(L.sunTo.xyz,ray)),18.)*.6;
 let q=ray*vec3f(.8,1.,1.1)/max(h,.05); let big=treeNoise(q*1.1+3.); let cloud=.60*big+.28*treeNoise(q*2.9)+.12*treeNoise(q*8.3); let puff=smoothstep(.60,.80,cloud)*smoothstep(.03,.14,h); c=mix(c,mix(vec3f(1.05,1.10,1.18),vec3f(1.9,1.78,1.58),smoothstep(.60,.86,cloud)),puff*.85);
 // Far hills, a far row of trees and the hedge at the end of the field.
 let far=.030+.016*sin(4.*ray.x+1.)+.030*treeNoise(ray*vec3f(5.,0.,9.)); c=mix(mix(vec3f(.42,.55,.50),vec3f(.62,.76,.76),smoothstep(.0,.07,ray.y)),c,smoothstep(far-.0015,far+.0015,ray.y));
 let row=.010+.052*pow(treeNoise(ray*vec3f(15.,0.,19.)+4.),1.4)+.010*treeNoise(ray*vec3f(70.,40.,70.)); let leaves=treeNoise(ray*vec3f(150.,190.,150.)); c=mix(mix(vec3f(.12,.19,.055),vec3f(.33,.42,.13),leaves*sat(ray.y*22.+.2)),c,smoothstep(row-.002,row+.002,ray.y));
 let hedge=.011+.012*treeNoise(ray*vec3f(34.,0.,41.)+9.)+.003*leaves; return mix(mix(vec3f(.10,.15,.04),vec3f(.24,.31,.085),treeNoise(ray*vec3f(110.,150.,110.))),c,smoothstep(hedge-.0015,hedge+.0015,ray.y)); }
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
fn along(frag:vec2f)->vec3f{ let q=(frag/F.params.xy-.5)*vec2f(2.*F.rt.w,-2.)*F.fw.w; return F.fw.xyz+q.x*F.rt.xyz+q.y*F.up.xyz; }
struct Kept { @location(0) c:vec4f, @location(1) sun:f32 }
/** What the trees that stand still leave of the sun. Outside of the light map it is 1. */
fn kept(c:vec4f,p:vec3f,frag:vec2f)->Kept{ var s=1.; if(c.a>.004){ s=sunQuick(p+L.sunTo.xyz*.014,frag,3.,16); } return Kept(c,s); }
@fragment fn sky(@builtin(position) pos:vec4f)->Kept{ return Kept(stored(air(normalize(along(pos.xy))),0.,pos.xy),1.); }
@fragment fn skyHalf(@builtin(position) pos:vec4f)->Kept{ return Kept(stored(air(normalize(along(pos.xy*2.))),0.,pos.xy),1.); }
// Outside of the light map no tree throws a shadow on the ground: patches of noise along the light stand for it.
fn sunHere(p:vec3f,d:f32)->f32{ let to=L.sunTo.xyz; let q=shadowPoint(p).xyz; let patches=smoothstep(.40,.60,treeNoise((p-to*p.y/to.y)*vec3f(1.9,0.,1.9))); return mix(mix(patches,.58,smoothstep(7.,24.,d)),1.,smoothstep(1.,.86,max(abs(q.x),abs(q.y)))); }
/** Into the store: the light of a point through the air, and the share that the sun has in it. */
fn seen(bright:vec3f,soft:vec3f,v:vec3f,d:f32,frag:vec2f)->vec4f{ let fog=(1.-exp(-.010*max(0.,d-8.)))*.72; let grey=vec3f(.2126,.7152,.0722); let all=(bright+soft)*(1.-fog)+haze(-v)*fog; return stored(all,sat(dot(bright*(1.-fog),grey)/max(dot(all,grey),1e-4)),frag); }
@fragment fn scenery(i:Grown)->Kept{
 let p=i.p; let away=F.eye.xyz-p; let d=length(away); let v=away/d; let n=normalize(i.n); let to=L.sunTo.xyz; var c=i.c; var through=vec3f(0.); let broad=mix(treeNoise(vec3f(p.xz,0.)*.9),.5,smoothstep(12.,45.,d)); let fine=mix(treeNoise(vec3f(p.xz,3.)*17.),.5,smoothstep(3.,11.,d)); let way=smoothstep(.55,1.1,abs(dot(p.xz,vec2f(${(-WAY[1]).toFixed(3)},${WAY[0].toFixed(3)}))));
 c*=(.86+.38*broad)*(.80+.40*fine)*mix(vec3f(1.),vec3f(1.16,1.,.74),smoothstep(.45,.8,broad)*.7)*mix(vec3f(1.12,1.08,.94),vec3f(1.),way); let direct=mix(sat(to.y),sat(dot(n,to)),.35); let open=select(.55+.45*smoothstep(0.,.11,p.y),.62,i.kind==0u); if(i.kind==0u){ c*=.8; } else { through=c*vec3f(1.1,1.15,.45)*.22*sat(-dot(v,to)+.35); }
 return kept(seen((c/PI*direct+through/PI*1.8)*L.sunColour.rgb*sunHere(p,d),c/PI*(skyAt(n)*open+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))*.6),v,d,i.pos.xy),p,i.pos.xy); }
// Windfalls, the basket and what else lies on the grass.
@fragment fn things(i:Grown)->Kept{
 let p=i.p; let away=F.eye.xyz-p; let d=length(away); let v=away/d; var n=normalize(i.n); if(dot(n,v)<0.){ n=-n; } let to=L.sunTo.xyz; var c=i.c; var open=.72+.28*n.y; var shine=vec3f(0.); if(i.kind==3u){ open=.7+.3*n.y; shine=vec3f(ggx(n,v,to,.22,.045)); } else { c*=.72+.42*treeNoise(p*vec3f(109.,34.,10.)); }
 return kept(seen((c/PI*sat(dot(n,to))+shine)*L.sunColour.rgb*sunHere(p,d),c/PI*(skyAt(n)*open+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))*.6),v,d,i.pos.xy),p,i.pos.xy); }
@vertex fn standingAway(i:TreeCorner)->Tree{ var t=treeOut(i,i.at,i.n.xyz); t.pos.z*=nearSide(F.eye.xyz)/.018; return t; }
fn standsIn(i:Tree,surface:Surface,v:vec3f,d:f32)->Kept{ let q=shadowPoint(i.p).xyz; let b=treeLight(surface,v,L.sunColour.rgb*mix(treeSun(i),1.,smoothstep(1.,.86,max(abs(q.x),abs(q.y))))); return kept(seen(b.bright,b.soft,v,d,i.pos.xy),i.p,i.pos.xy); }
// One function for each material: a GPU that works out both sides of a branch pays only for its own.
${Object.entries({ Leaf: 'leafOf', Bark: 'barkOf', Fruit: 'appleOf' }).map(([k, f]) => `@fragment fn standing${k}(i:Tree)->Kept{ let s=treeStep(i); let away=F.eye.xyz-i.p; let d=length(away); let v=away/d; return standsIn(i,${f}(i,s,v),v,d); }`).join('\n')}
// Her tree: the edge of each leaf has its teeth.
struct Cut { @location(0) c:vec4f, @location(1) sun:f32, @builtin(sample_mask) mask:u32 }
@fragment fn standingCut(i:Tree)->Cut{ let s=treeStep(i); let away=F.eye.xyz-i.p; let d=length(away); let v=away/d; let k=standsIn(i,leafOf(i,s,v),v,d); return Cut(k.c,k.sun,leafMask(i,s)); }
`
// half: the picture that is drawn while the camera moves. Each of its four samples stands in another quarter of the point, so it gives one of four points here.
const join = (more, half) => quickWGSL + `
@group(1) @binding(0) var picture:${half ? 'texture_multisampled_2d<f32>' : 'texture_2d<f32>'};
@group(1) @binding(1) var deep:${half ? 'texture_depth_multisampled_2d' : 'texture_depth_2d'};
@group(1) @binding(2) var sunny:${half ? 'texture_multisampled_2d<f32>' : 'texture_2d<f32>'};
@group(1) @binding(3) var<uniform> moving:vec4f; // the part of the light map where she stands: from, to
struct Shown { @builtin(frag_depth) z:f32, @location(0) c:vec4f ${more ? ', @location(1) layer:u32' : ''} }
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn placed(@builtin(position) pos:vec4f)->Shown{
 let full=vec2i(pos.xy); ${half ? 'let at=full/2; let k=(full.x&1)+2*(full.y&1);' : 'let at=full; let k=0;'} let q=textureLoad(picture,at,k); let z=textureLoad(deep,at,k); var l=spread(q.rgb*q.rgb);
 if(z>0.&&q.a>.004){ let r=(pos.xy/F.params.xy-.5)*vec2f(2.*F.rt.w,-2.)*F.fw.w; let p=F.eye.xyz+(F.fw.xyz+r.x*F.rt.xyz+r.y*F.up.xyz)*(.018/z); let m=shadowPoint(p).xy; var s=textureLoad(sunny,at,k).r; let e=min(m-moving.xy,moving.zw-m); let live=sat(min(e.x,e.y)*20.); if(live>0.){ s=mix(s,sunQuick(p+L.sunTo.xyz*.014,pos.xy,3.,16),live); } l*=1.-q.a*(1.-s); }
 return Shown(z,${more ? 'vec4f(press(l),1.),0u' : 'vec4f(tinted(l,pos.xy,F.params),1.)'}); }
`
/** The boughs near her move in the wind, so they are drawn for each picture: first the depth with the cut edges (boughFirst), then the light where the depth is the same (bough). */
const boughs = (more) => (treesWGSL + nearSideWGSL + nearWGSL(1, 0)).replace('@builtin(position) pos', '@invariant @builtin(position) pos') + quickWGSL + `
/** A thin twig far from the camera: the mean colour, without the plates and spots of bark, which are smaller than two points of the picture there. */
fn twigOf(i:Tree)->Surface{ let young=i.light.z; return Surface(i.c*.94,normalize(i.n),vec3f(0.),mix(.85,.5,smoothstep(.2,.7,young)*step(young,.85)),mix(.5,.35,step(.3,young)),i.light.y*.83); }
struct Edge { @builtin(sample_mask) mask:u32 }
@fragment fn boughFirst(i:Tree)->Edge{ let s=treeStep(i); let fade=u32(floor(sat((distance(F.eye.xyz,i.p)-nearSide(F.eye.xyz))*5.)*4.+.5)); return Edge(leafMask(i,s)&select((1u<<fade)-1u,15u,i.kind>2u)); }
/** A leaf has 10 to 15 corners. Far from the camera the sun is counted at the corners, near it at each point of the picture. */
struct Lit { @invariant @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) q:vec4f, @location(4) light:vec4f, @location(5) @interpolate(flat) kind:u32, @location(6) sun:f32 }
@vertex fn boughLit(i:TreeCorner)->Lit{ let m=treeMoved(i.at,i.n,treeCode(i.c),i.q,i.wind); let t=treeOut(i,m.p,m.n); return Lit(t.pos,t.p,t.n,t.c,t.q,t.light,t.kind,sunQuick(t.p+L.sunTo.xyz*.022,1000.*i.at.xy,2.,12)); }
struct Bough { @location(0) c:vec4f ${more ? ', @location(1) layer:u32' : ''} }
fn boughIn(i:Tree,surface:Surface,v:vec3f,live:f32)->Bough{ let b=treeLight(surface,v,L.sunColour.rgb); let q=shadowPoint(i.p).xyz; let l=b.bright*mix(treeSun(i),live,smoothstep(1.,.9,max(abs(q.x),abs(q.y))))+b.soft; return Bough(${more ? 'vec4f(press(l),1.),0u' : 'vec4f(tinted(l,i.pos.xy,F.params),1.)'}); }
${Object.entries({ Leaf: ['leafOf(i,s,v)', 'sunQuick(i.p+L.sunTo.xyz*.022,i.pos.xy,2.,8)'], Bark: ['barkOf(i,s,v)', 'sunQuick(i.p+L.sunTo.xyz*.014,i.pos.xy,2.,8)'], Fruit: ['appleOf(i,s,v)', 'sunlitFrom(i.p+L.sunTo.xyz*.006,L.sunTo.xyz,i.pos.xy,2.)'], LeafFar: ['leafOf(i,s,v)', 'sun'], TwigFar: ['twigOf(i)', 'sun'] }).map(([k, [surface, live]]) => `@fragment fn bough${k}(i:Tree${live === 'sun' ? ',@location(6) sun:f32' : ''})->Bough{ let s=treeStep(i); let v=normalize(F.eye.xyz-i.p); return boughIn(i,${surface},v,${live}); }`).join('\n')}
`
const single = `
@group(0) @binding(0) var many:texture_depth_multisampled_2d;
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn first(@builtin(position) pos:vec4f)->@builtin(frag_depth) f32{ return textureLoad(many,vec2i(pos.xy),0); }
`
/** Corners of twelve numbers in 20 bytes: place, normal, colour and material. */
export function packed(list) {
  const n = list.reduce((s, m) => s + m.vertices.length / 12, 0), out = new ArrayBuffer(20 * n), f = new Float32Array(out), s = new Int8Array(out), u = new Uint8Array(out), indices = new Uint32Array(list.reduce((k, m) => k + m.indices.length, 0)); let at = 0, i0 = 0
  for (const { vertices: v, indices: t } of list) {
    for (let i = 0; i < t.length; i++) indices[i0 + i] = t[i] + at
    for (let i = 0; i < v.length / 12; i++) { const o = 12 * i, k = at + i; f.set(v.subarray(o, o + 3), 5 * k); const l = Math.hypot(v[o + 3], v[o + 4], v[o + 5]) || 1; for (let c = 0; c < 3; c++) { s[20 * k + 12 + c] = Math.round((127 * v[o + 3 + c]) / l); u[20 * k + 16 + c] = Math.round(255 * Math.min(1, Math.max(0, v[o + 6 + c]))) } u[20 * k + 19] = v[o + 9] }
    at += v.length / 12; i0 += t.length
  }
  return { vertices: out, indices }
}

export async function build({ device, asset }, ana) {
  const U = GPUBufferUsage, T = GPUTextureUsage, F = GPUShaderStage.FRAGMENT, { light: lit } = ana
  // The first tree carries an apple at each place that the task 'pick' knows.
  const trees = await orchardTreesAway(TREES, { sun: light.sun.to, wishes: CROP, spaces: [PERSON[0], VIEW[0], SEEN] })
  const land = packed([ground(BASKET, TREES)]), mesh = (label, vertices, indices, corner) => ({ vertices: asset('Orchard · ' + label, vertices, U.VERTEX), indices: asset('Orchard · ' + label + ', triangles', indices, U.INDEX), count: indices.length, corner })
  const FLAT = { arrayStride: 20, attributes: [{ shaderLocation: 0, format: 'float32x3', offset: 0 }, { shaderLocation: 1, format: 'snorm8x4', offset: 12 }, { shaderLocation: 2, format: 'unorm8x4', offset: 16 }] }
  /** Pieces of the ground, of her tree and of the other trees, m. */
  const near = trees.still.first, kindIn = (m) => { const v = new DataView(m.vertices.buffer, m.vertices.byteOffset, m.vertices.byteLength); return (i) => { const o = CORNER.arrayStride * i, k = v.getUint8(o + 19) & 7; return k === BARK && v.getInt16(o + 26, true) * WIDE < 0.009 * 32767 && v.getUint8(o + 30) < 0.86 * 255 ? TWIG : k } }, kindOf = kindIn(trees.still), S = CORNER.arrayStride
  const bytes = new Uint8Array(land.vertices), parts = { land: pieces(land.vertices, FLAT.arrayStride, land.indices, 0.5, { kindOf: (i) => (bytes[FLAT.arrayStride * i + 19] % 5 ? 1 : 0) }), hers: pieces(trees.still.vertices, S, trees.still.indices, 0.6, { to: near, kindOf }), others: pieces(trees.still.vertices, S, trees.still.indices, 1.5, { from: near, kindOf }), near: pieces(trees.near.vertices, S, trees.near.indices, 0.5, { kindOf: kindIn(trees.near) }) }
  const wind = nearValues(trees), windBuffer = asset('Orchard · wind', wind.data, U.UNIFORM)
  const compile = async (label, code) => { const m = device.createShaderModule({ label, code }), wrong = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (wrong) throw Error(label + ' ' + wrong.lineNum + ' ' + wrong.message); return m }
  const meshes = { land: mesh('ground', new Uint8Array(land.vertices), land.indices, FLAT), still: mesh('trees', trees.still.vertices, trees.still.indices, CORNER), near: mesh('near boughs', trees.near.vertices, trees.near.indices, CORNER) }
  const [lay, dark, flat] = await Promise.all([compile('Orchard · scenery', lit.wgsl + PRESS + material), compile('Orchard · shadow', lit.shadowWgsl + castWGSL + nearCastWGSL(1, 0)), compile('Orchard · depth', single)])
  const windLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {} }] }), windGroup = device.createBindGroup({ layout: windLayout, entries: [{ binding: 0, resource: { buffer: windBuffer } }] })
  const layoutOf = (...bindGroupLayouts) => device.createPipelineLayout({ bindGroupLayouts }), four = { count: SAMPLES }, depth = (depthWriteEnabled, depthCompare) => ({ format: 'depth32float', depthWriteEnabled, depthCompare })
  const seen = (label, vertex, fragment, corner, compare = 'greater') => device.createRenderPipelineAsync({ label: 'Orchard · ' + label, layout: layoutOf(lit.layout), vertex: { module: lay, entryPoint: vertex, buffers: corner ? [corner] : [] }, fragment: { module: lay, entryPoint: fragment, targets: [{ format: 'rgba8unorm' }, { format: 'r8unorm' }] }, multisample: four, depthStencil: depth(!!corner, compare) })
  const thrown = (label, entryPoint, ...groups) => device.createRenderPipelineAsync({ label: 'Orchard · ' + label, layout: layoutOf(lit.shadowLayout, ...groups), vertex: { module: dark, entryPoint, buffers: [CORNER] }, depthStencil: depth(true, 'less') })
  const [grass, things, bark, leaf, leafCut, fruit, sky, skyHalf, shade, shadeNear, one] = await Promise.all([
    seen('ground', 'grown', 'scenery', FLAT), seen('things', 'grown', 'things', FLAT), seen('wood', 'standingAway', 'standingBark', CORNER), seen('leaves', 'standingAway', 'standingLeaf', CORNER), seen('leaves of her tree', 'standingAway', 'standingCut', CORNER), seen('fruit', 'standingAway', 'standingFruit', CORNER), seen('sky', 'whole', 'sky', null, 'equal'), seen('sky, half', 'whole', 'skyHalf', null, 'equal'), thrown('shadow', 'treeThrown'), thrown('shadow of the near boughs', 'treeNearThrown', windLayout),
    device.createRenderPipelineAsync({ label: 'Orchard · depth', layout: 'auto', vertex: { module: flat, entryPoint: 'whole' }, fragment: { module: flat, entryPoint: 'first', targets: [] }, depthStencil: depth(true, 'always') }),
  ])
  const draw = (pass, pipeline, { vertices, indices, count }, from = 0, to = count) => { pass.setPipeline(pipeline); pass.setVertexBuffer(0, vertices); pass.setIndexBuffer(indices, 'uint32'); pass.drawIndexed(to - from, 1, from) }
  /** Parts of a mesh: list of [first index, how many]. */
  const drawParts = (pass, pipeline, { vertices, indices }, list) => { pass.setPipeline(pipeline); pass.setVertexBuffer(0, vertices); pass.setIndexBuffer(indices, 'uint32'); for (const [from, count] of list) pass.drawIndexed(count, 1, from) }
  // A cut in the shader costs the early depth test. On a headset, where the picture is new all the time, no leaf is cut.
  const cut = sharedGovernor().stats().tier !== 'quest'
  // The ground throws no shadow.
  lit.scenery((pass) => { const see = inMap(lit.map.rows); drawParts(pass, shade, meshes.still, runs([...parts.hers, ...parts.others], see)) }, (pass) => { if (!picks) return false; pass.setBindGroup(1, windGroup); draw(pass, shadeNear, meshes.near) })
  const uniform = { binding: 3, visibility: F, buffer: {} }, stored = (multisampled) => device.createBindGroupLayout({ entries: [{ binding: 0, visibility: F, texture: { sampleType: 'unfilterable-float', multisampled } }, { binding: 1, visibility: F, texture: { sampleType: 'depth', multisampled } }, { binding: 2, visibility: F, texture: { sampleType: 'unfilterable-float', multisampled } }, uniform] }), pair = stored(false), pairHalf = stored(true)
  /** pictures: full ones that were made; half: pictures while the camera moved; pending: the full one is not ready (player.js draws on, also in a pause). */
  const stats = { triangles: Object.values(meshes).reduce((n, m) => n + m.count / 3, 0), near: meshes.near.count / 3, grow: Math.round(trees.stats.ms), pictures: 0, half: 0, kept: 0, pending: false, bytes: 0 }
  const moving = new Float32Array(4), movingBuffer = device.createBuffer({ label: 'Orchard · where something moves', size: 16, usage: U.UNIFORM | U.COPY_DST })
  let t = null, whole = null, half = null, full = '', low = '', part = 0, show = 'full', picks = false, inSight = []
  function sized(width, height) {
    if (t?.size[0] === width && t.size[1] === height) return
    for (const x of Object.values(t ?? {})) x.destroy?.()
    const make = (label, format, sampleCount = 1, size = [width, height]) => device.createTexture({ label: 'Orchard · ' + label, size, format, sampleCount, usage: T.RENDER_ATTACHMENT | T.TEXTURE_BINDING }), small = [Math.ceil(width / 2), Math.ceil(height / 2)]
    t = { size: [width, height], many: make('colour, four samples', 'rgba8unorm', SAMPLES), manySun: make('sun, four samples', 'r8unorm', SAMPLES), deepMany: make('depth, four samples', 'depth32float', SAMPLES), picture: make('stored picture', 'rgba8unorm'), sun: make('stored sun', 'r8unorm'), deep: make('stored depth', 'depth32float'),
      half: make('half picture', 'rgba8unorm', SAMPLES, small), halfSun: make('half picture, sun', 'r8unorm', SAMPLES, small), halfDeep: make('half picture, depth', 'depth32float', SAMPLES, small) }
    const group = (layout, ...list) => device.createBindGroup({ layout, entries: [...list.map((x, binding) => ({ binding, resource: x.createView() })), { binding: 3, resource: { buffer: movingBuffer } }] })
    whole = group(pair, t.picture, t.deep, t.sun); half = group(pairHalf, t.half, t.halfDeep, t.halfSun); t.sampled = device.createBindGroup({ layout: one.getBindGroupLayout(0), entries: [{ binding: 0, resource: t.deepMany.createView() }] })
    full = low = ''; stats.bytes = width * height * (4 * 4 + 4 + 4 * 4 + 4 + 1 + 4 + 9)
  }
  /** The scenery in a pass of w x h points: rows from a to b. */
  function scene(pass, view, w, h, air, a = 0, b = h) {
    const { eye, fw } = view, side = nearSide(eye), rows = [a / h, b / h], far = (p) => p.at.reduce((s, v, k) => s + (v - eye[k]) * fw[k], 0) - p.r, seen = inView(view, w / h, rows, side), standing = [...parts.hers, ...parts.others].filter(seen).sort((p, q) => far(p) - far(q)), only = (list) => list.map((p) => [p.from, p.count]), ground = inView(view, w / h, rows)
    pass.setBindGroup(0, lit.rest); const deepTo = (z) => pass.setViewport(0, 0, w, h, 0, z); if (b - a < h) pass.setScissorRect(0, a, Math.floor(w), b - a)
    deepTo(0.018 / side) // the near side of the trees is at `side`, with the same depth numbers
    drawParts(pass, bark, meshes.still, only(standing.filter((p) => p.kind === BARK || p.kind === TWIG))); drawParts(pass, fruit, meshes.still, only(standing.filter((p) => p.kind === APPLE)))
    for (const [pipeline, hers] of [[cut ? leafCut : leaf, true], [leaf, false]]) drawParts(pass, pipeline, meshes.still, only(standing.filter((p) => p.kind === LEAF && p.from < near === hers)))
    deepTo(1); drawParts(pass, things, meshes.land, runs(parts.land, (p) => p.kind === 1 && ground(p))); drawParts(pass, grass, meshes.land, runs(parts.land, (p) => p.kind === 0 && ground(p))); pass.setPipeline(air); pass.draw(3); pass.end()
  }
  const targets = (list, loadOp, storeOp) => list.map(([view, to]) => ({ view: view.createView(), ...(to && { resolveTarget: to.createView() }), loadOp, storeOp, clearValue: [0, 0, 0, 0] })), deepOf = (x, depthLoadOp) => ({ view: x.createView(), depthLoadOp, depthStoreOp: 'store', depthClearValue: 0 })
  /** Parts k to n of PARTS of the full picture. */
  function make(cmd, view, width, height, k, n) {
    const last = n === PARTS, row = (i) => Math.round((height * i) / PARTS), first = k === 0
    const pass = cmd.beginRenderPass({ label: 'Orchard · scenery', colorAttachments: targets(last ? [[t.many, t.picture], [t.manySun, t.sun]] : [[t.many], [t.manySun]], first ? 'clear' : 'load', last ? 'discard' : 'store'), depthStencilAttachment: deepOf(t.deepMany, first ? 'clear' : 'load') })
    scene(pass, view, width, height, sky, row(k), row(n)); if (!last) return
    const to = cmd.beginRenderPass({ label: 'Orchard · depth', colorAttachments: [], depthStencilAttachment: deepOf(t.deep, 'clear') }); to.setPipeline(one); to.setBindGroup(0, t.sampled); to.draw(3); to.end(); stats.pictures++
  }
  return {
    stats,
    /** The camera rests while the middle of the view is within this distance, m. */
    still: { body: 0.12, trunk: 0.08, hands: 0.09, face: 0.045 },
    /** Directions from which no bough hides her: orchard-trees.js keeps this line free (VIEW). Turn and height of the camera, rad. */
    from: { face: [-0.75, -0.02], hands: [-0.75, 0.16] },
    clear() { full = low = '' },
    async paint(out, to) {
      const more = to.length > 1, base = lit.wgsl + out + (more ? '' : PRESS), [module, small, moves] = await Promise.all([compile('Orchard · picture', base + join(more)), compile('Orchard · half picture', base + join(more, true)), compile('Orchard · near boughs', base + boughs(more))])
      const over = (label, module, layout) => device.createRenderPipelineAsync({ label: 'Orchard · ' + label, layout: layoutOf(lit.layout, layout), vertex: { module, entryPoint: 'whole' }, fragment: { module, entryPoint: 'placed', targets: to }, multisample: four, depthStencil: depth(true, 'greater-equal') })
      const near = (name, vertex, fragment, targets, stencil) => device.createRenderPipelineAsync({ label: 'Orchard · near boughs, ' + name, layout: layoutOf(lit.layout, windLayout), vertex: { module: moves, entryPoint: vertex, buffers: [CORNER] }, fragment: { module: moves, entryPoint: fragment, targets }, multisample: four, depthStencil: stencil }), bough = (name, fragment, vertex = 'treeNear') => near(name, vertex, 'bough' + fragment, to, depth(false, 'equal'))
      const [full, half, first, leaf, bark, fruit, leafFar, twigFar] = await Promise.all([over('picture', module, pair), over('half picture', small, pairHalf),
        near('depth', 'treeNear', 'boughFirst', to.map((x) => ({ ...x, blend: undefined, writeMask: 0 })), depth(true, 'greater')), bough('leaves', 'Leaf'), bough('wood', 'Bark'), bough('fruit', 'Fruit'), bough('far leaves', 'LeafFar', 'boughLit'), bough('far twigs', 'TwigFar', 'boughLit')])
      return { full, half, first, leaf, bark, fruit, leafFar, twigFar }
    },
    /** Before her shadow is drawn: the time of the world, s, and what she does with the apples. The boughs that reach into her space are there only when she picks from them. */
    at(time, calm, task) { if (picks !== !!task.hang) { picks = !!task.hang; lit.again() } if (!picks) return; wind.wind = calm ? 0 : 0.6; task.hang(wind.at(time), trees.fruit); device.queue.writeBuffer(windBuffer, 0, wind.data) },
    prepare(cmd, view, width, height) {
      const { eye, rt, up, fw, f } = view; sized(width, height); const now = [...eye, ...rt, ...up, ...fw, f, lit.placed, picks].join()
      const r = lit.map.rows, on = (k, p) => r[4 * k] * p[0] + r[4 * k + 1] * p[1] + r[4 * k + 2] * p[2] + r[4 * k + 3], places = LINKS.map((b) => ana.point(b, [0, 0, 0]))
      for (const k of [0, 1]) { const at = places.map((p) => on(k, p)), u = 0.35 * Math.hypot(r[4 * k], r[4 * k + 1], r[4 * k + 2]); moving[k] = Math.min(...at) - u; moving[k + 2] = Math.max(...at) + u } device.queue.writeBuffer(movingBuffer, 0, moving)
      // The near boughs: what can be in the view; the wind or a hand moves them by up to 0.35 m. Apples and stalks have places of their own.
      if (picks) { const near = inView(view, width / height), away = (p) => Math.hypot(...p.at.map((v, k) => v - eye[k])) - p.r > SIMPLE + 0.15, own = (p) => p.kind === APPLE || p.kind === STALK, there = parts.near.filter((p) => own(p) || near({ at: p.at, r: p.r + 0.35 })), of = (test) => runs(there, test)
        inSight = [['first', of(() => true)], ['bark', of((p) => p.kind === BARK || p.kind === STALK || (p.kind === TWIG && !away(p)))], ['leaf', of((p) => p.kind === LEAF && !away(p))], ['fruit', of((p) => p.kind === APPLE)], ['twigFar', of((p) => p.kind === TWIG && away(p))], ['leafFar', of((p) => p.kind === LEAF && away(p))]] }
      stats.pending = false; if (now === full) { stats.kept++; show = 'full'; return }
      if (!full) { make(cmd, view, width, height, 0, PARTS); full = now; show = 'full'; return } // the first one, at once
      stats.pending = true; show = 'half'
      if (now !== low) { low = now; part = 0; stats.half++; scene(cmd.beginRenderPass({ label: 'Orchard · half scenery', colorAttachments: targets([[t.half], [t.halfSun]], 'clear', 'store'), depthStencilAttachment: deepOf(t.halfDeep, 'clear') }), view, width / 2, height / 2, skyHalf); return }
      make(cmd, view, width, height, part, ++part); if (part === PARTS) { full = now; show = 'full'; stats.pending = false }
    },
    draw(pass, use) { pass.setBindGroup(0, lit.bindGroup); if (picks) { pass.setBindGroup(1, windGroup); for (const [name, list] of inSight) if (list.length) drawParts(pass, use[name], meshes.near, list) } pass.setBindGroup(1, show === 'full' ? whole : half); pass.setPipeline(use[show]); pass.draw(3) },
  }
}
