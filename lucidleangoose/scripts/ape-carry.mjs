// node --no-warnings scripts/ape-carry.mjs > docs/studies/05-figures/ape-carry.json
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const round=n=>Math.round(n*10000)/10000
function trial(options,record=false){
  const g=createDelivery({carry:true,...options})
  const {ape,parcel}=g,origin=parcel.position.slice()
  const events=[],frames=[],phases={}
  const onContact=ape.sim.solve.onContactStep
  ape.sim.solve.onContactStep=h=>{
    onContact(h)
    if(parcel.state!=='held')return
    const p=phases[g.phase]??={steps:0,limited:0,minPads:4,peakN:0,peakCoupleNm:0,maxDropMm:0}
    p.steps++
    if(parcel.limited)p.limited++
    p.minPads=Math.min(p.minPads,ape.sim.limbs.filter(ape.loaded).length)
    p.peakN=Math.max(p.peakN,round(parcel.forceN))
    p.peakCoupleNm=Math.max(p.peakCoupleNm,round(parcel.coupleNm))
    p.maxDropMm=Math.max(p.maxDropMm,round(1000*(origin[1]-parcel.position[1])))
  }
  const mark=event=>events.push({event,tick:g.tick})
  mark('Reach')
  g.fire()
  while(g.tick<720&&!g.arrival){
    if(g.cue){
      mark(g.phase==='reach'?'Grip':'Throw')
      assert.ok(g.fire())
    }
    const phase=g.phase
    g.step()
    if(g.phase!==phase)mark(g.phase)
    if(record&&g.rackTime>0&&(g.phase!==phase||g.tick%4===0||phase==='swing')){
      frames.push([g.tick,g.phase,...parcel.position.map((v,i)=>round((v-origin[i])*1000)),
        g.touch.count,round(parcel.forceN),round(parcel.coupleNm)])
    }
  }
  const {hit,flight,x,z}=g.arrival
  return {events,phases,landing:{hit,flightS:round(flight),offsetMetres:[round(x),round(z)]},
    ...(record?{frames}:{})}
}
const hold=trial({},true),free=trial({torsion:null})
assert.equal(hold.landing.hit,true)
assert.equal(free.landing.hit,false)
assert.ok(free.phases.lift.maxDropMm>200)
assert.ok(hold.phases.lift.maxDropMm<30)
for(const stage of Object.values(hold.phases)){
  assert.equal(stage.minPads,3)
  assert.equal(stage.limited,0)
}
console.log(JSON.stringify({
  title:'Hold the weight',massKg:delivery.mass,controlHz:delivery.hz,contactHz:720,
  notes:[
    'Reach at zero, Grip and Throw at the first cue. The free roll comparison removes the wrist couple. Its path can cross the arm and is rejected.',
    'Phase statistics cover held contact steps. Drop is measured from the case centre at pickup. Force sums pad magnitudes including the opposed pair.',
    'Frames sample the end of selected control ticks. The first air frame is ten contact steps after release. Offsets are relative to the case on the rack.'
  ],
  columns:['tick','phase','xMm','yMm','zMm','digitsTouching','padForceN','gripCoupleNm'],
  freeRoll:free,hold
},null,2))
