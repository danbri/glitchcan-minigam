// node scripts/phase-plates.mjs > docs/studies/05-figures/phase.json
// Keep only what the vector illustration can use. A pose is in world mm.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BIPED } from '../src/engine/characters/biped.js'
import { FEATURE, personSignals } from '../src/engine/characters/person-field.js'
import { phasePair } from './phase-study.mjs'

const takes=[
  [90,99,1,1,'appear'],
  [72,57,1,1,'appear'],
  [60,165,-1,-1,'approach'],
  [72,75,1,1,'appear'],
  [60,41,-1,-1,'appear',1],
]
const mm=x=>Math.round(x*1000)
const traces=JSON.parse(readFileSync(new URL('../docs/people-body/phase-ticks.json',import.meta.url)))
function sample(p,player,feet) {
  const {body,sim}=p.nearBody
  const pads=['hindL','hindR'].map((key,i)=>{
    const foot=sim.limb(key)
    const load=foot.force[1]/(body.trunk.mass*9.81)
    if(!foot.contact || load<.02) return null
    const s=feet?.[i]
    // Before the turn we have a force reading but no travel history.
    return [s?mm(s.x):null,s?mm(s.z):null,foot.soleIdx,+load.toFixed(3),s?.step==null?null:+(s.step*1000).toFixed(1)]
  })
  const frame={root:[mm(p.x),mm(p.z)],yaw:+p.heading.toFixed(5),player:player?[mm(player.x),mm(player.z)]:null,
    world:Array.from(p.world,mm),pads}
  if(p.carry){
    const field={}
    personSignals(field,p.world,p.body,{look:{...p.dress,features:p.dress.features|FEATURE.Box},
      heading:p.heading,yaw:p.headYaw,phase:p.phase,palette:p.palette,carry:p.carry})
    frame.box=[...field.boxAt,...field.boxSize].map(mm)
  }
  return frame
}
const clips=takes.map(([hz,seed,sign,direction,entry,carry=0])=>{
  const file=sign===1?'phase-positive':'phase-negative'
  const study=JSON.parse(readFileSync(new URL('../docs/people-body/'+file+'.json',import.meta.url)))
  const first=3*hz-1
  const tapes=[[],[]]
  let body
  const pair=phasePair(hz,seed,carry,direction,sign,{
    capture:(offset,name)=>entry===name?(f,p,player,feet)=>{
      const tape=tapes[offset*2]
      assert.equal(first+tape.length,f)
      tape.push(sample(p,player,feet))
    }:undefined,
    before(offset,p){
      body={height:mm(p.body.H),head:mm(p.body.headR),shoulder:mm(p.body.shoulderW),
        hip:mm(p.body.hipW),girth:BIPED.girth,hand:BIPED.lengths.hand}
      tapes[offset*2].push(sample(p,null,null))
    }
  })
  const row=pair[entry==='appear'?1:0]
  assert.deepEqual(row,study.rows.find(r=>r[0]===hz&&r[1]===seed&&r[2]===carry&&r[3]===direction&&r[4]===entry))
  const peak=tapes.map((tape,i)=>{
    assert.equal(tape.length,3*hz+1)
    const f=row[5+i][6], pads=tape[f-first].pads
    assert.equal(Math.max(...pads.map(s=>s?.[4]??0)),row[5+i][5])
    return f
  })
  for(const [i,a] of tapes[0].entries()) assert.deepEqual(a.player,tapes[1][i].player)
  const trace=traces.find(r=>r.hz===hz&&r.seed===seed&&r.carry===carry&&r.direction===direction&&
    r.entry===entry&&Math.sign(r.side)===sign)
  const contact=[trace.original,trace.half].map((t,i)=>{
    assert.equal(t.frame,peak[i])
    assert.equal(t.travelMm,row[5+i][5])
    return {side:t.side,ageMs:t.ageMs}
  })
  return {hz,seed,sign,direction,entry,first,body,peak,contact,tapes}
})
console.log(JSON.stringify(clips))
