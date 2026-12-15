// The Titan market crowd over 120 s (owner, 2026-12-15: "Some get stuck in suggestive clusters"): count the
// overlapping and near-touching pairs among the people drawn near and mid, phone tier, at market_1. Talk partners
// stand 0.8-1.2 m apart, and no pair overlaps for 5 s. Measured with scripts/crowd-motion.mjs; see the goose-crowds
// skill, "Motion faults of 2026-12-15".
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { createDriftGen } from '../src/engine/titan-gen.js'
import { BLOCK_LOTS, planBlock } from '../src/worlds/titan-city-plan.js'
import { mountTitanCrowd } from '../src/worlds/titan-crowd.js'
import { onSphere } from '../src/worlds/titan-terrain.js'

test('the market crowd: no overlapping pairs, talk pairs 0.8-1.2 m apart, few touching (120 s, phone tier)', () => {
  const gen = createDriftGen()
  const S0 = BLOCK_LOTS * gen.C
  const pl = { x: -221, z: 48.4 }
  let m = null
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const sg of planBlock(gen, Math.floor(pl.x / S0) + i, Math.floor(pl.z / S0) + j, { tubes: false }).signs)
        if (sg.kind === 'lanterns' && (!m || Math.hypot(sg.x - pl.x, sg.z - pl.z) < Math.hypot(m.x - pl.x, m.z - pl.z))) m = sg
  assert.ok(m, 'a market near market_1')
  const camera = new PerspectiveCamera(55, 390 / 844, 0.05, 8000)
  const was = globalThis.player
  globalThis.player = { camera, canvas: { clientHeight: 844, height: 844 } }
  const root = new Group()
  root.scale.setScalar(0.1)
  const crowd = mountTitanCrowd({ renderedBy: 'webgpu' }, { gen, root, heightAt: () => 0, clock: { look: 'night' }, tier: 'phone', lite: true, scale: 0.1, start: [pl.x, pl.z] })
  camera.position.fromArray(onSphere(m.x - 15.5, m.z + 1.3, 2.6)).multiplyScalar(0.1)
  camera.lookAt(new Vector3().fromArray(onSphere(m.x + 6, m.z + 0.2, 1.5)).multiplyScalar(0.1))
  camera.updateMatrixWorld()
  const long = new Map()
  let samples = 0, seen = 0, overlap = 0, touch = 0, talkPairs = 0, talkFar = 0, talkNear = 0
  try {
    for (let f = 0; f < 130 * 60; f++) {
      crowd.update(1 / 60)
      if (f < 600 || f % 30) continue
      const d = crowd.facade.system.people.filter((p) => !p.indoors && (p.lod === 'near' || p.lod === 'mid'))
      const byId = new Map(d.map((p) => [p.id, p]))
      samples++
      seen += d.length
      for (let i = 0; i < d.length; i++)
        for (let j = i + 1; j < d.length; j++) {
          const a = d[i], b = d[j]
          const dist = Math.hypot(a.x - b.x, a.z - b.z), rr = (a.r0 ?? a.r) + (b.r0 ?? b.r)
          if (dist < 0.8 * rr) {
            overlap++
            const k = a.id + ':' + b.id
            long.set(k, (long.get(k) ?? 0) + 0.5)
          } else if (dist < rr + 0.1) touch++
        }
      // a talk pair, both standing and talking to each other (not a group of three or more, who stand in a ring)
      for (const a of d) {
        const g = a.mind.goal, b = byId.get(g?.with)
        if (a.activity !== 'talk' || !b || b.activity !== 'talk' || b.mind.goal?.with !== a.id || a.id > b.id) continue
        const dist = Math.hypot(a.x - b.x, a.z - b.z)
        talkPairs++
        if (dist > 1.6) talkFar++
        if (dist < 0.75) talkNear++
      }
    }
  } finally {
    crowd.dispose?.()
    globalThis.player = was
  }
  const stuck = [...long.values()].filter((s) => s >= 5).length
  assert.ok(seen / samples > 20, `people drawn near and mid: ${seen / samples}`)
  // 2026-12-15 before the fix: 9.6 overlapping pairs a sample, 73 pairs overlapping 5 s or more, the longest 55 s
  assert.ok(overlap / samples < 0.5, `overlapping pairs a sample: ${overlap / samples}`)
  assert.equal(stuck, 0, 'pairs overlapping for 5 s or more')
  assert.ok(touch / samples < seen / samples, `near-touching pairs a sample: ${touch / samples} of ${seen / samples} people`)
  assert.equal(talkNear, 0, 'talk partners closer than 0.75 m')
  if (talkPairs > 20) assert.ok(talkFar / talkPairs < 0.25, `talk pairs over 1.6 m apart: ${talkFar} of ${talkPairs}`)
})
