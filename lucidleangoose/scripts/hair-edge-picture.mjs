// A picture of Ana's hair near the hairline without a GPU: the hair of hair-model.mjs, the skin of the face, and four samples for each pixel.
// node scripts/hair-edge-picture.mjs <out.png> [folder of lucidleangoose] [p4 | up | l4 | side | ends | top | front] [pixels of the full height]   (about 10 seconds; p4 and up: she lies on her side, l4: on the other side; `-` in place of the picture: only the numbers)
// It also counts the hairs that show skin (`veiled`) though dark hair or the scalp is behind them. check-hair-edge.mjs has the limits.
// The colour of the skin and of the scalp is only near to the app. Why and what to look for: skill faces, "The edge of the hair".
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { deflateSync, crc32 } from 'node:zlib'
import { SUN, FILL, SKY, GROUND, add, cross, dot, fract, hairModel, mix, sat, step, unit } from './hair-model.mjs'
/** Draws one view with a hairModel() and counts. out: file of the picture, or `-`. */
export function edgePicture(hair, which = 'p4', px = 480, out = '-') {
  const { g, face, own } = hair, pose = hair.posed({ p4: 'right', up: 'right', l4: 'left' }[which] ?? 'stand'), { sun, rim, up, light } = pose
  // camera in the frame of the head
  const V0 = { p4: [-1, -0.25, -0.9], l4: [1, -0.1, -0.5], up: [-1, 0, 0], side: [-1, 0, 0.1], ends: [-0.75, 0.25, 0.65], top: [0.1, 1, 0.9], front: [-0.45, 0.25, 1] }[which], dir = unit(g.frame.dir(V0)), mid = g.frame.m({ p4: [-6, 0.5, -3.2], l4: [7, 1, -2.5], up: [-7, 1.5, -2], side: [-7, 1, 0], ends: [-7.5, -1, -1], top: [0, 9, 6], front: [-2, 7, 7] }[which]), dist = 0.55, eye = add(mid, dir, dist), R = unit(cross([0, 1, 0], dir)), U = cross(dir, R), W = 190, HH = 150, pixel = (2 * Math.tan((37 / 2) * Math.PI / 180)) / px
  const cam = (p) => { const d = add(p, eye, -1); return [dot(d, R), dot(d, U), dot(d, dir)] }, scr = (c) => [W / 2 + c[0] / -c[2] / pixel, HH / 2 - c[1] / -c[2] / pixel, 1 / -c[2]]
  const SA = [[0.375, 0.125], [0.875, 0.375], [0.125, 0.625], [0.625, 0.875]], Z = new Float32Array(4 * W * HH), C = new Float32Array(12 * W * HH).fill(0); for (let i = 0; i < 4 * W * HH; i++) C.set([0.045, 0.11, 0.105], 3 * i)
  const tri = (A, B, D, paint) => { const a = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]); if (Math.abs(a) < 1e-9) return; const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], D[0]))), x1 = Math.min(W - 1, Math.floor(Math.max(A[0], B[0], D[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], D[1]))), y1 = Math.min(HH - 1, Math.floor(Math.max(A[1], B[1], D[1])))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let mask = 0; const zs = [0, 0, 0, 0]; for (let s = 0; s < 4; s++) { const X = x + SA[s][0], Y = y + SA[s][1], v = ((X - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (Y - A[1])) / a, w = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / a; if (v < 0 || w < 0 || v + w > 1) continue; mask |= 1 << s; zs[s] = A[2] + v * (B[2] - A[2]) + w * (D[2] - A[2]) } if (!mask) continue
      const v = ((x + .5 - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (y + .5 - A[1])) / a, w = ((B[0] - A[0]) * (y + .5 - A[1]) - (x + .5 - A[0]) * (B[1] - A[1])) / a; paint(x, y, mask, zs, v, w) } }
  // for each sample: what lies at the top and what is behind it (under). 0 to 1: a hair and how much skin it shows; -1 to -2: skin and how much of it is scalp with hair
  const top = new Float32Array(4 * W * HH).fill(-1), under = new Float32Array(4 * W * HH).fill(-1), ZB = new Float32Array(4 * W * HH), own1 = new Int32Array(4 * W * HH).fill(-1)
  const TONE = [0.55 * 1.06 * 0.947, 0.345 * 0.985 * 1.085, 0.255 * 0.9 * 1.182], base = own.map((s) => Math.exp(-3.3 * Math.sqrt(s)))
  { const { pos, n, common } = face, t = common.a.tri, fold = (v) => (v < n ? v : common.a.dup[v - n]), nor = face.nor, share = g.share
    for (let k = 0; k < t.length; k += 3) { const q = [0, 1, 2].map((j) => fold(t[k + j])); if (common.a.part[q[0]]) continue; const w = q.map((i) => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]), c = w.map(cam); if (c.some((v) => v[2] > -0.05)) continue
      const col = q.map((i, j) => { const nn = [nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]], l = light(add(w[j], nn, 0.004)), h = step(0.5, 1, share[i]), sh = h * (0.42 + 0.58 * Math.min(l[0], l[1])) * (0.62 + 0.38 * l[2]) * 0.28 + 1 - h, o = [0, 1, 2].map((e) => (TONE[e] / Math.PI) * sh * (SUN.colour[e] * l[0] * sat(dot(nn, sun)) + FILL.colour[e] * l[1] * sat(dot(nn, rim)) + Math.PI * 0.5 * mix(GROUND[e], SKY[e], 0.5 + 0.5 * dot(nn, up)) * 0.6)), lum = (o[0] + o[1] + o[2]) / 3, bl = (base[0] + base[1] + base[2]) / 3; return o.map((v, e) => mix(v, (base[e] / bl) * lum * 0.63, 0.92 * h)) }), [A, B, D] = c.map(scr)
      tri(A, B, D, (x, y, mask, zs, v, e) => { v = sat(v); e = sat(e); for (let s = 0; s < 4; s++) if (mask >> s & 1) { const o = 4 * (y * W + x) + s; if (zs[s] > Z[o]) { Z[o] = zs[s]; for (let j = 0; j < 3; j++) C[3 * o + j] = col[0][j] * (1 - v - e) + col[1][j] * v + col[2][j] * e; const [h0, h1, h2] = q.map((i) => step(0.5, 1, share[i])); top[o] = -1 - (h0 * (1 - v - e) + h1 * v + h2 * e) } } }) } }
  const grain = (x, y) => fract(52.9829189 * fract(x * 0.06711056 + y * 0.00583715))
  const strand = (n, how) => { const root = add(hair.strand(pose, n, 0).p, mid, -1); if (Math.hypot(...root) > 0.13) return
    let was = null
    for (const q of hair.strandAt(pose, n, eye, pixel, dir)) {
      const c = cam(q.p), T = [dot(q.T, R), dot(q.T, U), dot(q.T, dir)], side = unit(cross(T, c)), now = { e0: scr(add(c, side, -q.wide / 2)), e1: scr(add(c, side, q.wide / 2)), ...(({ c, k }) => ({ col: c, k }))(hair.seen(pose, q)), alpha: q.alpha, az: q.az }
      if (was) { const A = was, B2 = now, put = (x, y2, mask, zs, h) => { const al = mix(A.alpha, B2.alpha, h), cc = [0, 1, 2].map((i) => mix(A.col[i], B2.col[i], h)); if (how !== 'core' && al < 0.06) return; if (how === 'mask') { const tt = fract(grain(x + .5, y2 + .5) + A.az * 7); mask &= (1 << Math.min(Math.floor(al * 4 + tt), 4)) - 1 } for (let i = 0; i < 4; i++) if (mask >> i & 1) { const o = 4 * (y2 * W + x) + i, k = mix(A.k, B2.k, h); if (zs[i] < Z[o]) { if (own1[o] !== n && zs[i] > ZB[o]) { ZB[o] = zs[i]; under[o] = k } continue } if (own1[o] !== n) { ZB[o] = Z[o]; under[o] = top[o] } own1[o] = n; top[o] = k; if (how === 'blend') for (let j = 0; j < 3; j++) C[3 * o + j] = mix(C[3 * o + j], cc[j], al); else { Z[o] = zs[i]; for (let j = 0; j < 3; j++) C[3 * o + j] = cc[j] } } }
        tri(A.e0, A.e1, B2.e0, (x, y2, mk, zs, v, e) => put(x, y2, mk, zs, sat(e))); tri(A.e1, B2.e1, B2.e0, (x, y2, mk, zs, v, e) => put(x, y2, mk, zs, sat(v + e))) }
      was = now } }
  const many = hair.drawn(pixel, dist); for (let n = 0; n < many; n++) strand(n, hair.outer(n) ? 'mask' : 'core')
  let veiled = 0, wrong = 0; for (let o = 0; o < top.length; o++) if (top[o] > 0.2) { veiled++; if (ZB[o] && ((under[o] >= 0 && under[o] < 0.15) || under[o] < -1.4)) wrong++ }
  const film = (l) => { let c = l.map((v) => v / 0.6); const m = (a, v) => [0, 1, 2].map((i) => a[i] * v[0] + a[3 + i] * v[1] + a[6 + i] * v[2]); c = m([.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777], c); c = c.map((v) => (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081)); c = m([1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602], c); return c.map((v) => { v = sat(v); return v < .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055 }) }
  if (out !== '-') { const K = 5, raw = Buffer.alloc((3 * W * K + 1) * HH * K); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { let c = [0, 0, 0]; for (let s = 0; s < 4; s++) { const v = film([0, 1, 2].map((j) => C[3 * (4 * (y * W + x) + s) + j])); c = add(c, v, .25) } for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) for (let k = 0; k < 3; k++) raw[(y * K + i) * (3 * W * K + 1) + 1 + 3 * (x * K + j) + k] = 255 * c[k] }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o }, hd = Buffer.alloc(13); hd.writeUInt32BE(W * K, 0); hd.writeUInt32BE(HH * K, 4); hd[8] = 8; hd[9] = 2
  writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])) }
  return { many, veiled, wrong, all: top.length }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , out, folder = '.', which = 'p4', px = 480] = process.argv, hair = await hairModel(folder), { many, veiled, wrong, all } = edgePicture(hair, which, px, out)
  console.log(folder, which, many, 'of', hair.g.N, 'strands,', hair.outers, 'with a soft edge; veiled', veiled, 'of these wrong', wrong, 'of', all)
}
