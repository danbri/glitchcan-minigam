// The orchard of Ana: sky, grass, apple trees, a stool with a basket. One of the places of worlds/ana.js; what a place has: worlds/ana-places.js.
// The scenery stands still, so its picture is stored: linear light, pressed below 1 and as a square root, with the share that the sun has in it. A new picture is made only
// when the camera or the light map moved. Her shadow and that of the trees round her come from the one map of light.js, for each picture: they take away the share of the sun.
import { PRESS, SAMPLES } from '../engine/ana/look.js'
import { glow, lamp } from '../engine/ana/light.js'
import { ground } from './orchard-ground.js'
import { grove } from './orchard-grove.js'

// A September afternoon: a low warm sun from her right, a pale blue sky, dry grass that throws warm light back.
export const light = Object.freeze({ sun: lamp([0.42, 0.6, 0.68], '#ffd7a2', 7.6), fill: lamp([0.9, 0.35, -0.45], '#ffe6c6', 1.3), sky: glow('#f0efe8', 2.5), ground: glow('#d0b27e', 2.1) })

/** She falls up to 1.7 m from where she stands, and the solver knows no stool and no trunk: they stand outside of that. */
const FREE = 1.8, STOOL = { x: -1.02, z: -1.56, bottom: 0.45, top: 0.585, baseRadius: 0.128, radius: 0.158, rim: 0.009 }
// [x, z, near, tall]. The first tree has the branch that she picks from. The camera stands in the direction (0.73, 0.68).
const TREES = [[1.75, -1.35, true, true], [-1.9, 2.4, true, true], [-2.7, -3.3, true, false], [1.2, -5.2, true, false], [-6.6, -2.2, false, false], [-5.9, 2.9, false, false], [-3.4, -7.4, false, false], [-8.6, -6.6, false, false], [5.2, -4.6, false, false], [-1, -10.4, false, false], [-10.6, 0.6, false, false], [-6.6, -11, false, false], [3.4, -9.4, false, false], [-9.6, 5.4, false, false], [6.1, 5.9, false, false], [9.4, 1.2, false, false], [2.1, 8.3, false, false], [-3.4, 7.6, false, false]]
/** The trees of the place. One call, so that grown trees (worlds/orchard-trees.js) can take the place of these: { vertices, indices, limbs }, corners as in orchard-ground.js. */
const orchardTrees = () => grove([], null, TREES)

