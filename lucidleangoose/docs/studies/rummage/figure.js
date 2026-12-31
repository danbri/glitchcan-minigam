// The picture of a person: the existing dressed mesh in the proportions of the solver, and its skin moved by the solved links. The same shape numbers
// as in rummage/src/d3/people.rs, so picture and physics agree. Used by ana.js (one person) and people.html (all twelve).
import * as T from '../../../../trees/vendor/three.module.min.js'
import { sew } from '../faces/shirt.js?v=4'
import { net, normals, sleeves, smooth, wearPieces } from './sleeve.js?v=1'
import { belt, clothes } from './clothes.js?v=2'
import { parts } from './parts.js?v=2'
import { BONES, bend, spread, turn } from './twist.js?v=3'
import { FRAMES, PARTS, frames, hands, mirror, pose, relaxed, swap, two } from '../hands/hand-skin.js?v=7'
import { at as place_ } from '../faces/where.js'
export const NB = 17, FLOOR = .082, CUFF = .056
const [PELVIS, CHEST, UPPER, FORE, PALM, LUPPER, LFORE, RTHIGH, LTHIGH, HEAD] = [0, 1, 2, 3, 4, 8, 9, 10, 13, 16]
export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t

// Proportions in the rest pose: `proportions` in scripts/heath-human.mjs, without the tissue layers.
export function fit(who, x, y, z, arms) {
  const [sh, reach, wide, hip, waist, ribs, leg, arm, cheek, jawW, noseL] = who.shape, up = sh * .001, mid = who.form === 'M' ? .237 : .215
  const chest = step(1.02, 1.33, y), hips = step(.47, .86, y), crown = step(1.405, 1.53, y), belt = step(.765, .982, y) * (1 - step(1.05, 1.29, y)), girth = mix(1, leg, step(.116, .292, y))
  const side = Math.sign(z), face = mix(cheek, jawW, 1 - step(1.51, 1.61, y)), nose = step(.047, .106, x) * (1 - step(.018, .054, Math.abs(z)))
  const width = mix(mix(hip, wide, chest), face, crown), depth = mix(mix(hip, ribs, chest), mix(1, noseL, nose), crown)
  let bx = x * mix(girth, depth, hips), by = y + up * step(.9, 1.345, y), bz = z * mix(1, width, hips)
  bx += x * belt * (waist - hip) * mix(.5, 1.32, step(-.08, .08, x)); bz += z * belt * (waist - hip) * .72 + (z - side * .087) * (girth - 1) * (1 - hips)
  const s = mix(1, arm, step(.8, 1.19, y)), off = (wide - 1) * mid + Math.max(0, waist - wide) * .089
  return [mix(bx, (x + .021) * s - .021, arms), mix(by, 1.346 + up + (y - 1.346) * reach, arms), mix(bz, z + side * off + (z - side * mid) * (s - 1), arms)]
}

/** The new cloth at the top of the back (shirt.js) meets the old shirt in a crease. Make the two parts one smooth surface. */
function back(a) {
  if (!a.sewn) return a; const cloth = i => i < a.sewn || a.yoke(i - a.sewn), tris = [], t = a.shirt; for (let j = 0; j < t.length; j += 3) if (cloth(t[j]) && cloth(t[j + 1]) && cloth(t[j + 2])) tris.push(t[j], t[j + 1], t[j + 2])
  const how = new Float32Array(a.n), N = net(a.pos, tris), axis = i => Math.hypot(a.pos[3 * i] + .005, a.pos[3 * i + 2]); for (let i = 0; i < a.n; i++) { if (!cloth(i)) continue; const x = a.pos[3 * i], y = a.pos[3 * i + 1], l = a.pos[3 * i + 2] < 0; how[i] = a.wt[6 * i] && y < 1.60 ? step(1.29, 1.35, y) * (1 - step(l ? 1.470 : 1.455, l ? 1.488 : 1.475, y)) * (1 - step(l ? .030 : .01, l ? .055 : .035, x)) * step(.072, .086, axis(i)) * (1 - step(l ? .160 : .12, l ? .205 : .155, Math.abs(a.pos[3 * i + 2]))) : 0 }
  const key = i => [0, 1, 2].map(k => Math.round(a.pos[3 * i + k] * 1e4)).join(), seen = new Map(), tied = []; for (const i of tris) if (how[i] > 0) seen.set(key(i), i); for (let i = a.sewn; i < a.n; i++) if (!cloth(i) && seen.has(key(i))) tied.push([i, seen.get(key(i))]) // the collar and the small patches stay on the cloth
  smooth(N, a.pos, 3, how, 30); for (const [i, j] of tied) for (let k = 0; k < 3; k++) a.pos[3 * i + k] = a.pos[3 * j + k]; normals(a, tris, N, i => how[i] > .02); return a }
