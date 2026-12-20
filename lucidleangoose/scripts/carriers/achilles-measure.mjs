// node --no-warnings scripts/carriers/achilles-measure.mjs > docs/people-body/achilles.json
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { tricepsSurae } from '../../src/engine/characters/triceps-surae.js'
import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'

const cast=JSON.parse(readFileSync(new URL('../../docs/studies/05-figures/walk/cast.json',import.meta.url)))
const r=x=>+x.toFixed(4)
const peak=(sample,value,frame,side)=>value>sample.value?{value:r(value),frame,side}:sample
const fixed=[]
for(const shared of [false,true]){
  const motor={arm:-.019,fmax:7000,radius:.024,a:.48}
  const leg=tricepsSurae(.42,motor,{shared})
  for(const degrees of [0,45]){
    for(let i=0;i<600;i++)leg.step(1/600,degrees*Math.PI/180,.05)
    const s=leg.snapshot()
    fixed.push({shared,kneeDegrees:degrees,branchN:s.branches.map(b=>r(b.tension)),extensionMm:s.branches.map(b=>r(1000*b.extension))})
  }
}

const rows=[]
// Compare the new paths with the previous envelope on the same ankle.
// Neither drives the skeleton. A loaded foot can legitimately have a
// quiet calf, so separate frames where the controller still asks for pull.
const quiet={thresholdNm:20,allAbove:0,aggregateSlack:0,separateSlack:0,sharedSlack:0,
  bothSeparateAndAggregateSlack:0,separateSlackSoleusShort:0,separateSlackSoleusShortening:0}
let maxResidual=0,guard=0,negative=0,minArm=Infinity,maxArm=-Infinity
for(const profile of cast)for(const speed of [.90,1.15,1.40]){
  const take=achilles=>trial(profile,{free:true,kg:0,speed,record:true,compliance:1.35,contractileFraction:1,achilles})
  const a=take('independent'), b=take('shared')
  assert.deepEqual(a.report,b.report)
  const {first,last}=loopWindow(a.series)
  let momentErr=0,momentErrB=0,peakTransfer={value:0},miss={value:0},peakSum={value:0},loaded=0,slack=0,slackAbove20=0
  for(let frame=first;frame<=last;frame++){
    const f=a.series[frame],g=b.series[frame]
    assert.deepEqual(f.joints,g.joints)
    assert.equal(f.left,g.left)
    assert.equal(f.right,g.right)
    for(let k=0;k<2;k++){
      const p=f.calves[k],q=g.calves[k],side=k?'right':'left'
      minArm=Math.min(minArm,p.ankleArm)
      maxArm=Math.max(maxArm,p.ankleArm)
      maxResidual=Math.max(maxResidual,Math.abs(q.residual))
      const diff=Math.abs(p.total-q.total)
      peakSum=peak(peakSum,diff,frame,side)
      peakTransfer=peak(peakTransfer,Math.abs(p.branches[0].tension-q.branches[0].tension),frame,side)
      if(f[side]>=80){
        loaded++
        const aggregate=f.fibres[k]
        assert.equal(aggregate.activation,p.branches[0].activation)
        if(p.motorMoment>quiet.thresholdNm){
          quiet.allAbove++
          if(!aggregate.tension)quiet.aggregateSlack++
          if(!q.total)quiet.sharedSlack++
          if(!p.total){
            quiet.separateSlack++
            if(!aggregate.tension)quiet.bothSeparateAndAggregateSlack++
            const soleus=p.branches[0], neutral=a.calves[k].branches[0]
            if(soleus.length<neutral.restLength+neutral.tendonRestLength)quiet.separateSlackSoleusShort++
            if(soleus.rate<0)quiet.separateSlackSoleusShortening++
          }
        }
        if(!p.total){
          slack++
          if(p.motorMoment>quiet.thresholdNm)slackAbove20++
        }
        const error=Math.abs(p.motorMoment-p.ankleMoment)
        miss=peak(miss,error,frame,side)
        momentErr+=error
        momentErrB+=Math.abs(q.motorMoment-q.ankleMoment)
      }
      for(const u of [a,b]){
        const s=u.series[frame].calves[k]
        s.branches.forEach((v,j)=>{
          if(v.kneeArm<0)negative++
          const ratio=v.belly/u.calves[k].branches[j].restLength
          if(ratio<=.55+1e-9||ratio>=1.45-1e-9)guard++
          assert.ok(v.tension>=0&&v.scale>0&&v.extension>=0)
        })
      }
    }
  }
  rows.push({name:profile.name,speed,frames:last-first+1,loaded,slack,slackAbove20,peakSoleusChangeN:peakTransfer,
    peakSumChangeN:peakSum,loadedMeanAbsNm:r(momentErr/loaded),sharedMeanAbsNm:r(momentErrB/loaded),worstIndependentNm:miss})
}
console.log(JSON.stringify({hz:72,loadThresholdN:80,fixed,ankleArmMm:[r(minArm*1000),r(maxArm*1000)],
  maxResidual,guard,negative,quiet,rows},null,2))
