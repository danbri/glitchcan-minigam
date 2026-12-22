// WebGPU passes of the body layers (body-layers.js) for the Ana actor (src/engine/ana/). No light, camera or renderer of its own.
//   const layers = await bodyLayers({ device, format, asset, buffer, joints, light, bones })
//   layers.set('clothes', false); layers.update(M, activation); layers.shadow(pass); layers.render(pass)
// light: { wgsl, layout, bindGroup, shadowLayout?, shadowBindGroup? }, group 0 of src/engine/ana/light.js: the frame F, the light, the shadow map;
//   functions shadowPoint, standard and film. Group 1 belongs to this file.
// bones: storage buffer of 3 rows of vec4f for each matrix; the actor writes matrices 0 to 109, this file those from 109 (the left palm is filled in for a body that has none).
// M: the same 110 matrices as numbers. `layers.shows` says how clear the actor draws its parts: clothes, head with hair, hands.
import { projectionWGSL } from '../planet-light.js'
import { layerState, layerSurfaces, muscleList, muscleWork, peel, readLayers, visibleLayers } from './body-layers.js'
import { NM, layerRig } from './layer-rig.js'
import { DIRECT, N } from '../ana/look.js'

const KIND = { skin: 0, underwear: 1, fat: 2, muscle: 3, sheet: 4, bone: 4 }
export const layerWGSL = `
struct Row{ a:vec4f, b:vec4f, c:vec4f }
struct Part{ kind:f32, clear:f32, tissue:f32, spare:f32 }
@group(1) @binding(0) var<storage,read> bones:array<Row>;
@group(1) @binding(1) var<uniform> part:Part;
@group(1) @binding(2) var<storage,read> moved:array<vec4f>;
@group(1) @binding(3) var<storage,read> work:array<f32>;
struct Point{
 @location(0) p:vec3f, @location(1) n:vec4f, @location(2) bone:vec4u, @location(3) weight:vec4f,
 @location(4) extra:vec4f, @location(5) node:vec4u, @location(6) share:vec4f
}
struct Lit{
 @builtin(position) pos:vec4f, @location(0) world:vec3f, @location(1) n:vec3f, @location(2) rest:vec3f,
 @location(3) extra:vec4f, @location(4) @interpolate(flat) id:u32
}
fn layerOf(kind:f32,part:f32)->u32{
 if(kind<.5){return ${N.skin};} if(kind<1.5){return ${N.underwear};} if(kind<2.5){return ${N.fat};} if(kind<3.5){return ${N.muscles};}
 if(part<.5){return ${N.bones};} return select(${N.joints},${N.sinew},part<1.5);
}
fn turn(v:Point)->Row{
 var m=Row(vec4f(0.),vec4f(0.),vec4f(0.));
 for(var i=0u;i<4u;i++){let r=bones[v.bone[i]];let w=v.weight[i];m.a+=w*r.a;m.b+=w*r.b;m.c+=w*r.c;}
 return m;
}
fn carry(m:Row,p:vec4f)->vec3f{return vec3f(dot(m.a,p),dot(m.b,p),dot(m.c,p));}
fn place(v:Point,m:Row)->vec3f{
 var p=carry(m,vec4f(v.p,1.));
 // How far the soft tissue is from the place that the bones alone give.
 if(part.tissue>.5){for(var i=0u;i<4u;i++){p+=v.share[i]*moved[v.node[i]].xyz;}}
 return p;
}
@vertex fn shadowOf(v:Point)->@builtin(position) vec4f{return shadowPoint(place(v,turn(v)));}
@vertex fn body(v:Point)->Lit{
 let m=turn(v);let p=lifted(place(v,m),carry(m,vec4f(v.n.xyz,0.)),layerOf(part.kind,v.extra.x));
 return Lit(behind(project(p-F.eye.xyz)),p,carry(m,vec4f(v.n.xyz,0.)),v.p,v.extra,u32(v.extra.x+.5));
}
fn h31(q:vec3f)->f32{let p=fract(q*.3183099+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
fn grain(x:vec3f)->f32{
 let i=floor(x);var f=fract(x);f=f*f*(3.-2.*f);let e=vec2f(0.,1.);
 return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),
            mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z);
}
// Metres inside the hem of the underwear: a sports top with wide straps, and briefs. Rest pose. Also in scripts/layers/pack.py.
fn hem(p:vec3f)->f32{
 let z=abs(p.z);let y=p.y;
 let neck=1.335-.030*(1.-smoothstep(.02,.075,z));
 let hole=select(.05,.150-.030*smoothstep(1.27,1.34,y)-z,y>1.262);
 let strap=min(min(.026-abs(z-.082),y-1.28),1.47-y);
 let top=max(min(min(y-1.115,neck-y),hole),strap);
 let leg=.868+.115*smoothstep(.035,.165,z)+select(-.022,.012,p.x>0.);
 return max(top,min(min(1.005-y,y-leg),.05));
}
@fragment fn paint(f:Lit)->Painted{
 let v=normalize(F.eye.xyz-f.world);let r=f.rest;let k=part.kind;
 var n=normalize(f.n);if(dot(n,v)<0.){n=-n;}
 var colour=vec3f(.36,.205,.15)*(1.+.10*(grain(r*60.)-.5)+.07*(grain(r*700.)-.5));var rough=.55;
 if(k>.5&&k<1.5){
  let inside=min(hem(r),.3*(.38-f.extra.x));if(inside<0.){discard;}
  colour=vec3f(.075,.115,.14)*(.92+.16*grain(r*900.))*select(1.,.72,inside<.007);rough=.92;
 }else if(k>1.5&&k<2.5){colour=vec3f(.80,.58,.25)*(.82+.28*grain(r*260.));rough=.45;}
 else if(k>2.5&&k<3.5){
  let on=work[min(f.id,arrayLength(&work)-1u)];let d=f.extra.yzw;let across=r-d*dot(r,d)*.985;
  let fibre=grain(across*900.)*.6+grain(across*420.)*.4;
  // Grey brown: the solver has no drive for this muscle.
  colour=select(mix(vec3f(.36,.095,.075),vec3f(.86,.20,.07),pow(sat(on),.7)),vec3f(.30,.21,.19),on<0.)*(.72+.5*fibre);
 }else if(k>3.5){
  colour=select(select(vec3f(.42,.55,.60),vec3f(.80,.80,.74),f.extra.x<1.5),vec3f(.80,.71,.55),f.extra.x<.5)*(.90+.16*grain(r*180.));rough=.62;
 }
 var o=give(standard(colour,n,v,rough,f.world,f.pos.xy),layerOf(k,f.extra.x),f.world-F.eye.xyz,n,f.rest,f.pos.xy); o.c.a=part.clear; return o;
}
`

