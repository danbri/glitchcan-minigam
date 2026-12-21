// One spatial island per person. A fixed bevel under each landing
// makes the outcome depend on where the foot comes to rest.
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
const trials=[]
const mirror=new Map(),matchedControl=new Map()
function add(p,mm,side,options={}){
  trials.push(trial(p,15,side,{softLanding:true,bank:{start:.165,width:.05,rise:mm*.001},...options}))
}
const varied=process.argv.includes('--holds')
if(varied){
  for(const p of [ana,mira2])for(const side of [1,-1])for(const mm of [-20,10,15]){
    add(p,mm,side,{early:true})
    add(p,mm,side,{late:true})
  }
}else{
  for(const p of [ana,mira2]){
    const right=new Map()
    for(const side of [1,-1]){
      let paired
      for(const mm of [0,-20,10,15]){
        if(side<0)mirror.set(trials.length,right.get(mm))
        else right.set(mm,trials.length)
        if(mm===-20)paired=trials.length
        add(p,mm,side)
      }
      matchedControl.set(trials.length,paired)
      add(p,-20,side,{adapt:false})
    }
    for(const mm of [-30,30])add(p,mm,1,{stress:true})
  }
  for(const [i,p] of streetCast.entries())for(const mm of [-20,10])add(p,mm,i%2?-1:1)
}
// --settle pairs the same commands with and without the new response.
// Keep the original no-height controls unchanged in either run.
const compare=process.argv.includes('--settle')
const reference=compare?await recoveryTrace(trials):null
const all=await recoveryTrace(compare?trials.map(t=>({...t,settle:t.adapt!==false})):trials)
function measure(rows,label){
  const both=rows.findIndex(r=>r.samples>0&&r.l>40&&r.r>40)
  assert.ok(both>0,label+' no double support')
  let run=0,unloaded=0
  for(const [k,r] of rows.entries()){
    if(k>both){
      run=Math.min(r.r,r.l)<1?run+1:0
      unloaded=Math.max(unloaded,run)
    }
    assert.equal(r.run,k<both?0:run+1,label+' support counter at '+k)
    assert.equal(r.longest,unloaded,label+' longest unloading at '+k)
  }
  return {both,unloaded}
}
let shorter=0,longer=0,unchanged=0,peakIncrease=0
const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
const settled=[]
let maxError=0,controls=0
for(const [i,rows] of all.entries()){
  const t=trials[i],mm=Math.round(t.bank.rise*1000),s=rows.at(-1),weight=t.massKg*9.81
  const label=[i,t.name,t.transfer,mm].join(' ')
  const max=f=>Math.max(...rows.map(f))
  const flight=rows.findIndex(r=>r.l+r.r===0)
  const land=rows.findIndex(r=>r.samples===1)
  const cross=rows.findIndex(r=>r.cross>0)
  const sensed=rows.findIndex(r=>r.level!==0)
  const fall=rows.findIndex(lost)
  const depth=max(r=>r.depth),gap=-max(r=>-r.gap),slip=max(r=>r.slip)
  const share=Math.min(s.r,s.l)/weight
  if(i<24)console.log(label,JSON.stringify({flight,cross,land,sensed,fall,
    reaction:[Math.round(s.r),Math.round(s.l)],peak:Math.round(s.peak),mm:Math.round(s.level*1000)}))
  assert.ok(flight>0&&land>flight,label+' missing hop')
  // Reconstruct the measured height filter using CPU doubles and the
  // previous frame's raw eight contact points. No bank parameter enters.
  let level=0
  for(let k=1;k<rows.length&&!lost(rows[k-1]);k++){
    const prev=rows[k-1],now=rows[k]
    if(t.adapt!==false&&now.mode>=4&&Math.min(prev.r,prev.l)>.036*weight){
      const d=prev.sensed
      level+=.24*((Math.abs(d)>.001?Math.max(-.05,Math.min(.05,d)):0)-level)
    }
    maxError=Math.max(maxError,Math.abs(now.level-level))
  }
  if(t.stress)continue
  if(t.adapt===false){
    const matched=all[matchedControl.get(i)]
    const start=matched.findIndex(r=>r.level!==0)
    assert.ok(start>land&&rows.slice(0,start).every((r,k)=>
      Math.abs(r.z-matched[k].z)<1e-5&&Math.abs(r.knee-matched[k].knee)<1e-5),label+' anticipatory response')
    assert.ok(sensed<0&&fall>land,label+' revisit no-feedback control')
    controls++
    continue
  }
  assert.ok(fall<0&&s.mode===6&&s.samples===60&&Math.abs(s.v)<.01&&
    Math.abs(s.r+s.l-weight)<.03*weight&&share>.28,label+' did not settle')
  assert.ok(rows.every(r=>r.pins<.001)&&depth<.001&&gap>.035&&slip<.008,label+' contact bounds')
  if(!mm){
    assert.ok(cross<0&&sensed<0&&rows.every(r=>r.trim===0),label+' false detection')
    continue
  }
  const high=Math.sign(mm*t.transfer)
  assert.ok(cross>=flight&&cross<land&&sensed>land,label+' sensing sequence')
  assert.ok(high*s.level>.003&&high*(s.rKnee-s.lKnee)>.1,label+' higher leg did not flex')
  if(mirror.has(i)){
    const other=all[mirror.get(i)]
    assert.ok(rows.every((r,k)=>Math.abs(r.z+other[k].z)<.002&&
      Math.abs(r.level+other[k].level)<.001),label+' mirror')
  }
  const {both,unloaded}=measure(rows,label)
  if(compare){
    const ref=reference[i],old=measure(ref,label+' baseline')
    assert.equal(both,old.both,label+' changed touchdown')
    assert.ok(rows.slice(0,both+1).every((r,k)=>Math.abs(r.z-ref[k].z)<1e-6&&
      Math.abs(r.knee-ref[k].knee)<1e-6),label+' changed before shared support')
    peakIncrease=Math.max(peakIncrease,s.peak-ref.at(-1).peak)
    if(unloaded<old.unloaded)shorter++
    else if(unloaded===old.unloaded)unchanged++
    else{longer++;console.log('Longer gap',label,old.unloaded,unloaded)}
  }
  settled.push({depth,slip,gap,share,speed:Math.abs(s.v),slope:max(r=>r.onSlope),unloaded})
}
const gaps=settled.map(r=>r.unloaded).sort((a,b)=>a-b)
console.log({recovered:settled.length,controls,maxError,onSlope:settled.filter(r=>r.slope).length,
  unloadedAgain:gaps.filter(x=>x>0).length,medianTicks:(gaps[gaps.length/2-1]+gaps[gaps.length/2])/2})
// Observed maxima at 120 Hz, not a biomechanical acceptance threshold.
// The earlier push on Mira2 produces three extra ticks of single support.
assert.ok(gaps.at(-1)<=(varied?56:53),'secondary unloading exceeded the baseline')
if(compare){
  console.log({shorter,longer,unchanged,peakIncrease})
  assert.ok(peakIncrease<.01,'rise increased landing peak')
  assert.ok(gaps.at(-1)<=12&&gaps[gaps.length/2]===0,'frequent or prolonged loss of support')
}
for(const k of Object.keys(settled[0])){
  const values=settled.map(r=>r[k])
  console.log(k,Math.min(...values),Math.max(...values))
}
assert.ok(maxError<1e-6&&settled.some(r=>r.slope))
assert.equal(controls,varied?0:4)
assert.equal(settled.length,varied?24:44)
