// A plain picture of skull, jaw bone, teeth, eyes and triangles without a GPU, to judge the forms while they are made. Orthographic, one light. PPM through zlib to PNG.
import { deflateSync } from 'node:zlib'
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs'
import { near, tooth, eye, face, bodies, place } from './head.mjs'
const { hypot, cos, sin, floor, max, min } = Math
export const MM = 0.0005 / (process.env.ZOOM || 1), W = 480, H = 600, centre = [+(process.env.FORE ?? 0), face.eyes[0].at[1] - +(process.env.DOWN ?? (process.env.ZOOM ? 0.035 : 0.02)), (face.eyes[0].at[2] + face.eyes[1].at[2]) / 2]
/** yaw: 0 front, 90 her left side (degrees). */
export const view = (yaw, pitch = 0) => { const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, fw = [-cos(a) * cos(b), -sin(b), sin(a) * cos(b)], rt = [-sin(a), 0, -cos(a)], up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]]; return { yaw, pitch, fw, rt, up, at: (x, y, z) => [0, 1, 2].map((k) => centre[k] + rt[k] * (x - W / 2) * MM + up[k] * (H / 2 - y) * MM + fw[k] * z), of: (p) => { const d = p.map((v, k) => v - centre[k]), dot = (q) => d[0] * q[0] + d[1] * q[1] + d[2] * q[2]; return [dot(rt) / MM + W / 2, H / 2 - dot(up) / MM, dot(fw)] } } }
let away = null // for a cut: places where the head is taken away
const all = (p) => { if (away?.(p)) return 0.003; let d = min(near('cranium', p), near('mandible', p)); for (const b of [tooth(p)[0] - 0.0007, eye(p)]) d = min(d, b); return d }
/** Depth and colour of the still head for a view, kept in a folder. */
export function still(v, folder, cut = null) {
  away = cut; const f = `${folder}/still-${v.yaw}-${v.pitch}-${process.env.ZOOM || 1}${cut ? '-cut' : ''}.bin`; if (existsSync(f)) { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
  const o = new Float32Array(4 * W * H).fill(9)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let z = -0.16, d = 1; for (let k = 0; k < 160 && z < 0.16; k++) { d = all(v.at(x, y, z)); if (d < 0.0002) break; z += max(d * 0.9, 0.0002) + (d >= 0.0039 ? 0.002 : 0) }
    if (d >= 0.0002) continue; const p = v.at(x, y, z), e = 0.0006, g = [0, 1, 2].map((k) => all(p.map((q, r) => q + (r === k ? e : 0))) - all(p.map((q, r) => q - (r === k ? e : 0)))), l = hypot(...g) || 1, t = tooth(p)[0] < 0.0012 ? 2 : eye(p) < 0.0005 ? 3 : 1, s = max(0, -(g[0] * v.fw[0] + g[1] * v.fw[1] + g[2] * v.fw[2]) / l) * 0.6 + 0.25 + 0.2 * max(0, g[1] / l)
    o.set([z, t, s, 0], 4 * (x + W * y))
  }
  mkdirSync(folder, { recursive: true }); writeFileSync(f, Buffer.from(o.buffer)); return o
}
const TONE = { 0: [120, 112, 104], 1: [226, 216, 194], 2: [245, 242, 232], 3: [250, 250, 255] }
/** meshes: { P: places, T: triangles, tone(i corner index, triangle) -> [r, g, b], shade }. */
export function picture(v, back, meshes, { lines = null } = {}) {
  const z = new Float32Array(W * H).fill(9), c = new Uint8Array(3 * W * H); for (let i = 0; i < W * H; i++) { const t = back?.[4 * i + 1] ?? 9, k = t < 9 ? t : 0, s = k ? back[4 * i + 2] : 1; if (k) z[i] = back[4 * i]; for (let q = 0; q < 3; q++) c[3 * i + q] = min(255, TONE[k][q] * s) }
  for (const { P, T, tone, sheer = 1, normals = null } of meshes) for (let t = 0; t < T.length; t += 3) {
    const q = [0, 1, 2].map((k) => v.of([P[3 * T[t + k]], P[3 * T[t + k] + 1], P[3 * T[t + k] + 2]])), [A, B, C] = q, area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(area) < 1e-9) continue
    const e = [0, 1, 2].map((k) => P[3 * T[t + 1] + k] - P[3 * T[t] + k]), f = [0, 1, 2].map((k) => P[3 * T[t + 2] + k] - P[3 * T[t] + k]), nn = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...nn) || 1, face_ = nn.map((x) => x / l)
    for (let y = max(0, floor(min(A[1], B[1], C[1]))); y <= min(H - 1, max(A[1], B[1], C[1])); y++) for (let x = max(0, floor(min(A[0], B[0], C[0]))); x <= min(W - 1, max(A[0], B[0], C[0])); x++) {
      const b = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / area, d = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / area; if (b < 0 || d < 0 || b + d > 1) continue
      const at = x + W * y, h = A[2] + b * (B[2] - A[2]) + d * (C[2] - A[2]); if (h >= z[at] || (sheer < 1 && (x + y) % 3)) continue
      const w = [1 - b - d, b, d]; let N = face_; if (normals) { N = [0, 1, 2].map((k) => w[0] * normals[3 * T[t] + k] + w[1] * normals[3 * T[t + 1] + k] + w[2] * normals[3 * T[t + 2] + k]); const m = hypot(...N) || 1; N = N.map((x) => x / m) }
      z[at] = h; const s = Math.abs(N[0] * v.fw[0] + N[1] * v.fw[1] + N[2] * v.fw[2]) * 0.65 + 0.22 + 0.18 * max(0, N[1]), k = tone(t, w); for (let r = 0; r < 3; r++) c[3 * at + r] = min(255, max(0, k[r] * s))
    }
  }
  if (lines) for (const [p, r, g, b] of lines) { const [x, y] = v.of(p).map(Math.round); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) { const at = 3 * (x + i + W * (y + j)); c[at] = r; c[at + 1] = g; c[at + 2] = b } }
  return c
}
/** Several pictures side by side in one PNG. */
export function save(file, list) {
  const n = list.length, w = W * n, raw = Buffer.alloc((3 * w + 1) * H); for (let y = 0; y < H; y++) list.forEach((c, i) => Buffer.from(c.buffer).copy(raw, y * (3 * w + 1) + 1 + 3 * W * i, 3 * W * y, 3 * W * (y + 1)))
  const crcT = Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1; return i >>> 0 }), crc = (b) => { let r = -1; for (const x of b) r = crcT[(r ^ x) & 255] ^ (r >>> 8); return (r ^ -1) >>> 0 }
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b }, head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
}
export { bodies, place }
