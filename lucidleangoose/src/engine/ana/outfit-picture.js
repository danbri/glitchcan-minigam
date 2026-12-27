// One picture of all pattern pieces of the orchard outfit with weave marks, seams, stitches, pockets and wear, and one small tile with the threads. Both are drawn once, on the GPU, when the clothes load; the picture of Ana reads only the results (weaveWGSL).
// Why and what it saves: the garments skill, "Time of the cloth". Record: docs/people-body/garments.md, "Orchard outfit".
import { COLOURS, HIGH, LOW, PART, patternWGSL, threadsWGSL } from './outfit-wgsl.js'

const ROOM = 5, WIDE = 2048 // mm of free space round each piece; picture points across
/** The place of each pattern piece in the picture. a: the outfit (open in outfit.js). mm: size of a picture point. Gives { size, mm, slot(i): 0 to 11 or -1, at: first corner of each slot in points and the lower corner of the piece in mm }. */
export function plan(a, mm) {
  const slot = (i) => (a.part[i] === PART.denim ? 8 + a.piece[i] : a.part[i] === PART.linen || a.part[i] === PART.inner ? a.piece[i] : -1), box = []
  for (let i = 0; i < a.n; i++) { const s = slot(i); if (s < 0) continue; const b = (box[s] ??= [1e9, 1e9, -1e9, -1e9]), x = a.uv[2 * i], y = a.uv[2 * i + 1]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  // Rows of pieces, the high ones first; a low piece goes on top of another one of its row where there is room.
  const list = Object.keys(box).map((s) => ({ s: +s, w: Math.ceil((box[s][2] - box[s][0] + 2 * ROOM) / mm), h: Math.ceil((box[s][3] - box[s][1] + 2 * ROOM) / mm) })).sort((p, q) => q.h - p.h), columns = [], at = []; let top = 0
  for (const p of list) {
    let c = columns.find((c) => c.w >= p.w && c.y + p.h <= c.end)
    if (!c) { const last = columns.at(-1), x = last ? last.x + last.w : 0; c = last && x + p.w <= WIDE ? { x, y: last.y0, y0: last.y0, w: p.w, end: last.end } : { x: 0, y: top, y0: top, w: p.w, end: top + p.h }; if (c.end > top) top = c.end; columns.push(c) }
    at[p.s] = [c.x + ROOM / mm, c.y + ROOM / mm, box[p.s][0], box[p.s][1]]; c.y += p.h
  }
  return { size: [WIDE, Math.ceil(top / 16) * 16], mm, slot, at }
}
/** The place of a point in the picture, 0 to 1. */
export const placeOf = ({ size, mm, slot, at }, a, i) => { const [x, y, u, v] = at[slot(i)]; return [(x + (a.uv[2 * i] - u) / mm) / size[0], (y + (a.uv[2 * i + 1] - v) / mm) / size[1]] }

const noise = `fn sk_hash(p0:vec2f)->f32{ var p=fract(p0*vec2f(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
fn sk_noise(p:vec2f)->f32{ let i=floor(p); var f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sk_hash(i),sk_hash(i+vec2f(1.,0.)),f.x),mix(sk_hash(i+vec2f(0.,1.)),sk_hash(i+vec2f(1.,1.)),f.x),f.y); }
`
/** mm: size of a picture point. */
export const pictureWGSL = (mm) => noise + patternWGSL + `
struct Piece { @builtin(position) pos:vec4f, @location(0) u:vec2f, @location(1) edge:vec4f, @location(2) @interpolate(flat) slot:u32 }
@vertex fn piece(@location(0) at:vec2f,@location(1) u:vec2f,@location(2) edge:vec4f,@location(3) slot:u32)->Piece{ return Piece(vec4f(at.x*2.-1.,1.-at.y*2.,0.,1.),u,edge,slot); }
@fragment fn draw(i:Piece)->@location(0) vec4f{ let k=i32(i.slot&7u); var m:Cloth; if(i.slot<8u){ m=linenAt(i.u,k,i.edge.x,i.edge.y,i.edge.z,${mm.toFixed(3)},k==4); } else { m=denimAt(i.u,k,i.edge.x,i.edge.y,i.edge.z,vec3f(0.,i.edge.w,0.),${mm.toFixed(3)}); } return vec4f(m.c,clamp((m.h+${LOW})/${HIGH}.,.02,1.)); }`
export const copyWGSL = noise + threadsWGSL + `
@group(0) @binding(0) var source:texture_2d<f32>;
struct All { @builtin(position) pos:vec4f }
@vertex fn whole(@builtin(vertex_index) i:u32)->All{ return All(vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.)); }
// Outside the pieces: the mean of the nearest cloth, so that no edge gets a light line in the smaller pictures.
@fragment fn spread(i:All)->@location(0) vec4f{ let p=vec2i(i.pos.xy); let c=textureLoad(source,p,0); if(c.a>.01){return c;} let m=vec2i(textureDimensions(source))-1; var s=vec4f(0.); var w=0.; for(var y=-3;y<4;y++){ for(var x=-3;x<4;x++){ let q=textureLoad(source,clamp(p+vec2i(x,y),vec2i(0),m),0); if(q.a>.01){ let k=1./f32(x*x+y*y); s+=k*q; w+=k; } } } if(w>0.){return s/w;} return vec4f(c.rgb,${(LOW / HIGH).toFixed(3)}); }
@fragment fn half(i:All)->@location(0) vec4f{ let p=2*vec2i(i.pos.xy); let m=vec2i(textureDimensions(source))-1; return .25*(textureLoad(source,min(p,m),0)+textureLoad(source,min(p+vec2i(1,0),m),0)+textureLoad(source,min(p+vec2i(0,1),m),0)+textureLoad(source,min(p+1,m),0)); }
@fragment fn thread(i:All)->@location(0) vec4f{ return vec4f(threads(i.pos.xy/256.),1.); }`
/** Draws both. Gives the two views and what to free. */
export async function drawPieces(device, a, layout) {
  const U = GPUTextureUsage, [w, h] = layout.size, use = U.RENDER_ATTACHMENT | U.TEXTURE_BINDING, steps = (n) => 1 + Math.floor(Math.log2(n)), colour = 'rgba8unorm-srgb'
  const texture = (label, size, format, mipLevelCount = 1) => device.createTexture({ label: 'Ana · ' + label, size, format, mipLevelCount, usage: use }), first = texture('pattern pieces, first', [w, h], colour), pieces = texture('pattern pieces', [w, h], colour, steps(Math.max(w, h))), tile = texture('threads', [256, 256], 'rgba8unorm', 9)
  const data = new ArrayBuffer(36 * a.n), f = new Float32Array(data), n = new Uint32Array(data), size = a.size ?? 1
  for (let i = 0; i < a.n; i++) { const s = layout.slot(i); if (s < 0) continue; f.set([...placeOf(layout, a, i), a.uv[2 * i], a.uv[2 * i + 1], a.d[i], a.along[i], a.free[i], 1000 * size * a.pos[3 * i + 1]], 9 * i); n[9 * i + 8] = s }
  const index = a.index.filter((_, j) => layout.slot(a.index[3 * Math.floor(j / 3)]) >= 0), even = new Uint16Array((index.length + 1) & ~1); even.set(index)
  const put = (label, bytes, usage) => { const b = device.createBuffer({ label: 'Ana · ' + label, size: bytes.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(b, 0, bytes); return b }, points = put('pattern points', data, GPUBufferUsage.VERTEX), triangles = put('pattern triangles', even, GPUBufferUsage.INDEX)
  const one = device.createShaderModule({ label: 'Ana · pattern pieces', code: pictureWGSL(layout.mm) }), two = device.createShaderModule({ label: 'Ana · pattern pieces, smaller', code: copyWGSL })
  const copy = (entryPoint, format) => device.createRenderPipelineAsync({ label: 'Ana · ' + entryPoint, layout: 'auto', vertex: { module: two, entryPoint: 'whole' }, fragment: { module: two, entryPoint, targets: [{ format }] } })
  const [draw, spread, half, halfTile, thread] = await Promise.all([device.createRenderPipelineAsync({ label: 'Ana · pattern pieces', layout: 'auto', vertex: { module: one, entryPoint: 'piece', buffers: [{ arrayStride: 36, attributes: [[0, 'float32x2', 0], [1, 'float32x2', 8], [2, 'float32x4', 16], [3, 'uint32', 32]].map(([shaderLocation, format, offset]) => ({ shaderLocation, format, offset })) }] }, fragment: { module: one, entryPoint: 'draw', targets: [{ format: colour }] } }), copy('spread', colour), copy('half', colour), copy('half', 'rgba8unorm'), copy('thread', 'rgba8unorm')])
  const line = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), cmd = device.createCommandEncoder({ label: 'Ana · pattern pieces' }), view = (t, baseMipLevel) => t.createView({ baseMipLevel, mipLevelCount: 1 })
  const pass = (target, pipe, from, [r, g, b] = [0, 0, 0]) => { const p = cmd.beginRenderPass({ colorAttachments: [{ view: target, loadOp: 'clear', clearValue: [r, g, b, 0], storeOp: 'store' }] }); p.setPipeline(pipe); if (from) p.setBindGroup(0, device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: from }] })); return p }
  const p = pass(view(first, 0), draw, null, line(COLOURS.linen)); p.setVertexBuffer(0, points); p.setIndexBuffer(triangles, 'uint16'); p.drawIndexed(index.length); p.end()
  const all = (target, pipe, from) => { const q = pass(target, pipe, from); q.draw(3); q.end() }
  all(view(pieces, 0), spread, view(first, 0)); for (let l = 1; l < pieces.mipLevelCount; l++) all(view(pieces, l), half, view(pieces, l - 1)); all(view(tile, 0), thread); for (let l = 1; l < 9; l++) all(view(tile, l), halfTile, view(tile, l - 1))
  device.queue.submit([cmd.finish()]); first.destroy(); points.destroy(); triangles.destroy(); return { pieces: pieces.createView(), threads: tile.createView() }
}
