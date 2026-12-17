// A throw uses the same arm, grip and contact solver as the plate.
// +Z runs along the quay. The bot moves on a fixed lane independently
// of Crumb. Only their overlap on descent can score a delivery.
import { createApeReach } from './crumb-ape-reach.js'
import { createPointGrip } from '../engine/characters/point-grip.js'
import { createSegmentLoad } from '../engine/characters/segment-load.js'
import { minJerk } from '../engine/characters/whole-body.js'
import { landingOnPad } from '../engine/characters/landing-pad.js'

export const delivery = Object.freeze({
  hz:72, mass:2.5, rounds:5, lane:-.33, middle:3.54, travel:1.12,
  deck:.25, halfWidth:.39, halfDepth:.46, stroke:12, open:15, flight:.876
})
const cfg=delivery, dt=1/cfg.hz
const pickup=[-.43,.56,.73], high=[-.43,1.1,1.24]

export function createDelivery() {
  const ape = createApeReach({hz:cfg.hz, side:-1, point:pickup, aim:{wrist:.55,track:true,support:'both'}})
  const {sim,wb,name}=ape
  const arm=wb.goals.reach[name]
  for(let i=0;i<3*cfg.hz;i++) ape.tick()
  let parcel, load
  const effort={effort:{}}, aim=[0,0,0], before=[0,0,0]
  const bot=[cfg.lane,cfg.deck,cfg.middle-cfg.travel]
  const oldBot=bot.slice()
  let angle=0, elapsed=0, duration=4.5, tick=0, start=-1, arrival=null
  const results=[]
  const state={ape,bot,results,phase:'ready',tick:0,score:0,shot:0,elapsed:0,angle:0,
    parcel:null,launch:null,arrival:null,lead:0,cue:false,fire,step}

  function pickupLoad(){
    parcel=createPointGrip({mass:cfg.mass,target:pickup})
    load=createSegmentLoad(sim,ape.grip,parcel.step)
    sim.solve.loads=[load]
    parcel.close(ape.pad)
    state.parcel=parcel
    arm.time=.44
    arm.damping=1+100*cfg.mass/sim.body.trunk.mass
  }
  function carry(){
    load.counterWeight(cfg.mass*9.81,effort.effort)
    ape.tick(effort)
  }
  pickupLoad()
  if(parcel.state!=='held') throw Error('Hand outside pickup range')
  for(let i=0;i<36;i++) carry()
  // The signal predicts the bot's offset at a typical arrival. Use a
  // little less than the full deck to allow for variation in the arm.
  // It cannot change either trajectory or judge a landing.
  function signal(){
    state.lead=-cfg.travel*Math.cos(angle+2*Math.PI*(cfg.open*dt+cfg.flight)/duration)
    state.cue=state.phase==='ready' && Math.abs(state.lead)<cfg.halfDepth-.105
  }
  signal()
  function fire(){
    if(state.phase!=='ready'||parcel.state!=='held') return false
    start=tick
    state.shot++
    state.phase='swing'
    state.cue=false
    state.arrival=arrival=null
    state.launch=null
    for(let k=0;k<3;k++)aim[k]=arm.point[k]
    return true
  }
  function moveBot(h){
    elapsed+=h
    angle+=2*Math.PI*h/duration
    oldBot[2]=bot[2]
    bot[2]=cfg.middle-cfg.travel*Math.cos(angle)
  }
  function contact(h){
    moveBot(h)
    if(arrival?.hit){
      parcel.position[2]=bot[2]+arrival.z
      return
    }
    if(state.phase!=='air') return
    const pos=parcel.position
    if(!arrival){
      const contact=landingOnPad(before,pos,parcel.radius,oldBot,bot,cfg.halfWidth,cfg.halfDepth)
      if(contact){
        const time=elapsed-h*(1-contact.fraction)
        arrival={...contact,time,flight:time-state.launch.time}
        if(contact.hit){
          // A one-way cargo deck. Absorb the impact without changing
          // the approach. Preserve the actual landing offset on the bot.
          parcel.state='landed'
          parcel.velocity.fill(0)
          pos[0]=bot[0]+contact.x
          pos[1]=cfg.deck+parcel.radius
          pos[2]=bot[2]+contact.z
        }
      }
    }
    for(let k=0;k<3;k++)before[k]=pos[k]
  }
  sim.solve.onContactStep=contact
  function step(){
    if(state.phase==='done')return
    const frame=start<0 ? -1 : tick-start
    if(state.phase==='swing'&&frame===cfg.open){
      const p=parcel
      state.launch={time:elapsed,position:p.position.slice(),velocity:p.velocity.slice(),gap:p.gap}
      p.open()
      for(let k=0;k<3;k++)before[k]=p.position[k]
      state.phase='air'
    }
    if(frame>=0 && frame<76){
      const swing=frame<23 ? Math.min(1,(frame+1)/cfg.stroke) : 1-minJerk((frame-23)/52)
      const q=frame<23?swing*swing*(3-2*swing):swing
      for(let k=0;k<3;k++)arm.point[k]=aim[k]+(high[k]-aim[k])*q
      arm.time=frame<23 ? .34 : .5
      arm.damping=1
    }
    // A ready pose can last indefinitely. Keep its settled state intact
    // and the bot moving. Resume the same muscles and grip on input.
    if(state.phase==='ready')moveBot(dt)
    else if(parcel.state==='held')carry()
    else ape.tick()
    if(state.phase==='air' && parcel.state==='landed'){
      state.arrival=arrival??{hit:false,time:elapsed,flight:elapsed-state.launch.time}
      if(state.arrival.hit)state.score++
      results.push(state.arrival)
      state.phase='return'
    }
    if(state.phase==='return' && frame>=144){
      if(state.shot===cfg.rounds)state.phase='done'
      else if(ape.error()<=.025){
        arrival=null
        pickupLoad()
        state.phase='loading'
        duration=4.5-.32*state.shot
      }
    }
    if(state.phase==='loading' && frame>=167){
      state.phase='ready'
      start=-1
      arrival=null
    }
    state.tick=++tick
    state.elapsed=elapsed
    state.angle=angle
    signal()
  }
  return state
}
