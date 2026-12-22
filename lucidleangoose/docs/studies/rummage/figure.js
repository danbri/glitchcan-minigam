// The picture of a person: the existing dressed mesh in the proportions of the solver, and its skin moved by the solved links. The same shape numbers
// as in rummage/src/d3/people.rs, so picture and physics agree. Used by ana.js (one person) and people.html (all twelve).
import * as T from '../../../../trees/vendor/three.module.min.js'
import { BONES, spread, turn } from './twist.js?v=1'
export const NB = 17, FLOOR = .082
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

// The mesh has a straight open hand with no finger bones. Here its parts get the links of the simulated hand: index; middle with ring and
// little finger; thumb. The thumb of the mesh is turned once at rest to the place of the simulated thumb, and the fingers move about 1 to 2 cm sideways, as there.
// HANDS: places on each source mesh. digits: which link a point follows, and how much. thumb: base and tip. line: middle of the curled fingers, z at height y.
const HANDS = {
  F: { digits: (x, y) => x > .002 && y > .672 && y < .775 ? [7, (1 - step(.728, .775, y)) * step(.002, .018, x)] : y < .74 ? [x > -.030 ? 5 : 6, 1 - step(.700, .738, y)] : [5, 0],
    thumb: [[.014, .752, .215], [.036, .676, .203]], Y: [.62, .635, .65, .665, .68, .70, .74], Z: [.178, .184, .193, .209, .218, .220, .225] },
  M: { digits: (x, y, z) => x > .002 && z < .219 && y > .69 && y < .775 ? [7, 1 - step(.742, .775, y)] : y < .742 ? [x > .002 ? 5 : 6, 1 - step(.704, .740, y)] : [5, 0],
    thumb: [[.010, .764, .212], [.018, .700, .196]], Y: [.648, .658, .668, .678, .698, .718, .758], Z: [.186, .194, .206, .217, .234, .244, .247] } }
function hand(who, rest, x, y, z) {
  const h = HANDS[who.form], fitted = p => fit(who, ...p, 1), k0 = who.shape[1] / .957, p = fitted([x, y, z]), [b, k] = h.digits(x, y, z); if (!k) return p; const r = rest[b], sub = (a, c) => a.map((v, i) => v - c[i])
  if (b === 7) { // mesh thumb axis to simulated thumb axis
    const base = fitted(h.thumb[0]), tip = fitted(h.thumb[1]), from = new T.Vector3(...sub(tip, base)), to = new T.Vector3(0, -.0764 * k0, .0222 * k0), q = new T.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize())
    const v = new T.Vector3(...sub(p, base)).applyQuaternion(q).multiplyScalar(to.length() / from.length()); return p.map((c, i) => mix(c, r[i] - (i === 1 ? FLOOR : 0) + v.getComponent(i), k)) }
  // The curled fingers of the mesh move sideways, so that their middle line lies on the simulated finger.
  const { Y, Z } = h; let n = 0; while (n < 5 && y > Y[n + 1]) n++; const line = fitted([x, y, mix(Z[n], Z[n + 1], Math.min(1, Math.max(0, (y - Y[n]) / (Y[n + 1] - Y[n]))))])[2]
  return [p[0], p[1], p[2] + k * (r[2] - Math.max(0, r[1] - FLOOR - .042 * k0 - p[1]) * .78 - line)]
}

