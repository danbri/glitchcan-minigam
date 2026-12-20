// node scripts/phase-ticks.mjs > docs/people-body/phase-ticks.json
// Replay the largest later slide in both runs of every flagged pair. Watch a single
// sole point continuously. Contact velocity is relative to the moving
// ground used by anatomy.js, while displacement is measured in the street.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { phasePair } from './phase-study.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name+'.json',import.meta.url)))
const round=x=>+x.toFixed(4)
const mm=x=>+(x*1000).toFixed(2)
const speed=v=>Math.hypot(v[0],v[2])

function probe(hz,record,report) {
  const [, , , , ,travel,peak,side,point]=record
  const leg=side==='L'?0:1
  assert.equal(point,2)
  let frame,tick,age=0,prior,after,previous,first,detach,step
  const ticks=[]
  const watch=p=>{
    const {sim,body}=p.nearBody, foot=sim.limb(leg?'hindR':'hindL')
    const {onContactStep,onPadVelocity}=sim.solve
    sim.solve.onPadVelocity=(limb,before,x,y,z)=>{
      onPadVelocity?.(limb,before,x,y,z)
      if(limb!==foot)return
      if(before)prior=[x,y,z]
      else after=[x,y,z]
    }
    sim.solve.onContactStep=h=>{
      onContactStep(h)
      tick++
      const load=foot.force[1]/(body.trunk.mass*9.81)
      if(foot.contact&&foot.soleIdx===point&&load>=.02){
        assert.ok(prior&&after)
        if(!age)first={frame,tick,incoming:prior.map(round),outgoing:after.map(round)}
        if(frame===peak){
          step??={ageMs:+(age*1000).toFixed(2),first}
          ticks.push({tick,dtMs:round(h*1000),load:round(load),sliding:!!foot.sliding,
            incoming:prior.map(round),outgoing:after.map(round)})
        }
        age+=h
      } else {
        age=0
        first=null
      }
      prior=after=null
    }
    detach=()=>Object.assign(sim.solve,{onContactStep,onPadVelocity})
  }
  return (f,p,player,feet)=>{
    // Install after the first observed frame so we wrap the ordinary
    // observer for this take. Reject left-censored contacts below.
    if(f===3*hz)watch(p)
    if(f===peak-1)previous=[p.x,p.z]
    if(f===peak){
      detach()
      assert.equal(frame,peak)
      assert.equal(tick,ticks.length)
      assert.ok(first.frame>3*hz+1 && first.frame<peak)
      assert.equal(+(1000*feet[leg].step).toFixed(1),travel)
      assert.equal(feet[leg].point,point)
      const fastest=ticks.reduce((a,b)=>speed(a.incoming)>=speed(b.incoming)?a:b)
      Object.assign(report,{frame,side,travelMm:travel,...step,
        rootMm:mm(Math.hypot(p.x-previous[0],p.z-previous[1])),
        crowdCorrectionMm:mm(Math.hypot(p.x-p.ox,p.z-p.oz)),
        fastestTick:fastest.tick,incomingMps:round(speed(fastest.incoming)),
        outgoingMps:round(speed(fastest.outgoing)),ticks})
    }
    frame=f+1
    tick=0
  }
}

const reports=[]
for(const sign of [1,-1]){
  const {rows}=read('people-body/phase-'+(sign===1?'positive':'negative'))
  for(const ref of rows){
    if(Math.max(ref[5][5],ref[6][5])<=60)continue
    const [hz,seed,carry,direction,entry]=ref
    const runs=[{},{}]
    const pair=phasePair(hz,seed,carry,direction,sign,{
      capture:(offset,name)=>name===entry?probe(hz,ref[5+2*offset],runs[2*offset]):undefined
    })
    assert.deepEqual(pair[entry==='appear'?1:0],ref)
    for(const r of runs)assert.ok(r.ticks.length)
    reports.push({seed,hz,entry,direction,side:sign*.6,carry,original:runs[0],half:runs[1]})
  }
}
console.log(JSON.stringify(reports))
