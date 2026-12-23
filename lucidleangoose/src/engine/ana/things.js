// Things that Ana holds or uses: the contact shapes of the solvers as pictures. A task gives them as `things` (hands.js, bin.js).
import { IcosahedronGeometry } from 'three'
import { DIRECT, N } from './look.js'
const thing = `
struct Thing { x:vec4f, y:vec4f, z:vec4f, colour:vec4f, more:vec4f } // rows of turn and place; colour, roughness; opacity, layer number
@group(1) @binding(0) var<uniform> T:Thing;
fn placed(at:vec3f)->vec3f{ let q=vec4f(at,1.); return vec3f(dot(T.x,q),dot(T.y,q),dot(T.z,q)); }
`
export const thingsWGSL = (light, out = DIRECT) => light + out + thing + `
struct Shape { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) rest:vec3f }
@vertex fn thing(@location(0) at:vec3f,@location(1) n:vec3f)->Shape{ let m=vec3f(dot(T.x.xyz,n),dot(T.y.xyz,n),dot(T.z.xyz,n)); let p=lifted(placed(at),m,u32(T.more.y)); return Shape(project(p-F.eye.xyz),p,m,at); }
@fragment fn thingLight(i:Shape)->Painted{ let v=normalize(F.eye.xyz-i.p); var n=normalize(i.n); if(dot(n,v)<0.){ n=-n; } var o=give(plain(T.colour.rgb,n,v,T.colour.w,.04,sunlit(i.p,n,i.pos.xy)),u32(T.more.y),i.p-F.eye.xyz,n,i.rest,i.pos.xy); o.c=vec4f(o.c.rgb*T.more.x,T.more.x); return o; }
`
export const thingsShadowWGSL = (shadow) => shadow + thing + `@vertex fn thing(@location(0) at:vec3f,@location(1) n:vec3f)->@builtin(position) vec4f{ return shadowPoint(placed(at)); }`
/** Shapes that she holds: the layer of carried items. The bin and what lies in it are not a layer of her. */
const HELD = ['ball', 'cup', 'stalk'], CARRIED = parseInt(N.carried)
const COLOUR = { ball: [0.752, 0.138, 0.045, 0.62], cup: [0.737, 0.799, 0.823, 0.25] }

/** Lathe about x: line of [radius, place along x]. Places and normals, 6 numbers for each corner, and triangles. */
function lathe(line, around = 48) {
  const at = [], tri = [], n = line.length
  line.forEach(([r, x], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dx = b[1] - a[1], l = Math.hypot(dr, dx) || 1
    for (let j = 0; j <= around; j++) { const t = (j / around) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); at.push(x, r * c, r * s, -dr / l, (dx / l) * c, (dx / l) * s) }
  })
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j < around; j++) { const p = i * (around + 1) + j, q = p + around + 1; tri.push(p, q, p + 1, p + 1, q, q + 1) }
  return [new Float32Array(at), new Uint32Array(tri)]
}
const base = (r, l) => Array.from({ length: 13 }, (_, i) => { const a = (i / 24) * Math.PI; return [Math.sin(a) * r, -l - Math.cos(a) * r] })
/** Corners of loose triangles, each with the normal of its face. */
function flat(p) {
  const out = []
  for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => [p[i + k], p[i + k + 1], p[i + k + 2]]), u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k])
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1
    for (const q of [a, b, c]) out.push(...q, ...n.map((x) => x / l))
  }
  return [new Float32Array(out), Uint32Array.from({ length: out.length / 6 }, (_, i) => i)]
}
const shapes = {
  ball: (r) => lathe(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r] })),
  /** Outside of the contact shape: a cylinder with a round base, open at the top (+x). */
  /** Two half balls on a cylinder; l: half length without the ends. */
  stalk: (r, l) => lathe([...base(r, l), ...base(r, l).reverse().map(([a, x]) => [a, -x])], 20),
  /** A crumpled ball: 80 flat faces. */
  paper: (r) => flat(new IcosahedronGeometry(r, 1).attributes.position.array),
  box: (x, y, z) => {
    const at = []
    for (const k of [0, 1, 2]) for (const s of [-1, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[k] = s; p[(k + 1) % 3] = a * s; p[(k + 2) % 3] = b; at.push(p[0] * x / 2, p[1] * y / 2, p[2] * z / 2) }
    return flat(at)
  },
  cup: (r, l) => { const top = l + 0.4 * r, wall = 0.93 * r; return lathe([...base(r, l), [r, top - 0.02 * r], [0.985 * r, top], [0.945 * r, top], [wall, top - 0.02 * r], ...base(wall, l).reverse()]) },
}

