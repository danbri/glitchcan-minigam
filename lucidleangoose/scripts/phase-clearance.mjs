// node scripts/phase-clearance.mjs > docs/people-body/phase-clearance.json
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { parcelGaps } from './walker-response.mjs'
import { phasePair } from './phase-study.mjs'

const mm=x=>Math.round(x*100000)/100
const distance=(u,v)=>Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)
const rows=[]
for(const file of ['positive','negative']){
  const {turn,rows:trials}=JSON.parse(readFileSync(new URL('../docs/people-body/phase-'+file+'.json',import.meta.url)))
  for(const trial of trials){
    if(!(trial[6][14]<0)) continue
    const [hz,seed,carry,direction,entry]=trial
    assert.equal(entry,'appear')
    const sign=Math.sign(turn[0])
    let prev, worst, sharpMin=Infinity, resetFrame=null
    const field={}
    // Gap from the player's centre in actor space to the planned box,
    // evaluated at the final root position after both crowd passes.
    function inspect(f,p,player){
      if(p.nearBody.falls && resetFrame===null) resetFrame=f
      if(player){
        const {sharp,round}=parcelGaps(field,p,player)
        const c=Math.cos(p.heading),s=Math.sin(p.heading)
        const x=player.x-p.x,z=player.z-p.z,px=c*x-s*z,pz=s*x+c*z
        const gap=b=>distance(Math.max(b.x0-px,px-b.x1),Math.max(b.z0-pz,pz-b.z1))-player.r
        sharpMin=Math.min(sharpMin,sharp)
        if(!worst || round<worst.round) worst={f,round,sharp,previous:gap(prev),current:gap(p.parcel)}
      }
      prev={...p.parcel}
    }
    const pair=phasePair(hz,seed,carry,direction,sign,{
      capture:(off,name)=>off&&name===entry?inspect:undefined
    })
    assert.deepEqual(pair[1],trial)
    assert.equal(Math.round(sharpMin*10000)/10,trial[6][14])
    const {f,round,sharp,previous,current}=worst
    rows.push({hz,seed,side:turn[0],direction,f,roundedMm:mm(round),sharpMm:mm(sharp),
      priorPlanMm:mm(previous),newPlanMm:mm(current),resetFrame})
  }
}
console.log(JSON.stringify(rows,null,2))
