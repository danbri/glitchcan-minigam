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
      assert.equal(t.handSample.length, 1002)
      assert.deepEqual(t.handSample.subarray(0,588),links)
      assert.equal(links.length, 588)
      assert.ok(links.every(Number.isFinite))
      const { joints, muscles } = t.handAnatomy(b => links.slice(12*b,12*b+3))
      assert.equal(joints.length, 46)
      assert.equal(muscles.length, 68)
      for (const side of [0,1]) {
        const p = side * 23
        assert.equal(fingers[side].length, 16)
        for (let j=0;j<16;j++) {
          const b = j ? (side ? 33 : 16)+j : (side ? 33 : 4)
          const m = fingers[side][j].elements
          for (let k=0;k<3;k++) assert.equal(m[12+k], links[12*b+k])
        }
        if (name === 'box' && i === 23) {
          assert.ok(joints[p+5].angle > 1.2, 'bilateral index curl')
          assert.ok(Math.abs(joints[p+1].angle) < .35, 'neutral guard wrist')
        }
        if (name === 'run' || name === 'box') {
          for (const { angle, lo, hi } of joints.slice(p+1,p+3)) {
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