/** Points, normals, colours, texture places and bones of a person in the rest pose, in the units of the body. bytes, indices: mesh in the format of picture-house. rest: the 17 joints of the solver. */
export function shape(who, rest, bytes, indices) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = bytes.byteLength / 24, half = T.DataUtils.fromHalfFloat
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), tint = new Float32Array(n * 3).fill(1), bone = new Uint8Array(n * 6), wt = new Float32Array(n * 6), layer = new Int8Array(n), c = new T.Color()
  for (let i = 0, o = 0; i < n; i++, o += 24) {
    const x = d.getInt16(o, true) / 1e4, y = d.getInt16(o + 2, true) / 1e4, z = d.getInt16(o + 4, true) / 1e4, w = d.getInt16(o + 6, true), right = w > 0, kind = Math.abs(w) - 2
    const l = k => d.getUint8(o + 16 + k) / 255, [thigh, shin, foot, upper, fore] = [0, 1, 2, 3, 4].map(l), arms = Math.min(1, upper + fore)
    const palm = right && arms > .5, p = palm ? hand(who, rest, x, y, z) : fit(who, x, y, z, arms); for (let k = 0; k < 3; k++) { pos[3 * i + k] = p[k]; nor[3 * i + k] = d.getInt8(o + 8 + k) / 127 } pos[3 * i + 1] += FLOOR
    const u = half(d.getUint16(o + 12, true)), v = half(d.getUint16(o + 14, true)); layer[i] = kind >= 16 ? -1 : kind
    if (kind >= 16) c.setRGB((u - 1) * 256 / 255, (v - 1) * 256 / 255, ((kind - 16) % 256) / 255, T.SRGBColorSpace).toArray(tint, 3 * i); if (kind >> 8 === 6 && who.skin) for (let k = 0; k < 3; k++) tint[3 * i + k] *= who.skin[k]; if (kind >= 16); else if (kind < 0) tint.set([.024, .036, .075], 3 * i); else { uv[2 * i] = u; uv[2 * i + 1] = v }
    // The mesh has one trunk and one forearm with hand. The new body splits them at the lower back, the neck and the wrist.
    const trunk = Math.max(0, 1 - thigh - shin - foot - upper - fore), head = step(1.405, 1.506, y), low = 1 - step(.93, 1.09, y), wrist = right ? 1 - step(rest[PALM][1] - .02, rest[PALM][1] + .035, pos[3 * i + 1]) : 0
    const [which, digit] = palm ? HANDS[who.form].digits(x, y, z) : [5, 0]
    const leg = right ? RTHIGH : LTHIGH, all = [[PELVIS, trunk * low], [CHEST, trunk * (1 - low) * (1 - head)], [HEAD, trunk * head], [leg, thigh], [leg + 1, shin], [leg + 2, foot], ...spread(right ? UPPER : LUPPER, upper, pos[3 * i + 1], rest[UPPER][1], rest[FORE][1]), ...spread(right ? FORE : LFORE, fore * (1 - wrist), pos[3 * i + 1], rest[FORE][1], rest[PALM][1]), [PALM, fore * wrist * (1 - digit)], [which, fore * wrist * digit]].filter(a => a[1] > .002).sort((a, b) => b[1] - a[1]).slice(0, 6)
    const sum = all.reduce((a, b) => a + b[1], 0); all.forEach(([b, v], k) => { bone[6 * i + k] = b; wt[6 * i + k] = v / sum })
  }
  // One list of triangles for each material: -1 plain colours, 0 to 4 a picture, + 8 for hair. A mirrored head has its triangles the wrong way round; turn them.
  const curl = i => who.form === 'M' ? layer[i] === 4 : layer[i] === 0 && uv[2 * i] < .43 && uv[2 * i + 1] > .71875 && pos[3 * i + 1] > 1.35, lists = new Map(), at = (i, k) => pos[3 * i + k]
  for (let j = 0; j < indices.length; j += 3) { let [a, b, c] = indices.subarray(j, j + 3); const l = layer[a] + (who.hair && curl(a) && curl(b) && curl(c) ? 8 : 0), u = [0, 1, 2].map(k => at(b, k) - at(a, k)), v = [0, 1, 2].map(k => at(c, k) - at(a, k)); let side = 0; for (let k = 0; k < 3; k++) { const p = (k + 1) % 3, q = (k + 2) % 3; side += (u[p] * v[q] - u[q] * v[p]) * (nor[3 * a + k] + nor[3 * b + k] + nor[3 * c + k]) }
    if (side < 0) [b, c] = [c, b]; if (!lists.has(l)) lists.set(l, []); lists.get(l).push(a, b, c) }
  return { n, pos, nor, uv, tint, bone, wt, lists: [...lists].sort((a, b) => a[0] - b[0]) }
}

