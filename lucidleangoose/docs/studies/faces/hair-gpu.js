// The same hair for WebGPU: WGSL text, buffer layout and a small class that fills the buffers. No Three.js. A renderer can take HAIR_WGSL and LAYOUT only.
// Interface: docs/people-body/hair.md. Check page: hair-gpu.html.
import { greyOf, LEAST, POINTS, STYLES, WIDTH, absorb, heal, levelOf } from './hair.js?v=27'
import { makeHair, split, strandsOf } from './hair-made.js?v=2'
export { split }
/** Instance buffers of a strand (24 bytes) and of a brow or beard hair (24 bytes). Storage: guides (17 vec4f for each guide: place, length), clumps (4 vec4f). */
export const LAYOUT = {
  strand: [{ arrayStride: 16, stepMode: 'instance', attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x4' }] }, { arrayStride: 8, stepMode: 'instance', attributes: [{ shaderLocation: 1, offset: 0, format: 'unorm8x4' }, { shaderLocation: 2, offset: 4, format: 'unorm8x4' }] }],
  group: [['uniform', 'Hair, 512 bytes'], ['read-only-storage', 'guides'], ['read-only-storage', 'clumps'], ['texture_3d', 'skull, rgba8unorm'], ['texture_3d', 'volume, rgba8unorm'], ['sampler', 'linear, clamp'], ['read-only-storage', 'skin points of brows and beard']],
}
// The ends of a strand in strandAt(). rest: m to the tip. plain: all persons without the style key ends. thin: ends that fade, and roots of the hairline that fade into the skin (rim: 0 to 1, from the fraction of root.w).
const ENDS = {
  plain: { rest: 'p.far * (1. / max(corner.y, .05) - 1.);', wide: 'mix(.4, 1., smoothstep(0., .018, rest)) * mix(.6, 1., small)', pale: 'mix(.55, 1., small)', shade: 'mix(.5, 1., smoothstep(0., .035, p.far)) * mix(.45, 1., smoothstep(0., .030, rest))', cover: 'mix(.4, 1., smoothstep(0., .008, rest)) * mix(.45, 1., small)' },
  thin: { rest: 'p.long * size * more.w * g.w * (1. - corner.y); let tip = smoothstep(0., .022, rest); let start = 1. - smoothstep(0., .010, p.far); let rim = 2. * fract(root.w);', wide: 'max(.35, mix(.1, 1., tip) * mix(.6, 1., small) * (1. - .5 * start) * (1. - .55 * rim * (1. - smoothstep(0., .04, p.far))))', pale: 'mix(.45, 1., small) * mix(.85, 1., tip) * (1. - .5 * rim * (1. - smoothstep(.004, .02, p.far)))', shade: 'mix(mix(.5, 1., smoothstep(0., .035, p.far)) * mix(.6, 1., tip) * (1. - .5 * start), 1., max(.6 * (1. - small), .6 * rim * start))', cover: 'max(.5, mix(.4, 1., tip) * mix(.6, 1., small) * (1. - .4 * start))' }, // never thin and clear at the same time: with four samples such a hair is a row of points
}
// A hair with few hairs round it (thin only). BEHIND: how much of its ribbon shows the skin behind it (only bare skin: see shell()), how the two lights fall on that skin, and if the hair can stand alone (the hairline, and places without hair on the head); deep: a far end in front of ear, cheek or jaw, where the skin behind lies in the shade of the hair (BESIDE of src/engine/ana/skin.js). ALONE: no shade of the lock where there is no lock; a ribbon wider than its hair shows the skin.
const BEHIND = ` let far = length(p.skin.xyz); let n = turned(p.skin.xyz / far); let facing = -dot(n, normalize(a)); let bare = smoothstep(.25, .375, far); let free = max(rim, bare); let behind = vec4f(bare * smoothstep(.1, .45, facing) * (1. - smoothstep(.006, .018, p.skin.w)) * (1. - ${WIDTH.toFixed(6)} / most), max(dot(n, H.sunTo.xyz), 0.), max(dot(n, H.rimTo.xyz), 0.), free); let deep = smoothstep(.015, .045, p.far) * smoothstep(-.25, .1, p.skin.x / far);`
const ALONE = `let alone = 1. - smoothstep(.05, .40, light.a); let under = vec3f(.552, .369, .271) * mix(vec3f(1.), vec3f(.46, .39, .35), i.lock.z) * (.318 * (H.sunLight.xyz * light.r * i.skin.y + H.rimLight.xyz * light.g * i.skin.z) + .3 * sky);
  return Seen(mix(c * mix(i.lock.x, 1., i.skin.w * alone), under, .85 * i.skin.x * alone), N, thin * i.lock.y);`
// The room in the first reflection: a hair mirrors a cone of directions round itself, so this shine is weak and wide: the sky above, the warm wall behind the lamp, a dim side opposite it (skyAt() of src/engine/ana/light.js). Each strand has its own share.
const ROOM = `  let seenAt = normalize(.62 * N * length(V - T * dot(V, T)) - T * dot(V, T)); let high = dot(seenAt, H.upTo.xyz); let lamp = normalize(H.sunTo.xyz - H.upTo.xyz * dot(H.sunTo.xyz, H.upTo.xyz)); let warm = smoothstep(-1., 1., dot(seenAt, lamp));
  c += sheen * mix(H.groundLight.xyz, H.skyLight.xyz, smoothstep(-.3, .9, high)) * mix(vec3f(.45, .52, .60), vec3f(1.22, 1.14, 1.04), warm) * (.03 + .11 * high * max(high, 0.)) * open * mix(.15, 1.85, fract(i.across.z * 61.7));
`
// A hair with little pigment (k: 0 to 1) keeps a warm colour: the red light of the skin goes through it. With less of the same pigment it turns to a dark yellow, which looks green beside skin (skill faces).
const FAINT = `fn faint(k: f32, all: f32) -> vec3f { return k * all * vec3f(mix(.6, 1., k), 1., 1.); }
`
// Each strand has its own pigment, roughness and tilt of the reflection, and each lock too, so no smooth band of light goes across the hair. The ends are older: lighter and warmer. One strand in twenty is clearly lighter.
const VARIED = `  let id = fract(rnd.x * 97.3 + rnd.y * 57.1 + rnd.z * 31.7); let lock = fract(f32(c) * .754878); let tone = exp(mix(-.42, .42, id)) * mix(.82, 1.18, lock);
  let aged = (1. - .16 * smoothstep(.35, 1., corner.y) * smoothstep(.08, .16, p.long)) * select(1., .58, id < .05); let turn = (fract(rnd.x * 7.3 + rnd.y * 3.1) - .5) * .17 + (lock - .5) * .09; let rough = mix(.85, 1.5, fract(id * 13.7));
`
// A single hair that leaves the outline (loose() of hair-made.js), drawn with a soft edge and without depth. root.w: 1 + lock; rnd: as a strand; more: start, size, how far it goes out (of 25 mm), length.
// Segments: outer strands, inner, outline, single hairs. close: 1 where a pixel is under 0.3 mm, 0 from 0.9 mm. The outline is where corners show; far away nobody sees them.
const SEGMENTS = (seg, close) => [seg - 2 + 6 * close, (.62 + .14 * close) * seg, seg + 2 + (seg + 18) * close, 6 + 18 * close].map(Math.round)
const LOOSE = `fn looseAt(v: u32, root: vec4f, rnd: vec4f, more: vec4f) -> Out {
  let corner = vec2f(f32(v & 1u) * 2. - 1., f32(v >> 1u) / H.skyLight.w); let c = u32(root.w) - 1u; let g = clumps[4u * c + 1u]; let w3 = clumps[4u * c + 2u]; var base = clumps[4u * c].xyz; for (var i = 0; i < 3; i++) { if (w3[i] >= .01) { base -= w3[i] * guides[u32(g[i]) * ${POINTS}u].xyz; } }
  let u = corner.y; let p = strand(c, base, root.xyz, vec4f(rnd.xyz, 0.), (more.x + u * more.y) * g.w); let n = normalize(p.skin.xyz + 1e-6); let T0 = normalize(p.next - p.p); let S = cross(n, T0); let dir = normalize(n + (rnd.z * 2. - 1.) * .9 * S);
  let out = more.z * .025; let bend = .16 * out * sin(5. * u + 6.2832 * rnd.x); let rise = u * (1.6 - .6 * u); let P0 = p.p + dir * out * rise + S * bend * u; let step1 = length(p.next - p.p) / max(p.long * more.y * g.w, .001); let T = normalize(turned(p.next - p.p + dir * out * step1 * (1.6 - 1.2 * u) + S * out * .16 * step1 * (5. * u * cos(5. * u + 6.2832 * rnd.x) + sin(5. * u + 6.2832 * rnd.x))));
  let a = (H.view * vec4f(P0, 1.)).xyz; let px = -a.z * H.look.x; let hair = .00010 * (.7 + .6 * rnd.y); let wide = max(hair, px * .9); let sigma = H.melanin.xyz * faint(mix(.45, .8, rnd.y), 1.); let P = ribbonAt(a, T, corner.x, wide);
  return Out(H.proj * vec4f(P, 1.), T, P, sigma, exp(-3.3 * sqrt(sigma)), (P0 - H.volumeLo.xyz) / H.volumeSize.xyz, vec3f(corner.x * wide / px, wide / px, (rnd.x - .5) * .17), vec3f(1., min(1., 1.5 * hair / wide) * smoothstep(0., .12, u) * (1. - .8 * smoothstep(.75, 1., u)), 0.), H.look.z, vec4f()); }
`
/** ends: 'plain' or 'thin'. layered: text of paintWith(). tone: text of tintWith(). The strands inside (coreVertex) have their colour from the vertices and no soft edge. */
export const HAIR_WGSL = (group = 0, layered = '', tone = '', ends = 'plain', alone = ends === 'thin') => layered + tone + `
struct Hair { view: mat4x4f, proj: mat4x4f, sunTo: vec4f, sunLight: vec4f, rimTo: vec4f, rimLight: vec4f, upTo: vec4f, skyLight: vec4f, groundLight: vec4f, melanin: vec4f, greyMelanin: vec4f,
  wave: vec4f, lock: vec4f, sway: vec4f, skullLo: vec4f, skullSize: vec4f, volumeLo: vec4f, volumeSize: vec4f,
  look: vec4f, // pixel size at 1 m, share of missing strands, roughness, shift
  ribbon: vec4f, // segments of a strand, segments of a short hair, roughness of short hair, exposure (0: linear light out)
  short: vec4f, spare: vec4f } // short hair: width (m), curl (m), longest brow (m), longest beard (m). spare: a floor in the frame of the head, direction up and height of its zero; 0: none
@group(${group}) @binding(0) var<uniform> H: Hair;
@group(${group}) @binding(1) var<storage, read> guides: array<vec4f>;
@group(${group}) @binding(2) var<storage, read> clumps: array<vec4f>;
@group(${group}) @binding(3) var skull: texture_3d<f32>;
@group(${group}) @binding(4) var volume: texture_3d<f32>;
@group(${group}) @binding(5) var smp: sampler;
@group(${group}) @binding(6) var<storage, read> skin: array<vec4f>;
override HASHED = false; // true for a target without samples (hashed alpha, Wyman and McGuire 2017); false with alpha to coverage
struct Out { @builtin(position) pos: vec4f, @location(0) T: vec3f, @location(1) P: vec3f, @location(2) sigma: vec3f, @location(3) base: vec3f, @location(4) vol: vec3f, @location(5) across: vec3f, @location(6) lock: ${alone ? 'vec3f' : 'vec2f'}, @location(7) finish: f32${alone ? ', @location(8) skin: vec4f' : ''} }
fn bell(b: f32, x: f32) -> f32 { return exp(-.5 * x * x / (b * b)) / (2.5066 * b); }
fn schlick(c: f32) -> f32 { let k = 1. - clamp(c, 0., 1.); return .0465 + .9535 * k * k * k * k * k; }
var<private> crowd: f32 = 0.; // hair round this place, 0 to 1: the hairs behind a strand stop the light that comes through it
${alone ? 'var<private> sheen: vec3f = vec3f(1.); // the first reflection: two thirds of the way from white to the colour of the hair, and weaker, because in a lock this light also goes through other hairs\n' : ''}fn fibre(T: vec3f, V: vec3f, L: vec3f, sigma: vec3f, rough: f32, shift: f32) -> vec3f {
  let sl = clamp(dot(T, L), -1., 1.); let sv = clamp(dot(T, V), -1., 1.); let cd = cos(.5 * abs(asin(sv) - asin(sl)));
  let lp = L - sl * T; let vp = V - sv * T; let cp = dot(lp, vp) * inverseSqrt(dot(lp, lp) * dot(vp, vp) + 1e-5); let ch = sqrt(clamp(.5 + .5 * cp, 0., 1.)); let n1 = 1.19 / cd + .36 * cd; let sum = sl + sv;
  var o = ${alone ? 'sheen * ' : ''}vec3f(bell(rough * 1.41421 * max(ch, .25), sum + 2. * shift) * .13 * ch * schlick(sqrt(clamp(.5 + .5 * dot(V, L), 0., 1.))));
  let a = 1. / n1; let h = ch * (1. + a * (.6 - .8 * cp)); var f = schlick(cd * sqrt(clamp(1. - h * h, 0., 1.))); let inside = sqrt(clamp(1. - h * h * a * a, 0., 1.)) / cd;
  o *= 1. - .35 * crowd; o += bell(rough * .5, sum - shift) * .14 * (1. - .85 * crowd) * exp(-3.65 * cp - 3.98) * (1. - f) * (1. - f) * exp(-2. * sigma * inside);
  f = schlick(cd * .5); o += bell(rough * 2., sum - 4. * shift) * exp(17. * cp - 16.78) * (1. - f) * (1. - f) * f * exp(-2.4 * sigma / cd) * .6;
  return o; }
fn lit(T: vec3f, V: vec3f, L: vec3f, light: vec3f, open: f32, sigma: vec3f, base: vec3f, rough: f32, shift: f32) -> vec3f {
  let tau = .8 - 10. * log(max(open, .003)); let through = exp(-tau * (.055 + .05 * sqrt(sigma))); let one = fibre(T, V, L, sigma, rough, shift) * exp(-.10 * tau) * 1.35;
  let N = normalize(V - T * dot(V, T)); let wrap = (dot(N, L) + 1.) * .25 + .12; let sinT = sqrt(max(0., 1. - dot(T, L) * dot(T, L))); return light * (min(one, base + .10) + base * through * wrap * sinT * .46); }
struct Point { p: vec3f, far: f32, next: vec3f, long: f32${alone ? ', skin: vec4f' : ''} }
// The place on a strand, and the place a little farther for its direction: both from one reading of the guides and of the skull.
fn strand(c: u32, base: vec3f, root: vec3f, r: vec4f, from_: f32) -> Point {
  let at = clumps[4u * c]; let g = clumps[4u * c + 1u]; let w = clumps[4u * c + 2u]; let side = clumps[4u * c + 3u];
  let along = clamp(from_, 0., 1.) * ${POINTS - 1}.; let k = min(u32(along), ${POINTS - 2}u); var a = vec3f(); var b = vec3f(); var before = vec3f(); var after = vec3f(); var L = 0.;
  for (var i = 0; i < 3; i++) { if (w[i] < .01) { continue; } let o = u32(g[i]) * ${POINTS}u + k; let A = guides[o]; let Z = guides[o + 1u].xyz; a += w[i] * A.xyz; b += w[i] * Z; L += w[i] * A.w; before += w[i] * select(2. * A.xyz - Z, guides[max(o, 1u) - 1u].xyz, k > 0u); after += w[i] * select(2. * Z - A.xyz, guides[min(o + 2u, arrayLength(&guides) - 1u)].xyz, k < ${POINTS - 2}u); }
  let T = normalize(b - a + 1e-7); let S = normalize(side.xyz - T * dot(T, side.xyz) + 1e-6); let B = cross(T, S); let loose = select(0., (r.w - .75) * 4., r.w > .75); let pull = H.lock.y * abs(w.w) * (1. - .7 * loose); let an = 6.2832 * r.x; let ring = cos(an) * S + sin(an) * B;
${alone ? '  let size = mix(.6, 1.5, fract(f32(c) * .618034)); // no two locks have the same width\n' : ''}  let swing = .5 + .5 * sin(H.sway.w * 7. + dot(base, vec3f(31., 23., 27.))) + .3 * sin(H.sway.w * 17. + r.x * 9.); let up = H.spare.xyz; var place = array<vec3f, 2>(); var away = vec3f();${alone ? ' var skin = vec4f();' : ''}
  for (var j = 0; j < 2; j++) {
    let t = from_ + .006 * f32(j); let s = t * L; let q = min(along - f32(k) + ${(.006 * (POINTS - 1)).toFixed(3)} * f32(j), select(2., 1., k == ${POINTS - 2}u));
    let curve = mix(a, b, q) - .5 * q * (1. - q) * ((1. - q) * (before - 2. * a + b) + q * (a - 2. * b + after)); /* a smooth curve through the points of the guides */
    var p = base + curve + root * (1. - pull * smoothstep(0., .05, s) * smoothstep(0., .5, t));
    p += sqrt(r.y) * H.lock.x * ${alone ? 'size * ' : ''}smoothstep(0., .035, s) * (1. + .5 * loose) * mix(1. - .35 * pull, .5 - .42 * pull, t * t) * ring;
    let R = ${alone ? 'select(1., .75, r.w > .006 && r.w < .02) * ' : ''}H.wave.x * smoothstep(H.wave.z - .02, H.wave.z + .4, t) * (.7 + .6 * at.w); let ph = 6.2832 * (s / (H.wave.y * (.8 + .45 * side.w)) + side.w * 7.) * sign(w.w) + (r.z - .5) * mix(2.2, .7, H.lock.y); p += R * (cos(ph) * S + sin(ph) * B);
    let f = H.lock.z * (.35 + r.z + 3.2 * loose) * smoothstep(0., .04, s) * (.4 + t); p += f * (sin(s * (190. + 160. * r.x) + r.y * 40.) * S + sin(s * (150. + 190. * r.y) + r.x * 40.) * B${alone ? '' : ' + .5 * sin(s * 620. + r.z * 50.) * S'});
    p += H.sway.xyz * s * s * .35 * swing;
    if (j == 0) { let e = textureSampleLevel(skull, smp, (p - H.skullLo.xyz) / H.skullSize.xyz, 0.); let d = (e.w - .5) * .064;${alone ? ' skin = vec4f(e.xyz - .5, d);' : ''} let least = min(.0002 + .05 * s, .0011); if (d < least && d > -.02) { away = normalize(e.xyz - .5) * (least - d)${alone ? ' * smoothstep(-.012, -.004, d)' : ''}; } }
    p += away;
    if (dot(up, up) > .5) { let lie = .0012 + .012 * fract(r.x * 5.3 + r.y * 3.7) * smoothstep(0., .03, s) - dot(p, up) - H.spare.w; p += up * max(0., lie); } // no strand goes through the floor
    place[j] = p; }
  return Point(place[0], from_ * L, place[1], L${alone ? ', skin' : ''}); }
fn ribbonAt(a: vec3f, T: vec3f, x: f32, wide: f32) -> vec3f { return a + normalize(cross(T, a)) * (wide * .5 * x); }
${alone ? FAINT : ''}fn turned(v: vec3f) -> vec3f { return (H.view * vec4f(v, 0.)).xyz; }
// triangle strip: 2 * (segments + 1) vertices for each strand
fn strandAt(v: u32, root: vec4f, rnd: vec4f, more: vec4f) -> Out {
  let corner = vec2f(f32(v & 1u) * 2. - 1., f32(v >> 1u) / ${alone ? 'select(select(H.ribbon.x, H.sunTo.w, rnd.w > .002), H.rimTo.w, rnd.w > .006)' : 'H.ribbon.x'}); let c = u32(root.w); let g = clumps[4u * c + 1u]; let w3 = clumps[4u * c + 2u]; var base = clumps[4u * c].xyz; for (var i = 0; i < 3; i++) { if (w3[i] >= .01) { base -= w3[i] * guides[u32(g[i]) * ${POINTS}u].xyz; } }
  let size = min(1., more.y * mix(1., 2.2, H.look.y)); let t = (min(more.x, 1. - size) + corner.y * ${alone ? '(1.15 - .15 * corner.y) * ' : ''}size) * more.w * g.w; let p = strand(c, base, root.xyz, rnd, t);
  let a = (H.view * vec4f(p.p, 1.)).xyz; let T = normalize(turned(p.next - p.p)); let px = -a.z * H.look.x; let hair = H.wave.w * H.lock.w${alone ? ' * select(1., .62, rnd.w > .006)' : ''}; let most = max(hair, px * ${LEAST}); let w = most * ${alone ? '(.55 + .9 * rnd.z)' : '(.75 + .5 * rnd.z)'}; let small = smoothstep(.04, .34, more.w);
  let rest = ${ENDS[ends].rest} let wide = w * ${ENDS[ends].wide}; let P = ribbonAt(a, T, corner.x, wide);
${alone ? VARIED : ''}  let own = H.melanin.xyz * ${alone ? `faint(${ENDS[ends].pale} * aged, tone` : ENDS[ends].pale + ' * (.82 + .4 * rnd.x)'} * mix(1.25, 1., smoothstep(0., .05, p.far))${alone ? ')' : ''}; let sigma = exp(mix(log(own), log(H.greyMelanin.xyz * (.6 + .8 * rnd.x)), more.z * (1. - H.greyMelanin.w * smoothstep(.012, .055, p.far)))); let y = smoothstep(.004, .05, p.far);
  let shade = select(mix(1., mix(1.12, .30, smoothstep(.25, 1., rnd.y)), y * H.lock.y), .55, rnd.w > .76) * ${ENDS[ends].shade};${alone ? BEHIND : ''}
  return Out(H.proj * vec4f(P, 1.), T, P, sigma, exp(-3.3 * sqrt(sigma)), (p.p - H.volumeLo.xyz) / H.volumeSize.xyz, vec3f(corner.x * wide / px, wide / px, ${alone ? 'turn' : '(fract(rnd.x * 7.3 + rnd.y * 3.1) - .5) * .07'}), ${alone ? 'vec3f' : 'vec2f'}(shade, ${ENDS[ends].cover}${alone ? ', deep' : ''}), H.look.z${alone ? ' * rough, behind' : ''}); }
${alone ? LOOSE : ''}@vertex fn strandVertex(@builtin(vertex_index) v: u32, @location(0) root: vec4f, @location(1) rnd: vec4f, @location(2) more: vec4f) -> Out { return strandAt(v, root, rnd, more); }
// brows, beard, stubble: root: three skin points and a random value; place: u, v, angle, lift; kind: length, -, grey, beard
@vertex fn shortVertex(@builtin(vertex_index) v: u32, @location(0) tri: vec4f, @location(1) place: vec4f, @location(2) kind: vec4f) -> Out {${alone ? '\n  if (tri.w >= 1.) { return looseAt(v, tri, place, kind); }' : ''}
  let corner = vec2f(f32(v & 1u) * 2. - 1., f32(v >> 1u) / H.ribbon.y); let A = skin[u32(tri.x)].xyz; let B = skin[u32(tri.y)].xyz; let C = skin[u32(tri.z)].xyz; let n = normalize(cross(B - A, C - A)); let e = normalize(B - A); let f = cross(n, e); let root = A + place.x * (B - A) + place.y * (C - A);
  let an = place.z * 6.2832; let beard = kind.w > .5; let edge = kind.y > .01; let L = kind.x * select(select(H.short.z, H.short.w, beard), .025, edge); let lift = place.w; let r = fract(tri.w);${alone ? ' let own = fract(r * 7.7);' : ''} let t = corner.y; let d = cos(an) * e + sin(an) * f; let S = cross(d, n); let R = select(0., H.short.y, beard); var pt = array<vec3f, 2>();
  for (var i = 0; i < 2; i++) { let k = t + f32(i) * .05; let s = k * L; pt[i] = root + d * s * mix(1., .75, lift * (1. - k)) + n * (lift * s * (1. - .55 * k) + .00012) + R * k * (sin(s / .0031 + r * 6.28) * S + cos(s / .0031 + r * 6.28) * n) + S * (r - .5) * ${alone ? 'select(.35, .8, edge)' : '.35'} * s * k + vec3f(0., -.12, 0.) * s * k * lift; }
  let a = (H.view * vec4f(pt[0], 1.)).xyz; let T = normalize(turned(pt[1] - pt[0])); let px = -a.z * H.look.x; let brow = !beard && !edge; let w = H.short.x * ${alone ? 'select((.7 + .6 * r) * select(1., mix(.45, 1.1, own * own), brow), mix(.33, .66, own), edge)' : '(.7 + .6 * r) * select(1., .62, edge) * select(1., .72, brow)'}; let keep = min(1., w / (px * .7)); var wide = max(w, px * .7) * mix(1., .25, smoothstep(.35, 1., t)); let some = pow(keep, .3); if (fract(tri.w * 7.) > some) { wide = 0.; } /* a hair thinner than a pixel becomes fainter; only a few are left out */ let P = ribbonAt(a, T, corner.x, wide);
  let sigma = exp(mix(log(H.melanin.xyz * ${alone ? 'faint(select(H.melanin.w, kind.y, edge) * mix(.55, 1.25, fract(r * 13.1)), 1.)' : 'select(H.melanin.w, kind.y, edge) * (.7 + .6 * r)'}), log(H.greyMelanin.xyz), kind.z));
  return Out(H.proj * vec4f(P, 1.), T, P, sigma, exp(-3.3 * sqrt(sigma)), (pt[0] - H.volumeLo.xyz) / H.volumeSize.xyz, vec3f(corner.x * wide / px, max(wide / px, .01), (r - .5) * .2), ${alone ? 'vec3f' : 'vec2f'}(1., min(1., 1.6 * keep / some) * select(${alone ? 'select(1., mix(.45, 1., kind.y) * mix(.2, 1., smoothstep(0., .4, t)) * (1. - .75 * smoothstep(.5, 1., t)), edge)' : '1.'}, mix(1., .12, smoothstep(.35, 1., t)) * mix(.45, 1., smoothstep(0., .15, t)), brow)${alone ? ', 0.' : ''}), H.ribbon.z${alone ? ', vec4f()' : ''}); }
fn filmed(l: vec3f) -> vec3f { var c = l * H.ribbon.w / .6; c = mat3x3f(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); c = mat3x3f(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, vec3f(0.), vec3f(1.)); }
fn film(l: vec3f) -> vec3f { let c = filmed(l); return mix(c * 12.92, 1.055 * pow(max(c, vec3f(1e-5)), vec3f(1. / 2.4)) - .055, step(vec3f(.0031308), c)); }
${layered && 'override LAYER: u32 = 30u; override BLEND: bool = false;'}
struct Seen { c: vec3f, N: vec3f, alpha: f32 }
// The light of one place on a strand. x: place across the ribbon, -1 to 1.
fn seen(i: Out, x: f32) -> Seen {
  let light = textureSampleLevel(volume, smp, i.vol, 0.); crowd = smoothstep(.03, .25, light.a);${alone ? ' sheen = .245 + .455 * i.base / i.base.x;' : ''} let many = clamp(floor(i.across.y / 2.2), 1., 4.); let cell = (x * .5 + .5) * many; let k = fract(cell) * 2. - 1.; let thin = select(1., 1. - smoothstep(.55, 1., abs(k)) * .85, many > 1.);
  let V = normalize(-i.P); let T = normalize(i.T + i.across.z * normalize(V - i.T * dot(V, i.T)) + .05 * (floor(cell) - .5 * many + .5) * V * step(1.5, many));
  var c = lit(T, V, H.sunTo.xyz, H.sunLight.xyz, light.r, i.sigma, i.base, i.finish, H.look.w) + lit(T, V, H.rimTo.xyz, H.rimLight.xyz, light.g, i.sigma, i.base, i.finish, H.look.w);
  let open = light.b; let N = normalize(V - T * dot(V, T)); let deep = i.base * mix(vec3f(1.), .5 + i.base, 1. - open); let sky = mix(H.groundLight.xyz, H.skyLight.xyz, .5 + .5 * dot(N, H.upTo.xyz)); c += deep * sky * (.12 + .88 * open) * mix(1.7, .62, smoothstep(0., .5, light.r)) + .006 * sky * open * open;
${alone ? ROOM : ''}  let much = dot(c, vec3f(.3, .6, .1)); if (much > .08) { c *= (.08 + (much - .08) / (1. + (much - .08) / .12)) / much; } // light through the crown glows, but it does not burn out
  ${alone ? ALONE : 'return Seen(c * i.lock.x, N, thin * i.lock.y);'} }
fn grain(q: vec2f) -> f32 { return fract(52.9829189 * fract(dot(q, vec2f(.06711056, .00583715)))); }
@fragment fn hairFragment(i: Out) -> ${layered ? 'Painted' : '@location(0) vec4f'} {
  let s = seen(i, i.across.x / max(i.across.y, 1e-4)); let alpha = s.alpha; if (HASHED) { if (alpha < fract(grain(i.pos.xy) + i.across.z * 7.)) { discard; } } else if (alpha < .06) { discard; }
  ${tone ? 'let c = finish(filmed(s.c), i.pos.xy);' : 'var c = s.c; if (H.ribbon.w > 0.) { c = film(c); }'} ${layered ? 'var o = give(unfilm(c), LAYER, i.P, s.N, i.vol * H.volumeSize.xyz + H.volumeLo.xyz, i.pos.xy); if (BLEND) { o.c.a = alpha; return o; } let t = fract(grain(i.pos.xy) + i.across.z * 7.); o.mask &= ((1u << min(u32(alpha * 4. + t), 4u)) - 1u); return o;' : 'return vec4f(c, select(alpha, 1., HASHED));'} }
struct Core { @builtin(position) pos: vec4f, @location(0) c: vec3f, @location(1) N: vec3f, @location(2) P: vec3f, @location(3) rest: vec3f }
@vertex fn coreVertex(@builtin(vertex_index) v: u32, @location(0) root: vec4f, @location(1) rnd: vec4f, @location(2) more: vec4f) -> Core {
  let i = strandAt(v, root, rnd, more); let s = seen(i, 0.); ${tone ? 'let c = finish(filmed(s.c), placed(i.pos));' : 'var c = s.c; if (H.ribbon.w > 0.) { c = film(c); }'}
  return Core(i.pos, ${layered ? 'unfilm(c)' : 'c'}, s.N, i.P, i.vol * H.volumeSize.xyz + H.volumeLo.xyz); }
@fragment fn coreFragment(i: Core) -> ${layered ? 'Painted' : '@location(0) vec4f'} { ${layered ? 'return give(i.c, LAYER, i.P, i.N, i.rest, i.pos.xy);' : 'return vec4f(i.c, 1.);'} }
`
const ORDER = ['sunTo', 'sunLight', 'rimTo', 'rimLight', 'upTo', 'skyLight', 'groundLight', 'melanin', 'greyMelanin', 'wave', 'lock', 'sway', 'skullLo', 'skullSize', 'volumeLo', 'volumeSize', 'look', 'ribbon', 'short', 'spare']
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[4 * c + r] += a[4 * k + r] * b[4 * c + k]; return o }, turn = (m, v) => { const o = [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2]), l = Math.hypot(...o) || 1; return o.map(x => x / l) }, back = (m, v) => { const o = [0, 1, 2].map(c => m[4 * c] * v[0] + m[4 * c + 1] * v[1] + m[4 * c + 2] * v[2]), l = Math.hypot(...o) || 1; return o.map(x => x / l) }
/** One head of hair in GPU buffers. face: Face of face.js. fields: { head, chest }. targets: { format, depth, samples, linear }. made: makeHair() of hair-made.js if it is there already (from a worker). */
/** The pipelines for the hair of a person (name: a key of STYLES). They do not need the hair, so a page can start them while a worker makes it: new GpuHair(..., { own }). */
export function hairPipes(device, name, { format, depth = 'depth24plus', samples = 4, compare = 'less' }) {
  const ends = STYLES[name].ends ?? 'plain', V = GPUShaderStage.VERTEX, F = GPUShaderStage.FRAGMENT, layout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: V | F, buffer: {} }, ...[1, 2, 6].map(binding => ({ binding, visibility: V, buffer: { type: 'read-only-storage' } })), ...[3, 4].map(binding => ({ binding, visibility: V | F, texture: { viewDimension: '3d' } })), { binding: 5, visibility: V | F, sampler: {} }] })
  const soft = samples > 1, mix = { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, over = { color: mix, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } }, bare = () => device.createShaderModule({ code: HAIR_WGSL(0, '', '', ends) }), pipe = (module, entryPoint, blend = false) => device.createRenderPipeline({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), vertex: { module, entryPoint, buffers: LAYOUT.strand }, fragment: { module, entryPoint: 'hairFragment', constants: { HASHED: samples > 1 ? 0 : 1 }, targets: [{ format, writeMask: 7 /* alpha is the cover, not for the picture */, ...(blend && { blend: over }) }] }, primitive: { topology: 'triangle-strip', cullMode: 'none' }, depthStencil: { format: depth, depthWriteEnabled: !blend, depthCompare: compare }, multisample: { count: samples, alphaToCoverageEnabled: soft && !blend } })
  let first, dark
  return { layout,
    /** For draw(pass) without other pipelines. Brows lie on the skin: blended, because the few steps of alpha to coverage show as dots. */
    get plain() { const m = first ? null : bare(); return first ??= [pipe(m, 'strandVertex'), pipe(m, 'shortVertex', soft)] },
    /** The strands with the light of the inner ones from their vertices, and with another tone if there is one: { wgsl, layout } with finish(light 0 to 1, place on the target) -> display colour and placed(position) -> place on the target; layout: bind group 1. Gives the pipelines for draw(pass, pipes). */
    tintWith: async ({ wgsl, layout: table } = {}) => { const m = device.createShaderModule({ code: HAIR_WGSL(0, '', wgsl, ends) }); return Promise.all([['strandVertex', 'hairFragment'], ['shortVertex', 'hairFragment', soft], ['coreVertex', 'coreFragment']].map(([vertex, entryPoint, blend]) => device.createRenderPipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: table ? [layout, table] : [layout] }), vertex: { module: m, entryPoint: vertex, buffers: LAYOUT.strand }, fragment: { module: m, entryPoint, ...(entryPoint === 'hairFragment' && { constants: { HASHED: samples > 1 ? 0 : 1 } }), targets: [{ format, writeMask: 7 /* alpha is the cover, not for the picture */, ...(blend && { blend: over }) }] }, primitive: { topology: 'triangle-strip', cullMode: 'none' }, depthStencil: { format: depth, depthWriteEnabled: !blend, depthCompare: compare }, multisample: { count: samples, alphaToCoverageEnabled: soft && !blend && entryPoint === 'hairFragment' } }))).then(([strands, short, core]) => [strands, short, short, core]) },
    /** Another way to paint the same strands: wgsl with the struct Painted and the functions give() and unfilm(), its bind group layout (group 1) and targets. Gives the pipelines for draw(pass, pipes). */
    paintWith: async ({ wgsl, layout: table, targets }) => { const m = device.createShaderModule({ code: HAIR_WGSL(0, wgsl, '', ends) }); return Promise.all([['strandVertex', 30], ['shortVertex', 29, 1], ['shortVertex', 30, 1], ['coreVertex', 30, 0, 'coreFragment']].map(([entryPoint, LAYER, BLEND = 0, paint = 'hairFragment']) => device.createRenderPipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout, table] }), vertex: { module: m, entryPoint, buffers: LAYOUT.strand }, fragment: { module: m, entryPoint: paint, constants: { ...(paint === 'hairFragment' && { HASHED: 0, BLEND }), LAYER }, targets: BLEND ? [{ ...targets[0], blend: over }, ...targets.slice(1)] : targets }, primitive: { topology: 'triangle-strip', cullMode: 'none' }, depthStencil: { format: depth, depthWriteEnabled: !BLEND, depthCompare: compare }, multisample: { count: samples } }))) },
    /** For a shadow map (depth32float, 'less', one sample). */
    get dark() { const module = dark ? null : bare(); return dark ??= device.createRenderPipelineAsync({ layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), vertex: { module, entryPoint: 'strandVertex', buffers: LAYOUT.strand }, primitive: { topology: 'triangle-strip', cullMode: 'none' }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' } }) },
  }
}
export class GpuHair {
  constructor(device, who, face, fields, { format, depth = 'depth24plus', samples = 4, linear = false, level = 'near', compare = 'less', made = null, own = hairPipes(device, who.name, { format, depth, samples, compare }) } = {}) {
    heal(face); const { g, motion, volume, short, skull: shape, two, loose } = made ?? makeHair(who, face, fields, level), most = strandsOf(level), S = g.S, B = GPUBufferUsage, make = (data, usage) => { const b = device.createBuffer({ size: Math.max(16, data.byteLength + 3 & ~3), usage: usage | B.COPY_DST }); device.queue.writeBuffer(b, 0, data); return b }
    Object.assign(this, { device, g, most, linear, motion, volume, short, points: new Float32Array(4 * g.G * POINTS), values: new Float32Array(128), level })
    this.guides = make(this.points, B.STORAGE); this.put(g.rest); this.clumps = make(g.clumps, B.STORAGE); this.root = make(g.a, B.VERTEX); this.rnd = make(two.top ? g.b.map((v, i) => i % 8 === 3 ? 0 : v) /* the set of a strand: outer */ : g.b, B.VERTEX); this.tri = make(this.short.tri, B.VERTEX); this.info = make(this.short.info, B.VERTEX); this.points2 = new Float32Array(4 * this.short.ids.length); this.skinPoints = make(this.points2, B.STORAGE); this.uniform = device.createBuffer({ size: 512, usage: B.UNIFORM | B.COPY_DST })
    const cube = (d, n) => { const t = device.createTexture({ size: n, dimension: '3d', format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); this.fill3(t, d, n); return t }; const skull = cube(shape, fields.head.n); this.light3 = cube(this.volume.data, this.volume.n)
    const { layout } = own; this.own = own; this.tintWith = own.tintWith; this.paintWith = own.paintWith; this.entries = [1, 2].map((binding) => ({ binding, resource: { buffer: [this.guides, this.clumps][binding - 1] } })).concat([{ binding: 3, resource: skull.createView() }, { binding: 4, resource: this.light3.createView() }, { binding: 5, resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }) }, { binding: 6, resource: { buffer: this.skinPoints } }]); this.group = device.createBindGroup({ layout, entries: [{ binding: 0, resource: { buffer: this.uniform } }, ...this.entries] })
    this.top = two.top && [make(two.top.a, B.VERTEX), make(two.top.b, B.VERTEX)]; this.tops = two.tops; this.before = two.before; this.outer = [make(two.outer.a, B.VERTEX), make(two.outer.b, B.VERTEX)]; this.inner = [make(two.inner.a, B.VERTEX), make(two.inner.b, B.VERTEX)]
    this.loose = loose && [make(loose.a, B.VERTEX), make(loose.b, B.VERTEX), loose.b.length / 8]
    this.skull = skull; const f = fields.head, v = this.volume, corner = o => o.lo.map(x => x - o.h / 2); this.fixed = { melanin: [...absorb(S.melanin).slice(0, 3), who.name === 'Ana' ? .9 : 1], /* fourth number: brows are darker than hair on the head */ greyMelanin: greyOf(S), wave: [S.wave[0] / 1000, S.wave[1] / 1000, S.wave[2], WIDTH], skullLo: corner(f), skullSize: f.n.map(n => n * f.h), volumeLo: corner(v), volumeSize: v.n.map(n => n * v.h), short: [this.short.longest[1] > .005 ? .00016 : .00009, this.short.curl, ...this.short.longest], sway: [0, 0, 0, 0] }; this.skin(face.pos); this.time = 0
  }
  fill3(texture, data, n) { this.device.queue.writeTexture({ texture }, data, { bytesPerRow: 4 * n[0], rowsPerImage: n[1] }, n) }
  put(p) { const d = this.points, { G, long } = this.g; for (let i = 0; i < G * POINTS; i++) { d[4 * i] = p[3 * i]; d[4 * i + 1] = p[3 * i + 1]; d[4 * i + 2] = p[3 * i + 2]; d[4 * i + 3] = long[i / POINTS | 0] } this.device.queue.writeBuffer(this.guides, 0, d) }
  /** pos: points of the moved face (face.pos). Brows and beard follow. Only points that moved go to the GPU. */
  skin(pos) { const { ids } = this.short, d = this.points2; let from = ids.length, to = 0; for (let i = 0; i < ids.length; i++) for (let k = 0; k < 3; k++) { const v = pos[3 * ids[i] + k]; if (Math.abs(v - d[4 * i + k]) > 1e-5) { d[4 * i + k] = v; if (i < from) from = i; to = i + 1 } } if (to) this.device.queue.writeBuffer(this.skinPoints, 16 * from, d, 4 * from, 4 * (to - from)) }
  /** One frame, before the pass. head, chest: rest to world, 16 numbers by columns. view, proj: camera. height: pixels of the target. light: { sun: { to, colour }, rim, sky, ground }, directions in the world. */
  update(dt, { head, chest }, { view, proj, height, light, wind, calm = 0, exposure = 1 }) {
    if (this.motion.still) { this.time += dt; this.fixed.sway = [...(wind ? back(head, wind).map(v => v * Math.hypot(...wind) * (1 - calm)) : [0, 0, 0]), this.time] } else if (this.motion.step(dt, head, chest, wind, calm)) { this.put(this.motion.out); if ((this.count = (this.count ?? 0) + 1) % 12 === 0) this.volume.fill(this.motion.out) }
    if (this.volume.light([back(head, light.sun.to), light.rim && back(head, light.rim.to)])) this.fill3(this.light3, this.volume.data, this.volume.n)
    const VM = mul(view, head), c = this.g.centre, z = -(VM[2] * c[0] + VM[6] * c[1] + VM[10] * c[2] + VM[14]), pixel = 2 / (proj[5] * height), { share, seg, wide } = levelOf(this.g, this.level, this.most), S = this.g.S, near = Math.max(0, Math.min(1, (.0009 - pixel * z) / .0006)); const segs = this.segs = S.ends ? SEGMENTS(seg, near) : [seg, seg, seg, 0]; this.segments = segs[0]; this.few = this.short.longest[1] > .005 ? 5 : S.ends ? near > .35 ? 4 : 2 : 3
    this.count2 = Math.max(60, Math.ceil(this.g.N * Math.min(share, share * wide * WIDTH / (LEAST * pixel * Math.max(.05, z)))))
    const lie = this.motion.floor, u = { ...this.fixed, spare: lie == null ? [0, 0, 0, 0] : [head[1], head[5], head[9], head[13] - lie], lock: [S.clump[0] / 2000, S.clump[1], S.fuzz / 1000, wide], sunTo: [...turn(view, light.sun.to), segs[1]], sunLight: light.sun.colour, rimTo: [...turn(view, light.rim?.to ?? [0, 1, 0]), segs[2]], rimLight: light.rim?.colour ?? [0, 0, 0], upTo: turn(view, [0, 1, 0]), skyLight: [...light.sky.slice(0, 3), segs[3]], groundLight: light.ground, look: [pixel, 1 - share, .115, .035], ribbon: [segs[0], this.few, .34, this.linear ? 0 : exposure] }, d = this.values; d.set(VM, 0); d.set(proj, 16); ORDER.forEach((k, i) => d.set(u[k], 32 + 4 * i)); this.device.queue.writeBuffer(this.uniform, 0, d)
  }
  get triangles() { return 2 * this.count2 * this.segments + 2 * this.short.N * this.few }
  draw(pass, pipes = this.own.plain) { pass.setBindGroup(0, this.group); const strands = (pipe, [a, b], n, of = this.segments) => { pass.setPipeline(pipe); pass.setVertexBuffer(0, a); pass.setVertexBuffer(1, b); pass.draw(2 * (of + 1), n) }
    if (pipes[3]) { const n = this.before[this.count2], m = this.tops?.[this.count2] ?? 0; strands(pipes[0], this.outer, n); if (m) strands(pipes[0], this.top, m, this.segs[2]); strands(pipes[3], this.inner, this.count2 - n - m, this.top ? this.segs[1] : undefined) } else strands(pipes[0], [this.root, this.rnd], this.count2);
    if (this.level !== 'far') { pass.setPipeline(pipes[1]); pass.setVertexBuffer(0, this.tri); pass.setVertexBuffer(1, this.info); const { N, brows } = this.short; pass.draw(2 * (this.few + 1), brows); if (N > brows) { if (pipes[2]) pass.setPipeline(pipes[2]); pass.draw(2 * (this.few + 1), N - brows, 0, brows) } } }
  /** The single hairs that leave the outline. They have a soft edge and no depth, so draw them after all that can stand behind them. */
  drawLoose(pass, pipes = this.own.plain) { if (!this.loose || this.level === 'far') return; pass.setBindGroup(0, this.group); pass.setPipeline(pipes[2] ?? pipes[1]); pass.setVertexBuffer(0, this.loose[0]); pass.setVertexBuffer(1, this.loose[1]); pass.draw(2 * (this.segs[3] + 1), this.loose[2]) }
  /** The pipeline for a shadow map and its values. */
  async castWith() {
    const { device } = this, buffer = device.createBuffer({ size: 512, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    this.dark = { buffer, values: new Float32Array(128), pipe: await this.own.dark, group: device.createBindGroup({ layout: this.own.layout, entries: [{ binding: 0, resource: { buffer } }, ...this.entries] }) }
  }
  /** After update(). head: rest to world. rows: world to the map (3 rows of 4). axes: right, up, to the light. texel: m. back: the shadow starts this far behind the hair (m), because the skin near it has the shade of the volume. */
  cast(pass, { head, rows, axes, texel, back = 0.05, deep }) {
    if (!this.dark) return
    const { values: d, buffer, pipe, group } = this.dark, far = 30, c = [head[12], head[13], head[14]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], view = new Float32Array(16), clip = new Float32Array(16)
    axes.forEach((a, r) => { for (let k = 0; k < 3; k++) view[4 * k + r] = a[k]; view[12 + r] = -dot(a, c) - (r === 2 ? far : 0) }); view[15] = 1
    for (let r = 0; r < 3; r++) { const q = rows.subarray(4 * r, 4 * r + 3); axes.forEach((a, k) => { clip[4 * k + r] = dot(q, a) }); clip[12 + r] = dot(q, c) + rows[4 * r + 3] + far * dot(q, axes[2]) + (r === 2 ? back / deep : 0) } clip[15] = 1
    d.set(this.values); d.set(mul(view, head), 0); d.set(clip, 16); const at = 32 + 4 * ORDER.indexOf('look'), lock = 32 + 4 * ORDER.indexOf('lock'); d[at] = texel / far; d[lock + 3] *= 1.6; const few = Math.min(8, this.segments); d[32 + 4 * ORDER.indexOf('ribbon')] = few // a soft shadow does not show the short waves
    this.device.queue.writeBuffer(buffer, 0, d); pass.setBindGroup(0, group); pass.setPipeline(pipe); pass.setVertexBuffer(0, this.root); pass.setVertexBuffer(1, this.rnd); pass.draw(2 * (few + 1), this.count2 >> 1)
  }
  dispose() { for (const b of [this.guides, this.clumps, this.root, this.rnd, this.tri, this.info, ...this.outer, ...this.inner, ...(this.top ?? []), ...(this.loose ? this.loose.slice(0, 2) : []), this.skinPoints, this.uniform, this.skull, this.light3]) b.destroy() }
}
