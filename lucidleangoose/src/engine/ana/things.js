// Things that Ana holds or uses: the contact shapes of the solvers as pictures. A task gives them as `things` (hands.js, bin.js).
import { IcosahedronGeometry } from 'three'
import { DIRECT, N } from './look.js'
import { applePoint } from '../apple.js'
const thing = `
struct Thing { x:vec4f, y:vec4f, z:vec4f, colour:vec4f, more:vec4f } // rows of turn and place; colour, roughness; opacity, layer number, pattern (0 none, 1 apple, 2 leaf, 3 bark)
@group(1) @binding(0) var<uniform> T:Thing;
fn placed(at:vec3f)->vec3f{ let q=vec4f(at,1.); return vec3f(dot(T.x,q),dot(T.y,q),dot(T.z,q)); }
`
export const thingsWGSL = (light, out = DIRECT) => light + out + thing + `
struct Shape { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f, @location(2) rest:vec3f }
@vertex fn thing(@location(0) at:vec3f,@location(1) n:vec3f)->Shape{ let m=vec3f(dot(T.x.xyz,n),dot(T.y.xyz,n),dot(T.z.xyz,n)); let p=lifted(placed(at),m,u32(T.more.y)); return Shape(project(p-F.eye.xyz),p,m,at); }
// An apple is yellow green under the red, with red streaks from the stalk down, small light points, and green round the stalk. Bark has ridges along the branch.
fn pattern(q:vec3f)->vec3f{ let c=T.colour.rgb; let u=normalize(q+vec3f(1e-6)); let a=atan2(u.z,u.x);
 if(T.more.z<1.5){ let streak=.5+.5*sin(a*23.+3.*sin(a*7.+2.*u.y)); let side=.5+.5*sin(a+.7); let red=sat(.30+.62*side+.34*streak-.42*max(u.y,0.)*max(u.y,0.)-.30*max(-u.y-.35,0.)); let cell=floor(vec2f(a*9.,u.y*13.)); let k=fract(vec2f(a*9.,u.y*13.))-.5; let spot=smoothstep(.20,.08,length(k-.3*(fract(sin(vec2f(dot(cell,vec2f(12.99,78.2)),dot(cell,vec2f(39.3,11.1))))*437.5)-.5))); return mix(mix(vec3f(.50,.42,.075),c,red),vec3f(.62,.45,.20),spot*.30)*mix(1.,.62,smoothstep(.93,1.,u.y)); }
 if(T.more.z<2.5){ return c*mix(1.35,.86,smoothstep(0.,.09,abs(q.z)/max(abs(q.x)+.02,.02)))*(.92+.16*sin(q.x*900.)*sin(abs(q.z)*700.)); }
 return c*(.72+.5*fract(sin(floor(a*5.+3.*sin(q.x*9.))*91.7)*43.7)); }
@fragment fn thingLight(i:Shape)->Painted{ let v=normalize(F.eye.xyz-i.p); var n=normalize(i.n); if(dot(n,v)<0.){ n=-n; } var colour=T.colour.rgb; var back=vec3f(0.); if(T.more.z>.5){ colour=pattern(i.rest); if(T.more.z>1.5&&T.more.z<2.5){ back=colour*vec3f(1.3,1.4,.35)*.45*sat(-dot(n,L.sunTo.xyz))*L.sunColour.rgb/PI; } }
 let s=sunlit(i.p,n,i.pos.xy); var o=give(plain(colour,n,v,T.colour.w,.04,s)+back*s,u32(T.more.y),i.p-F.eye.xyz,n,i.rest,i.pos.xy); o.c=vec4f(o.c.rgb*T.more.x,T.more.x); return o; }
`
export const thingsShadowWGSL = (shadow) => shadow + thing + `@vertex fn thing(@location(0) at:vec3f,@location(1) n:vec3f)->@builtin(position) vec4f{ return shadowPoint(placed(at)); }`
/** Shapes that she holds: the layer of carried items. The bin and what lies in it are not a layer of her. */
const HELD = ['ball', 'cup', 'stalk'], CARRIED = parseInt(N.carried), PATTERN = { apple: 1, leaf: 2, limb: 3 }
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
  /** Upright (+y is the stalk): five lobes, a hollow at both ends. */
  apple: (r, _, rows = 28, around = 40) => {
    const at = [], tri = [], p = (i, j) => { const t = (Math.PI * i) / rows, a = (2 * Math.PI * j) / around; return applePoint(a, Math.cos(t) * 0.999, Math.sin(t)).map((v) => v * r) }
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= around; j++) { const q = p(i, j), a = p(i + 0.4, j).map((v, k) => v - p(i - 0.4, j)[k]), b = p(i, j + 0.4).map((v, k) => v - p(i, j - 0.4)[k]), n = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]], l = Math.hypot(...n), up = i < rows / 2 ? 1 : -1; at.push(...q, ...(l > 1e-9 ? n.map((v) => v / l) : [0, up, 0])) }
    for (let i = 0; i < rows; i++) for (let j = 0; j < around; j++) { const k = i * (around + 1) + j, q = k + around + 1; tri.push(k, q, k + 1, k + 1, q, q + 1) }
    return [new Float32Array(at), new Uint32Array(tri)]
  },
  /** Along x from 0 to 1; the place of the thing gives its length and its thickness. */
  limb: (a, b) => lathe([[a, 0], [(2 * a + b) / 3, 1 / 3], [(a + 2 * b) / 3, 2 / 3], [b, 1]], 9),
  /** From the stalk at 0 along x, a little folded along the middle and bent down at the tip. */
  leaf: (l) => {
    const wide = [0, 0.17, 0.25, 0.27, 0.23, 0.13, 0], at = [], tri = []
    wide.forEach((w, i) => { const t = i / 6; for (const k of [-1, 0, 1]) at.push([t * l, l * (0.10 * w * Math.abs(k) * 4 - 0.16 * t * t), k * w * l]) })
    for (let i = 0; i < 6; i++) for (const k of [0, 1]) { const a = 3 * i + k; tri.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
    return flat(tri.flatMap((i) => at[i]))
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
    /** list: { kind, at: place and rotation rows, dims, colour, alpha, held } in units of the body. held: she holds it, in place of what the kind says. size: metres for one unit. */
    update(list, size) {
      now = list.map(({ kind, dims, alpha = 1, held = HELD.includes(kind) }) => ({ ...mesh(kind, dims.map((v) => v * size)), see: alpha < 1, held }))
      list.forEach(({ kind, at: a, colour, alpha = 1, held = HELD.includes(kind) }, i) => { slots[i] ??= slot(); device.queue.writeBuffer(slots[i].buffer, 0, new Float32Array([...[0, 1, 2].flatMap((k) => [a[3 + 3 * k], a[4 + 3 * k], a[5 + 3 * k], a[k] * size]), ...(colour ?? COLOUR[kind]), alpha, held ? CARRIED : 0, PATTERN[kind] ?? 0, 0])) })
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
