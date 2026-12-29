import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readHeadSdf} from '../src/engine/characters/skin-shell.js'
import {SWING} from '../src/engine/characters/swing.js'
import {thighModes} from '../scripts/layers/thigh-modes.mjs'
import baked from '../src/engine/ana/thigh-modes.json' with { type: 'json' }

test('both shear modes reproduce the installed SDF volume and passive tissue settings', async () => {
  const data=readFileSync(new URL('../public/characters/ana-tissue.bin',import.meta.url))
  const file=await readHeadSdf(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))
  const live=thighModes(file)
  assert.deepEqual(live.map(m=>m.bone),['femur','femur/1'])
  for(const [i,mode] of live.entries()){
    assert.equal(mode.nodes,baked[i].nodes)
    assert.ok(mode.nodes>0 && mode.fraction>0 && mode.fraction<1)
    assert.ok(mode.omega2>0 && mode.damping>0)
    assert.equal(mode.damping,SWING.a+SWING.b*mode.omega2)
    for(const key of ['fraction','omega2','damping']){
      assert.ok(Math.abs(mode[key]/baked[i][key]-1)<1e-9,'Rebake with node scripts/layers/thigh-modes.mjs --write')
    }
  }
})
