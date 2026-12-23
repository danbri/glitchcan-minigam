// The orchard of Ana: sky, grass, apple trees, a basket. One of the places of worlds/ana.js; what a place has: worlds/ana-places.js.
// The scenery stands still, so its picture is stored: linear light, pressed below 1 and as a square root, with the share that the sun has in it. A new picture is made only
// when the camera or the light map moved. Her shadow and that of the trees round her come from the one map of light.js, for each picture: they take away the share of the sun.
import { PRESS, SAMPLES } from '../engine/ana/look.js'
import { sharedGovernor } from '../engine/governor.js'
import { glow, lamp } from '../engine/ana/light.js'
import { CROP } from '../engine/ana/crop.js'
import { WAY, ground } from './orchard-ground.js'
import { PERSON } from '../engine/apple-tree.js'
import { CORNER, VIEW, castWGSL, nearCastWGSL, nearValues, nearWGSL, orchardTreesAway, treesWGSL } from './orchard-trees.js'

// A late summer afternoon: a warm sun from her right, a clear blue sky, dry grass that throws warm light back.
export const light = Object.freeze({ sun: lamp([0.42, 0.6, 0.68], '#ffeacf', 6.6), fill: lamp([0.9, 0.35, -0.45], '#ffeeda', 1.0), sky: glow('#eaf0f7', 2.3), ground: glow('#cdb78c', 1.8) })

/** The solver knows no trunk and no basket. Trunks stand outside of where she falls (1.7 m). The basket is on the grass at her left side, where she can see it. */
const BASKET = { x: 0.06, z: -0.9, bottom: 0.012, top: 0.147, baseRadius: 0.128, radius: 0.158, rim: 0.009 }
// Two rows along the mown way, and rows behind them: [x, z, near, tall]. a: m along the way, b: m to the right of it. The first tree has the branch that she picks from.
/** Free space in the first tree between her and the camera of the task 'pick' (pick.js: from). */
const SEEN = { a: [0.45, 1.0, 1.2], b: [1.35, 1.3, 3.9], r: 0.75 }
const TREES = [[-0.85, 2.1], [3.5, 2.5], [7.9, 2.2], [12.4, 2.5], [17, 2.3], [22, 2.4], [28, 2.3], [0.7, -3.1], [5.1, -2.8], [9.6, -3.0], [14.2, -2.7], [19, -3], [25, -2.9], [1.8, 7.2], [6.4, 7.6], [11, 7.1], [16.2, 7.5], [23, 7.3], [3, -8.1], [7.6, -7.7], [12.4, -8.2], [18, -7.8], [25, -8], [9, 12.5], [16, 12], [10, -13], [18, -13.4]]
  .map(([a, b], i) => [a * WAY[0] - b * WAY[1], a * WAY[1] + b * WAY[0], i < 3 || i === 7 || i === 8, i < 1 || i === 7])

