// node scripts/heath-stride-profile.mjs <74 kg GAIT_TRACE.json> [<next trace> ...]
// Compare the same two swings with CMU 02_01. Use only frames before
// the first ball. The reference is never imported by the simulation.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {groundAt} from '../src/engine/characters/heath-ground.js'
import {stanceHz as hz} from '../src/engine/characters/reflex-balance.js'

const json=p=>JSON.parse(readFileSync(p,'utf8'))
const reference=json('docs/people-body/heath-walk-reference.json').completeStrides.strideProfile
const mean=a=>a.reduce((n,x)=>n+x,0)/a.length
const span=a=>Math.max(...a)-Math.min(...a)
const deg=180/Math.PI
function profile(path){
  const frames=json(path)[0].slice(0,5*hz+1).map(([s,b],tick)=>{
    assert.equal(tick,s[7])
    return {knee:(s[5]-s[28])*deg,hip:1000*(s[25]-groundAt([s[24],0])[0]),
      arm:-s[36]*deg,lead:s[0]-b[0],swing:!s[43]&&b[43]>0}
  })
  const peaks=[]
  for(let i=hz;i+13<frames.length;i++){
    if(frames[i].swing&&frames[i].knee>45&&frames.slice(i-12,i+13).every((s,j)=>j<12?s.knee<frames[i].knee:s.knee<=frames[i].knee))
      peaks.push(i)
  }
  assert.ok(peaks.length>=3,'Need two complete walks before impact')
  const marks=peaks.slice(-3)
  assert.ok(marks.slice(1).every((tick,i)=>tick-marks[i]>.8*hz&&tick-marks[i]<1.5*hz),'Check stride peaks')
  const walking=frames.slice(marks[0],marks[2])
  const sample=(key,f)=>mean(marks.slice(0,2).map((start,i)=>{
    const t=start+(marks[i+1]-start)*f
    const k=Math.floor(t)
    return frames[k][key]+(t-k)*(frames[k+1][key]-frames[k][key])
  }))
  const samples=reference.map(r=>({
    percent:r.percent,kneeDeg:sample('knee',r.percent/100),hipMm:sample('hip',r.percent/100)
  }))
  const error=(a,b)=>mean(samples.slice(0,-1).map((s,i)=>Math.abs(s[a]-reference[i][b])))
  const rightUpperArmSpanDeg=span(walking.map(s=>s.arm))
  function centre(a){
    const m=mean(a)
    return a.map(x=>x-m)
  }
  const arm=centre(walking.map(s=>s.arm))
  const leg=centre(walking.map(s=>s.lead))
  const dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0)
  return {rightKneePeaks:marks,meanAbsoluteKneeErrorDeg:error('kneeDeg','rightKneeFlexionDeg'),
    meanAbsoluteHeightErrorMm:error('hipMm','hipHeightMm'),
    rightUpperArmSpanDeg,armFootCorrelation:dot(arm,leg)/Math.sqrt(dot(arm,arm)*dot(leg,leg)),
    samples}
}
const inputs=process.argv.slice(2)
assert.ok(inputs.length)
console.log(JSON.stringify(inputs.map(profile),(_,v)=>typeof v==='number'?+v.toFixed(4):v,2))
