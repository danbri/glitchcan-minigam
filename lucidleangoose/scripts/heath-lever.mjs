import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {spindle} from '../src/engine/characters/vbd-spindle.js'
import {angleControl} from '../src/engine/characters/vbd-feedback.js'
import {spindleView} from './heath-vbd-draw.mjs'
import {hardware} from './heath-hinge-draw.mjs'

const el=id=>document.getElementById(id)
const canvas=el('stage'),note=el('note'),pin=el('pin'),mass=el('mass'),view=el('view')
const url=new URL(location.href),query=url.searchParams
const views=['cutaway','fat','splats','sdf','volume']
const actions=['pull','rest','hold']
function error(e){
  canvas.dataset.failed='true';note.textContent=e.message;note.hidden=false
}
async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.')
  const device=await adapter.requestDevice()
  device.onuncapturederror=e=>error(e.error)
  device.lost.then(()=>error(Error('Device lost. Reload to restart.')))
  const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  ctx.configure({device,format,alphaMode:'premultiplied'})
  if(['0','24','48'].includes(query.get('pin')))pin.value=query.get('pin')
  const offset=+pin.value/1000
  mass.value=query.get('load')??40
  view.selectedIndex=Math.max(0,views.indexOf(query.get('view')))
  const mesh=spindle({load:0})
  const solver=await createVBD(device,mesh,{hinge:{offset},island:true,avbd:{contacts:true}})
  const controller=await angleControl(device,solver)
  const renderer=await spindleView(device,format,solver,mesh,hardware)
  const read=device.createBuffer({size:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  let ticks=0,last=0,due=0,queued=0,next=0,paused=false,dirty=true
  let depth,yaw=-.19,drag=0,mode='rest',initial=true
  function share(){
    query.set('view',views[view.selectedIndex]);query.set('load',mass.value)
    query.set('pin',pin.value);query.set('action',initial?'pull':mode)
    history.replaceState(null,'',url)
  }
  function choose(value){
    mode=value==='hold'&&offset===0?'pull':value
    el('lockRow').hidden=mode!=='hold'
    el('lock').checked=false
    for(const id of actions)el(id).setAttribute('aria-pressed',String(mode===id))
    dirty=true
  }
  el('hold').disabled=!offset
  for(const id of actions)el(id).onclick=()=>{initial=false;choose(id);share()}
  function restart(){
    solver.reset();controller.reset()
    ticks=last=due=next=0;dirty=true
    const request=query.get('action')
    initial=!actions.includes(request)||request==='pull'
    choose(initial?'rest':request)
  }
  restart()
  el('reset').onclick=()=>{restart();pause(false)}
  function pause(value){
    paused=value;el('pause').textContent=value?'Resume':'Pause';last=0;dirty=true
  }
  el('pause').onclick=()=>pause(!paused)
  pin.onchange=()=>{
    query.set('pin',pin.value)
    query.set('load',mass.value)
    location.replace(url)
  }
  el('grams').value=mass.value+' g'
  mass.oninput=()=>{el('grams').value=mass.value+' g';dirty=true}
  mass.onchange=share
  view.onchange=()=>{share();dirty=true}
  new ResizeObserver(()=>{
    const s=Math.min(devicePixelRatio,1.7,1600/Math.max(1,canvas.clientWidth,canvas.clientHeight))
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*s))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*s))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }).observe(canvas)
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    yaw+=.009*(e.clientX-drag);drag=e.clientX;dirty=true
  }
  async function sample(tick){
    await read.mapAsync(GPUMapMode.READ)
    const [q,,,,force,torque,gravity,arm,activation]=new Float32Array(read.getMappedRange())
    read.unmap()
    if(![q,force,torque,gravity,arm,activation].every(Number.isFinite))throw Error('Non-finite joint state')
    el('angle').value=(90+q*180/Math.PI).toFixed(1)+'°'
    el('drive').value=(activation*100).toFixed(1)+'%'
    el('force').value=force.toFixed(2)+' N'
    el('torque').value=torque.toFixed(3)+' N·m'
    el('gravity').value=(Math.abs(gravity)<.0005?0:gravity).toFixed(3)+' N·m'
    el('arm').value=(arm*1000).toFixed(1)+' mm'
    el('elapsed').textContent=(tick*solver.dt).toFixed(2)+' s'
    canvas.dataset.sampled=tick
  }
  function frame(now){
    if(canvas.dataset.failed)return
    requestAnimationFrame(frame)
    if(!depth||queued>=2||document.hidden)return
    if(!paused)due=Math.min(4,due+(last?(now-last)/1000/solver.dt:1))
    last=now
    if(initial&&ticks>=90){initial=false;choose('pull')}
    const n=paused?0:Math.min(Math.floor(due),initial?90-ticks:4)
    if(!dirty&&!n)return
    due-=n
    const enc=device.createCommandEncoder()
    const payload=mass.value*.001
    solver.drive({payload})
    controller.target(mode==='pull'?.32:0,-Math.PI/6,mode==='hold')
    if(mode==='hold'&&el('lock').checked){
      // Keep using the last GPU strain signal as the load changes.
      // The mechanics continue to run with no angle controller.
      if(n)solver.encode(enc,n,controller.sensor)
    }else controller.encode(enc,n)
    ticks+=n
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
      clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    renderer.draw(pass,canvas.width/canvas.height,yaw,view.selectedIndex,[0,0,0,0],payload)
    pass.end()
    const take=(dirty||now>next)&&read.mapState==='unmapped'
    if(take){
      enc.copyBufferToBuffer(solver.hinge,0,read,0,32)
      enc.copyBufferToBuffer(controller.sensor,0,read,32,4)
    }
    device.queue.submit([enc.finish()])
    if(take){next=now+90;sample(ticks).catch(error)}
    dirty=paused&&!take;queued++
    device.queue.onSubmittedWorkDone().then(()=>{
      queued--
      if(!canvas.dataset.failed)note.hidden=true
    })
  }
  requestAnimationFrame(frame)
}
start().catch(error)
