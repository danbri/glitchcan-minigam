// Shader text of the hair (GLSL ES 3.00 and WGSL, the same functions). Sources of the formulas and the buffer layout: docs/people-body/hair.md.
export const FIBRE_GLSL = `
// One fibre: Marschner and others 2003 (R, TT, TRT), in the real-time form of Karis 2016 (after d'Eon 2011); absorption from melanin, Chiang and others 2016.
float bell(float b, float x) { return exp(-.5 * x * x / (b * b)) / (2.5066 * b); }
float schlick(float c) { float k = 1. - clamp(c, 0., 1.); return .0465 + .9535 * k * k * k * k * k; }
vec3 fibre(vec3 T, vec3 V, vec3 L, vec3 sigma, float rough, float shift, float through) {
  float sl = clamp(dot(T, L), -1., 1.), sv = clamp(dot(T, V), -1., 1.), cd = cos(.5 * abs(asin(sv) - asin(sl)));
  vec3 lp = L - sl * T, vp = V - sv * T; float cp = dot(lp, vp) * inversesqrt(dot(lp, lp) * dot(vp, vp) + 1e-5), ch = sqrt(clamp(.5 + .5 * cp, 0., 1.)), n1 = 1.19 / cd + .36 * cd, sum = sl + sv;
  vec3 o = vec3(bell(rough * 1.41421 * max(ch, .25), sum + 2. * shift) * .13 * ch * schlick(sqrt(clamp(.5 + .5 * dot(V, L), 0., 1.))));
  float a = 1. / n1, h = ch * (1. + a * (.6 - .8 * cp)), f = schlick(cd * sqrt(clamp(1. - h * h, 0., 1.))), inside = sqrt(clamp(1. - h * h * a * a, 0., 1.)) / cd;
  o += bell(rough * .5, sum - shift) * .14 * exp(-3.65 * cp - 3.98) * (1. - f) * (1. - f) * exp(-2. * sigma * inside) * through;
  f = schlick(cd * .5); o += bell(rough * 2., sum - 4. * shift) * exp(17. * cp - 16.78) * (1. - f) * (1. - f) * f * exp(-2.4 * sigma / cd) * .6;
  return o; }
// All light on one place of a strand. vol: volume (first light, second light, sky, density). base: colour of thick hair (albedo).
vec3 lit(vec3 T, vec3 V, vec3 L, vec3 light, float open, vec3 sigma, vec3 base, float rough, float shift) {
  // hairs in front take light away and colour it: Zinke and others 2008, one mean fibre
  float tau = .8 - 10. * log(max(open, .003)); vec3 pass = exp(-tau * (.055 + .05 * sqrt(sigma)));
  vec3 one = fibre(T, V, L, sigma, rough, shift, 1.) * exp(-.10 * tau) * 1.35;
  vec3 N = normalize(V - T * dot(V, T)); float wrap = (dot(N, L) + 1.) * .25 + .12, sinT = sqrt(max(0., 1. - dot(T, L) * dot(T, L)));
  one = min(one, base + .10); // light along the fibres never burns out at the crown
  return light * (one + base * pass * wrap * sinT * .46); }
`
export const STRAND_GLSL = `
uniform highp sampler2D guides, clumps; uniform highp sampler3D skull; uniform vec3 skullLo, skullSize;
uniform vec4 wave; // radius (m), pitch (m), start, width (m)
uniform vec4 lock; // half spacing (m), pull, fuzz (m), how much wider than one hair a ribbon is
uniform vec4 sway; // wind in the frame of the head (m/s), time (s): bend of short hair
struct Clump { vec4 at, g, w, side; };
Clump clump(float i) { ivec2 q = ivec2(int(i) % 256 * 4, int(i) / 256); return Clump(texelFetch(clumps, q, 0), texelFetch(clumps, q + ivec2(1, 0), 0), texelFetch(clumps, q + ivec2(2, 0), 0), texelFetch(clumps, q + ivec2(3, 0), 0)); }
vec3 strand(Clump c, vec3 base, vec3 root, vec4 r, float t, out float far) {
  float q = clamp(t, 0., 1.) * 16.; int k = min(int(q), 15); q -= float(k); vec3 a = vec3(0), b = vec3(0); float L = 0.;
  for (int i = 0; i < 3; i++) { if (c.w[i] < .01) continue; int g = int(c.g[i]); vec4 A = texelFetch(guides, ivec2(k, g), 0), B = texelFetch(guides, ivec2(k + 1, g), 0); a += c.w[i] * A.xyz; b += c.w[i] * B.xyz; L += c.w[i] * A.w; }
  vec3 T = normalize(b - a + 1e-7), S = normalize(c.side.xyz - T * dot(T, c.side.xyz) + 1e-6), B = cross(T, S); float s = far = t * L, loose = r.w > .75 ? (r.w - .75) * 4. : 0., pull = lock.y * abs(c.w.w) * (1. - .7 * loose);
  vec3 p = base + mix(a, b, q) + root * (1. - pull * smoothstep(0., .05, s) * smoothstep(0., .5, t));
  float an = 6.2832 * r.x, rad = sqrt(r.y) * lock.x * smoothstep(0., .035, s) * (1. + .5 * loose) * mix(1. - .35 * pull, .5 - .42 * pull, t * t); p += rad * (cos(an) * S + sin(an) * B);
  float R = wave.x * smoothstep(wave.z - .02, wave.z + .4, t) * (.7 + .6 * c.at.w), ph = 6.2832 * (s / (wave.y * (.8 + .45 * c.side.w)) + c.side.w * 7.) * sign(c.w.w) + (r.z - .5) * mix(2.2, .7, lock.y); p += R * (cos(ph) * S + sin(ph) * B);
  float f = lock.z * (.35 + r.z + 3.2 * loose) * smoothstep(0., .04, s) * (.4 + t); p += f * (sin(s * (190. + 160. * r.x) + r.y * 40.) * S + sin(s * (150. + 190. * r.y) + r.x * 40.) * B + .5 * sin(s * 620. + r.z * 50.) * S);
  p += sway.xyz * s * s * .35 * (.5 + .5 * sin(sway.w * 7. + dot(base, vec3(31., 23., 27.))) + .3 * sin(sway.w * 17. + r.x * 9.));
  vec4 e = texture(skull, (p - skullLo) / skullSize); float d = (e.w - .5) * .064, least = min(.0002 + .05 * s, .0011); if (d < least && d > -.02) p += normalize(e.xyz - .5) * (least - d);
  return p; }
`
const COMMON = `precision highp float; precision highp int; precision highp sampler3D;
uniform vec3 sunTo, sunLight, rimTo, rimLight, upTo, skyLight, groundLight; uniform vec3 melanin, greyMelanin; uniform vec2 finish; uniform float opacity;`
export const VERTEX = `${COMMON}
in vec2 corner; in vec4 root; in vec4 rnd; in vec4 more; uniform mat4 modelViewMatrix, projectionMatrix; uniform float pixel, few; uniform highp sampler3D volume; uniform vec3 volumeLo, volumeSize; ${STRAND_GLSL}
out vec3 vT, vP, vSigma, vBase; out vec4 vVol; out vec3 vAcross; out vec2 vLock;
void main() {
  Clump c = clump(root.w); vec3 base = c.at.xyz; for (int i = 0; i < 3; i++) if (c.w[i] >= .01) base -= c.w[i] * texelFetch(guides, ivec2(0, int(c.g[i])), 0).xyz;
  float size = min(1., more.y * mix(1., 2.2, few)), t = (min(more.x, 1. - size) + corner.y * size) * more.w * c.g.w, s, s2; vec3 p = strand(c, base, root.xyz, rnd, t, s), q = strand(c, base, root.xyz, rnd, t + .006, s2);
  vec4 a = modelViewMatrix * vec4(p, 1.), b = modelViewMatrix * vec4(q, 1.); vec3 T = normalize(b.xyz - a.xyz), side = normalize(cross(T, a.xyz)); float px = -a.z * pixel, w = max(wave.w * lock.w, px * .75) * (.75 + .5 * rnd.z), rest = s * (1. / max(corner.y, .05) - 1.), wide = w * mix(.5, 1., smoothstep(0., .012, rest));
  a.xyz += side * wide * .5 * corner.x; gl_Position = projectionMatrix * a; vT = T; vP = a.xyz; vAcross = vec3(corner.x * wide / px, wide / px, (fract(rnd.x * 7.3 + rnd.y * 3.1) - .5) * .07);
  vec3 own = melanin * (.82 + .4 * rnd.x) * mix(1.25, 1., smoothstep(0., .05, s)); vSigma = exp(mix(log(own), log(greyMelanin * (.6 + .8 * rnd.x)), more.z)); vBase = exp(-3.3 * sqrt(vSigma)); // one ribbon stands for some hairs, thus grey is a share
  float loose = step(.76, rnd.w), y = smoothstep(.004, .05, s); vVol = texture(volume, (p - volumeLo) / volumeSize);
  // a hair at the edge of its lock lies in the gap between two locks: dark; a loose hair shines less. Then the tips become thin.
  vLock = vec2(loose > .5 ? .55 : mix(1., mix(1.12, .30, smoothstep(.25, 1., rnd.y)), y * lock.y) * mix(.5, 1., smoothstep(.0, .035, s)), mix(.4, 1., smoothstep(0., .008, rest)));
}`
/** Short hairs that stand on the moving skin: brows, beard, stubble. Each root lies in a triangle of the face. */
export const FACE_VERTEX = `${COMMON}
in vec2 corner; in vec4 tri; in vec4 place; in vec4 kind; uniform mat4 modelViewMatrix, projectionMatrix; uniform float pixel, thick, curl; uniform vec2 longest; uniform highp sampler2D skin; uniform highp sampler3D volume; uniform vec3 volumeLo, volumeSize;
out vec3 vT, vP, vSigma, vBase; out vec4 vVol; out vec3 vAcross; out vec2 vLock;
vec3 at(float i) { return texelFetch(skin, ivec2(int(i) % 64, int(i) / 64), 0).xyz; }
void main() {
  vec3 A = at(tri.x), B = at(tri.y), C = at(tri.z), n = normalize(cross(B - A, C - A)), e = normalize(B - A), f = cross(n, e), root = A + place.x * (B - A) + place.y * (C - A); float an = place.z * 6.2832, L = kind.x * (kind.w > .5 ? longest.y : longest.x), lift = place.w, r = fract(tri.w), t = corner.y;
  vec3 d = cos(an) * e + sin(an) * f, S = cross(d, n); float R = kind.w > .5 ? curl : 0., b = 1. - .5 * lift * t; vec3 p, q;
  for (int i = 0; i < 2; i++) { float k = t + float(i) * .05, s = k * L; vec3 o = root + d * s * mix(1., .75, lift * (1. - k)) + n * (lift * s * (1. - .55 * k) + .00012) + R * k * (sin(s / .0031 + r * 6.28) * S + cos(s / .0031 + r * 6.28) * n) + S * (r - .5) * .35 * s * k + vec3(0., -.12, 0.) * s * k * lift; if (i == 0) p = o; else q = o; }
  vec4 a = modelViewMatrix * vec4(p, 1.), z = modelViewMatrix * vec4(q, 1.); vec3 T = normalize(z.xyz - a.xyz), side = normalize(cross(T, a.xyz)); float px = -a.z * pixel, w = thick * (.7 + .6 * r), keep = min(1., w / (px * .7)), wide = max(w, px * .7) * mix(1., .25, smoothstep(.35, 1., t)); float some = pow(keep, .3); if (fract(tri.w * 7.) > some) wide = 0.; /* a hair thinner than a pixel becomes fainter; only a few are left out */
  a.xyz += side * wide * .5 * corner.x; gl_Position = projectionMatrix * a; vT = T; vP = a.xyz; vAcross = vec3(corner.x * wide / px, max(wide / px, .01), (r - .5) * .2);
  vSigma = exp(mix(log(melanin * (.7 + .6 * r)), log(greyMelanin), kind.z)); vBase = exp(-3.3 * sqrt(vSigma)); vVol = texture(volume, (p - volumeLo) / volumeSize); vLock = vec2(1., min(1., 1.6 * keep / some));
}`
export const FRAGMENT = `${COMMON} ${FIBRE_GLSL}
in vec3 vT, vP, vSigma, vBase; in vec4 vVol; in vec3 vAcross; in vec2 vLock; out vec4 colour; uniform float exposure;
vec3 film(vec3 c) { c *= exposure / .6; c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); c = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c; return clamp(c, 0., 1.); }
void main() {
  // A wide ribbon shows as some single hairs.
  float x = vAcross.x / max(vAcross.y, 1e-4), many = clamp(floor(vAcross.y / 2.2), 1., 4.), cell = (x * .5 + .5) * many, k = fract(cell) * 2. - 1., thin = many > 1. ? 1. - smoothstep(.55, 1., abs(k)) * .85 : 1.;
  vec3 V = normalize(-vP), T = normalize(vT + vAcross.z * normalize(V - vT * dot(V, vT)) + .05 * (floor(cell) - .5 * many + .5) * V * step(1.5, many)), c = lit(T, V, sunTo, sunLight, vVol.r, vSigma, vBase, finish.x, finish.y) + lit(T, V, rimTo, rimLight, vVol.g, vSigma, vBase, finish.x, finish.y);
  float open = vVol.b; vec3 N = normalize(V - T * dot(V, T)), deep = vBase * mix(vec3(1.), .5 + vBase, 1. - open), sky = mix(groundLight, skyLight, .5 + .5 * dot(N, upTo)); c += deep * sky * (.12 + .88 * open) * .62; c += .006 * sky * open * open; float much = dot(c, vec3(.3, .6, .1)); if (much > .08) c *= (.08 + (much - .08) / (1. + (much - .08) / .12)) / much;
  c *= vLock.x; float alpha = thin * opacity * vLock.y; if (alpha < .06) discard; c = film(c); colour = vec4(mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)), alpha);
}`
