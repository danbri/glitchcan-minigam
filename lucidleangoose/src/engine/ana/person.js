// The picture of Ana on the GPU: body and clothes (skinned in the vertex shader), moving head, eyes, teeth, lashes and strand hair. The points of the face
// come from the muscles on the CPU (docs/studies/faces/face.js) and go to the GPU when they change.
import { DataUtils, Matrix4 } from 'three'
import { BELT, beltBone } from './belt-bone.js'
import { bindHands, handResponse } from './hand-tissue.js'
import { hemSwing } from './hem-swing.js'
import { chestShare, neckShare, onBody, overNeck, putOn, wristShare } from './body-joins.js'
import './files.js'
import { matrices, skin as bend, wrists } from '../../../docs/studies/rummage/figure.js'
import { clothesArrays, clothesMesh } from './clothes-mesh.js'
import { bodyFace } from '../../../docs/studies/faces/body.js'
import { lookOf } from '../../../docs/studies/faces/head.js'
import { GpuHair, hairPipes } from '../../../docs/studies/faces/hair-gpu.js'
import { fields } from '../../../docs/studies/faces/hair-view.js'
import { STYLES, absorb, frameOf, heal } from '../../../docs/studies/faces/hair.js'
import { hairMaker, warmUp } from './hair-maker.js'
import { DYE, micro, optics } from '../../../docs/studies/faces/skin.js'
import { STRANDS } from './look.js'
import { REACH, boxOf, createSuitBody, presentShapes } from './suit-body.js'
import skinFile from '../../../public/characters/ana-skin.bin?url&no-inline'
import feetFile from '../../../public/characters/ana-feet.bin?url&no-inline'
import underwearFile from '../../../public/characters/ana-underwear.bin?url&no-inline'
import { PERSON, SWAY, bodyWGSL, bonesWGSL, castLayersWGSL, castWGSL, faceWGSL } from './skin.js'
import { bytes, pictures, table } from './textures.js'
import { ANA_BODY } from '../characters/skin-shapes.js'
import { WATCH_PART, watch } from './watch.js'
import { changedPoints, skinWatch } from './face-buffers.js'
import { PLAIN } from './wardrobe.js'
import { armOf, startWays } from './clothes-follow.js'
import { startShapes } from './start-body.js'

export const BONES = 512 // room in the shared buffer: 0 to 109 here, the layers of the body write theirs from 110 on, the two elbow bones and the belt bone of the clothes are 253 to 255
export const OWN = 110, ELBOW = 253, STRIDE = 96, SWAYS = 4096, WORDS = STRIDE / 4, SAMPLES = 4

