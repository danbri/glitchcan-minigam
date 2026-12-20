// One calf seen at close range. The solved knee and ankle supply the
// boundaries. The estimated tensions here never feed the joint motor.
import { muscleBelly } from './muscle-belly.js'

const { sin, cos, hypot, abs, sqrt } = Math

// Fractions of total maximum isometric force in Rajagopal2016.osim.
// These only distribute the actor's capacity. See docs/people-body/achilles.md.
const capacities = [6194.84262295, 3115.51475410, 1575.05901639]
const sum = capacities.reduce((a,b)=>a+b)
export const calfNames = ['soleus','medial','lateral']
const fields = [
  // lateral, superior and posterior offsets of origin, then width at guide
  [0, .81, .057, 0],
  [-.048, .064, .068, -.035],
  [.047, .047, .060, .038],
]

// Coordinates in shin lengths about the ankle. x outwards, y up the
// tibia, z anterior. The terminal guide keeps a positive ankle lever
// as the heel rolls up. Do not use the world-clamped toe for heel pitch.
export function calfGeometry(shin, knee, ankle) {
  const g = { heel:[0,0,0], guide:[0,.235*shin,-.105*shin], distal:0, ankleArm:0,
    lines:fields.map(([x,,,width],i)=>({
      origin:[x*shin,0,0],
      wrap:i===0 ? [0,.67*shin,-.065*shin] : [width*shin,.87*shin,-.106*shin],
      length:0,kneeArm:0,
    })) }
  pose(g,shin,knee,ankle)
  return g
}

function distance(a,b) {
  return hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
}

function pose(g,shin,knee,ankle) {
  const c=cos(knee), s=sin(knee), ca=cos(ankle), sa=sin(ankle)
  const {heel,guide}=g
  heel[1]=shin*(-.052*ca-.122*sa)
  heel[2]=shin*(.052*sa-.122*ca)
  g.distal=distance(heel,guide)
  // d(length)/d(dorsiflexion), using d(heel)/d(angle)=(0,z,-y)
  g.ankleArm=(guide[2]*heel[1]-guide[1]*heel[2])/g.distal
  for(let i=0;i<3;i++){
    const y=fields[i][1], z=fields[i][2]
    const path=g.lines[i], {origin,wrap}=path
    origin[1]=shin*(i===0 ? y : 1+y*c-z*s)
    origin[2]=shin*(i===0 ? -z : -y*s-z*c)
    const upper=distance(origin,wrap)
    path.length=upper+distance(wrap,guide)+g.distal
    // Positive for a flexor. Minus d(length)/d(knee flexion).
    path.kneeArm=i===0 ? 0 :
      ((wrap[1]-origin[1])*origin[2]+(wrap[2]-origin[2])*(shin-origin[1]))/upper
  }
}

// The last 14% of shin length can be a common elastic element, or three
// independent elements with the same total stiffness. Both use the same
// insertion, peak torque, activation and free length in the neutral pose.
export function tricepsSurae(shin, motor, { shared=true, fraction=1, tensionOnly=false }={}) {
  if(!(shin>0 && Number.isFinite(shin)))throw RangeError('Invalid shin length')
  const rest = calfGeometry(shin,0,0)
  const peak = abs(motor.arm)*motor.fmax/rest.ankleArm
  const free = .14*shin
  const stiffness = peak/(.06*free)
  const units = rest.lines.map((line,i)=>{
    const ratio = capacities[i]/sum
    const span = line.length-(shared?free:0)
    // Belly length is the tissue envelope, not a fascicle length.
    const L = shin * [.48,.53,.47][i]
    const source = {name:calfNames[i],fmax:ratio*peak,radius:motor.radius*sqrt(ratio*.57*.88*shin/L),
      optimal:L,lnorm:1,a:0}
    const state = muscleBelly(source,span,L/span,fraction,{tensionOnly})
    return {source,state,span,ratio,trial:{...state}}
  })
  const material = {free,stiffness,peak,shared,shin,branches:units.map(u=>u.state.material)}
  const geometry=rest
  let extension=0, total=0, residual=0

  // Every candidate reads the same incoming state. A trial must never
  // integrate the junction or the activation a second time.
  function evaluate(h,e,commit) {
    let tension=0
    for(let i=0;i<3;i++) {
      const {source,state,span,trial}=units[i]
      source.a=motor.a
      source.lnorm=1+(geometry.lines[i].length-span-(shared?free+e:0))/source.optimal
      const next=commit?state:trial
      if(!commit){
        trial.length=state.length
        trial.rate=state.rate
        trial.focus=state.focus
      }
      next.step(h)
      tension+=next.tension
    }
    return tension
  }

  function step(h,knee,ankle){
    if(h===0)return
    if(!(h>0 && h<=.1 && Number.isFinite(knee+ankle+motor.a)))throw RangeError('Invalid calf step')
    pose(geometry,shin,knee,ankle)
    if(shared) {
      // The sum of branch tensions decreases as the common spring
      // extends. At zero extension the spring is unloaded. Its tension
      // at the upper bound equals the initial sum. Solve the scalar
      // balance with a bracketed secant, including slack branches.
      let lo=0, flo=evaluate(h,0,false), hi=flo/stiffness
      extension=hi
      if(hi>0){
        let fhi=evaluate(h,hi,false)-flo
        for(let i=0;i<20 && abs(fhi)>1e-7;i++){
          extension=lo+(hi-lo)*flo/(flo-fhi)
          const f=evaluate(h,extension,false)-stiffness*extension
          if(abs(f)<1e-7)break
          if(f>0){ lo=extension; flo=f }
          else { hi=extension; fhi=f }
        }
      }
    }
    total=evaluate(h,extension,true)
    if(!shared)extension=total/stiffness
    residual=total-stiffness*extension
  }

  function snapshot(){
    return {
      heel:geometry.heel.slice(),guide:geometry.guide.slice(),ankleArm:geometry.ankleArm,
      extension,total,residual,ankleMoment:total*geometry.ankleArm,
      branches:units.map(({state,ratio},i)=>{
        const {length,rate,tension,scale,focus,activation}=state
        const line=geometry.lines[i]
        return {...line,origin:line.origin.slice(),wrap:line.wrap.slice(),belly:length,rate,tension,scale,focus,activation,
          extension:shared?extension:tension/(stiffness*ratio),kneeMoment:line.kneeArm*tension}
      }),
    }
  }
  return {step,snapshot,material}
}

export function calfPair(person, options) {
  return ['L','R'].map(side=>{
    const [,knee,ankle]=person.sim.limb('hind'+side).joints
    const motor=person.sim.muscles.find(m=>m.name==='calf'+side)
    const calf=tricepsSurae(knee.length,motor,options)
    return {
      material:calf.material,
      step(h){calf.step(h,-knee.angle,ankle.angle-ankle.rest)},
      snapshot(){
        return {...calf.snapshot(),motorMoment:abs(motor.arm)*motor.force}
      },
    }
  })
}
