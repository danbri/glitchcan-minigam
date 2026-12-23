// Living skin: colour from melanin and blood, light that spreads under the surface, light through thin parts, two-lobe gloss, pores, sweat, fuzz, and a
// small wobble of soft parts. Method, source of each formula, costs and limits: docs/people-body/skin.md. Lessons: skills/faces/SKILL.md.
//
// Interface
//   optics()                    { colour, scatter }: two tables as { data: Float32Array RGBA, width, height }. No files, no Three.js. For any renderer.
//   micro(size)                 { data: Uint8Array RGBA, size }: 20 mm of pores and fine lines. RG slope, B stubble, A depth of the hollow. Repeats at the border.
//   GLSL, WGSL                  the same functions sk_* as text. In WGSL the tables are parameters (t, s) of sk_colour and sk_scatter.
//   PEOPLE_SKIN[name]           { mel, blood, oil, pore, fuzz }: melanosomes in the epidermis and blood in the dermis as volume shares; the rest about 0 to 1.
//   REACH                       mm that red, green and blue light go sideways.
//   skinPoints(face, info)      { soft, bend }: for each point thickness and softness (skin.bin), and the bend of the surface in 1/mm.
//   skinUniforms(who, own, zones, lines), skinMaterial(map, u, { hairs, beard, lips, light })   the Three.js material of head.js.
//   bodySkin(mesh, who, u, light)   the same light and colour for arms, hands and feet of the mesh of figure.js.
//   Wobble(out)                 damped springs that turn head acceleration into three small shifts.
import * as T from '../../../../trees/vendor/three.module.min.js'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), num = v => v.toFixed(5)

// Melanin and blood of each person. Choices inside the ranges of Jacques: 1 to 6 % light, 11 to 16 % middle, 18 to 43 % dark skin.
export const PEOPLE_SKIN = { Ana: { mel: .0255, blood: .0102, oil: .5, pore: .55, fuzz: 1 }, Anya: { mel: .006, blood: .0112, oil: .42, pore: .4, fuzz: 1.1 }, Nell: { mel: .4, blood: .039, oil: .62, pore: .6, fuzz: .7 }, Jules: { mel: .052, blood: .0128, oil: .5, pore: .7, fuzz: 1 }, Ruth: { mel: .145, blood: .0255, oil: .5, pore: .8, fuzz: .9 }, Alma: { mel: .185, blood: .021, oil: .32, pore: .75, fuzz: .9 },
  Eli: { mel: .076, blood: .018, oil: .75, pore: .8, fuzz: .7 }, Leon: { mel: .021, blood: .0112, oil: .55, pore: .75, fuzz: .7 }, Omar: { mel: .125, blood: .024, oil: .6, pore: .9, fuzz: .7 }, Robin: { mel: .021, blood: .0158, oil: .62, pore: 1, fuzz: .7 }, Ian: { mel: .01, blood: .0112, oil: .35, pore: .85, fuzz: .8 }, Finn: { mel: .016, blood: .0128, oil: .4, pore: 1, fuzz: .8 } }

// Extinction of blood pigment with and without oxygen, cm-1 per mol/l, each 10 nm from 400 (compilation of S. Prahl, OMLC).
const HBO2 = [266232, 466840, 480360, 246072, 102580, 62816, 44480, 33209, 26629, 23684, 20933, 20035, 24202, 39957, 53236, 43016, 32613, 44496, 50104, 14401, 3200, 1506, 942, 610, 442, 368, 320, 294, 278, 276, 290]
const HB = [223296, 303956, 407560, 528600, 413280, 103292, 23389, 16156, 14550, 16684, 20862, 25774, 31590, 39036, 46592, 53412, 53788, 45072, 37020, 28324, 14677, 9444, 6510, 5149, 4345, 3750, 3227, 2795, 2408, 2052, 1794]
const EPI = .006, PATH = 3.0, RED = [610, 540, 460], GRAMS = 150 / 64500, VESSEL = .0006 // cm of epidermis; mean way through it in and out, in thicknesses (choice); wavelengths of the screen colours; mol/l of haemoglobin in blood; radius of a small vessel in cm: strong absorption uses only its outer part
const melanosome = l => 6.6e11 * l ** -3.33, flesh = l => .244 + 85.3 * Math.exp(-(l - 154) / 66.2), blood = (l, oxy) => { const i = clamp(Math.round((l - 400) / 10), 0, 30); const a = 2.303 * GRAMS * (oxy * HBO2[i] + (1 - oxy) * HB[i]), q = 2 * a * VESSEL; return a * (1 - Math.exp(-q)) / q }, spread = l => 46 * (l / 500) ** -1.421 // cm-1
const dull = (l, b, oxy) => b * blood(l, oxy) + (1 - b) * flesh(l) + 2.2 * Math.exp(-(((l - 462) / 40) ** 2)) // absorption of the dermis; the last term is yellow pigment (carotene), its amount is a choice
/** Share of light that comes back at one wavelength (nm). */
export function reflect(l, mel, b, oxy = .75) {
  const s = spread(l), a = s / (s + dull(l, b, oxy)), q = Math.sqrt(3 * (1 - a)), A = 3.25, back = .5 * a * (1 + Math.exp(-4 / 3 * A * q)) * Math.exp(-q) // dipole for a half space, index 1.4
  const x = (mel * melanosome(l) + (1 - mel) * flesh(l)) * EPI, dark = x * (1.8 + (PATH - 1.8) / (1 + 2 * x)), /* light with a long way is lost first, so the mean way becomes shorter */ top = .52 * s * EPI * (1 - Math.exp(-dark)) / dark // light that turns back inside the epidermis
  return top + back * (1 - top) ** 2 * Math.exp(-dark)
}
/** How far light goes sideways in the dermis, in mm, for red, green and blue. */
export const REACH = RED.map(l => 10 / Math.sqrt(3 * dull(l, .004, .75) * (spread(l) + dull(l, .004, .75))))
let tables
export function optics() {
  if (tables) return tables; const g = (l, m, a, b) => Math.exp(-.5 * ((l - m) / (l < m ? a : b)) ** 2), eye = [...Array(31).keys()].map(i => { const l = 400 + 10 * i; return [l, 1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)] }), white = [1, 2, 3].map(k => eye.reduce((s, e) => s + e[k], 0)), W = 32, H = 64
  const colour = new Float32Array(4 * W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const mel = .5 * (x / (W - 1)) ** 2, b = .1 * (y % 32 / 31) ** 2, oxy = y < 32 ? .92 : .35, XYZ = [0, 0, 0]; for (const e of eye) { const R = reflect(e[0], mel, b, oxy); for (let k = 0; k < 3; k++) XYZ[k] += R * e[k + 1] / white[k] } const [X, Y, Z] = [XYZ[0] * .9505, XYZ[1], XYZ[2] * 1.089]
    colour.set([3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .2040 * Y + 1.0570 * Z, 1].map(v => Math.max(0, v)), 4 * (y * W + x)) }
  // Sideways steps of light, from the normalised diffusion profile: 32 equal shares in distance and 8 directions, only the part across the light edge.
  const cdf = r => 1 - .25 * Math.exp(-r) - .75 * Math.exp(-r / 3), steps = []; for (let i = 0; i < 32; i++) { let lo = 0, hi = 40; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; cdf(m) < (i + .5) / 32 ? lo = m : hi = m } for (let j = 0; j < 8; j++) steps.push(lo * Math.cos((j + .5) * Math.PI / 8)) }
  const N = 64, C = 32, scatter = new Float32Array(4 * N * C); for (let y = 0; y < C; y++) for (let x = 0; x < N; x++) { const bend = .3 * (y / (C - 1)) ** 2, t = Math.acos(clamp(2 * x / (N - 1) - 1, -1, 1)), o = 4 * (y * N + x); for (let k = 0; k < 3; k++) { const d = REACH[k] / 3.5 * bend; let v = 0; for (const s of steps) v += Math.max(0, Math.cos(Math.min(Math.PI, Math.abs(t + s * d)))); scatter[o + k] = v / steps.length } scatter[o + 3] = 1 }
  return tables = { colour: { data: colour, width: W, height: H }, scatter: { data: scatter, width: N, height: C } }
}

