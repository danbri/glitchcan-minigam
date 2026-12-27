import { PerspectiveCamera, Matrix4, Raycaster, Vector2, Vector3, WebGPUCoordinateSystem } from 'three'
import { orbit } from '../../docs/studies/faces/orbit.js'
import { person } from '../engine/characters/muscle-body/model.js'
import { anaMesh } from '../engine/ana/resident-mesh.js'
import { surface } from '../engine/characters/resident-cast.js'
import { hall,architecture,appleSurface } from './hall.js'
import { motion } from './motion.js'
import { drawHall,cachedSpecies } from './draw.js'

const $=id=>document.getElementById(id), canvas=$('stage'),message=$('message')
const params=new URLSearchParams(location.search)
let stopped=false
function fail(error){
  stopped=true
  message.hidden=false;message.textContent=error.message||String(error)
  $('tools').hidden=true
  console.error(error)
}
async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('Estuary Hall needs WebGPU. Open this link in an up-to-date browser with hardware acceleration enabled.')
  const device=await adapter.requestDevice()
  device.lost.then(info=>fail(Error('The graphics device closed. Reload to restart. '+info.message)))
  device.onuncapturederror=e=>fail(e.error)
  const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const model=person(),room=hall()
  const [sim,ana,animals]=await Promise.all([motion(device,model,room.solids,params.get('fruit')==='floor'),anaMesh(model.links.map(l=>l.rest)),cachedSpecies()])
  const draw=await drawHall(device,format,sim,[surface(architecture(room)),surface(ana),...animals,surface(appleSurface())],ana.picture)
  const camera=new PerspectiveCamera(40,1,.055,85)
  camera.coordinateSystem=WebGPUCoordinateSystem
  const pivot=new Vector3(0,1.03,.25),head=new Vector3(-.1,1.41,.1)
  const floorView=params.get('view')==='floor'
  let viewName
  const cam=orbit({Vector3,Raycaster,Vector2,Matrix4},canvas,camera,{
    yaw:floorView?-1.97:-1.46,pitch:floorView?.023:.131,far:floorView?4.6:5.78,
    near:.56,most:9.6,up:0,body:()=>pivot,head:()=>head,face:2.12,
    fit:a=>viewName==='apple'?Math.max(.90,Math.min(1,a*1.28)):viewName==='walk'?1:Math.min(2.03,Math.max(1,1.42/a)),
    home:params.get('view')==='ana'?'face':'all'
  })
  const views={hall:[-1.46,.131,5.78,1.03,.25],floor:[-1.97,.023,4.6,.72,.42],ana:[-1.36,.04,2.1,1.41,.1],apple:[-2.12,.15,3.67,.78,.30],walk:[-1.06,.155,5.10,.705,.0]}
  if(floorView)pivot.set(0,.72,.42)
  let paused=params.has('paused'),now=0,previous=0,carry=0,call=0,gust=0,pick=false,walking=false,busy=0,first=true
  let moved=true
  const last=new Matrix4()
  function show(name){
    viewName=name
    const [yaw,pitch,far,y,z]=views[name]
    pivot.set(name==='apple'?-.36:name==='walk'?1.94:0,y,z)
    cam.setView({yaw,pitch,far})
    for(const key of Object.keys(views))$(key)?.setAttribute('aria-pressed',key===name)
    moved=true
  }
  for(const key of Object.keys(views))if($(key))$(key).onclick=()=>show(key)
  const pause=()=>{ $('pause').textContent=paused?'Play':'Pause';$('pause').setAttribute('aria-pressed',paused) }
  $('pause').onclick=()=>{paused=!paused;pause()}
  const play=()=>{paused=false;pause()}
  const actions=()=>{
    $('call').setAttribute('aria-pressed',call>0)
    $('gust').setAttribute('aria-pressed',gust>0)
    $('travel').setAttribute('aria-pressed',walking)
    $('travel').textContent=walking?'Stop':'Walk'
  }
  $('gust').onclick=()=>{sim.gust();gust=240;play();actions()}
  $('call').onclick=()=>{call=6*240;show('hall');play();actions()}
  $('pick').onclick=()=>{
    pick=true
    show('apple')
    play()
  }
  $('travel').onclick=()=>{
    walking=!walking
    if(walking)show('walk')
    play();actions()
  }
  $('reset').onclick=()=>{
    sim.reset();show('hall');now=call=gust=carry=0;pick=walking=false;first=true;moved=true;actions()
  }
  $('about').onclick=()=>$('info').showModal()
  const name=params.get('view')
  show(Object.hasOwn(views,name)?name:'hall')
  if(name==='apple' && !paused)pick=true
  if(name==='walk' && !paused)walking=true
  pause();actions()
  function animate(time){
    if(stopped)return
    requestAnimationFrame(animate)
    if(document.hidden||busy>=2)return
    const dt=Math.min(.067,(time-previous)*.001)
    previous=time
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1760000/(width*height)))
    const w=Math.round(width*ratio),h=Math.round(height*ratio)
    if(w!==canvas.width||h!==canvas.height){
      canvas.width=w;canvas.height=h;camera.aspect=w/h;camera.fov=360/Math.PI*Math.atan(Math.tan(Math.PI/9)*Math.max(1,.78/camera.aspect));camera.updateProjectionMatrix();moved=true
    }
    cam.draw(dt,width,height)
    // Keep the observer inside the arcades even at the longest portrait zoom.
    const eye=camera.position
    const offset=eye.clone().sub(cam.pivot)
    const fit=Math.min(1, ((offset.x<0?-5.20:5.20)-cam.pivot.x)/(offset.x||1e-12),
      ((offset.z<0?-3.57:12.05)-cam.pivot.z)/(offset.z||1e-12), (4.84-cam.pivot.y)/Math.max(offset.y,1e-9))
    if(fit>0 && fit<1){
      eye.copy(cam.pivot).addScaledVector(offset,fit);camera.updateMatrixWorld()
    }
    if(paused&&!moved&&last.equals(camera.matrixWorld))return
    moved=false;last.copy(camera.matrixWorld)
    carry+=paused?0:dt*240
    const ticks=first?1:Math.min(8,Math.floor(carry))
    if(!first)carry-=Math.floor(carry)
    const cmd=device.createCommandEncoder({label:'Estuary · one frame'})
    sim.step(cmd,ticks,Math.min(1,call/120),Math.min(1,gust/236),pick,walking)
    now+=ticks
    call=Math.max(0,call-ticks);gust=Math.max(0,gust-ticks)
    if(ticks)pick=false
    actions()
    draw(cmd,context.getCurrentTexture().createView(),camera,w,h)
    device.queue.submit([cmd.finish()])
    busy++
    device.queue.onSubmittedWorkDone().then(()=>{
      busy--
      if(stopped)return
      if(message.hidden===false){message.hidden=true;$('tools').hidden=false}
      canvas.dataset.ticks=String(now)
    },fail)
    first=false
  }
  requestAnimationFrame(animate)
}
start().catch(fail)
