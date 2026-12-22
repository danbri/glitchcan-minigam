// Three.js meshes of the hair of hair.js. makeHair(who, face, options) gives { group, update(dt, pose), level(name), ... }. Interface: docs/people-body/hair.md.
import * as T from '../../../../trees/vendor/three.module.min.js'
import { unpack } from './face.js?v=3'
import { Field, faceHair, heal, GREY, Motion, POINTS, Volume, absorb, groom } from './hair.js?v=1'
import { FACE_VERTEX, FRAGMENT, VERTEX } from './hair-shader.js?v=1'
const here = new URL('.', import.meta.url), WIDTH = .00009
/** Levels: most strands as a share, segments. The ribbons become wider when they are fewer, thus the covered area stays the same. */
export const LEVELS = { near: [1, 16], middle: [.4, 8], far: [.1, 4], phone: [.42, 8] }
const FULL = 3, LEAST = .75 // width of a ribbon at the full number of strands, in hairs; least width in pixels
const ribbon = n => { const p = [], I = []; for (let i = 0; i <= n; i++) { p.push(-1, i / n, 1, i / n); if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3) } return [new T.Float32BufferAttribute(p, 2), I] }
const float = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t }
function skullTexture({ n, h, v }) { const d = new Uint8Array(4 * v.length), [X, Y, Z] = n, id = (i, j, k) => Math.min(X - 1, Math.max(0, i)) + X * (Math.min(Y - 1, Math.max(0, j)) + Y * Math.min(Z - 1, Math.max(0, k))); for (let k = 0, o = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++, o++) { const g = [v[id(i + 1, j, k)] - v[id(i - 1, j, k)], v[id(i, j + 1, k)] - v[id(i, j - 1, k)], v[id(i, j, k + 1)] - v[id(i, j, k - 1)]], l = Math.hypot(...g) || 1; d.set([...g.map(q => 127.5 + 127.5 * q / l), 127.5 + v[o]], 4 * o) } return cube(d, n) }
function cube(d, n) { const t = new T.Data3DTexture(d, ...n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping; t.unpackAlignment = 4; t.needsUpdate = true; return t }
// lookup of a grid point i lies at texel i + 0.5
const box = (lo, n, h) => [new T.Vector3(...lo.map(v => v - h / 2)), new T.Vector3(...n.map(v => v * h))]
export const fields = async name => { const r = await fetch(new URL(name + '.hair.bin?v=1', here)); if (!r.ok) throw Error(name + '.hair.bin'); const u = unpack(await r.arrayBuffer()); return { head: new Field(u.head, u.a.head), chest: u.chest ? new Field(u.chest, u.a.chest) : null } }

export async function makeHair(who, face, { level = 'near', most } = {}) {
  const t0 = performance.now(), f = await fields(who.name.toLowerCase()), t1 = performance.now(), g = (heal(face), groom(who, face, f, most)), S = g.S, t2 = performance.now(), motion = new Motion(g), volume = new Volume(g); volume.fill(g.rest); volume.light([[.6, .7, .3], [-.5, .4, -.7]])
  const data = new Float32Array(4 * g.G * POINTS), put = p => { for (let i = 0, n = g.G * POINTS; i < n; i++) { data[4 * i] = p[3 * i]; data[4 * i + 1] = p[3 * i + 1]; data[4 * i + 2] = p[3 * i + 2]; data[4 * i + 3] = g.long[i / POINTS | 0] } }; put(g.rest)
  const rows = Math.ceil(g.C / 256), cd = new Float32Array(4096 * rows); cd.set(g.clumps); const guides = float(data, POINTS, g.G), clumps = float(cd, 1024, rows), vol = cube(volume.data, volume.n), [vl, vs] = box(volume.lo, volume.n, volume.h), [sl, ss] = box(f.head.lo, f.head.n, f.head.h), v = a => ({ value: new T.Vector3(...a) }), sig = absorb(S.melanin)
  const u = { guides: { value: guides }, clumps: { value: clumps }, skull: { value: skullTexture(f.head) }, skullLo: { value: sl }, skullSize: { value: ss }, volume: { value: vol }, volumeLo: { value: vl }, volumeSize: { value: vs }, wave: { value: new T.Vector4(S.wave[0] / 1000, S.wave[1] / 1000, S.wave[2], WIDTH) }, lock: { value: new T.Vector4(S.clump[0] / 2000, S.clump[1], S.fuzz / 1000, 2) }, pixel: { value: .001 }, few: { value: 0 }, melanin: v(sig), greyMelanin: v(GREY), finish: { value: new T.Vector2(.18, .035) }, opacity: { value: 1 }, exposure: { value: 1 },
    sunTo: v([.6, .7, .3]), sunLight: v([2.7, 2.6, 2.4]), rimTo: v([-.5, .4, -.7]), rimLight: v([.5, .6, .7]), upTo: v([0, 1, 0]), skyLight: v([1.2, 1.4, 1.5]), groundLight: v([.2, .15, .1]) }
  const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u, side: T.DoubleSide, alphaToCoverage: true }), geo = new T.InstancedBufferGeometry(), mesh = new T.Mesh(geo, m), group = new T.Group(); mesh.frustumCulled = false; group.add(mesh)
  geo.setAttribute('root', new T.InstancedBufferAttribute(g.a, 4)); const inter = new T.InstancedInterleavedBuffer(g.b, 8); geo.setAttribute('rnd', new T.InterleavedBufferAttribute(inter, 4, 0, true)); geo.setAttribute('more', new T.InterleavedBufferAttribute(inter, 4, 4, true))
  // brows and beard
  const fh = faceHair(who, face), fn = fh.ids.length, fd = new Float32Array(4 * 64 * Math.ceil(fn / 64)), skin = float(fd, 64, Math.ceil(fn / 64)), fu = { ...u, skin: { value: skin }, thick: { value: fh.longest[1] > .005 ? .00016 : .00013 }, curl: { value: fh.curl }, longest: { value: new T.Vector2(...fh.longest) } }, fm = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: FACE_VERTEX, fragmentShader: FRAGMENT, uniforms: fu, side: T.DoubleSide, alphaToCoverage: true }), fg = new T.InstancedBufferGeometry(), short = new T.Mesh(fg, fm), info = new T.InstancedInterleavedBuffer(fh.info, 8), [sp, sI] = ribbon(fh.longest[1] > .005 ? 5 : 3)
  fg.setAttribute('corner', sp); fg.setIndex(sI); fg.instanceCount = fh.N; fg.setAttribute('tri', new T.InstancedBufferAttribute(fh.tri, 4)); fg.setAttribute('place', new T.InterleavedBufferAttribute(info, 4, 0, true)); fg.setAttribute('kind', new T.InterleavedBufferAttribute(info, 4, 4, true)); short.frustumCulled = false; group.add(short)
  const sun = new T.Vector3(), M = new T.Matrix4(), size = new T.Vector2(), own = { name: null, light: null }
  const hair = { who, groom: g, short,
    /** After the face moved: the brows and the beard go with the skin. */
    skin(pos) { const { ids } = fh; for (let i = 0; i < fn; i++) { const o = 3 * ids[i]; fd[4 * i] = pos[o]; fd[4 * i + 1] = pos[o + 1]; fd[4 * i + 2] = pos[o + 2] } skin.needsUpdate = true },
     motion, volume, mesh, group, uniforms: u, ms: { load: t1 - t0, groom: t2 - t1 }, bytes: g.a.byteLength + g.b.byteLength + data.byteLength + cd.byteLength + volume.data.byteLength + 4 * f.head.v.length, get triangles() { return geo.instanceCount * geo.index.count / 3 + (short.visible ? fh.N * fg.index.count / 3 : 0) },
    level(name) { if (own.name === name) return; own.name = name; const [share, seg] = LEVELS[name], [p, I] = ribbon(S.window ? Math.max(6, seg) : seg); geo.setAttribute('corner', p); geo.setIndex(I); geo.instanceCount = Math.round(g.N * share); own.share = share; short.visible = name !== 'far'; u.lock.value.w = FULL / share; u.few.value = share < 1 ? 1 - share : 0 },
    /** pose: { H, C } matrices of head and chest from rest to world (T.Matrix4). wind: [x, y, z] m/s. light: { sun: { to, colour }, rim, sky, ground } in the world, or null to use the lights of the scene. */
    update(dt, { H, C }, { wind, calm = 0, light = null } = {}) { own.light = light; if (motion.step(dt, H.elements, C.elements, wind, calm)) { put(motion.out); guides.needsUpdate = true; if ((own.tick = (own.tick ?? 0) + 1) % 6 === 0) volume.fill(motion.out) } },
    dispose() { for (const k of ['guides', 'clumps', 'skull', 'volume']) u[k].value.dispose(); geo.dispose(); m.dispose(); skin.dispose(); fg.dispose(); fm.dispose() } }
  const colour = (l, k = 1) => [l.color.r * l.intensity * k, l.color.g * l.intensity * k, l.color.b * l.intensity * k]
  mesh.onBeforeRender = (gl, scene, camera) => {
    gl.getDrawingBufferSize(size); u.pixel.value = 2 / (camera.projectionMatrix.elements[5] * size.y); { const e = mesh.matrixWorld.elements, c = g.centre, d = sun.set(e[0] * c[0] + e[4] * c[1] + e[8] * c[2] + e[12], e[1] * c[0] + e[5] * c[1] + e[9] * c[2] + e[13], e[2] * c[0] + e[6] * c[1] + e[10] * c[2] + e[14]).applyMatrix4(camera.matrixWorldInverse).z; geo.instanceCount = Math.max(60, Math.ceil(g.N * Math.min(own.share, FULL * WIDTH / (LEAST * u.pixel.value * Math.max(.05, -d))))) } // fewer strands when each would be thinner than a pixel (Cook and others 2007)
    u.exposure.value = gl.toneMappingExposure; const suns = [], V = camera.matrixWorldInverse, back = M.copy(mesh.matrixWorld).invert(), local = []
    if (!own.light) { scene.traverseVisible(l => { if (l.isDirectionalLight) suns.push(l); else if (l.isHemisphereLight) { u.skyLight.value.set(...colour(l)); u.groundLight.value.set(...colour({ color: l.groundColor, intensity: l.intensity })) } }); suns.sort((a, b) => b.intensity - a.intensity) }
    ['sun', 'rim'].forEach((k, i) => { const l = own.light?.[k], s = suns[i]; if (l) { sun.set(...l.to).normalize(); u[k + 'Light'].value.set(...l.colour) } else if (s) { sun.setFromMatrixPosition(s.matrixWorld).sub(new T.Vector3().setFromMatrixPosition(s.target.matrixWorld)).normalize(); u[k + 'Light'].value.set(...colour(s)) } else { u[k + 'Light'].value.set(0, 0, 0); return } local[i] = sun.clone().transformDirection(back).toArray(); u[k + 'To'].value.copy(sun).transformDirection(V) })
    if (own.light?.sky) { u.skyLight.value.set(...own.light.sky); u.groundLight.value.set(...own.light.ground) } u.upTo.value.set(0, 1, 0).transformDirection(V); if (volume.light(local)) vol.needsUpdate = true; m.uniformsNeedUpdate = true }
  hair.level(level); hair.skin(face.pos); return hair
}

