// A throw uses the same arm, grip and contact solver as the plate.
// +Z runs along the quay. The bot moves on a fixed lane independently
// of Crumb. Only their overlap on descent can score a delivery.
import { createApeReach } from './crumb-ape-reach.js'
import { createPointGrip } from '../engine/characters/point-grip.js'
import { createLoadGroup, createSegmentLoad } from '../engine/characters/segment-load.js'
import { createHandleGrip } from '../engine/characters/handle-grip.js'
import { createBarHand } from '../engine/characters/bar-hand.js'
import { createBarContact } from '../engine/characters/bar-contact.js'
import { boxSupport } from '../engine/characters/box-support.js'
import { testWeightField } from './test-weight.js'
import { minJerk } from '../engine/characters/whole-body.js'
import { landingOnPad } from '../engine/characters/landing-pad.js'
import { deliveryRack, railFeed } from './delivery-rack.js'

export const delivery = Object.freeze({
  hz:72, mass:2.5, rounds:5, lane:-.33, middle:3.54, travel:1.12,
  deck:.25, halfWidth:.39, halfDepth:.46, stroke:12, open:15, flight:.563, handle:.174
})
const cfg=delivery, dt=1/cfg.hz
const pickup=[-.43,.56,.73], oldAim=[-.43,1.1,1.24], high=[-.282,1.064,1.25]

const parts=testWeightField(cfg.handle).root.children
const support=boxSupport(parts.map(box=>({
  center:box.transform.translate,half:box.params.size
})))
// The mass is uniformly distributed in the case. Treat the handle as
// light but include its shape in contact when it turns upside down.
const inertia=[.08**2+.076**2,.115**2+.076**2,.115**2+.08**2].map(v=>cfg.mass*v/3)
// The feed presents the bar along the empty hand. Tilt the case forward
// over the palm for an underhand toss. A hanging load hits the forearm.
const rack=-19*Math.PI/180
function rackPose(tilt){
  const a=tilt*Math.PI/360,b=rack/2
  return [Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)*Math.sin(b),Math.cos(a)*Math.cos(b)]
}

