import {cafeSides,cafeArms,armDisplay} from './heath-cafe-arms.mjs'
import {deckMesh} from '../src/engine/characters/heath-threshold.js'
import {inspector} from './heath-inspect.mjs'
import {stageSites} from './heath-director.mjs'
import {audience,prepareAudience} from './heath-attention.mjs'
import {drone,dragon} from './heath-flyby.mjs'
import {gull} from './heath-gull.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'
import {stanceLayout,makeStance,stanceHz} from '../src/engine/characters/reflex-balance.js'
import {gaitCode} from '../src/engine/characters/heath-gait.js'
import {transferCode} from './heath-surface.mjs'
import {lensCode,personShader,humanRenderer} from './heath-human.mjs'
import {kiosks} from './heath-kiosks.mjs'
import {streetCast,mira2,ana,streetLook,chestSupport,chestTransfer} from './heath-presets.mjs'
import {walkways,cityCode,initialPlaza} from './heath-promenade.mjs'
import {streets} from './heath-masonry.mjs'
import {paving} from './heath-station.mjs'
import {wharf} from './heath-wharf.mjs'
import {bazaar} from './heath-bazaar.mjs'
import {streetFit,streetFitCode} from './heath-street-fit.mjs'
import {visibilityPass,drawStride} from './heath-visibility.mjs'

import {followPair} from './heath-follow.mjs'
import {contactCode,contactView} from './heath-contact-view.mjs'
import {fitStaff} from './heath-habits.mjs'
import {stanceSites,balanceGroup} from './heath-ensemble.mjs'

const byId=id=>document.getElementById(id)
const canvas=byId('plaza'),message=byId('message'),view=byId('view')
const params=new URLSearchParams(location.search)
const standing=params.get('solver')==='avbd'
const walking=standing&&params.get('test')==='pushoff'
const tendons=walking&&params.get('stride')==='tendon'
const varied=tendons&&params.get('pace')==='varied'
const stage=varied&&params.get('direction')==='scatter'
const individual=tendons&&params.get('pace')==='individual'
const heelResponse=tendons||walking&&params.get('stride')==='heel'
const smoothTransfer=heelResponse||walking&&params.get('stride')==='smooth'
const longStride=smoothTransfer||walking&&params.get('stride')==='long'
const loading=longStride||walking&&params.get('loading')==='1'
const forefoot=loading||walking&&params.get('toe')==='1'
const walkAna=standing||params.get('guest')==='ana'
const guest=walkAna||params.get('guest')==='mira2'
const crew=walkAna||guest&&params.get('partner')!=='robin'
const roster=guest?streetCast.map(p=>p.id==='nell'?mira2:crew&&p.id==='robin'?ana:p):streetCast
const cast=varied?roster.map(fitStaff):roster
const solveArms=!standing&&(guest||params.get('arms')==='avbd')
let titan=params.get('scene')==='titan'
const visitor=()=>params.get('event')==='dragon'?'dragon':titan?'drone':'gull'
const groupSize=byId('party')
let party=Math.min(4,Math.max(1,Math.trunc(Number(params.get('party'))||2)))
groupSize.value=String(party)
const sceneName=()=>titan?'titan':'wharf'
function showStill(){
  const name=sceneName()
  // The general plaza posters show a different crowd and gait.
  if(!loading)document.body.style.backgroundImage='url("./'+name+'-walk.jpg")'
  for(const id of ['wharf','titan']){
    const item=byId(id)
    item.setAttribute('aria-pressed',id===name)
    item.onclick=()=>{
      if(id===name)return
      const url=new URL(location.href)
      url.searchParams.set('scene',id)
      location.href=url.href
    }
  }
}
showStill()
let paused=params.get('paused')==='1',dirty=true
if(paused)byId('pause').textContent='Resume'
const palette=[[1,1,1],[.79,.87,1.14],[.75,.63,.55],[1.68,.7,.65],[1,1,1],[1.94,.62,.36],
  [.64,1.17,1.12],[.95,1,1],[1,1,1],[1.2,1.03,.84],[.94,.84,.73],[1.08,.71,.47],[.41,.81,.71],[1.25,.95,.63],[1.35,.63,.53],[.58,.72,1.25]]
