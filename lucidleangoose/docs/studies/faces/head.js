// The picture of a moving head: skin, eyes, lashes, teeth and tongue on the points of face.js. It takes the place of the still head of figure.js and keeps
// the hair, the glasses and the clothes of the person. See docs/people-body/faces.md.
import * as T from '../../../../trees/vendor/three.module.min.js'
import { isHead } from './shirt.js?v=2'
import { Face, unpack } from './face.js?v=6'
import { makeHair, rootsOf, underHair } from './hair-view.js?v=10'
import { bodySkin, skinMaterial as living, skinPoints, skinUniforms, Wobble } from './skin.js?v=3'
import { at } from './where.js'
const here = import.meta.url, get = async f => { const r = await fetch(at(f, here)); if (!r.ok) throw Error(f); return r }
let shared; const common = () => shared ??= (async () => { const pic = async (f, size) => { const t = new T.Texture(await createImageBitmap(await (await get(f)).blob(), size ? { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' } : {})); t.flipY = false; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t }
  const [b, skin, lines, zones, info] = await Promise.all([get('face.bin?v=2').then(r => r.arrayBuffer()), pic('skin.jpg?v=2'), pic('lines.jpg?v=2'), pic('zones.jpg?v=1'), get('skin.bin?v=1').then(r => r.arrayBuffer())]); return { face: unpack(b), skin, lines, zones, info: unpack(info).a.info, pic } })()
// Colours of a person: linear red, green, blue. tone: skin; hair; iris. All are choices. The factors in people.js (skin, hair) multiply the base.
const TONE = [.55, .345, .255], IRIS = { Ana: [.085, .115, .055], Anya: [.09, .16, .12], Nell: [.07, .03, .015], Jules: [.13, .10, .05], Ruth: [.09, .04, .02], Alma: [.10, .05, .025], Eli: [.12, .055, .02], Leon: [.08, .13, .19], Omar: [.09, .04, .015], Robin: [.10, .15, .17], Ian: [.13, .19, .22], Finn: [.10, .13, .15] }
// People who keep the look of the first version (commit e209a340): open lids, the hair as the source has it, no small eye jumps. Nobody now: the owner wants the newest look (2026-12-22).
const FIRST = new Set(['Ana'])
// People with the smooth skin and the even face of the first muscle face (the owner's reference picture for Ana, 2026-12-22). 'full' and 'light' give this skin; 'living' gives the detailed skin.
export const PLAIN = new Set(['Ana'])
const HAIR = { Ana: [.030, .016, .010], Leon: [.030, .017, .011], Ian: [.15, .125, .098], Finn: [.17, .16, .15], Anya: [.10, .045, .024], Ruth: [.12, .115, .11], Alma: [.17, .16, .15] }, BASE = [.055, .032, .021]
/** The colours that another renderer (src/engine/ana/) needs. */
export const lookOf = who => ({ plain: PLAIN.has(who.name), lash: PLAIN.has(who.name) ? [.022, .012, .008, .3] : [.006, .004, .003, 1], iris: IRIS[who.name] ?? IRIS.Ana, ring: PLAIN.has(who.name) ? .41 : .372, hairs: HAIR[who.name] ?? BASE.map((v, i) => v * who.hair[i] ** 1.6), lips: who.form === 'M' ? [1, .97, .97] : [1, .80, .68] })
const BEARD = { Eli: .28, Leon: .5, Omar: .75, Robin: .5, Ian: .3, Finn: .4 }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const num = v => v.toFixed(4)
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`

/** The skin of the first versions, for the before and after button. The present skin is in skin.js. */
function oldSkin(s, who, face, u) {
  const m = new T.MeshPhysicalMaterial({ roughness: .5, specularIntensity: .62, map: s.skin, side: T.DoubleSide }), k = who.skin ?? [1, 1, 1], dark = 1 - Math.min(1, (k[0] + k[1] + k[2]) / 3), raw = TONE.map((v, i) => v * k[i]), grey = raw[0] * .3 + raw[1] * .6 + raw[2] * .1, tone = raw.map(v => v + (grey - v) * .55 * dark); m.userData.tone = tone
  m.onBeforeCompile = c => { Object.assign(c.uniforms, u, { lines: { value: s.lines } })
    c.vertexShader = c.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 fold; attribute vec4 kind; uniform mat4 chest; varying vec2 vFold; varying vec4 vKind; varying vec3 vRest;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nobjectNormal = mix(objectNormal, mat3(chest) * objectNormal, kind.y);`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = position; vFold = fold; vKind = kind; transformed = mix(transformed, (chest * vec4(transformed, 1.)).xyz, kind.y);`)
    c.fragmentShader = c.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D lines; uniform float age, wet, flush, tired, pale, gape; varying vec2 vFold; varying vec4 vKind; varying vec3 vRest; ${NOISE}\nvec3 mask, lineMap; vec2 amp;`)
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\nfloat high(vec2 p){ vec3 a = texture2D(map, p).rgb, b = texture2D(lines, p).rgb; return .55 * a.r - .5 * a.b * .3 - 1.5 * (b.r * amp.x + b.g * amp.y); }`)
      .replace('#include <map_fragment>', `mask = texture2D(map, vMapUv).rgb; lineMap = texture2D(lines, vMapUv).rgb; amp = smoothstep(vec2(.035, .045), vec2(.30, .36), vFold) + age * vec2(.34, .28);
        vec3 tone = vec3(${tone.map(num)}); float t = 1. + (mask.r - .5) * ${PLAIN.has(who.name) ? '1.0' : '1.9'}; vec3 col = tone * t; float red = clamp(mask.g * (1. + .55 * flush) - .16 + .10 * flush - .10 * pale, 0., 1.); ${PLAIN.has(who.name) ? 'red *= mix(.35, 1., smoothstep(.40, .62, mask.g)); /* even cheeks */' : ''}
        col *= mix(vec3(1.), vec3(1.02, .50, .47), red * .95); col = mix(col, vec3(dot(col, vec3(.3, .6, .1))) * vec3(1.05, 1., .95), .18 * pale);
        float lipMask = smoothstep(.45, .75, mask.g); col = mix(col, vec3(dot(col, vec3(.3, .6, .1))) * vec3(1.18, .95, .88), .42 * age * lipMask); col *= 1. - age * (.08 * smoothstep(.55, .8, vn(vMapUv * vec2(90., 45.))) + .12 * smoothstep(.84, .92, vn(vMapUv * vec2(260., 210.) + 7.))) * (1. - lipMask);
        col *= 1. - tired * .32 * smoothstep(.53, .40, mask.r); vec3 hairs = vec3(HAIRCOL); col = mix(col, hairs, mask.b * BROW);
        float scalp = max(0., lineMap.b - .5) * 2. * (1. - .8 * age * smoothstep(.02, .06, vRest.x)), beard = min(lineMap.b, .5) * 2.; col = mix(col, hairs * (.7 + .6 * vn(vMapUv * vec2(900., 260.))), scalp * SCALP); col = mix(col, mix(col, hairs, .75) * .8, beard * BEARDK * .55);
        col *= 1. - .42 * clamp(lineMap.r * amp.x + lineMap.g * amp.y, 0., 1.);
        if (vKind.x > .5 && vKind.x < 1.5) { float deep = smoothstep(.02, .06, vKind.w); col = mix(tone * vec3(.85, .42, .40), vec3(.16, .035, .03), deep) * mix(1., .25, deep); } else if (vKind.x > 1.5) col = mix(tone, vec3(.50, .20, .17), .75);
        if (vKind.x < .5) { float lip = smoothstep(.45, .75, mask.g), sky = smoothstep(.05, .72, vKind.z); col = mix(col, tone * vec3(.95, .46, .42), lip * (1. - sky) * .8); col *= mix(mix(.16, .30 + .45 * gape, lip), 1., sky); } diffuseColor.rgb = col;`.replace('HAIRCOL', (HAIR[who.name] ?? BASE.map((v, i) => v * who.hair[i] ** 1.6)).map(num)).replace('BROW', PLAIN.has(who.name) ? '.5' : who.form === 'M' ? '.95' : '.8').replace('SCALP', '.93').replace('BEARDK', num(BEARD[who.name] ?? 0)))
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; roughnessFactor = mix(roughnessFactor, mix(.55, .30, wet), smoothstep(.6, .85, mask.g)); roughnessFactor += .25 * mask.b; if (vKind.x > .5) roughnessFactor = .25;`)
      .replace('#include <normal_fragment_maps>', `if (vKind.x < .5) { vec2 px = dFdx(vMapUv), py = dFdy(vMapUv); float h0 = high(vMapUv), hx = high(vMapUv + px) - h0, hy = high(vMapUv + py) - h0; float fine = 2600.; h0 = vn(vMapUv * fine); float f = .028 * exp(-dot(px, px) * fine * fine * .25); hx += f * (vn((vMapUv + px) * fine) - h0); hy += f * (vn((vMapUv + py) * fine) - h0);
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec3 grad = sign(det) * (hx * r1 + hy * r2) * .0011; normal = normalize(abs(det) * normal - grad); }`)
      // Light goes a little way through the skin: a soft red edge where the light turns away.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ float nl = dot(normal, directionalLights[0].direction), w = clamp((nl + .35) / 1.35, 0., 1.), soft = max(0., w * w - max(0., nl)); reflectedLight.directDiffuse += soft * directionalLights[0].color * diffuseColor.rgb * vec3(.34, .10, .06) * .9; }\n#endif`) }
  m.customProgramCacheKey = () => 'face' + who.name; return m
}

/** The eye in layers, from the back to the front: white with blood vessels, iris 2.5 mm behind the clear front (seen through it, so it moves against the edge),
 *  shadow of the lids and lashes, and a separate wet coat with a soft window and the bright edge of the tears. The base has soft light, only the coat is smooth. */
function eyeMaterial(who, u, eye) {
  const m = new T.MeshPhysicalMaterial({ roughness: .75, specularIntensity: .15, clearcoat: 1, clearcoatRoughness: .09 }), iris = (IRIS[who.name] ?? IRIS.Ana).map(num)
  m.onBeforeCompile = c => { Object.assign(c.uniforms, u, eye); c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir, vFrom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDir = position; vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;')
    c.fragmentShader = c.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vDir, vFrom; uniform float pupil, sore, age; uniform mat3 turned; uniform vec3 edge; float hi, lidShade, cornea; ${NOISE}`).replace('#include <map_fragment>', `vec3 e = normalize(vDir), from = normalize(vFrom); const float I = ${num(PLAIN.has(who.name) ? .41 : .372)}; float r0 = acos(clamp(e.x, -1., 1.)); cornea = 1. - smoothstep(I - .05, I + .05, r0);
      vec3 bent = refract(-from, e, 1. / 1.336); float deep = .20 * cornea * (1. - .55 * r0 * r0 / (I * I)); vec3 q = normalize(e + bent * deep / max(.3, -bent.x)); // the ray goes through the clear front to the iris
      float r = mix(r0, acos(clamp(q.x, -1., 1.)), cornea), a = atan(q.y, q.z), aw = atan(e.y, e.z), wide = fwidth(r) + .004;
      vec3 white = vec3(.47, .405, .355); float vein = pow(vn(vec2(aw * 9. + 3. * vn(vec2(aw * 5., r0 * 6.)), r0 * 5.)), 5.); white = mix(white, vec3(.60, .25, .19), clamp((.10 + sore * .6) * smoothstep(.5, 1.05, r0) + vein * (.12 + sore * .8) * smoothstep(.42, .8, r0), 0., .8));
      float fine = vn(vec2(a * 46., r * 9.)) * .45 + vn(vec2(a * 21., r * 5. + 3.)) * .35 + vn(vec2(a * 7., r * 3.)) * .2, k = r / I; vec3 ir = vec3(${iris}); ir = mix(ir * vec3(1.25, .95, .8), ir, smoothstep(.42, .70, k + .14 * (fine - .5))); // warmer round the pupil
      ir *= .72 * (.45 + 1.1 * fine) * mix(1., .22, smoothstep(.62, 1., k)) * mix(.55, 1., smoothstep(pupil, pupil + .06, r)); ir *= 1. + .55 * smoothstep(.35, -.75, sin(a)) * smoothstep(.35, .75, k); // light gathers on the side away from the sky
      vec3 col = mix(ir, white, smoothstep(I - .06, I + .10, r)); col *= mix(.012, 1., smoothstep(pupil - .012 - wide, pupil + .012 + wide, r));
      vec3 w = turned * e; hi = atan(w.y, w.x); lidShade = mix(.10, 1., smoothstep(-.02, .46, edge.x - hi)) * mix(.55, 1., smoothstep(-.02, .16, hi - edge.y)) * (1. - .62 * smoothstep(.30, .85, abs(w.z))); col *= mix(vec3(1.), vec3(.94, .80, .72), 1. - lidShade) * lidShade; diffuseColor.rgb = col;`)
      // Light spreads in the white of the eye, so the base does not shade like a ball; the coat keeps the round shape.
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>\nnormal = normalize(mix(normal, normalize(vViewPosition), .55));')
      .replace('#include <opaque_fragment>', `vec3 cn = clearcoatNormal, mir = reflect(-normalize(vViewPosition), cn); float f = .025 + .975 * pow(1. - clamp(dot(cn, normalize(vViewPosition)), 0., 1.), 5.), show = smoothstep(.0, .20, edge.x - hi); vec2 pane = mir.xy - vec2(.20, .27); /* a tall window, to the side and above */
        float win = smoothstep(.10, .05, abs(pane.x)) * smoothstep(.14, .07, abs(pane.y)) * step(0., mir.z); outgoingLight += show * (win * vec3(.62, .63, .62) + f * mix(vec3(.10, .08, .06), vec3(.75, .78, .80), smoothstep(-.2, .8, mir.y)));
        float tear = smoothstep(.0, .025, hi - edge.y) * (1. - smoothstep(.03, .065, hi - edge.y)); outgoingLight += tear * vec3(.16, .145, .13) * (1. - .6 * abs(turned * normalize(vDir)).z);\n#include <opaque_fragment>`) }; m.customProgramCacheKey = () => 'eye2' + who.name; return m
}

function hardMaterial(u) { const m = new T.MeshPhysicalMaterial({ roughness: .22, side: T.DoubleSide })
  m.onBeforeCompile = c => { Object.assign(c.uniforms, u); c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 hard; uniform mat4 jaw; varying vec3 vHard;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mix(objectNormal, mat3(jaw) * objectNormal, hard.y);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHard = hard; transformed = mix(transformed, (jaw * vec4(transformed, 1.)).xyz, hard.y);')
    c.fragmentShader = c.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHard; uniform float gape;').replace('#include <map_fragment>', 'vec3 col = mix(vec3(.66, .60, .47), vec3(.42, .13, .11), vHard.x); col *= mix(.20, 1., smoothstep(.052, .004, vHard.z)) * (.45 + .55 * gape); diffuseColor.rgb = col;') }; return m }

/** The head of one person as a Three.js group, in the rest frame of the body. rest: the 17 joints. */
export async function makeHead(who, { uneven = PLAIN.has(who.name) ? 0 : 1, light = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false } = {}) {
  const s = await common(), low = who.name.toLowerCase(), [file, own] = await Promise.all([get(low + '.bin?v=2').then(r => r.arrayBuffer()), s.pic(low + '-skin.jpg?v=2', light ? 512 : 0)]), person = unpack(file), face = Object.assign(new Face(s.face, person, { uneven, age: Math.max(0, (who.age - 28) / 50), wide: PLAIN.has(who.name) ? 1.1 : 1 }), { openLook: FIRST.has(who.name) }), a = s.face.a, n = face.n, all = face.all, group = new T.Group(), size = face.size
  const u = { chest: { value: new T.Matrix4() }, jaw: { value: new T.Matrix4() }, age: { value: Math.max(0, (who.age - 28) / 50) }, wet: { value: .6 }, flush: { value: 0 }, tired: { value: 0 }, pale: { value: 0 }, pupil: { value: .15 }, sore: { value: 0 }, gape: { value: 0 }, ...skinUniforms(who, own, s.zones, s.lines) }; u.uEye.value.set(face.eyes[0].at[0], face.eyes[0].at[1])
  const g = new T.BufferGeometry(), put = (g, k, v, c, norm) => { const b = new T.BufferAttribute(v, c, norm); g.setAttribute(k, b); return b }; put(g, 'position', face.pos, 3).setUsage(T.DynamicDrawUsage); put(g, 'normal', face.nor, 3).setUsage(T.DynamicDrawUsage); put(g, 'fold', face.fold, 2).setUsage(T.DynamicDrawUsage); put(g, 'uv', a.uv, 2, true)
  // kind: 0 skin, 1 inside of the mouth, 2 eye socket; share of the chest at the neck; sky that the point sees; depth in the mouth (m).
  const kind = new Float32Array(4 * all), front = person.eyes[0].at, lip = face.pair[9][0], base = front[1] - .155 * size * 100, high = front[1] - .06 * size * 100
  for (let i = 0; i < all; i++) { const j = i < n ? i : a.dup[i - n]; kind.set([a.part[j], (1 - smooth(base, high, face.rest[3 * j + 1])) * (1 - smooth(front[0] - .052, front[0] - .022, face.rest[3 * j]) * smooth(base - .02, base + .02, face.rest[3 * j + 1])) * (1 - face.W[j]), a.shade[j] / 255, Math.max(0, face.rest[3 * lip] - face.rest[3 * j])], 4 * i) } put(g, 'kind', kind, 4); g.setIndex(new T.BufferAttribute(a.tri, 1))
  const { soft, bend } = skinPoints(face, s.info); put(g, 'soft', soft, 4); put(g, 'bend', bend, 1); const hairs = HAIR[who.name] ?? BASE.map((v, i) => v * who.hair[i] ** 1.6), looks = {}, plain = k => PLAIN.has(who.name) && k !== 'living' ? 'old' : k === 'living' ? 'full' : k, look = k => looks[k = plain(k)] ??= k === 'old' ? oldSkin(s, who, face, u) : living(s.skin, u, { hairs, beard: BEARD[who.name] ?? 0, lips: who.form === 'M' ? [1, .97, .97] : [1, .80, .68], light: k === 'light' })
  const skin = new T.Mesh(g, look(light ? 'light' : 'full')); skin.userData.light = light; u.live.value = +(plain('full') !== 'old'); skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true; group.add(skin)
  const ball = new T.SphereGeometry(1, 40, 28); ball.rotateZ(-Math.PI / 2); const eyes = face.eyes.map(e => { const own = { turned: { value: new T.Matrix3() }, edge: { value: new T.Vector3() } }, m = new T.Mesh(ball, eyeMaterial(who, u, own)); m.position.set(...e.at); m.scale.setScalar(e.r * .992); m.userData = own; m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m })
  const h = new T.BufferGeometry(), hn = a.hardKind.length, hp = new Float32Array(3 * hn), info = new Float32Array(3 * hn), A = person.hard; for (let i = 0; i < hn; i++) { const x = a.hard[3 * i] / 1000, y = a.hard[3 * i + 1] / 1000, z = a.hard[3 * i + 2] / 1000; for (let k = 0; k < 3; k++) hp[3 * i + k] = A[k][0] * x + A[k][1] * y + A[k][2] * z + A[k][3]; const go = face.uneven.move(hp[3 * i], hp[3 * i + 1], hp[3 * i + 2], [0, 0, 0]); for (let k = 0; k < 3; k++) hp[3 * i + k] += go[k]; info.set([a.hardKind[i] & 1, a.hardJaw[i] / 255, face.rest[3 * lip] - hp[3 * i]], 3 * i) }
  put(h, 'position', hp, 3); put(h, 'hard', info, 3); h.setIndex(new T.BufferAttribute(a.hardTri, 1)); h.computeVertexNormals(); const hard = new T.Mesh(h, hardMaterial(u)); hard.frustumCulled = false; group.add(hard)
  // Lashes: thin bent triangles on the edge of each lid.
  const roots = lashRoots(face), lp = new Float32Array(roots.length * 9 * 2), lg = new T.BufferGeometry(); put(lg, 'position', lp, 3).setUsage(T.DynamicDrawUsage); const lash = new T.Mesh(lg, new T.MeshBasicMaterial({ color: new T.Color(...(who.age > 60 ? [.05, .04, .035] : PLAIN.has(who.name) ? [.022, .012, .008] : [.006, .004, .003])), side: T.DoubleSide, ...(PLAIN.has(who.name) ? { transparent: true, opacity: .3, depthWrite: false } : {}) })); lash.renderOrder = 2; lash.frustumCulled = false; group.add(lash)
  const head = { who, face, group, skin, eyes, hard, lash, u, dirty: true, wobble: new Wobble(u.wob.value),
    /** 'full', 'light' (cheaper) or 'old' (before). */ wearSkin(k) { u.live.value = +(plain(k) !== 'old'); const old = skin.material, m = look(k); if (head.hair) underHair(m, head.hair); m.transparent = old.transparent; m.opacity = old.opacity; m.side = old.side; m.depthWrite = old.depthWrite; skin.material = m },
    draw() { face.pose(); head.hair?.skin(face.pos); const J = face.jaw; u.jaw.value.set(J.R[0], J.R[1], J.R[2], J.t[0], J.R[3], J.R[4], J.R[5], J.t[1], J.R[6], J.R[7], J.R[8], J.t[2], 0, 0, 0, 1); u.gape.value = Math.min(1, J.open * 5 + .15)
      for (const k of ['position', 'normal', 'fold']) g.attributes[k].needsUpdate = true
      eyes.forEach((m, i) => { const e = face.eyes[i]; m.rotation.set(0, -e.yaw, e.pitch, 'YZX'); m.updateMatrix(); m.userData.turned.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(m.rotation)); m.userData.edge.value.set(e.top - e.up * e.gap, e.base + e.low * e.gap, 0) })
      const [L, R] = face.eyes, key = [L.up, L.low, R.up, R.low].map(v => Math.round(v * 400)).join(); if (key !== lash.userData.key) { lash.userData.key = key; drawLashes(face, roots, lp); lg.attributes.position.needsUpdate = true } } }
  head.draw(); return head
}

function lashRoots(face) {
  const out = [], { rest, common: { a } } = face, bare = face.openLook; /* no lower lashes, short upper ones: no make-up look */ let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647
  for (const [s, e] of face.eyes.entries()) for (const upper of [1, 0]) { const line = Array.from(upper ? a.lashU : a.lashL, i => s ? a.mirror[i] : i), phi = line.map(i => Math.atan2(rest[3 * i + 1] - e.at[1], rest[3 * i] - e.at[0])), N = upper ? bare ? 190 : 124 : bare ? 0 : 56
    for (let j = 0; j < N; j++) { const t = (j + .3 + .5 * rnd()) / N, q0 = t * (line.length - 1), q = Math.min(line.length - 2, Math.floor(q0)), across = t * 2 - 1; const gap = rnd(), clump = Math.sin(t * 61 + 9 * e.side) * .5 + Math.sin(t * 27 + 2) * .5; if (t < (bare ? .05 : .1) || gap < (upper ? bare ? 0 : .09 : .26)) continue; out.push({ e, upper, a: line[q], b: line[q + 1], f: q0 - q, long: (upper ? bare ? .0060 : .0080 : .0040) * (.5 + .5 * Math.min(1, t * 1.5)) * (.45 + .65 * rnd()), fan: -e.side * (across * .5 + .22 * clump + .5 * (rnd() - .5)), wide: bare ? .00036 : .00014 + .00006 * rnd() }) } }
  return out
}
function drawLashes(face, roots, out) {
  const p = face.pos; let o = 0; for (const { e, upper, a, b, f, long, fan, wide } of roots) { const A = 3 * a, B = 3 * b, bare = wide > .0003, x = p[A] * (1 - f) + p[B] * f + (bare ? .0004 : 0), y = p[A + 1] * (1 - f) + p[B + 1] * f - (bare ? .0017 : 0), z = p[A + 2] * (1 - f) + p[B + 2] * f; let dx = x - e.at[0], dy = y - e.at[1], dz = z - e.at[2]; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l
    const s = upper ? 1 : -1, ux = -dy * s * .25, uy = dx * s * .25 + s * .1, tz = fan; let q = [[x, y, z]]; for (const [d, c] of [[.5, .12], [1, .62]]) q.push([x + long * (d * dx + c * ux), y + long * (d * dy * .75 + c * (uy + s * (bare ? .5 : .22)) * 1.3), z + long * (d * (dz * .7 + tz * .55))])
    const w = [wide, wide * .8, 0]; for (let k = 0; k < 2; k++) { const [P, Q] = [q[k], q[k + 1]]; const v = [[P, w[k]], [Q, w[k + 1]], [P, -w[k]], [Q, w[k + 1]], [Q, -w[k + 1]], [P, -w[k]]]; for (const [r, h] of k ? v.slice(0, 3) : [v[0], v[1], v[2]]) { out[o] = r[0]; out[o + 1] = r[1]; out[o + 2] = r[2] + h; o += 3 } } }
}

/** Take the still head off a mesh of figure.js and put the moving one in its place. Returns the head; call head.follow(links, rest) after each move of the body. */
/** The hair of the source is a hard shell that stands away from the new head. Bring its front edge near the skin, and raise it a little for older men (build-face.py knows the same lift). */
function fitHair(mesh, a, face, who) {
  const { rest, n } = face, e = face.eyes[0].at, front = [], age = Math.max(0, (who.age - 45) / 32), P = mesh.geometry.attributes.position.array, seen = new Set(); for (let i = 0; i < n; i++) if (rest[3 * i] > -.03 && rest[3 * i + 1] > e[1] - .11 && !face.common.a.part[i]) front.push(rest[3 * i], rest[3 * i + 1], rest[3 * i + 2])
  a.lists.forEach(([l], k) => { const { start, count } = mesh.geometry.groups[k], I = mesh.geometry.index.array; for (let j = start; j < start + count; j++) if (l >= 8 || !who.hair && (who.form === 'M' ? l === 4 : l === 0 && a.uv[2 * I[j]] < .43 && a.uv[2 * I[j] + 1] > .71875 && a.pos[3 * I[j] + 1] > e[1] - .27)) seen.add(I[j]) })
  // The arms of the glasses go in to the head too, so that the hair covers their ends.
  const arms = new Set(); a.lists.forEach(([l], k) => { if (l !== -1) return; const { start, count } = mesh.geometry.groups[k], I = mesh.geometry.index.array; for (let j = start; j < start + count; j++) if (Math.abs(a.pos[3 * I[j] + 1] - e[1]) < .055 && a.pos[3 * I[j]] < e[0] + .012) arms.add(I[j]) })
  for (const i of arms) { const o = 3 * i, x = a.pos[o], y = a.pos[o + 1], z = a.pos[o + 2]; let best = 1, b = 0; for (let j = 0; j < front.length; j += 3) { const u = front[j] - x, v = 2 * (front[j + 1] - y), q = front[j + 2] - z, d = 4 * u * u + v * v + q * q; if (d < best) { best = d; b = j } } const m = (face.eyes[0].at[2] + face.eyes[1].at[2]) / 2, out = Math.abs(z - m) - Math.abs(front[b + 2] - m) - .003; if (out > 0) a.pos[o + 2] = P[o + 2] = z - Math.sign(z - m) * out * smooth(e[0] + .012, e[0] - .02, x) }
  for (const i of seen) { const o = 3 * i, x = a.pos[o]; let y = a.pos[o + 1]; const z = a.pos[o + 2], w = smooth(.0, .045, x) * smooth(e[1] - .09, e[1] - .03, y); if (!w) continue; if (who.form === 'M') y += .014 * age * w * (1 - smooth(e[1] + .06, e[1] + .13, y))
    let best = 1, b = 0; for (let j = 0; j < front.length; j += 3) { const u = front[j] - x, v = front[j + 1] - y, q = front[j + 2] - z, d = u * u + v * v + q * q; if (d < best) { best = d; b = j } } const d = Math.sqrt(best), want = Math.min(d, .004 + .25 * Math.max(0, d - .004)), t = w * (1 - want / Math.max(d, 1e-6)) * smooth(.09, .06, d)
    a.pos[o] = P[o] = x + (front[b] - x) * t; a.pos[o + 1] = P[o + 1] = y + (front[b + 1] - y) * t; a.pos[o + 2] = P[o + 2] = z + (front[b + 2] - z) * t }
}
/** options: those of makeHead, and hair: options of makeHair (hair-view.js), false for the hard shell of the source, or 'other' when another renderer draws the strands. */
export async function wear(mesh, who, rest, options = {}) {
  const head = await makeHead(who, options), other = options.hair === 'other', hair = other ? false : options.hair ?? {}, g = mesh.geometry, a = mesh.userData, idx = g.index.array, up = who.shape[0] * .001 + .082, F = who.form === 'F', keep = [], groups = []
  a.lists.forEach(([l], k) => { const { start, count } = g.groups[k], from = keep.length; const old = i => isHead(a, who, l, i)
    for (let j = start; j < start + count; j += 3) { const t = [idx[j], idx[j + 1], idx[j + 2]]; if (!t.every(old)) keep.push(...t) } groups.push([from, keep.length - from]) })
  if (!mesh.userData.combed) { mesh.userData.combed = true; if (!head.face.openLook) fitHair(mesh, a, head.face, who) }
  if (hair) { head.hair = await makeHair(who, head.face, hair); head.group.add(head.hair.group); rootsOf(head.skin.geometry, head.face, head.hair); underHair(head.skin.material, head.hair) }
  const shell = groups.map(() => null), y0 = head.face.eyes[0].at[1] - .27; a.lists.forEach(([l], k) => { const isHair = i => l >= 8 || !who.hair && (F ? l === 0 && a.uv[2 * i] < .43 && a.uv[2 * i + 1] > .71875 && a.pos[3 * i + 1] > y0 : l === 4), [from, count] = groups[k], hairy = [], rest = []; for (let j = from; j < from + count; j += 3) (isHair(keep[j]) && isHair(keep[j + 1]) && isHair(keep[j + 2]) ? hairy : rest).push(keep[j], keep[j + 1], keep[j + 2]); shell[k] = [rest, hairy] })
  // The old shell stays in the list of triangles behind each material, so that one switch can show it again.
  keep.length = 0; shell.forEach(([r, h], k) => { groups[k] = [keep.length, r.length, r.length + h.length]; for (const v of r) keep.push(v); for (const v of h) keep.push(v) })
  head.strands = on => { on = on && (other || !!head.hair); if (head.hair) { head.hair.group.visible = on; head.hair.on.value = +on } g.clearGroups(); groups.forEach(([s, r, all], k) => g.addGroup(s, on ? r : all, k)) }
  g.setIndex(new T.BufferAttribute(new Uint32Array(keep), 1)); head.strands(true); mesh.add(head.group); head.group.matrixAutoUpdate = false
  const H = new T.Matrix4(), C = new T.Matrix4(), link = (m, links, b) => { const o = 12 * b, r = rest[b], L = links, v = k => L[o + k] - L[o + 3 + 3 * k] * r[0] - L[o + 4 + 3 * k] * r[1] - L[o + 5 + 3 * k] * r[2]; return m.set(L[o + 3], L[o + 4], L[o + 5], v(0), L[o + 6], L[o + 7], L[o + 8], v(1), L[o + 9], L[o + 10], L[o + 11], v(2), 0, 0, 0, 1) }
  head.follow = links => { link(H, links, 16); link(C, links, 1); head.group.matrix.copy(H); head.group.matrixWorldNeedsUpdate = true; head.u.chest.value.copy(H).invert().multiply(C) }
  head.comb = (dt, how) => { if (head.hair?.group.visible) head.hair.update(dt, { H, C }, how) } // call after follow
  bodySkin(mesh, who, head.u, options?.light ?? head.skin.userData.light); mesh.userData.head = head; return head
}