// Start 18 cm above and behind the bar, 46 degrees from the dorsal
// axis of the settled wrist. Move the target and preserve the feedback
// correction already accumulated by the reach controller.
const approach=[.037618,.110515,-.137009]
const capture=.002, closure=.25
const resistRoll={stiffness:34,damping:1.2,maxTorque:5.5}
const lift=[-.035,.15,-.045]
export function createDelivery({spin=true,aimHigh=spin?high:oldAim,tilt=-135,moving=false,carry:carrying=moving,
  fromRack=carrying, torsion=resistRoll, warmStart=true}={}) {
  if(moving&&!carrying)throw RangeError('Moving pickup needs a carry')
  const feed=moving?railFeed():null
  if(fromRack&&!spin)throw RangeError('The rack needs a rigid handle')
  if(carrying&&!fromRack)throw RangeError('Carrying needs a pickup')
  const point=pickup.slice()
  const ape = createApeReach({hz:cfg.hz, side:-1, point, aim:{wrist:.55,track:true,support:'both'}})
  const {sim,wb,name}=ape
  const flight=spin?cfg.flight:.876
  // Lower the load over 41 control ticks before using the original
  // 15-tick swing. The hand takes this time even on a badly timed shot.
  const wind=carrying?41:0
  const arm=wb.goals.reach[name]
  function moveTarget(fraction,offset=approach,along=0){
    for(let k=0;k<3;k++){
      const next=pickup[k]+offset[k]*fraction+(k===2?along:0)
      arm.point[k]+=next-point[k]
      point[k]=next
    }
  }
  if(fromRack)moveTarget(1,approach,feed?feed.z:0)
  for(let i=0;i<3*cfg.hz;i++) ape.tick()
  let parcel, load, oldRadius
  const effort={effort:{}}, aim=[0,0,0], before=[0,0,0]
  const bot=[cfg.lane,cfg.deck,cfg.middle-cfg.travel]
  const oldBot=bot.slice()
  let angle=0, elapsed=0, duration=4.5, tick=0, start=-1, arrival=null
  const results=[]
  let inputTime=0,reachedAt=0,closingAt=null,liftAt=null,originZ,offsetZ
  const state={ape,bot,results,fromRack,carrying,feed,rounds:fromRack?1:cfg.rounds,
    phase:fromRack?'rack':'ready',tick:0,score:0,shot:0,elapsed:0,angle:0,
    // Cup the index around the strut, with room for the little finger
    // to follow the translating sleeve without brushing it.
    hand:createBarHand(ape.grip,sim.limb(name).side,cfg.open*dt,moving?[.62,.68,.74,.8]:undefined),
    get timeLeft(){return feed?feed.centre-closure-feed.time:Infinity},
    get handTime(){return start<0?0:Math.max(0,elapsed-inputTime)},
    get rackTime(){return liftAt===null?state.handTime:elapsed-liftAt},
    get atRack(){return state.grasp!==undefined||state.phase==='lift'},
    get grasp(){
      if(!fromRack||parcel.state!=='ready')return
      return closingAt===null?0:minJerk(Math.min(1,(elapsed-closingAt)/closure))
    },
    parcel:null,launch:null,arrival:null,lead:0,cue:false,fire,step}

  function pickupLoad(){
    if(spin){
      parcel=createHandleGrip({mass:cfg.mass,target:pickup,height:cfg.handle,inertia,support,orientation:rackPose(tilt),
        captureSpeed:moving ? .025 : undefined,
        capture:fromRack?capture:undefined,torsion:carrying?torsion:undefined})
      const sites=[-1,1].map(sign=>{
        const offset=ape.grip.offset.slice()
        offset[0]+=sign*parcel.span*sim.limb(name).side
        return {...ape.grip,offset}
      })
      if(carrying)for(const sign of [1,-1]){
        const offset=ape.grip.offset.slice()
        offset[2]+=sign*parts[3].params.size[1]
        sites.push({...ape.grip,offset})
      }
      const pair=createLoadGroup(sim,sites,parcel.step)
      pair.sample()
      if(fromRack)parcel.measure(pair.pads)
      else parcel.close(pair.pads)
      sim.solve.loads=[pair]
      load=createSegmentLoad(sim,ape.grip)
    }else{
      parcel=createPointGrip({mass:cfg.mass,target:pickup})
      load=createSegmentLoad(sim,ape.grip,parcel.step)
      sim.solve.loads=[load]
      parcel.close(ape.pad)
    }
    state.parcel=parcel
    if(fromRack)return
    brace()
  }
  function brace(){
    arm.time=.44
    arm.damping=1+100*cfg.mass/sim.body.trunk.mass
  }
  function carry(){
    load.counterWeight(cfg.mass*9.81,effort.effort)
    ape.tick(effort)
  }
  pickupLoad()
  if(fromRack){
    state.rack=deliveryRack(parcel.position,rack)
    if(feed){
      originZ=parcel.position[2]
      parcel.position[2]+=feed.z
    }
    state.touch=createBarContact(state.hand,parts[3])
    feel()
  }
  function feel(){
    // The spring step samples before integration. Compare the new hand
    // and bar at the same instant, including while the rack supports it.
    const group=sim.solve.loads[0]
    group.sample()
    parcel.measure(group.pads)
    state.hand.pose(sim,parcel,state.handTime,state.grasp)
    state.touch.sample(parcel)
  }
  if(!fromRack&&parcel.state!=='held') throw Error('Hand outside pickup range')
  // The rack supports the tilted load until input. Only the original
  // hanging test weight needs to settle below the hand.
  if(!spin)for(let i=0;i<36;i++)carry()
  // The signal predicts the bot's offset at a typical arrival. Use a
  // little less than the full deck to allow for variation in the arm.
  // It cannot change either trajectory or judge a landing.
  function signal(){
    if(state.phase==='reach'){
      state.cue=parcel.canClose&&state.timeLeft>=0
      return
    }
    state.lead=-cfg.travel*Math.cos(angle+2*Math.PI*((cfg.open+wind)*dt+flight)/duration)
    state.cue=state.phase==='ready' && Math.abs(state.lead)<cfg.halfDepth-.105
  }
  signal()
  function fire(){
    if(state.phase==='rack'){
      reachedAt=tick
      state.phase='reach'
      return true
    }
    if(state.phase==='reach'){
      closingAt=elapsed
      state.phase=state.cue?'grasp':'miss'
      state.cue=false
      return true
    }
    if(state.phase!=='ready'||parcel.state!=='held') return false
    start=tick+wind
    inputTime=elapsed+wind*dt
    state.shot++
    state.phase=wind?'draw':'swing'
    state.cue=false
    state.arrival=arrival=null
    state.launch=null
    if(!wind)for(let k=0;k<3;k++)aim[k]=arm.point[k]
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
    if(feed){
      // Only the fixture prescribes motion up to confirmation. The
      // solver inherits this pose and velocity on its next substep.
      feed.move(feed.time+h)
      if(parcel.state==='ready'){
        parcel.position[2]=originZ+feed.z
        parcel.velocity[2]=feed.speed
      }
    }
    if(arrival?.hit){
      parcel.position[2]=bot[2]+arrival.z
      return
    }
    if(state.phase!=='air') return
    const pos=parcel.position
    if(!arrival){
      const contact=landingOnPad(before,pos,parcel.radius,oldBot,bot,cfg.halfWidth,cfg.halfDepth,oldRadius)
      if(contact){
        const time=elapsed-h*(1-contact.fraction)
        arrival={...contact,time,flight:time-state.launch.time}
        if(contact.hit){
          // A one-way cargo deck. Absorb the impact without changing
          // the approach. Preserve the actual landing offset on the bot.
          if(spin)parcel.stop()
          else{
            parcel.state='landed'
            parcel.velocity.fill(0)
          }
          pos[0]=bot[0]+contact.x
          pos[1]=cfg.deck+parcel.radius
          pos[2]=bot[2]+contact.z
        }
      }
    }
    oldRadius=parcel.radius
    for(let k=0;k<3;k++)before[k]=pos[k]
  }
  sim.solve.onContactStep=contact
  function step(){
    if(state.phase==='done'||state.phase==='miss')return
    if(state.phase==='reach'||feed&&state.phase==='grasp'){
      // Faster integral correction during pursuit only. The usual
      // hold gain returns when both pads take the moving load.
      if(feed)arm.gain=4.85
      const u=minJerk(Math.min(1,(tick-reachedAt+1)/50))
      moveTarget(1-u,approach,feed?feed.z:0)
    }
    if(state.phase==='lift'){
      const u=minJerk(Math.min(1,(state.rackTime+dt)/.64))
      moveTarget(u,lift,feed?(1-u)*offsetZ:0)
    }
    const frame=start<0 ? -1 : tick-start
    if(state.phase==='draw'){
      if(frame<0){
        moveTarget(1-minJerk((wind+frame+1)/wind),lift)
      }else{
        state.phase='swing'
        for(let k=0;k<3;k++)aim[k]=arm.point[k]
      }
    }
    if(state.phase==='swing'&&frame===cfg.open){
      const p=parcel
      state.launch={time:elapsed,position:p.position.slice(),velocity:p.velocity.slice(),gap:p.gap}
      if(spin)Object.assign(state.launch,{rotation:p.rotation.slice(),rate:p.rate.slice(),momentum:p.angularMomentum.slice()})
      if(spin)state.hand.release(sim,p,state.handTime)
      p.open()
      oldRadius=p.radius
      for(let k=0;k<3;k++)before[k]=p.position[k]
      state.phase='air'
    }
    if(frame>=0 && frame<76){
      const swing=frame<23 ? Math.min(1,(frame+1)/cfg.stroke) : 1-minJerk((frame-23)/52)
      const q=frame<23?swing*swing*(3-2*swing):swing
      for(let k=0;k<3;k++)arm.point[k]=aim[k]+(aimHigh[k]-aim[k])*q
      arm.time=frame<23 ? .34 : .5
      arm.damping=1
    }
    // A supported parcel can wait on the fixture. A lifted parcel
    // and the muscles carrying it keep evolving until the throw.
    if(carrying&&state.phase==='swing')parcel.squeeze=1-minJerk(Math.min(1,(frame+1)/5))
    if((state.phase==='ready'&&!carrying)||state.phase==='rack')moveBot(dt)
    else if(parcel.state==='held'){
      // Only the indefinite hold needs a persistent ground reaction.
      if(carrying)sim.solve.warmStart=warmStart&&state.phase==='ready'
      carry()
    }
    else ape.tick()
    if(carrying&&parcel.state==='slipped')state.phase='miss'
    if(fromRack&&(state.phase==='reach'||state.phase==='grasp'||state.phase==='swing'||state.phase==='air'||
      carrying&&parcel.state==='held'))feel()
    if(state.phase==='lift'&&state.rackTime>=1)state.phase='ready'
    if(state.phase==='grasp'&&elapsed-closingAt>=closure-1e-10){
      if(parcel.canClose&&state.touch.secure){
        parcel.close(sim.solve.loads[0].pads)
        if(feed){
          arm.gain=undefined
          offsetZ=point[2]-pickup[2]
        }
        brace()
        if(carrying)liftAt=elapsed
        state.phase=carrying?'lift':'ready'
      }else state.phase='miss'
    }
    if(state.phase==='reach'&&state.timeLeft<0)state.phase='miss'
    if(state.phase==='air' && parcel.state==='landed'){
      state.arrival=arrival??{hit:false,time:elapsed,flight:elapsed-state.launch.time}
      if(state.arrival.hit)state.score++
      results.push(state.arrival)
      state.phase='return'
    }
    if(state.phase==='return' && frame>=144){
      if(state.shot===state.rounds)state.phase='done'
      else if((!spin||frame>=167)&&ape.error()<=.025){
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
