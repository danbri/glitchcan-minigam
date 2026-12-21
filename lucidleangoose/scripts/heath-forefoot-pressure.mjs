// Measured foot support intervals, independent of the controller's phase.
// Input comes from TRACE in heath-footfall --toe, in its three-actor order.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {bodyHz} from '../src/engine/characters/avbd-body.js'

const actors=[ana,mira2,streetCast.find(p=>p.id==='eli')]
const traces=JSON.parse(readFileSync(process.argv[2]))
assert.equal(actors.length,traces.length)
console.log('person,stances,mean_duration_s,stance_percent,heel_percent,ball_percent,tip_percent,mean_bend_deg')
for(const [i,a] of traces.entries()){
  const {id,kg}=actors[i]
  const steps=[]
  for(const side of [0,1]){
    let start=-1
    const loaded=r=>r.load[side]>.05*kg*9.81
    for(let j=1;j<a.length;j++){
      if(loaded(a[j])&&!loaded(a[j-1]))start=j
      if(loaded(a[j])||start<0)continue
      // Ignore brief taps. Exclude intervals crossing either trace edge.
      if(j-start>=bodyHz*.25)steps.push({side,start,length:j-start})
      start=-1
    }
  }
  const mean=sum=>sum/steps.length
  const seconds=mean(steps.reduce((total,s)=>total+s.length,0))/bodyHz
  assert.ok(steps.length>=16)
  for(let t=0;t<=100;t+=10){
    let bend=0
    const fractions=[0,0,0]
    for(const {side,start,length} of steps){
      const r=a[start+Math.round((length-1)*t/100)]
      const pads=[2*side,4+side,2*side+1].map(k=>r.pads[k])
      const total=pads.reduce((a,b)=>a+b,0)
      assert.ok(Math.abs(total-r.load[side])<.001)
      for(const [k,v] of pads.entries())fractions[k]+=100*v/total
      bend+=180/Math.PI*r.bend[side]
    }
    console.log([id,steps.length,seconds.toFixed(3),t,...[...fractions,bend].map(x=>mean(x).toFixed(2))].join(','))
  }
}