const lenses={plaza:[.39,.17,15.1,1.15,0],eye:[.025,.025,9.5,1.32,.15],above:[.19,1.14,23,.4,.2],
  crossing:[-1.63,.23,4.26,.94,4.88,.3],
  entrance:[.21,.31,8.05,.97,-15.45,-3.45],cafe:[1.37,.14,4.37,1.,2.1,-3.9],
  coffee:[-.72,.22,5.35,1.2,4.21,7.14],gifts:[-1.,.17,4.98,1.27,8.45,7.49]}
let yaw,pitch,distance,aim,focus,centerX,inspect
if(standing){
  view.replaceChildren(new Option(walking?'Walk · pair':'AVBD · pair','pair'),new Option('All 16','all'),new Option(walking?'Feet':'Profile','side'))
  if(stage)view.replaceChildren(new Option('All 16','all'))
  if(varied)view.add(new Option('Attention','attention'))
  byId('solo').hidden=walking
  byId('home').hidden=!walking
  const replay=byId('replay')
  replay.hidden=false;replay.textContent='Reset'
  byId('message').textContent='Settling sixteen bodies…'
}
byId('films').hidden=!walking
const stanceViews={pair:[.01,.08,3.68,.76,3.3],all:[.16,.39,14.7,.68,-.4],side:[-.65,.11,4.13,.76,3.3]}
if(walking){
  stanceViews.pair=[.28,.086,3.96,.8,3.15]
  stanceViews.all=stage?[.04,.72,13.8,.72,.22]:[.09,.49,14.2,.68,.42]
  stanceViews.side=[.23,.128,3.18,.39,3.15]
}
if(varied)stanceViews.attention=[1.05,.03,1.36,1.51,0]
const closeLook=()=>varied&&view.value==='attention'
const watchAngle=()=>(stage?stageSites(stanceSites(false,true)):stanceSites(false,true))[(plaza.people+Number(byId('watcher').value))*4+2]*1.05
byId('watcher').onchange=()=>{yaw=watchAngle();dirty=true}
function resetCamera(){
  if(standing){
    ;[yaw,pitch,distance,aim,focus]=stanceViews[view.value]
    if(closeLook())yaw=watchAngle()
    byId('traceKey').hidden=!walking||view.value!=='side'
    byId('watch').hidden=!closeLook()
    byId('directions').hidden=!stage||closeLook()
    if(varied)byId('shove').hidden=stage||closeLook()
    centerX=walking&&view.value!=='all'&&!closeLook()?-1.3:0;dirty=true;return
  }
  for(const k of ['coffee','gifts'])view.querySelector('[value='+k+']').hidden=titan
  if(titan&&['coffee','gifts'].includes(view.value))view.value='entrance'
  view.querySelector('[value=crossing]').hidden=!titan
  if(!titan&&view.value==='crossing')view.value='plaza'
  const kiosk=view.value==='coffee'||view.value==='gifts'||view.value==='crossing'
  byId('replay').hidden=!kiosk
  byId('solo').hidden=kiosk
  groupSize.hidden=view.value!=='coffee'
  byId('home').hidden=!groupSize.hidden
  view.querySelector('[value=entrance]').textContent=titan?'Market stalls':'Tube station'
  let lens=lenses[view.value]
  // Stay on the café side of passing walkers, especially in portrait.
  if(solveArms&&view.value==='cafe')lens=[crew?1.12:guest?1.93:1.49,.13,2.41,.93,2.1,-3.9]
  if(titan&&view.value==='entrance')lens=[1.23,.14,6.1,1.28,-.72,-6.43]
  // Look over the nearest shoulders and keep the group in portrait frames.
  if(view.value==='coffee'&&party>2)lens=[-1.29,.46,5.7,1.,4.37,6.90]
  ;[yaw,pitch,distance,aim,focus,centerX=0]=lens
  inspect?.refresh()
  dirty=true
}
const views=stage?{all:stanceViews.all,attention:stanceViews.attention}:standing?stanceViews:lenses
view.value=Object.hasOwn(views,params.get('view'))?params.get('view'):stage?'all':standing?'pair':solveArms?'cafe':'plaza'
view.onchange=()=>{
  resetCamera()
  const url=new URL(location.href)
  url.searchParams.set('view',view.value)
  history.replaceState(null,'',url)
}
resetCamera()
function camera(){
  const s=Math.sin(yaw),c=Math.cos(yaw),a=Math.sin(pitch),b=Math.cos(pitch)
  const aspect=canvas.width/canvas.height
  // Reserve the area above the two touch bars even in short windows.
  const h=canvas.clientHeight
  const close=walking&&view.value!=='all'
  const scale=close?Math.min(1,Math.max(.45,1.38*(1-218/h)),aspect/.85):Math.min(1,aspect/.96)
  const target=aim-(close?Math.min(.24,40*distance/(2.38*scale*h)):0)
  const fy=(solveArms&&view.value==='cafe'?1.86:2.38)*scale
  return new Float32Array([centerX+distance*b*s,target+distance*a,focus+distance*b*c,+titan,
    c,0,-s,fy/aspect, -s*a,b,-c*a,fy, -b*s,-a,-b*c,0])
}
const fingers=new Map()
const span=()=>{const [a,b]=[...fingers.values()];return Math.hypot(b.x-a.x,b.y-a.y)}
function zoom(by){distance=Math.max(closeLook()?.74:solveArms&&view.value==='cafe'?2.1:3,Math.min(30,distance*by));dirty=true}
canvas.onpointerdown=e=>{
  if(fingers.size>=2)return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,tap:true})
  if(fingers.size===2)for(const f of fingers.values())f.tap=false
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  const p=fingers.get(e.pointerId)
  if(!p)return
  if(p.tap&&Math.hypot(e.clientX-p.ox,e.clientY-p.oy)<=6)return
  p.tap=false
  const old=fingers.size===2?span():0
  if(fingers.size===1){
    yaw+=(p.x-e.clientX)*.006
    pitch=Math.max(.015,Math.min(1.52,pitch+(e.clientY-p.y)*.005))
    dirty=true
  }
  p.x=e.clientX;p.y=e.clientY
  if(old)zoom(old/Math.max(1,span()))
}
canvas.onpointerup=e=>{
  if(fingers.get(e.pointerId)?.tap&&fingers.size===1&&e.button===0)inspect?.tap(e.clientX,e.clientY)
}
canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0014))}
byId('pause').onclick=()=>{
  paused=!paused
  byId('pause').textContent=paused?'Resume':'Pause'
  dirty=true
}
function showError(reason){
  showStill()
  const link=document.createElement('a')
  link.href=sceneName()+'-walk.jpg'
  link.textContent='View the still image'
  message.hidden=false;message.textContent=reason.message;message.append(link)
  if(loading){
    byId('traceKey').hidden=true
    byId('shove').hidden=true
    const clip=tendons?'tendon':heelResponse?'heel-response':smoothTransfer?'liftoff':longStride?'stride':'loading'
    link.href='./'+clip+'-'+sceneName()+'.jpg'
    link.textContent=titan?'See Titan foot contacts':'See all 16 at Canary Wharf'
    const film=document.createElement('a')
    film.href='./'+clip+'.mp4'
    film.download='Lucid-Goose-Mira2-'+clip+'.mp4'
    film.textContent='Download Mira2’s walk · MP4'
    message.append(film)
  }
  canvas.dataset.failed='true'
}

