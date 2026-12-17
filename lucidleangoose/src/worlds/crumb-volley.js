// South Dock. One training ball launched from the moving bot. The
// player starts a stroke. Only the moving hand can send the ball back.
import { createApeReach } from './crumb-ape-reach.js'
import { createBarHand } from '../engine/characters/bar-hand.js'
import { createBallStrike, nearestTaper } from '../engine/characters/ball-strike.js'
import { landingOnPad } from '../engine/characters/landing-pad.js'
import { delivery as cfg } from './crumb-delivery.js'
import { minJerk } from '../engine/characters/whole-body.js'

export const volley=Object.freeze({mass:.34,radius:.1,stroke:27,green:32,last:39,replay:35})
const home=[-.43,.56,.60],high=[-.38,.97,1.12]

export function createVolley(){
  const ape=createApeReach({hz:cfg.hz,side:-1,point:home,aim:{wrist:.55,track:true,support:'both'}})
  const {sim,name}=ape
  for(let i=0;i<3*cfg.hz;i++)ape.tick()
  const arm=ape.wb.goals.reach[name],aim=arm.point.slice()
  const hand=createBarHand(ape.grip,sim.limb(name).side)
  const bot=[cfg.lane,cfg.deck,cfg.middle-cfg.travel],oldBot=bot.slice()
  const {mass,radius,stroke,green,last}=volley
  const position=[-.444,cfg.deck+radius,bot[2]],before=position.slice()
  const ball={mass,radius,position,inertia:2*mass*radius**2/3,state:'ready',
    rotation:[0,0,0,1],rate:[0,0,0],velocity:[0,0,0]}
  const strike=createBallStrike(sim,ape.grip,hand,ball,{damping:.152})
  sim.solve.loads=[strike]
  sim.solve.onContactStep=contact
  let tick=0,elapsed=0,landed=0,arrival=null
  const game={ape,hand,handTime:0,parcel:ball,bot,strike,volley:true,step,fire,sampleBall,
    tick,elapsed,phase:'ready',cue:false,shot:0,rounds:1,score:0,results:[],arrival:null,
    swung:-1,first:null,last:null,peak:0,spin:0,axis:[0,1,0],amount:0,
    get canSwing(){return game.phase==='air'&&game.swung<0&&tick<56}}

  function fire(){
    if(game.phase==='ready'){
      game.shot++
      game.phase=ball.state='air'
      // Launch velocity. At 720 Hz the free arc passes through
      // (−.444, .8, .93) after 56 control ticks. No in-flight pursuit.
      const t=56/cfg.hz
      ball.velocity[1]=(.8-position[1])/t+4.905*(t+1/720)
      ball.velocity[2]=(.93-position[2])/t
      return true
    }
    if(!game.canSwing)return false
    game.swung=tick
    game.cue=false
    return true
  }

  function contact(h){
    elapsed+=h
    oldBot[2]=bot[2]
    bot[2]=cfg.middle-cfg.travel*Math.cos(2*Math.PI*elapsed/4.5)
    if(ball.state!=='air'){
      if(arrival.hit)position[2]=bot[2]+arrival.z
      return
    }
    if(strike.normalN>0){
      game.first??=elapsed-h
      game.last=elapsed
      game.peak=Math.max(game.peak,strike.normalN)
      game.spin=Math.hypot(...ball.rate)
    }
    if(!arrival){
      const crossing=landingOnPad(before,position,radius,oldBot,bot,cfg.halfWidth,cfg.halfDepth)
      if(crossing){
        arrival={...crossing,time:elapsed-h*(1-crossing.fraction)}
        if(arrival.hit){
          position[0]=bot[0]+arrival.x
          position[1]=cfg.deck+radius
          position[2]=bot[2]+arrival.z
        }
      }
    }
    // Score once at the deck crossing. A miss continues down to
    // the quay or water. The receiving surfaces absorb the ball.
    const water=position[0]<-1.18
    const floor=water?-.23:radius
    if(arrival&&(arrival.hit||position[1]<=floor)){
      if(!arrival.hit)position[1]=floor
      arrival.water=!arrival.hit&&water
      ball.velocity.fill(0)
      ball.rate.fill(0)
      ball.state='landed'
      landed=elapsed
    }
    for(let k=0;k<3;k++)before[k]=position[k]
  }

  // The pressure centre is halfway through the overlap. Show half
  // the compression on the ball, sampled at the actual display pose.
  function sampleBall(){
    hand.pose(sim,null,0,1)
    game.amount=Math.max(0,(radius-nearestTaper(position,hand.links,game.axis))/(2*radius))
  }
  function step(){
    if(game.phase==='ready'||game.phase==='done')return
    if(game.swung>=0){
      const t=tick-game.swung+1
      const u=Math.min(1,t/stroke)
      const lift=t<=stroke?u*u*(3-2*u):1-minJerk(Math.min(1,(t-stroke)/58))
      for(let i=0;i<3;i++)arm.point[i]=aim[i]+lift*(high[i]-aim[i])
      arm.time=t<=stroke ? .34 : .5
      arm.damping=1
    }
    ape.tick()
    sampleBall()
    game.tick=++tick
    game.elapsed=elapsed
    game.cue=game.canSwing&&tick>=green&&tick<=last
    if(game.phase==='air'&&ball.state==='landed'){
      game.phase='return'
      game.arrival=arrival
      game.results.push(arrival)
      game.score=Number(arrival.hit)
    }
    if(game.phase==='return'&&elapsed-landed>.52)game.phase='done'
  }
  return game
}