/** A square of 20 mm of skin: pores, the net of fine lines between them, stubble. */
export function micro(size = 512) {
  let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647, h = new Float32Array(size * size), hair = new Float32Array(size * size), mm = size / 20, n = size - 1, put = (f, x, y, v) => { const k = (y & n) * size + (x & n); f[k] = v(f[k]) }
  const C = 30, pt = Array.from({ length: C * C }, () => [r(), r(), r()]), w = size / C; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const cx = Math.floor(x / w), cy = Math.floor(y / w); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = pt[(cy + j + C) % C * C + (cx + i + C) % C], dx = (cx + i + p[0] - x / w) * 1.25, dy = cy + j + p[1] - y / w, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d } else if (d < b) b = d } const e = b - a; h[y * size + x] = -.016 * Math.exp(-e * e * 70) + .007 * Math.min(1, e * 1.4) } // net of lines, 0.7 mm wide fields
  for (let i = 0; i < 430; i++) { const x = r() * size, y = r() * size, q = mm * (.09 + .13 * r() * r()), deep = .035 + .06 * r(), R = Math.ceil(q * 3.2); for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const d = Math.hypot(u + Math.floor(x) - x, (v + Math.floor(y) - y) * .8) / q; put(h, Math.floor(x) + u, Math.floor(y) + v, o => o - deep * Math.exp(-d * d) + .010 * Math.exp(-((d - 1.9) ** 2) * 2)) } }
  for (let i = 0; i < 260; i++) { const x = r() * size, y = r() * size, a = 1.57 + (r() - .5) * .9, L = mm * (.25 + .45 * r()), W = mm * .045; for (let t = 0; t < L; t += .5) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const px = x + Math.cos(a) * t, py = y + Math.sin(a) * t, X = Math.floor(px) + u, Y = Math.floor(py) + v, d = Math.hypot(X - px, Y - py) / W; put(hair, X, Y, o => Math.max(o, Math.exp(-d * d) * (1 - .5 * t / L))) } }
  const data = new Uint8Array(4 * size * size), at = (x, y) => h[(y & n) * size + (x & n)]; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const o = 4 * (y * size + x), dx = (at(x + 1, y) - at(x - 1, y)) * mm / 2, dy = (at(x, y + 1) - at(x, y - 1)) * mm / 2; data[o] = 127.5 + 127.5 * clamp(dx, -1, 1); data[o + 1] = 127.5 + 127.5 * clamp(dy, -1, 1); data[o + 2] = 255 * clamp(hair[y * size + x]); data[o + 3] = 255 * clamp(1 + at(x, y) * 9) } return { data, size }
}

