// Silhouette masks on a metric grid, IoU, and PNG output (no dependencies).
// Grid: 0.1 m per pixel, u from -15 to +15 m (image right), v from -2 to
// +28 m (up). Used by ref-masks.mjs and sil.mjs; the reasoning is in
// docs/crumble-blockout-20261214.md.
import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
export const RES = 0.1, W = 300, H = 300, U0 = -15, V0 = -2
export const toPx = (u, v) => [(u - U0) / RES, H - (v - V0) / RES]
export const newMask = () => new Uint8Array(W * H)
export function iou(a, b, rows = [0, H]) {
  let i = 0, u = 0
  for (let y = rows[0]; y < rows[1]; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (a[p] && b[p]) i++; if (a[p] || b[p]) u++ }
  return u ? i / u : 1
}
// Height bands in metres (v): legs, torso and fists, shoulders, head and hump.
export const BANDS = { low: [-2, 8], mid: [8, 17], top: [17, 28] }
export const bandRows = ([v0, v1]) => [Math.max(0, Math.round(H - (v1 - V0) / RES)), Math.min(H, Math.round(H - (v0 - V0) / RES))]
// Run-length text: alternating run lengths of 0 and 1, starting with 0.
export function pack(m) { const r = []; let v = 0, n = 0; for (const x of m) { if ((x ? 1 : 0) === v) n++; else { r.push(n); v ^= 1; n = 1 } } r.push(n); return r.join(',') }
export function unpack(s) { const m = new Uint8Array(W * H); let p = 0, v = 0; for (const n of s.split(',').map(Number)) { if (v) m.fill(1, p, p + n); p += n; v ^= 1 } return m }
const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c })
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
export function writePng(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h)
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1) }
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]))
}
// Overlay: both = dark grey, reference only = blue, model only = red; guide
// lines every 3.2 m (the sheet's grid).
export function overlay(ref, model) {
  const rgb = new Uint8Array(W * H * 3)
  for (let p = 0; p < W * H; p++) {
    const c = ref[p] && model[p] ? [70, 70, 70] : ref[p] ? [40, 110, 255] : model[p] ? [235, 50, 40] : [245, 242, 235]
    rgb.set(c, 3 * p)
  }
  for (let v = 0; v <= 25.6; v += 3.2) { const y = Math.round(toPx(0, v)[1]); if (y >= 0 && y < H) for (let x = 0; x < W; x += 2) if (!ref[y * W + x] && !model[y * W + x]) rgb.set([190, 180, 165], 3 * (y * W + x)) }
  return rgb
}
// Tile several W x H rgb images in a row with a 4 px gap.
export function tile(imgs) {
  const n = imgs.length, TW = n * W + (n - 1) * 4, out = new Uint8Array(TW * H * 3).fill(255)
  imgs.forEach((im, k) => { for (let y = 0; y < H; y++) out.set(im.subarray(y * W * 3, (y + 1) * W * 3), 3 * (y * TW + k * (W + 4))) })
  return [TW, H, out]
}
