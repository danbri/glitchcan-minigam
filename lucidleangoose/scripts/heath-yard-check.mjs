import assert from 'node:assert/strict'
import {ana,mira2,stepCommand} from './heath-presets.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import {yard} from '../src/engine/characters/avbd-yard.js'
import {loadingTrace} from './heath-loading-trace.mjs'
const rows=[ana,mira2].map(p=>({id:p.id,...stanceProfile(p),...stepCommand(p,true,false,'full',true,true),transfer:1,captureStep:true,adaptReach:true}))
console.log('site,seed,person,g,kg,rough_mm,riser_mm,initial_feet_N,loss_tick,steps,x_m,peak_bw,max_error_Ns')
for(const [planet,seed] of [['earth',41],['earth',902],['titan',41]]){
  const site=yard(seed,planet)
  const a=await loadingTrace(rows,900,{site,inspect:true})
  for(const [i,h] of a.entries()){
    const p=rows[i],mass=p.massKg+site.kit
    const force=t=>t.legs.reduce((sum,l)=>sum+l.total,0)
    const lost=h.findIndex(t=>t.lost)
    const end=lost<0?h.at(-1):h[lost]
    const peak=f=>Math.max(...h.map(f))
    assert.ok(Math.abs(force(h[0])-mass*site.g)<2,'initial support force differs by over 2 N')
    assert.ok(peak(r=>r.residual)<.1,'contact residual above 0.1 N s')
    assert.ok(end.count>0,'no initial step')
    console.log([planet,seed,p.id,site.g,mass,site.rough*1000,site.rise*1000,force(h[0]),lost,end.count,end.cx,peak(force)/mass/site.g,peak(r=>r.residual)]
      .map(x=>typeof x==='number'?+x.toFixed(5):x).join(','))
  }
}
