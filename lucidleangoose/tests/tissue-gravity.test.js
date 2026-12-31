import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { skinOf } from '../src/engine/characters/soft-bind.js'
import { COUNT } from '../src/engine/characters/layer-rig.js'
import { createSwing } from '../src/engine/characters/swing.js'

test('held tilt rotates the standing preload into world space on both axes', async t => {
  const file = await readHeadSdf(readFileSync(new URL('../public/characters/ana-tissue.bin', import.meta.url)))
  const sim = createSwing(file), skin = skinOf(file)
  const trunk = skin.node.filter((id,j) => !skin.part[j] && file.a.node[3*id+1] > .95 && file.a.node[3*id+1] < 1.4)
  assert.ok(trunk.length > 50)
  const means = []
  // Rotate the entire body before reset. Nothing accelerates or stretches
  // during the hold. Local +Y now points 30 degrees toward ±X or ±Z.
  const c = Math.sqrt(.75)
  for (const [x,z] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]) {
    const M = new Float32Array(12*COUNT)
    for (let i=0; i<COUNT; i++) M.set([x?c:1,x,0,0, -x,c,-z,0, 0,z,z?c:1,0],12*i)
    sim.follow(0,M,true)
    for (let n=0; n<8; n++) sim.follow(1/60,M)
    const d = [0,1,2].map(k => 1000*trunk.reduce((sum,i) => sum+sim.way[3*i+k],0)/trunk.length)
    t.diagnostic('Up toward '+[x,z]+' · mean torso offset in mm '+d.map(v=>v.toFixed(3)))
    means.push(d)
    assert.ok(x*d[0]+z*d[2] > 0 && d[1] < 0)
    assert.ok(Math.abs(d[x?2:0]) < .001)
  }
  for (const i of [0,2]) {
    assert.ok(Math.abs(means[i][i]+means[i+1][i]) < .001)
    assert.ok(Math.abs(means[i][1]-means[i+1][1]) < .001)
  }
})
