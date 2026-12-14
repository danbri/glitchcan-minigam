// Stage 4 of the Crumble sculpt, on stage 3 (author-stage3.mjs): detail only.
// 1 caramel drips, 1-3 m, glossy amber, grouped where the sheet puts them:
//   from the crust edge at the shoulder fronts and the back (brow drips read as
//   tears and were removed),
//   one strong drip from the furnace's lower lip, one from each mitten plate;
// 2 (off by default, see PUFFS) fine puffs 0.3-0.8 m on the pale body, nearly flush (a gentle
//   undulation, not pimples: sunk 0.05 r, only the blend over 0.9 r shows), slumped down, none on the crust, face or furnace;
// 3 bubbled rings on the burnt-sugar horns.
//   node author-stage4.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BOUNDS } from './author-blockout.mjs'
import { stage3, CRUST } from './author-stage3.mjs'
import { kit, P, field, onSurface, addv, len, sub } from './sculptkit.mjs'
// Fine puffs were tried three ways (0.03 r proud and 0.6 r blend; sunk 0.05 r
// and 0.9 r blend; 260 and 120 of them): each read as pimples or cottage
// cheese in the renders, so they are off (PUFFS=1 turns them on).
const PUFFS = !!process.env.PUFFS
export function stage4(K = kit(20261218)) {
  const { S, sph, cap, paint, rnd, jit } = K
  stage3(K)
  const F = field(S)
  const maskF = CRUST.mask.map((m) => field([m])), exF = CRUST.except.map((m) => field([m]))
  const inMask = (p) => { let d = 1e9; for (const m of maskF) d = Math.min(d, m.f(p)); for (const m of exF) d = Math.max(d, -m.f(p)); return d }
  // ---- 1 Drips.
  function drip(top, length, r, bend = 0) {
    const mid = [top[0] + bend * 0.3, top[1] - length * 0.55, top[2] + 0.1]
    const b = [top[0] + bend, top[1] - length, top[2] + 0.12]
    cap(top, mid, r, r * 0.8, P.amber, 0.25)
    cap(mid, b, r * 0.8, r * 0.62, P.amber, 0.15)
    sph([b[0], b[1] - r * 0.15, b[2]], r * 0.95, P.amber, 0.12)
  }
  const edge = onSurface(F, rnd, 400, [[-10, 17.5, -7], [10, 22.5, 6]], (p, g) => { const d = inMask(p); return d > -0.45 && d < -0.1 && g[1] > -0.3 && p[1] > 18 && Math.abs(p[0]) < 8.2 && !(Math.abs(p[0]) < 3.2 && p[2] > 1.5) })
  const placed = []
  for (const [p, g] of edge) {
    const front = p[2] > 1 ? 1 : 0.55, shoulder = Math.abs(p[0]) > 3 ? 1 : 0.6
    if (rnd() > 0.5 * front * shoulder || placed.some((q) => len(sub(p, q)) < 2.2)) continue
    placed.push(p)
    drip(addv(p, g, 0.25), 1 + 2 * rnd() ** 1.5, 0.15 + 0.25 * rnd() ** 2, (rnd() - 0.5) * 0.5)
    if (placed.length >= 9) break
  }
  drip([0.15, 11.4, 4.7], 2.2, 0.32, 0.1) // the furnace's lower lip
  for (const s of [1, -1]) drip([s * 9.9, 9.3, 1.9], 1.2, 0.17, s * 0.1) // the mitten plates
  // ---- 2 Fine puffs on the pale body.
  const pale = (p) => inMask(p) > 0.5 && !(p[2] > 3.6 && Math.abs(p[0]) < 2.6 && p[1] > 11 && p[1] < 21.5) && p[1] > 0.4
  for (const [n, r0, r1] of PUFFS ? [[70, 0.6, 0.9], [50, 0.4, 0.6]] : []) {
    for (const [p, g] of onSurface(F, rnd, n, [[-11.5, 0.3, -7], [11.5, 21, 7]], pale, r0 * 1.4)) {
      const r = r0 + (r1 - r0) * rnd()
      sph(addv(p, g, -1.05 * r).map((x, i) => (i === 1 ? x - 0.15 * r : x)), r, jit(P.vanilla, 0.012), 0.9 * r)
    }
  }
  // ---- 3 Bubbled rings on the horns.
  for (const s of [1, -1]) for (let t = 0.12; t < 0.7; t += 0.1) {
    const c = [s * (1.5 + 1.45 * t), 21.6 + 2.3 * t, 2.7 - 0.25 * t]
    paint({ t: 'sphere', c, r: 0.85 - 0.6 * t, k: 0.05, col: rnd() < 0.5 ? P.charred : P.dark })
  }
  return S
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage4()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S }))
  console.log(S.length, 'strokes')
}