/** Share of the foot in the lowest part of a trouser leg: the front of the hem lies on the shoe. */
const shoe = p => .4 * step(.17, .10, p[1]) * step(-.02, .06, p[0])

/** Share of the arm for each point, smooth across the shoulder, so that no step shows there when the arm moves. */
function softArms(d, n, indices) {
  const v = new Float32Array(n), pos = new Float32Array(3 * n), how = new Float32Array(n); for (let i = 0; i < n; i++) { const o = 24 * i; v[i] = Math.min(1, (d.getUint8(o + 19) + d.getUint8(o + 20)) / 255); for (let k = 0; k < 3; k++) pos[3 * i + k] = d.getInt16(o + 2 * k, true) / 1e4; how[i] = pos[3 * i + 1] > 1.1 && pos[3 * i + 1] < 1.42 ? 1 : 0 }
  smooth(net(pos, indices), v, 1, how, 10); return v }

/** Points, normals, colours, texture places and bones of a person in the rest pose, in the units of the body. bytes, indices: mesh in the format of picture-house. rest: the joints of the solver. more: the hands (hand-skin.js). real: body 3, with real hands. */
export function shape(who, rest, bytes, indices, more, real = false) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = bytes.byteLength / 24, half = T.DataUtils.fromHalfFloat
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), tint = new Float32Array(n * 3).fill(1), bone = new Uint8Array(n * 6), wt = new Float32Array(n * 6), layer = new Int8Array(n), flesh = new Float32Array(n), c = new T.Color()
  const plain = who.form === 'F' && !who.look, arm = new Float32Array(n), sides = new Int8Array(n), soft = softArms(d, n, indices)
  for (let i = 0, o = 0; i < n; i++, o += 24) {
    const x = d.getInt16(o, true) / 1e4, y = d.getInt16(o + 2, true) / 1e4, z = d.getInt16(o + 4, true) / 1e4, w = d.getInt16(o + 6, true), right = w > 0, kind = Math.abs(w) - 2
    const l = k => d.getUint8(o + 16 + k) / 255, [thigh, shin, foot, upper, fore] = [0, 1, 2, 3, 4].map(l), arms = Math.min(1, upper + fore)
    const p = fit(who, x, y, z, arms), f = i >= more.start ? more.at(i) : null, side = right ? 0 : 1
    if (f) { const { at, k } = wrists(rest, real)[side]; for (let j = 0; j < 3; j++) p[j] = mix(p[j], at[j] + f.s[j] * k - (j === 1 ? FLOOR : 0), f.h) } // the straight hand on the bones
    for (let k = 0; k < 3; k++) { pos[3 * i + k] = p[k]; nor[3 * i + k] = d.getInt8(o + 8 + k) / 127 } pos[3 * i + 1] += FLOOR
    arm[i] = arms; sides[i] = right ? 1 : -1; if (arms > .5 && !plain) { const q = rest[FORE], h = pos[3 * i + 1] - q[1], ax = q[0], az = (right ? 1 : -1) * q[2], dx = pos[3 * i] - ax, dz = pos[3 * i + 2] - az, r = Math.hypot(dx, dz), near = step(-.13, -.09, h) * (1 - step(.03, .07, h)), most = CUFF + (r - CUFF) * .15; if (r > CUFF) { const k = mix(1, most / r, near); pos[3 * i] = ax + dx * k; pos[3 * i + 2] = az + dz * k } } // the rolled cuff of the source mesh has a corner 10 cm from the elbow
    const u = half(d.getUint16(o + 12, true)), v = half(d.getUint16(o + 14, true)); layer[i] = kind >= 16 ? -1 : kind
    // Bare skin: 1 for the hands and the parts that the wardrobe marks as skin, .5 where the picture must decide (the old outfit of Ana: arms and feet).
    flesh[i] = i >= more.start || kind >> 8 === 6 || who.look && kind >= 0 && kind < 16 && y < 1.3 ? 1 : !who.look && kind >= 0 && kind < 16 && (arms > .5 && y < 1.09 || foot > .5) ? .5 : 0
    if (kind >= 16) c.setRGB((u - 1) * 256 / 255, (v - 1) * 256 / 255, ((kind - 16) % 256) / 255, T.SRGBColorSpace).toArray(tint, 3 * i); if (kind >> 8 === 6 && who.skin) for (let k = 0; k < 3; k++) tint[3 * i + k] *= who.skin[k]; if (kind >= 16); else if (kind < 0) tint.set([.024, .036, .075], 3 * i); else { uv[2 * i] = u; uv[2 * i + 1] = v }
    // The mesh has one trunk and one forearm with hand. The new body splits them at the lower back, the neck and the wrist.
    const limb = soft[i], trunk = Math.max(0, 1 - thigh - shin - foot - limb), head = step(1.405, 1.506, y), low = plain ? 1 - .5 * step(.90, 1.0, y) - .5 * step(1.075, 1.18, y) : 1 - step(.93, 1.09, y), wrist = right || real ? 1 - step(rest[PALM][1] - .02, rest[PALM][1] + .035, pos[3 * i + 1]) : 0
    const open = f ? 1 - f.h : 1, digits = f ? f.w.map(([b, v]) => [BONES + side * PARTS + b, v * f.h]) : []
    const leg = right ? RTHIGH : LTHIGH, all = [[PELVIS, trunk * low], [CHEST, trunk * (1 - low) * (1 - head)], [HEAD, trunk * head], [leg, thigh], [leg + 1, shin], [leg + 2, foot], ...bend(side, limb * (1 - wrist), pos[3 * i + 1], rest), [right ? PALM : real ? LPALM : LFORE, limb * wrist]].map(([b, v]) => [b, v * open]).concat(digits).filter(a => a[1] > .002).sort((a, b) => b[1] - a[1]).slice(0, 6)
    const sum = all.reduce((a, b) => a + b[1], 0); all.forEach(([b, v], k) => { bone[6 * i + k] = b; wt[6 * i + k] = v / sum })
  }
  // One list of triangles for each material: -1 plain colours, 0 to 4 a picture, + 8 for hair. A mirrored head has its triangles the wrong way round; turn them.
  const curl = i => who.form === 'M' ? layer[i] === 4 : layer[i] === 0 && uv[2 * i] < .43 && uv[2 * i + 1] > .71875 && pos[3 * i + 1] > 1.35, lists = new Map(), at = (i, k) => pos[3 * i + k]
  for (let j = 0; j < indices.length; j += 3) { let [a, b, c] = indices.subarray(j, j + 3); const l = layer[a] + (who.hair && curl(a) && curl(b) && curl(c) ? 8 : 0), u = [0, 1, 2].map(k => at(b, k) - at(a, k)), v = [0, 1, 2].map(k => at(c, k) - at(a, k)); let side = 0; for (let k = 0; k < 3; k++) { const p = (k + 1) % 3, q = (k + 2) % 3; side += (u[p] * v[q] - u[q] * v[p]) * (nor[3 * a + k] + nor[3 * b + k] + nor[3 * c + k]) }
    if (side < 0) [b, c] = [c, b]; if (!lists.has(l)) lists.set(l, []); lists.get(l).push(a, b, c) }
  const all = { n, pos, nor, uv, tint, bone, wt, flesh, arm, side: sides, lists: [...lists].sort((a, b) => a[0] - b[0]) }; if (!plain) return sew(all, who, more.image)
  const tris = all.lists.flatMap(l => l[1]), cuffs = sleeves(all, [rest[UPPER], rest[FORE], rest[PALM]], tris), more_ = clothes(all, tris, [rest[RTHIGH + 2], rest[LTHIGH + 2]])
  for (let i = 0; i < n; i++) if (Math.abs(flesh[i] - .1) < .01) { const p = pos.subarray(3 * i, 3 * i + 3), k = shoe(p), leg = p[2] > 0 ? RTHIGH : LTHIGH; if (p[1] < .36) { wt.fill(0, 6 * i, 6 * i + 6); bone[6 * i] = leg + 1; wt[6 * i] = 1 - k; bone[6 * i + 1] = leg + 2; wt[6 * i + 1] = k } }
  return parts(wearPieces(back(sew(all, who, more.image)), [...cuffs, ...more_.map(p => ({ ...p, dye: p.on === 'belt' ? 1 : 2 }))], ({ s, on }, p) => { if (s) return bend(s > 0 ? 0 : 1, 1, p[1], rest); if (on === 'belt') return [[PELVIS, .5], [CHEST, .5]]; const leg = on === 'right' ? RTHIGH : LTHIGH, k = shoe(p); return [[leg + 1, 1 - k], [leg + 2, k]] }), n, who.len, belt)
}

