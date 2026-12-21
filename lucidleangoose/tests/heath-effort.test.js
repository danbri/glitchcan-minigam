import test from 'node:test'
import assert from 'node:assert/strict'
import {effortSettings} from '../scripts/heath-effort-controls.mjs'
import {individualPace,walkingOrder} from '../scripts/heath-ensemble.mjs'
import {ana,mira2,streetCast} from '../scripts/heath-presets.mjs'
import {anklePeak} from '../src/engine/characters/avbd-body.js'

const settings=text=>effortSettings(new URLSearchParams(text))

test('ankle trials preserve the earlier full-strength route and isolate a selected leg',()=>{
  const ordinary=settings('')
  assert.equal(ordinary.suffix,'')
  assert.deepEqual(ordinary.command,{ankleLimits:Array(4).fill(anklePeak),paceScale:1,captureStep:false})
  const reactive=settings('capture=2')
  assert.equal(reactive.command.captureStep,true)
  assert.equal(reactive.command.adaptReach,true)
  assert.deepEqual(settings(reactive.suffix),reactive)
  assert.deepEqual(settings('capture=3'),ordinary)
  const altered=settings('leg=R&rate=85&shinN=0&calfN=1800&capture=1&speed=.5')
  assert.deepEqual(altered.command,{ankleLimits:[1800,0,3400,3400],paceScale:.85,captureStep:true})
  assert.deepEqual(settings(altered.suffix),altered)
  assert.deepEqual(settings('leg=L&shinN=1400').command.ankleLimits,[3400,3400,3400,1400])
  assert.deepEqual(settings('calfN=2550&shinN=1400').command.ankleLimits,[2550,1400,2550,1400])
  assert.deepEqual(settings('leg=X&calfN=&shinN=-50&rate=135&capture=false'),ordinary)
  assert.deepEqual(settings('calfN=3401&shinN=NaN&rate=93'),ordinary)
})

test('individual demand rates leave destinations, starts and all other walk inputs unchanged',()=>{
  assert.equal(individualPace(ana),115)
  assert.equal(individualPace(mira2),85)
  for(const [i,p] of [...streetCast,ana,mira2].entries()){
    const {delay,command}=walkingOrder(p,i,true,true,true)
    const {paceScale,captureStep,...unchanged}=command
    assert.ok(captureStep&&paceScale>=.85&&paceScale<=1.15)
    assert.deepEqual({delay,command:unchanged},walkingOrder(p,i,true,true))
  }
})
