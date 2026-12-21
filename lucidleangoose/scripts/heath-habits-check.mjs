import {loadingTrace} from './heath-loading-trace.mjs'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {habit,fitStaff} from './heath-habits.mjs'
import {walkingOrder} from './heath-ensemble.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import assert from 'node:assert/strict'

const people=streetCast.map(p=>p.id==='nell'?mira2:p.id==='robin'?ana:fitStaff(p))
const rows=people.map((p,i)=>({...stanceProfile(p),...walkingOrder(p,i,true,true).command,...habit(p).command,habit:habit(p).profile}))
const result=await loadingTrace(rows,1200,{inspect:true})
console.log('person,movement,kg,rise_mm,arm_scale,cap_N,seed,min_rate,max_rate,loss_tick,steps,x_m')
for(const [i,a] of result.entries()){
  const p=people[i],r=rows[i],end=a.at(-1),ticks=a.slice(1).map(s=>s.tempo*r.paceScale)
  const lo=Math.min(...ticks),hi=Math.max(...ticks)
  assert.ok(a.every(s=>!s.lost)&&end.count>0,p.id+' failed level walk')
  assert.ok(lo>.7&&hi<1.3&&hi-lo>.001)
  console.log([p.id,habit(p).description,p.kg,p.shape[0],p.shape[1],r.ankleLimits[0],r.habit[0],lo,hi,a.findIndex(s=>s.lost),end.count,end.cx].map(x=>typeof x==='number'?+x.toFixed(5):x).join(','))
}
