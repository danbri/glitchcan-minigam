import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera,Vector3 } from 'three'
import { createVolley,volley } from '../src/worlds/crumb-volley.js'
import { cameraFor,frames,mark,take } from '../scripts/delivery/strike.mjs'

const data=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape-volley.json',import.meta.url)))
const rounded=n=>Math.round(n*1e5)/1e5
function run(strike=null){
  const g=createVolley()
  g.step()
  assert.equal(g.tick,0)
  assert.ok(g.fire())
  while(g.tick<200&&g.phase!=='done'){
    if(strike===g.tick){
      assert.equal(g.cue,data.hits.includes(strike))
      assert.ok(g.fire())
      assert.ok(!g.fire())
    }
    g.step()
  }
  assert.equal(g.phase,'done')
  assert.equal(g.results.length,1)
  assert.ok(!g.fire())
  return g
}

test('the deck judges actual descent across both edges of the strike window',()=>{
  assert.equal(data.trials.length,57)
  assert.deepEqual(data.hits,[32,33,34,35,36,37,38,39])
  for(const t of [20,31,...data.hits,40,50,55]){
    const g=run(t)
    assert.equal(g.score,Number(data.hits.includes(t)))
    const trial=data.trials[t+1]
    assert.equal(trial.strikeTick,t)
    assert.equal(rounded(g.peak),trial.peakNormalN)
    assert.equal(rounded(g.spin),trial.spinRadS)
    assert.deepEqual([g.arrival.x,g.arrival.z].map(v=>rounded(1000*v)),trial.offsetMm)
    assert.equal(g.arrival.water,t===20)
  }
})

test('a serve with no swing clears the hand and falls under gravity',()=>{
  const g=createVolley()
  g.fire()
  const solve=g.ape.sim.solve,contact=solve.onContactStep
  const initial=g.parcel.velocity.slice()
  let steps=0
  solve.onContactStep=h=>{
    steps++
    assert.deepEqual(g.strike.force,[0,0,0])
    assert.equal(g.strike.pitchTorque,0)
    assert.equal(g.strike.rollTorque,0)
    if(g.parcel.state==='air'){
      assert.ok(Math.abs(g.parcel.velocity[1]-initial[1]+steps*h*9.81)<1e-9)
      assert.equal(g.parcel.velocity[2],initial[2])
    }else assert.deepEqual(g.parcel.velocity,[0,0,0])
    contact(h)
  }
  while(g.tick<100&&!g.arrival)g.step()
  assert.ok(g.arrival)
  assert.equal(g.score,0)
  assert.equal(g.first,null)
  assert.equal(g.spin,0)
  assert.equal(g.peak,0)
  assert.equal(g.parcel.position[1],volley.radius)
  assert.equal(g.parcel.position[0],-.444)
  assert.ok(Math.abs(g.parcel.position[2]-.60)<.001)
})

test('the film samples one continuous volley including every contact step',()=>{
  const camera=new PerspectiveCamera(32,16/9)
  const ordinary=run(volley.replay)
  let game,prior=-1
  const steps=new Set()
  const next=take((g,i,shot)=>{
    game??=g
    assert.equal(game,g)
    assert.deepEqual(shot,mark(i))
    assert.ok(shot.step>prior)
    prior=shot.step
    steps.add(shot.step)
    cameraFor(shot)(camera,g)
    camera.updateMatrixWorld()
    const center=new Vector3().fromArray(g.parcel.position).applyAxisAngle(new Vector3(0,1,0),Math.PI/2)
    center.y+=.23
    center.project(camera)
    assert.ok(Math.abs(center.x)<1&&Math.abs(center.y)<1&&Math.abs(center.z)<1,'Frame '+i)
    if(shot.step===540)assert.ok(g.amount>.07&&g.amount<.09)
  })
  assert.equal(frames,7*24)
  while(next()<frames){}
  for(const {step} of data.replay.samples)assert.ok(steps.has(step-1))
  assert.equal(steps.size,frames)
  assert.equal(game.score,1)
  assert.deepEqual(game.arrival,ordinary.arrival)
  assert.equal(game.peak,ordinary.peak)
  assert.equal(game.spin,ordinary.spin)
})
