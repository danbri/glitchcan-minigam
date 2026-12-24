// The hair of Ana on the CPU, for the checks and the pictures: poses, the light volume, and copies of strand(), strandAt(), fibre(), lit() and seen() of docs/studies/faces/hair-gpu.js.
// The numbers of the ends come from the shader text. If you change one of these functions in the shader, change it here. Lessons: skill faces, "The edge of the hair".
import { readFileSync as r } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import * as now from '../docs/studies/faces/hair.js'
import { Face as FaceNow, unpack as unpackFile } from '../docs/studies/faces/face.js'
import { SUN, FILL, SKY, GROUND } from '../src/engine/ana/light.js'
import { ANA_FACE } from './layers/ana-face.mjs'

export { SUN, FILL, SKY, GROUND }
export const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
export const mix = (a, b, t) => a + (b - a) * t, sat = (x) => Math.min(1, Math.max(0, x)), step = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t) }, fract = (x) => x - Math.floor(x)

/** A file of docs/studies/faces, and Ana's face in the form of the app before a person is made of it. */
const faces = new URL('../docs/studies/faces/', import.meta.url)
export const ANA = { name: 'Ana', form: 'F' }, readFaceFile = (f) => { const x = r(new URL(f, faces)); return unpackFile(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)) }
export const restingFace = (options = {}, change = () => {}) => { const face = new FaceNow(readFaceFile('face.bin'), readFaceFile('ana.bin'), { ...ANA_FACE, ...options }); change(face); now.heal(face); return face }