/** No bough stands nearer to the camera than this, m: 1.5, and in a close view the space between the camera and her. JS and WGSL. */
const nearSide = ([x, , z]) => Math.min(1.5, Math.max(0.05, Math.hypot(x, z) - 0.55)), nearSideWGSL = 'fn nearSide(eye:vec3f)->f32{ return clamp(length(eye.xz)-.55,.05,1.5); }\n'
const material = treesWGSL + nearSideWGSL + `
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
@fragment fn sky(@builtin(position) pos:vec4f)->@location(0) vec4f{ return stored(air(normalize(along(pos.xy))),0.,pos.xy); }
// Outside of the light map no tree throws a shadow on the ground: patches of noise along the light stand for it.
fn sunHere(p:vec3f,d:f32)->f32{ let to=L.sunTo.xyz; let q=shadowPoint(p).xyz; let patches=smoothstep(.40,.60,treeNoise((p-to*p.y/to.y)*vec3f(1.9,0.,1.9))); return mix(mix(patches,.58,smoothstep(7.,24.,d)),1.,smoothstep(1.,.86,max(abs(q.x),abs(q.y)))); }
/** Into the store: the light of a point through the air, and the share that the sun has in it. */
fn seen(bright:vec3f,soft:vec3f,v:vec3f,d:f32,frag:vec2f)->vec4f{ let fog=(1.-exp(-.010*max(0.,d-8.)))*.72; let grey=vec3f(.2126,.7152,.0722); let all=(bright+soft)*(1.-fog)+haze(-v)*fog; return stored(all,sat(dot(bright*(1.-fog),grey)/max(dot(all,grey),1e-4)),frag); }
@fragment fn scenery(i:Grown)->@location(0) vec4f{
 let p=i.p; let away=F.eye.xyz-p; let d=length(away); let v=away/d; var n=normalize(i.n); if(i.kind!=0u&&i.kind!=5u&&dot(n,v)<0.){ n=-n; }
 let to=L.sunTo.xyz; let nl=dot(n,to); var c=i.c; var direct=sat(nl); var open=1.; var shine=vec3f(0.); var through=vec3f(0.);
 let sun=sunHere(p,d);
 if(i.kind==0u||i.kind==5u){ let broad=mix(treeNoise(vec3f(p.xz,0.)*.9),.5,smoothstep(12.,45.,d)); let fine=mix(treeNoise(vec3f(p.xz,3.)*17.),.5,smoothstep(3.,11.,d)); let way=smoothstep(.55,1.1,abs(dot(p.xz,vec2f(${(-WAY[1]).toFixed(3)},${WAY[0].toFixed(3)})))); c*=(.86+.38*broad)*(.80+.40*fine)*mix(vec3f(1.),vec3f(1.16,1.,.74),smoothstep(.45,.8,broad)*.7)*mix(vec3f(1.12,1.08,.94),vec3f(1.),way); direct=mix(sat(to.y),direct,.35); open=select(.55+.45*smoothstep(0.,.11,p.y),.62,i.kind==0u); if(i.kind==0u){ c*=.8; } else { through=c*vec3f(1.1,1.15,.45)*.22*sat(-dot(v,to)+.35); } }
 else if(i.kind==3u){ open=.7+.3*n.y; shine=vec3f(ggx(n,v,to,.22,.045)); }
 else { c*=.72+.42*treeNoise(p*vec3f(109.,34.,10.)); open=.72+.28*n.y; }
 return seen((c/PI*direct+through/PI*1.8+shine)*L.sunColour.rgb*sun,c/PI*(skyAt(n)*open+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))*.6),v,d,i.pos.xy); }
@vertex fn standingAway(i:TreeCorner)->Tree{ var t=treeOut(i,i.at,i.n.xyz); t.pos.z*=nearSide(F.eye.xyz)/.018; return t; }
fn standsIn(i:Tree,s:Step)->vec4f{ let away=F.eye.xyz-i.p; let d=length(away); let v=away/d; let q=shadowPoint(i.p).xyz; let b=treeLight(treeSurface(i,s,v),v,L.sunColour.rgb*mix(treeSun(i),1.,smoothstep(1.,.86,max(abs(q.x),abs(q.y))))); return seen(b.bright,b.soft,v,d,i.pos.xy); }
@fragment fn standing(i:Tree)->@location(0) vec4f{ return standsIn(i,treeStep(i)); }
// Her tree: the edge of each leaf has its teeth.
struct Cut { @location(0) c:vec4f, @builtin(sample_mask) mask:u32 }
@fragment fn standingCut(i:Tree)->Cut{ let s=treeStep(i); return Cut(standsIn(i,s),leafMask(i,s)); }
`
const join = (more) => `
@group(1) @binding(0) var picture:texture_2d<f32>;
@group(1) @binding(1) var deep:texture_depth_2d;
struct Shown { @builtin(frag_depth) z:f32, @location(0) c:vec4f ${more ? ', @location(1) layer:u32' : ''} }
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
@fragment fn placed(@builtin(position) pos:vec4f)->Shown{
 let at=vec2i(pos.xy); let q=textureLoad(picture,at,0); let z=textureLoad(deep,at,0); var l=spread(q.rgb*q.rgb);
 if(z>0.&&q.a>.004){ let r=(pos.xy/F.params.xy-.5)*vec2f(2.*F.rt.w,-2.)*F.fw.w; let p=F.eye.xyz+(F.fw.xyz+r.x*F.rt.xyz+r.y*F.up.xyz)*(.018/z); l*=1.-q.a*(1.-sunlitFrom(p+L.sunTo.xyz*.006,L.sunTo.xyz,pos.xy,3.)); }
 return Shown(z,${more ? 'vec4f(press(l),1.),0u' : 'vec4f(tinted(l,pos.xy,F.params),1.)'}); }
`
/** The boughs near her move in the wind, so they are drawn for each picture. */
const boughs = (more) => treesWGSL + nearSideWGSL + nearWGSL(1, 0) + `
struct Bough { @location(0) c:vec4f ${more ? ', @location(1) layer:u32' : ''}, @builtin(sample_mask) mask:u32 }
@fragment fn bough(i:Tree)->Bough{ let s=treeStep(i); let fade=u32(floor(sat((distance(F.eye.xyz,i.p)-nearSide(F.eye.xyz))*5.)*4.+.5)); let mask=leafMask(i,s)&select((1u<<fade)-1u,15u,i.kind>2u); let v=normalize(F.eye.xyz-i.p); let b=treeLight(treeSurface(i,s,v),v,L.sunColour.rgb); let q=shadowPoint(i.p).xyz;
 let l=b.bright*mix(treeSun(i),sunlitFrom(i.p+L.sunTo.xyz*select(.006,.014,i.kind==2u),L.sunTo.xyz,i.pos.xy,2.),smoothstep(1.,.9,max(abs(q.x),abs(q.y))))+b.soft; return Bough(${more ? 'vec4f(press(l),1.),0u' : 'vec4f(tinted(l,i.pos.xy,F.params),1.)'},mask); }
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
  const wind = nearValues(trees), windBuffer = asset('Orchard · wind', wind.data, U.UNIFORM)
  const compile = async (label, code) => { const m = device.createShaderModule({ label, code }), wrong = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (wrong) throw Error(label + ' ' + wrong.lineNum + ' ' + wrong.message); return m }
  const FLAT = { arrayStride: 20, attributes: [{ shaderLocation: 0, format: 'float32x3', offset: 0 }, { shaderLocation: 1, format: 'snorm8x4', offset: 12 }, { shaderLocation: 2, format: 'unorm8x4', offset: 16 }] }
  const meshes = { land: mesh('ground', new Uint8Array(land.vertices), land.indices, FLAT), still: mesh('trees', trees.still.vertices, trees.still.indices, CORNER), near: mesh('near boughs', trees.near.vertices, trees.near.indices, CORNER) }
  const [lay, dark, flat] = await Promise.all([compile('Orchard · scenery', lit.wgsl + PRESS + material), compile('Orchard · shadow', lit.shadowWgsl + castWGSL + nearCastWGSL(1, 0)), compile('Orchard · depth', single)])
  const windLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {} }] }), windGroup = device.createBindGroup({ layout: windLayout, entries: [{ binding: 0, resource: { buffer: windBuffer } }] })
  const layoutOf = (...bindGroupLayouts) => device.createPipelineLayout({ bindGroupLayouts }), four = { count: SAMPLES }, depth = (depthWriteEnabled, depthCompare) => ({ format: 'depth32float', depthWriteEnabled, depthCompare })
  const seen = (label, vertex, fragment, corner, compare = 'greater') => device.createRenderPipelineAsync({ label: 'Orchard · ' + label, layout: layoutOf(lit.layout), vertex: { module: lay, entryPoint: vertex, buffers: corner ? [corner] : [] }, fragment: { module: lay, entryPoint: fragment, targets: [{ format: 'rgba8unorm' }] }, multisample: four, depthStencil: depth(!!corner, compare) })
  const thrown = (label, entryPoint, ...groups) => device.createRenderPipelineAsync({ label: 'Orchard · ' + label, layout: layoutOf(lit.shadowLayout, ...groups), vertex: { module: dark, entryPoint, buffers: [CORNER] }, depthStencil: depth(true, 'less') })
  const [scenery, standing, standingCut, sky, shade, shadeNear, one] = await Promise.all([
    seen('ground', 'grown', 'scenery', FLAT), seen('trees', 'standingAway', 'standing', CORNER), seen('her tree', 'standingAway', 'standingCut', CORNER), seen('sky', 'whole', 'sky', null, 'equal'), thrown('shadow', 'treeThrown'), thrown('shadow of the near boughs', 'treeNearThrown', windLayout),
    device.createRenderPipelineAsync({ label: 'Orchard · depth', layout: 'auto', vertex: { module: flat, entryPoint: 'whole' }, fragment: { module: flat, entryPoint: 'first', targets: [] }, depthStencil: depth(true, 'always') }),
  ])
  const draw = (pass, pipeline, { vertices, indices, count }, from = 0, to = count) => { pass.setPipeline(pipeline); pass.setVertexBuffer(0, vertices); pass.setIndexBuffer(indices, 'uint32'); pass.drawIndexed(to - from, 1, from) }
  // A cut in the shader costs the early depth test. On a headset, where the picture is new all the time, no leaf is cut.
  const cut = sharedGovernor().stats().tier === 'quest' ? 0 : trees.still.first
  // The ground throws no shadow.
  lit.scenery((pass) => draw(pass, shade, meshes.still), (pass) => { if (!picks) return; pass.setBindGroup(1, windGroup); draw(pass, shadeNear, meshes.near) })
  const pair = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: F, texture: { sampleType: 'unfilterable-float' } }, { binding: 1, visibility: F, texture: { sampleType: 'depth' } }] })
  const stats = { triangles: Object.values(meshes).reduce((n, m) => n + m.count / 3, 0), near: meshes.near.count / 3, grow: Math.round(trees.stats.ms), pictures: 0, kept: 0, bytes: 0 }
  let many, deepMany, picture, deep, group, sampled, key = '', picks = false
  function sized(width, height) {
    if (picture?.width === width && picture.height === height) return
    for (const t of [many, deepMany, picture, deep]) t?.destroy()
    const make = (label, format, usage, sampleCount = 1) => device.createTexture({ label: 'Orchard · ' + label, size: [width, height], format, sampleCount, usage })
    many = make('colour, four samples', 'rgba8unorm', T.RENDER_ATTACHMENT, SAMPLES); deepMany = make('depth, four samples', 'depth32float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING, SAMPLES)
    picture = make('stored picture', 'rgba8unorm', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING); deep = make('stored depth', 'depth32float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING)
    group = device.createBindGroup({ layout: pair, entries: [picture, deep].map((t, binding) => ({ binding, resource: t.createView() })) }); sampled = device.createBindGroup({ layout: one.getBindGroupLayout(0), entries: [{ binding: 0, resource: deepMany.createView() }] })
    key = ''; stats.bytes = width * height * 40
  }
  return {
    stats,
    /** The camera rests while the middle of the view is within this distance, m. */
    still: { body: 0.12, trunk: 0.05, hands: 0.09, face: 0.012 },
    /** Directions from which no bough hides her: orchard-trees.js keeps this line free (VIEW). Turn and height of the camera, rad. */
    from: { face: [-0.75, -0.02], hands: [-0.75, 0.16] },
    clear() { key = '' },
    async paint(out, to) {
      const more = to.length > 1, base = lit.wgsl + out + (more ? '' : PRESS), [module, moves] = await Promise.all([compile('Orchard · picture', base + join(more)), compile('Orchard · near boughs', base + boughs(more))])
      const [whole, bough] = await Promise.all([
        device.createRenderPipelineAsync({ label: 'Orchard · picture', layout: layoutOf(lit.layout, pair), vertex: { module, entryPoint: 'whole' }, fragment: { module, entryPoint: 'placed', targets: to }, multisample: four, depthStencil: depth(true, 'greater-equal') }),
        device.createRenderPipelineAsync({ label: 'Orchard · near boughs', layout: layoutOf(lit.layout, windLayout), vertex: { module: moves, entryPoint: 'treeNear', buffers: [CORNER] }, fragment: { module: moves, entryPoint: 'bough', targets: to }, multisample: four, depthStencil: depth(true, 'greater') }),
      ])
      return { whole, bough }
    },
    /** Before her shadow is drawn: the time of the world, s, and what she does with the apples. The boughs that reach into her space are there only when she picks from them. */
    at(time, calm, task) { picks = !!task.hang; if (!picks) return; wind.wind = calm ? 0 : 0.6; task.hang(wind.at(time), trees.fruit); device.queue.writeBuffer(windBuffer, 0, wind.data) },
    prepare(cmd, { eye, rt, up, fw, f }, width, height) {
      sized(width, height); const now = [...eye, ...rt, ...up, ...fw, f, lit.placed].join(); if (now === key) { stats.kept++; return } key = now; stats.pictures++
      const pass = cmd.beginRenderPass({ label: 'Orchard · scenery', colorAttachments: [{ view: many.createView(), resolveTarget: picture.createView(), loadOp: 'clear', storeOp: 'discard' }], depthStencilAttachment: { view: deepMany.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } })
      pass.setBindGroup(0, lit.bindGroup); draw(pass, scenery, meshes.land); pass.setViewport(0, 0, width, height, 0, 0.018 / nearSide(eye)) // the near side of the trees is at nearSide, with the same depth numbers
      if (cut) draw(pass, standingCut, meshes.still, 0, cut); draw(pass, standing, meshes.still, cut); pass.setViewport(0, 0, width, height, 0, 1); pass.setPipeline(sky); pass.draw(3); pass.end()
      const last = cmd.beginRenderPass({ label: 'Orchard · depth', colorAttachments: [], depthStencilAttachment: { view: deep.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } }); last.setPipeline(one); last.setBindGroup(0, sampled); last.draw(3); last.end()
    },
    draw(pass, { whole, bough }) { pass.setBindGroup(0, lit.bindGroup); if (picks) { pass.setBindGroup(1, windGroup); draw(pass, bough, meshes.near) } pass.setBindGroup(1, group); pass.setPipeline(whole); pass.draw(3) },
  }
}
