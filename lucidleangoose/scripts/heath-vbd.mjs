import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {spindle,loadCycle} from '../src/engine/characters/vbd-spindle.js'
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
  const augmented=query.get('solver')==='avbd'
  const mesh=spindle(),solver=await createVBD(device,mesh,{iterations:5,spectralRadius:augmented?0:.85,
    avbd:augmented?{contacts:true}:null,island:query.get('island')!=='0'})
  const ctrl=await lengthControl(device,solver,mesh.tip)
  const renderer=await spindleView(device,format,solver,mesh)
  const read=device.createBuffer({size:24,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  let depth,paused=false,dirty=true,feedback=false,yaw=-.28,ticks=0,last=0,due=0,queued=0,next=0
  new ResizeObserver(()=>{
    const scale=Math.min(devicePixelRatio,1.6,1600/Math.max(canvas.clientWidth,canvas.clientHeight))
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }).observe(canvas)
  const views=['cutaway','fat','splats','sdf','volume']
  view.selectedIndex=Math.max(0,views.indexOf(query.get('view')))
  view.onchange=()=>{
    const u=new URL(location.href)
    u.searchParams.set('view',views[view.selectedIndex])
    el('legend').hidden=view.selectedIndex!==4
    history.replaceState(null,'',u);dirty=true
  }
  view.onchange()
  const drive=el('drive'),press=el('press')
  let cycling=false,advance=false,stopAt=0
  const path=device.createBuffer({size:120*16,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})
  const travel=[6,15,30].includes(+query.get('travel'))?+query.get('travel'):0
  if(travel)device.queue.writeBuffer(path,0,new Float32Array(
    Array.from({length:120},(_,i)=>loadCycle(i,travel).probe).flat()))
  el('travel').value=travel
  el('travel').onchange=()=>{
    const u=new URL(location.href)
    u.searchParams.set('travel',el('travel').value)
    location.replace(u)
  }
  const method=el('method')
  method.value=augmented?'avbd':'vbd'
  method.onchange=()=>{
    const url=new URL(location.href)
    url.searchParams.set('solver',method.value)
    url.searchParams.set('drive',drive.value)
    url.searchParams.set('press',press.value)
    url.searchParams.set('hold',feedback?'1':'0')
    url.searchParams.delete('tick')
    if(cycling&&paused&&ticks>0)url.searchParams.set('tick',ticks)
    location.replace(url)
  }
  function updateLabels(){
    el('setting').value=drive.value+(feedback?' mm':'%')
    el('depth').value=+press.value?press.value+' mm':'Off'
  }
  function set(auto,value){
    feedback=auto
    el('label').textContent=auto?'Target length':'Fibre shortening'
    el('hold').setAttribute('aria-pressed',String(auto))
    drive.min=auto?246:0;drive.max=auto?300:36;drive.value=value
    updateLabels();dirty=true
  }
  el('contract').onclick=()=>set(false,32)
  el('release').onclick=()=>set(false,0)
  el('hold').onclick=()=>set(!feedback,feedback?18:260)
  const auto=query.get('hold')==='1'
  press.value=query.get('press')??0
  set(auto,query.get('drive')??(auto?260:18))
  drive.oninput=press.oninput=()=>{updateLabels();dirty=true}
  let dragging
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);dragging=e.clientX}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    yaw+=.009*(e.clientX-dragging);dragging=e.clientX;dirty=true
  }
  function pause(value){
    paused=value;el('pause').textContent=paused?'Resume':'Pause';last=0;dirty=true
    el('step').hidden=!paused
    if(cycling)shareTick()
  }
  function shareTick(){
    const u=new URL(location.href)
    if(paused&&ticks&&ticks<=720)u.searchParams.set('tick',ticks)
    else u.searchParams.delete('tick')
    history.replaceState(null,'',u)
  }
  el('pause').onclick=()=>{
    if(cycling&&ticks===720)test(true)
    stopAt=0;pause(!paused)
  }
  el('step').onclick=()=>{
    if(cycling&&ticks===720)test(true)
    advance=true;dirty=true
  }
  function test(enabled){
    cycling=enabled
    solver.reset();ctrl.reset();press.value=0;ticks=due=last=next=stopAt=0;yaw=-.28;set(false,18)
    advance=false
    el('cycle').setAttribute('aria-pressed',String(enabled))
    el('cycle').textContent=enabled?'End test':'Load test'
    el('phase').hidden=!enabled
    el('pathLabel').style.display=enabled?'flex':'none'
    document.body.classList.toggle('testing',enabled)
    const u=new URL(location.href)
    for(const key of ['tick','drive','press','hold','test'])u.searchParams.delete(key)
    if(enabled)u.searchParams.set('test','cycle')
    history.replaceState(null,'',u)
  }
  el('reset').onclick=()=>test(false)
  el('cycle').onclick=()=>{test(!cycling);pause(false)}
  if(query.get('test')==='cycle'){
    test(true)
    const requested=Number(query.get('tick'))
    if(Number.isInteger(requested)&&requested>0&&requested<=720)stopAt=requested
  }
  async function measure(sampleTick){
    await read.mapAsync(GPUMapMode.READ)
    const [effort,length,,,low,high]=new Float32Array(read.getMappedRange())
    read.unmap()
    if(![length,low,high].every(Number.isFinite))throw Error('Lost finite tissue positions.')
    el('range').value=(100*low).toFixed(1)+'–'+(100*high).toFixed(1)+'%'
    el('length').value=(length*1000).toFixed(1)+' mm'
    el('effort').value=(effort*100).toFixed(1)+'%'
    el('time').value=(sampleTick*solver.dt).toFixed(2)+' s'
    canvas.dataset.sampled=sampleTick
    canvas.dataset.length=length
  }
  function frame(now){
    if(failed)return
    requestAnimationFrame(frame)
    if(!depth||queued>=2||document.hidden)return
    if(!paused)due=Math.min(4,due+(last?(now-last)/1000/solver.dt:1))
    last=now
    let n=paused?Number(advance):Math.floor(due)
    // All substeps submitted together share a drive uniform. Never
    // batch across a test input change or a requested inspection tick.
    if(cycling)n=Math.min(n,30-ticks%30,stopAt?stopAt-ticks:Infinity)
    if(!dirty&&!n)return
    if(!paused)due-=n
    advance=false
    const enc=device.createCommandEncoder()
    const input=cycling?loadCycle(Math.max(0,ticks+n-1),travel):
      {probe:+press.value?[.082-press.value*.001,-.008,0,.035]:[0,0,0,0],penalty:900}
    solver.drive(input)
    if(cycling){
      drive.value=input.shortening*100;press.value=input.probe[3]?18:0;updateLabels()
      if(travel){
        for(let i=0;i<n;i++){
          solver.encodeProbe(enc,path,16*((ticks+i)%120))
          solver.encode(enc)
        }
      }else if(n)solver.encode(enc,n)
      ctrl.measureDirect(enc,input.shortening)
      el('phase').textContent='Step '+(ticks+n)+' · '+(input.shortening?'36% shortening':'Relax')+
        (input.probe[3]?' · '+Math.max(0,82-1000*input.probe[0]).toFixed(1)+' mm':' · Probe off')
    }else{
      ctrl.target(feedback?0:drive.value*.01,feedback?drive.value*.001:.26,feedback)
      ctrl.encode(enc,n)
    }
    ticks+=n
    if(cycling&&(ticks===stopAt||ticks===720)&&n){
      stopAt=0;pause(true)
    }else if(cycling&&paused&&n)shareTick()
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
      clearValue:[0,0,0,0],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    renderer.draw(pass,canvas.width/canvas.height,yaw,view.selectedIndex,input.probe)
    pass.end()
    const sample=(dirty||now>next)&&read.mapState==='unmapped'
    if(sample){
      enc.copyBufferToBuffer(ctrl.sensor,0,read,0,16)
      renderer.sample(enc,read)
    }
    device.queue.submit([enc.finish()])
    if(sample){next=now+125;measure(ticks).catch(error)}
    dirty=paused&&!sample;queued++
    const submitted=ticks
    device.queue.onSubmittedWorkDone().then(()=>{
      queued--
      if(!failed){note.hidden=true;canvas.dataset.ticks=submitted}
    })
  }
  requestAnimationFrame(frame)
}
start().catch(error)
