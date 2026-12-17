import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'
import { testWeightField } from '../src/worlds/test-weight.js'
import { fieldPose } from '../scripts/delivery/coat.mjs'
import { basis, clearance, gapToBox } from './helpers/delivery-geometry.js'

const doc=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/ape.json',import.meta.url)))
const handle=testWeightField(delivery.handle).root.children.filter(box=>box.transform.translate[1]>.08)

test('pickup clears the case, opposes the thumb and takes the load at 720 Hz', t=>{
  const g=createDelivery({fromRack:true})
  const {ape,parcel,hand}=g, {sim}=ape
  const {parts,update}=fieldPose(doc)
  const center=new Vector3(), q=new Quaternion(),a=new Vector3(),b=new Vector3()
  const minima={},counts={},touches={},early={},support={minPads:4,peakN:0,limit:0}
  let sample=0,maxError=0
  function record(part,id,gap){
    if(!(part in minima)||minima[part].gap>gap)minima[part]={id,phase:g.phase,sample,gap}
  }
  function inspect(){
    update(sim,g,true)
    counts[g.phase]=(counts[g.phase]||0)+1
    center.fromArray(parcel.position)
    q.fromArray(parcel.rotation)
    const axes=basis.map(axis=>axis.clone().applyQuaternion(q))
    for(const p of parts)record('case',p.id,clearance(center,axes,p).gap)
    q.invert()
    const compare=sample%10===0&&g.phase!=='air'
    const measured=compare?new Float64Array(g.touch.names.length).fill(Infinity):null
    for(const link of hand.links){
      a.fromArray(link.A).sub(center).applyQuaternion(q)
      b.fromArray(link.B).sub(center).applyQuaternion(q)
      const digit=compare?g.touch.names.findIndex(name=>link.id.startsWith(name)):-1
      for(const box of handle){
        const gap=gapToBox(a,b,link.r1,link.r2,box)
        // The player readout measures the rubber sleeve alone. Check
        // its bisection against the independent ternary search.
        if(digit!==-1&&box.params.size[0]===.056&&!/(Heel|Palm)$/.test(link.id))
          measured[digit]=Math.min(measured[digit],gap)
        if(box.transform.translate[0]!==0)record('post',link.id,gap)
        else{
          record('bar',link.id,gap)
          if(g.phase==='reach')record('entry',link.id,gap)
          if(g.phase==='grasp'&&gap<=0){
            const name=link.id.match(/^[a-z]+/)[0]
            if(!(name in early))early[name]=counts.grasp
            touches[name]=counts.grasp
          }
        }
      }
    }
    if(compare)measured.forEach((gap,i)=>{
      maxError=Math.max(maxError,Math.abs(gap-g.touch.gaps[i]))
      assert.equal(gap<=0,Boolean(g.touch.mask&(1<<i)),g.touch.names[i])
    })
    sample++
  }
  const group=sim.solve.loads[0],step=group.step
  group.step=(h,free)=>{
    assert.ok(Math.abs(h-1/720)<1e-12)
    inspect()
    step(h,free)
    support.peakN=Math.max(support.peakN,parcel.forceN)
    if(parcel.limited)support.limit++
  }
  const contact=sim.solve.onContactStep
  sim.solve.onContactStep=h=>{
    contact(h)
    support.minPads=Math.min(support.minPads,sim.limbs.filter(ape.loaded).length)
  }
  assert.ok(g.fire())
  for(let i=0;i<500&&!g.arrival;i++){
    if(g.cue)assert.ok(g.fire())
    g.step()
  }
  t.diagnostic(JSON.stringify({counts,minima,early,touches,support,maxError}))
  assert.ok(maxError<.000002)
  assert.equal(g.score,1)
  assert.equal(counts.grasp,180)
  assert.equal(support.minPads,3)
  assert.equal(support.limit,0)
  assert.ok(support.peakN>delivery.mass*9.81)
  assert.ok(minima.case.gap>0&&minima.post.gap>0)
  assert.ok(minima.entry.gap>0)
  assert.ok(early.thumb>Math.max(early.index,early.ring,early.little,early.middle))
  assert.ok(minima.bar.gap>=-.003)
  for(const digit of ['index','middle','ring','little','thumb'])assert.equal(touches[digit],counts.grasp,digit)
})