export const GLSL = `
uniform sampler2D skColour, skScatter;
float sk_sat(float x){ return clamp(x, 0., 1.); }
// Colour of skin from melanin (0 to .5) and blood (0 to .1), blue: share of blood without oxygen.
vec3 sk_colour(float mel, float blood, float blue){ vec2 p = vec2((sqrt(clamp(mel * 2., 0., 1.)) * 31. + .5) / 32., (sqrt(clamp(blood * 10., 0., 1.)) * 31. + .5) / 64.); return mix(texture2D(skColour, p).rgb, texture2D(skColour, p + vec2(0., .5)).rgb, blue); }
// Light that enters near a point and leaves there. nl: cosine to the light for red, green and blue. bend: 1/mm.
vec3 sk_scatter(vec3 nl, float bend){ float v = (sqrt(clamp(bend / .3, 0., 1.)) * 31. + .5) / 32.; vec3 u = ((nl * .5 + .5) * 63. + .5) / 64.; return vec3(texture2D(skScatter, vec2(u.x, v)).r, texture2D(skScatter, vec2(u.y, v)).g, texture2D(skScatter, vec2(u.z, v)).b); }
vec3 sk_scatter1(float nl, float bend){ return texture2D(skScatter, vec2(((nl * .5 + .5) * 63. + .5) / 64., (sqrt(clamp(bend / .3, 0., 1.)) * 31. + .5) / 32.)).rgb; }
// Light through a part that is mm thick.
vec3 sk_through(float mm){ return exp(-mm / vec3(${REACH.map(num)})); }
// The edge of a shadow: s goes from 0 to 1 over a zone of about 4 mm. Red goes further into the shadow.
vec3 sk_edge(float s){ return mix(vec3(s), smoothstep(vec3(0., .10, .15), vec3(.86, .93, .95), vec3(s)), .6); }
// Light that bounces inside a hollow keeps the colour of the skin.
vec3 sk_hollow(float x, vec3 c){ vec3 a = 2.0404 * c - .3324, b = -4.7951 * c + .6417, d = 2.7552 * c + .6903; return max(vec3(x), ((x * a + b) * x + d) * x); }
float sk_lobe(float nh, float nl, float nv, float r){ float a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159 * d * d) * .5 / max(nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2), 1e-4); }
// Two lobes: a wide one from the dry surface and a tight one from the film of oil and water.
float sk_gloss(vec3 n, vec3 v, vec3 l, float r, float film){ vec3 h = normalize(v + l); float nh = sk_sat(dot(n, h)), nl = sk_sat(dot(n, l)), nv = max(dot(n, v), .02), f = .028 + .972 * pow(1. - sk_sat(dot(v, h)), 5.); return nl * f * mix(sk_lobe(nh, nl, nv, min(1., r * 1.3)), sk_lobe(nh, nl, nv, r * .72), film); }
// Fine hairs that stand off the skin: one bounce in a thin layer, more light when the way through the layer is long.
float sk_fuzz(vec3 n, vec3 v, vec3 l, float dense){ float nl = sk_sat((dot(n, l) + .22) / 1.22), nv = max(abs(dot(n, v)), .06), c = dot(l, v); float phase = .84 / pow(1.16 + .8 * c, 1.5); return phase * .25 * nl / (nl + nv) * (1. - exp(-dense * (1. / max(nl, .06) + 1. / nv))); }
float sk_env(float nv, float r){ vec4 q = r * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; vec2 k = vec2(-1.04, 1.04) * a + q.zw; return .028 * k.x + k.y; }
float sk_hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sk_noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sk_hash(i), sk_hash(i + vec2(1, 0)), f.x), mix(sk_hash(i + vec2(0, 1)), sk_hash(i + vec2(1, 1)), f.x), f.y); }
// Drops of sweat on a net of cells. mm: place on the skin. Returns slope (xy) and cover (z).
vec3 sk_drops(vec2 mm, float sweat){ vec3 o = vec3(0.); for (int k = 0; k < 2; k++) { float w = k == 0 ? 3.1 : 1.7; vec2 q = mm / w + float(k) * 17.3, i = floor(q); float a = sk_hash(i), b = sk_hash(i + 31.7), r = (.10 + .24 * b * b) * smoothstep(a, a + .25, sweat * .62); vec2 d = (q - i - vec2(.35 + .3 * b, .35 + .3 * a)) / max(r, 1e-3); d.y *= .85; float e = dot(d, d); if (r > .02 && e < 1.) o = vec3(-d * .9 / sqrt(1.3 - e), 1.); } return o; }
`
/** The same functions for WebGPU. t, s: the tables of optics() as filterable textures (rgba16float) and a linear sampler that clamps. */
export const WGSL = `
fn sk_sat(x: f32) -> f32 { return clamp(x, 0.0, 1.0); }
fn sk_colour(t: texture_2d<f32>, s: sampler, mel: f32, blood: f32, blue: f32) -> vec3f { let p = vec2f((sqrt(clamp(mel * 2.0, 0.0, 1.0)) * 31.0 + 0.5) / 32.0, (sqrt(clamp(blood * 10.0, 0.0, 1.0)) * 31.0 + 0.5) / 64.0); return mix(textureSampleLevel(t, s, p, 0.0).rgb, textureSampleLevel(t, s, p + vec2f(0.0, 0.5), 0.0).rgb, blue); }
fn sk_scatter(t: texture_2d<f32>, s: sampler, nl: vec3f, bend: f32) -> vec3f { let v = (sqrt(clamp(bend / 0.3, 0.0, 1.0)) * 31.0 + 0.5) / 32.0; let u = ((nl * 0.5 + 0.5) * 63.0 + 0.5) / 64.0; return vec3f(textureSampleLevel(t, s, vec2f(u.x, v), 0.0).r, textureSampleLevel(t, s, vec2f(u.y, v), 0.0).g, textureSampleLevel(t, s, vec2f(u.z, v), 0.0).b); }
fn sk_scatter1(t: texture_2d<f32>, s: sampler, nl: f32, bend: f32) -> vec3f { return textureSampleLevel(t, s, vec2f(((nl * 0.5 + 0.5) * 63.0 + 0.5) / 64.0, (sqrt(clamp(bend / 0.3, 0.0, 1.0)) * 31.0 + 0.5) / 32.0), 0.0).rgb; }
fn sk_through(mm: f32) -> vec3f { return exp(-mm / vec3f(${REACH.map(num)})); }
fn sk_edge(s: f32) -> vec3f { return mix(vec3f(s), smoothstep(vec3f(0.0, 0.10, 0.15), vec3f(0.86, 0.93, 0.95), vec3f(s)), 0.6); }
fn sk_hollow(x: f32, c: vec3f) -> vec3f { let a = 2.0404 * c - 0.3324; let b = -4.7951 * c + 0.6417; let d = 2.7552 * c + 0.6903; return max(vec3f(x), ((x * a + b) * x + d) * x); }
fn sk_lobe(nh: f32, nl: f32, nv: f32, r: f32) -> f32 { let a = r * r; let a2 = a * a; let d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d) * 0.5 / max(nl * sqrt(nv * nv * (1.0 - a2) + a2) + nv * sqrt(nl * nl * (1.0 - a2) + a2), 1e-4); }
fn sk_gloss(n: vec3f, v: vec3f, l: vec3f, r: f32, film: f32) -> f32 { let h = normalize(v + l); let nh = sk_sat(dot(n, h)); let nl = sk_sat(dot(n, l)); let nv = max(dot(n, v), 0.02); let f = 0.028 + 0.972 * pow(1.0 - sk_sat(dot(v, h)), 5.0); return nl * f * mix(sk_lobe(nh, nl, nv, min(1.0, r * 1.3)), sk_lobe(nh, nl, nv, r * 0.72), film); }
fn sk_fuzz(n: vec3f, v: vec3f, l: vec3f, dense: f32) -> f32 { let nl = sk_sat((dot(n, l) + 0.22) / 1.22); let nv = max(abs(dot(n, v)), 0.06); let c = dot(l, v); let phase = 0.84 / pow(1.16 + 0.8 * c, 1.5); return phase * 0.25 * nl / (nl + nv) * (1.0 - exp(-dense * (1.0 / max(nl, 0.06) + 1.0 / nv))); }
fn sk_env(nv: f32, r: f32) -> f32 { let q = r * vec4f(-1.0, -0.0275, -0.572, 0.022) + vec4f(1.0, 0.0425, 1.04, -0.04); let a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; let k = vec2f(-1.04, 1.04) * a + q.zw; return 0.028 * k.x + k.y; }
fn sk_hash(p0: vec2f) -> f32 { var p = fract(p0 * vec2f(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
fn sk_noise(p: vec2f) -> f32 { let i = floor(p); var f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sk_hash(i), sk_hash(i + vec2f(1.0, 0.0)), f.x), mix(sk_hash(i + vec2f(0.0, 1.0)), sk_hash(i + vec2f(1.0, 1.0)), f.x), f.y); }
fn sk_drops(mm: vec2f, sweat: f32) -> vec3f { var o = vec3f(0.0); for (var k = 0; k < 2; k++) { let q = mm / select(1.7, 3.1, k == 0) + f32(k) * 17.3; let i = floor(q); let a = sk_hash(i); let b = sk_hash(i + 31.7); let r = (0.10 + 0.24 * b * b) * smoothstep(a, a + 0.25, sweat * 0.62); var d = (q - i - vec2f(0.35 + 0.3 * b, 0.35 + 0.3 * a)) / max(r, 1e-3); d.y *= 0.85; let e = dot(d, d); if (r > 0.02 && e < 1.0) { o = vec3f(-d * 0.9 / sqrt(1.3 - e), 1.0); } } return o; }
`
const size2 = 'vec2(584., 292.)' // mm of skin for the whole picture (measured: 0.28 to 0.30 mm for each point of 1024 on the face)
const LIGHT = light => `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
// Soft shadow: points on a spiral, turned by a different angle in each picture point, so that no stripes show.
uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
// skNear: is the place 5 mm nearer to the light lit? Only then light can come under the skin into a part that turns away from the light.
float skSoft(sampler2D m, vec2 size, float strength, float bias, float radius, vec4 c){ vec3 to = normalize(skL - skN0 * dot(skN0, skL) + 1e-4) * .005 + skN0 * .0015; vec4 e = c + directionalShadowMatrix[0] * vec4((to * mat3(viewMatrix)), 0.); skNear = 0.; for (int i = 0; i < 4; i++) skNear += .25 * texture2DCompare(m, e.xy + (vec2(i & 1, i >> 1) - .5) * radius / size, e.z + bias);
  vec3 p = c.xyz / c.w; p.z += bias; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1. || p.z > 1.) return 1.; float t = 6.283 * fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))), s = 0.; const int N = ${light ? 7 : 14};
  for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)) * radius * 1.25, a = float(i) * 2.39996 + t; s += texture2DCompare(m, p.xy + r * vec2(cos(a), sin(a)) / size, p.z); } return mix(1., s / float(N), strength); }
#endif
void skDirect(const in IncidentLight dl, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r){
  vec3 l = dl.direction, c = dl.color * RECIPROCAL_PI; float n0 = dot(skN0, l), n1 = dot(skN1, l), hole = smoothstep(.0, .42, skSky), s = mix(skNear, skShadow, smoothstep(-.06, .22, n0));
  vec3 plain = vec3(max(0., n1)) * s, under = ${light ? 'sk_scatter1(mix(n0, n1, .55), vBend)' : 'sk_scatter(vec3(mix(n0, n1, .35), mix(n0, n1, .68), mix(n0, n1, .85)), vBend)'} * sk_edge(s);
  r.directDiffuse += c * skTint * mix(plain, under, show.x) * hole;
  r.directDiffuse += c * skTint * sk_through(vSoft.x) * sk_sat((-n0 + .35) / 1.35) * 2.2 * show.x;
  r.directSpecular += dl.color * sk_gloss(skNs, gv, l, skRough, skFilm) * s * skCav * hole;
  r.directSpecular += dl.color * sk_fuzz(skN0, gv, l, .020 * skFuzz) * mix(vec3(.70, .60, .54), vec3(.92, .84, .78), skTint.r) * s * hole; }
void skIndirect(const in vec3 irr, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r){
  float x = smoothstep(.03, .74, skSky); r.indirectDiffuse += irr * RECIPROCAL_PI * skTint * mix(vec3(x), sk_hollow(x, skTint), show.x);
  vec3 q = reflect(-gv, skNs); float nv = sk_sat(dot(skNs, gv)); vec3 e = vec3(0.);
  #if NUM_HEMI_LIGHTS > 0
  for (int i = 0; i < NUM_HEMI_LIGHTS; i++) e += mix(hemisphereLights[i].groundColor, hemisphereLights[i].skyColor, smoothstep(-.7, .9, dot(q, hemisphereLights[i].direction)));
  #endif
  r.indirectSpecular += (e + ambientLightColor) * RECIPROCAL_PI * (sk_env(nv, skRough) * mix(1., 1.5, skFilm) + .05 * skFuzz * pow(1. - nv, 4.)) * x * x * skCav; }
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct skDirect
#define RE_IndirectDiffuse skIndirect
`
const PARS = light => `
uniform sampler2D lines, own, zones, tiny; uniform float age, wet, flush, tired, pale, gape, cold, sweat, dry; uniform vec4 show; uniform vec4 base; uniform vec2 self; uniform vec3 hairs, lipColour; uniform float beardy;
varying vec2 vFold; varying vec4 vKind, vSoft; varying vec3 vRest; varying float vBend;
vec3 mask, lineMap, mine, zone, skTint, skN0, skN1, skNs; vec2 amp; float skMel, skFilm, skRough, skSky, skCav, skFuzz, skShadow, skNear, skLip; vec3 skL;
float skHeight(vec2 p){ vec3 b = texture2D(lines, p).rgb; float h = -(b.r * amp.x + b.g * amp.y) * .9; if (p.x < .5) h += (texture2D(own, vec2(p.x * 2., p.y)).b - .5) * show.y; return h; }
${LIGHT(light)}`
const SURFACE = light => `
  float skin = step(vKind.x, .5), front = step(vMapUv.x, .5), breakup = sk_noise(vMapUv * vec2(150., 75.) + self * 9.); vec2 warp = (vec2(sk_noise(vMapUv * vec2(44., 22.) + self * 31.), sk_noise(vMapUv * vec2(44., 22.) + self * 57. + 9.)) - .5) * vec2(.010, .020) * smoothstep(.0, .03, abs(vMapUv.x - .5)), lp = vMapUv + warp;
  mask = texture2D(map, vMapUv).rgb; lineMap = texture2D(lines, lp).rgb; lineMap.b = texture2D(lines, vMapUv).b; mine = mix(vec3(.5), texture2D(own, vec2(vMapUv.x * 2., vMapUv.y)).rgb, front); zone = mix(vec3(.3, .16, .1), texture2D(zones, vec2(vMapUv.x * 2., vMapUv.y)).rgb, front); mine.rg = mix(vec2(.5), mine.rg, show.z);
  amp = (smoothstep(vec2(.03, .04), vec2(.34, .40), vFold) + age * vec2(.30, .24)) * (.55 + .75 * breakup); float lip = smoothstep(.30, .92, texture2D(map, vMapUv, 2.4).g + .16 * (sk_noise(vMapUv * vec2(300., 150.)) - .5) + .10 * (sk_noise(vMapUv * vec2(90., 60.)) - .5)) * skin, m = mine.r * 2. - 1., b = mine.g * 2. - 1.; skLip = lip;
  // state: heat and effort open the vessels, danger closes them, cold makes nose and ears red
  float hot = .62 * zone.b * flush + .07 * flush, blood = base.y * exp(mix(2.7, 2., smoothstep(.02, .13, base.x)) * b) * (1. + 4.5 * hot + 2.6 * cold * smoothstep(.5, .9, zone.b)) * (1. - .72 * pale) * (1. - .35 * cold * (1. - zone.b)); skMel = base.x * exp(mix(3.2, 1.1, smoothstep(.02, .13, base.x)) * m) + .3 * max(0., m - .45);
  float under = smoothstep(.53, .40, mask.r) * front * (1. - lip) * smoothstep(-.042, -.028, vRest.y - uEye.y) * smoothstep(.030, .018, vRest.y - uEye.y); blood += under * (.0015 + .010 * tired); float blue = clamp(.10 + under * (.16 + .6 * tired) + .25 * pale, 0., 1.);
  float deepLip = smoothstep(.02, .30, base.x); skMel = mix(skMel, skMel * mix(.35, .62, deepLip) + .012 + .18 * base.x, lip); blood = mix(blood, mix(.075, .085, deepLip) * (1. - .45 * age) * (1. - .6 * pale) * (1. + .5 * flush) * (.6 + .55 * sk_noise(vMapUv * vec2(420., 60.)) + .35 * sk_noise(vMapUv * vec2(60., 45.))), lip);
  skTint = sk_colour(skMel, blood, blue) * mix(vec3(1.), mix(lipColour, vec3(.93, .86, .98), deepLip), lip); float worn = clamp(lineMap.r * amp.x + lineMap.g * amp.y, 0., 1.); skTint *= mix(vec3(1.), vec3(.80, .66, .60), worn);
  // hair in the skin
  vec2 mm = vMapUv * ${size2}; vec4 p1 = texture2D(tiny, mm / 20. + self);
  vec3 tuft = hairs * (.7 + .6 * sk_noise(vMapUv * vec2(900., 260.))); skTint = mix(skTint, hairs, mask.b * base.w); float scalp = max(0., lineMap.b - .5) * 2. * (1. - .8 * age * smoothstep(.02, .06, vRest.x)), beard = min(lineMap.b, .5) * 2. * (1. - step(.5, lineMap.b)) * beardy;
  skTint = mix(skTint, tuft, scalp * .93); float far = smoothstep(.25, .9, length(fwidth(mm)) * 2.); skTint = mix(skTint, mix(skTint, hairs, .55) * vec3(.86, .90, .95), clamp(beard * .8, 0., .5)); skTint = mix(skTint, hairs, clamp(beard * 2.2, 0., 1.) * mix(p1.b, .10, far));
  if (vKind.x > .5 && vKind.x < 1.5) { float deep = smoothstep(.02, .06, vKind.w); skTint = mix(skTint * .2 + vec3(.40, .13, .11), vec3(.16, .035, .03), deep) * mix(1., .25, deep); } else if (vKind.x > 1.5) skTint = mix(skTint, vec3(.52, .20, .17), .8);
  skSky = vKind.x < .5 ? mix(vKind.z, max(vKind.z, .24 + .4 * gape), lip) : 1.; diffuseColor.rgb = skTint;`
