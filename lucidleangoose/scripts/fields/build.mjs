import { head } from './head.mjs'
import { body } from './body.mjs'
import { wings } from './wings.mjs'
import { union } from './kit.mjs'
import { writeFileSync } from 'node:fs'
import { dragonMind, beaconGraph } from '../../src/worlds/dragonMind.js'
import { restGait } from '../../src/worlds/gait.js'
import { compileField } from '../../src/engine/field-program.js'
import { sceneToSexpr, sexprToScene } from '../../src/engine/lucid-sexpr.js'
import { squibbSpec } from '../../src/worlds/squibb-body.js'
import { squibbMass } from '../../src/worlds/squibb-mass.js'
import assert from 'node:assert/strict'
const pose = dragonMind().pose
const channels = { ...restGait, sideX: 1, head: pose.head.toArray(), headTurn: [0, 0, 0], neck: pose.neck.toArray() }
for (const key of [
  'jaw',
  'blink',
  'lookX',
  'lookY',
  'fire',
  'alert',
  'breath',
  'beat',
  'spread',
  'wind',
])
  channels[key] = pose[key]
pose.tail.forEach((p, i) => (channels['tail' + i] = p.toArray()))
const params = { ...beaconGraph.params },
  defs = {}
const parts = [head(), body(), wings()]
for (const part of parts) {
  for (const [from, to] of [
    [part.params, params],
    [part.defs, defs],
  ])
    for (const [key, item] of Object.entries(from)) {
      if (Object.hasOwn(to, key)) throw Error('Duplicate ' + key)
      to[key] = item
    }
}
defs.lure = beaconGraph.root
const doc = {
  title: 'Squibb',
  version: '2.0',
  fieldVersion: 1,
  meridianWorld: 'dragon',
  description:
    'The body is the root. Pose channels drive the skull, wings, spine and tail. The lure is a separate field in defs.',
  camera: { distance: 18, theta: 0.345, phi: 1.48, target: [0, 3.25, 1.25] },
  params,
  channels,
  rig: beaconGraph.rig,
  defs,
  root: union(...parts.map((p) => p.root)),
  // the hexapod's skeleton, Hill muscles, joints with soft limits, membrane, fat and the wing beat's controller
  // (src/worlds/squibb-body.js squibbSpec; read by createSquibbWings; docs/squibb-anatomy-20261215.md)
  physics: { anatomy: squibbSpec() },
}
const serial = JSON.parse(JSON.stringify(doc))
// the mass from the tissues (densities x the skin's part volumes), the centre of mass, the inertia and the centre
// of lift (src/worlds/squibb-mass.js; docs/squibb-anatomy-20261215.md section 9); a test compares it with the table
serial.physics.mass = JSON.parse(JSON.stringify(squibbMass(serial)))
console.log('mass', serial.physics.mass.tissueMass, 'kg of tissue; com', serial.physics.mass.com, 'lift', serial.physics.mass.lift)
const program = compileField(serial)
const counts = {}
for (const g of program.groups) for (const s of g.shapes) counts[s.type] = (counts[s.type] ?? 0) + 1
const text = sceneToSexpr(serial)
console.log({
  count: program.count,
  groups: program.groups.length,
  counts,
  defs: Object.keys(defs),
  size: text.length,
})
assert.deepEqual(sexprToScene(text), serial)
for (const [ext, src] of [
  ['sexpr', text],
  ['json', JSON.stringify(serial, null, 2)],
])
  writeFileSync(new URL('../../public/dragon/squibb.' + ext, import.meta.url), src + '\n')
// Keep existing download links live for saved projects.
for (const [ext, src] of [['sexpr', text], ['json',JSON.stringify(serial,null,2)]])
  writeFileSync(new URL('../../public/dragon/varkesh.' + ext, import.meta.url), src + '\n')
import { donkey } from './donkey.mjs'
const portrait = JSON.parse(
  JSON.stringify({
    title: 'Bramble',
    version: '2.0',
    fieldVersion: 1,
    meridianWorld: 'donkey',
    camera: { distance: 10.4, theta: 0.16, phi: 1.5, target: [0, 3.5, 0] },
    channels: {
      headTurn: [0, 0, 0],
      blink: 0,
      lookX: 0,
      lookY: 0,
      jaw: 0.12,
      smile: 0.22,
      round: 0,
      wide: 0,
      press: 0,
      brow: 0.5,
      earLeft: 0,
      earRight: 0,
      breath: 0,
    },
    ...donkey(),
  }),
)
const bramble = sceneToSexpr(portrait)
console.log('Bramble', compileField(portrait).count, 'fields')
assert.deepEqual(sexprToScene(bramble), portrait)
for (const [ext, src] of [
  ['sexpr', bramble],
  ['json', JSON.stringify(portrait, null, 2)],
])
  writeFileSync(new URL('../../public/dragon/bramble.' + ext, import.meta.url), src + '\n')
