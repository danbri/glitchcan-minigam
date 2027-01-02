import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bodies} from '../scripts/ana-cohort.mjs'
import {soleReader,linkOffset} from '../scripts/ana-sole.mjs'

const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const {physical,terrain}=create({person:0,mix:0,strength:1,course:0,air:[0,0]}).condition
const reader=soleReader({physical,terrain})
function report(){
  const r=new Float32Array(4096)
  for(const id of [12,15])r.set([0,.082,0,1,0,0,0,1,0,0,0,1],linkOffset(id))
  return r
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)

test('front capsules protrude 3 mm below the corner plane, read only',()=>{
  const r=report(),copy=r.slice(),p=reader.lowest(r)
  assert.equal(p.right.key,114)
  assert.equal(p.left.key,116)
  near(p.right.gap,-.003)
  near(p.left.y,-.003)
  near(p.left.x,.12)
  assert.deepEqual(copy,r)
  assert.throws(()=>reader.lowest(r.slice(0,32)))
})
test('toe up selects the heel, yaw leaves clearance unchanged',()=>{
  const r=report(),c=Math.cos(.2),s=Math.sin(.2)
  r.set([c,-s,0,s,c,0,0,0,1],linkOffset(12)+3)
  r.set([0,0,1,0,1,0,-1,0,0],linkOffset(15)+3)
  const p=reader.lowest(r)
  assert.equal(p.right.key,1)
  near(p.right.gap,.082-.055*s-.082*c)
  near(p.left.z,-.12)
  near(p.left.gap,-.003)
})
test('slope normal and length scaling match the solver convention',()=>{
  const m=physical.slice()
  m[0]=1.25
  const g=terrain.map((_,i)=>i*.08)
  const slope=soleReader({physical:m,terrain:g})
  const p=slope.lowest(report())
  near(p.left.gap,-.08*1.25/Math.hypot(1,.5))
  assert.throws(()=>slope.fromTape({},{}),/uneven/)
  assert.throws(()=>reader.fromTape({tick:2},{tick:0}),/consecutive/)
})

import {sensors} from '../src/engine/ana/ctrnn-gpu.js'
import {motion} from '../scripts/ana-foot-analysis.mjs'

test('ordinary tape reconstructs a standing chain and rejects clipped angles',()=>{
  const x=new Float32Array(sensors.length)
  const before={tick:0,x},s={tick:1,x:x.slice(),seconds:1/240,physics:{hip:1}}
  s.x[sensors.indexOf('Pelvis gravity Y')]=-Math.expm1(-s.seconds/.0125)*-1
  const sole=reader.fromTape(s,before)
  for(const [side,id] of [['right',12],['left',15]]){
    let y=1
    for(let i=id;i>0;i=physical[16384+24*i+3])y+=physical[16384+24*i+1]
    near(sole[side].gap,y-.085)
  }
  s.x[sensors.indexOf('J20 Angle')]=1
  assert.throws(()=>reader.fromTape(s,before),/clipped/)
})
test('a planted yaw pivot contributes no material slide',()=>{
  const a=report(),b=report(),c=Math.cos(.15),s=Math.sin(.15)
  b.set([.1*(1-c),.082,.1*s,c,0,s,0,1,0,-s,0,c],linkOffset(12))
  const d=motion(a,b,12,[.1,0,0])
  near(d.slide,0)
  near(d.roll,0)
  near(d.yaw,.1*s)
  near(d.err,0)
})
