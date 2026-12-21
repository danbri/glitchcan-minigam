import {applyExits} from './heath-director.mjs'
import {habit} from './heath-habits.mjs'
import {plaza,capacity} from '../src/engine/characters/heath-plaza.js'
import {makeBodyAVBD,stanceProfile} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {chestSupport,stepCommand} from './heath-presets.mjs'

// Anchor local sagittal planes in a clear part of both plazas. No route
// following, pose animation, leg resets or scripted reactions in this mode.
const sites=[
  [-3.5,-2.3,.87], [2.7,.4,-1.18], [-.53,3.3,.89], [1.9,-2.9,.74],
  [-2.6,.47,.74], [-1.53,-1.46,-1.2], [.53,3.3,.48], [3.71,-.42,-.26],
  [-.52,-3.5,-.17], [4.33,-2.71,-.87], [-4.79,-2.08,1.7], [2.92,-2.83,-1.3],
  [-3.3,-4.85,.82], [.79,-4.9,-.42], [4.6,-4.38,-.1], [-4.84,-4.08,.74]
]
// Short, independent walks on the flat paving. Profiles 2 and 6 are
// Ana and Mira2. The fixed origins stay put through the entire trial.
const lanes=[
  [-4.6,1.02,1],[3.72,-1.02,-1],[-.74,3.58,1],[-2.06,1.02,1],
  [1.35,-1.02,-1],[.54,1.02,1],[-1.86,2.69,1],[-1.31,-1.02,-1],
  [3.07,1.02,1],[-3.46,-1.02,-1],[4.4,.04,-1],[1.28,.04,-1],
  [-2.1,.04,-1],[-4.48,-2.15,1],[-1.26,-2.15,1],[1.9,-2.15,1]
]
// Spread the existing personal pace preferences into a 0.85–1.15
// command range. This changes the rate of muscle demands, never dt.
export function individualPace(person){
  return Math.min(115,Math.max(85,Math.round(100+375*(person.pace-1))))
}
export function walkingOrder(p,i,forefoot=false,stride=false,individual=false){
  const front=p.id==='ana'||p.id==='mira2'
  const delay=p.id==='ana'?0:p.id==='mira2'?84:(i*71+37)%403
  return {delay,command:{...stepCommand(p,true,false,'full',forefoot,stride),transfer:i%3===1?-1:1,
    ...(individual?{paceScale:individualPace(p)/100,captureStep:true}:{}),
    walkTo:front?2.25:1.28+((i*17)%51)*.011}}
}
export function stanceSites(titan,walk=false){
  if(sites.length!==capacity)throw Error('Check AVBD cast size')
  const data=new Float32Array(4*plaza.size)
  data[3]=+titan
  data[4*plaza.event+3]=9
  for(const [i,[x,z,angle]] of sites.entries()){
    data.set(walk?[...lanes[i],0]:[x,z,Math.sin(angle),Math.cos(angle)],4*(plaza.people+i))
    data.set([-1,0,0,0],4*(plaza.activity+i))
  }
  return data
}

