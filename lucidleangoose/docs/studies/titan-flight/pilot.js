import { Vector3 } from 'three'
import { flatFrame } from '../../../src/engine/flight.js'
import { flyCamera } from '../../../src/engine/flight-run.js'
import { RADIUS, safeStride } from './plan.js'
import { floor, ice } from './world.js'

const v=(...p)=>new Vector3(...p)
export const stops = {
  orbit: {eye:[0,4720000,1290000], target:[0,0,0]},
  rim: {eye:[-6,64,142],target:[0,7,0]},
  arch: {eye:[-4,5.6,46],target:[0,9,1]},
  cave: {eye:[-2.1,3.6,8],target:[1,5,-11]},
  exit: {eye:[0,4.6,-29],target:[0,3.5,-53]},
  pebbles: {eye:[-.4,floor(-.4,33)+.31,33],target:[.1,floor(0,31)+.16,31]}
}

const centre=v(0,-RADIUS,0)
function clearance(p){
  const local=p.y>-150000&&Math.max(Math.abs(p.x),Math.abs(p.z))<=177000
  return local ? p.y-floor(p.x,p.z) : p.distanceTo(centre)-RADIUS
}
export class Pilot {
  constructor(start){
    this.eye=v()
    this.target=v()
    this.object={position:this.eye}
    this.motion={token:0}
    this.clock=0
    this.jump(start)
  }
  get height(){return clearance(this.eye)}
  get normal(){return this.eye.clone().sub(centre).normalize()}
  get direction(){return this.target.clone().sub(this.eye).normalize()}
  get right(){
    const d=this.direction.cross(this.normal)
    return d.lengthSq()<1e-14?v(1,0,0):d.normalize()
  }
  frame(){
    return {eye:this.eye.toArray(),fw:this.direction.toArray(),up:this.right.cross(this.direction).toArray(),
      rt:this.right.toArray(),altitude:this.height}
  }
  jump(name){
    this.stop()
    const stop=stops[name]||stops.arch
    this.eye.fromArray(stop.eye)
    this.target.fromArray(stop.target)
  }
  turn(dx,dy){
    if(this.run){
      this.run.look(dx,dy)
      return
    }
    const d=this.direction, up=this.normal
    const angle=Math.asin(Math.min(1,Math.max(-1,d.dot(up))))
    const pitch=Math.max(-1.565,Math.min(1.565,angle+dy))
    d.applyAxisAngle(this.right,pitch-angle).applyAxisAngle(up,-dx)
    this.target.copy(this.eye).addScaledVector(d,Math.max(1,this.height*.8))
  }
  fly(forward,side,rise,dt,boost=1){
    if(!forward&&!side&&!rise)return
    this.stop()
    const move=this.direction.multiplyScalar(forward).addScaledVector(this.right,side).addScaledVector(this.normal,rise)
    const scale=Math.min(1,move.length())
    move.normalize()
    let left=scale*dt*boost*Math.min(9e6,1.35+Math.max(0,this.height)*.89)
    // Substep near the ice. A final probe also checks the rendered floor.
    for(let i=0;i<48&&left>1e-6;i++){
      const {x,y,z}=this.eye
      const wall=Math.max(Math.abs(x)-38,Math.abs(z)-29,y-31,-y-20)
      const rock=wall>1?wall:ice(x,y,z)/6
      const room=Math.min(rock, .08+(this.height-.08)*.55)
      const amount=safeStride(room,left)
      if(amount<1e-6)break
      const candidate=this.eye.clone().addScaledVector(move,amount)
      if(clearance(candidate)<.08||candidate.distanceTo(centre)>RADIUS*10)break
      this.eye.copy(candidate)
      this.target.addScaledVector(move,amount)
      left-=amount
    }
  }
  stop(){
    this.queue=[]
    this.next=null
    this.run?.stop()
    this.run=null
  }
  tour(){
    this.jump('orbit')
    this.queue=[['rim',8],['arch',5],['cave',7],['exit',7]]
    this.leg()
  }
  leg(){
    if(!this.queue.length){
      this.run=null
      this.next=null
      return
    }
    const [name,duration_s]=this.queue.shift()
    this.destination=name
    this.run=flyCamera(this,stops[name],{
      frame:{frame:flatFrame({ground:floor}),s:1},
      style:'direct',gaze:'direct',duration_s,clearance_m:.3,
      now:()=>this.clock,raf:cb=>{this.next=cb}
    })
  }
  update(dt){
    if(!this.run)return
    this.clock+=dt*1000
    this.next?.()
    if(this.motion.status==='arrived')this.leg()
  }
}