/** The skin under the hair: the root colour where hairs grow, less painted brow, and the shade of the hair on forehead, ears and neck. Call before the first picture. */
export function hairOnSkin(skin, face, hair) {
  const m = skin.material, before = m.onBeforeCompile, key = m.customProgramCacheKey(), u = hair.uniforms, n = face.all, roots = new Float32Array(n), dup = face.common.a.dup; for (let i = 0; i < n; i++) roots[i] = hair.groom.share[i < face.n ? i : dup[i - face.n]]
  skin.geometry.setAttribute('roots', new T.BufferAttribute(roots, 1)); hair.on = { value: 1 }
  m.onBeforeCompile = (c, gl) => { before.call(m, c, gl); Object.assign(c.uniforms, { hairOn: hair.on, volume: u.volume, volumeLo: u.volumeLo, volumeSize: u.volumeSize })
    c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nattribute float roots; varying float vRoots; varying vec3 vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoots = roots; vHead = position + .006 * normal;')
    c.fragmentShader = c.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRoots; varying vec3 vHead; uniform float hairOn; uniform highp sampler3D volume; uniform vec3 volumeLo, volumeSize;')
      .replace(/(beard = min\(lineMap\.b, \.5\) \* 2\.;)/, '$1 mask.b *= mix(1., .35, hairOn); beard *= mix(1., .55, hairOn); scalp = mix(scalp, smoothstep(.35, 1., vRoots) * .85, hairOn);')
      .replace('#include <opaque_fragment>', `if (hairOn > .5) { vec3 q = (vHead - volumeLo) / volumeSize, e = .008 / volumeSize, h = .25 * (texture(volume, q + e * vec3(1, 1, 1)).rgb + texture(volume, q + e * vec3(1, -1, -1)).rgb + texture(volume, q + e * vec3(-1, 1, -1)).rgb + texture(volume, q + e * vec3(-1, -1, 1)).rgb); outgoingLight *= mix(1., (.42 + .58 * h.r) * (.62 + .38 * h.b), 1.); }\n#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => key + 'hair'; m.needsUpdate = true
}
