import {plaza,capacity} from '../src/engine/characters/heath-plaza.js'
import {makeBodyAVBD,stanceProfile} from '../src/engine/characters/avbd-body.js'
import {stateFloats} from '../src/engine/characters/reflex-balance.js'
import {chestSupport} from './heath-presets.mjs'

// Anchor local sagittal planes in a clear part of both plazas. No route
// following, pose animation, leg resets or scripted reactions in this mode.
const sites=[
  [-3.5,-2.3,.87], [2.7,.4,-1.18], [-.53,3.3,.89], [1.9,-2.9,.74],
  [-2.6,.47,.74], [-1.53,-1.46,-1.2], [.53,3.3,.48], [3.71,-.42,-.26],
  [-.52,-3.5,-.17], [4.33,-2.71,-.87], [-4.79,-2.08,1.7], [2.92,-2.83,-1.3],
  [-3.3,-4.85,.82], [.79,-4.9,-.42], [4.6,-4.38,-.1], [-4.84,-4.08,.74]
]
export function stanceSites(titan){
  if(sites.length!==capacity)throw Error('Check AVBD cast size')
  const data=new Float32Array(4*plaza.size)
  data[3]=+titan
  data[4*plaza.event+3]=9
  for(const [i,[x,z,angle]] of sites.entries()){
    data.set([x,z,Math.sin(angle),Math.cos(angle)],4*(plaza.people+i))
    data.set([-1,0,0,0],4*(plaza.activity+i))
  }
  return data
}

export async function balanceGroup(device,cast,play,fail){
  const batch=await makeBodyAVBD(device,cast.map(stanceProfile))
  const drive=cast.map(p=>({depth:p.depth,support:chestSupport(p.form,'balance'),kick:0}))
  const ids=['ana','mira2'].map(id=>cast.findIndex(p=>p.id===id))
  const $=id=>document.getElementById(id)
  const canvas=$('plaza')
  canvas.dataset.solver='avbd'
  canvas.dataset.actors=String(cast.length)
  canvas.setAttribute('aria-label','Sixteen standing people. Drag to orbit or pinch to zoom.')
  $('shove').hidden=false
  const pad=device.createBuffer({size:40,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  let pending=false,next=0,epoch=0
  function impulse(i){
    const direction=Number($('pushDir').value)
    for(let j=0;j<cast.length;j++)if(i===j||i<0)drive[j].kick=direction
    play()
  }
  ids.forEach(i=>{
    const b=$(cast[i].id+'Push')
    b.onclick=()=>impulse(i)
    b.querySelector('span').textContent=cast[i].name+' · '+cast[i].kg+' kg'
  })
  $('pushAll').onclick=()=>impulse(-1)
  function step(enc,ticks,reset){
    if(!ticks&&!reset)return
    if(reset){
      epoch++
      for(const c of drive)c.kick=0
    }
    batch.advanceBatch(ticks,reset,drive,180)
    batch.upload()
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
          const text=a[5*k]?'Reset needed':heel+toe<1?'Airborne':share+'% on toes'
          $(id+'Push').querySelector('small').textContent=text
          canvas.dataset[id+'Toe']=String(share)
        })
      }catch(e){fail(e)}
      finally{pad.unmap();pending=false}
    }
  }
  return {bindings:batch.bindings,step,sample}
}
