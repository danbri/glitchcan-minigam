// node --no-warnings scripts/ape-pickup.mjs > docs/studies/05-figures/ape-pickup.json
// The player's three inputs are reach at rest, grip and throw at the
// first opportunity. All positions and forces come from that same run.
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const round=n=>Math.round(n*10000)/10000
const mm=n=>round(n*1000)
const g=createDelivery({fromRack:true})
const {ape,parcel,touch}=g
const frames=[],events=[]
const mark=event=>events.push({event,tick:g.tick})
const firstTouch={},lastTouch={}
let peakN=0,peakTorque=0,minPads=4,contactSteps=0,limited=0
const contact=ape.sim.solve.onContactStep
ape.sim.solve.onContactStep=h=>{
  contact(h)
  contactSteps++
  peakN=Math.max(peakN,parcel.forceN)
  peakTorque=Math.max(peakTorque,Math.hypot(...parcel.torque))
  if(parcel.limited)limited++
  minPads=Math.min(minPads,ape.sim.limbs.filter(ape.loaded).length)
}
function record(){
  for(let i=0;i<touch.names.length;i++){
    if(touch.gaps[i]>0)continue
    const name=touch.names[i]
    firstTouch[name]??=g.tick
    lastTouch[name]=g.tick
  }
  frames.push([g.tick,g.phase,mm(parcel.gap),...Array.from(touch.gaps,mm),round(parcel.forceN)])
}
mark('Reach')
record()
assert.ok(g.fire())
for(let i=0;i<720&&!g.arrival;i++){
  if(g.cue){
    mark(g.phase==='reach'?'Grip':'Throw')
    assert.ok(g.fire())
  }
  const phase=g.phase
  g.step()
  if(phase==='grasp'&&g.phase==='ready')mark('All digits secure')
  if(g.phase==='air'&&phase==='swing')mark('Released')
  if(phase!=='ready'&&phase!=='air')record()
}
assert.equal(g.score,1)
assert.equal(minPads,3)
assert.equal(limited,0)
mark('Aboard')
const trace={
  title:'Off the rack',controlHz:delivery.hz,contactHz:720,events,
  contactSteps,minPads,limited,peakN:round(peakN),peakTorqueNm:round(peakTorque),
  flightS:round(g.arrival.flight),firstTouch,lastTouch,
  notes:[
    'Control ticks from Reach. Grip and Throw use the first cue. Paused wait for the throw cue omitted from frames.',
    'The pad gap is the larger tracking error at the two load sites. Digit columns measure the nearest skin to the rubber grip. Negative values mean overlap.',
    'The last column is the sum of the two spring force magnitudes. The fixture supports the case until Throw. Forces are sampled on the last contact step of each frame.',
    'The ready pose holds while the bot moves. The first released frame follows 10 steps of free flight.'
  ],
  columns:['tick','phase','padGapMm',...touch.names.map(n=>n+'Mm'),'forceN'],frames
}
console.log(JSON.stringify(trace,null,2))