const NORMALS = light => `
  skN0 = normal; skN1 = normal; skNs = normal; skCav = 1.; float grease = zone.r * base.z * 2.; skFilm = clamp(.10 + .5 * grease * (1. - dry) + .9 * sweat, 0., .95); float patchy = sk_noise(mm / 1.9) * .6 + sk_noise(mm / 5.3 + 4.) * .6; skFilm *= mix(.35 + .9 * patchy * patchy, 1., sweat) * smoothstep(-.42, -.04, mine.b - .5); skRough = mix(.54, .40, clamp(grease * .7 - .3 * dry, 0., 1.)) + .10 * (.6 - patchy) * (1. - sweat); skRough = mix(skRough, .30, clamp(sweat * zone.r * 1.2, 0., 1.)); skFuzz = show.w * uFuzz * (1. - scalp) * (1. - lip) * (.5 + .9 * smoothstep(-.02, -.09, vRest.x - uEye.x) * step(uEye.y - .11, vRest.y)) * (.55 + .9 * sk_noise(mm * vec2(3.2, .9)));
  if (skin > .5) { vec2 px = dFdx(vMapUv), py = dFdy(vMapUv); float h0 = skHeight(lp); vec2 dh = ${light ? 'vec2(dFdx(h0), dFdy(h0))' : 'vec2(skHeight(lp + px) - h0, skHeight(lp + py) - h0)'}; dh *= smoothstep(.0, .004, abs(vMapUv.x - .5));
    // pores and fine lines: deeper where the skin gets shorter, flat where it is stretched
    float tight = clamp(1. + 5. * max(vFold.x, vFold.y) + 3. * min(0., min(vFold.x, vFold.y)), .35, 2.4), fine = (.34 + 1.5 * zone.g * uPore + .25 * age) * tight * show.y * (1. - .5 * lip); vec4 d1 = p1;
    ${light ? '' : 'const mat2 R = mat2(.8, -.6, .6, .8); vec4 d2 = texture2D(tiny, R * mm / 27.4 + self.yx + .37); d2.xy = (d2.xy - .5) * R + .5; d1 = mix(p1, d2, smoothstep(.38, .62, sk_noise(mm / 6.)));'}
    vec2 g = (d1.xy * 2. - 1.) * fine; if (lip > .01) g.x += lip * .95 * show.y * (sk_noise(vec2(mm.x * 1.5 + 2. * sk_noise(mm * .3), mm.y * .16)) - .5) * (1.6 - wet);
    float drop = 0.; ${light ? '' : 'if (sweat > .02 && lip < .5) { vec3 w = sk_drops(mm, sweat * smoothstep(.22, .6, zone.r) * (1. - scalp)); float seen = 1. - smoothstep(.4, 1.3, length(fwidth(mm))); g += w.xy * .75 * seen; drop = w.z * seen; }'}
    dh += vec2(dot(g, px * ${size2}), dot(g, py * ${size2})); skCav = mix(1., d1.a, clamp(fine * .8, 0., 1.)) * (1. - .5 * worn); float hole = (1. - d1.a) * clamp(fine, 0., 1.4) * (1. - lip); skTint *= 1. - vec3(.20, .27, .30) * hole * (.4 + 1.2 * patchy); diffuseColor.rgb = skTint;
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2) * .001; skN1 = normalize(abs(det) * normal - grad); skNs = skN1;
    float lost = smoothstep(.08, .6, length(fwidth(mm)) * .5); skRough = sqrt(skRough * skRough + .06 * lost * fine); skRough = mix(skRough, mix(.60, .44, wet), lip); skFilm = mix(skFilm, .04 + .22 * wet, lip); if (drop > .5) { skRough = .14; skFilm = .9; skCav = 1.; } skRough += .2 * mask.b + .2 * scalp; }
  else { skRough = .24; skFilm = .7; skFuzz = 0.; } normal = skN1;`

