// The stance contact of the shared anatomy (src/engine/characters/anatomy.js, body.contact.solve): a planted limb end
// holds in the world inside the friction cone and slides only past it, the stance limbs carry the body's weight, and a
// touchdown does not bounce. Measured on the SIMULATED ends (not the fox's drawn, planted paws) by
// scripts/stance-contact.mjs. docs/ground-contact-20261216.md; skill: skills/whole-body/SKILL.md ("Stance contact").
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { measureStance, measureStand } from '../scripts/stance-contact.mjs'
import { createAnatomy } from '../src/engine/characters/anatomy.js'
import { tetrapodBody } from '../src/engine/characters/tetrapod.js'
import { createFoxBody, RED_FOX, FOX_SOLVE } from '../src/worlds/fox-body.js'
import { createCrumbleC, crumbleWalk, CRUMBLE_SOLVE } from '../src/worlds/crumble-c-body.js'

function foxSim() {
  const actor = { position: new Vector3(), velocity: new Vector3(), speed: 0, size: 1, yaw: 0, look: 0 }
  const fb = createFoxBody(actor, { seed: 3, plant: false })
  return { sim: fb.sim, step: (sim, dt, v) => ((actor.speed = v), fb.step(dt)) }
}

test('the fox and Crumble stand on the solved stance contact by default', () => {
  assert.ok(FOX_SOLVE && CRUMBLE_SOLVE)
  assert.ok(foxSim().sim.contactStats, 'fox: anatomy.contactStats (null with the penalty springs)')
  assert.ok(createCrumbleC({ settle: 0.5 }).contactStats, 'Crumble')
})

test('fox: a simulated paw holds in stance (trot and gallop), the trunk at its height', () => {
  for (const speed of [1.2, 3]) {
    const f = foxSim()
    const r = measureStance(f.sim, { speed, step: f.step, seconds: 6 })
    const what = `${speed} m/s: slip ${r.slip} (max ${r.slipMax}), ${r.touchdowns} touchdowns, sag ${r.sag}, ${r.stances} stances`
    // the penalty springs (master before 2026-12-16): 0.39 and 0.83 of the stride
    assert.ok(r.stances >= 20, what)
    assert.ok(r.slip < 0.1, what)
    assert.ok(r.touchdowns < 1.6, what)
    if (speed < 2) assert.ok(Math.abs(r.sag) < 0.03, what)
  }
})

test('Crumble: a planted hand or foot holds, one touchdown a stance, no sag', () => {
  for (const speed of [crumbleWalk, 1.5 * crumbleWalk]) {
    const r = measureStance(createCrumbleC({ settle: 3 }), { speed, seconds: 8 })
    const what = `${speed.toFixed(2)} m/s: slip ${r.slip} (max ${r.slipMax}), ${r.touchdowns} touchdowns, sag ${r.sag}, ${r.stances} stances`
    // the penalty springs: 0.69 and 0.71 of the stride, 1.15 to 1.31 touchdowns
    assert.ok(r.stances >= 10, what)
    assert.ok(r.slip < 0.05, what)
    assert.ok(r.slipMax < 0.1, what)
    assert.ok(r.touchdowns <= 1.05, what)
    assert.ok(Math.abs(r.sag) < 0.02, what)
  }
  const s = measureStand(createCrumbleC({ settle: 3 }))
  assert.ok(Math.abs(s.sag) < 0.02, `standing sag ${s.sag}`)
})

test('the friction cone: a standing fox pushed forward holds its paws under 0.2 W and slides under 2 W', () => {
  const drift = (k) => {
    const body = tetrapodBody(RED_FOX)
    body.contact.solve = { ...FOX_SOLVE }
    const sim = createAnatomy(body)
    sim.settle(1)
    const W = body.trunk.mass * 9.81
    const e0 = sim.limbs.map((l) => [...l.end])
    for (let i = 0; i < 60; i++) sim.step(1 / 60, { free: true, force: [0, 0, k * W] })
    return Math.max(...sim.limbs.map((l, i) => Math.hypot(l.end[0] - e0[i][0], l.end[2] - e0[i][2])))
  }
  const held = drift(0.2), slid = drift(2)
  assert.ok(held < 0.012, `0.2 W: a paw moved ${held.toFixed(4)} m`)
  assert.ok(slid > 1, `2 W (past mu = ${RED_FOX.contact.mu}): the paws moved ${slid.toFixed(2)} m`)
})

test('A segment edit between frames changes both the endpoint and inertia on the next step', () => {
  for (const stance of [false, true]) {
    const body = tetrapodBody(RED_FOX)
    if (stance) body.contact.solve = { ...FOX_SOLVE }
    else delete body.contact.solve
    const sim = createAnatomy(body)
    sim.step(body.substeps)
    const l = sim.limbs[0], k = l.segments.length - 1
    const seg = l.segments[k]
    seg.length *= 1.2
    seg.mass *= 2
    seg.splay = 0.125
    sim.step(body.substeps)
    // In the limb plane the last hinge sees one rod. Its inertia about
    // that hinge is m L²/3. Splay is along the hinge axis.
    const pts = l.plane ?? l.points
    const dx = pts[k + 1][0] - pts[k][0]
    const dy = pts[k + 1][1] - pts[k][1]
    const dz = pts[k + 1][2] - pts[k][2]
    assert.ok(Math.abs(dx - seg.splay * seg.length) < 1e-10)
    assert.ok(Math.abs(Math.hypot(dy, dz) - seg.length) < 1e-10)
    const inertia = seg.mass * seg.length ** 2 / 3 + (body.armature ?? 0)
    assert.ok(Math.abs(l.joints[k].inertia - inertia) < 1e-10)
  }
})
