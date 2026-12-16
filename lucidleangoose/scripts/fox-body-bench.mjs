// Fox cost per frame in Node: the encounter's pack (createMelee(packRoster(n))) or the duel, each fox's pose,
// its field update and its coat (spar-coat.js), with JS allocation and fur upload per frame.
// Run: node --max-semi-space-size=256 scripts/fox-body-bench.mjs [--foxes 7] [--duel] [--frames 600] [--out f.json]
// Record: docs/fox-body-20261216.md. Skill: skills/tetrapods/SKILL.md (fox section).
import { writeFileSync } from 'node:fs'
import { createMelee, createSparring, packRoster, SPECIES } from '../src/worlds/spar-physics.js'
import { sparDocument, sparPose } from '../src/worlds/spar-body.js'
import { sparCoat } from '../src/worlds/spar-coat.js'
import { compileField } from '../src/engine/field-program.js'
import * as foxBodyMod from '../src/worlds/fox-body.js'

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k)
  return i < 0 ? d : process.argv[i + 1] ?? true
}
const duel = process.argv.includes('--duel')
const n = +arg('foxes', 7)
const frames = +arg('frames', 600)
const legacy = process.argv.includes('--legacy')
const sim = duel ? createSparring() : createMelee(packRoster(n))
const foxes = duel ? sim.actors : sim.foxes
const docs = foxes.map((_, i) => sparDocument(i % 3 === 1 ? 1 : 0))
const params = docs.map((d) => Object.fromEntries(Object.entries(d.params).map(([k, v]) => [k, v.value])))
foxes.forEach((_, i) => sim.setParams?.(i, params[i]))
const programs = docs.map((d) => compileField(d))
const coats = foxes.map((_, i) => sparCoat(i % 3 === 1 ? 1 : 0))
// --spring: the older penalty contacts (docs/ground-contact-20261216.md)
const spring = process.argv.includes("--spring")
const bodies = legacy || !foxBodyMod.createFoxBody ? null : foxes.map((f, i) => foxBodyMod.createFoxBody(f, { seed: i + 1, ...(spring ? { solve: false } : {}) }))
const lite = !duel
const t = { physics: [], body: [], pose: [], field: [], coat: [], alloc: [], upload: [] }
const now = () => performance.now()
let uploads = 0
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
const p95 = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)]
for (let f = 0; f < frames + 120; f++) {
  const heap0 = process.memoryUsage().heapUsed
  let t0 = now()
  sim.step(1 / 60)
  const tp = now() - t0
  let tb = 0, tpose = 0, tfield = 0, tcoat = 0
  uploads = 0
  foxes.forEach((fox, i) => {
    t0 = now()
    bodies?.[i].step(1 / 60)
    tb += now() - t0
    t0 = now()
    const ch = bodies ? bodies[i].channels(params[i]) : sparPose(fox, params[i])
    tpose += now() - t0
    t0 = now()
    programs[i].update(ch)
    tfield += now() - t0
    t0 = now()
    coats[i].update(fox, ch, params[i], programs[i], lite, lite ? 4 : 1)
    tcoat += now() - t0
    // the coat's upload: what it says it changed (coat.uploaded, bytes), else the whole record texture when it set data
    const mesh = coats[i].root.children[0]
    if (coats[i].uploaded != null) uploads += coats[i].uploaded
    else if (mesh?.visible) uploads += mesh.material.uniforms.gaussians.value.image.data.byteLength
  })
  const alloc = process.memoryUsage().heapUsed - heap0
  if (f < 120) continue
  t.physics.push(tp)
  t.body.push(tb)
  t.pose.push(tpose)
  t.field.push(tfield)
  t.coat.push(tcoat)
  if (alloc >= 0) t.alloc.push(alloc / 1024)
  t.upload.push(uploads / 1024)
}
const row = (a) => ({ median: +med(a).toFixed(3), p95: +p95(a).toFixed(3) })
const out = {
  roster: duel ? 'duel (2 foxes, size 1)' : `encounter (${n} pack foxes, size ${SPECIES.packfox.size}, and Crumble's contact body)`,
  mode: bodies ? (spring ? "anatomy, spring contacts" : "anatomy, solved stance contacts") : "legacy (sparPose)",
  frames,
  ms_per_frame: { physics_all: row(t.physics), anatomy_all: row(t.body), pose_all: row(t.pose), field_all: row(t.field), coat_all: row(t.coat) },
  ms_per_fox: +((med(t.body) + med(t.pose) + med(t.field) + med(t.coat)) / foxes.length).toFixed(3),
  alloc_KB_per_frame: row(t.alloc),
  upload_KB_per_frame: row(t.upload),
}
console.log(JSON.stringify(out, null, 1))
const o = arg('out', null)
if (o) writeFileSync(o, JSON.stringify(out, null, 1) + '\n')
