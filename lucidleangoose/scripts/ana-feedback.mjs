// Offline weight experiment. No call from the live controller. Every number
// produced here is a normal trainable coefficient in the direct policy.
import {cells,features,sensors,goalCell,muscleLayout as L,checkedMuscles} from '../src/engine/ana/ctrnn-gpu.js'
import {stanceTrace,stanceWindow,evaluateMotion} from './ana-recovery.mjs'
import {interval} from './ana-stability.mjs'

// Low activity and small efferent weights in the intact 980 opening.
// Retain all intent cells, and all 150 motor time constants and feedback loops.
export const afferents=[
  [60,'pitch',1],
  [67,'vx',3],
  [45,'Head gravity X',1.2],
  [66,'Head angular velocity Z',1],
  [27,'rightKnee',2],
  [90,'leftKnee',2],
  [13,'forward',2,.50],
  [53,'side',3],
  [41,'vz',4],
  [43,'J0 Rate',1.2],
]
const row=m=>L.rowStart+m*L.rowWidth
const rec=c=>features*cells+c*cells

// Positive coefficients favor the first member of a muscle pair.
// Each parameter is the magnitude on the principal muscle, in pre-clamp units.
const pools={
  back:[[31,1],[30,-.7],[32,-.25],[33,-.25]],
  neck:[[34,1],[35,-.7]],
  foot:[[27,1],[24,-.45],[25,-.45],[26,-.35]],
  thigh:[[21,.5],[22,.5],[23,.5],[18,-.55],[19,-.55],[20,-.55]],
  hip:[[14,1],[13,-.75]],
  lateral:[[15,1],[16,-.5]],
  invert:[[28,1],[29,-.7]],
}
export const routes={
  spine:['pitch','back'], damping:['J0 Rate','back'],
  gaze:['Head gravity X','neck'], nod:['Head angular velocity Z','neck'],
  brake:['vx','foot'], support:['forward','foot'],
  knee:['knee','thigh'], pelvis:['vx','hip'], bend:['pitch','hip'],
  counter:['vx','back'], sway:['vz','lateral'], lean:['side','lateral'],
  roll:['vz','invert'],shift:['side','invert'],level:['bias','lateral'],
  plantar:['bias','foot'], trunk:['bias','back'], flex:['bias','thigh'],
  seat:['bias','hip'], throat:['bias','neck'],
}
export function wire(source,gains){
  const w=checkedMuscles(source)
  const cellsByName=new Map()
  for(const [c,name,gain,bias=0] of afferents){
    const k=sensors.indexOf(name)
    if(k<0||c>=goalCell||cellsByName.has(name))throw Error('Invalid sensory route')
    cellsByName.set(name,c)
    w.fill(0,c*features,(c+1)*features)
    w[c*features+k]=gain
    w[L.tau-cells+c]=bias
    w[L.tau+c]=.021
    w.fill(0,L.cueStart+c*L.cues,L.cueStart+(c+1)*L.cues)
    w.fill(0,rec(c),rec(c)+cells)
    for(let i=0;i<cells;i++)w[rec(i)+c]=0
    w[rec(c)+c]=.08
    for(let m=0;m<L.motors;m++)w[row(m)+c]=0
  }
  for(const [key,value] of Object.entries(gains)){
    if(!Object.hasOwn(routes,key)||!Number.isFinite(value)||Math.abs(value)>.6)throw Error('Invalid gain '+key)
    const [input,pool]=routes[key]
    for(const side of [0,1]){
      const sensor=input==='knee'?(side?'leftKnee':'rightKnee'):input
      const slot=input==='bias'?cells:cellsByName.get(sensor)
      if(slot===undefined)throw Error('Missing sensor '+sensor)
      const sign=(pool==='lateral'||pool==='invert')&&side?-1:1
      for(const [id,g] of pools[pool])w[row(36*side+id)+slot]+=sign*g*value
    }
  }
  const actor={kind:source.kind,weights:Array.from(w)}
  checkedMuscles(actor)
  return actor
}

export function describe(path){
  const blocks=path.length/interval
  const {report:r}=evaluateMotion(path,'balance')
  const opening=stanceWindow(path,3),trial=stanceWindow(path,blocks)
  const best=stanceTrace(path).best
  const end=path.at(-1).physics
  return {early:opening.quality,quality:trial.quality,opening:opening.terms,stance:trial.terms,
    held:r.longest.stand,standing:r.standing,grounded:r.groundedAt,
    head:r.peakHead,digits:r.peakDigits,variation:r.commandVariation,effort:r.activationIntegral,
    tail:trial.tail,exit:best?.failed,up:end.up,vx:end.vx,vz:end.vz,speed:end.speed,
    headPitch:end.headPitch,spin:end.spin,offset:end.offset,duration:(path.length-1)*path[0].seconds}
}
