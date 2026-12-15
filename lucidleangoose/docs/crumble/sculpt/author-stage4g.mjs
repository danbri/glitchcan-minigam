// Stage 4g of the Crumble sculpt: the stage4f moderator's list, strokes and
// values only, the silhouette frozen. P0: the long furnace cracks that ran out
// into the chest read as rods sticking out of the rim; all four cracks now stay
// inside the rim plates (0.25-0.45 m). P1: a narrow dark caramel crease line
// (0.25/0.12/0.05) in a smaller golden halo along the arm-torso contact, and
// toast over the shoulder top; toast on the jaw sides and the face-to-body
// seam; the mouth slit 3.0 m wide (68% of the face) with a caramel lower lip;
// hotter eye embers; the rim plates charred. Render: view-08 is now a long-lens
// true profile (render.mjs, 12 degree field of view from 120 m). The stage-4f
// header follows.
// Stage 4f of the Crumble sculpt: the stage4e moderator's list, a value pass
// with the silhouette frozen. The baked brow colour was the fault, not the
// sheen: the cheek toast and the face slab bled into the brow's lower lobes
// (baked 0.35/0.22/0.11 against the intended 0.07/0.02/0.006). Now the face
// paints come before the brow, and the brow lobes are painted charred once
// more at the end. The furnace cracks are recessed grooves that glow only on
// the floor; the rim is five charred plates with gaps, 0.3 m at the top and
// 0.66 m at the bottom, seated 0.12 m into the chest; smaller, hotter eye embers; a caramel crease line
// with a golden band along the arm-torso contact. The stage-4e header follows.
// Stage 4e of the Crumble sculpt: the stage4d moderator's list, value and
// local geometry on the head and furnace only, the silhouette frozen. The
// brow: four lobes of different depths, the outer two 0.45 m lower over the
// eye cups, two bites in the lower edge, no raised band behind it (its top
// sinks into the crown crust); the furnace rim seated 0.25 m into the chest
// (no plank in profile), deeper notches, longer cracks, glow on its inner
// side; the face toasted on the cheekbones and under the brow; a smaller jaw
// undercut; a toasted crease between the arm and the torso; drips balanced
// left and right. Render change (render.mjs): the sheen only on pale
// surfaces, so dark crust reads dark. The stage-4d header follows.
// Stage 4d of the Crumble sculpt: the stage4c moderator's list on the stage-4c
// model (author-stage4c.mjs; docs/crumble-stage4c-20261214.md, section 4).
// P0: the brow as four fused charred crust lumps grown out of the crown crust,
// sagging at the outer ends over the eye cups (no plank, no cap peak), the
// horn roots on the crown plates behind it; the side read: the jaw 0.3 m
// lower, a soft undercut under the jaw, no saddle stroke in front of the hump
// (a notch shows in profile), the head 0.2 m forward. P1: a wider mouth slit
// on a flat face slab, deeper eye cups, an uneven furnace lip with notches and
// irregular cracks (two run out into the chest), 7 clustered drips with a
// dark root, a thin neck and a bulb. P2: larger hump plates and smaller hem
// plates, wider smooth cracks, charred crack floors only, a narrower golden
// halo, warmer toasting only on up-facing and creased surfaces, a toasted
// streak that fades into the cuff, lower and wider feet with no ankle pinch.
// The stage-4c header follows.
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
const BROW = [0.07, 0.022, 0.006]
export const FURNACE = { y0: 10.6, h: 6.0 }
export const CRUST = { mask: null, except: null }
// The head, fitted to the sheet's head paths (front 0.90, side 0.89 on its own).
export function head(add) {
  const V = P.vanilla, h = (s) => add({ ...s, part: 'head' })
  h({ t: 'ecyl', c: [0, 19.7, 3.2], r: [2.15, 2.3], h: 1.45, rr: 0.9, col: V, k: 0.3 }) // skull: square from the front and side, round in plan
  for (const s of [1, -1]) h({ t: 'ellipsoid', c: [s * 0.85, 20.85, 3.05], r: [1.3, 1.2, 1.6], col: V, k: 0.6 }) // crown: two lobes, square from the front, round in profile
  h({ t: 'ecyl', c: [0, 18.6, 3.2], r: [1.65, 1.95], h: 0.8, rr: 0.8, col: V, k: 0.4 }) // jaw, its underside flat over the chest
  h({ t: 'rbox', c: [0, 19.45, 4.85], h: [1.7, 1.0, 0.45], rr: 0.5, col: V, k: 0.35 }) // a flat face slab: the face as wide as the head
}
export function brow(add) {
  // Four fused charred lumps, 0.6 m thick at the centre, sagging at the outer
  // ends over the eye cups; the back of each runs up into the crown crust.
  const B = BROW
  for (const [x, y, z, rx, ry, rz] of [[-0.55, 20.58, 5.0, 0.95, 0.34, 0.75], [0.6, 20.55, 4.88, 1.0, 0.32, 0.7], [-1.55, 20.18, 4.65, 0.68, 0.3, 0.68], [1.5, 20.15, 4.55, 0.7, 0.28, 0.7]])
    add({ t: 'ellipsoid', c: [x, y, z], r: [rx, ry, rz], col: B, k: 0.35, part: 'head' }) // four lobes, different depths; the outer two lower over the eye cups
  for (const [x, z] of [[-0.9, 5.4], [1.25, 5.05], [-1.75, 4.95]]) add({ t: 'ellipsoid', c: [x, 20.2, z], r: [0.3, 0.15, 0.18], col: B, k: 0.12, part: 'head' }) // a ragged lower edge
  for (const x of [-0.25, 0.95]) add({ op: 'cut', t: 'ellipsoid', c: [x, 20.26, 5.65], r: [0.2, 0.16, 0.3], k: 0.08, col: B, part: 'head' }) // two bites
}
export function horns(add, rnd) {
  for (const s of [1, -1]) {
    const Q = [[1.5, 21.6, 2.5], [1.85, 22.2, 2.45], [2.35, 23.0, 2.35], [2.7, 24.0, 2.25], [2.9, 24.7, 2.4], [2.95, 25.4, 2.6]].map((p) => [s * p[0], p[1], p[2]])
    const R = [0.72, 0.64, 0.55, 0.4, 0.25, 0.08]
    add({ t: 'ellipsoid', c: [s * 1.45, 21.5, 2.5], r: [0.85, 0.4, 0.9], col: P.charred, k: 0.3, part: 'head' }) // collar in the crown crust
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
export function stage4g(K = kit(20261220)) {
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
  // Feet: flat soles, a rounded mound 2.6 m tall, no slipper ledge.
  sym((s) => { ell([s * 4.2, 0.55, 0.5], [2.65, 1.35, 3.4], P.vanilla, 0.9); ell([s * 4.0, 2.5, 0.0], [2.2, 1.5, 2.45], P.vanilla, 1.2) })
  cut({ t: 'ellipsoid', c: [0, -60, 0], r: [80, 60, 80], k: 0.3 }) // the ground plane again, under the new feet
  // ---- 1 The head (P0). First a soft pocket in the shoulder mass beside each
  // cheek, so the sides of the head show in profile and a shadow outlines it
  // (the head strokes come after, so the cut does not touch them).
  sym((s) => cut({ t: 'ellipsoid', c: [s * 3.1, 19.9, 3.5], r: [0.95, 1.5, 1.5], k: 0.9, col: P.shade }))
  sym((s) => cut({ t: 'ellipsoid', c: [s * 4.7, 19.8, 3.9], r: [2.0, 1.5, 1.5], k: 1.2, col: P.vanilla })) // the shoulder fronts beside the head set back, as on the sheet's side figure, so the head shows in profile
  head(add)
  // ---- 3 Furnace lip, before the crust: one continuous ring on the chest surface.
  const F0 = field(S)
  const surfZ = (x, y) => { let a = -1, b = 9; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (F0.f([x, y, m]) < 0) a = m; else b = m } return a }
  const fy = (t) => FURNACE.y0 + FURNACE.h * t, fw = (t) => 1.05 * Math.sin(Math.PI * t) ** 0.8 + 0.08
  const ring = []
  for (let i = 0; i <= 40; i++) { const t = i / 40; ring.push([fw(t) + 0.3, fy(t)]) }
  for (let i = 39; i >= 1; i--) { const t = i / 40; ring.push([-(fw(t) + 0.3), fy(t)]) }
  ring.push(ring[0])
  const rp = ring.map(([x, y]) => [x, y, surfZ(x, y) - 0.12]) // seated in the chest: no plank in profile
  for (let i = 0; i < rp.length - 1; i++) {
    // thick and sagging at the bottom, thin at the top point, uneven
    const th = (j) => 0.3 + 0.36 * Math.max(0, 1 - (rp[j][1] - FURNACE.y0) / FURNACE.h) ** 1.5 + 0.05 * Math.sin(j * 1.7) + 0.04 * Math.sin(j * 4.1)
    if ([9, 25, 41, 57, 71].includes(i)) { paint({ t: 'sphere', c: rp[i], r: 0.35, k: 0.1, col: P.ember, glow: 0.45 }); continue } // gaps between five plates
    const r = th(i), r2 = th(i + 1)
    cap(rp[i], rp[i + 1], r, r2, Math.floor(i / 16) % 2 ? BROW : P.charred, 0.3, { part: 'body' })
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
  add({ op: 'shell', mask, except, t: 0.42, inset: 0.38, ramp: 0.6, cell: 4.0, edgeCell: 1.1, edgeBand: 1.0, fuse: 0.4, crack: 0.16, dig: 0.1, hem: HEM, halo: 0.8,
    col: P.crust, col2: P.charred, crackCol: P.charred, crackMix: 1, crackPale: 0, golden: P.golden, dark: [20.0, 23.5] })
  sym((s) => { for (const [y, w] of [[14.4, 0.35], [13.7, 0.6]]) paint({ t: 'sphere', c: [s * 10.1, y, 0.4], r: 0.55, k: 0.5, col: w < 0.5 ? P.golden : P.amber }) }) // the streak fades in, golden to caramel
  // ---- 2 The brow and the horns, after the shell (no crack parts them).
  sym((s) => { paint({ t: 'sphere', c: [s * 1.55, 19.2, 4.7], r: 0.75, k: 0.6, col: P.golden }); paint({ t: 'ellipsoid', c: [s * 1.7, 19.85, 4.7], r: [0.45, 0.35, 0.55], k: 0.3, col: P.golden }) }) // toasted cheek planes, before the brow
  sym((s) => { paint({ t: 'ellipsoid', c: [s * 2.0, 18.7, 4.0], r: [0.5, 0.9, 1.2], k: 0.5, col: P.golden }); paint({ t: 'ellipsoid', c: [s * 2.4, 19.5, 3.4], r: [0.45, 1.4, 1.2], k: 0.5, col: P.amber }) }) // jaw sides and the face-to-body seam
  brow(add)
  horns(add, rnd)
  // ---- 3 The furnace cavity, cracks in the lip, the molten wall and the core.
  for (let t = 0.02; t <= 0.98; t += 0.04) cut({ t: 'ellipsoid', c: [0, fy(t), 5.0], r: [fw(t), 0.55, 1.9], k: 0.15, col: P.molten, glow: 0.55 })
  // Four tapered cracks across the lip at uneven angles and lengths, molten
  // inside; the two long ones run out into the pale chest.
  for (const [t, s, L, ang] of [[0.2, 1, 0.45, -0.5], [0.63, 1, 0.3, 0.35], [0.36, -1, 0.42, 0.3], [0.82, -1, 0.25, -0.2]]) {
    const n = Math.max(2, Math.round(L / 0.12))
    for (let i = 0; i < n; i++) {
      const u = i / n, x = s * (fw(t) + 0.1 + L * u * Math.cos(ang)), y = fy(t) + L * u * Math.sin(ang)
      const z = surfZ(x, y), r = 0.14 * (1 - 0.7 * u) + 0.03
      cut({ t: 'sphere', c: [x, y, z - 0.02], r: r + 0.06, k: 0.05, col: P.charred }) // a recessed groove with charred walls
      paint({ t: 'sphere', c: [x, y, z - 0.2], r: r * 0.75, k: 0.04, col: u < 0.66 ? P.molten : P.ember, glow: u < 0.66 ? 0.75 : 0.35 }) // only the floor glows, fading over the outer third
    }
  }
  for (const [t, s] of [[0.45, 1], [0.12, -1], [0.7, -1]]) { const x = s * (fw(t) + 0.5), y = fy(t); cut({ t: 'ellipsoid', c: [x, y, surfZ(x, y) + 0.15], r: [0.38, 0.24, 0.55], k: 0.1, col: P.ember, glow: 0.45 }) } // notches in the outer edge
  ell([0, fy(0.5), 3.05], [0.95, 2.7, 0.5], P.molten, 0.35, { glow: 0.85, part: 'body' })
  ell([0, fy(0.47), 3.3], [0.3, 1.8, 0.35], P.core, 0.3, { glow: 1.0, part: 'body' })
  for (let t = 0.1; t <= 0.9; t += 0.2) sym((s) => paint({ t: 'sphere', c: [s * (fw(t) + 0.12), fy(t), 4.2], r: 0.38, k: 0.25, col: P.amber, glow: 0.35 })) // glow on the inner rim only
  // ---- 2 The face: horizontal eye cups under the shelf, embers at the back; a wide mouth slit.
  sym((s) => cut({ t: 'ellipsoid', c: [s * 0.95, 19.95, 5.35], r: [0.55, 0.24, 0.85], k: 0.12, col: P.socket, part: 'head' }))
  sym((s) => paint({ t: 'ellipsoid', c: [s * 0.95, 19.97, 5.1], r: [0.66, 0.34, 0.7], k: 0.12, col: P.socket })) // no pale rim inside the cups
  sym((s) => { ell([s * 0.95, 19.92, 4.58], [0.26, 0.12, 0.16], P.molten, 0.05, { glow: 1.0, part: 'head' }); ell([s * 0.95, 19.92, 4.72], [0.2, 0.09, 0.12], P.core, 0.04, { glow: 1, part: 'head' }) })
  cut({ t: 'rbox', c: [0, 18.85, 5.3], h: [1.5, 0.13, 0.65], rr: 0.1, k: 0.08, col: P.socket, part: 'head' }) // 3.0 m of 4.4 m
  paint({ t: 'ellipsoid', c: [0, 18.62, 5.35], r: [1.45, 0.12, 0.35], k: 0.1, col: P.caramel }) // a caramel lower lip
  sym((s) => cut({ t: 'ellipsoid', c: [s * 1.5, 18.78, 5.0], r: [0.3, 0.13, 0.5], k: 0.08, col: P.socket, part: 'head' })) // the corners sag a little
  ell([0, 18.85, 4.75], [1.15, 0.07, 0.12], P.ember, 0.04, { glow: 0.3, part: 'head' })
  // Toast on the face: cheekbones and the band under the brow, golden; a toasted
  // crease where the arm meets the torso (it read as one mass in profile).
  sym((s) => { for (let y = 11.5; y <= 18.5; y += 0.5) { paint({ t: 'sphere', c: [s * 6.9, y, -1.7], r: 0.7, k: 0.5, col: P.golden }); paint({ t: 'sphere', c: [s * 6.6, y, -1.9], r: 0.3, k: 0.12, col: [0.25, 0.12, 0.05] }) } for (const [x, y, z] of [[6.3, 19.3, 0.6], [7.4, 18.9, -0.4], [6.6, 19.4, -1.6]]) paint({ t: 'sphere', c: [s * x, y, z], r: 1.0, k: 0.8, col: P.golden }) }) // the arm-torso crease: a dark caramel line in a golden halo; toast over the shoulder top // the arm-torso crease: a caramel line in a golden band
  // ---- 7 Drips that hang: from the hem, the furnace lower lip and the cuffs.
  const F = field(S.filter((s) => s.op !== 'shell'))
  function drip(top, length, r0, part) {
    let q = top
    const pts = [q], n = Math.max(3, Math.round(length / 0.3))
    for (let i = 1; i <= n; i++) { q = F.project([q[0], q[1] - length / n, q[2]]); pts.push(q) }
    // wide at the root, a thin neck, a bulb 1.8x the neck that hugs the surface
    const rad = (u) => (u < 0.7 ? r0 * (1 - 0.72 * (u / 0.7)) : r0 * 0.28)
    const out = (p, r) => addv(p, F.grad(p), 0.4 * r)
    for (let i = 0; i < n; i++) cap(out(pts[i], rad(i / n)), out(pts[i + 1], rad((i + 1) / n)), rad(i / n), rad((i + 1) / n), i < 2 ? P.caramel : P.amber, i ? 0.08 : 0.2, { glow: i < 2 ? 0 : 0.06, part })
    add({ t: 'ellipsoid', c: out(pts[n], r0 * 0.35), r: [r0 * 0.5, r0 * 0.62, r0 * 0.42], col: P.amber, k: 0.1, glow: 0.12, part })
  }
  const inMask = (p) => { let d = 1e9; for (const m of mask) d = Math.min(d, field([m]).f(p)); d += HEM[0] * (0.65 * vnoise(...p, HEM[1]) + 0.35 * vnoise(...p, HEM[1] * 0.4)); for (const m of except) d = Math.max(d, -field([m]).f(p)); return d }
  const placed = []
  // three clusters: the left shoulder front, the right shoulder back, the back of the hump
  const CL = [[5.6, 1.6], [-5.6, 1.4], [-1.5, -4.8]]
  for (let tries = 0; tries < 3000 && placed.length < 8; tries++) {
    const cl = CL[tries % 3], x = cl[0] + (rnd() * 2 - 1) * 1.8, z = cl[1] + (rnd() * 2 - 1) * 1.8
    if (Math.abs(x) < 3.0 && z > 1.0) continue // not on the face or the chest front
    let y = 23; while (y > 17.5 && F.f([x, y, z]) > 0) y -= 0.1
    let p = F.project([x, y, z])
    if (!(p[1] > 17.8 && p[1] < 21.5)) continue
    // walk down to the hem
    for (let k = 0; k < 40 && inMask(p) < 0; k++) p = F.project([p[0], p[1] - 0.15, p[2]])
    const d = inMask(p)
    if (d < 0 || d > 0.3 || F.grad(p)[1] > 0.6) continue
    if (placed.some((q) => len(sub(p, q)) < 1.0)) continue
    placed.push(p)
    drip(addv(p, [0, 0.35, 0]), 1.0 + 2.0 * rnd(), 0.26 + 0.1 * rnd(), Math.abs(p[0]) > 6.0 ? (p[0] > 0 ? 'armL' : 'armR') : 'body')
  }
  drip([0.1, FURNACE.y0 + 0.1, surfZ(0.1, FURNACE.y0 + 0.1) + 0.2], 2.0, 0.3, 'body') // the furnace's lower lip
  sym((s) => drip([s * 10.0, 9.35, 1.7], 1.1, 0.2, s > 0 ? 'armL' : 'armR')) // the cuffs
  // The brow lobes charred once more, last, so no paint or blend lifts them.
  for (const s of S.filter((q) => q.part === 'head' && q.col === BROW && !q.op)) paint({ ...s, op: 'paint', t: 'ellipsoid', r: s.r.map((v) => v + 0.12), k: 0.06, col: BROW })
  return label(S)
}
export const TOAST = {
  golden: [0.88, 0.6, 0.24], deep: [0.72, 0.37, 0.09], crease: 0.9, up: 0.55, upY: [10, 19], patch: 0.18, patchW: 2.6, patchUp: 1, max: 0.85,
  heat: [[[0, FURNACE.y0 + FURNACE.h / 2, 4.2], 3.7, 0.6]],
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage4g()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S, toast: TOAST }))
  console.log(S.length, 'strokes', Object.entries(S.reduce((a, s) => ((a[s.part ?? '-'] = (a[s.part ?? '-'] ?? 0) + 1), a), {})).join(' '))
}
