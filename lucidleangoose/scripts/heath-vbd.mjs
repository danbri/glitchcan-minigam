import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {spindle} from '../src/engine/characters/vbd-spindle.js'
import {lengthControl} from '../src/engine/characters/vbd-feedback.js'
import {spindleView} from './heath-vbd-draw.mjs'

const el=id=>document.getElementById(id)
const canvas=el('specimen'),note=el('note'),view=el('view')
const query=new URLSearchParams(location.search)
let failed=false
function error(e){
  failed=true;note.hidden=false;note.textContent=e.message
  canvas.dataset.failed='true'
}
async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('This test requires WebGPU. Enable hardware acceleration in current Chrome or Edge.')
  const device=await adapter.requestDevice()
  device.onuncapturederror=e=>error(e.error)
  device.lost.then(()=>error(Error('Device lost. Reload to restart.')))
  const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  ctx.configure({device,format,alphaMode:'premultiplied'})
  const mesh=spindle(),solver=await createVBD(device,mesh,{iterations:5,spectralRadius:.85,island:query.get('island')!=='0'})
  const ctrl=await lengthControl(device,solver,mesh.tip)
  const draw=await spindleView(device,format,solver,mesh)
  const read=device.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  let depth,paused=false,dirty=true,feedback=false,yaw=-.28,ticks=0,last=0,due=0,queued=0,next=0
  new ResizeObserver(()=>{
    const scale=Math.min(devicePixelRatio,1.6,1600/Math.max(canvas.clientWidth,canvas.clientHeight))
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }).observe(canvas)
  view.selectedIndex=Math.max(0,['cutaway','fat','splats','sdf'].indexOf(query.get('view')))
  view.onchange=()=>{
    const u=new URL(location.href)
    u.searchParams.set('view',['cutaway','fat','splats','sdf'][view.selectedIndex])
    history.replaceState(null,'',u);dirty=true
  }
  const drive=el('drive'),press=el('press')
  function update(){
    el('setting').value=drive.value+(feedback?' mm':'%')
    el('depth').value=+press.value?press.value+' mm':'Off'
    dirty=true
  }
  function set(auto,value){
    feedback=auto
    el('label').textContent=auto?'Target length':'Fibre shortening'
    el('hold').setAttribute('aria-pressed',String(auto))
    drive.min=auto?246:0;drive.max=auto?300:36;drive.value=value
    update()
  }
  el('contract').onclick=()=>set(false,32)
  el('release').onclick=()=>set(false,0)
  el('hold').onclick=()=>set(!feedback,feedback?18:260)
  if(query.get('hold')==='1')set(true,260)
  drive.oninput=press.oninput=update
  let dragging
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);dragging=e.clientX}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    yaw+=.009*(e.clientX-dragging);dragging=e.clientX;dirty=true
  }
  el('pause').onclick=()=>{
    paused=!paused;el('pause').textContent=paused?'Resume':'Pause';last=0;dirty=true
  }
  el('reset').onclick=()=>{
    solver.reset();ctrl.reset();press.value=0;ticks=due=last=next=0;yaw=-.28;set(false,18)
  }
  async function measure(){
    await read.mapAsync(GPUMapMode.READ)
    const [effort,length]=new Float32Array(read.getMappedRange())
    read.unmap()
    if(!Number.isFinite(length))throw Error('Lost finite tissue positions.')
    el('length').value=(length*1000).toFixed(1)+' mm'
    el('effort').value=(effort*100).toFixed(1)+'%'
    el('time').value=(ticks*solver.dt).toFixed(2)+' s'
    canvas.dataset.length=length
  }
  function frame(now){
    if(failed)return
    requestAnimationFrame(frame)
    if(!depth||queued>=2||document.hidden)return
    if(!paused)due=Math.min(4,due+(last?(now-last)/1000/solver.dt:1))
    last=now
    const n=paused?0:Math.floor(due)
    if(!dirty&&!n)return
    due-=n
    const enc=device.createCommandEncoder()
    const probe=+press.value?[.082-press.value*.001,-.008,0,.035]:[0,0,0,0]
    solver.drive({probe,penalty:900})
    ctrl.target(feedback?0:drive.value*.01,feedback?drive.value*.001:.26,feedback)
    ctrl.encode(enc,n)
    ticks+=n
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
      clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    draw(pass,canvas.width/canvas.height,yaw,view.selectedIndex,probe)
    pass.end()
    const sample=(dirty||now>next)&&read.mapState==='unmapped'
    if(sample)enc.copyBufferToBuffer(ctrl.sensor,0,read,0,16)
    device.queue.submit([enc.finish()])
    if(sample){next=now+125;measure().catch(error)}
    dirty=false;queued++
    device.queue.onSubmittedWorkDone().then(()=>{
      queued--
      if(!failed){note.hidden=true;canvas.dataset.ticks=ticks}
    })
  }
  requestAnimationFrame(frame)
}
start().catch(error)
