import {runPipeline,makeRunners} from '../src/engine/characters/avbd-run.js'
import {beatFloats,beatObservation,beatPipeline,beatStart,makeBeatSkill} from '../src/engine/characters/run-beat.js'
import {bodyHz} from '../src/engine/characters/avbd-body.js'
import {stanceLayout} from '../src/engine/characters/reflex-balance.js'
import {regionIds} from '../src/engine/characters/reflex-tissue.js'
import {humanCode,humanRenderer,lensCode} from './heath-human.mjs'
import {transferCode} from './heath-surface.mjs'
import {ana,mira2} from './heath-presets.mjs'

const drawing=stanceLayout+lensCode+transferCode+/* wgsl */`
fn bodyAt(z:f32)->Body{return bodies[select(0u,1u,z<0.)];}
fn originX()->f32{return bodies[0].posture.x;}
fn view()->mat3x3f{
  let a=lens.yaw;let b=lens.pitch;
  let right=vec3f(cos(a),0,-sin(a));let eye=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return mat3x3f(right,cross(eye,right),eye);
}
fn proj(p:vec3f)->vec4f{
  let v=transpose(view())*(p-vec3f(lens.aim,0)-vec3f(originX(),0,0));
  return vec4f(v.xy*lens.scale,.5-.08*v.z,1);
}
struct Track { @builtin(position) pos:vec4f, @location(0) xyz:vec3f }
@vertex fn terrain(@builtin(vertex_index) i:u32)->Track{
  let q=array<vec2f,3>(vec2f(-1.,-1.),vec2f(3.,-1.),vec2f(-1.,3.))[i];
  return Track(vec4f(q,.999,1.),vec3f(q/lens.scale,0.));
}
`+humanCode+/* wgsl */`
// Invert the same orthographic camera on the y=0 contact plane. Track
// markings have fixed world coordinates, including when the camera orbits.
@fragment fn trackSurface(f:Track)->@location(0) vec4f{
  let camera=view();
  let eye=camera[2];
  let o=camera*f.xyz+vec3f(lens.aim,0.)+vec3f(originX(),0.,0.);
  let p=o-eye*(o.y/eye.y);
  let along=p.x+bodies[0].supportPoint.x;
  let dist=length(p.xz-vec2f(originX(),0.));
  let grain=fract(52.982*fract(dot(f.pos.xy,vec2f(.06711,.00584))));
  let haze=clamp(.46+.54*f.xyz.y*lens.scale.y,0.,1.);
  let sky=mix(vec3f(.86,.83,.73),vec3f(.43,.62,.68),haze);
  let far=mix(vec3f(.19,.32,.30),sky,smoothstep(-.53,.03,f.xyz.y+.012*cos(f.xyz.x*4.)));
  let stripe=abs(fract(p.z/1.22)-.5)*1.22;
  let x=abs(fract(along+.5)-.5);
  let dx=max(.001,fwidth(along));
  let dz=max(.001,fwidth(p.z));
  let line=1.-smoothstep(.017,.018+dz,stripe);
  let mark=(1.-smoothstep(.009,.01+dx,x))*(1.-smoothstep(.08,.09+dz,stripe));
  let band=1.-smoothstep(.015,.016+dx,abs(fract(along*.2+.5)-.5)*5.);
  let sand=mix(vec3f(.62,.30,.215),vec3f(.74,.365,.247),smoothstep(0.,.08,.65-abs(p.z)));
  let paint=max(line,max(mark,band*.63));
  let track=mix(sand,vec3f(.985,.917,.797),paint);
  let light=lit(p,vec3f(0,1,0));
  var contact=0.;
  for(var i=0u;i<2u;i++){
    let a=bodies[i].ankle.xy;
    let r=(p.xz-vec2f(a.x+.044,select(WIDTH,-WIDTH,i==1u)))*vec2f(7.2,16.);
    contact+=exp(-dot(r,r)-18.*max(0.,a.y-.082));
  }
  let shaded=track*mix(vec3f(.54,.61,.69),vec3f(1.),light)*(1.-.48*min(1.,contact));
  let field=mix(shaded,vec3f(.23,.37,.315),smoothstep(2.9,3.1,abs(p.z)));
  let fog=smoothstep(2.6,5.7,dist)*smoothstep(.2,1.,o.y/eye.y);
  return vec4f(mix(field,far,fog)+.024*(grain-.5),1.);
}
`

