// A standing observer. The world supplies candidate positions in metres, in
// the animal's frame (+Z ahead). Attention sets goals, never joint angles.
import { compileField } from '../engine/field-program.js'
import { createClaudioBody } from './claudio-body.js'

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))

export function lookout() {
  const memory = new Map()
  let target = null
  return (dt, stimuli) => {
    let best = 0.15, focus = null
    for (const { id, point, salience = 1 } of stimuli) {
      const [x, y, z] = point
      const range = Math.hypot(x, y, z)
      const m = memory.get(id) ?? { point, habituation: 0 }
      const change = Math.hypot(...point.map((v,i)=>v-m.point[i]))
      const motion = dt > 0 ? Math.min(1,change / dt) : 0
      const looking = id === target
      m.point = [...point]
      m.habituation = clamp(m.habituation + dt * (looking ? .38 : -.24) - .6 * change, 0, 1)
      memory.set(id,m)
      // Approximate cue visibility. No depth readback or claim of sight
      // through arbitrary occluders. Ignore far and behind-the-head cues.
      if (range > 6 || range < .04 || z < .12*range) continue
      const score = salience * (1 + 1.5*motion) * (1 - .91*m.habituation) / (.45 + range) + (looking ? .09 : 0)
      if(score>best){
        best=score
        focus={id, range, yaw:clamp(Math.atan2(x,z),-.82,.82), pitch:clamp(Math.atan2(y,Math.hypot(x,z)),-.23,.26)}
      }
    }
    target=focus?.id ?? null
    return focus ?? {id:null,range:null,yaw:0,pitch:0}
  }
}

export function claudio(){
  const body=createClaudioBody()
  const {sim}=body
  const program=compileField(body.field)
  const attend=lookout()
  let last, focus, channels={}
  const stats={}
  function pose(time, candidates) {
    // A posed animal supplies the main, mirror and light passes. Never
    // integrate three times. A long absence from the pier starts a new look.
    if(time===last) return
    const dt=last==null || time<last || time-last>1 ? 0 : time-last
    last=time
    const cues=candidates.map(({id,point,salience})=>({
      id,salience,point:point.map((v,i)=>v-sim.headFrame.origin[i]),
    }))
    focus=attend(dt,cues)
    const drive={ free:true, look:focus.yaw, pose:{neck:sim.body.head.pitch.rest+focus.pitch}, poseWeight:1 }
    const n=Math.ceil(dt*60)
    for(let i=0;i<n;i++) sim.step(dt/n,drive)
    body.channels(channels)
    program.update(channels)
    Object.assign(stats,{target:focus.id,range:focus.range,goal:focus.yaw,yaw:sim.yaw.angle,
      paws:sim.limbs.filter(l=>l.contact).length})
  }
  return {program,pose,stats,sim}
}

import { Vector3 } from 'three'
import { position } from '../../docs/studies/titan-atlas/company.js'

export const dogViews = {
  claudio: [[-930.25,4.68,20.78],[-930.81,4.477,19.996],.361],
  lookout: [[-931.33,4.74,21.85],[-930.53,4.46,19.91],.344],
}

// Tap the same wildlife list the river already draws. Use each actor's
// current transform, including the gull's perch height and the pier level.
export function pierDog(actors,deck) {
  const dog=claudio()
  const neighbours=actors.slice()
  const actor=position({
    name:'Claudio', animal:.6, program:dog.program,
    pose(t,frame) {
      const cues=neighbours.map(a=>({
        id:a.name+' '+a.code,
        point:new Vector3(0,a.name==='Fox'?.32:.12,0).applyMatrix4(a.matrix).applyMatrix4(this.inverse).toArray(),
      }))
      cues.push({id:'viewer',point:new Vector3(...frame.eye).applyMatrix4(this.inverse).toArray(),salience:.88})
      dog.pose(t,cues)
    },
  },4,-931.04,19.82,1.03)
  actor.matrix.elements[13]=deck
  actor.inverse.copy(actor.matrix).invert()
  actors.push(actor)
  return dog
}
