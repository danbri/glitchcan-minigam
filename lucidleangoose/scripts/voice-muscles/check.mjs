// Tongue, soft palate and larynx by numbers for held sounds: the tongue is not in bone or teeth and keeps its volume, a stop closes the mouth, the soft palate shuts the nose, the folds meet.
//   node scripts/voice-muscles/check.mjs [--all]      some seconds; ends with 1 when a limit is not met. --all: each body. Record: docs/voice-muscles-20261229.md.
import { M, near, newFace, outer, root, Surface, tooth } from '../face-muscles/head.mjs'
const forms = await import(new URL('src/engine/ana/voice-forms.js', root)), { VOICE_BODIES, STILL, alongOf, frameOf, placeOn, ringsOf } = forms, { heldSound } = await import(new URL('src/engine/ana/voice-pose.js', root)), { jawAt } = await import(new URL('src/engine/ana/speech-mouth.js', root))
const frame = frameOf(M), MM = 1000, all = process.argv.includes('--all'), by = (id, side = 0) => VOICE_BODIES.find((b) => b.id === id && b.side === side), quantile = (l, q) => l.sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(q * l.length))]
/** mm (bone, teeth, skin: the most that one point in a hundred may have), share of the volume, gap of a closing, gap between soft palate and tongue in K. */
export const LIMIT = { bone: 1.5, teeth: 1.5, skin: 1, volume: 0.15, gap: 3 }
const INSIDE = new Set(['tongue', 'genioglossus', 'hyoglossus', 'styloglossus', 'palate', 'levatorveli']) // behind the open mouth: no side of the skin there
const SOUNDS = ['quiet', 'AA', 'AE', 'AH', 'IY', 'EH', 'UW', 'AO', 'S', 'SH', 'T', 'K', 'L', 'R', 'TH', 'M', 'NG']; let bad = 0, first = 0
for (const name of SOUNDS) {
  const held = name === 'quiet' ? 0 : jawAt(() => ({ t: 0, label: name, strong: true, shut: 'TK'.includes(name) })), f = newFace(); if (held) { f.jaw.held = held; for (let i = 0; i < 60; i++) f.step(1 / 60) } f.pose()
  const { R, t } = f.jaw, back = (p) => { const d = p.map((v, k) => v - t[k]); return [0, 1, 2].map((k) => R[k] * d[0] + R[3 + k] * d[1] + R[6 + k] * d[2]) }, pose = name === 'quiet' ? STILL : heldSound(name), rings = ringsOf(pose, frame, f.jaw), skin = new Surface(f.pos.slice(0, 3 * f.n), outer), sum = { bone: [], teeth: [], skin: [] }, P = {}
  for (const b of VOICE_BODIES) {
    const own = { bone: [], teeth: [], skin: [] }, G = (P[b.id + b.side] = []); for (let i = 0; i < b.nu; i++) for (let j = 0; j < b.nv; j++) {
      const p = placeOn(rings, b, alongOf(b, i), j / b.nv).slice(0, 3); G.push(p); if (p[1] < 1.5) continue // under the head there is no stored skull and the skin belongs to the body
      const q = back(p), up = tooth(p), low = tooth(q), s = skin.nearest(p, 0.02), end = i < 2 || i > b.nu - 3; own.bone.push(end ? -9 : -Math.min(near('cranium', p), near('mandible', q)) * MM); own.teeth.push(-Math.min(up[1] ? 9 : up[0] - 0.0003, low[1] ? low[0] - 0.0003 : 9) * MM); own.skin.push(s && !INSIDE.has(b.part) ? s.d * MM : -20) }
    if (!own.bone.length) continue; const line = Object.entries(own).map(([k, l]) => { sum[k].push(...l); return `${k} ${quantile(l, 0.99).toFixed(2)}` }); if (all) console.log('  ', name.padEnd(6), (b.id + ' ' + b.side).padEnd(26), line.join('  '))
  }
  const T = by('tongue'), G = P.tongue0, at = (i, j) => G[i * T.nv + (j % T.nv)]; let volume = 0; const c = at(20, 0); for (let i = 0; i < T.nu - 1; i++) for (let j = 0; j < T.nv; j++) for (const [x, y, z] of [[at(i, j), at(i, j + 1), at(i + 1, j)], [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]]) { const [u, v, w] = [x, y, z].map((q) => q.map((e, k) => e - c[k])); volume += (u[0] * (v[1] * w[2] - v[2] * w[1]) + u[1] * (v[2] * w[0] - v[0] * w[2]) + u[2] * (v[0] * w[1] - v[1] * w[0])) / 6 }
  volume = Math.abs(volume) * 1e6; first ||= volume
  const roof = (from, to) => Math.min(...G.filter((_, k) => { const i = Math.floor(k / T.nv), j = k % T.nv; return i >= from && i <= to && j > 4 && j < 12 }).map((p) => near('cranium', p) * MM)), veil = P.palate0, soft = Math.min(...G.flatMap((p, k) => (k % 3 ? [] : veil.filter((_, i) => i % 3 === 0).map((q) => Math.hypot(...p.map((v, r) => v - q[r])) * MM)))), folds = by('vocalfolds', 1), left = P.vocalfolds1, right = P['vocalfolds-1']
  let open = 99; for (const p of left) for (const q of right) open = Math.min(open, Math.hypot(...p.map((v, r) => v - q[r])) * MM); const long = Math.hypot(...left[0].map((v, r) => v - left.at(-1)[r])) * MM
  const row = Object.entries(sum).map(([k, l]) => { const v = quantile(l, 0.99); if (v > LIMIT[k]) bad++; return `${k} ${v.toFixed(2)}${v > LIMIT[k] ? ' OVER' : ''} (most ${Math.max(...l).toFixed(1)})` }), change = volume / first - 1, tip = roof(2, 12), body = roof(18, 34); if (Math.abs(change) > LIMIT.volume) bad++; if (name === 'T' && tip > LIMIT.gap) bad++; if (name === 'K' && Math.min(soft, body) > LIMIT.gap) bad++
  console.log(name.padEnd(6), 'jaw', held.toFixed(2), row.join('  '), ` tongue ${volume.toFixed(0)} cm3 (${(100 * change).toFixed(0)} %)  tip to roof ${tip.toFixed(1)}  back to roof ${body.toFixed(1)}  to soft palate ${soft.toFixed(1)}  folds ${long.toFixed(1)} long, ${open.toFixed(1)} apart mm`)
}
const L = (hz) => { const r = ringsOf(heldSound('AA', { hz }), frame, null), b = by('vocalfolds', 1), y = (id) => placeOn(r, by(id), 0.5, 0)[1]; return [hz, Math.hypot(...placeOn(r, b, 0, 0).slice(0, 3).map((v, k) => v - placeOn(r, b, 1, 0)[k])) * MM, y('thyroid')] }, low = L(75), high = L(170)
console.log(`pitch 75 -> 170 Hz: folds ${low[1].toFixed(1)} -> ${high[1].toFixed(1)} mm, larynx ${((high[2] - low[2]) * MM).toFixed(1)} mm higher`); if (high[1] <= low[1] || high[2] <= low[2]) bad++
if (bad) { console.log(bad, 'limits not met'); process.exitCode = 1 }
