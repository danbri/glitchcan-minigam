// Extra sensory routes for a feedback recipe: sideways trunk lean and pelvis yaw.
// Offline weight experiment, same rules as ana-feedback.mjs: ordinary CTRNN
// coefficients, muscle outputs only. Why: docs/people-body/proprioception/feedback-lateral.md
import {cells,features,sensors,goals,goalCell,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {wire as base,routes as old,afferents} from './ana-feedback.mjs'

// [central cell, name, [[sensor, weight], ...]]. The cells have the least
// activity and outgoing weight in recipe CMA-ES 2. Left-leg and right-leg hip
// rotation rates have opposite signs when the pelvis turns over planted feet.
export const signals=[
  [51,'tilt',[['roll',1]]],
  [49,'bendRate',[['J1 Rate',2]]],
  [33,'yaw',[['J19 Rate',-3],['J25 Rate',3]]],
  [8,'twistRate',[['J2 Rate',2]]],
]
// Installed only when a recipe has one of their gains, so stand-1 keeps its weights.
export const optional=[
  [58,'headTilt',[['Head gravity Z',2]]],
  [92,'headRoll',[['Head angular velocity X',1]]],
  // Bending speed of each knee. J20 is the right knee and J26 the left.
  [85,'kneeRateR',[['J20 Rate',2]]],
  [38,'kneeRateL',[['J26 Rate',2]]],
]
// Right-side weights. The left side gets the opposite sign.
export const pools={
  bend:[[31,.5],[32,.5],[33,.5],[30,.25]],
  twist:[[32,1],[33,-1]],
  abductor:[[15,1],[16,-.5]],
  neckSide:[[34,1],[35,1]],
  extend:[[18,.55],[19,.55],[20,.55],[21,-.5],[22,-.5],[23,-.5]],
  rotator:[[15,1],[16,.5],[23,.6]], // turns the thigh in; flexion and abduction nearly cancel
}
export const routes={
  tilt:['tilt','bend'],tiltHip:['tilt','abductor'],tiltRate:['bendRate','bend'],
  drift:['vz','bend'],offside:['side','bend'],
  yaw:['yaw','twist'],yawHip:['yaw','rotator'],twist:['twistRate','twist'],
  kneeRate:[['kneeRateR','kneeRateL'],'extend'], // each leg reads its own knee
  headTilt:['headTilt','neckSide'],headRoll:['headRoll','neckSide'],
}
// Weight transfer: the requests `left` and `right` move the target of the
// sideways balance loop. Their two central cells become plain copies of
// the request (time constant .1 s, or transferTime), and act only on the sideways position cell.
function transfer(w,side,gain,time){
  if(!(time>=.02&&time<=1)||!Number.isFinite(gain)||gain<0||gain>4)throw Error('Invalid transfer gain')
  for(const [name,sign] of [['left',1],['right',-1]]){
    const c=goalCell+goals.indexOf(name)
    w.fill(0,c*features,(c+1)*features)
    w.fill(0,rec(c),rec(c)+cells)
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
    w[L.tau-cells+c]=0;w[L.tau+c]=time
    w[rec(side)+c]=sign*gain
  }
}
const row=m=>L.rowStart+m*L.rowWidth,rec=c=>features*cells+c*cells
export function wire(source,gains){
  const first={},extra={}
  for(const [k,v] of Object.entries(gains))(Object.hasOwn(old,k)?first:extra)[k]=v
  const w=checkedMuscles(base(source,first)),slot=Object.fromEntries(afferents.map(([c,n])=>[n,c]))
  const used=optional.filter(([,n])=>Object.keys(extra).some(k=>[routes[k]?.[0]].flat().includes(n)))
  ;[...signals,...used].forEach(([c,name,inputs])=>{
    if(!(c>=0&&c<goalCell)||Object.values(slot).includes(c))throw Error('Invalid cell '+c)
    slot[name]=c
    w.fill(0,c*features,(c+1)*features)
    for(const [s,g] of inputs){const k=sensors.indexOf(s);if(k<0)throw Error('Missing sensor '+s);w[c*features+k]=g}
    w[L.tau-cells+c]=0;w[L.tau+c]=.021
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    w.fill(0,rec(c),rec(c)+cells)
    for(let j=0;j<cells;j++)w[rec(j)+c]=0
    w[rec(c)+c]=.08
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
  })
  if('transfer' in extra){
    transfer(w,slot.side,extra.transfer,extra.transferTime??.1)
    delete extra.transfer
    delete extra.transferTime
  }
  for(const [k,v] of Object.entries(extra)){
    if(!Object.hasOwn(routes,k)||!Number.isFinite(v)||Math.abs(v)>1)throw Error('Invalid gain '+k)
    const [input,pool]=routes[k]
    for(const side of [0,1])for(const [id,g] of pools[pool]){
      const each=Array.isArray(input)
      w[row(36*side+id)+slot[each?input[side]:input]]+=(side&&!each?-1:1)*g*v
    }
  }
  const actor={kind:source.kind,weights:Array.from(w)}
  checkedMuscles(actor)
  return actor
}
