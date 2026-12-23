// The picture of Ana on the GPU: body and clothes (skinned in the vertex shader), moving head, eyes, teeth, lashes and strand hair. The points of the face
// come from the muscles on the CPU (docs/studies/faces/face.js) and go to the GPU when they change.
import { DataUtils, Matrix4 } from 'three'
import './files.js'
import { figure, matrices, skin as bend } from '../../../docs/studies/rummage/figure.js'
import { bodyFace } from '../../../docs/studies/faces/body.js'
import { lookOf } from '../../../docs/studies/faces/head.js'
import { GpuHair } from '../../../docs/studies/faces/hair-gpu.js'
import { fields } from '../../../docs/studies/faces/hair-view.js'
import { DYE, micro, optics } from '../../../docs/studies/faces/skin.js'
import { FILL, GROUND, SKY, SUN } from './light.js'
import { createDressForm } from './dress-form.js'
import { PERSON, bodyWGSL, bonesWGSL, castLayersWGSL, castWGSL, faceWGSL } from './skin.js'
import { bytes, pictures, table } from './textures.js'

import { BONES, ELBOW, OWN } from './bones.js'
export { BONES, ELBOW, OWN }
export const STRIDE = 80, SAMPLES = 4

/** who: people.js. rest: the joints of the solver. phone: fewer strands. */
export async function createPerson({ device, format, light, asset, make }, who, rest, { phone = false, real = false } = {}) {
  const U = GPUBufferUsage, mesh = await figure(who, rest, real), [live, field] = await Promise.all([bodyFace(mesh, who, rest, { hair: 'other', light: false }), fields(who.name.toLowerCase())])
  const look = lookOf(who), { head } = live, face = head.face, a = mesh.userData, u = head.u, val = (k) => u[k].value
  const [L, R] = face.eyes, tint = mesh.geometry.attributes.color.array // with the dye of bodySkin
  // ---------- buffers
  const bones = make('Ana · bones', BONES * 48, U.STORAGE), person = make('Ana · person', PERSON.reduce((s, [, n]) => s + 16 * n, 0), U.UNIFORM)
  const packed = new ArrayBuffer(a.n * STRIDE), f = new Float32Array(packed), b8 = new Uint8Array(packed)
  const pack = () => { for (let i = 0; i < a.n; i++) {
    const o = 20 * i
    f.set(a.pos.subarray(3 * i, 3 * i + 3), o); f.set(a.nor.subarray(3 * i, 3 * i + 3), o + 3); f.set(a.uv.subarray(2 * i, 2 * i + 2), o + 6); f.set(tint.subarray(3 * i, 3 * i + 3), o + 8); f[o + 11] = a.flesh[i]; b8[STRIDE * i + 78] = a.part?.[i] ?? 0; b8[STRIDE * i + 79] = Math.min(255, 5 * (a.hem?.[i] ?? 51)) // the number of the garment and the distance to the hem of the shirt, 0.2 mm (docs/studies/rummage/parts.js)
    f.set(a.wt.subarray(6 * i, 6 * i + 6), o + 12); for (let k = 0; k < 6; k++) b8[STRIDE * i + 72 + k] = a.bone[6 * i + k] < OWN ? a.bone[6 * i + k] : a.bone[6 * i + k] - OWN + ELBOW
  } }
  pack()
  const body = asset('Ana · body', packed, U.VERTEX | U.STORAGE), bodyIndex = asset('Ana · body triangles', mesh.geometry.index.array, U.INDEX)
  const parts = mesh.geometry.groups.map(({ start, count, materialIndex }) => ({ start, count, layer: a.lists[materialIndex][0] < 0 ? 15 : a.lists[materialIndex][0] % 8, mean: mesh.material[materialIndex].userData.mean })).filter((p) => p.count)
  // Without clothes only the hands of this mesh are drawn: bare skin that hangs on a palm or a finger.
    const inHand = (i) => { let w = 0; for (let k = 6 * i; k < 6 * i + 6; k++) if ((a.bone[k] >= 4 && a.bone[k] < 8) || (a.bone[k] >= 45 && a.bone[k] < OWN)) w += a.wt[k]; return a.flesh[i] > 0.25 && w > 0.3 }
  const handTri = [], handParts = [], order = mesh.geometry.index.array
  for (const p of parts) { const start = handTri.length; for (let j = p.start; j < p.start + p.count; j += 3) if ([0, 1, 2].every((k) => inHand(order[j + k]))) handTri.push(order[j], order[j + 1], order[j + 2]); if (handTri.length > start) handParts.push({ ...p, start, count: handTri.length - start }) }
  const handIndex = asset('Ana · hand triangles', Uint32Array.from(handTri), U.INDEX)
  const even = (t) => (t.byteLength % 4 ? (() => { const r = new t.constructor(t.length + 1); r.set(t); return r })() : t)
  const g = head.skin.geometry.attributes, all = face.all, moving = ['pos', 'nor', 'fold'].map((k) => [face[k], asset('Ana · face ' + k, face[k], U.VERTEX | U.STORAGE)])
  const hair = new GpuHair(device, who, face, field, { format, depth: 'depth32float', samples: SAMPLES, level: phone ? 'phone' : 'near', compare: 'greater' })
  const dup = face.common.a.dup, still = new Float32Array(12 * all)
  for (let i = 0; i < all; i++) still.set([g.uv.getX(i), g.uv.getY(i), ...[0, 1, 2, 3].map((k) => g.kind.array[4 * i + k]), ...[0, 1, 2, 3].map((k) => g.soft.array[4 * i + k]), g.bend.array[i], hair.g.share[i < face.n ? i : dup[i - face.n]]], 12 * i)
  const faceStill = asset('Ana · face points', still, U.VERTEX | U.STORAGE), tri = head.skin.geometry.index.array, faceIndex = asset('Ana · face triangles', even(tri), U.INDEX)
  const ball = head.eyes[0].geometry, eyeAt = asset('Ana · eyes', ball.attributes.position.array, U.VERTEX), eyeIndex = asset('Ana · eye triangles', even(ball.index.array), U.INDEX)
  const h = head.hard.geometry, hn = h.attributes.position.count, hard = new Float32Array(9 * hn)
  for (let i = 0; i < hn; i++) ['position', 'normal', 'hard'].forEach((k, j) => hard.set(h.attributes[k].array.subarray(3 * i, 3 * i + 3), 9 * i + 3 * j))
  const hardAt = asset('Ana · teeth', hard, U.VERTEX), hardIndex = asset('Ana · teeth triangles', even(h.index.array), U.INDEX)
  const lashes = head.lash.geometry.attributes.position, lashAt = asset('Ana · lashes', lashes.array, U.VERTEX)
  const wide = (t) => (t.BYTES_PER_ELEMENT === 2 ? 'uint16' : 'uint32')
  // ---------- pictures
  const image = (t) => t.image, { colour, scatter } = optics(), half = DataUtils.toHalfFloat, maps = [], byLayer = mesh.material.map((m, k) => [a.lists[k][0], m.map]); for (const [l, m] of byLayer) if (l >= 0) maps[l % 8] = image(m)
  const layers = Array.from({ length: Math.max(2, maps.length) }, (_, i) => maps[i] ?? maps.find(Boolean))
  const wrap = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 4 }), edge = device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 4 })
  const shared = [[2, wrap], [3, edge], [4, bytes(device, micro(), 'Ana · pores')], [5, table(device, colour, half, 'Ana · colours of skin')], [6, table(device, scatter, half, 'Ana · light under the skin')]]
  const forFace = [...shared, [7, pictures(device, [image(head.skin.material.map)], { label: 'Ana · face' })], [8, pictures(device, [image(val('lines'))], { label: 'Ana · lines' })], [9, pictures(device, [image(val('own'))], { label: 'Ana · marks' })], [10, pictures(device, [image(val('zones'))], { label: 'Ana · zones' })], [11, hair.light3.createView()]]
  const forBody = [...shared, [7, pictures(device, layers, { srgb: true, size: [1024, 1024], array: true, label: 'Ana · clothes' })]]
  // ---------- pipelines
  const V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT
  const group = (textures, withBones) => {
    const layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V | S, buffer: {} }, ...(withBones ? [{ binding: 1, visibility: V, buffer: { type: 'read-only-storage' } }] : []), ...textures.map(([binding, r]) => ({ binding, visibility: S, ...(r instanceof GPUSampler ? { sampler: {} } : { texture: { viewDimension: binding === 11 ? '3d' : binding === 7 && withBones ? '2d-array' : '2d' } }) }))] })
    return { layout, group: device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: person } }, ...(withBones ? [{ binding: 1, resource: { buffer: bones } }] : []), ...textures.map(([binding, resource]) => ({ binding, resource }))] }) }
  }
  const G = { face: group(forFace, false), body: group(forBody, true), cast: group([], true) }
  const code = async (label, text) => { const m = device.createShaderModule({ label, code: text }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  const shape = { ...look, tone: head.skin.material.userData.tone ?? [0.55, 0.345, 0.255], eyes: [L.at[0], L.at[1], (L.at[2] + R.at[2]) / 2, Math.abs(L.at[2] - R.at[2]) / 2], own: hair.fixed.melanin.slice(0, 3).map((m, i) => Math.exp(-3.3 * Math.sqrt(m)) * [1, 0.72, 1.8][i]) }
  const [faceCode, bodyCode, castCode] = await Promise.all([code('Ana · face', faceWGSL(light.wgsl, shape)), code('Ana · body', bodyWGSL(light.wgsl, DYE[who.name])), code('Ana · shadow', castWGSL(light.shadowWgsl))])
  const at = (stride, list) => ({ arrayStride: stride, attributes: list.map(([shaderLocation, format, offset]) => ({ shaderLocation, format, offset })) })
  const three = (l) => at(12, [[l, 'float32x3', 0]]), layoutBody = [at(STRIDE, [[0, 'float32x3', 0], [1, 'float32x3', 12], [2, 'float32x2', 24], [3, 'float32x4', 32], [4, 'float32x4', 48], [5, 'float32x2', 64], [6, 'uint8x4', 72], [7, 'uint8x4', 76]])]
  const layoutFace = [three(0), three(1), at(8, [[2, 'float32x2', 0]]), at(48, [[3, 'float32x2', 0], [4, 'float32x4', 8], [5, 'float32x4', 24], [6, 'float32x2', 40]])]
  const layoutOf = (first, second) => device.createPipelineLayout({ bindGroupLayouts: [first, second.layout] })
  const pipe = (module, name, own, buffers, table = null) => device.createRenderPipelineAsync({ label: 'Ana · ' + name, layout: table ? device.createPipelineLayout({ bindGroupLayouts: [light.layout, own.layout, table.layout] }) : layoutOf(light.layout, own), vertex: { module, entryPoint: name + 'Vertex', buffers }, fragment: { module, entryPoint: (name === 'face' && look.plain ? 'smooth' : name === 'cloth' ? 'body' : name) + 'Fragment', targets: [name === 'lash' ? { format, blend: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } } : { format }].map((t) => (table ? { ...t, ...table.targets[0] } : t)).concat(table ? table.targets.slice(1) : []) }, multisample: { count: SAMPLES }, depthStencil: { format: 'depth32float', depthWriteEnabled: name !== 'lash', depthCompare: 'greater' } })
  const cast = (name, buffers) => device.createRenderPipelineAsync({ label: 'Ana · shadow of ' + name, layout: layoutOf(light.shadowLayout, G.cast), vertex: { module: castCode, entryPoint: 'cast' + name, buffers }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
  const clothBuffers = [layoutBody[0], at(32, [[8, 'float32x3', 0], [9, 'float32x3', 16]])]
  const drawn = (face, body, table) => [pipe(body, 'body', G.body, layoutBody, table), pipe(face, 'face', G.face, layoutFace, table), pipe(face, 'eye', G.face, [three(0)], table), pipe(face, 'hard', G.face, [at(36, [[0, 'float32x3', 0], [1, 'float32x3', 12], [2, 'float32x3', 24]])], table), pipe(face, 'lash', G.face, [three(0)], table)]
  const [bodyPipe, facePipe, eyePipe, hardPipe, lashPipe, bodyCast, faceCast] = await Promise.all([...drawn(faceCode, bodyCode), cast('Body', layoutBody), cast('Face', layoutFace)])
  // ---------- each picture
  const P = new Float32Array(PERSON.reduce((s, [, n]) => s + 4 * n, 0)), O = {}; { let o = 0; for (const [k, n] of PERSON) { O[k] = o; o += 4 * n } }
  const rows = (o, m, k = 1) => { const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) P[o + 4 * r + c] = e[4 * c + r] * k }
  const upload = (b, d) => device.queue.writeBuffer(b, 0, d), out = new Float32Array(OWN * 12), elbows = new Float32Array(24), H = new Matrix4(), C = new Matrix4(), size = who.len
  const link = (m, links, b) => { const o = 12 * b, r = rest[b], v = (k) => links[o + k] - links[o + 3 + 3 * k] * r[0] - links[o + 4 + 3 * k] * r[1] - links[o + 5 + 3 * k] * r[2]; return m.set(links[o + 3], links[o + 4], links[o + 5], v(0), links[o + 6], links[o + 7], links[o + 8], v(1), links[o + 9], links[o + 10], links[o + 11], v(2), 0, 0, 0, 1) }
  const triangles = parts.reduce((s, p) => s + p.count / 3, 0) + tri.length / 3 + 2 * ball.index.count / 3 + h.index.count / 3 + lashes.count / 3
  let links = null, fingers, drawnLash = null, dirty = true
  const drawHead = head.draw; head.draw = () => { drawHead(); dirty = true }
  // The strands move with each step of the body, not with each picture, so that a slow picture does not throw them.
  const comb = { moved: false, count: 0 }
  head.comb = (dt) => { link(H, links, 16); link(C, links, 1); if (person2.shows.hair && !hair.motion.still && hair.motion.step(Math.min(0.1, dt), H.elements, C.elements, a.wind, person2.calm ? 1 : 0)) comb.moved = true }
  let painted = null, moving2 = null, wanted = false // moving2: the moving shirt (cloth.js), made when it is first wanted
  /** One buffer of points as in the body, from other points of the mesh: [i, j, share of j] or a point of the garment. */
  const points = (cut) => {
    const all = new ArrayBuffer((a.n + cut.old.extra.length) * STRIDE), g = new Float32Array(all), b = new Uint8Array(all), one = { pos: new Float32Array(3), nor: new Float32Array(3), uv: new Float32Array(2), bone: new Uint16Array(6), wt: new Float32Array(6) }; b.set(b8)
    cut.old.extra.forEach((e, k) => { const o = 20 * (a.n + k), i = e.pos ? e.at[0] : e[0]; if (e.pos) { sample(a, e.at, e.share, one, 0); one.pos.set(e.pos); one.nor.set(e.nor); one.uv.set(e.uv) } else sample(a, [e[0], e[1], e[1]], [1 - e[2], e[2], 0], one, 0); g.set(f.subarray(20 * i, 20 * i + 20), o); g.set(one.pos, o); g.set(one.nor, o + 3); g.set(one.uv, o + 6); g.set(one.wt, o + 12); for (let c = 0; c < 6; c++) b[4 * o + 72 + c] = one.bone[c] < OWN ? one.bone[c] : one.bone[c] - OWN + ELBOW; b[4 * o + 78] = e.pos ? 1 : 2; b[4 * o + 79] = 255 })
    const own = new ArrayBuffer((cut.n + cut.bound.length) * STRIDE), h = new Float32Array(own), c8 = new Uint8Array(own)
    for (let i = 0; i < cut.n; i++) { const o = 20 * i; h.set(cut.pos.subarray(3 * i, 3 * i + 3), o); h.set(cut.uv.subarray(2 * i, 2 * i + 2), o + 6); h[o + 8] = cut.plain[i]; c8[4 * o + 78] = 6; c8[4 * o + 79] = Math.min(255, Math.max(0, 5 * cut.hem[i])) }
    cut.bound.forEach((p, k) => c8.set(b8.subarray(STRIDE * p.o, STRIDE * (p.o + 1)), STRIDE * (cut.n + k)))
    return [all, own]
  }
  const makeCloth = async () => {
    const [{ garment, sample: s }, { createCloth }] = await Promise.all([import('./garment.js'), import('./cloth.js')]); sample = s
    const order = mesh.geometry.index.array, all = parts.map(({ start, count }) => ({ start, count })), cut = garment(a, order, all, rest), [old, own] = points(cut), id = new Map(cut.bound.map((b, k) => [b.o, cut.n + k]))
    const index = Uint32Array.from([...cut.index, ...Array.from(cut.cuff, (o) => id.get(o))]), sim = await createCloth({ device, make }, cut, a, size)
    const V8 = U.VERTEX, m = { sim, garment, all, order, body: asset('Ana · body without the moving shirt', old, V8), index: asset('Ana · triangles without the moving shirt', cut.old.index, U.INDEX), points: asset('Ana · points of the moving shirt', own, V8), tri: asset('Ana · triangles of the moving shirt', index, U.INDEX), parts: parts.map((p, i) => ({ ...p, ...cut.old.groups[i] })).filter((p) => p.count), pieces: [{ start: 0, count: cut.index.length, layer: parts.find((p) => p.layer < 8).layer }, { start: cut.index.length, count: cut.cuff.length, layer: 15 }] }
    const [pipeline, dark] = await Promise.all([pipe(bodyCode, 'cloth', G.body, clothBuffers), cast('Cloth', clothBuffers)]); Object.assign(m, { pipeline, dark }); return m
  }
  let sample = null, loading = null, clothPaint = null
  /** The body and the clothes, as skin on bones or with the moving shirt. first, second: pipelines. */
  const wearAll = (pass, first, second, instances) => {
    const m = moves() ? moving2 : null, put = (p) => (instances ? pass.drawIndexed(p.count, 1, p.start, 0, p.layer) : pass.drawIndexed(p.count, 1, p.start))
    pass.setPipeline(first); pass.setVertexBuffer(0, m ? m.body : body); pass.setIndexBuffer(m ? m.index : bodyIndex, 'uint32'); for (const p of m ? m.parts : parts) put(p)
    if (m) { pass.setPipeline(second); pass.setVertexBuffer(0, m.points); pass.setVertexBuffer(1, m.sim.drawn); pass.setIndexBuffer(m.tri, 'uint32'); for (const p of m.pieces) put(p) }
  }
  const moves = () => wanted && moving2 && (!painted || painted.cloth)
  const person2 = {
    /** Another body of the same person: rest joints of its solver; real: with the real hands (body 3). Colours and triangles stay. */
    async wear(joints, real = false) {
      const same = real === !!a.real && joints.length === rest.length && joints.every((r, b) => r.every((v, k) => Math.abs(v - rest[b][k]) < 1e-6)), next = same ? null : (await figure(who, joints, real)).userData
      if (next) { if (next.n !== a.n) throw Error('Another number of points'); for (const k of ['pos', 'nor', 'wt', 'bone', 'flesh']) a[k].set(next[k]); a.real = real; pack(); device.queue.writeBuffer(body, 0, packed) }
      if (next && moving2) { const cut = moving2.garment(a, moving2.order, moving2.all, joints); moving2.sim.wear(cut, a); const [old, own] = points(cut); if (cut.old.extra.length * STRIDE + a.n * STRIDE !== moving2.body.size) { moving2 = null; loading = null; rest = joints; await person2.moveCloth(wanted) } else { device.queue.writeBuffer(moving2.body, 0, old); device.queue.writeBuffer(moving2.points, 0, own); device.queue.writeBuffer(moving2.index, 0, cut.old.index) } }
      rest = person2.rest = joints
    },
    /** The one switch: sleeves and tail of the shirt as real moving cloth (cloth.js), or the present clothes on the bones. */
    async moveCloth(on) { wanted = on; if (!on) return; moving2 ??= await (loading ??= makeCloth()); if (painted && !painted.cloth) await clothPaint(); moving2.sim.reset() },
    get cloth() { return moves() ? moving2.sim : null },
    live, head, face, hair, bones, mesh, rest, triangles, shows: { clothes: 1, hands: 1, head: 1, hair: 1, field: 0 }, matrices: out,
    /** The face for another way to draw it (characters/skin-shell.js): buffers of place, normal and fold, fixed values, bind group and shader. */
    surface: { values: person, uniform: person, shape, textures: forFace, moving: moving.map(([, b]) => b), still: faceStill, group: G.face, wgsl: (out) => faceWGSL(light.wgsl, shape, out), fragment: look.plain ? 'smoothFragment' : 'faceFragment', dup, points: face.n, get jaw() { return val('jaw') }, get chest() { return val('chest').elements } },
    /** Another form of the skin of head and neck in place of the mesh: { update(cmd), render(pass, painted) } (analytic-head.js). */
    skinForm: null,
    /** The body moved. state: 12 numbers for each link. b: signals of body.js. */
    move(dt, state, b, hands) { links = state; fingers = hands; moving2?.sim.pass(dt); live.live(dt, state, b) },
    /** Before the passes. frame: { eye, rt, up, fw, f } and the size of the target. */
    update({ eye, rt, up, fw, f: lens }, width, height) {
      const M = matrices(links, rest, fingers, a.real); for (let i = 0; i < out.length; i++) out[i] = M[i] * size; upload(bones, out); painted?.form.update(out); for (let i = 0; i < 24; i++) elbows[i] = M[12 * OWN + i] * size; device.queue.writeBuffer(bones, 48 * ELBOW, elbows)
      if (moves()) { const cmd = device.createCommandEncoder({ label: 'Ana · cloth' }); moving2.sim.step(cmd, out, elbows); device.queue.submit([cmd.finish()]) }
      if (dirty) { dirty = false; for (const [d, b] of moving) upload(b, d); hair.skin(face.pos); const key = head.lash.userData.key; if (key !== drawnLash) { drawnLash = key; upload(lashAt, lashes.array) } }
      link(H, links, 16); link(C, links, 1); rows(O.head, H, size); rows(O.chest, val('chest')); rows(O.jaw, val('jaw')); val('wob').forEach((v, i) => v.toArray(P, O.wob + 4 * i))
      val('base').toArray(P, O.base); val('show').toArray(P, O.show); P.set([...look.hairs, 0], O.hairs); P.set([...look.lips, person2.shows.hair], O.lips); P.set(['age', 'wet', 'flush', 'tired', 'pale', 'pupil', 'sore', 'gape', 'cold', 'sweat', 'dry', 'uPore'].map(val), O.a)
      P.set([val('self').x, val('self').y, val('uFuzz'), val('live'), val('uEye').x, val('uEye').y, size, 0], O.d); P.set(hair.fixed.volumeLo, O.volumeLo); P.set(hair.fixed.volumeSize, O.volumeSize); P.set([...look.iris, look.ring], O.iris)
      head.eyes.forEach((m, i) => { const o = O.eyes + 20 * i, t = m.userData.turned.value.elements, { x, y } = m.userData.edge.value; P.set([...face.eyes[i].at, face.eyes[i].r], o); for (let r = 0; r < 3; r++) P.set([t[r], t[3 + r], t[6 + r]], o + 4 + 4 * r); P.set([x, y, m.userData.inner.value], o + 16) })
      P.fill(1, O.means); for (const p of parts) if (p.mean && p.layer < 8) p.mean.toArray(P, O.means + 4 * p.layer); upload(person, P)
      // The camera is at the origin, so that small numbers stay exact. The size of the person is in the view.
      const e = [rt, up, fw.map((v) => -v)], view = new Float32Array(16); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) view[4 * c + r] = e[r][c] * size; view[12 + r] = -(e[r][0] * eye[0] + e[r][1] * eye[1] + e[r][2] * eye[2]) } view[15] = 1
      const proj = new Float32Array(16); proj[0] = height / width / lens; proj[5] = 1 / lens; proj[14] = 0.018; proj[11] = -1
      if (comb.moved) { comb.moved = false; hair.put(hair.motion.out); if (++comb.count % 12 === 0) hair.volume.fill(hair.motion.out) }
      hair.update(0, { head: H.elements, chest: C.elements }, { view, proj, height, light: { sun: SUN, rim: FILL, sky: SKY, ground: GROUND }, wind: a.wind, calm: person2.calm ? 1 : 0 })
    },
    /** In the shadow pass of light.js. */
    shadow(pass) {
      const { clothes, hands, head: on } = person2.shows, seen = clothes > 0.5 ? parts : hands ? handParts : []; pass.setBindGroup(1, G.cast.group)
      if (seen === parts) wearAll(pass, bodyCast, moving2?.dark, false)
      else if (seen.length) { pass.setPipeline(bodyCast); pass.setVertexBuffer(0, body); pass.setIndexBuffer(seen === parts ? bodyIndex : handIndex, 'uint32'); for (const p of seen) pass.drawIndexed(p.count, 1, p.start) }
      if (on) { pass.setPipeline(faceCast); faceBuffers(pass); pass.drawIndexed(tri.length) }
    },
    /** Pipelines that write light and the layer number. table: { wgsl, layout, targets, hair } (look.js). */
    async paintWith(table) {
      const [f, b] = await Promise.all([code('Ana · face, layers', faceWGSL(light.wgsl, shape, table.wgsl)), code('Ana · body, layers', bodyWGSL(light.wgsl, DYE[who.name], table.wgsl))])
      const c = await code('Ana · shadow, layers', castLayersWGSL(light.shadowWgsl)), shade = (entryPoint, buffers) => device.createRenderPipelineAsync({ label: 'Ana · shadow, layers', layout: device.createPipelineLayout({ bindGroupLayouts: [light.shadowLayout, G.body.layout, table.layout] }), vertex: { module: c, entryPoint, buffers }, fragment: { module: c, entryPoint: 'dark', targets: [] }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
      const dark = shade('castBody', layoutBody); clothPaint = async () => { painted.cloth = await Promise.all([pipe(b, 'cloth', G.body, clothBuffers, table), shade('castCloth', clothBuffers)]) }
      const next = { pipes: await Promise.all(drawn(f, b, table)), hair: await hair.paintWith(table.hair), dark: await dark, form: await createDressForm({ device, light, make }, table) }
      painted = next; if (moving2) await clothPaint()
    },
    /** The shadow of the layers that are there. */
    shadowLayered(pass, on, table, form = false) {
      if (form) painted.form.shadow(pass)
      pass.setBindGroup(0, light.shadowBindGroup); pass.setBindGroup(1, G.body.group); pass.setBindGroup(2, table); wearAll(pass, painted.dark, painted.cloth?.[1], true)
      if (on.skin > 0.6) { pass.setBindGroup(1, G.cast.group); pass.setPipeline(faceCast); faceBuffers(pass); pass.drawIndexed(tri.length) }
    },
    /** form: also the dressmaker's form under the clothes that are away (dress-form.js). on: clear value of each layer. */
    renderLayered(pass, on, table, field = null, form = false) {
      const [bodyPipe, facePipe, eyePipe, hardPipe, lashPipe] = painted.pipes, worn = on.shirt || on.trousers || on.shoes || on.belt || on.jewellery || on.skin
      pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, G.body.group); pass.setBindGroup(2, table); 
      if (worn) wearAll(pass, bodyPipe, painted.cloth?.[0], true)
      if (form) { painted.form.render(pass, table); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(2, table) }
      pass.setBindGroup(1, G.face.group)
      if ((on.skin || on.mouth) && field) { field.renderLayered(pass, field.shows, table); pass.setBindGroup(1, G.face.group); pass.setBindGroup(2, table) }
      else if ((on.skin || on.mouth) && person2.skinForm) { person2.skinForm.render(pass, table); pass.setBindGroup(1, G.face.group); pass.setBindGroup(2, table) }
      else if (on.skin || on.mouth) { pass.setPipeline(facePipe); faceBuffers(pass); pass.drawIndexed(tri.length) }
      if (on.eyes) { pass.setPipeline(eyePipe); pass.setVertexBuffer(0, eyeAt); pass.setIndexBuffer(eyeIndex, wide(ball.index.array)); pass.drawIndexed(ball.index.count, 2) }
      if (on.mouth) { pass.setPipeline(hardPipe); pass.setVertexBuffer(0, hardAt); pass.setIndexBuffer(hardIndex, wide(h.index.array)); pass.drawIndexed(h.index.count) }
      if (on.facehair) { pass.setPipeline(lashPipe); pass.setVertexBuffer(0, lashAt); pass.draw(lashes.count) }
      if (on.hair || on.facehair) { pass.setBindGroup(1, table); hair.draw(pass, painted.hair) }
    },
    /** field: the head as a distance field (head-field.js) in place of the mesh of the face. It comes before the lashes and the hair, which are drawn over it. */
    render(pass, field = null) {
      const { clothes, hands, head: on, hair: strands } = person2.shows, seen = clothes > 0.5 ? parts : hands ? handParts : []; pass.setBindGroup(0, light.bindGroup)
      if (seen.length) pass.setBindGroup(1, G.body.group)
      if (seen === parts) wearAll(pass, bodyPipe, moving2?.pipeline, true)
      else if (seen.length) { pass.setPipeline(bodyPipe); pass.setVertexBuffer(0, body); pass.setIndexBuffer(seen === parts ? bodyIndex : handIndex, 'uint32'); for (const p of seen) pass.drawIndexed(p.count, 1, p.start, 0, p.layer) }
      if (field) field.render(pass)
      if (on) {
        if (!field && person2.skinForm) person2.skinForm.render(pass)
        pass.setBindGroup(1, G.face.group); if (!field && !person2.skinForm) { pass.setPipeline(facePipe); faceBuffers(pass); pass.drawIndexed(tri.length) }
        pass.setPipeline(eyePipe); pass.setVertexBuffer(0, eyeAt); pass.setIndexBuffer(eyeIndex, wide(ball.index.array)); pass.drawIndexed(ball.index.count, 2)
        pass.setPipeline(hardPipe); pass.setVertexBuffer(0, hardAt); pass.setIndexBuffer(hardIndex, wide(h.index.array)); pass.drawIndexed(h.index.count)
        pass.setPipeline(lashPipe); pass.setVertexBuffer(0, lashAt); pass.draw(lashes.count)
        if (strands) hair.draw(pass)
      }
    },
    /** Largest and mean distance in mm between the points of the GPU and those of figure.js on the CPU, for the present posture. */
    async measure() {
      const module = device.createShaderModule({ code: bonesWGSL(0, 0) + `@group(0) @binding(1) var<storage,read> v:array<f32>; @group(0) @binding(2) var<storage,read> w:array<u32>; @group(0) @binding(3) var<storage,read_write> o:array<vec4f>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){ let i=id.x; if(i>=arrayLength(&o)){return;} let k=20u*i; let b=(vec4u(w[k+18u])>>vec4u(0u,8u,16u,24u))&vec4u(255u); let c=(vec4u(w[k+19u])>>vec4u(0u,8u,16u,24u))&vec4u(255u);
 o[i]=vec4f(moved(blend(b,c,vec4f(v[k+12u],v[k+13u],v[k+14u],v[k+15u]),vec2f(v[k+16u],v[k+17u])),vec4f(v[k],v[k+1u],v[k+2u],1.)),0.); }` })
      const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } }), bytes = 16 * a.n, target = make('Ana · check', bytes, U.STORAGE | U.COPY_SRC), read = make('Ana · read', bytes, U.MAP_READ)
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass(); pass.setPipeline(pipeline); pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [bones, body, body, target].map((buffer, binding) => ({ binding, resource: { buffer } })) })); pass.dispatchWorkgroups(Math.ceil(a.n / 64)); pass.end(); cmd.copyBufferToBuffer(target, 0, read, 0, bytes); device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ); const got = new Float32Array(read.getMappedRange().slice(0)); read.destroy(); target.destroy()
      bend(mesh, links, rest, fingers); const p = mesh.geometry.attributes.position.array; let most = 0, sum = 0; for (let i = 0; i < a.n; i++) { const d = 1000 * Math.hypot(...[0, 1, 2].map((k) => got[4 * i + k] - p[3 * i + k] * size)); most = Math.max(most, d); sum += d } return { points: a.n, most, mean: sum / a.n }
    },
  }
  function faceBuffers(pass) { moving.forEach(([, b], i) => pass.setVertexBuffer(i, b)); pass.setVertexBuffer(3, faceStill); pass.setIndexBuffer(faceIndex, wide(tri)) }
  return person2
}
