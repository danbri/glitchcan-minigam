// Claudio, a mixed-breed dog. The reported withers height and last weight
// set scale. Proportions, joint ranges and muscle properties are estimates.
// +Y up, +Z nose.
import { twoHingeTendon } from '../engine/characters/hinge-tendon.js'
import { createAnatomy } from '../engine/characters/anatomy.js'
import { tetrapodBody, tetrapodChannels, tetrapodField, tetrapodSignals, withAbduction } from '../engine/characters/tetrapod.js'

// Sagittal landmarks [height, forward] in metres, from each girdle to
// the loaded pad centre. The hock stays high and behind the stifle.
// Fit the adult's longer back at both girdles. Preserve the limb links and
// their moment arms, translating each complete chain including its support.
const withers = 0.55
// The reported estimates replace a 46 cm photo fit. Keep a single length
// conversion for the skeleton, both coat resolutions and moving landmarks.
export const claudioScale = withers / 0.46
const length = x => x * claudioScale
const metres = a => a.map(length)
const halfBack = 0.242
const stretch = halfBack - 0.206
const front = [[0.356, halfBack], [0.236, halfBack - 0.062], [0.089, halfBack - 0.016], [0.022, halfBack + 0.022]]
const rear = [[0.372, -halfBack], [0.235, -halfBack + 0.074], [0.132, -halfBack - 0.070], [0.022, -halfBack - 0.032]]
function chain(points, joints) {
  let parent = 0
  return joints.map((joint, k) => {
    const drop = points[k][0] - points[k + 1][0]
    const reach = points[k + 1][1] - points[k][1]
    const angle = Math.atan2(reach, drop)
    const rest = angle - parent
    parent = angle
    return { ...joint, length: Math.hypot(drop, reach), rest }
  })
}

const sides = [['L', 1], ['R', -1]]
// Photos 4616 and 4635 show the light underside from root to brush when
// raised. Place it in the local ventral direction perpendicular to the
// tangent in the sagittal plane. The dark outer edge survives the bend.
const tip = [
  [0, .054, -.251], [-.004, .05, -.320], [-.011, .071, -.375],
  [-.02, .115, -.411], [-.036, .171, -.419], [-.05, .216, -.404],
  [-.062, .251, -.369], [-.071, .266, -.325],
]
const tailRadii = [.024, .019, .017, .015, .014, .013, .012, .005]
const underside = tip.map(([x, y, z], i) => {
  const a = tip[Math.max(0, i - 1)], b = tip[Math.min(tip.length - 1, i + 1)]
  const dy = b[1] - a[1], dz = b[2] - a[2]
  const offset = .51 * tailRadii[i] / Math.hypot(dy, dz)
  return [x, y + dz * offset, z - dy * offset]
})
const tail = tip.slice(1).flatMap((b, i) => {
  const r = tailRadii.slice(i, i + 2), brush = i === tip.length - 2
  return [
    { id: 'tail' + i, kind: 'trunk', a: tip[i], b, r, paint: brush ? 'pale' : 'coat' },
    { id: 'ventral' + i, kind: 'trunk', a: underside[i], b: underside[i + 1],
      r: r.map(v => .78 * v), paint: brush || !i ? 'pale' : 'cream' },
  ]
})

// The shared limb skin supplies the two proximal tapers and one end
// ellipsoid. Add the long metapodials on segment 2 so the heel remains
// clear of the floor. Each pale paw represents the toes as one volume.
const socks = sides.flatMap(([s]) => [
  { id: 'pastern' + s, kind: 'bone', limb: 'fore' + s, seg: 2, r: [0.0135, 0.011], paint: 'pale' },
  { id: 'instep' + s, kind: 'bone', limb: 'hind' + s, seg: 2, r: [0.014, 0.011], paint: 'tan' },
])
const pad = y => ({ t: 1, off: [0, 0, 0], radii: [0.023, y, 0.032], paint: 'pale' })