export function heldThings(device, format, light, make, samples) {
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} }] }), made = new Map(), slots = [], U = GPUBufferUsage
  const module = device.createShaderModule({ label: 'Ana · things', code: thingsWGSL(light.wgsl) }), dark = device.createShaderModule({ label: 'Ana · shadow of things', code: thingsShadowWGSL(light.shadowWgsl) })
  const buffers = [{ arrayStride: 24, attributes: [{ shaderLocation: 0, format: 'float32x3', offset: 0 }, { shaderLocation: 1, format: 'float32x3', offset: 12 }] }], of = (first) => device.createPipelineLayout({ bindGroupLayouts: [first, layout] })
  const solid = device.createRenderPipeline({ label: 'Ana · things', layout: of(light.layout), vertex: { module, entryPoint: 'thing', buffers }, fragment: { module, entryPoint: 'thingLight', targets: [{ format }] }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } })
  const mix = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
  const clear = device.createRenderPipeline({ label: 'Ana · clear things', layout: of(light.layout), vertex: { module, entryPoint: 'thing', buffers }, fragment: { module, entryPoint: 'thingLight', targets: [{ format, blend: { color: mix, alpha: mix } }] }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: false, depthCompare: 'greater' } })
  const cast = device.createRenderPipeline({ label: 'Ana · shadow of things', layout: of(light.shadowLayout), vertex: { module: dark, entryPoint: 'thing', buffers }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
  const put = (d, usage) => { const b = make('Ana · thing', d.byteLength, usage); device.queue.writeBuffer(b, 0, d); return b }
  const mesh = (kind, dims) => {
    const key = kind + ' ' + dims.map((v) => v.toFixed(5))
    if (!made.has(key)) { const [at, tri] = shapes[kind](...dims); made.set(key, { at: put(at, U.VERTEX), tri: put(tri, U.INDEX), count: tri.length }) }
    return made.get(key)
  }
  const slot = () => { const buffer = make('Ana · place of a thing', 80, U.UNIFORM); return { buffer, group: device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer } }] }) } }
  let now = [], painted = null
  const draw = (pass, pipeline, see = false) => { if (!now.some((m) => m.see === see)) return; pass.setPipeline(pipeline); now.forEach((m, i) => { if (m.see !== see) return; pass.setBindGroup(1, slots[i].group); pass.setVertexBuffer(0, m.at); pass.setIndexBuffer(m.tri, 'uint32'); pass.drawIndexed(m.count) }) }
  return {
    /** list: { kind, at: place and rotation rows, dims, colour, alpha } in units of the body. size: metres for one unit. */
    update(list, size) {
      now = list.map(({ kind, dims, alpha = 1 }) => ({ ...mesh(kind, dims.map((v) => v * size)), see: alpha < 1, held: HELD.includes(kind) }))
      list.forEach(({ kind, at: a, colour, alpha = 1 }, i) => { slots[i] ??= slot(); device.queue.writeBuffer(slots[i].buffer, 0, new Float32Array([...[0, 1, 2].flatMap((k) => [a[3 + 3 * k], a[4 + 3 * k], a[5 + 3 * k], a[k] * size]), ...(colour ?? COLOUR[kind]), alpha, HELD.includes(kind) ? CARRIED : 0, 0, 0])) })
    },
    get carried() { return now.some((m) => m.held) },
    /** Pipelines that write light and layer number: { wgsl, layout, targets } of look.js, the table is group 2. */
    async paintWith({ wgsl, layout: table, targets }) {
      const m = device.createShaderModule({ label: 'Ana · things, layers', code: thingsWGSL(light.wgsl, wgsl) }), place = device.createPipelineLayout({ bindGroupLayouts: [light.layout, layout, table] })
      const way = (see) => device.createRenderPipelineAsync({ label: 'Ana · things, layers', layout: place, vertex: { module: m, entryPoint: 'thing', buffers }, fragment: { module: m, entryPoint: 'thingLight', targets: see ? [{ ...targets[0], blend: { color: mix, alpha: mix } }, { ...targets[1], writeMask: 0 }] : targets }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: !see, depthCompare: 'greater' } })
      painted = await Promise.all([way(false), way(true)])
    },
    renderLayered(pass, table) { pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(2, table); draw(pass, painted[0]) },
    afterLayered(pass, table) { pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(2, table); draw(pass, painted[1], true) },
    shadow: (pass) => draw(pass, cast),
    draw(pass) { pass.setBindGroup(0, light.bindGroup); draw(pass, solid) },
    /** Clear things, after everything that is solid. */
    after(pass) { pass.setBindGroup(0, light.bindGroup); draw(pass, clear, true) },
  }
}
