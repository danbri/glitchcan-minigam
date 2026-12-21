import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {markers,streamer,windState} from '../src/engine/characters/vbd-wind.js'
import {windRenderer} from './heath-wind-draw.mjs'

const el=id=>document.getElementById(id)
const canvas=el('wind'),note=el('note'),method=el('method')
function fail(e){canvas.dataset.failed='true';note.hidden=false;note.textContent=e.message}
async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('This study needs WebGPU. Use a browser with GPU acceleration.')
  const device=await adapter.requestDevice()
  device.onuncapturederror=e=>fail(e.error)
  device.lost.then(()=>fail(Error('Device lost. Reload this study.')))
  const format=navigator.gpu.getPreferredCanvasFormat(),ctx=canvas.getContext('webgpu')
  ctx.configure({device,format,alphaMode:'opaque'})
  const url=new URL(location.href),params=url.searchParams
  method.value=params.get('solver')==='vbd'?'vbd':'avbd'
  const sim=await createVBD(device,streamer(),{island:true,copies:markers,iterations:5,
    avbd:method.value==='avbd'?{contacts:true}:null})
  const draw=await windRenderer(device,format,sim)
  const U=GPUBufferUsage,maxSteps=12
  const table=new Float32Array(sim.driveWords*maxSteps)
  const src=device.createBuffer({size:table.byteLength,usage:U.COPY_SRC|U.COPY_DST})
  const read=device.createBuffer({size:64*markers,usage:U.MAP_READ|U.COPY_DST})
  let yaw=params.get('view')==='side'?-1.09:-.33
  let depth,drag=null,dirty=true,paused=false,queued=0,last=0,owed=0,ticks=0,generation=0
  let next=windState(),air=0,tip=0,observing=false,nextRead=0,changed=false
  let speed=[0,4,24].includes(+params.get('speed'))&&params.has('speed')?+params.get('speed'):4
  let reversed=params.get('reverse')==='1'
  const until=Number(params.get('tick'))
  let stopAt=Number.isInteger(until)&&until>0&&until<=1680?until:0
  const buttons=[...document.querySelectorAll('[data-speed]')]
  function share(){
    params.set('solver',method.value)
    params.set('speed',speed)
    if(reversed)params.set('reverse','1')
    else params.delete('reverse')
    // Only constant commands replay from rest. A live change has history.
    if(paused&&!changed&&ticks<=1680)params.set('tick',ticks)
    else if(!stopAt)params.delete('tick')
    history.replaceState(null,'',url)
    for(const b of buttons)b.setAttribute('aria-pressed',Number(b.dataset.speed)===speed)
    el('reverse').setAttribute('aria-pressed',reversed)
    el('pause').textContent=paused?'Resume':'Pause'
  }
  function choose(){
    changed=true;stopAt=0;paused=false;last=0;share()
  }
  for(const b of buttons)b.onclick=()=>{speed=+b.dataset.speed;choose()}
  el('reverse').onclick=()=>{reversed=!reversed;choose()}
  el('pause').onclick=()=>{stopAt=0;paused=!paused;last=0;dirty=true;share()}
  el('reset').onclick=()=>{
    generation++;sim.reset();next=windState();ticks=last=owed=stopAt=air=tip=nextRead=0
    dirty=true;paused=changed=false;share()
  }
  method.onchange=()=>{params.set('solver',method.value);location.replace(url)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
  canvas.onpointermove=e=>{
    if(drag===null||!canvas.hasPointerCapture(e.pointerId))return
    yaw+=.008*(e.clientX-drag);drag=e.clientX;dirty=true
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault();yaw+=e.key==='ArrowRight' ? .13 : -.13;dirty=true
  }
  new ResizeObserver(()=>{
    const scale=Math.min(devicePixelRatio,1.7,1600/Math.max(canvas.clientWidth,canvas.clientHeight))
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }).observe(canvas)
  share()
  async function sample(frame,revision,meanAir){
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange())
    let total=0
    for(let i=0;i<data.length;i+=4)total+=.48*data[i]-.877*data[i+2]
    read.unmap();observing=false
    if(revision!==generation)return
    tip=total/(4*markers)
    if(!Number.isFinite(tip))throw Error('Nonfinite displacement. Reset the study.')
    el('air').value='Air '+meanAir.toFixed(1)+' m/s'
    el('tips').value='Tips '+(100*tip).toFixed(1)+' cm'
    canvas.dataset.sampled=frame
    canvas.dataset.tip=tip
  }
  function frame(t){
    if(canvas.dataset.failed)return
    requestAnimationFrame(frame)
    if(!depth||document.hidden||queued>=2)return
    if(!paused)owed+=last?Math.min(.1,(t-last)*.001)/sim.dt:1
    last=t
    const count=stopAt?Math.min(stopAt-ticks,maxSteps):paused?0:Math.min(maxSteps,Math.floor(owed))
    if(!dirty&&!count)return
    if(!stopAt)owed-=count
    const enc=device.createCommandEncoder()
    for(let i=0;i<count;i++){
      const drives=next(reversed?-speed:speed,sim.dt)
      air=drives.reduce((s,q)=>s+Math.hypot(...q.wind),0)/markers
      sim.packDrives(drives,table.subarray(i*sim.driveWords,(i+1)*sim.driveWords))
      sim.encodeDrives(enc,src,i*sim.driveWords*4)
      sim.encode(enc)
    }
    if(count)device.queue.writeBuffer(src,0,table,0,count*sim.driveWords)
    ticks+=count
    if(stopAt&&ticks===stopAt){paused=true;owed=stopAt=0;share()}
    const take=!observing&&(paused||t>=nextRead)
    if(take){
      for(let i=0;i<markers;i++)
        enc.copyBufferToBuffer(sim.positions,(i+1)*sim.verticesPerCopy*16-64,read,i*64,64)
    }
    draw(enc,ctx.getCurrentTexture(),depth,yaw)
    device.queue.submit([enc.finish()])
    if(take){observing=true;nextRead=t+140;sample(ticks,generation,air).catch(fail)}
    dirty=paused&&!take
    queued++
    const frameTick=ticks
    device.queue.onSubmittedWorkDone().then(()=>{
      queued--
      if(!canvas.dataset.failed){note.hidden=true;canvas.dataset.ticks=frameTick}
    })
  }
  requestAnimationFrame(frame)
}
start().catch(fail)