const files = {} // each source mesh and its pictures load once
const source = form => files[form] ??= (async () => {
  const r = await fetch(`../picture-house/heath-human-${form}.bin?v=${form === 'M' ? '869ec490' : 'c706c1d9'}`); if (!r.ok) throw Error('mesh')
  const data = await r.arrayBuffer(), d = new DataView(data), n = d.getUint32(4, true), m = d.getUint32(8, true), maps = []; let o = 16 + n * 24 + m * 4
  for (let k = d.getUint32(12, true); k > 0; k--) { const size = d.getUint32(o, true), map = new T.Texture(await createImageBitmap(new Blob([new Uint8Array(data, o + 4, size)]))); o += 4 + size
    map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true; maps.push(map) }
  return { data, maps, bytes: new Uint8Array(data, 16, n * 24), indices: new Uint32Array(data.slice(16 + n * 24, 16 + n * 24 + m * 4)) } })()

/** The mesh of a person (Three.js), in the units of the body: scale its parent by who.len. */
export async function figure(who, rest) {
  const s = await source(who.form); let { bytes, indices } = s
  if (who.look) ({ bytes, indices } = (await import('../../../scripts/heath-wardrobe.mjs')).dressSource(s.data, who.form, who.look, who.name.toLowerCase()))
  const a = shape(who, rest, bytes, indices), g = new T.BufferGeometry(), put = (name, v, k) => g.setAttribute(name, new T.BufferAttribute(v, k)); put('position', a.pos.slice(), 3); put('normal', a.nor.slice(), 3); put('uv', a.uv, 2); put('color', a.tint, 3)
  g.attributes.position.setUsage(T.DynamicDrawUsage); g.attributes.normal.setUsage(T.DynamicDrawUsage)
  const index = new Uint32Array(indices.length), look = []; let o = 0; for (const [l, v] of a.lists) { index.set(v, o); g.addGroup(o, v.length, look.length); o += v.length; const m = new T.MeshStandardMaterial({ map: s.maps[l % 8] ?? null, vertexColors: l < 0, roughness: .78, side: T.DoubleSide, alphaTest: l < 0 ? 0 : .4 }); look.push(m)
    if (l >= 8) { const dye = who.hair.map(v => v.toFixed(3)); m.customProgramCacheKey = () => 'hair' + dye; m.onBeforeCompile = c => { c.fragmentShader = c.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = vec3(${dye.slice(0, 3)}) * pow(clamp(dot(diffuseColor.rgb, vec3(.23, .68, .09)), .0002, .29), ${dye[3]});`) } } else if (l >= 0 && who.skin) m.color.setRGB(...who.skin) } g.setIndex(new T.BufferAttribute(index, 1))
  const mesh = new T.Mesh(g, look); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData = a; return mesh
}

const M = new Float32Array(BONES * 12)
/** Move the skin. links: for each of the 17 links the place and the rotation rows (12 numbers). */
export function skin(mesh, links, rest) {
  for (let b = 0; b < NB; b++) { const o = 12 * b, r = rest[b]; for (let i = 0; i < 3; i++) { const a = links[o + 3 + 3 * i], c = links[o + 4 + 3 * i], e = links[o + 5 + 3 * i]; M.set([a, c, e, links[o + i] - a * r[0] - c * r[1] - e * r[2]], 12 * b + 4 * i) } }
  turn(M, b => links.subarray(12 * b + 3, 12 * b + 12), b => rest[b])
  const { pos, nor, bone, wt, n } = mesh.userData, P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array
  for (let i = 0; i < n; i++) { const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], u = nor[3 * i], v = nor[3 * i + 1], q = nor[3 * i + 2]
    for (let k = 0; k < 3; k++) { let p = 0, s = 0; for (let j = 6 * i; j < 6 * i + 6 && wt[j]; j++) { const m = 12 * bone[j] + 4 * k, f = wt[j]; p += f * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); s += f * (M[m] * u + M[m + 1] * v + M[m + 2] * q) } P[3 * i + k] = p; N[3 * i + k] = s } }
  mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.normal.needsUpdate = true
}
