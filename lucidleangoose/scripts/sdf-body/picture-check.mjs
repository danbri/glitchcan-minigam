// The picture of the plain suit as the GPU makes it, on the CPU, rest pose, the thighs and knees: front faces of the tetrahedra, four samples a pixel, one march for each pixel and face (suitFragment, src/engine/ana/suit-body.js).
// It counts the samples inside the figure that no tetrahedron draws, or that show the far side. march-check.mjs follows single rays; only this check has the faults that come from pixels that a tetrahedron covers in part.
// Run: node scripts/sdf-body/picture-check.mjs [now | before] [x, y, z of the viewer from the leg, m: -0.8,0.05,0] [suit | skin | underwear]. About 3 s for each view. Record: docs/people-body/garments.md, "Faults".
import { readFileSync } from 'node:fs'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l) }
const TETS = [0, 1, 2, 5, 0, 1, 4, 5, 0, 3, 4, 5], FACES = [1, 2, 3, 0, 3, 2, 0, 1, 3, 0, 2, 1], SAMPLE = [[0.375, 0.125], [0.875, 0.375], [0.125, 0.625], [0.625, 0.875]], ROUND = [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2]]
/** The rules that the cure of the holes changed. deep: a start so many pixels below the surface counts, for a whole pixel and for a pixel in part. inner: which exits of the inner tetrahedron get 4 mm more (3: only the inner side). rest: when the 28 steps are used up before the end of the prism (a ray at a low angle), the end is read once. last: a step so many times too long for the rest of the way is read again at the end of the prism; the stored distance is up to 1.2 times too long. */
export const RULES = { before: { deep: [1, 1], inner: (side) => side === 3, last: 0 }, last: { deep: [1, 3], inner: () => true, last: 1.3 }, now: { deep: [1, 3], inner: () => true, last: 1.3, rest: true }}

