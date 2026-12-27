// How often the face of Ana is made again and how many bytes go to the GPU, for three sizes of sway; in Node, no picture: node scripts/ana-face-upload.mjs
import { readFileSync } from 'node:fs'
const root = new URL('../', import.meta.url), at = new URL('docs/studies/faces/', root), get = (f) => { const b = readFileSync(new URL(f, at)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }
const [{ Face, unpack }, { Reflexes }, { RESTING }, { ANA_FACE }, { changedPoints, skinWatch }] = await Promise.all(['docs/studies/faces/face.js', 'docs/studies/faces/drive.js', 'docs/studies/faces/expressions.js', 'scripts/layers/ana-face.mjs', 'src/engine/ana/face-buffers.js'].map((f) => import(new URL(f, root))))
for (const deg of [0, 0.3, 1]) {
  const face = new Face(unpack(get('face.bin')), unpack(get('ana.bin')), ANA_FACE); face.openLook = true
  const r = new Reflexes(face, 33), s = r.signal; r.resting = RESTING.Ana ?? {}
  const e = face.eyes, mid = [0, 1, 2].map((k) => (e[0].at[k] + e[1].at[k]) / 2), moved = skinWatch(face), lists = [[face.pos, 3, 1e-5], [face.nor, 3, 1e-3], [face.fold, 2, 1e-3]], find = lists.map((l) => changedPoints(...l))
  let old = null, olds = 0, news = 0, bytes = 0, calls = 0, steps = 0
  for (let t = 0; t < 60; t += 1 / 32, steps++) {
    const a = (deg * Math.PI / 180) * Math.sin(2 * Math.PI * 0.35 * t), b = (deg * Math.PI / 180) * Math.sin(2 * Math.PI * 0.23 * t + 1)
    Object.assign(s, { free: false, effort: 0.1, vent: 0.1, tired: 0, busy: 0.07, arousal: 0.34, danger: 0, gaze: [mid[0] + 3.5, mid[1] + 3.5 * a, mid[2] + 3.5 * b], breath: 0.3 * Math.sin(1.6 * t) })
    for (let i = 0; i < 2; i++) { r.step(1 / 64); face.step(1 / 64) }
    const now = [...face.act, face.jaw.open, ...e.flatMap((x) => [x.yaw * 3, x.pitch * 3, x.up, x.low])]
    if (!old || now.some((v, i) => Math.abs(v - old[i]) > 0.008)) { old = now; olds++ }
    if (moved()) { news++; face.pose(); if (t > 1) for (const f of find) bytes += 4 * f(() => calls++); else for (const f of find) f(() => {}) }
  }
  console.log('sway', deg, 'deg: face made again, before', (olds / steps * 100).toFixed(0) + '%', 'now', (news / steps * 100).toFixed(0) + '% of', steps, 'steps; bytes for each step before', Math.round(olds / steps * 462016), 'now', Math.round(bytes / steps), 'calls for each change', (calls / Math.max(1, news)).toFixed(0))
}