/** Place of the straight hand at rest on each wrist, and its size against the hand of Ana. SHIFT registers the knuckles of body 2 to its two digit links. The palm stays on the wrist. */
const SHIFT = new T.Vector3(-.008, 0, 0), LPALM = BONES + 2 * PARTS // body 3 has a left palm of its own (link 33), and a left forearm that turns (link 32)
function wrists(rest, real) {
  const r = rest[PALM]; if (real) { const k = (rest[17][1] - rest[18][1]) / FRAMES[0].long; return [{ at: r, k }, { at: rest[33], k }] }
  const k = (r[1] - rest[5][1]) / .08; return [{ at: r, k }, { at: [r[0], r[1], -r[2]], k }] }

const files = {} // each source mesh and its pictures load once
const source = form => files[form] ??= (async () => {
  const r = await fetch(place_(`../picture-house/heath-human-${form}.bin?v=${form === 'M' ? '869ec490' : 'c706c1d9'}`, import.meta.url)); if (!r.ok) throw Error('mesh')
  const data = await r.arrayBuffer(), d = new DataView(data), n = d.getUint32(4, true), m = d.getUint32(8, true), maps = []; let o = 16 + n * 24 + m * 4
  for (let k = d.getUint32(12, true); k > 0; k--) { const size = d.getUint32(o, true), map = texture(await createImageBitmap(new Blob([new Uint8Array(data, o + 4, size)]))); o += 4 + size; maps.push(map) }
  return { data, maps, bytes: new Uint8Array(data, 16, n * 24), indices: new Uint32Array(data.slice(16 + n * 24, 16 + n * 24 + m * 4)) } })()

