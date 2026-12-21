import test from 'node:test'
import assert from 'node:assert/strict'
import {effortSettings} from '../scripts/heath-effort-controls.mjs'
import {individualPace,walkingOrder} from '../scripts/heath-ensemble.mjs'
import {tempoProfile,tempoCommand} from '../scripts/heath-tempo.mjs'
import {ana,mira2,streetCast,soloCast} from '../scripts/heath-presets.mjs'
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

test('quick and varying gait requests retain braking, arm choice and the selected ankle limits',()=>{
  const effort=settings('capture=2&leg=L&calfN=1400').command
  for(const person of soloCast){
    assert.ok(tempoProfile(person).habit.every(Number.isFinite))
    const fast=tempoCommand(person,'quick',false,effort)
    const changing=tempoCommand(person,'vary',false,effort)
    assert.equal(fast.stepLength,.32)
    assert.equal(fast.paceScale,1.65)
    assert.equal(fast.armSwing,person.swing)
    assert.equal(fast.adaptReach,true)
    assert.deepEqual(fast.ankleLimits,[3400,3400,1400,3400])
    assert.deepEqual(changing,{...fast,surge:true})
    assert.equal(tempoCommand(person,'vary',true,effort).stepLength,0)
    assert.equal(tempoCommand(person,'walk',false,effort).stepLength,.25)
    assert.equal(tempoCommand(person,'quick',false,settings('rate=130').command).paceScale,1.7)
  }
})