/** Attributes that the material needs. info: skin.bin (4 numbers for each point). */
export function skinPoints(face, info) {
  const { n, all, rest, nor, common: { a } } = face, soft = new Float32Array(4 * all), bend = new Float32Array(all), sum = new Float32Array(n), w = new Float32Array(n), T = a.tri, at = i => i < n ? i : a.dup[i - n], ear = 1 / face.size / 100
  const add = (i, j) => { const o = 3 * i, q = 3 * j, x = rest[q] - rest[o], y = rest[q + 1] - rest[o + 1], z = rest[q + 2] - rest[o + 2], l2 = x * x + y * y + z * z; if (l2 < 1e-10) return; sum[i] += Math.abs((nor[q] - nor[o]) * x + (nor[q + 1] - nor[o + 1]) * y + (nor[q + 2] - nor[o + 2]) * z) / l2; w[i]++ }
  for (let t = 0; t < T.length; t += 3) { const q = [at(T[t]), at(T[t + 1]), at(T[t + 2])]; for (let k = 0; k < 3; k++) { add(q[k], q[(k + 1) % 3]); add(q[(k + 1) % 3], q[k]) } }
  let c = sum.map((v, i) => w[i] ? v / w[i] / 1000 : 0); for (let it = 0; it < 2; it++) { const s = c.map(v => v * 2), k = new Float32Array(n).fill(2); for (let t = 0; t < T.length; t += 3) { const q = [at(T[t]), at(T[t + 1]), at(T[t + 2])]; for (let e = 0; e < 3; e++) { s[q[e]] += c[q[(e + 1) % 3]]; k[q[e]]++ } } c = s.map((v, i) => v / k[i]) }
  for (let i = 0; i < all; i++) { const j = at(i); bend[i] = Math.min(.3, c[j]); const back = rest[3 * j] < face.eyes[0].at[0] - .07; soft.set([info[4 * j] / 10 * (back ? .45 : .8), info[4 * j + 1] / 255, info[4 * j + 2] / 255, info[4 * j + 3] / 255], 4 * i) } return { soft, bend } // the ears of the source are about twice as thick as real ears
}

