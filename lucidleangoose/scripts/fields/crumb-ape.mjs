// Street-scale Crumb. A field with real anatomy channels and a reproducible rest pose.
import { writeFileSync } from 'node:fs'
import { mat, smooth, union, ref, v } from './kit.mjs'
import { compileField } from '../../src/engine/field-program.js'
import { createCrumbleC, crumbleChannels } from '../../src/worlds/crumble-c-body.js'
import { apePace, streetApeBody } from '../../src/worlds/crumb-ape-body.js'

const coat = mat('hair', [0.059, 0.032, 0.022])
const copper = mat('hair', [0.142, 0.054, 0.021])
const guard = mat('hair', [0.027, 0.02, 0.018])
const grey = mat('hair', [0.258, 0.224, 0.19])
const skin = mat('belly', [0.061, 0.045, 0.042])
const hide = mat('belly', [0.031, 0.024, 0.023])
const dark = mat('plain', [0.003, 0.002, 0.001])
const iris = mat('gem', [0.225, 0.083, 0.023])
const head = (id, p, radii, paint) => ({ id, kind: 'head', p, radii, paint })
const trunk = (id, p, radii, paint) => ({ id, kind: 'trunk', p, radii, paint })
const fat = (id, paint) => ({ id, kind: 'fat', paint })
const muscle = (id, paint) => ({ id, kind: 'muscle', paint })

function sculpt() {
  const groups = {
    Trunk: [0.096, [
      trunk('ribs', [0, 0.095, 0.124], [0.358, 0.32, 0.392], coat),
      trunk('loin', [0, -0.128, -0.287], [0.245, 0.234, 0.338], grey),
      trunk('hump', [0, 0.27, 0.188], [0.3, 0.173, 0.316], coat),
      trunk('mantle', [0, 0.288, 0.362], [0.279, 0.179, 0.215], copper),
      fat('belly', guard), fat('flankL', coat), fat('flankR', coat), fat('saddle', grey),
      muscle('latL', coat), muscle('latR', coat),
    ]],
    Skull: [0.035, [
      head('skull', [0, 0.03, -0.024], [0.179, 0.181, 0.192], copper),
      head('crest', [0, 0.11, -0.064], [0.104, 0.112, 0.175], copper),
      head('jaw', [0, -0.117, 0.073], [0.127, 0.083, 0.125], guard),
      fat('cheekL', guard), fat('cheekR', guard),
      muscle('nekL', copper), muscle('nekR', copper),
    ]],
    Muzzle: [0.014, [
      head('muzzle', [0, -0.075, 0.154], [0.108, 0.081, 0.08], skin),
      head('chin', [0, -0.137, 0.153], [0.093, 0.039, 0.068], hide),
      head('nose', [0, -0.017, 0.214], [0.063, 0.036, 0.034], hide),
      head('bridge', [0, 0.026, 0.174], [0.034, 0.056, 0.044], skin),
    ]],
    Detail: [0.001, [
      head('lip', [0, -0.119, 0.21], [0.072, 0.015, 0.019], skin),
    ]],
  }
  for (const s of ['L', 'R']) {
    const sign = s === 'L' ? 1 : -1
    const facial = (id, x, y, z, w, h, d, paint) => head(id + s, [sign * x, y, z], [w, h, d], paint)
    groups.Skull[1].push(facial('ear', 0.176, 0.02, -0.015, 0.032, 0.05, 0.024, skin))
    groups.Muzzle[1].push(
      facial('orbit', 0.064, 0.026, 0.143, 0.069, 0.059, 0.039, hide),
      facial('brow', 0.054, 0.06, 0.167, 0.072, 0.027, 0.037, skin),
      facial('temple', 0.11, 0.041, 0.14, 0.049, 0.04, 0.049, skin),
      facial('lid', 0.064, 0.013, 0.167, 0.041, 0.008, 0.017, skin),
      facial('ala', 0.048, -0.023, 0.205, 0.032, 0.027, 0.037, hide),
      facial('upperLip', 0.034, -0.087, 0.197, 0.058, 0.023, 0.036, hide),
      facial('malar', 0.098, -0.024, 0.129, 0.048, 0.054, 0.049, skin),
    )
    groups.Detail[1].push(
      { id: 'mouth' + s, kind: 'head', a: [0, -0.105, 0.23], b: [sign * 0.042, -0.105, 0.226], r: [0.0038, 0.0039], paint: dark },
      { id: 'corner' + s, kind: 'head', a: [sign * 0.042, -0.105, 0.226], b: [sign * 0.069, -0.111, 0.205], r: [0.0039, 0.0028], paint: dark },
      facial('nostril', 0.035, -0.027, 0.243, 0.016, 0.01, 0.006, dark),
      facial('eye', 0.062, 0.028, 0.185, 0.021, 0.011, 0.01, dark),
      facial('iris', 0.061, 0.029, 0.193, 0.008, 0.008, 0.004, iris),
      facial('pupil', 0.06, 0.029, 0.196, 0.0046, 0.005, 0.002, dark),
    )
    const arm = 'fore' + s, leg = 'hind' + s
    const segment = (id, limb, seg, r) => ({ id: id + s, kind: 'bone', limb, seg, r, paint: coat })
    const on = (id, limb, seg, t, off, radii, paint, pad = false) =>
      ({ id: id + s, kind: 'end', limb, seg, t, off, radii, paint, pad })
    groups['Arm' + s] = [0.051, [
      on('cap', arm, 0, 0.15, [-0.01, 0, 0], [0.156, 0.202, 0.164], coat),
      segment('arm', arm, 0, [0.131, 0.083]), segment('fore', arm, 1, [0.105, 0.059]),
      on('brac', arm, 1, 0.31, [0, 0, 0.005], [0.111, 0.2, 0.12], guard),
      ...['delt', 'bic', 'tri', 'ffl', 'fex'].map(id => muscle(id + s, guard)), fat('armfat' + s, coat),
    ]]
    groups['Palm' + s] = [0.013, [
      on('hand', arm, 2, 0.46, [0, 0, 0], [0.097, 0.09, 0.071], hide),
      on('thumb', arm, 2, 0.68, [-0.078, 0, -0.025], [0.031, 0.061, 0.04], skin),
      ...[0, 1, 2, 3].map(i => on('kn' + (i + 1), arm, 2, 1,
        [(i - 1.5) * 0.048, 0.006 + (i === 3 ? 0.005 : 0), 0.027 - 0.004 * (i - 1) ** 2],
        [0.0255, 0.068, 0.052], skin, true)),
    ]]
    groups['Leg' + s] = [0.047, [
      on('haunch', leg, 0, 0.23, [-0.018, 0, 0], [0.132, 0.214, 0.151], guard),
      segment('thigh', leg, 0, [0.111, 0.079]), segment('shin', leg, 1, [0.082, 0.055]),
      ...['glu', 'vas', 'hfl', 'ham', 'calf', 'tib'].map(id => muscle(id + s, coat)),
    ]]
    groups['Foot' + s] = [0.012, [
      on('foot', leg, 2, 0.42, [0, 0, -0.026], [0.085, 0.116, 0.056], hide),
      on('heel', leg, 2, 0.19, [0, 0, -0.077], [0.064, 0.067, 0.059], hide),
      on('hallux', leg, 2, 0.68, [-0.073, 0, -0.025], [0.032, 0.069, 0.031], skin),
      ...[0, 1, 2, 3].map(i => on('toe' + i, leg, 2, 1,
        [i * 0.034 - 0.039, i * 0.004, -0.01], [0.019, 0.062 - i * 0.004, 0.04], skin)),
    ]]
  }
  return groups
}