export { frames, wrists } // the app loads a finished mesh (src/engine/ana/clothes-mesh.js) and needs only the bones of the hands
/** A picture of the clothes as a texture. */
export const texture = image => { const map = new T.Texture(image); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true; return map }

/** The mesh of a person (Three.js), in the units of the body: scale its parent by who.len. */
export async function figure(who, rest, real = false) {
  const [s, h] = await Promise.all([source(who.form), hands(who.form)]); let { bytes, indices } = s
  if (who.look) ({ bytes, indices } = (await import('../../../scripts/heath-wardrobe.mjs')).dressSource(s.data, who.form, who.look, who.name.toLowerCase()))
  const more = swap(bytes, indices, h); ({ bytes, indices } = more)
  more.image = s.maps[0]?.image; return meshOf(who, shape(who, rest, bytes, indices, more, real), s.maps, rest, real)
}
/** The mesh from the arrays of shape(). maps: textures. */
export function meshOf(who, a, maps, rest, real) {
  const g = new T.BufferGeometry(), put = (name, v, k) => g.setAttribute(name, new T.BufferAttribute(v, k)); put('position', a.pos.slice(), 3); put('normal', a.nor.slice(), 3); put('uv', a.uv, 2); put('color', a.tint, 3)
  g.attributes.position.setUsage(T.DynamicDrawUsage); g.attributes.normal.setUsage(T.DynamicDrawUsage)
  const index = new Uint32Array(a.lists.reduce((n, l) => n + l[1].length, 0)), look = []; let o = 0; for (const [l, v] of a.lists) { index.set(v, o); g.addGroup(o, v.length, look.length); o += v.length; const m = new T.MeshStandardMaterial({ map: maps[l % 8] ?? null, vertexColors: l < 0, roughness: .78, side: T.DoubleSide, alphaTest: l < 0 ? 0 : .4 }); look.push(m)
    if (l >= 8) { const dye = who.hair.map(v => v.toFixed(3)); m.customProgramCacheKey = () => 'hair' + dye; m.onBeforeCompile = c => { c.fragmentShader = c.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = vec3(${dye.slice(0, 3)}) * pow(clamp(dot(diffuseColor.rgb, vec3(.23, .68, .09)), .0002, .29), ${dye[3]});`) } } else if (l >= 0 && who.skin) m.color.setRGB(...who.skin) } g.setIndex(new T.BufferAttribute(index, 1))
  const mesh = new T.Mesh(g, look); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData = a; a.real = real
  if (!real) skin(mesh, rest.flatMap(r => [...r, 1, 0, 0, 0, 1, 0, 0, 0, 1]), rest); return mesh
}

/** The 16 bones of each hand of body 2 in the world: they follow the palm, the two digits and the thumb of the solver, and the left forearm. */
const L = new T.Matrix4(), v = new T.Vector3()
const link = (links, b) => { const o = 12 * b, r = links.slice(o, o + 12); return new T.Matrix4().set(r[3], r[4], r[5], r[0], r[6], r[7], r[8], r[1], r[9], r[10], r[11], r[2], 0, 0, 0, 1) }
/** @deprecated Only for archived 17-link study captures. */
export function digits(links, rest, use = 1) {
  const [{ k }] = wrists(rest, false), palm = link(links, PALM), back = palm.clone().invert(), at = (b, p) => v.set(...p).multiplyScalar(k).applyMatrix4(L.multiplyMatrices(back, link(links, b))).toArray() // the digits of that body: a near part and a tip bent by 38 degrees
  const bend = b => { const a = at(b, [0, 0, 0]), e = at(b, [0, -.0704, -.0222]); return Math.atan2(a[2] - e[2], a[1] - e[1]) }
  const right = two(k, bend(5), bend(6), at(7, [0, -.0764, .0222]), SHIFT.clone().multiplyScalar(k), use).map(m => m.premultiply(palm))
  // The knuckle offset must not translate the palm away from its joint.
  right[0] = palm
  const f = rest[LFORE], w = rest[PALM], left = link(links, LFORE).multiply(new T.Matrix4().makeTranslation(w[0] - f[0], w[1] - f[1], -w[2] - f[2])); return [right, mirror(relaxed(k, .035)).map(m => m.premultiply(left))]
}
const M = new Float32Array((BONES + 2 * PARTS + 4) * 12)
/** The matrices of the skin: 17 links, 28 bones of the arms (twist.js), 2 x 32 of the hands, the left palm, 2 elbows; 12 numbers each, from the rest pose to the world. links: for each of the links the place and the rotation rows (12 numbers). fingers: for body 3, the 16 bones of each hand. use: for body 2, how much the right hand is in use, 0 to 1; at 0 it rests like the left one. The same array each time. */
export function matrices(links, rest, fingers, real = false, use = 1) {
  if ((real || rest.length === 49) && (!real || fingers?.length !== 2)) throw Error("Missing articulated hand sample")
  if (real) { links = links.slice(); links.copyWithin(12 * LFORE, 12 * 32, 12 * 33) }
  const h = fingers ?? digits(links, rest, use); wrists(rest, real).forEach((w, s) => pose(M, 12 * (BONES + s * PARTS), h[s], s, w.at, w.k))
  for (let n = 0; n < NB + real; n++) { const b = n < NB ? n : 33, to = n < NB ? n : LPALM, o = 12 * b, r = rest[b]; for (let i = 0; i < 3; i++) { const a = links[o + 3 + 3 * i], c = links[o + 4 + 3 * i], e = links[o + 5 + 3 * i]; M.set([a, c, e, links[o + i] - a * r[0] - c * r[1] - e * r[2]], 12 * to + 4 * i) } }
  // The palette is reused after changing tasks. Body 2 has no independent left wrist.
  if (!real) M.copyWithin(12 * LPALM, 12 * LFORE, 12 * (LFORE + 1))
  turn(M, b => links.slice(12 * b + 3, 12 * b + 12), b => rest[b]); return M
}
/** Move the skin on the CPU (the app does this on the GPU: src/engine/ana/). */
export function skin(mesh, links, rest, fingers, use = 1) {
  matrices(links, rest, fingers, mesh.userData.real, use)
  const { pos, nor, bone, wt, n } = mesh.userData, P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array
  for (let i = 0; i < n; i++) { const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], u = nor[3 * i], v = nor[3 * i + 1], q = nor[3 * i + 2]
    for (let k = 0; k < 3; k++) { let p = 0, s = 0; for (let j = 6 * i; j < 6 * i + 6 && wt[j]; j++) { const m = 12 * bone[j] + 4 * k, f = wt[j]; p += f * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); s += f * (M[m] * u + M[m + 1] * v + M[m + 2] * q) } P[3 * i + k] = p; N[3 * i + k] = s } }
  mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.normal.needsUpdate = true
}