export async function balanceGroup(device,cast,play,fail,walk=false,forefoot=false,loading=false,stride=false,smoothTransfer=false,heelResponse=false,tendons=false,individual=false,varied=false){
  const batch=await makeBodyAVBD(device,cast.map(p=>({...stanceProfile(p),habit:varied?habit(p).profile:undefined})),1,
    walk?{spatial:true,walking:true,forefoot,loading,longStride:stride,smoothTransfer,heelResponse,tendons,sweeps:'adaptive'}:undefined)
  const drive=cast.map(p=>({depth:p.depth,support:chestSupport(p.form,'balance'),kick:0}))
  const orders=cast.map((p,i)=>walkingOrder(p,i,forefoot,stride,individual))
  if(varied)orders.forEach(({command},i)=>Object.assign(command,habit(cast[i]).command))
  let ticksSinceStart=0
  const ids=['ana','mira2'].map(id=>cast.findIndex(p=>p.id===id))
  const $=id=>document.getElementById(id)
  const canvas=$('plaza')
  canvas.dataset.solver='avbd'
  canvas.dataset.actors=String(cast.length)
  canvas.setAttribute('aria-label','Sixteen standing people. Drag to orbit or pinch to zoom.')
  if(walk){
    if(individual||varied)canvas.dataset.pace=varied?'varied':'individual'
    canvas.dataset.walk='pushoff'
    canvas.dataset.stride=tendons?'tendon':heelResponse?'heel':smoothTransfer?'smooth':stride?'long':'short'
    canvas.dataset.loading=String(loading)
    canvas.dataset.sole=forefoot?'flexible':'rigid'
    canvas.setAttribute('aria-label','Sixteen people walking on level paving. Drag to orbit or pinch to zoom.')
    $('shove').setAttribute('aria-label','Walking balance. Apply a forward shoulder impulse.')
    $('pushDir').replaceChildren(new Option('Push 5 N·s','5'))
  }
  $('shove').hidden=false
  const pad=device.createBuffer({size:walk?56:40,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  let pending=false,next=0,epoch=0
  function impulse(i){
    const direction=Number($('pushDir').value)
    for(let j=0;j<cast.length;j++)if(i===j||i<0)drive[j].kick=direction
    play()
  }
  ids.forEach(i=>{
    const b=$(cast[i].id+'Push')
    b.onclick=()=>impulse(i)
    b.querySelector('span').textContent=cast[i].name+' · '+(varied?habit(cast[i]).description:individual?individualPace(cast[i])+'%':cast[i].kg+' kg')
  })
  $('pushAll').onclick=()=>impulse(-1)
  function step(enc,ticks,reset,exits){
    if(!ticks&&!reset)return
    if(reset){
      epoch++
      for(const c of drive)c.kick=0
    }
    if(walk){
      if(reset)ticksSinceStart=0
      for(const [i,c] of drive.entries()){
        const {delay,command}=orders[i]
        Object.assign(c,command)
        if(reset||ticksSinceStart<delay)c.stepLength=0
      }
      if(!reset)ticksSinceStart+=ticks
    }
    batch.advanceBatch(ticks,reset,drive,walk?240:180)
    batch.upload()
    if(exits&&!reset)applyExits(enc,exits,batch)
    batch.encode(enc)
    for(const c of drive)c.kick=0
  }
  // Sample only the two people in the foreground. No simulation step
  // waits on this readback. An older sample cannot overwrite a reset.
  function sample(enc,now,force){
    if(pending||(!force&&now<next))return
    pending=true;next=now+65
    const stamp=epoch
    ids.forEach((i,k)=>{
      const b=batch.bindings(i)[0]
      if(walk){
        enc.copyBufferToBuffer(batch.bodies,b.offset+44*4,pad,40+8*k,4)
        enc.copyBufferToBuffer(batch.bodies,b.offset+14*4,pad,44+8*k,4)
      }
      enc.copyBufferToBuffer(batch.bodies,b.offset+44,pad,20*k,4)
      for(let s=0;s<2;s++)enc.copyBufferToBuffer(batch.bodies,b.offset+4*(s*stateFloats+32),pad,20*k+4+8*s,8)
    })
    return async()=>{
      try{
        await pad.mapAsync(GPUMapMode.READ)
        if(epoch!==stamp)return
        const a=new Float32Array(pad.getMappedRange())
        ids.forEach((i,k)=>{
          const id=cast[i].id
          const heel=a[5*k+1]+a[5*k+3],toe=a[5*k+2]+a[5*k+4]
          const share=Math.round(100*toe/Math.max(1,heel+toe))
          if(walk){
            canvas.dataset[id+'Steps']=String(a[11+2*k])
            canvas.dataset[id+'X']=a[10+2*k].toFixed(3)
          }
          const text=a[5*k]?'Reset needed':heel+toe<1?'Airborne':share+'% on toes'
          $(id+'Push').querySelector('small').textContent=walk&&!a[5*k]?a[11+2*k]+(a[11+2*k]===1?' step · ':' steps · ')+a[10+2*k].toFixed(1)+' m':text
          canvas.dataset[id+'Toe']=String(share)
        })
      }catch(e){fail(e)}
      finally{pad.unmap();pending=false}
    }
  }
  function copyHips(enc,hips){
    for(let i=0;i<cast.length;i++){
      const b=batch.bindings(i)[0]
      enc.copyBufferToBuffer(batch.bodies,b.offset+44*4,hips,i*16,16)
      if(varied)enc.copyBufferToBuffer(batch.bodies,b.offset+8*4,hips,(cast.length+i)*16,16)
    }
  }
  return {bindings:batch.bindings,memory:batch.memory,forefoot,loading,pair:ids,step,sample,copyHips}
}