let common
const share = () => common ??= (() => { const { colour, scatter } = optics(), half = (t, wrap) => { const d = new T.DataTexture(Uint16Array.from(t.data, v => T.DataUtils.toHalfFloat(v)), t.width, t.height, T.RGBAFormat, T.HalfFloatType); d.minFilter = d.magFilter = T.LinearFilter; d.needsUpdate = true; return d }, m = micro(), tiny = new T.DataTexture(m.data, m.size, m.size, T.RGBAFormat); tiny.wrapS = tiny.wrapT = T.RepeatWrapping; tiny.minFilter = T.LinearMipmapLinearFilter; tiny.magFilter = T.LinearFilter; tiny.generateMipmaps = true; tiny.anisotropy = 4; tiny.needsUpdate = true; return { colour: half(colour), scatter: half(scatter), tiny } })()

/** Uniforms of the skin of one person. show: light under the surface, relief, marks, fuzz (0 to 1 each). */
export function skinUniforms(who, own, zones, lines) {
  const p = PEOPLE_SKIN[who.name] ?? PEOPLE_SKIN.Ana, t = share(); let h = 0; for (const c of who.name) h = h * 31 + c.charCodeAt() | 0; const q = Math.abs(h)
  return { skColour: { value: t.colour }, skScatter: { value: t.scatter }, tiny: { value: t.tiny }, own: { value: own }, zones: { value: zones }, lines: { value: lines }, show: { value: new T.Vector4(1, 1, 1, 1) }, base: { value: new T.Vector4(p.mel, p.blood, p.oil, who.form === 'M' ? .95 : .8) }, self: { value: new T.Vector2(q % 97 / 97, q % 89 / 89) }, uFuzz: { value: p.fuzz }, uPore: { value: p.pore }, uEye: { value: new T.Vector2() }, wob: { value: [0, 1, 2].map(() => new T.Vector3()) }, cold: { value: 0 }, sweat: { value: 0 }, dry: { value: 0 }, live: { value: 1 } }
}
/** u: uniforms of skinUniforms and of head.js together. look: { hairs, beard }. light: the cheaper level. */
export function skinMaterial(map, u, { hairs, beard, lips = [1, .93, .93], light = false }) {
  const m = new T.MeshStandardMaterial({ map, side: T.DoubleSide }), own = { hairs: { value: new T.Vector3(...hairs) }, beardy: { value: beard }, lipColour: { value: new T.Vector3(...lips) } }
  m.onBeforeCompile = c => { Object.assign(c.uniforms, u, own)
    c.vertexShader = c.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 fold; attribute vec4 kind, soft; attribute float bend; uniform mat4 chest; uniform vec3 wob[3]; varying vec2 vFold; varying vec4 vKind, vSoft; varying vec3 vRest; varying float vBend;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nobjectNormal = mix(objectNormal, mat3(chest) * objectNormal, kind.y);`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest = position; vFold = fold; vKind = kind; vSoft = soft; vBend = bend; transformed += wob[0] * soft.y + wob[1] * soft.z + wob[2] * soft.w; transformed = mix(transformed, (chest * vec4(transformed, 1.)).xyz, kind.y);`)
    c.fragmentShader = c.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\nuniform float uFuzz, uPore; uniform vec2 uEye;`).replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n' + PARS(light))
      .replace('#include <map_fragment>', SURFACE(light)).replace('#include <normal_fragment_maps>', NORMALS(light))
      .replace('#include <lights_fragment_begin>', lights()) }
  m.customProgramCacheKey = () => 'skin' + light; return m
}

const lights = () => T.ShaderChunk.lights_fragment_begin.replaceAll('directLight.color *= ( directLight.visible && receiveShadow )', 'skL = directLight.direction; skShadow = ( directLight.visible && receiveShadow )').replaceAll('getShadow( directionalShadowMap', 'skSoft( directionalShadowMap').replace(/(LightInfo\( [^;]*directLight \);)/g, '$1 skShadow = skNear = 1.;')

/** Give the bare skin of the body mesh of figure.js (neck, arms, hands, feet) the colour and the light of the face. Its picture only changes the colour a little: nails, knuckles, folds. Clothes keep their own light. u: uniforms of the head. */
/** Other colours for the light cloth of the source picture; its folds stay. Linear. Ana, 2026-12-22: clothes of an adult at work, not a school shirt. */
export const DYE = { Ana: { shirt: [.030, .042, .075], trousers: [.105, .098, .092] } }
const DYED = d => `float hue = (pic.r - pic.b) / max(wash, .01); bool shoe = vPart > 4.5, bareArm = vPart < 1.5; if (bareArm && live > .5) skIs = 1.; if (skIs > .5 && !bareArm) skIs = 0.;
  if (shoe) diffuseColor.rgb = vec3(.030, .017, .012); else if (!bareArm) { float low = vPart > 2.5 ? 1. : 0., l = dot(pic, vec3(.3, .6, .1)); float old = abs(vFlesh.y - 1127. + 16.5 * vFlesh.x / max(length(vFlesh.xz), 1.)); l = mix(l, max(l, .52), smoothstep(.45, .60, hue) * smoothstep(960., 1000., vFlesh.y) * (1. - smoothstep(1190., 1230., vFlesh.y))); l = mix(l, .58, (1. - smoothstep(34., 48., old)) * (1. - smoothstep(170., 200., abs(vFlesh.z)))); /* the painted belt becomes shirt */
    l = clamp(l, .30, vPart > 2.5 ? .90 : hue < .20 ? .60 : .72); vec3 cloth = mix(vec3(${d.shirt.map(num3)}) * pow(l / .60, 1.5), vec3(${d.trousers.map(num3)}) * pow(l / .72, 1.6), low); diffuseColor.rgb = cloth; }`
/** Cloth: height in mm at a place of the rest shape (mm), and its shade: weave, side seams, stitches at the hem, folds at elbow, waist, hip and knee. Choices. The same rules in WGSL: src/engine/ana/skin.js. */
const CLOTH = `vec2 cloth3(vec3 p, float part, float hem, float fine) {
  float arm = smoothstep(185., 205., abs(p.z)) * smoothstep(960., 1000., p.y), turn = atan(p.z, p.x), n = sk_noise(vec2(p.y / 31. + 7., turn * 5. + p.x / 60.)), h = 0., s = 1.; bool shirt = abs(part - 2.) < .5, legs = abs(part - 3.) < .5;
  float along = arm > .5 || p.y < 900. ? p.x + p.z : turn * 150.; h += fine * .035 * sin(6.2832 * (along + p.y) / (legs ? 1.7 : 1.25));
  if (shirt) { float elbow = arm * smoothstep(1062., 1078., p.y) * (1. - smoothstep(1110., 1175., p.y)); h += elbow * 1.1 * (.5 + n) * pow(.5 + .5 * sin((p.y + .55 * p.x + 16. * n) / 5.2), 2.);
    float waist = (1. - arm) * (smoothstep(1100., 1112., p.y) * (1. - smoothstep(1150., 1215., p.y)) + .6 * smoothstep(1040., 1075., p.y) * (1. - smoothstep(1096., 1104., p.y))); h += waist * .9 * (.4 + n) * sin(turn * 31. + 6. * n + p.y / 40.);
    float side = (1. - arm) * exp(-pow((p.x + 6.) / 1.1, 2.)) * smoothstep(1000., 1040., p.y) * (1. - smoothstep(1290., 1330., p.y)); h -= .45 * side; s *= 1. - .35 * side; }
  if (legs) { float knee = smoothstep(455., 500., p.y) * (1. - smoothstep(540., 600., p.y)) * (1. - smoothstep(-25., 25., p.x)); h += knee * 1.3 * (.4 + n) * pow(.5 + .5 * sin((p.y + .4 * abs(p.z) + 20. * n) / 6.5), 2.);
    float hip = smoothstep(840., 870., p.y) * (1. - smoothstep(900., 960., p.y)) * smoothstep(20., 60., p.x); h += hip * .8 * (.4 + n) * sin((p.y - .7 * abs(p.z) + 14. * n) / 7.);
    float side = exp(-pow((p.x + 12.) / 1.2, 2.)) * smoothstep(0., 1., (abs(p.z) - 110.) / 20.) * (1. - smoothstep(930., 970., p.y)); h -= .45 * side; s *= 1. - .35 * side; }
  if (shirt && hem < 40.) { float line = exp(-pow((hem - 7.) / .7, 2.)), dash = smoothstep(-.3, .1, sin(6.2832 * along / 2.6)); h -= .25 * line * mix(1., dash, fine); s *= 1. - .25 * line * mix(.6, dash, fine); }
  return vec2(h, s); }
vec3 bumped(vec3 n, vec3 p, float h) { vec3 a = dFdx(p), b = dFdy(p), u = cross(b, n), v = cross(n, a); float d = dot(a, u); return normalize(abs(d) * n - sign(d) * (dFdx(h) * u + dFdy(h) * v) * .001); }`
const num3 = v => v.toFixed(4)
export function bodySkin(mesh, who, u, light) {
  const a = mesh.userData, g = mesh.geometry, at = new Float32Array(4 * a.n), dye = DYE[who.name]
  if (dye && a.sewn) { const c = g.attributes.color; for (let i = a.sewn; i < a.n; i++) { const own = a.dye?.[i]; if (own === 1) continue; const l = .3 * a.tint[3 * i] + .6 * a.tint[3 * i + 1] + .1 * a.tint[3 * i + 2]; c.setXYZ(i, ...(own === 2 ? dye.trousers.map(v => v * (l / .72) ** 1.6) : dye.shirt.map(v => v * (l / .6) ** 1.5))) } c.needsUpdate = true }
  if (!a.flesh) return; for (let i = 0; i < a.n; i++) { for (let k = 0; k < 3; k++) at[4 * i + k] = a.pos[3 * i + k] * who.len * 1000; at[4 * i + 3] = a.flesh[i] } g.setAttribute('flesh', new T.BufferAttribute(at, 4)); g.setAttribute('part', new T.BufferAttribute(Float32Array.from({ length: 2 * a.n }, (_, i) => i % 2 ? a.hem?.[i >> 1] ?? 51 : a.part?.[i >> 1] ?? 0), 2))
  a.lists.forEach(([l, list], k) => { if (l >= 8 || !list.some(i => a.flesh[i])) return; const m = mesh.material[k], mean = { value: middle(m.map?.image, a, list) }
    m.onBeforeCompile = c => { Object.assign(c.uniforms, u, { fleshMean: mean })
      c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 flesh; attribute vec2 part; varying vec4 vFlesh; varying float vPart, vHem;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlesh = flesh; vPart = part.x; vHem = part.y;')
      c.fragmentShader = c.fragmentShader.replace('#include <common>', `#include <common>\n${GLSL}\nuniform float uPore; varying vec4 vFlesh; varying float vPart, vHem;\n${CLOTH}`).replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>
uniform sampler2D tiny; uniform vec4 base, show; uniform vec2 self; uniform vec3 fleshMean; uniform float age, flush, pale, cold, sweat, dry, live;
vec3 skTint, skN0, skN1, skNs; float skFilm, skRough, skSky, skCav, skFuzz, skShadow, skNear, skIs; vec3 skL; const float vBend = .07; const vec4 vSoft = vec4(12.);\n${LIGHT(light)}
void skDirect2(const in IncidentLight dl, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r){ if (skIs > .5) skDirect(dl, gp, gn, gv, cn, m, r); else { IncidentLight d = dl; d.color *= skShadow; RE_Direct_Physical(d, gp, gn, gv, cn, m, r); } }
void skIndirect2(const in vec3 irr, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r){ if (skIs > .5) skIndirect(irr, gp, gn, gv, cn, m, r); else RE_IndirectDiffuse_Physical(irr, gp, gn, gv, cn, m, r); }
#undef RE_Direct
#undef RE_IndirectDiffuse
#define RE_Direct skDirect2
#define RE_IndirectDiffuse skIndirect2`).replace('#include <color_fragment>', `
  skIs = 0.; vec3 pic = ${m.map ? 'texture2D(map, vMapUv).rgb' : 'vec3(1.)'}; float wash = max(pic.r, max(pic.g, pic.b));
  bool metal = (pic.r - pic.b) / max(wash, .01) < .34 && vFlesh.w > .75; /* the watch in the picture */ if (vFlesh.w > .75 && ${m.map ? '!metal' : 'true'}) skIs = 1.; else if (vFlesh.w > .3 && wash > .05 && pic.r > pic.g * 1.18 && pic.g > pic.b * 1.04 && (pic.r - pic.b) / wash > .38) skIs = 1.; skIs *= live;
  #include <color_fragment>
  ${m.map && DYE[who.name] ? DYED(DYE[who.name]) : ''}
  ${m.map ? 'if (metal && live > .5) diffuseColor.rgb = pic * .7;' : ''}
  if (skIs > .5) { vec3 rel = clamp(pic / fleshMean, .35, 1.7); float grey = dot(rel, vec3(.3, .6, .1)), red = clamp(rel.r / max(rel.g, .05) - 1., -.4, .8), blot = sk_noise(vFlesh.xy / 21. + vFlesh.z / 17.) - .5;
    float blood = base.y * 1.15 * (1. + 1.6 * red + .5 * blot + .6 * flush) * (1. - .6 * pale) * (1. + .5 * cold), mel = base.x * mix(1.15, 1., smoothstep(.6, 1.2, grey)); skTint = sk_colour(mel, blood, .12 + .2 * pale) * mix(1., clamp(grey, .4, 1.25), .75); diffuseColor.rgb = skTint; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 weave = cloth3(vFlesh.xyz, vPart, vHem, 1. - smoothstep(.25, .6, length(dFdx(vFlesh.xyz)) + length(dFdy(vFlesh.xyz)))); vec3 nc = bumped(normal, -vViewPosition, weave.x); if (skIs < .5 && vPart > 1.5 && vPart < 3.5) { normal = nc; diffuseColor.rgb *= weave.y; } }
  skN0 = skN1 = skNs = normal; skCav = 1.; skSky = 1.; skFuzz = show.w * .5; skFilm = clamp(.12 + .4 * sweat, 0., .8); skRough = mix(.52, .36, sweat * .7);
  if (skIs > .5) { vec3 dx = dFdx(vFlesh.xyz), dy = dFdy(vFlesh.xyz), side = abs(cross(dx, dy)); vec2 q = side.x > side.y && side.x > side.z ? vFlesh.zy : side.z > side.y ? vFlesh.xy : vFlesh.xz, qx = dFdx(q), qy = dFdy(q); vec4 t = texture2D(tiny, q / 20. + self); vec2 g = (t.xy * 2. - 1.) * (.45 + .4 * age) * show.y * smoothstep(1.2, .2, length(fwidth(q)) * .5);
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection; skN1 = skNs = normal = normalize(abs(det) * normal - sign(det) * (dot(g, qx) * r1 + dot(g, qy) * r2) * .001); skCav = mix(1., t.a, .4); }`)
        .replace('#include <lights_fragment_begin>', lights()) }
    m.userData.mean = mean.value; m.customProgramCacheKey = () => 'body' + light + !!m.map; m.needsUpdate = true })
}
/** Middle colour (linear) of a picture at the bare skin of the hands. */
function middle(image, a, list) {
  const v = new T.Vector3(1, 1, 1); if (!image) return v; const N = 256, c = new OffscreenCanvas(N, N).getContext('2d'); c.drawImage(image, 0, 0, N, N); const d = c.getImageData(0, 0, N, N).data, s = [0, 0, 0]; let n = 0, f = x => (x / 255) ** 2.2
  for (let j = 0; j < list.length; j += 7) { const i = list[j]; if (a.flesh[i] < 1) continue; const x = Math.floor((a.uv[2 * i] % 1 + 1) % 1 * N), y = Math.floor((a.uv[2 * i + 1] % 1 + 1) % 1 * N), o = 4 * (y * N + x); for (let k = 0; k < 3; k++) s[k] += f(d[o + k]); n++ } return n ? v.set(s[0] / n, s[1] / n, s[2] / n) : v.set(.4, .25, .17)
}

/** Soft parts lag behind the head: three springs with damping (cheeks, under the chin, lips). move(dt, at): at is the place of the head in the world, turned into the frame of the head by the caller. */
export class Wobble {
  constructor(out) { this.out = out; this.on = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; this.size = 1; this.s = [[5.2, .20, .0065], [3.9, .17, .009], [7, .28, .003]].map(([f, z, most]) => ({ k: (6.283 * f) ** 2, c: 2 * z * 6.283 * f, most, x: [0, 0, 0], v: [0, 0, 0] })) } // Hz, damping ratio, largest shift in m: choices
  /** push: acceleration of the head in m/s2, in the frame of the head. */
  move(dt, push) { const on = this.on && this.size > 0, N = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, .1) / N; this.s.forEach((s, i) => { if (!on) { s.x.fill(0); s.v.fill(0) } else for (let n = 0; n < N; n++) for (let k = 0; k < 3; k++) { s.v[k] += h * (-Math.min(60, Math.max(-60, push[k])) - s.k * s.x[k] - s.c * s.v[k]); s.x[k] += h * s.v[k] } const l = Math.hypot(...s.x), q = l > 1e-9 ? s.most * Math.tanh(l / s.most) / l * this.size : 0; this.out[i].set(s.x[0] * q, s.x[1] * q, s.x[2] * q) }) }
}
