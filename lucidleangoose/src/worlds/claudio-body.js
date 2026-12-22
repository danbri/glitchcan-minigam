// Claudio, a provisional fit to standing, running and face views. The
// proportions and markings are estimates. No scale, breed, age, joint ranges
// or muscle properties can be established from these views. +Y up, +Z nose.
import { twoHingeTendon } from '../engine/characters/hinge-tendon.js'
import { createAnatomy } from '../engine/characters/anatomy.js'
import { tetrapodBody, tetrapodChannels, tetrapodField, tetrapodSignals, withAbduction } from '../engine/characters/tetrapod.js'

// Sagittal landmarks [height, forward] in metres, from each girdle to
// the loaded pad centre. The hock stays high and behind the stifle.
const front = [[0.356, 0.19], [0.236, 0.128], [0.089, 0.174], [0.022, 0.212]]
const rear = [[0.372, -0.19], [0.235, -0.116], [0.132, -0.26], [0.022, -0.222]]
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
const tip = [
  [0, 0.047, -0.235], [0, 0.027, -0.318], [-0.01, 0.03, -0.392],
  [-0.023, 0.067, -0.459], [-0.035, 0.12, -0.51], [-0.041, 0.15, -0.546],
]
const tailRadii = [0.027, 0.021, 0.017, 0.014, 0.011, 0.006]
const tail = tip.slice(1).map((b, i) => ({
  id: 'tail' + i, kind: 'trunk', a: tip[i], b, r: tailRadii.slice(i, i + 2), paint: i === tip.length - 2 ? 'pale' : 'coat',
}))

// The shared limb skin supplies the two proximal tapers and one end
// ellipsoid. Add the long metapodials on segment 2 so the heel remains
// clear of the floor. Each pale paw represents the toes as one volume.
const socks = sides.flatMap(([s]) => [
  { id: 'pastern' + s, kind: 'bone', limb: 'fore' + s, seg: 2, r: [0.017, 0.014], paint: 'tan' },
  { id: 'instep' + s, kind: 'bone', limb: 'hind' + s, seg: 2, r: [0.018, 0.014], paint: 'tan' },
])
const pad = y => ({ t: 1, off: [0, 0, 0], radii: [0.027, y, 0.032], paint: 'pale' })

// Straps are visual landmarks in the trunk frame. No lead or harness force.
// A continuous band around the sloping neck. Straight straps between
// opposite points went through the coat and left floating coloured dots.
function band(id,paint,r,points) {
  return points.slice(1).map((b,i)=>({
    id:id+i,kind:'trunk',a:points[i],b,r:[r,r],paint,
  }))
}
const gear = [
  {id:'vest',kind:'trunk',p:[0,.001,.116],radii:[.107,.115,.135],paint:'blue'},
  {id:'panel',kind:'trunk',p:[0,.044,.147],radii:[.1,.082,.106],paint:'blue'},
  {id:'buckle',kind:'trunk',p:[0,.124,.112],radii:[.027,.01,.032],paint:'metal'},
  ...band('collar','red',.011,Array.from({length:15},(_,i)=>{
    const a=i*Math.PI/7
    return [.072*Math.sin(a),.116+.048*Math.cos(a),.266-.054*Math.cos(a)]
  })),
  ...sides.flatMap(([s,x])=>[
    ...band('girth'+s,'web',.011,Array.from({length:9},(_,i)=>{
      const a=i*Math.PI/8
      return [x*.099*Math.sin(a),-.003+.11*Math.cos(a),.071+.015*Math.cos(a)]
    })),
    ...band('strap'+s,'blue',.018,[[x*.1,.019,.119],[x*.1,.015,.184],[x*.085,.007,.23],[x*.051,-.008,.267],[0,-.012,.281]]),
  ]),
]