const material = `
struct Grown { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) c:vec3f, @location(3) @interpolate(flat) kind:u32 }
@vertex fn grown(@location(0) at:vec3f,@location(1) n:vec4f,@location(2) c:vec4f)->Grown{ return Grown(project(at-F.eye.xyz),at,n.xyz,pow(c.rgb,vec3f(2.2)),u32(round(c.a*255.))); }
fn hash(p:vec3f)->f32{ let a=fract(p*vec3f(.1031,.103,.0973)); let b=a+dot(a,a.yxz+33.33); return fract((b.x+b.y)*b.z); }
fn grain(q:vec3f)->f32{ let f=fract(q); let t=f*f*(3.-2.*f); let p=floor(q); let x=vec3f(1,0,0); let y=x.zxy; let z=x.yzx;
 return mix(mix(mix(hash(p),hash(p+x),t.x),mix(hash(p+y),hash(p+y+x),t.x),t.y),mix(mix(hash(p+z),hash(p+x+z),t.x),mix(hash(p+y+z),hash(p+y+x+z),t.x),t.y),t.z); }
fn stored(l:vec3f,share:f32,frag:vec2f)->vec4f{ let g=(fract(52.9829*fract(dot(floor(frag),vec2f(.06711,.00584))))-.5)/255.; return vec4f(sqrt(press(max(l,vec3f(0.))))+g,share); }
fn haze(d:vec3f)->vec3f{ let near=sat(dot(d,L.sunTo.xyz)); return mix(vec3f(.98,.90,.68),vec3f(1.5,1.12,.62),near*near)*.80; }
fn air(ray:vec3f)->vec3f{
 let h=max(.04,ray.y); var c=mix(vec3f(1.55,1.28,.88),vec3f(.40,.66,1.0),smoothstep(-.03,.55,h)); let q=ray*vec3f(.7,1.,1.4)/h; let cloud=.74*grain(q)+.26*grain(q*3.7);
 c=mix(c,vec3f(1.75,1.55,1.25),smoothstep(.50,.78,cloud)*.72); c+=vec3f(1.2,.75,.32)*pow(sat(dot(L.sunTo.xyz,ray)),14.)*.5;
 let far=.052+.026*sin(5.*ray.x+1.)+.05*grain(ray*vec3f(6.,0.,11.)); let near=.012+.020*sin(9.*ray.z)+.034*grain(ray*vec3f(17.,0.,23.)+9.);
 c=mix(mix(vec3f(.48,.52,.26),vec3f(.86,.82,.55),smoothstep(.0,.10,ray.y)),c,smoothstep(far-.003,far+.003,ray.y)); return mix(vec3f(.22,.27,.085)*(.75+.5*grain(ray*70.)),c,smoothstep(near-.004,near+.004,ray.y)); }
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{ return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.); }
fn along(frag:vec2f)->vec3f{ let q=(frag/F.params.xy-.5)*vec2f(2.*F.rt.w,-2.)*F.fw.w; return F.fw.xyz+q.x*F.rt.xyz+q.y*F.up.xyz; }
@fragment fn sky(@builtin(position) pos:vec4f)->@location(0) vec4f{ return stored(air(normalize(along(pos.xy))),0.,pos.xy); }
@fragment fn scenery(i:Grown)->@location(0) vec4f{
 let p=i.p; let away=F.eye.xyz-p; let d=length(away); let v=away/d; var n=normalize(i.n); if(i.kind!=0u&&i.kind!=5u&&dot(n,v)<0.){ n=-n; }
 let to=L.sunTo.xyz; let nl=dot(n,to); var c=i.c; var direct=sat(nl); var open=1.; var shine=vec3f(0.); var through=vec3f(0.);
 // Outside of the light map no tree throws a shadow: patches of noise along the light stand for it.
 let q=shadowPoint(p).xyz; let inside=smoothstep(1.,.86,max(abs(q.x),abs(q.y))); let patches=smoothstep(.40,.60,grain((p-to*p.y/to.y)*vec3f(1.9,0.,1.9))); let sun=mix(patches,1.,inside);
 if(i.kind==0u||i.kind==5u){ let broad=grain(vec3f(p.xz,0.)*.9); let fine=grain(vec3f(p.xz,3.)*17.); c*=1.25*(.70+.42*broad)*(.82+.36*fine)*mix(vec3f(1.),vec3f(1.10,.98,.80),smoothstep(.45,.75,broad)); direct=mix(sat(to.y),direct,.35); open=select(.55+.45*smoothstep(0.,.11,p.y),.62,i.kind==0u); if(i.kind==0u){ c*=.8; } else { through=c*vec3f(1.1,1.15,.45)*.22*sat(-dot(v,to)+.35); } }
 else if(i.kind==1u){ let ridge=grain(p*vec3f(46.,7.,46.)); c*=.62+.62*ridge; open=.62+.38*sat(n.y*.5+.5); if(ridge>.62){ c=mix(c,vec3f(.16,.18,.09),.35*smoothstep(.62,.8,grain(p*9.))); } }
 else if(i.kind==2u){ let back=sat(-nl); c*=vec3f(.92,1.,.86); direct=.22+.62*abs(nl); through=c*vec3f(1.25,1.35,.35)*.75*back; open=.50+.50*smoothstep(1.,3.2,p.y); shine=vec3f(ggx(n,v,to,.42,.04)); }
 else if(i.kind==3u){ open=.7+.3*n.y; shine=vec3f(ggx(n,v,to,.22,.045)); }
 else { c*=.72+.42*grain(p*vec3f(109.,34.,10.)); open=.72+.28*n.y; }
 let bright=(c/PI*direct+through/PI*1.8+shine)*L.sunColour.rgb*sun; let soft=c/PI*(skyAt(n)*open+L.fillColour.rgb*sat(dot(n,L.fillTo.xyz))*.6);
 let fog=1.-exp(-.034*max(0.,d-3.)); let l=(bright+soft)*(1.-fog); let grey=vec3f(.2126,.7152,.0722); let all=l+haze(-v)*fog; return stored(all,sat(dot(bright*(1.-fog),grey)/max(dot(all,grey),1e-4)),i.pos.xy); }
`
const cast = `
@vertex fn thrown(@location(0) at:vec3f)->@builtin(position) vec4f{ let p=shadowPoint(at); return vec4f(p.xy,max(p.z,.0002),1.); } // a crown above the near side of the map lies on it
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
  const U = GPUBufferUsage, T = GPUTextureUsage, F = GPUShaderStage.FRAGMENT, { light: lit } = ana, trees = orchardTrees()
  const mesh = packed([trees, ground(STOOL)]), near = trees.indices.length // the ground throws no shadow
  const vertices = asset('Orchard · corners', new Uint8Array(mesh.vertices), U.VERTEX), indices = asset('Orchard · triangles', mesh.indices, U.INDEX)
  const compile = async (label, code) => { const m = device.createShaderModule({ label, code }), wrong = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (wrong) throw Error(label + ' ' + wrong.lineNum + ' ' + wrong.message); return m }
  const buffers = [{ arrayStride: 20, attributes: [{ shaderLocation: 0, format: 'float32x3', offset: 0 }, { shaderLocation: 1, format: 'snorm8x4', offset: 12 }, { shaderLocation: 2, format: 'unorm8x4', offset: 16 }] }]
  const [land, dark, flat] = await Promise.all([compile('Orchard · scenery', lit.wgsl + PRESS + material), compile('Orchard · shadow', lit.shadowWgsl + cast), compile('Orchard · depth', single)])
  const layout = device.createPipelineLayout({ bindGroupLayouts: [lit.layout] }), targets = [{ format: 'rgba8unorm' }], four = { count: SAMPLES }, depth = (depthWriteEnabled, depthCompare) => ({ format: 'depth32float', depthWriteEnabled, depthCompare })
  const [scenery, sky, shade, first] = await Promise.all([
    device.createRenderPipelineAsync({ label: 'Orchard · scenery', layout, vertex: { module: land, entryPoint: 'grown', buffers }, fragment: { module: land, entryPoint: 'scenery', targets }, multisample: four, depthStencil: depth(true, 'greater') }),
    device.createRenderPipelineAsync({ label: 'Orchard · sky', layout, vertex: { module: land, entryPoint: 'whole' }, fragment: { module: land, entryPoint: 'sky', targets }, multisample: four, depthStencil: depth(false, 'equal') }),
    device.createRenderPipelineAsync({ label: 'Orchard · shadow', layout: device.createPipelineLayout({ bindGroupLayouts: [lit.shadowLayout] }), vertex: { module: dark, entryPoint: 'thrown', buffers }, depthStencil: depth(true, 'less') }),
    device.createRenderPipelineAsync({ label: 'Orchard · depth', layout: 'auto', vertex: { module: flat, entryPoint: 'whole' }, fragment: { module: flat, entryPoint: 'first', targets: [] }, depthStencil: depth(true, 'always') }),
  ])
  const draw = (pass, pipeline, count) => { pass.setPipeline(pipeline); pass.setVertexBuffer(0, vertices); pass.setIndexBuffer(indices, 'uint32'); pass.drawIndexed(count) }
  lit.scenery((pass) => draw(pass, shade, near))
  const pair = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: F, texture: { sampleType: 'unfilterable-float' } }, { binding: 1, visibility: F, texture: { sampleType: 'depth' } }] })
  const stats = { triangles: mesh.indices.length / 3, pictures: 0, kept: 0, bytes: 0 }
  let many, deepMany, picture, deep, group, one, key = ''
  function sized(width, height) {
    if (picture?.width === width && picture.height === height) return
    for (const t of [many, deepMany, picture, deep]) t?.destroy()
    const make = (label, format, usage, sampleCount = 1) => device.createTexture({ label: 'Orchard · ' + label, size: [width, height], format, sampleCount, usage })
    many = make('colour, four samples', 'rgba8unorm', T.RENDER_ATTACHMENT, SAMPLES); deepMany = make('depth, four samples', 'depth32float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING, SAMPLES)
    picture = make('stored picture', 'rgba8unorm', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING); deep = make('stored depth', 'depth32float', T.RENDER_ATTACHMENT | T.TEXTURE_BINDING)
    group = device.createBindGroup({ layout: pair, entries: [picture, deep].map((t, binding) => ({ binding, resource: t.createView() })) }); one = device.createBindGroup({ layout: first.getBindGroupLayout(0), entries: [{ binding: 0, resource: deepMany.createView() }] })
    key = ''; stats.bytes = width * height * 40
  }
  return {
    limbs: trees.limbs, stats, free: FREE,
    clear() { key = '' },
    async paint(out, to) {
      const more = to.length > 1, module = await compile('Orchard · picture', lit.wgsl + out + (more ? '' : PRESS) + join(more))
      return device.createRenderPipelineAsync({ label: 'Orchard · picture', layout: device.createPipelineLayout({ bindGroupLayouts: [lit.layout, pair] }), vertex: { module, entryPoint: 'whole' }, fragment: { module, entryPoint: 'placed', targets: to }, multisample: four, depthStencil: depth(true, 'greater-equal') })
    },
    prepare(cmd, { eye, rt, up, fw, f }, width, height) {
      sized(width, height); const now = [...eye, ...rt, ...up, ...fw, f, lit.placed].join(); if (now === key) { stats.kept++; return } key = now; stats.pictures++
      const pass = cmd.beginRenderPass({ label: 'Orchard · scenery', colorAttachments: [{ view: many.createView(), resolveTarget: picture.createView(), loadOp: 'clear', storeOp: 'discard' }], depthStencilAttachment: { view: deepMany.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } })
      pass.setBindGroup(0, lit.bindGroup); draw(pass, scenery, mesh.indices.length); pass.setPipeline(sky); pass.draw(3); pass.end()
      const last = cmd.beginRenderPass({ label: 'Orchard · depth', colorAttachments: [], depthStencilAttachment: { view: deep.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } }); last.setPipeline(first); last.setBindGroup(0, one); last.draw(3); last.end()
    },
    draw(pass, pipeline) { pass.setPipeline(pipeline); pass.setBindGroup(0, lit.bindGroup); pass.setBindGroup(1, group); pass.draw(3) },
  }
}
