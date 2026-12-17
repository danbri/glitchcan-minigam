// node --no-warnings scripts/ape-feed.mjs > docs/studies/05-figures/ape-feed.json
import assert from 'node:assert/strict'
import { createDelivery, delivery } from '../src/worlds/crumb-delivery.js'

const round=n=>Math.round(n*10000)/10000
const mm=x=>round(1000*x)
function until(g,n){
  for(let i=g.tick;i<n;i++)g.step()
  assert.equal(g.tick,n)
}

const demo=createDelivery({moving:true})
demo.fire()
const green=[]
for(let i=0;i<200&&demo.phase==='reach';i++){
  if(demo.cue)green.push(i)
  demo.step()
}
assert.equal(demo.phase,'miss')
assert.equal(demo.parcel.state,'ready')
assert.equal(green.length,52)
assert.equal(green[0],85)
assert.equal(green.at(-1),136)

function run(grip,delay=0,throwDelay=0){
  const g=createDelivery({moving:true})
  const {ape,parcel,feed}=g
  const solve=ape.sim.solve,contact=solve.onContactStep
  let pads=4,limited=0,peakN=0,peakNm=0,steps=0
  solve.onContactStep=h=>{
    contact(h)
    if(parcel.state!=='held')return
    steps++
    pads=Math.min(pads,ape.sim.limbs.filter(ape.loaded).length)
    if(parcel.limited)limited++
    peakN=Math.max(peakN,parcel.forceN)
    peakNm=Math.max(peakNm,parcel.coupleNm)
  }
  until(g,delay)
  assert.equal(feed.time,0)
  g.fire()
  until(g,delay+grip)
  assert.ok(g.cue)
  const start=feed.z
  g.fire()
  until(g,delay+grip+18)
  assert.equal(g.phase,'lift')
  assert.equal(parcel.state,'held')
  assert.equal(parcel.velocity[2],feed.speed)
  assert.equal(g.touch.count,5)
  assert.equal(mm(feed.z-start),15)
  const take=[grip,g.tick-delay,mm(feed.z),mm(parcel.velocity[2]),mm(parcel.gap),mm(parcel.relativeSpeed)]
  let toss=null,digits=5
  for(let i=0;i<800&&!g.arrival;i++){
    if(g.phase==='ready'&&g.cue&&throwDelay--===0){
      toss=g.tick-delay
      g.fire()
    }
    g.step()
    if(['lift','ready','draw'].includes(g.phase))digits=Math.min(digits,g.touch.count)
  }
  assert.ok(steps>0&&pads>=3&&digits===5)
  assert.equal(limited,0)
  assert.ok(g.arrival?.hit)
  return [...take,steps,pads,digits,limited,round(peakN),round(peakNm),toss,g.tick-delay,mm(g.arrival.x),mm(g.arrival.z)]
}
const sweep=green.map(grip=>run(grip))
const delayed=[]
for(const grip of [green[0],green.at(-1)])for(const wait of [0,115,148,307]){
  for(const lag of [0,33])delayed.push([wait,lag,...run(grip,wait,lag)])
}
const miss=createDelivery({moving:true})
miss.fire()
until(miss,green[0])
miss.fire()
until(miss,226)
assert.equal(miss.phase,'ready')
assert.ok(!miss.cue&&miss.fire())
for(let i=0;i<130&&!miss.arrival;i++)miss.step()
assert.equal(miss.arrival.hit,false)

const columns=['grip','lift','railMm','incomingMmS','gapMm','relativeMmS','heldSteps','minSupports',
  'minDigits','limitedSteps','peakN','peakCoupleNm','throw','landing','alongXmm','alongZmm']
console.log(JSON.stringify({
  title:'On the move',massKg:delivery.mass,controlHz:delivery.hz,contactHz:720,
  notes:[
    'Ticks from Reach. The moving fixture carries the case until lift. Rail offset is relative to the end of the pickup zone.',
    'Each row takes one green Grip time and throws at the first signal. Gap and relative speed are the worse of two anchors at transfer.',
    'Held steps sample forces, limits and loaded ground contacts at 720 Hz. Digit count samples lift through draw at 72 Hz.',
    'Delayed rows wait before Reach, then skip the indicated number of green Throw ticks across any number of passes. Landing offsets are from the moving deck centre.'
  ],
  timeoutTick:demo.tick,offCue:{throw:226,hit:miss.arrival.hit},columns,sweep,
  delayedColumns:['wait','skip',...columns],delayed
},null,2))