/** folder: lucidleangoose of the version to look at. most: strands of the groom; 0: as in the app at the nearest level. */
export async function hairModel(folder = '.', most = 0) {
  const at = pathToFileURL(resolve(folder) + '/docs/studies/faces/')
  const { Face, unpack } = await import(new URL('face.js', at)), { Field, FULL, fieldsOf, Motion, POINTS: P, Volume, absorb, groom, heal, levelOf, LEAST, WIDTH, greyOf, hairOver } = await import(new URL('hair.js', at)), { HAIR_WGSL, split } = await import(new URL('hair-gpu.js', at))
  const load = (f) => { const x = r(new URL(f, at)); return unpack(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)) }
  most ||= 2 * FULL
  const u = load('ana.hair.bin'), face = new Face(load('face.bin'), load('ana.bin'), { age: 0.1, wide: 0.955, soft: 1, uneven: 0 }); heal(face)
  const g = groom({ name: 'Ana', form: 'F' }, face, fieldsOf?.(u) ?? { head: new Field(u.head, u.a.head), chest: new Field(u.chest, u.a.chest) }, most), S = g.S, N0 = g.frame.m([0, 5, -1])
  const { seg, wide: wmul } = levelOf(g, 'near', most), GM = greyOf(S), own = absorb(S.melanin).slice(0, 3), far = split(g)
  // a turn about the middle of the head: x to a side, z on the back or the front; then the middle is `high` over the floor
  const turned = (axis, a, high) => { const c = Math.cos(a), s = Math.sin(a), m = axis === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0], y = N0[1] + (high - N0[1]) * Math.min(1, Math.abs(a) / 1.5); return [...m, ...[0, 1, 2].map((k) => [N0[0], y, N0[2]][k] - m[k] * N0[0] - m[4 + k] * N0[1] - m[8 + k] * N0[2]), 1] }
  const I = turned('x', 0, N0[1]), push = [0.8779, -0.4789, 0, 0, 0.4789, 0.8779, 0, 0, 0, 0, 1, 0, -0.7121, 0.1767, 0, 1], low = [0.9997, 0.0234, 0.0001, 0, -0.0234, 0.9997, 0, 0, -0.0001, 0, 1, 0, 0.0238, -0.0018, 0, 1]
  const POSES = { groom: null, stand: () => [I, I, null], left: (t) => [turned('x', 1.5 * t, 0.085), null, 0], right: (t) => [turned('x', -1.5 * t, 0.085), null, 0], back: (t) => [turned('z', 1.5 * t, 0.105), null, 0], front: (t) => [turned('z', -1.5 * t, 0.115), null, 0], push: () => [push, low, null] }
  /** The guides after four seconds in a pose, and all that the light needs. M: head to world. */
  const kept = new Map(), posed = (name) => { if (!kept.has(name)) kept.set(name, pose(name)); return kept.get(name) }, pose = (name) => {
    let rest = g.rest, M = I, floor = null
    if (POSES[name]) { const m = new Motion(g); for (let k = 0; k < 240; k++) { const [H, C, f] = POSES[name](Math.min(1, k / 30)); m.floor = floor = f; m.step(1 / 60, H, C ?? H, [0, 0, 0], 0); M = H } rest = m.out }
    const back = (d) => [0, 1, 2].map((c) => M[4 * c] * d[0] + M[4 * c + 1] * d[1] + M[4 * c + 2] * d[2]), up = back([0, 1, 0]), sun = back(SUN.to), rim = back(FILL.to), G = { ...g, rest }
    const lie = floor === null ? null : [...up, M[13] - floor] // height over the floor of a place p in the frame of the head: dot(p, up) + the last number
    let vol = null
    const light = (p) => { if (!vol) { vol = new Volume(g); vol.fill(rest); vol.light([sun, rim]); while (vol.light([sun, rim])); }
      const q = [0, 1, 2].map((k) => Math.min(vol.n[k] - 1.001, Math.max(0, (p[k] - vol.lo[k]) / vol.h))), i = q.map(Math.floor), f = q.map((v, k) => v - i[k]), o = [0, 0, 0, 0]; for (let c = 0; c < 8; c++) { const w = [0, 1, 2].reduce((s, k) => s * ((c >> k) & 1 ? f[k] : 1 - f[k]), 1), a = 4 * (i[0] + (c & 1) + vol.n[0] * (i[1] + ((c >> 1) & 1) + vol.n[1] * (i[2] + (c >> 2)))); for (let k = 0; k < 4; k++) o[k] += (w * vol.data[a + k]) / 255 } return o }
    return { name, rest, G, M, up, sun, rim, lie, light }
  }
  const hairy = (hairOver ?? now.hairOver)(g), bareAt = (p, nn, d) => step(0.25, 0.375, 0.5 - 0.25 * hairy(add(p, nn, -d))), text = HAIR_WGSL(0, '', '', S.ends).split('fn strandAt(')[1].split('@vertex')[0], cut = (from, to) => text.split(from)[1].split(to)[0], alone = text.includes('let behind')
  // strand(): the place at t (0 to 1 of the lock) without sway, with the push out of the head and the floor. Returns { p, next, far, long, skin }.
  const clumps = g.clumps, strand = (pose, n, from) => {
    const { G, lie } = pose, rest = G.rest, c = g.a[4 * n + 3], o = 16 * c, R = [0, 1, 2, 3].map((k) => g.b[8 * n + k] / 255), w3 = [clumps[o + 8], clumps[o + 9], clumps[o + 10]], gi = [clumps[o + 4], clumps[o + 5], clumps[o + 6]], turn = clumps[o + 11], sx = [clumps[o + 12], clumps[o + 13], clumps[o + 14]], sw = clumps[o + 15], root = [g.a[4 * n], g.a[4 * n + 1], g.a[4 * n + 2]]
    let base = [clumps[o], clumps[o + 1], clumps[o + 2]]; const along = sat(from) * (P - 1), k = Math.min(Math.floor(along), P - 2), pt = (i, q) => { const j = 3 * (i * P + q); return [rest[j], rest[j + 1], rest[j + 2]] }
    let a = [0, 0, 0], b = [0, 0, 0], before = [0, 0, 0], after = [0, 0, 0], L = 0
    for (let i = 0; i < 3; i++) { if (w3[i] < 0.01) continue; base = add(base, pt(gi[i], 0), -w3[i]); const A = pt(gi[i], k), Z = pt(gi[i], k + 1), w = w3[i]; a = add(a, A, w); b = add(b, Z, w); L += w * g.long[gi[i]]; before = add(before, k > 0 ? pt(gi[i], k - 1) : add([2 * A[0], 2 * A[1], 2 * A[2]], Z, -1), w); after = add(after, k < P - 2 ? pt(gi[i], k + 2) : add([2 * Z[0], 2 * Z[1], 2 * Z[2]], A, -1), w) }
    const T = unit(add(b, a, -1)), U = unit(add(sx, T, -dot(T, sx))), B = cross(T, U), loose = R[3] > 0.75 ? (R[3] - 0.75) * 4 : 0, tight = S.clump[1], pull = tight * Math.abs(turn) * (1 - 0.7 * loose), an = 6.2832 * R[0], ring = add([0, 0, 0].map((_, i) => Math.cos(an) * U[i]), B, Math.sin(an)), out = []
    let away = [0, 0, 0], skin = null
    for (let j = 0; j < 2; j++) {
      const t = from + 0.006 * j, s = t * L, q = Math.min(along - k + 0.006 * (P - 1) * j, k === P - 2 ? 1 : 2), e = -0.5 * q * (1 - q), at1 = 1 - pull * step(0, 0.05, s) * step(0, 0.5, t), rad = Math.sqrt(R[1]) * (S.clump[0] / 2000) * (S.ends ? mix(0.6, 1.5, fract(c * 0.618034)) : 1) * step(0, 0.035, s) * (1 + 0.5 * loose) * mix(1 - 0.35 * pull, 0.5 - 0.42 * pull, t * t)
      let p = [0, 1, 2].map((i) => base[i] + mix(a[i], b[i], q) + e * ((1 - q) * (before[i] - 2 * a[i] + b[i]) + q * (a[i] - 2 * b[i] + after[i])) + root[i] * at1 + rad * ring[i])
      const wave = (far.tops?.[n + 1] > far.tops?.[n] ? 0.75 : 1) * (S.wave[0] / 1000) * step(S.wave[2] - 0.02, S.wave[2] + 0.4, t) * (0.7 + 0.6 * clumps[o + 3]), ph = 6.2832 * (s / ((S.wave[1] / 1000) * (0.8 + 0.45 * sw)) + sw * 7) * Math.sign(turn) + (R[2] - 0.5) * mix(2.2, 0.7, tight); p = add(add(p, U, wave * Math.cos(ph)), B, wave * Math.sin(ph))
      const f = (S.fuzz / 1000) * (0.35 + R[2] + 3.2 * loose) * step(0, 0.04, s) * (0.4 + t); p = add(add(p, U, f * (Math.sin(s * (190 + 160 * R[0]) + R[1] * 40) + (alone ? 0 : 0.5) * Math.sin(s * 620 + R[2] * 50))), B, f * Math.sin(s * (150 + 190 * R[1]) + R[0] * 40))
      if (!j) { const nn = [0, 0, 0], d = g.head.at(...p, nn), least = Math.min(0.0002 + 0.05 * s, 0.0011); skin = [...nn, d]; if (d < least && d > -0.02) away = nn.map((v) => v * (least - d) * (alone ? step(-0.012, -0.004, d) : 1)) }
      p = add(p, away); if (lie) { const y = 0.0012 + 0.012 * fract(R[0] * 5.3 + R[1] * 3.7) * step(0, 0.03, s) - dot(p, lie) - lie[3]; if (y > 0) p = add(p, lie, y) }
      out.push(p)
    }
    return { p: out[0], next: out[1], far: from * L, long: L, skin }
  }
  // strandAt(): these lines of the shader are also good JavaScript
  const faint = (k, all) => [k * all * mix(0.6, 1, k), k * all, k * all]
  const varied = text.includes('let id = '), form = new Function('faint', 'exp', 'c', 'w', 'rnd', 'more', 'corner', 'p', 'root', 'g', 'H', 'mix', 'smoothstep', 'select', 'max', 'fract', `const size = 1; let small = ${cut('let small = ', 'let wide')} ; let y = ${cut('let y = ', ';')}; ${varied ? 'let id = ' + cut('let id = ', 'let own').replaceAll('f32(c)', 'c') : ''} return { ${varied ? 'az: turn, rough, ' : ''} wide: ${cut('let wide = ', ';')}, sigma: ${cut('let own = H.melanin.xyz * ', ';')}, shade: ${cut('let shade = ', ';')}, alpha: ${cut('f(shade, ', '), H.look.z').replace(', deep', '')} }`)
  /** The points of a strand as strandAt() makes them. eye: in the frame of the head. pixel: size of a pixel at 1 m. view: direction from the picture to the eye. */
  const strandAt = (pose, n, eye, pixel, view) => {
    const b = g.b, w = b[8 * n + 7] / 255, [x, y, z, last] = [0, 1, 2, 3].map((k) => b[8 * n + k] / 255), lock = clumps[16 * g.a[4 * n + 3] + 7], hair = WIDTH * wmul * (far.tops?.[n + 1] > far.tops?.[n] ? 0.62 : 1), az = (fract(x * 7.3 + y * 3.1) - 0.5) * 0.07, grey = b[8 * n + 6] / 255, points = []
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, q = strand(pose, n, t * w * lock), px = -dot(add(q.p, eye, -1), view) * pixel, one = varied ? 0.55 + 0.9 * z : 0.75 + 0.5 * z, full = Math.max(hair, px * LEAST) * one
      const f = form(faint, Math.exp, g.a[4 * n + 3], full, { x, y, z, w: last }, { w }, { y: t }, q, { w: g.rim ? g.rim[n] / 512 : 0 }, { w: lock }, { lock: { y: S.clump[1] } }, mix, step, (a, b2, c) => (c ? b2 : a), Math.max, fract)
      const sigma = own.map((v, i) => Math.exp(mix(Math.log(v * (f.sigma[i] ?? f.sigma)), Math.log(GM[i] * (0.6 + 0.8 * x)), grey * (1 - GM[3] * step(0.012, 0.055, q.far))))), V = unit(add(eye, q.p, -1)), nn = unit(q.skin), facing = dot(nn, V)
      const bare = bareAt(q.p, nn, q.skin[3]), free = Math.max(g.rim ? (2 * g.rim[n]) / 512 : 0, bare), behind = alone ? [bare * step(0.1, 0.45, facing) * (1 - step(0.006, 0.015, q.skin[3])) * (1 - WIDTH / Math.max(hair, px * LEAST)), Math.max(dot(nn, pose.sun), 0), Math.max(dot(nn, pose.rim), 0), free, step(0.015, 0.045, q.far) * step(-0.25, 0.1, nn[0])] : [0, 0, 0, 0, 0]
      points.push({ ...q, t, px, az, ...f, sigma, base: sigma.map((v) => Math.exp(-3.3 * Math.sqrt(v))), T: unit(add(q.next, q.p, -1)), V, behind })
    }
    return points
  }
  const bell = (b, x) => Math.exp((-0.5 * x * x) / (b * b)) / (2.5066 * b), schlick = (c) => { const k = 1 - sat(c); return 0.0465 + 0.9535 * k ** 5 }
  const fibre = (T, V, L, sg, rough, shift, crowd) => { const sl = Math.max(-1, Math.min(1, dot(T, L))), sv = Math.max(-1, Math.min(1, dot(T, V))), cd = Math.cos(0.5 * Math.abs(Math.asin(sv) - Math.asin(sl))), lp = add(L, T, -sl), vp = add(V, T, -sv), cp = dot(lp, vp) / Math.sqrt(dot(lp, lp) * dot(vp, vp) + 1e-5), ch = Math.sqrt(sat(0.5 + 0.5 * cp)), n1 = 1.19 / cd + 0.36 * cd, sum = sl + sv
    const first = bell(rough * 1.41421 * Math.max(ch, 0.25), sum + 2 * shift) * 0.13 * ch * schlick(Math.sqrt(sat(0.5 + 0.5 * dot(V, L)))) * (1 - 0.35 * crowd), o = sg.map((v) => first * (alone ? 0.245 + 0.455 * Math.exp(3.3 * (Math.sqrt(sg[0]) - Math.sqrt(v))) : 1)); const a = 1 / n1, h = ch * (1 + a * (0.6 - 0.8 * cp)); let f = schlick(cd * Math.sqrt(sat(1 - h * h))); const ins = Math.sqrt(sat(1 - h * h * a * a)) / cd, k1 = bell(rough * 0.5, sum - shift) * 0.14 * (1 - 0.85 * crowd) * Math.exp(-3.65 * cp - 3.98) * (1 - f) ** 2; f = schlick(cd * 0.5); const k2 = bell(rough * 2, sum - 4 * shift) * Math.exp(17 * cp - 16.78) * (1 - f) ** 2 * f * 0.6; return o.map((v, i) => v + k1 * Math.exp(-2 * sg[i] * ins) + k2 * Math.exp((-2.4 * sg[i]) / cd)) }
  const lit = (T, V, L, col, open, sg, bs, rough, shift, crowd) => { const tau = 0.8 - 10 * Math.log(Math.max(open, 0.003)), one = fibre(T, V, L, sg, rough, shift, crowd).map((v) => v * Math.exp(-0.1 * tau) * 1.35), Nn = unit(add(V, T, -dot(V, T))), wrap = (dot(Nn, L) + 1) * 0.25 + 0.12, sinT = Math.sqrt(Math.max(0, 1 - dot(T, L) ** 2)); return [0, 1, 2].map((i) => col[i] * (Math.min(one[i], bs[i] + 0.1) + bs[i] * Math.exp(-tau * (0.055 + 0.05 * Math.sqrt(sg[i]))) * wrap * sinT * 0.46)) }
  const [, a1, a2] = /smoothstep\(([.\d]+), ([.\d]+), light\.a\)/.exec(HAIR_WGSL(0, '', '', S.ends)).map(Number)
  /** seen(): linear light of one point (k: how much of it is skin), x: place across the ribbon. light: [sun, rim, sky, hairs round it]; shade: false leaves the shade of the lock out; under: false leaves the skin behind it out. */
  const seen = (pose, q, { x = 0, light = pose.light(q.p), shade = true, under = true } = {}) => {
    const { p, base: bs, sigma: sg, V } = q, lone = 1 - step(0.04, 0.13, light[3]), crowd = step(a1, a2, light[3]), many = Math.min(4, Math.max(1, Math.floor(q.wide / q.px / 2.2))), cell = (x * 0.5 + 0.5) * many, thin = many > 1 ? 1 - step(0.55, 1, Math.abs(fract(cell) * 2 - 1)) * 0.85 : 1, T = unit(add(q.T, unit(add(V, q.T, -dot(V, q.T))), q.az)), open = light[2], Nn = unit(add(V, T, -dot(V, T)))
    const rough = 0.115 * (q.rough ?? 1); let c = lit(T, V, pose.sun, SUN.colour, light[0], sg, bs, rough, 0.035, crowd); const d = lit(T, V, pose.rim, FILL.colour, light[1], sg, bs, rough, 0.035, crowd), sky = [0, 1, 2].map((i) => mix(GROUND[i], SKY[i], 0.5 + 0.5 * dot(Nn, pose.up)))
    c = c.map((v, i) => v + d[i] + bs[i] * mix(1, 0.5 + bs[i], 1 - open) * sky[i] * (0.12 + 0.88 * open) * mix(1.7, 0.62, step(0, 0.5, light[0])) + 0.006 * sky[i] * open * open)
    const much = 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]; if (much > 0.08) c = c.map((v) => (v * (0.08 + (much - 0.08) / (1 + (much - 0.08) / 0.12))) / much)
    const s = shade ? mix(q.shade, 1, (alone ? Math.max(q.behind[3], 0.6) : q.behind[3]) * lone) : 1, skin = [0.552, 0.369, 0.271].map((v, i) => v * mix(1, [0.46, 0.39, 0.35][i], q.behind[4] ?? 0) * (0.318 * (SUN.colour[i] * light[0] * q.behind[1] + FILL.colour[i] * light[1] * q.behind[2]) + 0.3 * sky[i])), k = under ? 0.85 * q.behind[0] * lone : 0
    return { c: c.map((v, i) => mix(v * s, skin[i], k)), k, alpha: thin * q.alpha, skin, crowd, lone, light }
  }
  /** How many of the strands the app draws with a pixel of this size at 1 m and the head at this distance. */
  const drawn = (pixel, dist) => Math.max(60, Math.ceil(g.N * Math.min(1, (wmul * WIDTH) / (LEAST * pixel * dist))))
  /** For the checks, also with an old version: is the skin next to this point bare, and what light comes from it? */
  const bare = (q) => bareAt(q.p, unit(q.skin), q.skin[3]), skinAt = (pose, q, l) => { const nn = unit(q.skin), up = 0.5 + 0.5 * dot(nn, pose.up); return [0.552, 0.369, 0.271].map((v, i) => v * (0.318 * (SUN.colour[i] * l[0] * Math.max(dot(nn, pose.sun), 0) + FILL.colour[i] * l[1] * Math.max(dot(nn, pose.rim), 0)) + 0.3 * mix(GROUND[i], SKY[i], up))) }
  return { bare, skinAt, g, S, face, seg, own, drawn, POSES: Object.keys(POSES), posed, strand, strandAt, seen, outer: (n) => far.before[n + 1] > far.before[n] || far.tops?.[n + 1] > far.tops?.[n], outers: far.before[g.N] + (far.tops?.[g.N] ?? 0), P }
}