async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)throw Error('Live scenes need WebGPU. Try current Chrome or Edge with hardware acceleration.')
  const device=await adapter.requestDevice()
  device.onuncapturederror=e=>showError(e.error)
  device.lost.then(()=>showError(Error('GPU unavailable. Reload the page to restart.')))
  const ctx=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  ctx.configure({device,format})
  const U=GPUBufferUsage,V=GPUShaderStage
  function buffer(data,usage){
    const b=device.createBuffer({size:data.byteLength,usage:usage|U.COPY_DST})
    device.queue.writeBuffer(b,0,data)
    return b
  }
  const shared=stage&&params.get('skin')!=='direct'
  const layout=device.createBindGroupLayout({entries:['read-only-storage','uniform','read-only-storage','read-only-storage'].map((type,binding)=>
    ({binding,visibility:V.VERTEX|V.FRAGMENT|(shared?V.COMPUTE:0),buffer:{type}}))})
  const signLayout=device.createBindGroupLayout({entries:[{binding:0,visibility:V.FRAGMENT,texture:{viewDimension:'2d-array'}}]})
  async function compile(code){
    const shader=device.createShaderModule({code})
    const issues=(await shader.getCompilationInfo()).messages.filter(m=>m.type==='error')
    if(issues.length)throw Error(issues.map(m=>m.lineNum+' '+m.message).join('\n'))
    return shader
  }
  const module=await compile(stanceLayout+lensCode+transferCode+personShader(true,walking)+cityCode+(walking?contactCode(forefoot,loading):'')+(shared?streetFitCode:''))
  const startMap=()=>{
    const a=standing?stanceSites(titan,walking):initialPlaza(titan,party)
    if(stage)stageSites(a)
    return varied?prepareAudience(a,sceneName(),visitor(),params.get('social')!=='0'):a
  }
  const city=buffer(startMap(),U.STORAGE|U.COPY_SRC),hips=buffer(new Float32Array((varied?8:4)*cast.length),U.STORAGE)
  const visible=await visibilityPass(device,city,compile,params.get('cull')!=='0',walking?hips:null)
  const fit=shared?await streetFit(device,module,layout,visible.args):null
  canvas.dataset.skin=fit?'shared':'direct'
  const walkers=await humanRenderer(device,module,layout,format,buffer,true,fit)
  const sources=Promise.all(['F','M'].map(f=>walkers.load(f)))
  const geometry=[{arrayStride:48,attributes:['float32x3','float32x3','float32x4','float32x2'].map((format,shaderLocation)=>({
    shaderLocation,format,offset:[0,12,24,40][shaderLocation]}))}]
  const render=device.createPipelineLayout({bindGroupLayouts:[layout,walkers.surface,signLayout]})
  const depthStencil={format:'depth24plus',depthWriteEnabled:true,depthCompare:'less-equal'}
  const pipeline=(entryPoint,fragment,buffers)=>device.createRenderPipelineAsync({layout:render,
    vertex:{module,entryPoint,buffers},fragment:{module,entryPoint:fragment,targets:[{format}]},depthStencil})
  const [wall,sky,light]=await Promise.all([pipeline('block','walls',geometry),pipeline('firmament','horizon',[]),
    device.createRenderPipelineAsync({layout:device.createPipelineLayout({bindGroupLayouts:[layout]}),
      vertex:{module,entryPoint:'caster',buffers:geometry},depthStencil:{...depthStencil,depthBias:2,depthBiasSlopeScale:2}})])
  const attention=varied?await audience(device,city,hips,cast,compile,()=>({place:sceneName(),kind:visitor()}),showError,stage):null
  if(closeLook()){yaw=watchAngle();byId('directions').hidden=true}
  byId('flyby').onclick=()=>{
    if(titan&&!varied)return
    device.queue.writeBuffer(city,(4*plaza.event+3)*4,new Float32Array([0]))
    if(paused)byId('pause').click()
  }
  const routing=standing?null:await device.createComputePipelineAsync({layout:'auto',compute:{module:await compile(walkways),entryPoint:'steer'}})
  const route=routing&&device.createBindGroup({layout:routing.getBindGroupLayout(0),
    entries:[city,hips].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const ensemble=standing?await balanceGroup(device,cast,()=>{if(paused)byId('pause').click()},showError,walking,forefoot,loading,longStride,smoothTransfer,heelResponse,tendons,individual,varied):null
  if(varied)byId('shove').hidden=stage||closeLook()
  if(forefoot)byId('traceKey').textContent='Gold · heel, ball or tip carrying over 10 N'
  if(loading)byId('traceKey').innerHTML='Gold · over 10 N &nbsp; <span style="color:white">▲ Centre of pressure</span>'
  const track=walking?await followPair(device,city,hips,ensemble.pair):null
  const trace=walking?await contactView(device,module,layout,format,ensemble):null
  const fitted=await sources
  const cache={}
  const crowd=await Promise.all(cast.map(async(p,i)=>{
    const world=standing?null:await makeStance(device,2,{massKg:p.kg,gait:gaitCode(false,true),crowd:{city,index:i,cache,solvedArm:solveArms?cafeSides[p.id]:0}})
    const body=fitted[+(p.form==='M')]()
    const lens=buffer(new Float32Array(24),U.UNIFORM)
    const [pose,controls]=ensemble?ensemble.bindings(i):[{buffer:world.bodies},{buffer:world.commands}]
    const group=device.createBindGroup({layout,entries:[pose,{buffer:lens},{buffer:city},controls].map((resource,binding)=>({binding,resource}))})
    return {body,lens,group,world,p}
  }))
  const arms=solveArms?await cafeArms(device,city,crowd,compile):null
  const readArms=arms&&armDisplay(device,arms,()=>{if(paused)byId('pause').click()})
  let architecture,letters,signs,count,depth,paintFruit
  let closed=false
  function setRamp(){
    if(standing||!titan||params.get('strip')!=='1')return
    const id=cast.findIndex(p=>p.id.toLowerCase()===params.get('person')?.toLowerCase())
    device.queue.writeBuffer(city,plaza.strip*16,new Float32Array([Math.max(0,id),1,0,0]))
  }
  setRamp()
  byId('fruit').onclick=()=>{
    if(!titan)return
    closed=!closed
    device.queue.writeBuffer(city,plaza.access*16,new Float32Array([+closed]))
    paintFruit()
    byId('fruit').textContent=closed?'Open Fruit':'Close Fruit'
    inspect?.refresh()
    if(paused)byId('pause').click()
  }
  const wardrobe=byId('guestLook')
  const lookAt=i=>!standing&&cast[i]===mira2?wardrobe.value:streetLook(cast[i],i,sceneName())
  function updateDraws(){
    const solo=byId('solo')
    const i=walkAna?cast.indexOf(ana):guest?cast.indexOf(mira2):0
    solo.href='reflex.html?person='+cast[i].id+'&exercise=walk&outfit='+lookAt(i)+'&v=heath-footing-1'
    if(standing){
      solo.href='./streets.html?scene='+sceneName()+'&solver=avbd&test=pushoff&view=pair&v=heath-alarm-1'+(forefoot?'&toe=1':'')+(loading?'&loading=1':'')+(varied?'&stride=tendon&pace=varied':individual?'&stride=tendon&pace=individual':tendons?'&stride=tendon':heelResponse?'&stride=heel':smoothTransfer?'&stride=smooth':longStride?'&stride=long':'')
      solo.textContent='Walk'
    }else if(guest)solo.textContent='Walk '+cast[i].name
    visible.prepare(crowd)
    if(fit)canvas.dataset.fitBytes=crowd.reduce((n,{body})=>n+body.pose.vertex.size,0)
    canvas.dataset.triangles=count/3+crowd.reduce((sum,{body})=>sum+body.triangles,0)
    dirty=true
  }
  if(guest&&!standing){
    wardrobe.hidden=false
    wardrobe.value=params.get('outfit')==='saffron'?'saffron':mira2.look
    wardrobe.onchange=()=>{
      crowd[cast.indexOf(mira2)].body.wear(wardrobe.value,mira2.id)
      updateDraws()
      const url=new URL(location.href)
      url.searchParams.set('outfit',wardrobe.value)
      history.replaceState(null,'',url)
      inspect?.refresh()
    }
  }
  function dress(){
    const name=sceneName()
    byId("flyby").hidden=!varied&&(standing||titan)
    if(varied){
      byId('flyby').textContent=visitor()==='dragon'?'Dragon':titan?'Drone':'Gull'
      const toggle=new URL(location.href)
      toggle.searchParams.set('event',visitor()==='dragon'?'usual':'dragon')
      toggle.searchParams.set('scene',name)
      toggle.searchParams.set('view','attention')
      byId('switchEvent').href=toggle.href
      byId('switchEvent').textContent=visitor()==='dragon'?(titan?'Drone':'Gull'):'Dragon'
    }
    byId("fruit").hidden=standing||!titan
    byId("fruit").textContent='Close Fruit'
    closed=false
    for(const id of ['wharf','titan'])byId(id).setAttribute('aria-pressed',id===name)
    crowd.forEach(({body,p,lens},i)=>{
      const look=lookAt(i)
      body.wear(look,p.source??p.id,!titan&&(i===5||i===11))
      const gain=chestTransfer(p.form,'walk',look)
      device.queue.writeBuffer(lens,0,new Float32Array([...(p.look?[1,1,1]:palette[i]),12,0,0,i,0,...p.shape,gain,1,p.face??i,+(p.form==='F')]))
    })
    const {vertices,signs:cards}=streets(g=>{
      ;(titan?bazaar:wharf)(g)
      deckMesh(g)
      if(varied)({gull,dragon,drone})[visitor()](g)
      if(!titan){paving(g);kiosks(g);if(!varied)gull(g)}
      else g.box([0,-.126,0],[126,.25,126],titan?'#cda17c':'#9b9c98',0,'paving')
    })
    architecture?.destroy();letters?.destroy()
    architecture=buffer(vertices,U.VERTEX);count=vertices.length/12
    letters=device.createTexture({size:[512,128,cards.length],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
    const board=document.createElement('canvas')
    board.width=512;board.height=128
    const pen=board.getContext('2d')
    function paint({text,color,background,width,height},z){
      pen.fillStyle=background;pen.fillRect(0,0,512,128)
      pen.font='bold 81px sans-serif';pen.textAlign='center';pen.textBaseline='middle'
      pen.fillStyle=color;pen.fillText(text,256,68,Math.min(480,pen.measureText(text).width*4*height/width))
      device.queue.copyExternalImageToTexture({source:board},{texture:letters,origin:[0,0,z]},[512,128])
    }
    cards.forEach(paint)
    const fruit=cards.findIndex(card=>card.text==='FRUIT')
    paintFruit=()=>paint(closed?{...cards[fruit],text:'CLOSED',background:'#912c24'}:cards[fruit],fruit)
    signs=device.createBindGroup({layout:signLayout,entries:[{binding:0,resource:letters.createView({dimension:'2d-array'})}]})
    updateDraws()
  }
  dress()
  function restart(){
    attention?.reset()
    device.queue.writeBuffer(city,0,startMap())
    setRamp()
    if(closed)device.queue.writeBuffer(city,plaza.access*16,new Float32Array([1]))
    reset=true;steps=0;dirty=true;inspect?.refresh()
  }
  byId('replay').onclick=()=>{
    restart()
    if(paused)byId('pause').click()
  }
  groupSize.onchange=()=>{
    party=Number(groupSize.value)
    resetCamera()
    const url=new URL(location.href)
    url.searchParams.set('party',party)
    history.replaceState(null,'',url)
    byId('replay').click()
  }
  for(const id of ['wharf','titan'])byId(id).onclick=()=>{
    if(titan===(id==='titan'))return
    titan=!titan;resetCamera();dress()
    restart()
    const url=new URL(location.href);url.searchParams.set('scene',id);url.searchParams.set('view',view.value);history.replaceState(null,'',url)
  }
  new ResizeObserver(()=>{
    const ratio=Math.min(stage?1:1.5,devicePixelRatio,1.5,1600/Math.max(canvas.clientHeight,canvas.clientWidth))
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }).observe(canvas)
  let rate=stage?2:1
  byId('rate').onclick=()=>{rate=rate===2?1:2;byId('rate').textContent=rate+'×'}
  let last=0,reset=true,pending=0,frames=0
  let steps=0
  inspect=standing?null:inspector({device,canvas,city,crowd,visible,
    cable:(i,remove)=>{
      const data=remove?[0,0,0,0]:[i,1,0,0]
      device.queue.writeBuffer(city,plaza.strip*16,new Float32Array(data))
      inspect.refresh()
    },
    current:i=>({titan,party,arm:arms&&cafeSides[cast[i].id],view:view.value,look:lookAt(i)}),
    invalidate:()=>{dirty=true},
    locate:(x,z,y)=>{centerX=x;focus=z;aim=y;distance=3.95;pitch=.16;dirty=true}})
  byId('roster').hidden=standing
  function frame(now){
    if(canvas.dataset.failed)return
    requestAnimationFrame(frame)
    if(!depth||document.hidden||pending>=2)return
    const dt=paused?0:Math.min(.08,(now-last)/1000)*rate;last=now
    if(paused&&!dirty)return
    const enc=device.createCommandEncoder()

    // All walkers experience the same gravity, time and damping. Only
    // the start ages differ. Encounters affect motor effort on the GPU.
    steps+=dt*stanceHz
    const elapsed=Math.floor(steps)
    steps=reset?0:steps-elapsed
    const lens=camera()
    lens[15]=reset?0:elapsed/stanceHz
    device.queue.writeBuffer(city,0,lens)
    if(ensemble)ensemble.step(enc,elapsed,reset,attention?.exits)
    else{
      crowd.forEach(({world,p},i)=>{
        const ticks=reset?25+(i*71)%211:elapsed
        if(ticks){
          world.command(0,{ticks,reset,swing:p.swing,pace:p.pace,depth:p.depth,support:chestSupport(p.form,'walk')})
          world.upload();world.encode(enc)
        }
        enc.copyBufferToBuffer(world.bodies,28*4,hips,i*16,16)
      })
      arms?.encode(enc,elapsed,reset)
      const step=enc.beginComputePass()
      step.setPipeline(routing);step.setBindGroup(0,route);step.dispatchWorkgroups(1);step.end()
    }
    if(walking){
      ensemble.copyHips(enc,hips)
      attention?.step(enc,closeLook())
      if(view.value!=='all'&&!closeLook())track(enc)
    }
    visible.encode(enc)
    fit?.encode(enc,crowd)
    const shadows=enc.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:walkers.shadow,depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}})
    shadows.setPipeline(light);shadows.setBindGroup(0,crowd[0].group)
    shadows.setVertexBuffer(0,architecture);shadows.draw(count)
    for(let i=0;i<crowd.length;i++){
      shadows.setBindGroup(0,crowd[i].group);crowd[i].body.cast(shadows,visible.args,i*drawStride+20)
    }
    shadows.end()
    const pass=enc.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),clearValue:[.5,.69,.9,1],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    pass.setBindGroup(0,crowd[0].group);pass.setBindGroup(1,crowd[0].body.textures);pass.setBindGroup(2,signs)
    pass.setPipeline(sky);pass.draw(3)
    pass.setPipeline(wall);pass.setVertexBuffer(0,architecture);pass.draw(count)
    for(let i=0;i<crowd.length;i++){
      pass.setBindGroup(0,crowd[i].group);crowd[i].body.draw(pass,false,visible.args,i*drawStride)
    }
    if(trace&&view.value==='side')trace(pass,crowd)
    pass.end()
    const monitor=attention?.sample(enc,now,dirty||reset,closeLook())
    const observe=inspect?.encode(enc,now,dirty||reset)
    const readout=ensemble?ensemble.sample(enc,now,reset||paused):readArms?.(enc,now,reset||paused)
    device.queue.submit([enc.finish()])
    readout?.().catch(showError)
    observe?.().catch(showError)
    monitor?.().catch(showError)
    pending++;dirty=reset=false
    const scene=sceneName()
    device.queue.onSubmittedWorkDone().then(()=>{
      pending--;if(canvas.dataset.failed)return
      if(!frames)document.body.style.backgroundImage=''
      canvas.dataset.scene=scene;canvas.dataset.frames=++frames
      message.hidden=true
    })
  }
  requestAnimationFrame(frame)
}
start().catch(showError)