// Straps are visual landmarks in the trunk frame. No lead or harness force.
// A continuous band around the sloping neck. Straight straps between
// opposite points went through the coat and left floating coloured dots.
function band(id,paint,r,points) {
  return points.slice(1).map((b,i)=>({
    id:id+i,kind:'trunk',a:points[i],b,r:[r,r],paint,
  }))
}
const gear = [
  { id: 'vest', kind: 'trunk', p: [0, .027, .137], radii: [.083, .069, .093], paint: 'blue' },
  { id: 'buckle', kind: 'trunk', p: [0, .098, .118], radii: [.023, .006, .024], paint: 'metal' },
  ...band('collar', 'red', .008, Array.from({ length: 15 }, (_, i) => {
    const a = i * Math.PI / 7
    return [.056 * Math.sin(a), .116 + .040 * Math.cos(a), .279 - .041 * Math.cos(a)]
  })),
  ...sides.flatMap(([s, x]) => [
    ...band('girth' + s, 'web', .007, Array.from({ length: 9 }, (_, i) => {
      const a = i * Math.PI / 8
      return [x * .077 * Math.sin(a), .090 * Math.cos(a), .088 + .014 * Math.cos(a)]
    })),
    ...band('strap' + s, 'blue', .0085, [
      [x*.080,.018,.116], [x*.077,.013,.184], [x*.067,.001,.235],
      [x*.049,-.013,.263], [0,-.022,.281],
    ]),
  ]),
]