// Set the supported centre 38 mm towards the chest. The nominal neutral
// feet then bracket it in a 60/40 ratio. Move every trunk landmark into
// that frame, including the proximal muscle attachments made by girdles().
const centre = .038
const toTrunk = ([x,y,z]) => [x,y,z-centre]
const spec = {
  id: 'claudio',
  name: 'Claudio',
  description: 'Provisional dog study. The nominal 46 cm withers and 15 kg support mass are art estimates. The tail and straps follow the trunk.',
  height: 0.46,
  // As on the fox, the supported mass also sets muscle forces. The engine
  // estimates additional local limb and head inertias from segment volumes.
  mass: 15,
  trunk: {
    length: front[0][1] - rear[0][1], radius: 0.094, shoulderWidth: 0.128, hipWidth: 0.122,
    neckY: 0.056, neckForward: -0.019, posture: 0, rollPosture: 0,
  },
  fore: {
    radius: front[3][0], pad: pad(0.01615),
    segments: chain(front, [
      { radius: [0.047, 0.028], lo: -1.5, hi: 1.2, lift: 0.25, push: -1 },
      { radius: [0.025, 0.016], lo: 0.05, hi: 2.2, lift: 0.7, push: -1 },
      { radius: [0.017, 0.014], lo: -1.9, hi: 0.65, lift: -0.9 },
    ]),
  },
  hind: {
    radius: rear[3][0], pad: pad(0.01965),
    segments: chain(rear, [
      { radius: [0.064, 0.038], lo: -0.7, hi: 1.85, lift: 0.3, push: -1 },
      { radius: [0.031, 0.017], lo: -2.3, hi: -0.2, lift: -0.6, push: 1 },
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
  fat: [{ name: 'belly', at: { frame: 'trunk', p: [0, -0.055, 0.065] }, radii: [0.066, 0.055, 0.115] }],
  palette: {
    coat: { color: [0.017, 0.018, 0.023], finish: 'hair', label: 'Black coat' },
    tan: { color: [0.39, 0.154, 0.062], finish: 'fur', label: 'Russet markings' },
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
    blend: { trunk: 0.026, head: 0.009, limb: 0.012 },
    trunk: [
      { id: 'chest', kind: 'trunk', p: [0, -0.006, 0.102], radii: [0.098, 0.11, 0.175] },
      { id: 'loin', kind: 'trunk', p: [0, 0.018, -0.065], radii: [0.077, 0.077, 0.157] },
      { id: 'rump', kind: 'trunk', p: [0, 0.002, -0.182], radii: [0.09, 0.093, 0.106] },
      { id: 'belly', kind: 'fat', paint: 'coat' },
      { id: 'neck', kind: 'trunk', a: [0, 0.011, 0.167], b: [0, 0.155, 0.301], r: [0.092, 0.061] },
    ],
    head: [
      { id: 'skull', kind: 'head', p: [0, 0.002, 0], radii: [0.071, 0.066, 0.076] },
      { id: 'muzzle', kind: 'head', a: [0, -0.016, 0.05], b: [0, -0.026, 0.126], r: [0.043, 0.029], paint: 'pale' },
      { id: 'jaw', kind: 'head', p: [0, -0.047, 0.075], radii: [0.029, 0.017, 0.061], paint: 'pale' },
      ...sides.flatMap(([s, x]) => [
        { id: 'ear' + s, kind: 'head', a: [x * 0.057, 0.04, -0.021], b: [x * 0.078, -0.047, -0.008], r: [0.026, 0.016] },
        { id: 'cheek' + s, kind: 'head', p: [x * 0.041, -0.022, 0.038], radii: [0.019, 0.019, 0.026], paint: 'tan' },
      ]),
    ],
    // Keep the thin straps, tail and markings out of the broad trunk blend.
    face: [
      ...tail, ...socks, ...gear,
      { id: 'nape', kind: 'trunk', a: [0, 0.176, 0.226], b: [0, 0.212, 0.292], r: [0.019, 0.005], paint: 'pale' },
      { id: 'blaze', kind: 'head', a: [0, 0.01, 0.069], b: [0, 0.06, 0.028], r: [0.018, 0.011], paint: 'pale' },
      { id: 'bridge', kind: 'head', a: [0, 0.01, 0.073], b: [0, -0.01, 0.123], r: [0.014, 0.014], paint: 'pepper' },
      { id: 'nose', kind: 'head', p: [0, -0.018, 0.15], radii: [0.024, 0.016, 0.014], paint: 'nose' },
      ...sides.flatMap(([s, x]) => [
        { id: 'mask'+s,kind:'head',p:[x*.037,.011,.051],radii:[.024,.022,.02],paint:'coat' },
        { id: 'eye'+s,kind:'head',p:[x*.038,.011,.067],radii:[.011,.008,.007],paint:'eye' },
        { id: 'pupil'+s,kind:'head',p:[x*.038,.011,.072],radii:[.005,.005,.003],paint:'nose' },
        { id: 'lip'+s,kind:'head',a:[x*.035,-.035,.062],b:[x*.026,-.042,.128],r:[.003,.0035],paint:'nose' },
        { id: 'fold'+s,kind:'head',p:[x*.073,.002,-.015],radii:[.012,.057,.037],paint:'coat' },
        { id: 'flank'+s,kind:'trunk',p:[x*.058,-.024,-.167],radii:[.056,.086,.078],paint:'coat' },
        { id: 'brow' + s, kind: 'head', p: [x * 0.036, 0.031, 0.051], radii: [0.012, 0.006, 0.006], paint: 'tan' },
      ]),
    ],
  },
  far: [
    'chest', 'loin', 'rump', 'neck', 'vest', 'skull', 'muzzle', 'nose', 'blaze',
    ...tail.map(t => t.id), ...socks.map(t => t.id),
    ...sides.flatMap(([s]) => ['arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'eye', 'ear'].map(id => id + s)),
  ],
}
for(const group of [spec.skin.trunk,spec.skin.face]){
  for(const s of group) if(s.kind==='trunk'){
    for(const k of ['a','b','p']) if(s[k]) s[k]=toTrunk(s[k])
  }
}
for(const pad of spec.fat) pad.at.p=toTrunk(pad.at.p)
export const CLAUDIO=Object.freeze(spec)

export function createClaudioBody({ settle = 2 } = {}) {
  const body = withAbduction(tetrapodBody(CLAUDIO), {
    fore: { rest: 0, lo: -0.25, hi: 0.45 }, hind: { rest: 0, lo: -0.25, hi: 0.45 },
    strength: 2, overhead: CLAUDIO.fore.segments[0].hi, reach: 1,
  })
  body.head.base=toTrunk(body.head.base)
  for(const limb of body.limbs) {
    limb.attach=toTrunk(limb.attach)
    limb.supportWeight=limb.fore ? centre-rear[3][1] : front[3][1]-centre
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
      m.origin={frame:limb.name,seg:0,t:1,off:[0,.024,-.008]}
      m.insertion={frame:limb.name,seg:2,t:0,off:[0,.025,-.009]}
      m.twoHinge=true
      const [,k,h]=limb.segments
      const rest=twoHingeTendon(limb,m).solve(h.rest,k.rest)
      // Preserve the generic hock's neutral torque capacity. Partition
      // the rest span into a contractile fibre and a rigid tendon.
      m.fmax*=m.r/Math.abs(rest.arm)
      m.r=Math.abs(rest.arm)
      m.optimal=m.fibre=.068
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
