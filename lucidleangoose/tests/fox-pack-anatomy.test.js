import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createMelee, packRoster } from '../src/worlds/spar-physics.js'
import { sparDocument, sparPose } from '../src/worlds/spar-body.js'

// The pose of every fox of the encounter stays a fox's shape: no limb, spine or brush is drawn metres long.
// The fault (2026-12-15, owner's phone, "Bug in silver fox 5"): a fox Crumble had held kept caught = 1 after the
// fling, and the pose read its grabPoint, never set in the encounter (the world origin, 10 to 20 m away), as a
// bite point in its own frame: chest and foreleg pulled metres out, at 4 times size. docs/agent-physics-20261215.md,
// section 5.
// Limits are the sparring fox's metres (the pose's frame), about 1.6 times the largest offsets seen in 600 s of play.
const LIMITS = { pelvis: 0.3, chest: 0.3, neck: 0.85, ForePaw: 0.5, Wrist: 0.5, Elbow: 0.45, HindPaw: 0.5, Hock: 0.5, Knee: 0.45 }
const len = (v) => Math.hypot(v[0], v[1], v[2])
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

function check(roster, seconds, params) {
  const sim = createMelee(roster)
  sim.foxes.forEach((f, i) => sim.setParams?.(i, params[i % params.length]))
  const worst = {}
  let held = 0
  for (let frame = 0; frame < seconds * 60; frame++) {
    sim.step(1 / 60)
    sim.foxes.forEach((f, i) => {
      if (f.caught) held++
      const c = sparPose(f, params[i % params.length])
      const parts = { pelvis: len(c.pelvis), chest: len(c.chest), neck: len(c.neck) }
      for (const side of ['left', 'right'])
        for (const k of ['ForePaw', 'Wrist', 'Elbow', 'HindPaw', 'Hock', 'Knee']) parts[k] = Math.max(parts[k] ?? 0, len(c[side + k]))
      // the brush: six segments of 0.089 m from the hips
      for (let s = 1; s <= 6; s++) parts.brush = Math.max(parts.brush ?? 0, dist(c['brush' + s], c['brush' + (s - 1)]))
      for (const [k, v] of Object.entries(parts)) {
        assert.ok(Number.isFinite(v), `${roster.length - 1} foxes: fox ${i + 1} ${k} is not finite at ${(frame / 60).toFixed(2)} s`)
        if (!(worst[k]?.v >= v)) worst[k] = { v, fox: i + 1, t: frame / 60, mode: f.mode }
      }
    })
  }
  for (const [k, limit] of Object.entries(LIMITS)) {
    const w = worst[k]
    assert.ok(w.v < limit, `${roster.length - 1} foxes: fox ${w.fox} ${k} ${w.v.toFixed(2)} m (limit ${limit}) at ${w.t.toFixed(2)} s, ${w.mode}`)
  }
  assert.ok(worst.brush.v < 0.0891, `${roster.length - 1} foxes: brush segment ${worst.brush.v}`)
  return held
}

test('Every fox of a pack of 1 to 12 keeps its limbs, spine and brush in bounds for 120 s, red and silver coats', () => {
  // both coats and the pack's builds (sparring.js stockOf): red, silver, the vixen, then the pack's masses
  const red = sparDocument(0).params,
    silver = sparDocument(1).params
  const params = [red, silver, red, red, silver, red, red, silver, red, red, silver, red].map((p, i) =>
    Object.fromEntries(Object.entries(p).map(([k, v]) => [k, k === 'mass' && i > 2 ? [6.4, 5.8, 7.1, 6.2, 5.6, 6.8][i % 6] : v.value])),
  )
  let held = 0
  for (let n = 1; n <= 12; n++) held += check(packRoster(n), 120, params)
  // the hold (the path of the fault) is exercised: Crumble holds a fox in some of these runs
  assert.ok(held > 0, 'no fox was held in any run')
})

test('A held fox is held by a foreleg near its shoulder, and let go when flung', () => {
  const sim = createMelee(packRoster(7))
  let holds = 0,
    after = 0
  const seen = new Set()
  for (let frame = 0; frame < 600 * 60; frame++) {
    sim.step(1 / 60)
    for (const f of sim.foxes) {
      if (f.mode === 'held') {
        holds++
        seen.add(f.index)
        // its grabPoint is within a foreleg's reach of the body, at its size (4 times the sparring fox)
        assert.ok(f.grabPoint.distanceTo(f.position) < 0.6 * f.size, 'grabPoint ' + f.grabPoint.distanceTo(f.position).toFixed(2) + ' m from the held fox')
      } else if (seen.has(f.index) && f.mode === 'flee') {
        assert.equal(f.caught, 0, 'a flung or slipped fox is no longer caught')
        after++
      }
    }
  }
  assert.ok(holds > 0 && after > 0, `holds ${holds}, frames after ${after}`)
})
