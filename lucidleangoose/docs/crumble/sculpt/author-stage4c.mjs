// Stage 4c of the Crumble sculpt: the stage4b weak list, P0 first
// (docs/crumble-stage4c-20261214.md). Built on the stage-2 forms
// (author-stage2.mjs) with the stage-2 head, horns and hump lip taken out:
// 1 P0 a new head fitted to the sheet's head paths, scored on its own (every
//   head stroke has part 'head'; sil.mjs scores the head volume and a window
//   of the outline round it): a square block from the front, round in
//   profile, crown at 22 m and below the hump, chin at 18 m, face plane
//   1 m ahead of the chest, so the outline steps down from the hump to the crown;
// 2 the brow: one dark shelf 0.6 m thick over the full face width, added after
//   the crust shell so no crack parts it; horizontal eye cups under it; a wide
//   mouth slit (about 65% of the face);
// 3 the furnace 0.7 m lower (top at 16.6 m: 1.5 m of pale chest under the
//   chin), its lip one continuous ring of crust on the chest surface with four
//   carved cracks that show the molten inside;
// 4 the crust: one shell with large plates on the hump and small ones at the
//   hem, 40% of borders fused, cracks dark and narrow (no pale grout), a ragged
//   hem (noise on the mask edge), plates that stand only 0.04 m proud;
// 5 the forearm: one streak from 13 m down into a 1.2 m cuff band at 9.2-10.4 m;
// 6 toasting on the pale body (bake.mjs 'toast'): creases, heat round the
//   furnace, up-facing slopes under the cap, broad patches;
// 7 drips that hang on the surface and taper from 0.6 m wide to a thin neck
//   and a bulb; thicker horns with three charred rings; taller, flat-soled feet.
// Every add stroke has a part (head, body, armL, armR, legL, legR): the
// stage-5 skinning groups.
//   node author-stage4c.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BOUNDS } from './author-blockout.mjs'
import { stage2 } from './author-stage2.mjs'
import { kit, P, field, frame, nrm, sub, addv, len } from './sculptkit.mjs'
const E = (c, r) => ({ t: 'ellipsoid', c, r })
const near = (a, b) => a && b && a.every((x, i) => Math.abs(x - b[i]) < 1e-6)
// The same hem noise as bake.mjs (vnoise), so drips start on the real hem.
function hash3(i, j, k) { let h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
function vnoise(x, y, z, w) {
  x /= w; y /= w; z /= w
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), q = f(z - k)
  let r = 0
  for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) r += hash3(i + a + 101, j + b + 37, k + c + 11) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? q : 1 - q)
  return 2 * r - 1
}
export const HEM = [0.7, 2.2]
export const FURNACE = { y0: 10.6, h: 6.0 }
export const CRUST = { mask: null, except: null }
// The head, fitted to the sheet's head paths (front 0.90, side 0.89 on its own).
export function head(add) {
  const V = P.vanilla, h = (s) => add({ ...s, part: 'head' })
  h({ t: 'ecyl', c: [0, 19.7, 3.1], r: [2.15, 2.3], h: 1.45, rr: 0.9, col: V, k: 0.3 }) // skull: square from the front and side, round in plan
  for (const s of [1, -1]) h({ t: 'ellipsoid', c: [s * 0.85, 20.85, 2.95], r: [1.3, 1.2, 1.6], col: V, k: 0.6 }) // crown: two lobes, square from the front, round in profile
  h({ t: 'ecyl', c: [0, 18.72, 3.15], r: [1.8, 2.1], h: 0.72, rr: 0.75, col: V, k: 0.4 }) // jaw, its underside flat over the chest
}
export function brow(add) {
  add({ t: 'rbox', c: [0, 20.65, 5.0], h: [2.1, 0.3, 0.6], rr: 0.29, col: P.crust, k: 0.22, part: 'head' }) // one shelf, 0.6 m thick
  add({ t: 'rbox', c: [0, 20.72, 4.6], h: [2.05, 0.3, 0.5], rr: 0.25, col: P.dark, k: 0.3, part: 'head' }) // its root into the crown crust
}
export function horns(add, rnd) {
  for (const s of [1, -1]) {
    const Q = [[1.5, 21.6, 2.5], [1.85, 22.2, 2.45], [2.35, 23.0, 2.35], [2.7, 24.0, 2.25], [2.9, 24.7, 2.4], [2.95, 25.4, 2.6]].map((p) => [s * p[0], p[1], p[2]])
    const R = [0.72, 0.64, 0.55, 0.4, 0.25, 0.08]
    add({ t: 'ellipsoid', c: [s * 1.45, 21.55, 2.5], r: [1.0, 0.4, 1.0], col: P.charred, k: 0.3, part: 'head' }) // collar in the crown crust
    for (let i = 0; i < Q.length - 1; i++) add({ t: 'capsule', a: Q[i], b: Q[i + 1], ra: R[i], rb: R[i + 1], col: P.horn, k: i ? 0.1 : 0.3, part: 'head' })
    for (const [i, f] of [[1, 0.35], [2, 0.2], [2, 0.75]]) { // three chunky rings, a little proud
      const a = Q[i], b = Q[i + 1], c = addv(a, sub(b, a), f), rr = R[i] + (R[i + 1] - R[i]) * f
      add({ t: 'ellipsoid', c, r: [rr * 1.1, 0.09, rr * 1.1], frame: frame(nrm(sub(b, a)), rnd()), col: P.charred, k: 0.06, part: 'head' })
    }
  }
}
// Parts for the add strokes that have none: arms and legs by place.
function label(S) {
  for (const s of S) {
    if (s.part || s.op === 'shell' || s.op === 'paint') continue
    const c = s.c ?? s.a.map((x, i) => (x + s.b[i]) / 2)
    s.part = Math.abs(c[0]) > 6.0 && c[1] > 3 ? (c[0] > 0 ? 'armL' : 'armR') : c[1] < 8.0 && Math.abs(c[0]) > 1.5 ? (c[0] > 0 ? 'legL' : 'legR') : 'body'
  }
  return S
}
export function stage4c(K = kit(20261219)) {
  const { S, ell, cap, cut, add, paint, rnd } = K
  const sym = (f) => { for (const s of [1, -1]) f(s) }
  // ---- Forms: stage 2 without its head, horns, hump lip and feet.
  const drop = (s) => s.t === 'rbox' || (s.col && s.col[0] < 0.2 && s.op !== 'cut') || near(s.c, [0, 19.7, 3.2]) || near(s.c, [0, 20.45, 4.55]) || near(s.c, [0, 21.4, -0.5]) ||
    (s.op === 'cut' && s.c && s.c[1] > 18 && s.c[2] > 4) || (s.c && s.c[1] < 2.0 && Math.abs(s.c[0]) > 3 && s.t === 'ellipsoid')
  const base = stage2(kit(20261216)).filter((s) => !drop(s))
  for (const s of base) {
    // the back 0.3 m in (the side overlay showed it 0.3-0.5 m behind the sheet from 8 to 19 m)
    if (s.c && s.c[2] < -2 && s.c[1] > 8 && s.c[1] < 19.5 && !s.op) s.c = [s.c[0], s.c[1], s.c[2] + 0.3]
    S.push(s)
  }
  // The hump's front edge: a soft saddle that runs down to the back of the crown (the step).
  ell([0, 21.2, 0.2], [2.6, 0.55, 1.0], P.vanilla, 0.6)
  // Feet: flat soles, a rounded mound 2.6 m tall, no slipper ledge.
  sym((s) => { ell([s * 4.2, 0.9, 0.45], [2.4, 1.75, 3.35], P.vanilla, 0.8); ell([s * 4.2, 1.6, 0.1], [2.1, 1.6, 2.4], P.vanilla, 0.8) })
  cut({ t: 'ellipsoid', c: [0, -60, 0], r: [80, 60, 80], k: 0.3 }) // the ground plane again, under the new feet
  // ---- 1 The head (P0). First a soft pocket in the shoulder mass beside each
  // cheek, so the sides of the head show in profile and a shadow outlines it
  // (the head strokes come after, so the cut does not touch them).
  sym((s) => cut({ t: 'ellipsoid', c: [s * 3.1, 19.9, 3.3], r: [0.95, 1.5, 1.5], k: 0.9, col: P.shade }))
  head(add)
  // ---- 3 Furnace lip, before the crust: one continuous ring on the chest surface.
  const F0 = field(S)
  const surfZ = (x, y) => { let a = -1, b = 9; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (F0.f([x, y, m]) < 0) a = m; else b = m } return a }
  const fy = (t) => FURNACE.y0 + FURNACE.h * t, fw = (t) => 1.05 * Math.sin(Math.PI * t) ** 0.8 + 0.08
  const ring = []
  for (let i = 0; i <= 40; i++) { const t = i / 40; ring.push([fw(t) + 0.3, fy(t)]) }
  for (let i = 39; i >= 1; i--) { const t = i / 40; ring.push([-(fw(t) + 0.3), fy(t)]) }
  ring.push(ring[0])
  const rp = ring.map(([x, y]) => [x, y, surfZ(x, y) + 0.05])
  for (let i = 0; i < rp.length - 1; i++) {
    const r = 0.42 + 0.06 * Math.sin(i * 1.7), r2 = 0.42 + 0.06 * Math.sin((i + 1) * 1.7)
    cap(rp[i], rp[i + 1], r, r2, P.dark, 0.3, { part: 'body' })
  }
  // ---- 4 The crust shell.
  const mask = [E([0, 23.2, -1.2], [10.5, 5.1, 8.2])]
  for (const [x, y, z] of [[5.2, 19.2, 1.5], [-5.4, 19.0, 1.2], [6.6, 18.7, -1.2], [-6.4, 18.9, -1.6], [3.0, 18.9, -4.2], [-2.6, 19.2, -4.4], [0.2, 18.6, -4.8]])
    mask.push(E([x, y, z], [1.3, 1.1, 1.3])) // tongues of the draped edge
  mask.push(E([0, 21.75, 2.9], [2.7, 1.0, 2.6])) // the crown top, down to the brow
  sym((s) => {
    mask.push(E([s * 8.85, 9.8, 1.3], [2.25, 0.62, 2.45])) // the cuff band, 1.2 m
    mask.push({ t: 'capsule', a: [s * 10.15, 13.0, 0.45], b: [s * 10.05, 10.2, 0.95], ra: 0.28, rb: 0.7 }) // the streak down the outer forearm into the cuff
  })
  const except = [E([0, 19.1, 3.6], [2.6, 2.0, 2.9])] // the face and the jaw stay pale
  CRUST.mask = mask; CRUST.except = except
  add({ op: 'shell', mask, except, t: 0.42, inset: 0.38, ramp: 0.6, cell: 3.4, edgeCell: 1.5, edgeBand: 1.2, fuse: 0.4, crack: 0.12, dig: 0.1, hem: HEM, halo: 1.5,
    col: P.crust, col2: P.charred, crackCol: P.charred, crackMix: 0.6, crackPale: 0, golden: P.golden, dark: [20.0, 23.5] })
  // ---- 2 The brow shelf and the horns, after the shell (no crack parts them).
  brow(add)
  horns(add, rnd)
  // ---- 3 The furnace cavity, cracks in the lip, the molten wall and the core.
  for (let t = 0.02; t <= 0.98; t += 0.04) cut({ t: 'ellipsoid', c: [0, fy(t), 5.0], r: [fw(t), 0.55, 1.9], k: 0.15, col: P.molten, glow: 0.55 })
  for (const [t, s] of [[0.22, 1], [0.6, 1], [0.38, -1], [0.8, -1]]) { // four carved cracks across the lip, molten inside
    const x = s * (fw(t) + 0.3), y = fy(t)
    cut({ t: 'ellipsoid', c: [x, y, surfZ(x, y) + 0.35], r: [0.55, 0.07, 0.3], k: 0.04, col: P.molten, glow: 0.6 })
  }
  ell([0, fy(0.5), 3.05], [0.95, 2.7, 0.5], P.molten, 0.35, { glow: 0.85, part: 'body' })
  ell([0, fy(0.47), 3.3], [0.3, 1.8, 0.35], P.core, 0.3, { glow: 1.0, part: 'body' })
  for (let t = 0.1; t <= 0.9; t += 0.2) sym((s) => paint({ t: 'sphere', c: [s * (fw(t) + 0.02), fy(t), 4.3], r: 0.3, k: 0.25, col: P.amber, glow: 0.3 })) // glow on the inner rim only
  // ---- 2 The face: horizontal eye cups under the shelf, embers at the back; a wide mouth slit.
  sym((s) => cut({ t: 'ellipsoid', c: [s * 0.95, 19.95, 5.35], r: [0.62, 0.3, 0.55], k: 0.12, col: P.socket, part: 'head' }))
  sym((s) => { ell([s * 0.95, 19.92, 4.88], [0.36, 0.16, 0.2], P.molten, 0.05, { glow: 0.95, part: 'head' }); ell([s * 0.95, 19.92, 4.98], [0.18, 0.08, 0.1], P.core, 0.04, { glow: 1, part: 'head' }) })
  cut({ t: 'ellipsoid', c: [0, 18.85, 5.4], r: [1.45, 0.14, 0.5], k: 0.08, col: P.socket, part: 'head' })
  ell([0, 18.85, 4.95], [1.2, 0.07, 0.12], P.ember, 0.04, { glow: 0.3, part: 'head' })
  // ---- 7 Drips that hang: from the hem, the furnace lower lip and the cuffs.
  const F = field(S.filter((s) => s.op !== 'shell'))
  function drip(top, length, r0, part) {
    let q = top
    const pts = [q], n = Math.max(3, Math.round(length / 0.3))
    for (let i = 1; i <= n; i++) { q = F.project([q[0], q[1] - length / n, q[2]]); pts.push(q) }
    const rad = (u) => (u < 0.75 ? r0 * (1 - 0.7 * (u / 0.75)) : r0 * 0.3)
    const out = (p, r) => addv(p, F.grad(p), 0.45 * r)
    for (let i = 0; i < n; i++) cap(out(pts[i], rad(i / n)), out(pts[i + 1], rad((i + 1) / n)), rad(i / n), rad((i + 1) / n), P.amber, i ? 0.08 : 0.2, { glow: 0.06, part })
    add({ t: 'sphere', c: out(pts[n], r0 * 0.5), r: r0 * 0.5, col: P.amber, k: 0.1, glow: 0.1, part })
  }
  const inMask = (p) => { let d = 1e9; for (const m of mask) d = Math.min(d, field([m]).f(p)); d += HEM[0] * (0.65 * vnoise(...p, HEM[1]) + 0.35 * vnoise(...p, HEM[1] * 0.4)); for (const m of except) d = Math.max(d, -field([m]).f(p)); return d }
  const placed = []
  for (let tries = 0; tries < 3000 && placed.length < 10; tries++) {
    const x = (rnd() * 2 - 1) * 8.0, z = -6 + 11 * rnd()
    if (Math.abs(x) < 3.0 && z > 1.0) continue // not on the face or the chest front
    let y = 23; while (y > 17.5 && F.f([x, y, z]) > 0) y -= 0.1
    let p = F.project([x, y, z])
    if (!(p[1] > 17.8 && p[1] < 21.5)) continue
    // walk down to the hem
    for (let k = 0; k < 40 && inMask(p) < 0; k++) p = F.project([p[0], p[1] - 0.15, p[2]])
    const d = inMask(p)
    if (d < 0 || d > 0.3 || F.grad(p)[1] > 0.6) continue
    if (placed.some((q) => len(sub(p, q)) < 2.4)) continue
    placed.push(p)
    drip(addv(p, [0, 0.35, 0]), 1.2 + 1.8 * rnd() ** 1.3, 0.24 + 0.08 * rnd(), Math.abs(p[0]) > 6.0 ? (p[0] > 0 ? 'armL' : 'armR') : 'body')
  }
  drip([0.1, FURNACE.y0 + 0.1, surfZ(0.1, FURNACE.y0 + 0.1) + 0.2], 2.0, 0.3, 'body') // the furnace's lower lip
  sym((s) => drip([s * 10.0, 9.35, 1.7], 1.1, 0.2, s > 0 ? 'armL' : 'armR')) // the cuffs
  return label(S)
}
export const TOAST = {
  golden: [0.8, 0.55, 0.26], deep: [0.62, 0.33, 0.1], crease: 0.9, up: 0.45, upY: [10, 19], patch: 0.4, patchW: 2.6, max: 0.85,
  heat: [[[0, FURNACE.y0 + FURNACE.h / 2, 4.2], 4.6, 0.55]],
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage4c()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S, toast: TOAST }))
  console.log(S.length, 'strokes', Object.entries(S.reduce((a, s) => ((a[s.part ?? '-'] = (a[s.part ?? '-'] ?? 0) + 1), a), {})).join(' '))
}
