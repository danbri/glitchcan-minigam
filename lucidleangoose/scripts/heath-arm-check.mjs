import assert from 'node:assert/strict'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
import {ana,mira2} from './heath-presets.mjs'

const rows=[ana,mira2].flatMap(p=>[1,-1].flatMap(dir=>[5,15,-15].map(j=>trial(p,j,dir))))
const deg=180/Math.PI
console.log('person,side,outward_Ns,arm_feedback,loss_tick,phase,peak_arm_R_deg,peak_arm_L_deg,peak_arm_rate_deg_s,peak_trunk_deg,peak_feet_N,final_R_N,final_L_N')
const reference=[]
for(const armBalance of [false,true]){
  const all=await recoveryTrace(rows,3,{screen:true,armBalance})
  for(const [i,a] of all.entries()){
    const {name,transfer,impulse}=rows[i]
    const peak=f=>Math.max(...a.map(f)),last=a.at(-1)
    const speed=peak((s,j)=>j?Math.max(...['arm','leftArm'].map(key=>Math.abs(s[key]-a[j-1][key])))*120*deg:0)
    const loss=a.findIndex(s=>s.y<.99||Math.abs(s.roll)>.6||Math.abs(s.pitch)>.65)
    assert.equal(loss,-1)
    assert.equal(last.mode,Math.abs(impulse)===5?0:6)
    if(!armBalance)reference.push(speed)
    if(armBalance&&impulse*transfer===15){
      const near=transfer>0?'arm':'leftArm',far=transfer>0?'leftArm':'arm'
      assert.ok(peak(s=>s[far])>1.5*peak(s=>s[near]))
      assert.ok(speed<reference[i])
    }
    console.log([name,transfer,impulse*transfer,+armBalance,loss,
      last.mode,deg*peak(s=>s.arm),deg*peak(s=>s.leftArm),speed,deg*peak(s=>Math.abs(s.roll)),peak(s=>s.r+s.l),last.r,last.l]
      .map(x=>typeof x==='number'?+x.toFixed(3):x).join(','))
  }
}