// Set the supported centre 45 mm towards the chest at 55 cm. The nominal neutral
// feet then bracket it in a 60/40 ratio. Move every trunk landmark into
// that frame, including the proximal muscle attachments made by girdles().
const centre = length(.038)
const toTrunk = ([x,y,z]) => [x,y,z-centre]
const spec = {
  id: 'claudio',
  name: 'Claudio',
  description: 'Mixed-breed dog. About 55 cm at the withers and about 20 kg at the last weigh-in.',
  height: withers,
  // As on the fox, the supported mass also sets muscle forces. The engine
  // estimates additional local limb and head inertias from segment volumes.
  mass: 20,
  trunk: {
    length: front[0][1] - rear[0][1], radius: 0.094, shoulderWidth: 0.128, hipWidth: 0.122,
    neckY: 0.056, neckForward: -0.019, posture: 0, rollPosture: 0,
  },
  fore: {
    radius: front[3][0], pad: pad(0.01615),
    segments: chain(front, [
      { radius: [0.047, 0.028], coatRadius: [.036,.019], lo: -1.5, hi: 1.2, lift: 0.25, push: -1 },
      { radius: [0.025, 0.016], coatRadius: [.019,.012], paint: 'tan', lo: 0.05, hi: 2.2, lift: 0.7, push: -1 },
      { radius: [0.017, 0.014], lo: -1.9, hi: 0.65, lift: -0.9 },
    ]),
  },
  hind: {
    radius: rear[3][0], pad: pad(0.01965),
    segments: chain(rear, [
      { radius: [0.064, 0.038], coatRadius: [.050,.031], lo: -0.7, hi: 1.85, lift: 0.3, push: -1 },
      { radius: [0.031, 0.017], coatRadius: [.024,.014], paint: 'tan', lo: -2.3, hi: -0.2, lift: -0.6, push: 1 },
      { radius: [0.018, 0.014], lo: 0.2, hi: 2.25, lift: 0.5, push: -1 },
    ]),
  },
  head: { radius: 0.061, neck: 0.19, pitch: { rest: 2.19, lo: 1.5, hi: 2.62 }, yaw: { lo: -1.2, hi: 1.2 } },
  // Trial gains and peak force multipliers in body weights. Start with
  // the fox's posture and contact control. Only the stand is fitted.
  muscle: { force: [6, 6, 5], neck: 0.65 },
  gait: { stride: 0.46, duty: 0.67, walk: 0.25, offsets: { hindL: 0, foreL: 0.25, hindR: 0.5, foreR: 0.75 } },
  control: { reflex: 32 },
  contact: { zeta: 0.8, mu: 1.1 },
  substeps: 1 / 1440,
  softSubsteps: 3,
  fat: [{ name: 'belly', at: { frame: 'trunk', p: [0, -0.048, 0.104] }, radii: [0.057, 0.041, 0.108] }],
  palette: {
    coat: { color: [0.017, 0.018, 0.023], finish: 'hair', label: 'Black coat' },
    tan: { color: [0.39, 0.154, 0.062], finish: 'fur', label: 'Russet markings' },
    cream: { color: [.71,.52,.325], finish: 'fur', label: 'Tail underside' },
    pale: { color: [0.59, 0.555, 0.528], finish: 'hair', label: 'Pale markings' },
    pepper: { color: [0.26, 0.245, 0.23], finish: 'fur', label: 'Grizzled muzzle' },
    nose: { color: [0.013, 0.011, 0.015], finish: 'flesh', label: 'Nose' },
    eye: { color: [0.082, 0.028, 0.011], finish: 'eye', label: 'Brown eyes' },
    red: { color: [0.68, 0.024, 0.023], finish: 'plain', label: 'Collar' },
    web: { color: [.015,.019,.023], finish:'plain', label:'Webbing' },
    metal: { color:[.32,.34,.36],finish:'gem',label:'Ring' },
    blue: { color: [0.013, 0.19, 0.44], finish: 'plain', label: 'Harness' },
  },
  skin: {
    muscles: false,
    blend: { trunk: 0.021, head: 0.009, limb: 0.011 },
    trunk: [
      { id: 'chest', kind: 'trunk', p: [0, -0.003, 0.151], radii: [0.077, 0.092, 0.194] },
      { id: 'loin', kind: 'trunk', p: [0, 0.023, -0.059], radii: [0.055, 0.057, 0.201] },
      { id: 'rump', kind: 'trunk', p: [0, 0.011, -0.234], radii: [0.071, 0.074, 0.110] },
      { id: 'belly', kind: 'fat', radii: [.052,.035,.106], paint: 'coat' },
      { id: 'neck', kind: 'trunk', a: [0, 0.011, 0.183], b: [0, 0.155, 0.317], r: [0.068, 0.049] },
    ],
    head: [
      { id: 'skull', kind: 'head', p: [0, 0.002, 0], radii: [0.056, 0.056, 0.073] },
      { id: 'muzzle', kind: 'head', a: [0, -0.016, 0.05], b: [0, -0.026, 0.126], r: [0.037, 0.025], paint: 'pale' },
      { id: 'jaw', kind: 'head', p: [0, -0.047, 0.075], radii: [0.025, 0.014, 0.061], paint: 'pale' },
      ...sides.flatMap(([s, x]) => [
        { id: 'ear' + s, kind: 'head', a: [x * 0.048, 0.036, -0.021], b: [x * 0.066, -0.044, -0.008], r: [0.026, 0.016] },
        { id: 'cheek' + s, kind: 'head', p: [x * 0.036, -0.022, 0.038], radii: [0.019, 0.019, 0.026], paint: 'tan' },
      ]),
    ],
    // Keep the thin straps, tail and markings out of the broad trunk blend.
    face: [
      ...tail, ...socks, ...gear,
      { id: 'nape', kind: 'trunk', a: [0, 0.159, 0.236], b: [0, 0.190, 0.289], r: [0.023, 0.009], paint: 'pale' },
      { id: 'blaze', kind: 'head', a: [0, 0.01, 0.069], b: [0, 0.06, 0.028], r: [0.018, 0.011], paint: 'pale' },
      { id: 'bridge', kind: 'head', a: [0, 0.01, 0.073], b: [0, -0.01, 0.123], r: [0.014, 0.014], paint: 'pepper' },
      { id: 'nose', kind: 'head', p: [0, -0.018, 0.15], radii: [0.024, 0.016, 0.014], paint: 'nose' },
      ...sides.flatMap(([s, x]) => [
        { id: 'mask'+s,kind:'head',p:[x*.032,.011,.046],radii:[.021,.021,.019],paint:'coat' },
        // In the frontal portrait his left eye sits just above his right.
        { id: 'eye'+s,kind:'head',p:[x*.033,.011+x*.0005,.063],radii:[.009,.007,.006],paint:'eye' },
        { id: 'pupil'+s,kind:'head',p:[x*.033,.011+x*.0005,.067],radii:[.005,.005,.003],paint:'nose' },
        { id: 'lip'+s,kind:'head',a:[x*.035,-.035,.062],b:[x*.026,-.042,.128],r:[.003,.0035],paint:'nose' },
        { id: 'fold'+s,kind:'head',p:[x*.062,.002,-.015],radii:[.011,.05,.031],paint:'coat' },
        { id: 'flank'+s,kind:'trunk',p:[x*.050,-.017,-.193],radii:[.040,.069,.071],paint:'coat' },
        { id: 'brow' + s, kind: 'head', p: [x * 0.032, 0.029, 0.048], radii: [0.012, 0.006, 0.006], paint: 'tan' },
      ]),
    ],
  },
  far: [
    'chest', 'loin', 'rump', 'neck', 'vest', 'skull', 'muzzle', 'nose', 'blaze',
    ...tail.map(t => t.id), ...socks.map(t => t.id),
    ...sides.flatMap(([s]) => ['arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'eye', 'ear'].map(id => id + s)),
  ],
}
// Fit lengths before building the muscle routes and inertias. The pier,
// joint angles, colours and force multipliers stay in their own units.
for (const key of ['length','radius','shoulderWidth','hipWidth','neckY','neckForward'])
  spec.trunk[key] = length(spec.trunk[key])
spec.head.radius = length(spec.head.radius)
spec.head.neck = length(spec.head.neck)
spec.gait.stride = length(spec.gait.stride)
for (const limb of [spec.fore, spec.hind]) {
  limb.radius = length(limb.radius)
  limb.pad.radii = metres(limb.pad.radii)
  for (const seg of limb.segments) {
    seg.length = length(seg.length)
    seg.radius = metres(seg.radius)
    if (seg.coatRadius) seg.coatRadius = metres(seg.coatRadius)
  }
}
for (const key of Object.keys(spec.skin.blend)) spec.skin.blend[key] = length(spec.skin.blend[key])
for (const group of [spec.skin.trunk,spec.skin.head,spec.skin.face]) {
  for (const shape of group) {
    for (const k of ['r','radii','a','b','p']) if (shape[k]) shape[k] = metres(shape[k])
  }
  for(const s of group) if(s.kind==='trunk'){
    // Refit the sleeves on their own girdles. Never stretch the neck,
    // straps or the two layers of the tail themselves.
    const dz = group === spec.skin.face || s.id === 'neck'
      ? (/^(tail|ventral|flank)/.test(s.id) ? -stretch : stretch) : 0
    for(const k of ['a','b','p']) if(s[k]) {
      const [x,y,z]=s[k]
      s[k]=toTrunk([x,y,z+length(dz)])
    }
  }
}
for (const pad of spec.fat) {
  pad.at.p = toTrunk(metres(pad.at.p))
  pad.radii = metres(pad.radii)
}
export const CLAUDIO=Object.freeze(spec)

export function createClaudioBody({ settle = 2 } = {}) {
  const body = withAbduction(tetrapodBody(CLAUDIO), {
    fore: { rest: 0, lo: -0.25, hi: 0.45 }, hind: { rest: 0, lo: -0.25, hi: 0.45 },
    strength: 2, overhead: CLAUDIO.fore.segments[0].hi, reach: 1,
  })
  body.head.base=toTrunk(body.head.base)
  for(const limb of body.limbs) {
    limb.attach=toTrunk(limb.attach)
    limb.supportWeight=limb.fore ? centre-length(rear[3][1]) : length(front[3][1])-centre
  }
  for(const m of body.muscles) {
    if(m.origin?.frame==='trunk') m.origin.p=toTrunk(m.origin.p)
    if(m.insertion?.frame==='trunk') m.insertion.p=toTrunk(m.insertion.p)
  }
  // Use a coaxial guide for antagonists that cross one internal hinge.
  // Shoulder, hip, abduction and head retain the engine's constant arms.
  for (const m of body.muscles) {
    if (m.origin?.seg == null) continue
    if (m.name.startsWith('calf')) {
      // Lump both gastrocnemius heads into one line. Femur just above the
      // stifle to calcaneal tuber, behind the hock. Treat the tarsus and
      // metatarsals as a rigid link. Both offsets are fit parameters.
      const limb=body.limbs.find(l=>l.name===m.origin.frame)
      m.origin={frame:limb.name,seg:0,t:1,off:metres([0,.024,-.008])}
      m.insertion={frame:limb.name,seg:2,t:0,off:metres([0,.025,-.009])}
      m.twoHinge=true
      const [,k,h]=limb.segments
      const rest=twoHingeTendon(limb,m).solve(h.rest,k.rest)
      // Preserve the generic hock's neutral torque capacity. Partition
      // the rest span into a contractile fibre and a rigid tendon.
      m.fmax*=m.r/Math.abs(rest.arm)
      m.r=Math.abs(rest.arm)
      m.optimal=m.fibre=length(.068)
      m.slack=rest.length-m.optimal
      continue
    }
    m.wrapRadius = m.r
    m.insertion.t = 0.23
  }
  body.jointDamping *= 2
  body.contact.solve = {
    iterations: 3, soft: { k: 20, c: 4 }, trunkDamping: 20, reflex: 0.075, reflexRate: 0.75, null: 0.3,
    profile: 1, press: 0, swing: true, accept: 0.7, landing: 0.5, swingDamping: 2,
  }
  const sim = createAnatomy(body)
  for (let i = 0; i < settle * 60; i++) sim.step(1/60, { free: true })
  const field = tetrapodField(CLAUDIO, sim)
  const far = tetrapodField(CLAUDIO, sim, { far: true })
  const centres = { pelvis: sim.limb('hindL').attach.slice(), chest: sim.limb('foreL').attach.slice() }
  centres.pelvis[0] = centres.chest[0] = 0
  return {
    sim, field, far,
    channels: (out = {}) => tetrapodChannels(sim, out, field.physics.channels.shapes),
    signals: (out = {}) => tetrapodSignals(sim, out, centres),
  }
}
