import test from 'node:test'
import assert from 'node:assert/strict'
import { who } from '../scripts/garments/figure-node.mjs'

for (const name of ['hands','face','bin','pick','dance','push','walk','run','box','fall']) {
  test(name + ' uses the physical wrists and fingers, including after impact', async () => {
    const drill = ['walk','run','box','fall'].includes(name)
    const task = drill ? 'push' : name
    const t = await (await import('../src/engine/ana/' + task + '.js'))[task](who, {
      walk: drill, drill: name, anatomical: true, gpu: true, articulated: false,
    })
    assert.ok(t.real)
    assert.equal(t.rest.length, 49)
    const wrists = [], thumbs = []
    for (let i = 0; i < 114; i++) {
      if (i === 24 && name === 'box') t.push(135, [1,0])
      t.advance(1/30)
      const links = t.links, fingers = t.fingers
      assert.equal(t.handSample.length, name === 'hands' ? 1002 : 1246)
      assert.deepEqual(t.handSample.subarray(0,588),links)
      assert.equal(links.length, 588)
      assert.ok(links.every(Number.isFinite))
      const { joints, muscles } = t.handAnatomy(b => links.slice(12*b,12*b+3))
      assert.equal(joints.length, name === 'hands' ? 46 : 56)
      assert.equal(muscles.length, name === 'hands' ? 68 : 78)
      for (const side of [0,1]) {
        const p = side * 23
        assert.equal(fingers[side].length, 16)
        for (let j=0;j<16;j++) {
          const b = j ? (side ? 33 : 16)+j : (side ? 33 : 4)
          const m = fingers[side][j].elements
          for (let k=0;k<3;k++) assert.equal(m[12+k], links[12*b+k])
        }
        const mid=joints.find(j=>j.name===(side ? 'Left' : 'Right')+' midcarpal flexion')
        if (name !== 'hands') assert.ok(mid)
        if (name === 'box' && i === 23) {
          assert.ok(joints[p+5].angle > 1.2, 'bilateral index curl')
          assert.ok(Math.abs(joints[p+1].angle+mid.angle) < .35, 'neutral guard wrist')
        }
        if (name === 'run' || name === 'box') {
          for (const { angle, lo, hi } of [...joints.slice(p+1,p+3),mid]) {
            assert.ok(angle >= lo-.05 && angle <= hi+.05, name + ' wrist outside stop')
          }
        }
      }
      wrists.push(joints[24].angle)
      thumbs.push(joints[42].angle)
    }
    if (name !== 'hands') for (const a of [wrists,thumbs]) {
      assert.ok(Math.max(...a) - Math.min(...a) > .001, 'left hand frozen')
    }
    if (name === 'box') assert.ok(t.fallen, 'forced fall must reach the ground')
    t.close?.()
  })
}

for (const task of ['bin', 'pick']) {
  test(task + ' always uses independent digit effort and rejects stale controllers', async () => {
    const { controller } = await import('../src/engine/ana/controller.js')
    const run = (await import('../src/engine/ana/' + task + '.js'))[task]
    const runtime = await controller()
    const stale = { ...runtime, bin_digit_channels: undefined }
    await assert.rejects(run(who, {runtime: stale}), /independent finger/)
    const t = await run(who, { runtime })
    if (task === 'pick') t.start(2)
    assert.deepEqual(t.settings.find(s => s.id === 'mode').choices.map(c => c[0]), ['0','2'])
    let points = 0, hyperextended = 0, travel = 0, lifted = false
    const wrist = t.links.slice(48,51)
    for (let i = 0; i < 100; i++) {
      t.advance(1/30)
      assert.equal(runtime.bin_digit_channels(), 20)
      lifted ||= t.lifted
      const q = t.handSample.subarray(956)
      if (q[3] < 10 && Math.min(q[7], q[11], q[15]) > 20) points++
      for (const j of [21,44]) if (q[j] < -5) hyperextended++
      travel = Math.max(travel, Math.hypot(...wrist.map((x,j) => x-t.links[48+j])))
    }
    assert.ok(travel > .45 && !t.fallen)
    assert.ok(points < 20 && hyperextended === 0, JSON.stringify({points, hyperextended}))
    if (task === 'bin') assert.ok(lifted)
    runtime.bin_mode(3)
    runtime.bin_step()
    assert.equal(runtime.bin_digit_channels(), 0)
  })
}

// A hand can hit and recoil between two 30 Hz samples. Inspect every
// mechanical tick through both a running fall and the seated push.
for (const [drill, ticks] of [['run', 912], ['rise', 2400]]) {
  test(drill + ' keeps both wrists and palm arches inside their impact envelopes', async () => {
    const { push } = await import('../src/engine/ana/push.js')
    const body = await push(who, { walk:true, drill })
    const peak = new Map()
    let lowest = Infinity
    for (let i = 1; i <= ticks; i++) {
      body.advance(Math.sqrt(who.len) / 240)
      const links = body.links
      lowest = Math.min(lowest, links[193])
      const { joints } = body.handAnatomy(b => links.slice(12*b, 12*b+3))
      for (const { name, angle, lo, hi } of joints) {
        if (!/carpal flexion|wrist to thumb side|metacarpal cupping/.test(name)) continue
        const excess = Math.max(0, lo-angle, angle-hi)
        peak.set(name, Math.max(excess, peak.get(name) ?? 0))
        // The lateral limit changes as the wrist flexes within a tick.
        const tolerance = name.includes('cupping') ? .001 : .01
        assert.ok(excess < tolerance, name + ' exceeded its stop by ' + excess + ' rad at tick ' + i)
      }
    }
    assert.equal(peak.size, 10)
    assert.ok(lowest < .15, 'the trial must actually reach the ground')
    if (drill === 'rise') {
      assert.equal(body.recovery, 4)
      assert.ok(body.links[193] > .45)
    }
    body.close?.()
  })
}