/**
 * buffer: the bytes of ana-layers.bin. joints: the 17 rest joints of the solver.
 * tissue: { nodes, bind: { [layer]: { node: Uint16Array, share: Uint8Array } } }, four tissue nodes for each point (flesh.js).
 */
export async function bodyLayers({ device, format, asset, buffer, joints, light, bones, tissue = null, samples = 4 }) {
  const U = GPUBufferUsage, file = readLayers(buffer), geometry = layerSurfaces(file), list = muscleList(file), rig = layerRig(file.rest, joints)
  const module = device.createShaderModule({ label: 'Body layers', code: light.wgsl + (/fn project\(/.test(light.wgsl) ? '' : projectionWGSL) + DIRECT + layerWGSL })
  const error = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error')
  if (error) throw Error('Body layers ' + error.lineNum + ' ' + error.message)
  const formats = ['float32x3', 'snorm8x4', 'uint8x4', 'unorm8x4', 'float32x4', 'uint16x4', 'unorm8x4'], strides = [12, 4, 4, 4, 16, 8, 4]
  const buffers = formats.map((f, i) => ({ arrayStride: strides[i], attributes: [{ shaderLocation: i, format: f, offset: 0 }] }))
  const { VERTEX, FRAGMENT } = GPUShaderStage, store = { type: 'read-only-storage' }
  const layout = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: VERTEX, buffer: store }, { binding: 1, visibility: VERTEX | FRAGMENT, buffer: { type: 'uniform' } },
    { binding: 2, visibility: VERTEX, buffer: store }, { binding: 3, visibility: FRAGMENT, buffer: store }] })
  const blend = { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } }
  const pipeline = (cast, clear) => device.createRenderPipelineAsync({
    label: 'Body layers', layout: device.createPipelineLayout({ bindGroupLayouts: [cast ? light.shadowLayout ?? light.layout : light.layout, layout] }),
    vertex: { module, entryPoint: cast ? 'shadowOf' : 'body', buffers },
    ...(!cast && { fragment: { module, entryPoint: 'paint', targets: [{ format, ...(clear && { blend }) }] }, multisample: { count: samples } }),
    primitive: { cullMode: clear ? 'back' : 'none' },
    depthStencil: { format: 'depth32float', depthWriteEnabled: !clear, depthCompare: cast ? 'less' : 'greater', ...(cast && { depthBias: 1, depthBiasSlopeScale: 1.25 }) },
  })
  const [caster, solid, glass] = await Promise.all([pipeline(true), pipeline(false), pipeline(false, true)])

  let painted = null, shown = null // the layered picture: paintWith(), show()
  const working = new Float32Array(list.length).fill(-1), workBuffer = asset('Body layers · work', working, U.STORAGE | U.COPY_DST)
  const moved = asset('Body layers · tissue', new Float32Array(4 * Math.max(1, tissue?.nodes ?? 0)), U.STORAGE | U.COPY_DST)
  const meshes = Object.entries(geometry).map(([name, g]) => {
    const n = g.position.length / 3, extra = new Float32Array(4 * n), normal = new Int8Array(4 * n), at = tissue?.bind?.[name]
    for (let i = 0; i < n; i++) {
      normal.set(g.normal.subarray(3 * i, 3 * i + 3), 4 * i)
      extra[4 * i] = g.arm ? g.arm[i] : g.part ? g.part[i] : 0
      if (g.fibre?.length) extra.set(g.fibre.subarray(3 * i, 3 * i + 3), 4 * i + 1)
    }
    const data = [g.position, normal, g.bones, g.weights, extra, at?.node ?? new Uint16Array(4 * n), at?.share ?? new Uint8Array(4 * n)]
    const index = Uint32Array.from(g.index), part = new Float32Array([KIND[name], 1, at ? 1 : 0, 0])
    const uniform = asset('Body layers · part', part, U.UNIFORM | U.COPY_DST)
    const group = device.createBindGroup({ layout, entries: [bones, uniform, moved, workBuffer].map((b, binding) => ({ binding, resource: { buffer: b } })) })
    return { name, part, uniform, group, count: index.length, index: asset('Body layers · ' + name, index, U.INDEX), vertices: data.map((d, i) => asset(`Body layers · ${name} ${i}`, d, U.VERTEX)) }
  })
  const inside = ['bone', 'sheet', 'muscle', 'fat', 'skin', 'underwear'] // clear layers are drawn from the inside to the outside
  meshes.sort((a, b) => inside.indexOf(a.name) - inside.indexOf(b.name))
  let state = layerState(), shows
  function apply(next) {
    state = { ...state, ...next }; shows = visibleLayers(state)
    for (const m of meshes) { m.part[1] = shows[m.name === 'sheet' ? 'muscle' : m.name]; device.queue.writeBuffer(m.uniform, 0, m.part) }
  }
  apply({})
  const clear = (m) => m.part[1]
  function draw(pass, m, shader) {
    pass.setPipeline(shader); pass.setBindGroup(1, m.group); m.vertices.forEach((v, i) => pass.setVertexBuffer(i, v)); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count)
  }
  return {
    file, muscles: list, working, triangles: () => meshes.reduce((s, m) => s + (clear(m) > 0 ? m.count / 3 : 0), 0),
    get shows() { return shows }, get state() { return { ...state } },
    /** value: true, false, or 0 to 1 for a clear layer. */
    set(name, value) { if (!(name in state)) throw RangeError('No layer: ' + name); apply({ [name]: Math.min(1, Math.max(0, Number(value))) }) },
    /** Take away the n outer layers. */
    peel(n) { apply(peel(n)) },
    /** shift: how far each tissue node is from the place that the bones give it, 4 floats for each node. */
    update(M, activation, shift) {
      const all = rig(M)
      device.queue.writeBuffer(bones, 48 * (NM - 1), all, 12 * (NM - 1))
      if (activation) device.queue.writeBuffer(workBuffer, 0, muscleWork(list, activation, working))
      if (shift) device.queue.writeBuffer(moved, 0, shift)
      return all
    },
    /** Paint with layer numbers. wgsl: layered(2) of ../ana/look.js, layout: its table, targets: colour and number. */
    async paintWith({ wgsl, layout: table, targets }) {
      const m = device.createShaderModule({ label: 'Body layers with numbers', code: light.wgsl + (/fn project\(/.test(light.wgsl) ? '' : projectionWGSL) + wgsl + layerWGSL })
      painted = await device.createRenderPipelineAsync({ label: 'Body layers with numbers', layout: device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table] }), vertex: { module: m, entryPoint: 'body', buffers }, fragment: { module: m, entryPoint: 'paint', targets }, multisample: { count: samples }, primitive: { cullMode: 'none' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } })
    },
    /** clear: { skin, underwear, fat, muscle, sheet, bone }, 0 to 1, for the layered picture; null: the state of set() again. */
    show(next) { shown = next; if (!next) return apply({}); for (const m of meshes) { m.part[1] = 1; device.queue.writeBuffer(m.uniform, 0, m.part) } },
    shadow(pass) { pass.setBindGroup(0, light.shadowBindGroup ?? light.bindGroup); for (const m of meshes) if ((shown ? shown[m.name] : clear(m)) > .6 && m.name !== 'underwear') draw(pass, m, caster) },
    renderLayered(pass) { if (painted && shown) for (const m of meshes) if (shown[m.name] > 0) draw(pass, m, painted) },
    render(pass) {
      pass.setBindGroup(0, light.bindGroup)
      for (const m of meshes) if (clear(m) >= 1) draw(pass, m, solid)
      for (const m of meshes) if (clear(m) > 0 && clear(m) < 1) draw(pass, m, glass)
    },
  }
}
