import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readHeadSdf} from '../src/engine/characters/skin-shell.js'
import {palmPad,wristFade} from '../src/engine/ana/hand-tissue.js'
import {palmModes} from '../scripts/layers/palm-modes.mjs'
import baked from '../src/engine/ana/palm-modes.json' with {type:'json'}

test('the passive palm modes reproduce the shipped SDF hand cells', async()=>{
  const file=await readHeadSdf(readFileSync(new URL('../public/characters/ana-hand-volume.bin',import.meta.url)))
  const modes=palmModes(file)
  assert.deepEqual(modes.map(m=>m.link),[4,33])
  for(const [i,m] of modes.entries()){
    assert.ok(m.fraction>0 && m.fraction<1 && m.scale>=1)
    assert.ok(m.omega2>0 && m.damping>0)
    for(const k of ['fraction','scale','omega2','damping']){
      assert.ok(Math.abs(m[k]/baked[i][k]-1)<1e-9,'Rebake with node scripts/layers/palm-modes.mjs --write')
    }
  }
})

test('pad mode and its surface gradient taper before fingers, bone and wrist',()=>{
  assert.equal(wristFade(0),0)
  for(const p of [[0,-95,-14],[0,-35,-3],[2,-38,5]])assert.equal(palmPad(...p)[0],0)
  for(const p of [[10,-33,-9],[-17,-68,-11],[8,-45,-18]]){
    const [h,...gradient]=palmPad(...p)
    assert.ok(h>0 && h<=1)
    for(const [j,g] of gradient.entries()){
      const sample=d=>palmPad(...p.map((v,k)=>k===j?v+d:v))[0]
      assert.ok(Math.abs(g-(sample(.0001)-sample(-.0001))/.0002)<1e-9)
    }
  }
})
