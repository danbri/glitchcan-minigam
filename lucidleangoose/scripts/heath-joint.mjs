import {ballOffset} from '../src/engine/characters/vbd-ball.js'
// Shared display loop for the single and paired muscle experiments.
// No readback is needed to drive the simulation or draw either body.
const el=id=>document.getElementById(id)
const canvas=el('stage'),note=el('note'),view=el('view')
const url=new URL(location.href),query=url.searchParams
const views=['cutaway','fat','splats','sdf','volume']
function error(e){
  canvas.dataset.failed='true';note.textContent=e.message;note.hidden=false
}
export function mountJoint(setup){start(setup).catch(error)}
async function start(setup){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('This experiment needs WebGPU. Enable hardware acceleration in Chrome or Edge.')
  const device=await adapter.requestDevice()
  device.onuncapturederror=e=>error(e.error)
  device.lost.then(()=>error(Error('Device lost. Reload to restart.')))
  const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  ctx.configure({device,format,alphaMode:'premultiplied'})
  view.selectedIndex=Math.max(0,views.indexOf(query.get('view')))
  let ticks=0,last=0,due=0,queued=0,next=0,paused=false,dirty=true,generation=0
  let depth,yaw=-.19,drag=0
  const panel=await setup({el,device,format,query,share,redraw:()=>{dirty=true;generation++}})
  const {solver,controller,renderer,pair}=panel
  const read=device.createBuffer({size:pair?64:36,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  function share(){
    query.set('view',views[view.selectedIndex])
    panel.share()
    history.replaceState(null,'',url)
  }
  function restart(){
    solver.reset();controller.reset();generation++
    ticks=last=due=next=0;dirty=true
    panel.reset()
  }
  restart()
  el('reset').onclick=()=>{restart();pause(false)}
  function pause(value){
    // Mapped data can lag the last submitted simulation tick.
    if(value)canvas.dataset.pausedAt=ticks
    else delete canvas.dataset.pausedAt
    paused=value;el('pause').textContent=value?'Resume':'Pause';last=0;dirty=true
  }
  el('pause').onclick=()=>pause(!paused)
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
  async function sample(tick,state){
    await read.mapAsync(GPUMapMode.READ)
    const values=new Float32Array(read.getMappedRange()).slice()
    read.unmap()
    if(state!==generation)return
    if(!values.every(Number.isFinite))throw Error('Non-finite joint state')
    el('angle').value=(90+values[0]*180/Math.PI).toFixed(1)+'°'
    panel.measure(values)
    el('elapsed').textContent=(tick*solver.dt).toFixed(2)+' s'
    canvas.dataset.sampled=tick
  }
  function frame(now){
    if(canvas.dataset.failed)return
    requestAnimationFrame(frame)
    if(!depth||queued>=2||document.hidden)return
    const rate=panel.rate?.(ticks)??1
    if(!paused)due=Math.min(4,due+(last?(now-last)*rate/1000/solver.dt:1))
    last=now
    const n=paused?0:Math.min(Math.floor(due),panel.limit?.(ticks)??4)
    if(!dirty&&!n)return
    due-=n
    const enc=device.createCommandEncoder()
    const {probe=[0,0,0,0],payload,trail}=panel.step(enc,ticks,n)
    ticks+=n
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
      clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    renderer.draw(pass,canvas.width/canvas.height,yaw,view.selectedIndex,probe,payload,trail)
    pass.end()
    const take=(dirty||now>next)&&read.mapState==='unmapped'
    if(take){
      enc.copyBufferToBuffer(solver.hinge,0,read,0,32)
      if(pair)enc.copyBufferToBuffer(solver.hinge,96,read,32,16)
      enc.copyBufferToBuffer(controller.sensor,0,read,pair?48:32,pair?8:4)
      if(pair)enc.copyBufferToBuffer(solver.hinge,4*(ballOffset+9),read,56,8)
    }
    device.queue.submit([enc.finish()])
    if(take){next=now+90;sample(ticks,generation).catch(error)}
    dirty=paused&&!take;queued++
    device.queue.onSubmittedWorkDone().then(()=>{
      queued--
      if(!canvas.dataset.failed)note.hidden=true
    })
  }
  requestAnimationFrame(frame)
}