const pause = () => new Promise((ok) => setTimeout(ok))
/** who: people.js. rest: the joints of the solver. phone: fewer strands. */
export async function createPerson({ device, format, light, asset, make }, who, rest, { phone = false, real = false, hairShadow = true } = {}) {
  const U = GPUBufferUsage, makeAside = hairMaker(), mesh = await clothesMesh(who, rest, real), [live, field] = await Promise.all([bodyFace(mesh, who, rest, { hair: 'other', light: false }), fields(who.name.toLowerCase())])
  const lights = { sun: light.place.sun, rim: light.place.fill, sky: light.place.sky, ground: light.place.ground }
  const look = lookOf(who), { head } = live, face = head.face, level = phone ? 'phone' : 'near'; heal(face); const a = mesh.userData, aside = makeAside(who, face, field, level) // goes on in the worker while the page makes the rest
  // The clothes on her present body: the place of each point after the fit, and its way with the body (clothes-follow.js).
  const fitted = { o: a, first: a.pos.slice(), way: null, bound: null }, follow = (g, way) => { g.way = way ?? g.way; if (g.way) for (let i = 0; i < g.first.length; i++) g.o.pos[i] = g.first[i] + g.way[i] }
  const starts = await startWays().catch((e) => { console.warn(e); return [] }); const startWay = (real) => starts[real ? 2 : 0]; if (startWay(real)?.length === a.pos.length) follow(fitted, startWay(real))
  const u = head.u, val = (k) => u[k].value
  const [L, R] = face.eyes, tint = mesh.geometry.attributes.color.array // with the dye of bodySkin
  // ---------- buffers
  const bones = make('Ana · bones', BONES * 48 + 16 * SWAYS, U.STORAGE), person = make('Ana · person', PERSON.reduce((s, [, n]) => s + 16 * n, 0), U.UNIFORM)
  const order = mesh.geometry.index.array, worn = () => (a.part ? watch({ ...a, index: order }, who.len, rest[4]) : { count: 0, points: [], index: [] }); let extra = worn()
  const packed = new ArrayBuffer((a.n + extra.count) * STRIDE), f = new Float32Array(packed), b8 = new Uint8Array(packed)
  const ways = new Uint8Array(a.way.buffer) // breath and swing: the same for both bodies (clothes-mesh.js)
  let tuck = new Map() // points of the shirt that lie behind the waistband of the jeans (dress)
  let hem = null, late = 0 // the swing of the free edges, and the time since its last step (s)
  const pack = () => { hem = a.part ? hemSwing(rest, a.meet) : null; for (let i = 0; i < a.n; i++) {
    const o = WORDS * i; b8.set(ways.subarray(4 * i, 4 * i + 4), STRIDE * i + 80)
    f.set(tuck.get(i) ?? a.pos.subarray(3 * i, 3 * i + 3), o); f.set(a.nor.subarray(3 * i, 3 * i + 3), o + 3); f.set(a.uv.subarray(2 * i, 2 * i + 2), o + 6); f.set(tint.subarray(3 * i, 3 * i + 3), o + 8); f[o + 11] = a.flesh[i]; b8[STRIDE * i + 78] = a.part?.[i] ?? 0; b8[STRIDE * i + 79] = Math.min(255, 5 * (a.hem?.[i] ?? 51)) // the number of the garment and the distance to the hem of the shirt, 0.2 mm (docs/studies/rummage/parts.js)
    f.set(a.wt.subarray(6 * i, 6 * i + 6), o + 12); for (let k = 0; k < 6; k++) b8[STRIDE * i + 72 + k] = a.bone[6 * i + k] < OWN ? a.bone[6 * i + k] : a.bone[6 * i + k] - OWN + ELBOW
  }
  extra.points.forEach(({ p, n, tint: c, kind, from }, j) => { const i = a.n + j, o = WORDS * i; f.set([...p, ...n, 0, 0, ...c, 0], o); b8.copyWithin(STRIDE * i + 48, STRIDE * from + 48, STRIDE * from + 78); b8.copyWithin(STRIDE * i + 84, STRIDE * from + 84, STRIDE * from + 96); b8[STRIDE * i + 78] = WATCH_PART; b8[STRIDE * i + 79] = kind }) }
  pack()
  const body = asset('Ana · body', packed, U.VERTEX | U.STORAGE)
  const groups = mesh.geometry.groups.map(({ start, count, materialIndex }) => ({ start, count, layer: a.lists[materialIndex][0] < 0 ? 15 : a.lists[materialIndex][0] % 8, mean: mesh.material[materialIndex].userData.mean })).filter((p) => p.count)
  // The triangles of each material together, because each material has its own pipeline (skin.js).
  const bodyTri = [], parts = [], kindOfTri = (i) => (a.part ? +(a.part[i] === 1) : +(a.flesh[i] > 0.75))
  for (const kind of [0, 1]) for (const p of groups) { const start = bodyTri.length; for (let j = p.start; j < p.start + p.count; j += 3) if (kindOfTri(order[j]) === kind) bodyTri.push(order[j], order[j + 1], order[j + 2]); if (bodyTri.length > start) parts.push({ ...p, kind, start, count: bodyTri.length - start }) }
  if (extra.count) { parts.push({ start: bodyTri.length, count: extra.index.length, layer: 15, kind: 2 }); for (const i of extra.index) bodyTri.push(i + a.n) }
  const bodyIndex = asset('Ana · body triangles', Uint32Array.from(bodyTri), U.INDEX)
  const plainChest = field.chest?.v
  let own = { index: bodyIndex, parts, under: [] } // the triangles of this mesh for what she wears (dress)
  // Without clothes only the hands of this mesh are drawn: bare skin that hangs on a palm or a finger.
  const inHand = (i) => { let w = 0; for (let k = 6 * i; k < 6 * i + 6; k++) if ((a.bone[k] >= 4 && a.bone[k] < 8) || (a.bone[k] >= 45 && a.bone[k] < OWN)) w += a.wt[k]; return a.flesh[i] > 0.25 && w > 0.3 }
  const handTri = [], handParts = [], surfaceTri = [], surfaceParts = []
  // The weighted palm subset includes the finger tips but stops before the
  // wrist. Add the skin triangles up to the same seam as the body field.
  for (const p of groups) {
    const start = handTri.length, from = surfaceTri.length
    for (let j = p.start; j < p.start + p.count; j += 3) {
      const hand = inHand(order[j]) && inHand(order[j + 1]) && inHand(order[j + 2])
      if (hand) handTri.push(order[j], order[j + 1], order[j + 2])
      if (hand || kindOfTri(order[j]) === 1) surfaceTri.push(order[j], order[j + 1], order[j + 2])
    }
    if (handTri.length > start) handParts.push({ ...p, kind: 1, start, count: handTri.length - start })
    if (surfaceTri.length > from) surfaceParts.push({ ...p, kind: 1, start: from, count: surfaceTri.length - from })
  }
  const surfaceIndex = asset('Ana · hands and wrists', Uint32Array.from(surfaceTri), U.INDEX)
  const handIndex = asset('Ana · hand triangles', Uint32Array.from(handTri), U.INDEX)
  let outfit = null, wearing = PLAIN, asked = 0 // the garments of the other file (outfit.js): vertices, triangles, pipelines
  const even = (t) => (t.byteLength % 4 ? (() => { const r = new t.constructor(t.length + 1); r.set(t); return r })() : t)
  const g = head.skin.geometry.attributes, all = face.all, moving = ['pos', 'nor', 'fold'].map((k) => [face[k], asset('Ana · face ' + k, face[k], U.VERTEX | U.STORAGE)])
  // ---------- pipelines: first, because the graphics driver needs seconds for them and they need no picture and no hair
  const V = GPUShaderStage.VERTEX, S = GPUShaderStage.FRAGMENT
  const slots = (list, withBones) => device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V | S, buffer: {} }, ...(withBones ? [{ binding: 1, visibility: V, buffer: { type: 'read-only-storage' } }] : []), ...list.map((binding) => ({ binding, visibility: S, ...(binding < 4 ? { sampler: {} } : { texture: { viewDimension: binding === 11 ? '3d' : binding === 7 && withBones ? '2d-array' : '2d' } }) }))] })
  const fill = (layout, textures, withBones) => device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: person } }, ...(withBones ? [{ binding: 1, resource: { buffer: bones } }] : []), ...textures.map(([binding, resource]) => ({ binding, resource }))] })
  const group = (textures, withBones) => { const layout = slots(textures.map(([binding]) => binding), withBones); return { layout, group: fill(layout, textures, withBones) } }
  const G = { face: { layout: slots([2, 3, 4, 5, 6, 7, 8, 9, 10, 11], false) }, body: { layout: slots([2, 3, 4, 5, 6, 7], true) }, cast: group([], true), weave: null } // the groups of face and body come with the pictures; weave: with the picture of the clothes of the other file
  const code = async (label, text) => { const m = device.createShaderModule({ label, code: text }), e = (await m.getCompilationInfo()).messages.find((x) => x.type === 'error'); if (e) throw Error(label + ' ' + e.lineNum + ':' + e.linePos + ' ' + e.message); return m }
  const response = handResponse(), movingSkin = new Float32Array(f.length)
  let handsBound = null, values = null
  // Keep the packed rest mesh immutable. Both shadow passes, layers and the
  // usual picture read the very same skin buffer, including after a refit.
  const moveHands = () => {
    if (!values) return
    handsBound ??= bindHands(a, wrists(rest, a.real), WORDS)
    handsBound.apply(f, movingSkin, values)
    P.set(values.subarray(0,12), O.hand)
    P.set(values.subarray(48,60), O.hand+12)
    for (const [i,j] of handsBound.ranges) {
      device.queue.writeBuffer(body, i*STRIDE, movingSkin.buffer, i*STRIDE, (j-i)*STRIDE)
    }
  }
  const [palm] = wrists(rest, real) // the straight right hand at rest
  const style = STYLES[who.name], frame = frameOf(face.person), shape = { ...look, tone: head.skin.material.userData.tone ?? [0.55, 0.345, 0.255], eyes: [L.at[0], L.at[1], (L.at[2] + R.at[2]) / 2, Math.abs(L.at[2] - R.at[2]) / 2], own: absorb(style.melanin).map((m, i) => Math.exp(-3.3 * Math.sqrt(m)) * [1, 1, 3.2][i]), part: style.flow === 'part' ? [frame.m([style.part, 0, 0])[2], frame.m([0, 0, 0])[0], frame.s] : null }
  const at = (stride, list) => ({ arrayStride: stride, attributes: list.map(([shaderLocation, format, offset]) => ({ shaderLocation, format, offset })) })
  const three = (l) => at(12, [[l, 'float32x3', 0]]), layoutBody = [at(STRIDE, [[0, 'float32x3', 0], [1, 'float32x3', 12], [2, 'float32x2', 24], [3, 'float32x4', 32], [4, 'float32x4', 48], [5, 'float32x2', 64], [6, 'uint8x4', 72], [7, 'uint8x4', 76], [8, 'snorm8x4', 80], [13, 'uint16x4', 84], [14, 'unorm8x4', 92]])]
  const layoutWeave = [...layoutBody, at(48, [[9, 'uint32x4', 0], [10, 'uint32x2', 16], [11, 'uint32x4', 24], [12, 'uint32x2', 40]])]
  const layoutFace = [three(0), three(1), at(8, [[2, 'float32x2', 0]]), at(48, [[3, 'float32x2', 0], [4, 'float32x4', 8], [5, 'float32x4', 24], [6, 'float32x2', 40]])]
  const layoutOf = (first, second) => device.createPipelineLayout({ bindGroupLayouts: [first, second.layout] })
  const pipe = (module, name, own, buffers, table = null) => device.createRenderPipelineAsync({ label: 'Ana · ' + name, layout: table ? device.createPipelineLayout({ bindGroupLayouts: [light.layout, own.layout, table.layout] }) : layoutOf(light.layout, own), vertex: { module, entryPoint: (buffers === layoutBody && name !== 'cloth' ? 'body' : name) + 'Vertex', buffers }, fragment: { module, entryPoint: (name === 'face' && look.plain ? 'smooth' : name) + 'Fragment', targets: [name === 'lash' ? { format, blend: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } } : { format }].map((t) => (table ? { ...t, ...table.targets[0] } : t)).concat(table ? table.targets.slice(1) : []) }, multisample: { count: SAMPLES }, depthStencil: { format: 'depth32float', depthWriteEnabled: name !== 'lash', depthCompare: 'greater' } })
  let castCode = null; const cast = (name, buffers) => device.createRenderPipelineAsync({ label: 'Ana · shadow of ' + name, layout: layoutOf(light.shadowLayout, G.cast), vertex: { module: castCode, entryPoint: 'cast' + name, buffers }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
  const drawn = (face, body, table) => [Promise.all(['cloth', 'skin', 'watch'].map((name) => pipe(body, name, G.body, layoutBody, table))), pipe(face, 'face', G.face, layoutFace, table), pipe(face, 'eye', G.face, [three(0)], table), pipe(face, 'hard', G.face, [at(36, [[0, 'float32x3', 0], [1, 'float32x3', 12], [2, 'float32x3', 24]])], table), pipe(face, 'lash', G.face, [{ ...at(36, [[0, 'float32x3', 0], [1, 'float32x3', 12], [2, 'float32x3', 24]]), stepMode: 'instance' }], table)]
  const hairOwn = hairPipes(device, who.name, { format, depth: 'depth32float', samples: SAMPLES, compare: 'greater' })
  const shot = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V | S, buffer: {} }] }), shotGroup = device.createBindGroup({ layout: shot, entries: [{ binding: 0, resource: { buffer: light.frame } }] })
  const pipes = Promise.all([hairOwn.tintWith({ wgsl: STRANDS, layout: shot }), hairOwn.tintWith() /* with and without the tone of the start look */, hairShadow && hairOwn.dark, (async () => {
    const [faceCode, bodyCode, shadowCode] = await Promise.all([code('Ana · face', faceWGSL(light.wgsl, shape)), code('Ana · body', bodyWGSL(light.wgsl, DYE[who.name], shape.tone, undefined, !look.plain, palm)), code('Ana · shadow', castWGSL(light.shadowWgsl))])
    castCode = shadowCode; return Promise.all([...drawn(faceCode, bodyCode), cast('Body', layoutBody), cast('Face', layoutFace)])
  })()])
  // ---------- pictures, each in a task of its own, while the worker makes the hair
  const image = (t) => t.image, { colour, scatter } = optics(), half = DataUtils.toHalfFloat, maps = [], byLayer = mesh.material.map((m, k) => [a.lists[k][0], m.map]); for (const [l, m] of byLayer) if (l >= 0) maps[l % 8] = image(m)
  const layers = Array.from({ length: Math.max(1, maps.length) }, (_, i) => maps[i] ?? maps.find(Boolean))
  const wrap = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 4 }), edge = device.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 4 })
  const shared = [[2, wrap], [3, edge], [4, bytes(device, micro(), 'Ana · pores')], [5, table(device, colour, half, 'Ana · colours of skin')], [6, table(device, scatter, half, 'Ana · light under the skin')]], forFace = [...shared], forBody = [...shared]
  for (const [slot, map, label] of [[7, head.skin.material.map, 'face'], [8, val('lines'), 'lines'], [9, val('own'), 'marks'], [10, val('zones'), 'zones']]) { await pause(); forFace.push([slot, pictures(device, [image(map)], { label: 'Ana · ' + label })]) }
  await pause(); forBody.push([7, pictures(device, layers, { srgb: true, size: [1024, 1024], array: true, label: 'Ana · clothes' })])
  const made = await aside; await pause()
  const hair = new GpuHair(device, who, face, field, { format, depth: 'depth32float', samples: SAMPLES, level, compare: 'greater', made, own: hairOwn }); hair.motion.floor = 0 // the floor of her room
  let ready = false; const stop = () => (ready = true); pipes.then(stop, stop); const warm = warmUp(hair.motion, hair.volume, { stop: () => ready }); await pause()
  forFace.push([11, hair.light3.createView()]); G.face.group = fill(G.face.layout, forFace); G.body.group = fill(G.body.layout, forBody, true)
  const dup = face.common.a.dup, still = new Float32Array(12 * all)
  for (let i = 0; i < all; i++) still.set([g.uv.getX(i), g.uv.getY(i), ...[0, 1, 2, 3].map((k) => g.kind.array[4 * i + k]), ...[0, 1, 2, 3].map((k) => g.soft.array[4 * i + k]), g.bend.array[i], hair.g.share[i < face.n ? i : dup[i - face.n]]], 12 * i)
  const faceStill = asset('Ana · face points', still, U.VERTEX | U.STORAGE), tri = head.skin.geometry.index.array, faceIndex = asset('Ana · face triangles', even(tri), U.INDEX)
  const ball = head.eyes[0].geometry, eyeAt = asset('Ana · eyes', ball.attributes.position.array, U.VERTEX), eyeIndex = asset('Ana · eye triangles', even(ball.index.array), U.INDEX)
  const h = head.hard.geometry, hn = h.attributes.position.count, hard = new Float32Array(9 * hn)
  for (let i = 0; i < hn; i++) ['position', 'normal', 'hard'].forEach((k, j) => hard.set(h.attributes[k].array.subarray(3 * i, 3 * i + 3), 9 * i + 3 * j))
  const hardAt = asset('Ana · teeth', hard, U.VERTEX), kindOf = h.attributes.hard.array, corners = Array.from({ length: h.index.count / 3 }, (_, t) => Array.from(h.index.array.subarray(3 * t, 3 * t + 3))), toothFirst = [...corners.filter((t) => kindOf[3 * t[0]] < 0.5), ...corners.filter((t) => kindOf[3 * t[0]] >= 0.5)], toothCount = 3 * corners.filter((t) => kindOf[3 * t[0]] < 0.5).length
  const hardIndex = asset('Ana · teeth triangles', even(h.index.array.constructor.from(toothFirst.flat())), U.INDEX)
  const lashes = head.lash.userData.bows, lashCount = lashes.length / 9, lashAt = asset('Ana · lashes', lashes, U.VERTEX)
  const wide = (t) => (t.BYTES_PER_ELEMENT === 2 ? 'uint16' : 'uint32')
  if (hairShadow) await hair.castWith()
  // The clothes of the other file. solid: nothing can be seen through the shirt, so what lies well under its loose edge is left out.
  const outfitParts = (solid, groups) => groups.filter(([g, under]) => outfit.on[g] && !(under && solid && outfit.on[0]))
  const drawOutfit = (pass, solid, { index, groups } = outfit) => { pass.setVertexBuffer(0, outfit.body); pass.setVertexBuffer(1, outfit.shapes); pass.setIndexBuffer(index, 'uint16'); for (const [, , start, count, front = count] of outfitParts(solid, groups)) for (const [from, n] of facing ? [[0, front], [front, count - front]] : [[front, count - front], [0, front]]) if (n) pass.drawIndexed(n, 1, start + from, 0, 15) }
  const forShadow = ({ index, groups }) => ({ index: asset('Ana · triangles of the shadow of the other clothes', even(index), U.INDEX), groups })
  let facing = true // the camera looks at the front of her chest
  const ownParts = (solid) => (own.under.length && !solid ? [...own.parts, ...own.under] : own.parts)
  const drawBody = (pass, pipes, list) => { let kind = -1; for (const p of list) { if (p.kind !== kind) pass.setPipeline(pipes[(kind = p.kind)]); pass.drawIndexed(p.count, 1, p.start, 0, p.layer) } }
  const castHair = (pass) => { if (!hairShadow) return; hair.cast(pass, { head: H.elements, ...light.map }); pass.setBindGroup(0, light.shadowBindGroup) }
  const [strandsLight, strandsPlain, , [bodyPipes, facePipe, eyePipe, hardPipe, lashPipe, bodyCast, faceCast]] = await pipes; await warm
  // ---------- each picture
  const P = new Float32Array(PERSON.reduce((s, [, n]) => s + 4 * n, 0)), O = {}; { let o = 0; for (const [k, n] of PERSON) { O[k] = o; o += 4 * n } }
  const rows = (o, m, k = 1) => { const e = m.elements; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) P[o + 4 * r + c] = e[4 * c + r] * k }
  const upload = (b, d) => device.queue.writeBuffer(b, 0, d), out = new Float32Array(OWN * 12), elbows = new Float32Array(12 * (BELT + 1 - OWN)), H = new Matrix4(), C = new Matrix4(), size = who.len
  const link = (m, links, b) => { const o = 12 * b, r = rest[b], v = (k) => links[o + k] - links[o + 3 + 3 * k] * r[0] - links[o + 4 + 3 * k] * r[1] - links[o + 5 + 3 * k] * r[2]; return m.set(links[o + 3], links[o + 4], links[o + 5], v(0), links[o + 6], links[o + 7], links[o + 8], v(1), links[o + 9], links[o + 10], links[o + 11], v(2), 0, 0, 0, 1) }
  let bandIndex = null
  const triangles = parts.reduce((s, p) => s + p.count / 3, 0) + tri.length / 3 + 2 * ball.index.count / 3 + h.index.count / 3 + 8 * lashCount
  let links = null, fingers, drawnLash = null, dirty = true
  // The eyes move all the time; the skin of the face is made and sent again only when it moved.
  const drawHead = head.draw, skinMoved = skinWatch(face), send = [[1e-5, 3], [1e-3, 3], [1e-3, 2]].map(([least, wide], i) => { const [data, buffer] = moving[i], find = changedPoints(data, wide, least); return () => find((from, count) => device.queue.writeBuffer(buffer, 4 * from, data, from, count)) })
  head.draw = () => head.turnEyes()
  // The strands move with each step of the body, not with each picture, so that a slow picture does not throw them.
  const comb = { moved: false, count: 0 }
  head.comb = (dt) => { late += dt; link(H, links, 16); link(C, links, 1); if (person2.shows.hair && !hair.motion.still && hair.motion.step(Math.min(0.1, dt), H.elements, C.elements, a.wind, person2.calm ? 1 : 0)) comb.moved = true }
  let painted = null
  const forms = {}
  // With her body skin, the edges of the head mesh and of the hand meshes lie on it (body-joins.js). Dressed nothing of this runs.
  let joins = null, joined = false, faceBack = null, bodyBack = null
  const join = () => {
    const near = painted.skin.near, f = new Float32Array(packed)
    const wristOn = () => onBody(f, a.n, wristShare, near, { stride: WORDS, keep: (i) => a.part?.[i] === 1 && Math.abs(a.pos[3 * i + 2]) > 0.17 && a.pos[3 * i + 1] < 0.99 })
    if (!joins) {
      const neck = []; for (let i = 0; i < face.n; i++) { const p = [0, 1, 2].map((c) => 1000 * face.pos[3 * i + c]), h = overNeck(p); if (still[12 * i + 2] < 0.5 && h > -20 && h < 80) neck.push([...p, still[12 * i + 3]]) }
      ofMesh = ((p) => { let s = 0, w = 0; for (const q of neck) { const k = 1 / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 + 4) ** 2; s += k * q[3]; w += k } return s / w })
      joins = { face: onBody(face.pos, all, neckShare, near, { keep: (i) => still[12 * i + 2] < 0.5 }), body: wristOn() }
    } else joins.body ??= wristOn()
    return f
  }
  // The corners of the body at the neck move by the same shares as the head that is drawn: those of the mesh, or the one function of the head from distance functions.
  const eyeLine = 500 * (L.at[1] + R.at[1]), ofField = (p) => chestShare(p[1] - eyeLine); let ofMesh = null, moves = null
  const moveNeck = () => { const share = person2.skinForm ? ofField : ofMesh; if (share !== moves) { moves = share; painted.skin.withHead(share) } }
  const joinFace = (on) => { faceBack?.(); faceBack = on ? (join(), putOn(joins.face, face.pos, face.nor)) : null; dirty = true }
  const joinBody = (on) => { const f = on ? join() : new Float32Array(packed); bodyBack?.(); bodyBack = on ? putOn(joins.body, f, f, { stride: WORDS, turn: 3 }) : null; device.queue.writeBuffer(body, 0, packed) }
  const weave = async (table = null) => { const { weaveWGSL } = await import('./outfit-wgsl.js'), m = await code('Ana · clothes of the other file', bodyWGSL(light.wgsl, DYE[who.name], shape.tone, table?.wgsl, !look.plain) + weaveWGSL); return pipe(m, 'weave', G.weave, layoutWeave, table) }
  let toned = false, soft = null
  /** Ties the points of the clothes to the soft body: 12 bytes at the end of each vertex. data: vertices as in pack(). */
  const tie = async (data, count, of) => { const { node, share } = await soft.bind(count, (i) => of.pos.subarray(3 * i, 3 * i + 3), of.arm, pause), u = new Uint8Array(data), n = new Uint8Array(node.buffer); for (let i = 0; i < count; i++) { u.set(n.subarray(8 * i, 8 * i + 8), STRIDE * i + 84); u.set(share.subarray(4 * i, 4 * i + 4), STRIDE * i + 92) } }
  let outfitData = null, other = null // the outfit whose points still need their ties, and the outfit with its places after the fit
  const tieOutfit = async () => { const { data, o } = outfitData; outfitData = null; await tie(data, o.n, { pos: o.pos, arm: armOf(o) }); device.queue.writeBuffer(other.body, 0, data) }
  const sendBody = () => { handsBound = null; pack(); bodyBack = null; if (joins) joins.body = null; if (joined) { joined = false; joinBody(false) } else device.queue.writeBuffer(body, 0, packed) }
  /** The clothes go to her present body. The body of the start needs no work: its ways came from the file. */
  let fittedTo = starts.length ? startShapes() : null
  const refit = () => {
    const now = presentShapes(); if (!soft || now === fittedTo) return
    fittedTo = now
    for (const g of [fitted, other]) if (g) follow(g, soft.way((g.bound ??= soft.cloth(g.o.n, g.first, armOf(g.o), g.o))))
    if (other?.data) { const f = new Float32Array(other.data); for (let i = 0; i < other.o.n; i++) for (let c = 0; c < 3; c++) f[WORDS * i + c] = other.o.pos[3 * i + c]; device.queue.writeBuffer(other.body, 0, other.data) }
    sendBody(); if (outfit) person2.dress({}).catch((e) => console.warn(e)); dirty = true; person2.onFit?.()
  }
  const person2 = {
    /** The soft body (soft-body.js): from now on clothes, skin and underwear go with its swing. */
    async soften(volume) { soft = volume; await tie(packed, a.n, { pos: fitted.first, arm: armOf(a) }); if (outfitData) await tieOutfit(); sendBody(); refit(); volume.changed = refit; for (const f of Object.values(forms)) { const s = await f; await s?.bound?.(volume) } volume.gpu.copy(bones, 16 * SWAY); volume.gpu.again() },
    get wearing() { return wearing },
    /** Told when the clothes went to another body: a still picture is then old. */
    onFit: null,
    /** The shirt has a cut plane: then what is under it is drawn. */
    shirtCut: false,
    /** What she wears: { shirt, trousers, shoes }, names of WARDROBE (wardrobe.js). The picture changes when all of it is there. */
    async dress(choice) {
      const next = { ...wearing, ...choice }, on = ['shirt', 'trousers', 'shoes'].map((k) => next[k] !== PLAIN[k]), mine = ++asked
      const lie = (v) => { if (field.chest && v && field.chest.v !== v) { field.chest.v = v; hair.motion.awake = 1.2 } } // the hair lies on the collar that she wears
      if (!on.some(Boolean)) { lie(plainChest); outfit = null; if (tuck.size) { tuck = new Map(); pack(); device.queue.writeBuffer(body, 0, packed) } own = { index: bodyIndex, parts, under: [] }; wearing = next; return }
      const { MARGIN, TUCK, collarIn, drives, limbs, loadOutfit, ofArm, oneLayer, shapes, tailAt, tucked, vertices } = await import('./outfit.js'), { drawPieces, plan } = await import('./outfit-picture.js'), o = await loadOutfit(), layout = plan(o, phone ? 1.2 : 0.9)
      if (!G.weave) { const { pieces, threads } = await drawPieces(device, o, layout); const soft = device.createSampler({ label: 'Ana · linen and denim', addressModeU: 'repeat', addressModeV: 'repeat', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' }); G.weave = group([[2, soft], [3, soft], ...forBody.slice(2), [12, pieces], [13, threads]], true) }
      if (!other) { other = { o, first: o.pos.slice(), way: null, bound: null, data: null, body: null }; if (starts[1]?.length === o.pos.length) follow(other, starts[1]); if (soft && fittedTo !== startShapes()) follow(other, soft.way((other.bound = soft.cloth(o.n, other.first, armOf(o), o)))) }
      if (!other.data) { other.data = vertices(o, WORDS, (b) => (b < OWN ? b : b - OWN + ELBOW), layout); outfitData = { o, data: other.data }; other.body = asset('Ana · clothes of the other file', other.data, U.VERTEX) }
      forms.outfit ??= { body: other.body, shapes: asset('Ana · shapes of the other clothes', shapes(o), U.VERTEX), drives, limbs, cast: await cast('Weave', layoutWeave), index: asset('Ana · triangles of the other clothes', even(o.index), U.INDEX), groups: o.groups, dark: forShadow(oneLayer(o)), meet: o.meet, hem: hemSwing(rest, o.meet), pipe: await weave() }
      if (soft && outfitData) await tieOutfit()
      if (painted && !painted.weave) await painted.other()
      if (mine !== asked) return
      lie(on[0] ? (forms.outfit.chest ??= field.chest && collarIn({ ...field.chest, v: plainChest }, o)) : plainChest)
      // The present garments that stay. The belt goes with the present shirt and the present trousers only.
      const gone = new Set([...(on[0] ? [2, 4] : []), ...(on[1] ? [3, 4] : []), ...(on[2] ? [5] : [])]), high = (i, y) => a.pos[3 * i + 1] > y, lists = { parts: [], under: [] }, tri = []
      for (const under of [false, true]) for (const p of parts) {
        const start = tri.length
        for (let j = p.start; j < p.start + p.count; j += 3) {
          const t = bodyTri.slice(j, j + 3), k = p.kind === 2 ? 0 : a.part[t[0]]; if (gone.has(k)) continue
          if (on[1] && k === 2 && t.every((i) => !high(i, TUCK) && !ofArm(a, i))) continue // tucked into the jeans
          if ((on[0] && k === 3 && t.every((i) => high(i, tailAt(o.tail, a.pos[3 * i], a.pos[3 * i + 2]) + MARGIN))) === under) tri.push(...t)
        }
        if (tri.length > start) lists[under ? 'under' : 'parts'].push({ ...p, start, count: tri.length - start })
      }
      const under = new Map(on[1] && !on[0] ? tucked(a, tri.filter((_, j) => { const t = tri.slice(j - (j % 3), j - (j % 3) + 3); return a.part[t[0]] === 2 && !t.some((i) => ofArm(a, i)) }), o) : []); if (under.size || tuck.size) { tuck = under; pack(); device.queue.writeBuffer(body, 0, packed) }
      own.index !== bodyIndex && own.index.destroy(); own = { index: asset('Ana · body triangles with the other clothes', Uint32Array.from(tri), U.INDEX), ...lists }; outfit = Object.assign(forms.outfit, { on }); wearing = next
    },
    /** Another body of the same person: rest joints of its solver; real: with the real hands (body 3). Colours and triangles stay. */
    async wear(joints, real = false) {
      const same = real === !!a.real && joints.length === rest.length && joints.every((r, b) => r.every((v, k) => Math.abs(v - rest[b][k]) < 1e-6)), next = same ? null : await clothesArrays(who, joints, real)
      if (next) { if (next.n !== a.n) throw Error('Another number of points'); for (const k of ['pos', 'nor', 'wt', 'bone', 'flesh']) a[k].set(next[k]); fitted.first = next.pos.slice(); fitted.bound = null; if (starts.length) follow(fitted, startWay(real)); a.meet = next.meet; a.real = real; if (outfit) outfit.hem = hemSwing(joints, outfit.meet); joins = bodyBack = null; joined = false; rest = joints; const now = worn(); if (now.count === extra.count) extra = now; pack(); device.queue.writeBuffer(body, 0, packed) }
      handsBound = null; response.step(null,0)
      rest = person2.rest = joints
      if (next && starts.length && fittedTo !== startShapes()) { fittedTo = null; refit() } // the design again, on the clothes of the other hands
    },
    live, head, face, hair, bones, mesh, rest, triangles, shows: { clothes: 1, hands: 1, head: 1, hair: 1, field: 0 }, matrices: out,
    /** The face for another way to draw it (characters/skin-shell.js): buffers of place, normal and fold, fixed values, bind group and shader. */
    surface: { values: person, uniform: person, shape, textures: forFace, moving: moving.map(([, b]) => b), still: faceStill, group: G.face, wgsl: (out) => faceWGSL(light.wgsl, shape, out), fragment: look.plain ? 'smoothFragment' : 'faceFragment', dup, points: face.n, get jaw() { return val('jaw') }, head: { get rows() { return H.elements }, size }, get chest() { return val('chest').elements } },
    /** Another form of the skin of head and neck in place of the mesh: { update(cmd), render(pass, painted) } (analytic-head.js). */
    skinForm: null,
    /** Before the passes: the corners of the stored forms of her body. */
    placeSuit(cmd, table = null, size = null) { if (person2.body || person2.fat || person2.shade === 'skin') painted.skin?.place(cmd); if (person2.linen) painted.underwear?.place(cmd); if (person2.body || person2.fat) painted.skin?.find(cmd, person2.body && person2.wholeSkin ? table : null, size); if (person2.linen) painted.underwear?.find(cmd, person2.wholeLinen ? table : null, size) },
    /** True while nothing is cut from the skin, or from the underwear: then its material is worked out once for each picture point, also where it is partly clear. */
    wholeSkin: false, wholeLinen: false, wholeFat: false,
    /** Load a stored form of her body when a picture first needs it: kind of KINDS in suit-body.js. */
    async bodyForm(kind, table) { if (kind === 'fat') { await this.bodyForm('skin', table); return painted.skin.fat() } painted[kind] = await (forms[kind] ??= createSuitBody({ device, light, make }, table, { skin: skinFile, underwear: underwearFile }[kind], kind, shape.tone, kind === 'skin' ? feetFile : null).then(async (s) => { if (soft) await s.bound(soft); return s }).catch((e) => { forms[kind] = null; throw e })) },
    /** The live toes, after bodyForm('skin'). */
    editFeet: (changed) => painted.skin.editFeet(changed),
    /** A line of the world at her bare feet (feet.js), or null while no bare foot is in the picture. */
    feetRays: (a, b) => (person2.body?.feet ? painted.skin?.feetRays(a, b) ?? null : null),
    /** Where her skin, fat and underwear fill the place of clothes that are away: { top, legs, feet }, or null (suit-body.js). */
    body: null, fat: null, linen: null,
    /** The form that gives the shadow of the whole body when a part of what she wears is away: 'skin' or null. */
    shade: null,
    /** The body moved. state: 12 numbers for each link. b: signals of body.js. */
    move(dt, state, b, hands, sample) {
      links = state; fingers = hands
      values = response.step(sample, dt, person2.calm)
      live.live(dt, state, b)
    },
    /** Before the passes. frame: { eye, rt, up, fw, f } and the size of the target. air: breaths above the end of a breath out (breathing.js). */
    update({ eye, rt, up, fw, f: lens }, width, height, air = 0) {
      { const at = []; for (let b = 0; b < links.length / 12; b++) for (let k = 0; k < 3; k++) at.push(links[12 * b + k] * size); const box = boxOf(at, REACH * size, { eye, rt, up, fw, f: lens }, width, height); for (const kind of ['skin', 'underwear']) if (painted?.[kind]) painted[kind].box = box }
      const M = beltBone(matrices(links, rest, fingers, a.real)); if (hem) P.set(hem.step(late, M, person2.calm), O.hem); if (outfit) { const v = outfit.hem.step(late, M, person2.calm); if (outfit.on[0]) P.set(v.subarray(0, 4), O.hem); if (outfit.on[1]) P.set(v.subarray(4), O.hem + 4); P.set(outfit.drives(M), O.arms); P.set(outfit.limbs(M, size), O.limbs) } late = 0; for (let i = 0; i < out.length; i++) out[i] = M[i] * size; upload(bones, out); if (painted?.skin) person2.skinForm?.join(painted.skin.field); painted?.skin?.update(out, person2.body ?? person2.fat, eye, person2.shade === 'skin', air, lens); painted?.underwear?.update(out, person2.linen, eye, false, air, lens); for (let i = 0; i < elbows.length; i++) elbows[i] = M[12 * OWN + i] * size; device.queue.writeBuffer(bones, 48 * ELBOW, elbows)
      const whole = !!(person2.body?.top || person2.fat?.top) && !!painted?.skin
      if (skinMoved()) { faceBack?.(); faceBack = null; drawHead(); if (whole) joinFace(true); dirty = true }
      if (whole !== joined) { joined = whole; joinFace(whole); joinBody(whole) }
      if (whole) moveNeck()
      moveHands()
      if (dirty) { dirty = false; for (const go of send) go(); hair.skin(face.pos); const key = head.lash.userData.key; if (key !== drawnLash) { drawnLash = key; upload(lashAt, lashes) } }
      link(H, links, 16); link(C, links, 1); { const m = C.elements; facing = fw[0] * m[0] + fw[1] * m[1] + fw[2] * m[2] < 0 } rows(O.head, H, size); rows(O.chest, val('chest')); rows(O.jaw, val('jaw')); val('wob').forEach((v, i) => v.toArray(P, O.wob + 4 * i))
      val('base').toArray(P, O.base); val('show').toArray(P, O.show); P.set([...look.hairs, 0], O.hairs); P.set([...look.lips, person2.shows.bald ? -1 : person2.shows.hair], O.lips); P.set(['age', 'wet', 'flush', 'tired', 'pale', 'pupil', 'sore', 'gape', 'cold', 'sweat', 'dry', 'uPore'].map(val), O.a)
      P.set([val('self').x, val('self').y, val('uFuzz'), val('live'), val('uEye').x, val('uEye').y, size, ANA_BODY.joints.wrist[1] - 1000 * rest[4][1] * size], O.d); P.set(hair.fixed.volumeLo, O.volumeLo); P.set(hair.fixed.volumeSize, O.volumeSize); P.set([...look.iris, look.ring], O.iris)
      head.eyes.forEach((m, i) => { const o = O.eyes + 20 * i, t = m.userData.turned.value.elements, { x, y } = m.userData.edge.value; P.set([...face.eyes[i].at, face.eyes[i].r], o); for (let r = 0; r < 3; r++) P.set([t[r], t[3 + r], t[6 + r]], o + 4 + 4 * r); P.set([x, y, m.userData.inner.value], o + 16) })
      P[O.whole] = person2.body?.top ? 1 : 0; P[O.whole + 1] = air; P.fill(1, O.means, O.means + 32); for (const p of parts) if (p.mean && p.layer < 8) p.mean.toArray(P, O.means + 4 * p.layer); upload(person, P)
      // The camera is at the origin, so that small numbers stay exact. The size of the person is in the view.
      const e = [rt, up, fw.map((v) => -v)], view = new Float32Array(16); for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) view[4 * c + r] = e[r][c] * size; view[12 + r] = -(e[r][0] * eye[0] + e[r][1] * eye[1] + e[r][2] * eye[2]) } view[15] = 1
      const proj = new Float32Array(16); proj[0] = height / width / lens; proj[5] = 1 / lens; proj[14] = 0.018; proj[11] = -1
      if (comb.moved) { comb.moved = false; hair.put(hair.motion.out); if (++comb.count % 12 === 0) hair.volume.fill(hair.motion.out) }
      hair.update(0, { head: H.elements, chest: C.elements }, { view, proj, height, light: lights, wind: a.wind, calm: person2.calm ? 1 : 0 })
    },
    /** In the shadow pass of light.js. */
    shadow(pass) {
      const { clothes, hands, head: on } = person2.shows, seen = clothes > 0.5 ? ownParts(true) : hands ? handParts : []; pass.setBindGroup(1, G.cast.group)
      if (seen.length) { pass.setPipeline(bodyCast); pass.setVertexBuffer(0, body); pass.setIndexBuffer(seen === handParts ? handIndex : own.index, 'uint32'); for (const p of seen) pass.drawIndexed(p.count, 1, p.start); if (outfit && seen !== handParts) { pass.setPipeline(outfit.cast); drawOutfit(pass, true, outfit.dark) } }
      if (on) { pass.setPipeline(faceCast); faceBuffers(pass); pass.drawIndexed(tri.length) }
      if (on && person2.shows.hair) castHair(pass)
    },
    /** Pipelines that write light and the layer number. table: { wgsl, layout, targets, hair } (look.js). */
    async paintWith(table) {
      const [f, b] = await Promise.all([code('Ana · face, layers', faceWGSL(light.wgsl, shape, table.wgsl)), code('Ana · body, layers', bodyWGSL(light.wgsl, DYE[who.name], shape.tone, table.wgsl, !look.plain, palm))])
      const c = await code('Ana · shadow, layers', castLayersWGSL(light.shadowWgsl)), dark = (vertex, fragment, buffers) => device.createRenderPipelineAsync({ label: 'Ana · shadow, layers', layout: device.createPipelineLayout({ bindGroupLayouts: [light.shadowLayout, G.body.layout, table.layout] }), vertex: { module: c, entryPoint: vertex, buffers }, fragment: { module: c, entryPoint: fragment, targets: [] }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } })
      painted = { pipes: await Promise.all(drawn(f, b, table)), hair: await hair.paintWith(table.hair), dark: await dark('castBody', 'dark', layoutBody), darkFace: await dark('castFace', 'darkFace', layoutFace), table }; painted.other = async () => { const [w, d] = await Promise.all([weave(table), dark('castWeave', 'dark', layoutWeave)]); Object.assign(painted, { weave: w, darkWeave: d }) }; if (outfit) await painted.other()
    },
    /** The shadow of the layers that are there. */
    shadowLayered(pass, on, table) {
      if (person2.shade) painted[person2.shade]?.shadow(pass, table)
      pass.setBindGroup(0, light.shadowBindGroup); pass.setBindGroup(1, G.body.group); pass.setBindGroup(2, table); const solid = on.shirt >= 1 && !person2.shirtCut; pass.setPipeline(painted.dark); pass.setVertexBuffer(0, body); pass.setIndexBuffer(own.index, 'uint32'); for (const p of ownParts(solid)) pass.drawIndexed(p.count, 1, p.start, 0, p.layer)
      if (outfit) { pass.setPipeline(painted.darkWeave); drawOutfit(pass, solid) }
      if (on.skin || on.fat) { pass.setPipeline(painted.darkFace); faceBuffers(pass); pass.drawIndexed(tri.length) }
      if (on.hair >= 0.5) castHair(pass)
    },
    /** on: clear value of each layer. */
    renderLayered(pass, on, table, field = null) {
      const [bodyPipes, facePipe, eyePipe, hardPipe, lashPipe] = painted.pipes, worn = on.shirt || on.trousers || on.shoes || on.belt || on.jewellery || on.skin
      pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, G.body.group); pass.setBindGroup(2, table); pass.setVertexBuffer(0, body)
      const solid = on.shirt >= 1 && !person2.shirtCut; if (worn) { pass.setIndexBuffer(own.index, 'uint32'); drawBody(pass, bodyPipes, ownParts(solid)) }
      const tissue = !on.skin && on.fat // the muscles of the face are bodies of their own (face-muscles.js)
      if (on.fat && !worn) { pass.setIndexBuffer(surfaceIndex, 'uint32'); drawBody(pass, bodyPipes, surfaceParts) }
      if (outfit && (on.shirt || on.trousers || on.shoes)) { pass.setPipeline(painted.weave); pass.setBindGroup(1, G.weave.group); drawOutfit(pass, solid) }
      pass.setBindGroup(1, G.face.group)
      if (person2.body || person2.fat || person2.linen) { if (person2.body) painted.skin?.render(pass, table); if (person2.fat) painted.skin?.renderFat(pass, table, person2.wholeFat); if (person2.linen) painted.underwear?.render(pass, table); pass.setBindGroup(0, light.bindGroup); pass.setBindGroup(1, G.face.group); pass.setBindGroup(2, table) }
      if ((on.skin || tissue || on.mouth || on.bones) && field) { field.renderLayered(pass, { skin: field.shows.skin && (on.skin || tissue || on.mouth), skull: field.shows.skull && on.bones, neck: field.shows.neck && on.bones, ghost: on.ghost }, table); pass.setBindGroup(1, G.face.group); pass.setBindGroup(2, table) }
      if ((on.skin || on.mouth) && !field && person2.skinForm) { person2.skinForm.render(pass, table); pass.setBindGroup(1, G.face.group); pass.setBindGroup(2, table) }
      else if (on.skin || tissue || on.mouth) drawFace(pass, facePipe, field)
      if (on.eyes) { pass.setPipeline(eyePipe); pass.setVertexBuffer(0, eyeAt); pass.setIndexBuffer(eyeIndex, wide(ball.index.array)); pass.drawIndexed(ball.index.count, 2) }
      // The teeth belong to the mouth and to the bones; gums and tongue only to the mouth.
      if (on.mouth || (on.bones && field)) { pass.setPipeline(hardPipe); pass.setVertexBuffer(0, hardAt); pass.setIndexBuffer(hardIndex, wide(h.index.array)); if (on.bones && field && on.skin < 1) pass.drawIndexed(toothCount, 1, 0, 0, 1); else if (on.mouth) pass.drawIndexed(toothCount); if (on.mouth) pass.drawIndexed(h.index.count - toothCount, 1, toothCount) }
      if (on.facehair) { pass.setPipeline(lashPipe); pass.setVertexBuffer(0, lashAt); pass.draw(24, lashCount) }
      if (on.hair || on.facehair) { pass.setBindGroup(1, table); hair.draw(pass, painted.hair) }
    },
    /** field: the head as a distance field (head-field.js) in place of the mesh of the face. It comes before the lashes and the hair, which are drawn over it. */
    render(pass, field = null, start = false) {
      toned = start
      const { clothes, hands, head: on, hair: strands } = person2.shows, seen = clothes > 0.5 ? ownParts(true) : hands ? handParts : []; pass.setBindGroup(0, light.bindGroup)
      if (seen.length) { pass.setBindGroup(1, G.body.group); pass.setVertexBuffer(0, body); pass.setIndexBuffer(seen === handParts ? handIndex : own.index, 'uint32'); drawBody(pass, bodyPipes, seen); if (outfit && seen !== handParts) { pass.setPipeline(outfit.pipe); pass.setBindGroup(1, G.weave.group); drawOutfit(pass, true) } }
      if (field) field.render(pass)
      if (on) {
        if (!field && person2.skinForm) person2.skinForm.render(pass)
        pass.setBindGroup(1, G.face.group); if (field || !person2.skinForm) drawFace(pass, facePipe, field)
        pass.setPipeline(eyePipe); pass.setVertexBuffer(0, eyeAt); pass.setIndexBuffer(eyeIndex, wide(ball.index.array)); pass.drawIndexed(ball.index.count, 2)
        pass.setPipeline(hardPipe); pass.setVertexBuffer(0, hardAt); pass.setIndexBuffer(hardIndex, wide(h.index.array)); pass.drawIndexed(h.index.count)
        pass.setPipeline(lashPipe); pass.setVertexBuffer(0, lashAt); pass.draw(24, lashCount)
        if (strands && start) { pass.setBindGroup(1, shotGroup); hair.draw(pass, strandsLight) } else if (strands) hair.draw(pass, strandsPlain)
      }
    },
    /** The single hairs that leave the outline: they have no depth, so this comes after the place behind her. table: of the layered picture; null: the usual picture, with the tone of its render(). */
    renderLoose(pass, table = null) {
      if (table || toned) pass.setBindGroup(1, table ?? shotGroup); hair.drawLoose(pass, table ? painted.hair : toned ? strandsLight : strandsPlain)
    },
    /** Largest and mean distance in mm between the points of the GPU and those of figure.js on the CPU, for the present posture. */
    async measure() {
      const module = device.createShaderModule({ code: bonesWGSL(0, 0) + `@group(0) @binding(1) var<storage,read> v:array<f32>; @group(0) @binding(2) var<storage,read> w:array<u32>; @group(0) @binding(3) var<storage,read_write> o:array<vec4f>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){ let i=id.x; if(i>=arrayLength(&o)){return;} let k=${WORDS}u*i; let b=(vec4u(w[k+18u])>>vec4u(0u,8u,16u,24u))&vec4u(255u); let c=(vec4u(w[k+19u])>>vec4u(0u,8u,16u,24u))&vec4u(255u);
 o[i]=vec4f(moved(blend(b,c,vec4f(v[k+12u],v[k+13u],v[k+14u],v[k+15u]),vec2f(v[k+16u],v[k+17u])),vec4f(v[k],v[k+1u],v[k+2u],1.)),0.); }` })
      const pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } }), bytes = 16 * a.n, target = make('Ana · check', bytes, U.STORAGE | U.COPY_SRC), read = make('Ana · read', bytes, U.MAP_READ)
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass(); pass.setPipeline(pipeline); pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [bones, body, body, target].map((buffer, binding) => ({ binding, resource: { buffer } })) })); pass.dispatchWorkgroups(Math.ceil(a.n / 64)); pass.end(); cmd.copyBufferToBuffer(target, 0, read, 0, bytes); device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ); const got = new Float32Array(read.getMappedRange().slice(0)); read.destroy(); target.destroy()
      bend(mesh, links, rest, fingers); const p = mesh.geometry.attributes.position.array; let most = 0, sum = 0; for (let i = 0; i < a.n; i++) { const d = 1000 * Math.hypot(...[0, 1, 2].map((k) => got[4 * i + k] - p[3 * i + k] * size)); most = Math.max(most, d); sum += d } return { points: a.n, most, mean: sum / a.n }
    },
  }
  // With the field, only the thin places of the face are mesh: edges of lids, nostrils and lips, inside of the mouth.
  function drawFace(pass, pipe, field) {
    pass.setPipeline(pipe); faceBuffers(pass); if (!field) return pass.drawIndexed(tri.length)
    if (!field.shows.skin || field.cutting) return // the mesh cannot be cut
    bandIndex ??= asset('Ana · thin places of the face', even(field.band), U.INDEX); pass.setIndexBuffer(bandIndex, wide(field.band)); pass.drawIndexed(field.band.length)
  }
  function faceBuffers(pass) { moving.forEach(([, b], i) => pass.setVertexBuffer(i, b)); pass.setVertexBuffer(3, faceStill); pass.setIndexBuffer(faceIndex, wide(tri)) }
  return person2
}
