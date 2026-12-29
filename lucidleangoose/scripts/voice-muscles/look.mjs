// Pictures of tongue, palate and larynx in her head without a GPU, to judge the forms: her far half of skull and jaw, all bodies of voice-forms.js.
//   node scripts/voice-muscles/look.mjs <folder> [AA,IY,...]      YAW=90 (her left side; 0 front) WHOLE=1 (whole skull) ONLY=id,id
// A sound can have a pitch: AA@200. rest: she is quiet.
import { mkdirSync } from 'node:fs'
import { face, newFace, root } from '../face-muscles/head.mjs'
import { picture, save, still, view } from '../face-muscles/look.mjs'
import { pose } from '../face-muscles/check.mjs'
const { VOICE_BODIES, frameOf, placeOn, ringsOf, STILL } = await import(new URL('src/engine/ana/voice-forms.js', root)), { heldSound } = await import(new URL('src/engine/ana/voice-pose.js', root)), { jawAt } = await import(new URL('src/engine/ana/speech-mouth.js', root))
const [folder, list = 'rest,AA,IY,UW'] = process.argv.slice(2), middle = (face.eyes[0].at[2] + face.eyes[1].at[2]) / 2, frame = frameOf(face.person.hard), yaw = +(process.env.YAW ?? 90), only = process.env.ONLY?.split(',')
const TONE = { muscle: [190, 72, 60], cartilage: [170, 200, 210], bone: [232, 214, 170], tongue: [214, 110, 104], palate: [222, 130, 120], fold: [240, 225, 205], windpipe: [150, 190, 205] }, KINDS = Object.keys(TONE)
mkdirSync(folder, { recursive: true }); const v = view(yaw, +(process.env.PITCH ?? 0)), near = Math.sin((yaw * Math.PI) / 180) > 0 ? -1 : 1, back = still(v, folder, process.env.WHOLE ? null : (p) => near * (p[2] - middle) > 0.0005), out = []
for (const name of list.split(',')) {
  const [label, hz] = name.split('@'), at = (s) => ({ label, lips: 1 }), open = label === 'rest' ? 0 : label === 'wide' ? 0.3 : jawAt(at), f = open ? newFace() : null; if (f) { f.jaw.held = open; for (let i = 0; i < 40; i++) f.step(1 / 60); f.pose() }
  const rings = ringsOf(label === 'rest' || label === 'wide' ? STILL : heldSound(label, hz ? { hz: +hz } : {}), frame, f?.jaw ?? null)
  out.push(picture(v, back, VOICE_BODIES.filter((b) => !only || only.includes(b.id)).map((b) => { const P = [], T = [], c = TONE[KINDS[b.kind]]; for (let i = 0; i < b.nu; i++) for (let j = 0; j < b.nv; j++) P.push(...placeOn(rings, b, b.closed ? i / b.nu : i / (b.nu - 1), j / b.nv)).toString; for (let i = 0; i < (b.closed ? b.nu : b.nu - 1); i++) for (let j = 0; j < b.nv; j++) { const q = (x, y) => (y % b.nv) + b.nv * (x % b.nu); T.push(q(i, j), q(i, j + 1), q(i + 1, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j)) } const Q = []; for (let i = 0; i < P.length; i += 4) Q.push(P[i], P[i + 1], P[i + 2]); return { P: Q, T, tone: () => c } })))
}
save(`${folder}/look-${yaw}.png`, out); console.log('wrote', `${folder}/look-${yaw}.png`, list)
