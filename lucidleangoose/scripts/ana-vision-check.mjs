// Compare the two existing fruit policies with their ordinary and boosted
// colour inputs. Recreate the same bin seed and crop noise for every pair.
import assert from 'node:assert/strict'
import { who } from './garments/figure-node.mjs'
const { controller, connect } = await import('../src/engine/ana/controller.js')
for (const name of ['bin', 'pick']) {
  const skill = (await import('../src/engine/ana/' + name + '.js'))[name]
  const w = await controller()
  for (let i = 0; i < 4; ++i) {
    for (const boost of [false, true]) {
      const t = connect(w, name, await skill(who, { runtime: w }))
      if (name === 'pick') t.start(i)
      else for (let j = 0; j < i; ++j) t.actions.find(a => a.id === 'next').run()
      t.settings.find(s => s.id === 'highlight').set(boost)
      let bend = 0, fall = false, success = false, distance = 0
      let last = t.links.slice(48, 51)
      for (let k = 0; k < 300; ++k) {
        t.advance(Math.sqrt(who.len) / 30)
        const p = t.links.slice(48, 51)
        distance += who.len * Math.hypot(...p.map((v, j) => v - last[j]))
        last = p
        const { joints } = t.handAnatomy(b => t.links.slice(12*b, 12*b+3))
        bend = Math.max(bend, Math.abs(joints[1].angle * 180 / Math.PI))
        fall ||= t.fallen
        success ||= name === 'bin' ? t.lifted : t.trial.picked > 0
      }
      assert.ok(Number.isFinite(distance + bend))
      console.log(JSON.stringify({ name, case: name === 'bin' ? i + 1 : i, boost, success, fall,
        travelM: +distance.toFixed(3), wristDeg: +bend.toFixed(2), end: t.status }))
      t.close?.()
    }
  }
}
