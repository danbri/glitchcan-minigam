// A ball and a cup that Ana holds: the contact shapes of the solver as solid pictures. A task gives them as `things` (hands.js).
const thing = `
struct Thing { x:vec4f, y:vec4f, z:vec4f, colour:vec4f } // rows of turn and place; colour, roughness
@group(1) @binding(0) var<uniform> T:Thing;
fn placed(at:vec3f)->vec3f{ let q=vec4f(at,1.); return vec3f(dot(T.x,q),dot(T.y,q),dot(T.z,q)); }
`
export const thingsWGSL = (light) => light + thing + `
struct Out { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) n:vec3f }
@vertex fn thing(@location(0) at:vec3f,@location(1) n:vec3f)->Out{ let p=placed(at); return Out(project(p-F.eye.xyz),p,vec3f(dot(T.x.xyz,n),dot(T.y.xyz,n),dot(T.z.xyz,n))); }
@fragment fn thingLight(i:Out)->@location(0) vec4f{ let v=normalize(F.eye.xyz-i.p); var n=normalize(i.n); if(dot(n,v)<0.){ n=-n; } return vec4f(film(plain(T.colour.rgb,n,v,T.colour.w,.04,sunlit(i.p,n,i.pos.xy))),1.); }
`
export const thingsShadowWGSL = (shadow) => shadow + thing + `@vertex fn thing(@location(0) at:vec3f,@location(1) n:vec3f)->@builtin(position) vec4f{ return shadowPoint(placed(at)); }`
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
const shapes = {
  ball: (r) => lathe(Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r] })),
  /** Outside of the contact shape: a cylinder with a round base, open at the top (+x). */
  cup: (r, l) => { const top = l + 0.4 * r, wall = 0.93 * r; return lathe([...base(r, l), [r, top - 0.02 * r], [0.985 * r, top], [0.945 * r, top], [wall, top - 0.02 * r], ...base(wall, l).reverse()]) },
}

export function heldThings(device, format, light, make, samples) {
  const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: {} }] }), made = new Map(), slots = [], U = GPUBufferUsage
  const module = device.createShaderModule({ label: 'Ana · things', code: thingsWGSL(light.wgsl) }), dark = device.createShaderModule({ label: 'Ana · shadow of things', code: thingsShadowWGSL(light.shadowWgsl) })
  const buffers = [{ arrayStride: 24, attributes: [{ shaderLocation: 0, format: 'float32x3', offset: 0 }, { shaderLocation: 1, format: 'float32x3', offset: 12 }] }], of = (first) => device.createPipelineLayout({ bindGroupLayouts: [first, layout] })
  const solid = device.createRenderPipeline({ label: 'Ana · things', layout: of(light.layout), vertex: { module, entryPoint: 'thing', buffers }, fragment: { module, entryPoint: 'thingLight', targets: [{ format }] }, multisample: { count: samples }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater' } })
  const cast = device.createRenderPipeline({ label: 'Ana · shadow of things', layout: of(light.shadowLayout), vertex: { module: dark, entryPoint: 'thing', buffers }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
  const put = (d, usage) => { const b = make('Ana · thing', d.byteLength, usage); device.queue.writeBuffer(b, 0, d); return b }
  const mesh = ({ kind, r, l }) => {
    const key = kind + ' ' + r.toFixed(5) + ' ' + l.toFixed(5)
    if (!made.has(key)) { const [at, tri] = shapes[kind](r, l); made.set(key, { at: put(at, U.VERTEX), tri: put(tri, U.INDEX), count: tri.length }) }
    return made.get(key)
  }
  const slot = () => { const buffer = make('Ana · place of a thing', 64, U.UNIFORM); return { buffer, group: device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer } }] }) } }
  let now = []
  const draw = (pass, pipeline) => { if (!now.length) return; pass.setPipeline(pipeline); now.forEach((m, i) => { pass.setBindGroup(1, slots[i].group); pass.setVertexBuffer(0, m.at); pass.setIndexBuffer(m.tri, 'uint32'); pass.drawIndexed(m.count) }) }
  return {
    /** list: { kind, at: place and rotation rows, r, l } in units of the body. size: metres for one unit. */
    update(list, size) {
      now = list.map(({ kind, r, l }) => mesh({ kind, r: r * size, l: l * size }))
      list.forEach(({ kind, at: a }, i) => { slots[i] ??= slot(); device.queue.writeBuffer(slots[i].buffer, 0, new Float32Array([...[0, 1, 2].flatMap((k) => [a[3 + 3 * k], a[4 + 3 * k], a[5 + 3 * k], a[k] * size]), ...COLOUR[kind]])) })
    },
    shadow: (pass) => draw(pass, cast),
    draw(pass) { pass.setBindGroup(0, light.bindGroup); draw(pass, solid) },
  }
}