export function apeField() {
  const body = streetApeBody()
  const sim = createCrumbleC({ body })
  const defs = {}, shapes = []
  const pads = new Map(body.fat.map(f => [f.name, f.radii]))
  for (const [name, [width, group]] of Object.entries(sculpt())) {
    defs[name] = smooth(width, ...group.map(({ paint, ...s }) => {
      const { id, kind } = s
      shapes.push(s)
      if (s.a || kind === 'bone' || kind === 'muscle') {
        const [r1, r2] = s.r ?? [v(id + '_r'), v(id + '_r')]
        return { type: 'taper', id, material: paint, params: { start: v(id + '_a'), end: v(id + '_b'), r1, r2 } }
      }
      const radii = kind === 'fat' ? pads.get(id) : s.radii
      return { type: 'ellipsoid', id, material: paint, params: { radii },
        transform: { translate: v(id + '_c'), rotate: v(id + '_q') } }
    }))
  }
  const channels = crumbleChannels(sim, {}, shapes)
  return { title: 'Crumb · street-scale study', version: '2.0', fieldVersion: 1,
    camera: { target: [0, 0.8, 0], distance: 4, theta: 0.5, phi: 1.45 },
    physics: { anatomy: body, soft: sim.layer, channels: { shapes } },
    channels, defs, root: union(...Object.keys(defs).map(id => ref(id))) }
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const dir = 'docs/studies/05-figures/', doc = dir + 'ape.json'
  const field = apeField()
  const p = compileField(field)
  const { anatomy: body, soft, channels: { shapes } } = field.physics
  const sim = createCrumbleC({ body: structuredClone(body), soft })
  const shot = { doc, name: 'ape', target: [0, 0.728, 0.071], dist: 4.01, az: 31, el: 3, fov: 28, height: 1.5, ground: false }
  const shots = [shot, { ...shot, name: 'profile', dist: 3.93, az: 88, el: 2 },
    { ...shot, name: 'face', target: [0, 1.238, 0.536], dist: 1.36, az: -18, el: -5 }]
  for (let i = 0; i < 250; i++) {
    const speed = Math.min(2.4, i / 24)
    apePace(sim.body.gait, speed)
    sim.step(1 / 72, { speed })
    if (i === 249) shots.push({ ...shot, name: 'stride', az: 63, dist: 4.21, channels: crumbleChannels(sim, {}, shapes) })
  }
  console.log(p.count, 'shapes', p.visibleGroups.length, 'regions')
  writeFileSync(doc, JSON.stringify(field) + '\n')
  writeFileSync(dir + 'ape-shots.json', JSON.stringify({ study: '05-figures', sizePx: [720, 700], shots }) + '\n')
}
