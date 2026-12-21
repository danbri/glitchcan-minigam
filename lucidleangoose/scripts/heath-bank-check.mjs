import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
const config=(mm,start=.165,width=.05)=>({softLanding:true,bank:{start,width,rise:mm*.001}})
const trials=[ana,mira2].flatMap(p=>[0,-5,-10,-15,-20,-25,-30,5,10,15,20,25,30].map(mm=>trial(p,15,1,config(mm))))
const all=await recoveryTrace(trials)
for(const [i,rows] of all.entries()){
 const t=trials[i],s=rows.at(-1),max=f=>Math.max(...rows.map(f))
 const flight=rows.findIndex(r=>r.l+r.r===0)
 const land=rows.findIndex(r=>r.samples===1)
 console.log(i,t.name,...[t.bank.rise*1000,flight,land,s.mode,s.peak,s.rebound*1000,s.z*1000,s.r,s.l,s.v*1000,max(r=>r.depth)*1e6,max(r=>r.slip)*1e6,-max(r=>-r.gap)*1000,max(r=>r.onSlope),s.rz*1000,s.lz*1000].map(Math.round))
}
