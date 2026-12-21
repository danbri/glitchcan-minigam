// Single-step residual of the lateral momentum equation. The first
// shoulder push is long over. The only external lateral impulse now
// is the integral of the eight ground forces over one solver tick.
import assert from 'node:assert/strict'
import {streetCast,mira2} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'

const trials=[streetCast.find(p=>p.id==='eli'),mira2].map((p,i)=>
  trial(p,15,1,{softLanding:true,settle:true,clearance:true,replant:true,
    bank:{start:.165,width:.05,rise:i?.036:.030}}))
const all=await recoveryTrace(trials,1.25,{audit:true})
for(const [i,t] of trials.entries()){
  const ref=all[i],start=ref.findIndex(r=>r.retried)
  const land=ref.findIndex((r,k)=>k>start&&r.samples===1)
  assert.ok(start>1&&land>start&&land+10<ref.length)
  let previousRms=Infinity
  for(let j=0;j<3;j++){
    const variant=all[i+trials.length*j]
    let sum=0,peak=0,worst=0,air=0,airTicks=0
    for(let k=start;k<=land+10;k++){
      const r=variant[k],prev=ref[k-1]
      const e=t.massKg*(r.v-prev.v)-r.shear/120
      sum+=e*e
      if(Math.abs(e)>peak){peak=Math.abs(e);worst=k}
      if(r.r+r.l===0){air=Math.max(air,Math.abs(e));airTicks++}
    }
    const rms=Math.sqrt(sum/(land+11-start))
    // These are regression bounds for the two recorded impacts.
    // Contact switches can make individual ticks non-monotonic.
    assert.ok(airTicks>=10&&rms<previousRms,'compare the same flight on '+t.name)
    assert.ok(peak<[1,.2,.025][j]&&rms<[.16,.04,.006][j], 'lateral impulse on '+t.name)
    previousRms=rms
    console.log(t.name,16<<j,{start,land,rms,peak,worst,air,airTicks})
  }
}
