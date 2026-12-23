// The edge of Ana's hair, in four numbers. No browser and no GPU.
// 1. Light: a lone hair in front of bare skin is not black: its light lies between the hair in full light and the skin, and it is never darker than the dark hairs in the mass.
// 2. Bend: the largest angle between two neighbouring pieces of a drawn strand in its first 5 cm, over all strands, in the poses of the other hair checks.
// 3. Forehead: the front hair stays in its groom when she stands.
// 4. Lone hairs show skin only where skin is behind them (hair-edge-picture.mjs counts).
// node scripts/check-hair-edge.mjs [folder of another lucidleangoose, to compare]   (about 50 seconds). Lessons: skill faces, "The edge of the hair".
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { add, dot, hairModel, unit } from './hair-model.mjs'
const hair = await hairModel(process.argv[2]), { g, seg } = hair, up = [0, 1, 0]
const lum = (c) => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2], of = (l, x) => { l = Float32Array.from(l).sort(); return l.length ? l[Math.floor(x * (l.length - 1))] : NaN }, part = (l, ok) => (100 * l.filter(ok).length) / (l.length || 1)
let bad = 0; const need = (ok) => (ok ? '' : (bad++, 'BAD'))
// 1. half from behind and from the side, 55 cm away, a picture of 480 pixels
const pixel = (2 * Math.tan((18.5 * Math.PI) / 180)) / 480
for (const [name, view] of [['stand', [-0.45, 0.25, 1]], ['right', [-1, -0.25, -0.9]], ['left', [1, -0.25, -0.9]]]) {
  const pose = hair.posed(name), dir = unit(g.frame.dir(view)), eye = add(g.centre, dir, 0.55), lone = [], mass = []
  for (let n = 0; n < g.N; n += 2) for (const q of hair.strandAt(pose, n, eye, pixel, dir)) {
    if (dot(unit(q.skin), dir) < 0.5) continue // the other side of the head
    const light = pose.light(q.p), bare = q.behind[3] ?? 0, s = hair.seen(pose, q, { light })
    if (light[3] > 0.5) mass.push(lum(s.c)); else if (light[3] < 0.08 && q.skin[3] < 0.015 && hair.bare(q) > 0.9) lone.push([lum(s.c), lum(hair.seen(pose, q, { light: [1, 1, 1, 0], shade: false, under: false }).c), lum(hair.skinAt(pose, q, light))])
  }
  const dark = of(mass, 0.05), under = part(lone, ([c, full, skin]) => c < 0.9 * Math.min(full, skin)), black = part(lone, ([c]) => c < dark), m = (k) => of(lone.map((l) => l[k]), 0.5)
  console.log(name.padEnd(6), 'lone hairs', String(lone.length).padStart(5), ' light', m(0).toFixed(3), ' in full light', m(1).toFixed(3), ' skin', m(2).toFixed(3), ' dark hairs of the mass', dark.toFixed(3), ` darker than in full light: ${under.toFixed(1)} %, than the mass: ${black.toFixed(1)} %`, need((under < 5 || lone.length < 100) && black === 0)) }
// 2. one strand in three, also those that lie on the floor
const angle = (a, b) => (Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 180) / Math.PI
for (const name of hair.POSES.slice(1)) { const pose = hair.posed(name), all = []
  for (let n = 0; n < g.N; n += 3) {
    const w = (g.b[8 * n + 7] / 255) * g.clumps[16 * g.a[4 * n + 3] + 7], p = []; for (let k = 0; k <= seg; k++) { p.push(hair.strand(pose, n, (k / seg) * w)); if (k && p[k - 1].far > 0.05) break }
    let most = 0; for (let k = 1; k < p.length - 1; k++) if (p[k].far < 0.05) most = Math.max(most, angle(add(p[k].p, p[k - 1].p, -1), add(p[k + 1].p, p[k].p, -1)))
    all.push(most) }
  const calm = !pose.lie, over = part(all, (v) => v > 25), far = part(all, (v) => v > 60); console.log(name.padEnd(6), 'bend near the root, degrees: median', of(all, 0.5).toFixed(0), ' 90 %', of(all, 0.9).toFixed(0), ' 99 %', of(all, 0.99).toFixed(0), ` more than 25: ${over.toFixed(1)} %, than 60: ${far.toFixed(1)} %`, need(calm ? over < 30 && of(all, 0.99) < 40 && far < 0.2 : over < 35 && far < 3)) }
// 3. the forehead at rest: hair that moves away from its groom there opens gaps, and the skin in them looks like light lines
{ const { rest } = hair.posed('stand'), P = hair.P, moved = []; for (let i = 0; i < g.G; i++) { const o = 3 * i * P, at = (l, k) => [l[o + 3 * k], l[o + 3 * k + 1], l[o + 3 * k + 2]], r = g.frame.cm(at(g.rest, 0)); if (r[1] > 6 && r[2] > 5) for (let k = 1; k < 9; k++) moved.push(1000 * Math.hypot(...add(at(rest, k), at(g.rest, k), -1))) }
  console.log('forehead at rest, the move of the guides from their groom, mm: median', of(moved, 0.5).toFixed(1), ' 90 %', of(moved, 0.9).toFixed(1), ' most', of(moved, 1).toFixed(1), need(moved.length > 0 && of(moved, 1) < 1)) }
// 4. a lone hair may show skin only where skin is behind it: with dark hair there, it is a light line. In parts of a million of the picture.
for (const view of ['p4', 'up', 'l4', 'ends', 'top']) { const [veiled, wrong, all] = execFileSync(process.execPath, [fileURLToPath(new URL('hair-edge-picture.mjs', import.meta.url)), '-', process.argv[2] ?? '.', view, '1000'], { encoding: 'utf8' }).match(/veiled (\d+) of these wrong (\d+) of (\d+)/).slice(1).map(Number), part = (1e6 * wrong) / all
  console.log(view.padEnd(6), 'hairs that show skin', String(veiled).padStart(6), ' in front of dark hair or scalp', String(wrong).padStart(5), ` = ${part.toFixed(0)} of a million`, need(part < 3000)) }
console.log(bad ? 'FAIL' : 'all checks pass'); process.exitCode = bad ? 1 : 0
