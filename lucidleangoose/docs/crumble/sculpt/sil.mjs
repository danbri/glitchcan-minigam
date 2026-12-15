// Score a baked sculpt's orthographic silhouettes against the reference
// sheet: IoU per view, and per height band (legs 0-8 m, torso 8-17 m,
// shoulders/head/hump 17-28 m). Front, side and back are compared with the
// sheet's own figures; the three-quarter views with a proxy built from the
// sheet (each part's front and side outlines joined by elliptical cross
// sections), because the sheet has no three-quarter figure.
// Run from lucidleangoose/:
//   node docs/crumble/sculpt/sil.mjs <mesh-dir> <out-prefix> [parts=all]
// Writes <out-prefix>.json and <out-prefix>.png (overlays: grey both, blue
// sheet only, red model only; views front, side, back, 3/4, back 3/4 high).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { W, H, U0, V0, RES, BANDS, bandRows, iou, unpack, newMask, overlay, tile, writePng } from './masklib.mjs'
const [dir, outp, partsArg = 'all'] = process.argv.slice(2)
const REF = JSON.parse(readFileSync(new URL('./masks/ref-masks.json', import.meta.url))).views
const PAIRS = { legs: ['legs', 'legs'], body: ['body', 'body'], arms: [['armL', 'armR'], 'arm'], head: ['head', 'head'] }
const want = partsArg === 'all' ? Object.keys(PAIRS) : partsArg.split(',')
const union = (view, names) => { const m = newMask(); for (const n of [names].flat()) unpack(REF[view][n]).forEach((x, i) => { if (x) m[i] = 1 }); return m }
const sheetMask = (view) => union(view, want.map((p) => view === 'side' ? PAIRS[p][1] : PAIRS[p][0]).flat())
export const VIEWS = [
  { name: 'front', a: 0, e: 0, ref: 'front' },
  { name: 'side', a: -90, e: 0, ref: 'side' },
  { name: 'back', a: 180, e: 0, ref: 'back' },
  { name: 'three-quarter', a: 45, e: 0, ref: 'hull' },
  { name: 'back-three-quarter-high', a: 150, e: 10, ref: 'hull' },
]
const basis = (a, e) => { a *= Math.PI / 180; e *= Math.PI / 180; return [[Math.cos(a), 0, -Math.sin(a)], [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)]] }
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
// The proxy volume: per part, per 0.1 m row, front x-intervals x side
// z-intervals, each pair an ellipse; points every 0.1 m.
// Gaps of 3 px or less (outline strokes between a drip and the body) are closed.
function intervals(m, row) {
  const r = []; let s = -1
  for (let x = 0; x <= W; x++) { const on = x < W && m[row * W + x]; if (on && s < 0) s = x; if (!on && s >= 0) { if (r.length && s - r.at(-1)[1] <= 4) r.at(-1)[1] = x - 1; else r.push([s, x - 1]); s = -1 } }
  return r
}
function hullPoints(parts = want) {
  const pts = []
  for (const p of parts) {
    const F = union('front', PAIRS[p][0]), S = union('side', PAIRS[p][1])
    for (let row = 0; row < H; row++) {
      const y = V0 + (H - row - 0.5) * RES
      for (const [fa, fb] of intervals(F, row)) for (const [sa, sb] of intervals(S, row)) {
        const mx = U0 + ((fa + fb + 1) / 2) * RES, hx = ((fb - fa + 1) / 2) * RES, mz = U0 + ((sa + sb + 1) / 2) * RES, hz = ((sb - sa + 1) / 2) * RES
        for (let x = -hx; x <= hx; x += RES) for (let z = -hz; z <= hz; z += RES) if ((x / hx) ** 2 + (z / hz) ** 2 <= 1) pts.push(mx + x, y, mz + z)
      }
    }
  }
  return pts
}
function splat(pts, a, e, px = 2) {
  const [r, up] = basis(a, e), m = newMask()
  for (let i = 0; i < pts.length; i += 3) {
    const p = [pts[i], pts[i + 1], pts[i + 2]]
    const x = Math.floor((dot(p, r) - U0) / RES), y = Math.floor(H - (dot(p, up) - V0) / RES)
    for (const [dx, dy] of px === 1 ? [[0, 0]] : [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < W && Y >= 0 && Y < H) m[Y * W + X] = 1 }
  }
  return m
}
// The model: fill each mesh triangle (pixel centres).
function rasterMesh(pos, ids, a, e) {
  const [r, up] = basis(a, e), m = newMask(), n = pos.length / 3
  const px = new Float32Array(n), py = new Float32Array(n)
  for (let i = 0; i < n; i++) { const p = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]; px[i] = (dot(p, r) - U0) / RES - 0.5; py[i] = H - (dot(p, up) - V0) / RES - 0.5 }
  for (let t = 0; t < ids.length; t += 3) {
    const A = ids[t], B = ids[t + 1], C = ids[t + 2]
    const x0 = Math.max(0, Math.ceil(Math.min(px[A], px[B], px[C]))), x1 = Math.min(W - 1, Math.floor(Math.max(px[A], px[B], px[C])))
    const y0 = Math.max(0, Math.ceil(Math.min(py[A], py[B], py[C]))), y1 = Math.min(H - 1, Math.floor(Math.max(py[A], py[B], py[C])))
    const d = (px[B] - px[A]) * (py[C] - py[A]) - (px[C] - px[A]) * (py[B] - py[A])
    if (Math.abs(d) < 1e-12) continue
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w0 = ((px[B] - x) * (py[C] - y) - (px[C] - x) * (py[B] - y)) / d, w1 = ((px[C] - x) * (py[A] - y) - (px[A] - x) * (py[C] - y)) / d
      if (w0 >= -1e-6 && w1 >= -1e-6 && w0 + w1 <= 1 + 1e-6) m[y * W + x] = 1
    }
  }
  return m
}
const meta = JSON.parse(readFileSync(dir + '/mesh.json', 'utf8')), buf = readFileSync(dir + '/mesh.bin')
const pos = new Float32Array(buf.buffer, buf.byteOffset, meta.vertices * 3)
const ids = new Uint32Array(buf.buffer, buf.byteOffset + meta.vertices * 40, meta.indices)
const hull = VIEWS.some((v) => v.ref === 'hull') ? hullPoints() : null
// The head on its own (stage 4c). A high whole-view IoU does not prove that
// the head reads: the head is about 2% of the side area. Two scores per view:
// - head: the closed head volume (the strokes with part 'head' in the stroke
//   list the bake names, with their own blends and cuts, sampled every 0.1 m)
//   against the sheet's head paths (face block and horns; the 3/4 views use a
//   head-only proxy hull). It checks the head's size, shape and place.
// - headWin: the whole silhouettes inside a window round the sheet's head
//   (its box plus 1 m). It checks that the head shows in the outline: in
//   profile, the step from the hump down to the crown and the face ahead of
//   the chest.
import { field as strokeField } from './sculptkit.mjs'
let headPts = null
const CUBE = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a, b, c].map((q) => q * 0.045))))
const srcFile = process.env.STROKES ?? meta.src
if (srcFile && existsSync(srcFile)) {
  const hs = JSON.parse(readFileSync(srcFile, 'utf8')).strokes.filter((s) => s.part === 'head' && s.op !== 'paint' && s.op !== 'shell')
  if (hs.some((s) => s.op !== 'cut')) {
    const F = strokeField(hs), pts = []
    for (let x = -5.95; x < 6; x += RES) for (let y = 15.05; y < 27; y += RES) for (let z = -3.95; z < 9; z += RES) if (F.f([x, y, z]) < 0) for (const o of CUBE) pts.push(x + o[0], y + o[1], z + o[2])
    headPts = pts
  }
}
const headHull = headPts ? hullPoints(['head']) : null
function windowRows(m, pad = 10) {
  let x0 = W, x1 = -1, y0 = H, y1 = -1
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return [Math.max(0, x0 - pad), Math.min(W - 1, x1 + pad), Math.max(0, y0 - pad), Math.min(H - 1, y1 + pad)]
}
function iouBox(a, b, [x0, x1, y0, y1]) {
  let i = 0, u = 0
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = y * W + x; if (a[p] && b[p]) i++; if (a[p] || b[p]) u++ }
  return u ? i / u : 1
}
const headImgs = []
const res = { mesh: dir, parts: want, views: {} }, imgs = []
for (const v of VIEWS) {
  const ref = v.ref === 'hull' ? splat(hull, v.a, v.e) : sheetMask(v.ref)
  const mod = rasterMesh(pos, ids, v.a, v.e)
  const bands = Object.fromEntries(Object.entries(BANDS).map(([k, b]) => [k, +iou(ref, mod, bandRows(b)).toFixed(3)]))
  res.views[v.name] = { iou: +iou(ref, mod).toFixed(3), bands, ref: v.ref }
  imgs.push(overlay(ref, mod))
  if (headPts) {
    const href = v.ref === 'hull' ? splat(headHull, v.a, v.e) : union(v.ref, 'head')
    const hmod = splat(headPts, v.a, v.e, 1)
    res.views[v.name].head = +iou(href, hmod).toFixed(3)
    res.views[v.name].headWin = +iouBox(ref, mod, windowRows(href)).toFixed(3)
    headImgs.push(overlay(href, hmod))
  }
  // PROFILE=1: per-metre rows, sheet intervals | model intervals (metres).
  if (process.env.PROFILE && v.e === 0 && v.ref !== 'hull') {
    const fmt = (m, row) => intervals(m, row).map(([a, b]) => `${(U0 + a * RES).toFixed(1)}..${(U0 + (b + 1) * RES).toFixed(1)}`).join(' ')
    console.log('#', v.name)
    for (let y = 0.5; y < 26; y += 1) { const row = Math.round(H - (y - V0) / RES); console.log(y.toFixed(1).padStart(5), fmt(ref, row).padEnd(40), '|', fmt(mod, row)) }
  }
}
writeFileSync(outp + '.json', JSON.stringify(res, null, 1))
writePng(outp + '.png', ...tile(imgs))
if (headPts) writePng(outp + '-head.png', ...tile(headImgs))
console.log(Object.entries(res.views).map(([k, v]) => `${k} ${v.iou} [${Object.values(v.bands).join(' ')}]${v.head != null ? ' head ' + v.head + ' headWin ' + v.headWin : ''}`).join('\n'))