/** cull: leave out the prisms of the far side, as the search of the skin does. depths: also give the depth of each sample. rule: a name of RULES or an own rule. form: other numbers in place of the file (readHeadSdf). from: the viewer from the point aim, m. high: the part of the cage that is drawn, mm. -> samples without a hit, samples of the far side, the pixels with one of them, marches and hits. */
export async function picture({ rule = 'now', from = [-0.8, 0.05, 0], aim = [0, 470, 85], high = [170, 800], size = [520, 640], angle = 34, kind = 'suit', form = null, cull = false, depths = false } = {}) {
  const { a, bodies: [B] } = form ?? await readHeadSdf(readFileSync(new URL((kind === 'suit' ? '' : '../../public/characters/') + `ana-${kind}.bin`, import.meta.url))), R = RULES[rule] ?? rule, [W, H] = size, K = H / 2 / Math.tan((angle * Math.PI) / 360), dist = (p) => 1000 * readBricks(B, [p[0] / 1000, p[1] / 1000, p[2] / 1000])
  const eye = aim.map((v, k) => v + 1000 * from[k]), fw = unit(sub(aim, eye)), rt = unit(cross(fw, [0, 1, 0])), up = cross(rt, fw), far = new Float32Array(4 * W * H).fill(Infinity), out = { marches: 0, steps: 0, again: 0, hits: 0, empty: 0, behind: 0, pixels: 0 }
  for (let t = 0; t < a.cage.length; t += 3) {
    const y0 = a.points[12 * a.cage[t] + 1]; if (y0 < high[0] || y0 > high[1]) continue
    const corner = (j, s) => { const c = a.cage[t + j], o = s ? a.thick[2 * c] : -a.thick[2 * c + 1]; return [0, 1, 2].map((k) => a.points[12 * c + k] + a.points[12 * c + 4 + k] * o) }, at = [0, 1].flatMap((s) => [0, 1, 2].map((j) => sub(corner(j, s), eye)))
    if (cull && [0, 1, 2].every((j) => { const c = 12 * a.cage[t + j], to = [0, 1, 2].map((k) => a.points[c + k] - eye[k]), n = [4, 5, 6].map((k) => a.points[c + k]); return dot(n, to) > 0.5 * Math.hypot(...n) * Math.hypot(...to) })) continue // findVertex in suit-body.js
    for (let n = 0; n < 3; n++) {
      const w = TETS.slice(4 * n, 4 * n + 4).map((v) => at[v]), e = [1, 2, 3].map((k) => sub(w[k], w[0])), det = dot(e[0], cross(e[1], e[2])); if (Math.abs(det) < 1e-4) continue
      const g = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])].map((v) => v.map((x) => x / det)), flat = w.map((v) => { const z = dot(v, fw); return [W / 2 + (K * dot(v, rt)) / z, H / 2 - (K * dot(v, up)) / z] })
      for (let f = 0; f < 4; f++) {
        const [i0, i1, i2] = FACES.slice(3 * f, 3 * f + 3), way = cross(sub(w[i1], w[i0]), sub(w[i2], w[i0])); if (dot(way, w[i0]) * Math.sign(dot(way, sub(w[i0], w[f]))) >= 0) continue
        const [P, Q, S] = [flat[i0], flat[i1], flat[i2]], area = (Q[0] - P[0]) * (S[1] - P[1]) - (S[0] - P[0]) * (Q[1] - P[1]); if (Math.abs(area) < 1e-9) continue
        const span = (k, most) => [Math.max(0, Math.floor(Math.min(P[k], Q[k], S[k]))), Math.min(most - 1, Math.floor(Math.max(P[k], Q[k], S[k])))], [x0, x1] = span(0, W), [yLow, yHigh] = span(1, H)
        for (let y = yLow; y <= yHigh; y++) for (let x = x0; x <= x1; x++) {
          const mask = []; for (let s = 0; s < 4; s++) { const p = x + SAMPLE[s][0] - P[0], q = y + SAMPLE[s][1] - P[1], u = (p * (S[1] - P[1]) - (S[0] - P[0]) * q) / area, v = ((Q[0] - P[0]) * q - p * (Q[1] - P[1])) / area; if (u >= 0 && v >= 0 && u + v < 1) mask.push(s) } if (!mask.length) continue
          out.marches++; const part = mask.length < 4, mid = (k) => (part ? mask.reduce((v, s) => v + SAMPLE[s][k], 0) / mask.length : 0.5) // the middle of the covered samples: @interpolate(perspective, centroid)
          const dx = (x + mid(0) - W / 2) / K, dy = (y + mid(1) - H / 2) / K, line = [0, 1, 2].map((k) => fw[k] + rt[k] * dx - up[k] * dy), z = dot(way, w[i0]) / dot(way, line), p = line.map((v) => v * z), ray = unit(line), off = sub(p, w[0]), b = g.map((v) => dot(v, off)), db = g.map((v) => dot(v, ray)), b0 = [1 - b[0] - b[1] - b[2], ...b], rate = [-db[0] - db[1] - db[2], ...db], px = z / K
          let end = Infinity, side = -1; for (let k = 0; k < 4; k++) if (rate[k] < -1e-9 && -b0[k] / rate[k] < end) { end = -b0[k] / rate[k]; side = k } if (n === 0 && R.inner(side)) end += 4
          const here = (s) => dist([0, 1, 2].map((k) => eye[k] + p[k] + ray[k] * s)); let s = 0, d = here(0), hit = false
          if (d <= 0) hit = (n === 2 && f === 0) || d > -Math.max(0.1, px * R.deep[+part]); else { for (let i = 0; i < 28; i++) { const was = s; s += d >= 999 * B.band ? 1000 * B.h : Math.max(d, 0.03); if (s > end + px) { if (d < R.last * (end - was)) { out.again++; const e = here(end); if (e < 0.05) { s = was + ((end - was) * d) / (d - e); hit = true } } break } out.steps++; d = here(s); if (d < 0.05) { hit = true; break } } if (!hit && R.rest && d >= 0.05 && s < end) { const e = here(end); if (e < 0.05) { s += ((end - s) * d) / (d - e); hit = true } } }
          if (!hit) continue; out.hits++; const depth = z + s * dot(ray, fw); for (const m of mask) { const o = 4 * (y * W + x) + m; if (depth < far[o]) far[o] = depth }
        }
      }
    }
  }
  // Only a pixel with whole neighbours counts. far side: more than 25 mm behind all of them.
  for (let y = 60; y < H - 60; y++) for (let x = 2; x < W - 2; x++) { let most = 0; for (const [i, j] of ROUND) for (let s = 0; s < 4; s++) most = Math.max(most, far[4 * ((y + j) * W + x + i) + s]); if (most === Infinity) continue; let bad = 0; for (let s = 0; s < 4; s++) { const z = far[4 * (y * W + x) + s]; if (z === Infinity) { out.empty++; bad = 1 } else if (z > most + 25) { out.behind++; bad = 1 } } out.pixels += bad }
  return depths ? { ...out, far } : out
}
if (process.argv[1]?.endsWith('picture-check.mjs') && !process.env.NODE_TEST_CONTEXT) { const [rule = 'now', from, kind] = process.argv.slice(2); console.log(rule, await picture({ rule, from: from?.split(',').map(Number), kind })) }
