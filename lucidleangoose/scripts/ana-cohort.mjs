// One shared policy. Keep body generation independent of exploration noise
// and draw the held-out pair from a separate stream.
import { random, interval } from './ana-stability.mjs'
import { modelWords, tendonBase, jointCount, linkCount, secondsPerTick } from '../src/engine/ana/anatomy-gpu.js'
import { digitBase } from '../src/engine/ana/hand-gpu.js'

export function cohort(seed,id,heldOut,level=0) {
  const r=random(seed+Math.imul(id,15485863)+(heldOut?49979687:32452867))
  const breadth=.35+.65*Math.min(1,level/8)
  // Retain one reference body. Rotate it through the fall and balance
  // lanes so no particular body shape predicts an exercise or direction.
  const anchor=id%6
  function shuffle(values){
    for(let j=values.length-1;j>0;j--){
      const k=Math.floor(r()*(j+1))
      const tmp=values[j]
      values[j]=values[k]
      values[k]=tmp
    }
    return values
  }
  const bands=shuffle([0,1,2,3,4])
  const templates=shuffle([1,2,1,2,r()<.5?1:2])
  const uneven=shuffle([true,false,true,false,r()<.5])
  return Array.from({length:6},(_,i)=>{
    if(i===anchor)return {person:0,mix:0,strength:1,course:0,air:[0,0]}
    const angle=2*Math.PI*r(),wind=4*r()*breadth
    return {
      person:templates.pop(),
      mix:breadth*(.04+.11*r()),
      strength:1+breadth*.05*(2*(bands.pop()+r())/5-1),
      course:uneven.pop()?1+Math.floor(r()*1000000):0,
      air:[wind*Math.cos(angle),wind*Math.sin(angle)]
    }
  })
}

// Corresponding coefficients in d3/gpu_anatomy.rs. Never interpolate
// topology, link IDs, flags, axes, rotations or controller state. Reject
// unknown layout changes even if both buffers still have the same size.
function continuous(i,a){
  if(i<168)return i<4
  if(i<1152)return [3,4,5].includes((i-168)%12)
  if(i<tendonBase)return (i-1152)%32===3
  if(i<tendonBase+78*48){
    const k=(i-tendonBase)%48,course=a[i-k+7]
    if(k<32)return [2,3,4,6].includes(k)||k>=9&&k%3===0
    if(course===-3)return k<=38 // thumb saddle
    if(course===-2)return k<=40 // shoulder girdle
    if(course===-1)return k<=34
    return k<47&&k%3===1 // mix coefficients
  }
  if(i===7813||i===digitBase)return true
  if(i>=7920&&i<8412)return [0,1,3].includes((i-7920)%6)
  if(i>=8412&&i<8412+jointCount)return true // passive material coefficients
  if(i>=8700&&i<9000)return (i-8700)%5===4
  if(i>=9000&&i<10000)return (i-9000)%10<7
  if(i>=10000&&i<10000+6*768)return (i-10000)%6===3
  const link=modelWords-24*linkCount
  if(i<link)return false
  const k=(i-link)%24
  return k<=10&&k!==3
}

export function interpolate(a,b,mix){
  if(!(mix>=0&&mix<=.15)||a.length!==modelWords||b.length!==modelWords)
    throw RangeError('Invalid body interpolation')
  const data=a.slice()
  for(let i=0;i<data.length;i++){
    if(a[i]===b[i])continue
    if(!continuous(i,a))throw Error('Changed anatomy layout at '+i)
    data[i]+=mix*(b[i]-a[i])
  }
  // The solver uses Hof units. Derive the clock from length and convert
  // relaxation times back from the physical interpolation.
  data[2]=Math.sqrt(data[0])
  data[3]=((1-mix)*a[3]*a[2]+mix*b[3]*b[2])/data[2]
  if(!data.every(Number.isFinite))throw Error('Invalid physical parameters')
  return data
}

function constants(w){
  const ptr=w.gpu_model()
  return new Float32Array(w.memory.buffer,ptr,w.gpu_model_words()).slice()
}

export function bodies(module){
  const presets=new Map()
  function standing(person,strength){
    const w=new WebAssembly.Instance(module,{}).exports
    w.ana_who(person)
    w.ana_body(2)
    if(!w.gpu_stand(strength,0,0))throw Error('Invalid standing body')
    return w
  }
  return function create(spec){
    const runtime=standing(0,spec.strength)
    if(spec.course)runtime.trail_start(spec.course)
    const model=constants(runtime)
    if(!presets.has(spec.person))presets.set(spec.person,spec.person?constants(standing(spec.person,1)):model)
    const physical=spec.mix?interpolate(model,presets.get(spec.person),spec.mix):model
    const ptr=runtime.gpu_mailbox()
    const terrain=new Float32Array(runtime.memory.buffer,ptr+20,100).slice()
    return {runtime,condition:{spec,physical,terrain}}
  }
}

// Apply the same chest drag law as Holosuite for a 24-tick interval. Add the shove before calling
// ana_push, whose mailbox can hold just one external impulse at a time.
// The seed runtime uses Ana's units. Normalize for the actual GPU body.
export function loadBody({runtime,condition:{spec,physical}},push=[0,0]){
  const air=spec.air, scale=physical[1]*physical[2]
  const drag=interval*secondsPerTick(physical[0])*.5*1.225*.68*Math.hypot(...air)
  runtime.ana_push((push[0]+air[0]*drag)/scale,(push[1]+air[1]*drag)/scale)
}
