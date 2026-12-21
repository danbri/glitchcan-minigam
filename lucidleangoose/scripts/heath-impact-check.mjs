import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
const trials=[ana,mira2].flatMap(p=>[
  ...[15,12,18,-15,30,3].map(k=>trial(p,k,1,{checkWork:k===15})),trial(p,15,-1,{checkWork:true})
])
for(const [i,p] of streetCast.entries())trials.push(trial(p,15,i%2?-1:1))
for(const p of [ana,mira2])trials.push(trial(p,15,1,{early:true}),trial(p,15,-1,{late:true}))

const all=await recoveryTrace([...trials,...trials.map(t=>({...t,softLanding:true}))])
let workError=0,checked=0,peakError=0,riseError=0
const landing=[],rise=[],separations=[]
const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
function verify(rows,t,label){
  const flight=rows.findIndex(r=>r.r+r.l===0)
  const end=rows.at(-1)
  if(t.impulse*t.transfer<=3){
    assert.equal(flight,-1,label+' unexpected flight')
    assert.ok(rows.every(r=>!r.samples&&!r.peak&&!r.rebound&&!r.work&&!lost(r)),label+' false landing')
    assert.equal(end.mode,t.impulse===3?0:6)
    return end
  }
  const land=rows.findIndex((r,k)=>k>flight&&r.r+r.l>0)
  assert.ok(flight>0&&land>flight&&land+60<rows.length,label+' missing flight or impact')
  // Pressure is sensed on the next step. The last extension solve
  // can already be airborne before the controller requests retraction.
  const retract=rows.findIndex((r,k)=>k>=flight&&r.mode===3)
  assert.ok(retract>=flight&&retract<=flight+1,label+' late flight detection')
  let peak=0,rebound=0,work=0
  for(const [k,r] of rows.entries()){
    assert.equal(r.samples,k<retract?0:k<land?-1:Math.min(k-land+1,60),label+' sample count at '+k)
    if(k>=land&&k<land+60){
      peak=Math.max(peak,r.r+r.l)
      rebound=Math.max(rebound,r.vy)
      if(t.checkWork)work+=Math.max(0,.044*4900*r.tension*(r.knee-rows[k-1].knee))
    }
    peakError=Math.max(peakError,Math.abs(peak-r.peak))
    riseError=Math.max(riseError,Math.abs(rebound-r.rebound))
    if(t.checkWork)workError=Math.max(workError,Math.abs(work-r.work))
  }
  if(t.checkWork)checked++
  return end
}
for(const [i,t] of trials.entries()){
  const control=all[i],rows=all[i+trials.length],label=i+' '+t.name+' '+t.impulse
  const firm=verify(control,t,label+' firm'),soft=verify(rows,t,label+' soft')
  const until=control.findIndex(r=>r.mode>=3)
  assert.ok(rows.slice(0,until<0?rows.length:until).every((r,k)=>
    Math.abs(r.z-control[k].z)<.00001&&Math.abs(r.y-control[k].y)<.00001),label+' changed before retraction')
  if(t.impulse*t.transfer<=3)continue
  if(Math.abs(t.impulse)===30){
    console.log(label,'loss tick (-1 if upright)',control.findIndex(lost),rows.findIndex(lost))
    assert.equal(rows.some(lost),control.some(lost),label+' stress changed')
    if(t.name===mira2.name)assert.ok(!rows.some(lost),label+' lost support')
    continue
  }
  for(const path of [control,rows]){
    const end=path.at(-1),weight=t.massKg*9.81
    assert.ok(path.every(r=>!lost(r)&&r.gap>.035&&r.pins<.001&&r.slip<.008&&
      Math.min(r.right,r.left)>-.001),label+' contact or stability')
    assert.ok(end.mode===6&&Math.abs(end.r+end.l-weight)<.03*weight&&
      Math.min(end.r,end.l)>.28*weight&&Math.abs(end.v)<.005,label+' failed to settle')
  }
  assert.ok(soft.peak<=firm.peak+.01&&soft.rebound<firm.rebound,label+' impact regression')
  landing.push(1-soft.peak/firm.peak)
  rise.push(1-soft.rebound/firm.rebound)
  separations.push(Math.min(...rows.map(r=>r.gap)))
  if(t.checkWork)console.log(label,[firm,soft].map(r=>[r.peak,r.rebound,r.work]))
}
const median=values=>{
  values.sort((a,b)=>a-b)
  const m=values.length>>1
  return (values[m-1]+values[m])/2
}
console.log({routine:landing.length,lower:landing.filter(x=>x>.00001).length,
  medianPeakReduction:median(landing),medianRiseReduction:median(rise),
  minGap:Math.min(...separations),peakError,riseError,workError,checked})
assert.ok(landing.length>=28&&median(landing)>.15&&median(rise)>.15)
assert.ok(checked===8&&workError<.001&&peakError<.01&&riseError<1e-6)