const $=id=>document.getElementById(id)
const canvas=$('run'),query=new URLSearchParams(location.search)
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
let failed=false
function failure(message){
  if(failed)return
  failed=true
  canvas.dataset.failed='true'
  const status=$('message')
  status.hidden=false
  status.textContent=message
  const retry=document.createElement('button')
  retry.textContent='Retry simulation'
  retry.onclick=()=>location.reload()
  status.append(retry)
}
async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)return failure('Running requires WebGPU in this browser.')
  const device=await adapter.requestDevice()
  device.lost.then(()=>failure('The GPU connection was interrupted.'))
  device.onuncapturederror=e=>failure(e.error.message)
  const context=canvas.getContext('webgpu')
  const format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format,alphaMode:'opaque'})
  const buffer=(data,usage)=>{
    const b=device.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(b,0,data);return b
  }
  const lens=buffer(new Float32Array(24),GPUBufferUsage.UNIFORM)
  const settings=buffer(new Float32Array(16),GPUBufferUsage.STORAGE)
  const layout=device.createBindGroupLayout({entries:[0,1,3].map(binding=>({binding,
    visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,
    buffer:{type:binding===1?'uniform':'read-only-storage'}}))})
  const module=device.createShaderModule({code:drawing,label:'Running track'})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.lineNum+' '+e.message).join('\n'))
  const physics=await runPipeline(device)
  const renderer=await humanRenderer(device,module,layout,format,buffer,false,null,{pixel:'trackSurface',vertices:3})
  const mesh=await renderer.load('F')
  const controller=query.get('control')==='baseline'?0:1
  let bpm=Number(query.get('bpm')),skill
  const rhythm=controller&&query.has('bpm')
  if(rhythm)beatStart({bpm})
  const timing=rhythm?await beatPipeline(device):null
  const read=device.createBuffer({size:176+(rhythm?beatFloats*4:0),usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  let sim,person,group,depth,epoch=0,paused=false,drive=1,tick=0,clock=0,last=0,push=0
  let dirty=true,rate=1,waiting=0,observing=false,nextRead=0,stopped=false
  let yaw=.29,pitch=.14,zoom=1
  const paces={easy:2.4,steady:2.65,fast:2.9}
  let pace=2.65
  function requestPace(id){
    pace=paces[id]
    query.set('pace',id)
    history.replaceState(null,'','?'+query)
    for(const name of Object.keys(paces))$(name).setAttribute('aria-pressed',String(id===name))
    canvas.dataset.pace=id
  }
  $('pace').hidden=!controller
  let latest
  function showLanding(observation){
    latest=observation
    const marker=$('timing').querySelector('i')
    marker.hidden=!observation?.intervals
    canvas.dataset.rhythm=observation?.status??'listening'
    if(marker.hidden){
      $('offset').textContent='–'
      $('foot').textContent=observation?.foot?'beat one':'listening'
      return
    }
    const ms=observation.lateMS,amount=Math.round(Math.abs(ms))
    $('offset').textContent=amount>999?(amount/1000).toFixed(1)+' s':amount+' ms'
    $('foot').textContent=observation.foot+' · '+(!amount?'on time':ms>0?'late':'early')
    $('timing').style.setProperty('--mark',50+clamp(ms*bodyHz/1000,-10,10)*4.2+'%')
  }
  if(rhythm){
    $('distance').parentElement.hidden=true
    $('timing').hidden=false
    $('pace').classList.add('rhythm')
    $('pace').setAttribute('aria-label','Requested footfalls per minute')
    $('pace').querySelector('span').hidden=false
    const beats={easy:202,steady:208,fast:216,limit:240}
    function select(value){
      beatStart({bpm:value})
      if(value!==bpm){
        if(failed||stopped)return false
        epoch++;skill.cue(0,value);showLanding();nextRead=0;dirty=true
        bpm=value
      }
      beats.steady=[202,208,216,240].includes(value)?208:value
      $('steady').textContent=String(+beats.steady.toFixed(2))
      canvas.dataset.bpm=String(value)
      query.delete('pace');query.set('bpm',value)
      history.replaceState(null,'','?'+query)
      for(const [id,target] of Object.entries(beats))$(id).setAttribute('aria-pressed',String(value===target))
      return true
    }
    for(const [id,value] of Object.entries(beats)){
      $(id).hidden=false;$(id).textContent=String(value)
      $(id).onclick=()=>select(beats[id])
    }
    select(bpm)
    // A scene can issue a cue and sample the latest completed observation.
    // No private buffers, actuator overrides or extra GPU reads.
    window.lucidBeat=Object.freeze({
      cue(value){
        if(failed||stopped)return false
        return select(value)
      },
      observe(){
        return {person:person.id,tick:Number(canvas.dataset.tick),bpm,foot:null,intervals:0,
          lateMS:null,status:'listening',...latest,...(failed?{status:'device lost'}:{})}
      }
    })
  }else if(controller){
    for(const id of Object.keys(paces))$(id).onclick=()=>requestPace(id)
    requestPace(Object.hasOwn(paces,query.get('pace'))?query.get('pace'):'steady')
  }
  canvas.dataset.control=controller?'learned':'baseline'

  function pause(value){
    paused=value;last=0
    if(paused)nextRead=0
    $('pause').textContent=paused?'Resume':'Pause'
  }
  function hint(text){
    $('hint').hidden=!text
    $('hint').firstElementChild.textContent=text
  }
  function motors(on){
    drive=+on
    $('drive').textContent=on?'Muscles on':'Muscles off'
    $('drive').setAttribute('aria-pressed',String(on))
  }
  function restart(){
    epoch++;sim.reset();tick=clock=push=nextRead=0;dirty=true;stopped=false
    if(skill){skill.reset([{bpm}]);showLanding()}
    pause(false);motors(true);hint('')
    canvas.dataset.stopped='false';canvas.dataset.tick='0'
    for(const key of ['speed','distance','flight'])$(key).textContent='–'
  }
  function choose(actor){
    person=actor
    skill?.destroy()
    sim?.destroy()
    sim=makeRunners(device,physics,[actor])
    if(rhythm)skill=makeBeatSkill(device,timing,sim,[{bpm}])
    mesh.wear(actor.look,actor.id)
    device.queue.writeBuffer(settings,8*4,new Float32Array(regionIds.map(key=>actor.depth[key])))
    group=device.createBindGroup({layout,entries:[sim.bodies,lens,null,settings].flatMap((b,binding)=>
      b?[{binding,resource:{buffer:b}}]:[])})
    for(const id of ['ana','mira2'])$(id).setAttribute('aria-pressed',String(actor.id===id))
    query.set('person',actor.id)
    history.replaceState(null,'','?'+query)
    canvas.dataset.person=actor.id
    restart()
  }
  $('ana').onclick=()=>choose(ana)
  $('mira2').onclick=()=>choose(mira2)
  $('pause').onclick=()=>stopped?restart():pause(!paused)
  $('restart').onclick=restart
  $('push').onclick=()=>{
    if(stopped)return
    push=-10;pause(false);hint('Shoulder push · 10 N·s')
  }
  $('drive').onclick=()=>{
    if(stopped)return restart()
    motors(!drive);pause(false);hint(drive?'':'Gravity and passive limits only')
  }
  $('rate').onclick=()=>{
    rate=rate===1 ? .5 : rate===.5 ? .25 : 1
    $('rate').textContent=rate===1?'1×':rate===.5?'½×':'¼×'
  }
  const touches=new Map()
  const span=()=>{const [a,b]=touches.values();return Math.max(4,Math.hypot(a.x-b.x,a.y-b.y))}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,e)
  }
  canvas.onpointermove=e=>{
    const p=touches.get(e.pointerId)
    if(!p)return
    const distance=touches.size===2?span():0
    touches.set(e.pointerId,e)
    if(distance)zoom=clamp(zoom*span()/distance,.6,2.7)
    else{
      yaw+=(e.x-p.x)*.008
      pitch=clamp(pitch+(e.y-p.y)*.005,.06,.65)
    }
    dirty=true
  }
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>touches.delete(e.pointerId)
  canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-.001*e.deltaY),.6,2.7);dirty=true}
  canvas.ondblclick=()=>{yaw=.29;pitch=.14;zoom=1;dirty=true}
  let available=1
  function resize(){
    const bar=document.querySelector('footer').getBoundingClientRect()
    available=Math.max(.35,2*bar.top/canvas.clientHeight-1)
    const scale=Math.min(devicePixelRatio,1.6,1350/Math.max(1,canvas.clientWidth,canvas.clientHeight))
    canvas.width=Math.max(1,canvas.clientWidth*scale);canvas.height=Math.max(1,canvas.clientHeight*scale)
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }
  resize();new ResizeObserver(resize).observe(canvas)
  choose(query.get('person')==='mira2'?mira2:ana)
  async function observe(stamp){
    try{
      await read.mapAsync(GPUMapMode.READ)
      if(stamp!==epoch||failed)return
      const f=new Float32Array(read.getMappedRange())
      canvas.dataset.tick=String(f[39])
      $('speed').textContent=f[37].toFixed(2)
      $('distance').textContent=(Math.abs(f[36])<.05?0:f[36]).toFixed(1)
      $('flight').textContent=f[41]?String(Math.round(1000*f[41]/bodyHz)):'–'
      if(skill)showLanding(beatObservation(f.subarray(44),f[11]))
      if(f[11]){
        stopped=true;pause(true);$('pause').textContent='Restart'
        canvas.dataset.stopped='true'
        hint('Support lost · simulation stopped')
      }
    }catch{failure('The GPU connection was interrupted.')}
    finally{if(read.mapState==='mapped')read.unmap();observing=false}
  }
  let hintUntil=0
  function frame(time){
    if(failed)return
    requestAnimationFrame(frame)
    if(document.hidden){last=0;return}
    if(waiting>=2)return
    if(!paused&&last)clock+=Math.min(.05,(time-last)*.001)*bodyHz*rate
    last=time
    const steps=tick===0?1:paused?0:Math.min(6,Math.floor(clock))
    // If a read is already in flight when the user pauses, publish the
    // final visible tick as soon as the one staging buffer is free.
    const finalRead=paused&&!observing&&!stopped&&Number(canvas.dataset.tick)!==tick
    if(!steps&&!dirty&&!finalRead)return
    const aspect=canvas.width/canvas.height
    // Leave the head and the planted foot clear of the controls in short
    // phone windows too, accounting for the safe area of the home bar.
    const size=zoom*Math.min(aspect*2/1.92,2/2.42,available/1.06)
    device.queue.writeBuffer(lens,0,Float32Array.of(size/aspect,size,yaw,12,.06,.80,0,pitch,
      ...person.shape,1,1,person.face,1))
    const encoder=device.createCommandEncoder()
    if(steps){
      if(tick)clock-=steps
      sim.command([{drive,kick:push,at:tick,controller,pace}])
      if(push){hintUntil=time+1000;push=0}
      if(hintUntil&&time>hintUntil&&drive){hint('');hintUntil=0}
      const runner=skill??sim
      runner.encode(encoder,steps);tick+=steps
    }
    mesh.light(encoder,group)
    const pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),
      clearValue:[.43,.62,.68,1],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    pass.setBindGroup(0,group);mesh.draw(pass,true);pass.end()
    const sample=finalRead||(!observing&&time>=nextRead)
    if(sample){
      observing=true;nextRead=time+85
      encoder.copyBufferToBuffer(sim.bodies,0,read,0,176)
      if(skill)encoder.copyBufferToBuffer(skill.state,0,read,176,skill.state.size)
    }
    device.queue.submit([encoder.finish()])
    if(sample)observe(epoch)
    waiting++
    device.queue.onSubmittedWorkDone().then(()=>waiting--,()=>failure('The GPU connection was interrupted.'))
    dirty=false
    canvas.dataset.ready='true'
    $('message').hidden=true
  }
  requestAnimationFrame(frame)
}
start().catch(e=>failure(e.message))
