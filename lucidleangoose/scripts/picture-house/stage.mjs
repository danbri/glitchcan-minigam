import * as T from 'three'
import { dock } from './dock.mjs'
import { buildPictureHouse, screen } from '../../src/worlds/picture-house.js'

// Walk the pier on desktop. In XR the seat is stationary and only the headset moves.
export function stage(canvas,video,ui) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.xr.enabled=true
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(44,1,.08,1150)
  const rig=new T.Group()
  rig.add(camera)
  scene.add(rig,buildPictureHouse({projection:true}))
  const water=dock(scene)
  const material=new T.MeshBasicMaterial({toneMapped:false})
  const sheet=new T.Mesh(new T.PlaneGeometry(1,1),material)
  sheet.position.set(0,screen.y,screen.z)
  sheet.visible=false
  scene.add(sheet)
  function project(map,w,h) {
    const scale=Math.min(screen.width/w,screen.height/h)
    sheet.scale.set(w*scale,h*scale,1)
    map.colorSpace=T.SRGBColorSpace
    material.map=map
    material.needsUpdate=true
    sheet.visible=true
    canvas.dataset.projection=map.isVideoTexture?'film':'poster'
  }
  const still=new T.TextureLoader().load(ui.cover,map=>{
    if(!ui.seated())project(map,map.image.width,map.image.height)
  })
  let film
  video.addEventListener('loadeddata',()=>{
    if(!ui.seated())return
    film?.dispose()
    film=new T.VideoTexture(video)
    project(film,video.videoWidth,video.videoHeight)
  })
  function poster() {
    if(still.image)project(still,still.image.width,still.image.height)
    else sheet.visible=false
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let from,to,began=0,duration=0
  function place(seat) {
    const a=camera.aspect
    const fov=T.MathUtils.clamp(44+Math.max(0,1-a)*39,44,68)
    const width=seat?14.2:23.1
    const fit=width/(2*a*Math.tan(fov*Math.PI/360))
    return {x:seat?0:1.20,y:seat?2.62:3.65,z:Math.min(42,Math.max(fit+1.5,seat?16.55:32.6)),
      aim:seat?4.39:4.45,fov,yaw:0,tilt:0}
  }
  const position={}
  function move(seat,seconds=1.75){
    from={...position}
    to=place(seat)
    began=performance.now()
    duration=reduced.matches?0:seconds*1000
    if(!duration)Object.assign(position,to)
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||renderer.xr.isPresenting)return
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2600000/(w*h))))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    move(ui.seated(),0)
  }
  resize()
  addEventListener('resize',resize)
  if(!reduced.matches) {
    position.z=Math.min(42,position.z+7.5)
    position.x=-1.68
    position.y+=1.6
    move(false,3.4)
  }
  const held=new Set()
  const keys={w:'w',s:'s',a:'a',d:'d',arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'}
  addEventListener('keydown',e=>{
    const key=keys[e.key.toLowerCase()]
    if(!key||e.altKey||e.ctrlKey||e.metaKey||ui.blocked()||renderer.xr.isPresenting)return
    held.add(key)
    e.preventDefault()
  })
  addEventListener('keyup',e=>held.delete(keys[e.key.toLowerCase()]))
  addEventListener('blur',()=>held.clear())
  function walk(x,z){
    duration=0
    position.x=T.MathUtils.clamp(position.x+x,-2.2,2.2)
    position.z=T.MathUtils.clamp(position.z+z,10,42)
  }
  canvas.addEventListener('wheel',e=>{ if(!ui.blocked())walk(0,e.deltaY*.012) },{passive:true})
  let drag
  canvas.onpointerdown=e=>{
    if(ui.blocked())return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw:position.yaw,tilt:position.tilt,moved:false}
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.hypot(dx,dy)<5&&!drag.moved)return
    drag.moved=true
    duration=0
    position.yaw=drag.yaw+dx*.004
    position.tilt=T.MathUtils.clamp(drag.tilt+dy*.003,-.57,.85)
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onpointerup=()=>{
    if(drag&&!drag.moved)ui.activate()
    drag=null
  }
  const controller=renderer.xr.getController(0)
  controller.addEventListener('select',ui.activate)
  controller.addEventListener('squeeze',ui.next)
  scene.add(controller)
  renderer.xr.addEventListener('sessionend',()=>{
    rig.position.set(0,0,0)
    resize()
  })
  let last=0,tick=0
  renderer.setAnimationLoop(now=>{
    const vr=renderer.xr.isPresenting
    if(!vr&&(ui.covered()||document.hidden||now-last<1000/61))return
    const dt=Math.min(.05,(now-last)*.001)
    last=now
    if(!vr){
      if(duration){
        const t=T.MathUtils.clamp((now-began)/duration,0,1)
        const k=t*t*(3-2*t)
        for(const key in to)position[key]=T.MathUtils.lerp(from[key],to[key],k)
        if(t===1)duration=0
      }
      if(held.size&&!ui.blocked())walk((held.has('d')-held.has('a'))*dt*2.8,(held.has('s')-held.has('w'))*dt*5.5)
      const {x,y,z,aim,fov,yaw,tilt}=position
      camera.position.set(x,y,z)
      camera.rotation.set(Math.atan2(aim-y,z)+tilt,Math.atan2(x,z)+yaw,0,'YXZ')
      camera.fov=fov
      camera.updateProjectionMatrix()
    }
    water(reduced.matches?0:now/1000,camera,renderer,tick++%2===0)
    renderer.render(scene,camera)
  })
  return { move,poster, async vr(){
    const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
    rig.position.set(0,.87,12.25)
    camera.position.set(0,0,0)
    camera.rotation.set(0,0,0)
    await renderer.xr.setSession(session)
  }}
}
