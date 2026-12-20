import {makeStance,stanceHz,stanceLayout} from '../src/engine/characters/reflex-balance.js'
import {bindStance,fieldLayout} from '../src/engine/characters/reflex-bind.js'
import {regionIds,regionDepths} from '../src/engine/characters/reflex-tissue.js'
import {applyHeathForm} from '../src/engine/characters/heath-forms.js'
import {surfaceCode} from './heath-surface.mjs'

const code=stanceLayout+fieldLayout+/* wgsl */`
struct Lens { scale:vec2f, yaw:f32, mode:f32, aim:vec2f, selected:f32, pitch:f32 }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<uniform> lens:Lens;
@group(0) @binding(2) var<storage,read> records:array<Record>;
fn view()->mat3x3f{
  let a=lens.yaw;let b=lens.pitch;
  let right=vec3f(cos(a),0,-sin(a));let eye=vec3f(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return mat3x3f(right,cross(eye,right),eye);
}
fn proj(p:vec3f)->vec4f{
  let v=transpose(view())*(p-vec3f(lens.aim,0));
  return vec4f(v.xy*lens.scale,.5-.25*v.z,1);
}
fn shade(n:vec3f,c:vec3f,ao:f32)->vec3f{
  let l=normalize(vec3f(.65,.73,.48));
  let fill=vec3f(.36,.52,.54);
  let diffuse=c*(vec3f(.12,.139,.15)+fill*.27*(1.-n.x)+vec3f(1.08,.89,.71)*max(0.,dot(l,n)+.13));
  let rim=pow(max(0.,dot(n,normalize(vec3f(-.81,.36,-.5)))),3.)*vec3f(.39,.84,.77);
  let gloss=pow(max(0.,dot(normalize(l+vec3f(0,0,1)),n)),35.)*.21;
  return pow(max(vec3f(0),ao*(diffuse+rim+gloss)),vec3f(.48));
}
const quad=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(1,1),vec2f(-1,1),vec2f(-1,-1));
struct Flat { @builtin(position) pos:vec4f, @location(0) xy:vec2f }
@vertex fn space(@builtin(vertex_index)i:u32)->Flat{
  let q=quad[i];return Flat(vec4f(q,.999,1.),q/lens.scale);
}
@fragment fn stage(f:Flat)->@location(0) vec4f{
  let v=view();
  let o=v*vec3f(f.xy,0)+vec3f(lens.aim,0);
  var col=mix(vec3f(.032,.077,.083),vec3f(.158,.242,.241),exp(-1.3*dot(f.xy,f.xy)));
  let p=o-o.y/v[2].y*v[2];
  let grid=abs(fract(p.xz*5.+.5)-.5)/max(fwidth(p.xz*5.),vec2f(.001));
  let edge=1.-min(1.,min(grid.x,grid.y));
  let fall=bodies[0].rate.w;
  let foot=bodies[0].ankle.xy;
  let load=bodies[0].load;
  if(o.y/v[2].y<2.){
    let d=p.xz-vec2f(foot.x,0);
    let local=vec2f(d.x,abs(d.y)-.085);
    let wash=exp(-dot(p.xz,p.xz)*.7);
    col=mix(col,vec3f(.1,.18,.191)+.053*edge,exp(-.28*p.z*p.z));
    col+=vec3f(.049,.058,.04)*wash;
    let shadow=(local-vec2f(.03,0))*vec2f(5.4,13.);
    col*=1.-.83*exp(-dot(shadow,shadow));
    for(var k=0u;k<2u;k++){
      let x=rot(bodies[0].angle.x,vec2f(select(-.072,.176,k==1u),-FLOOR)).x;
      let r=length((local-vec2f(x,0))*vec2f(1.25,1.));
      col+=vec3f(.85,.48,.12)*exp(-650.*r*r)*clamp(load[k]/430.,0.,1.);
    }
    let line=abs(d.x-load.w);
    col+=vec3f(.31,.91,.79)*(1.-smoothstep(.001,.004,line))*(1.-smoothstep(.15,.16,abs(d.y)))*step(5.,load.x+load.y);
  }
  col+=vec3f(.33,.052,.014)*fall*min(1.,dot(f.xy,f.xy));
  return vec4f(col,1);
}

struct Surface { @builtin(position) pos:vec4f, @location(0) normal:vec3f, @location(1) paint:vec4f }
@vertex fn atlas(@location(0) point:vec4i,@location(1) norm:vec4f)->Surface{
  let tag=u32(point.w);let material=tag/4u;let link=tag%4u;
  let isBone=material==0u||material==11u||material==12u;
  if(lens.mode==1.&&!isBone&&material!=4u){return Surface(vec4f(2,2,2,1),vec3f(0),vec4f(0));}
  let s=bodies[0];let q=segmentAngle(s);let a=s.ankle.xy;
  var p=vec3f(point.xyz)*.0001;
  var lower=select(1.,0.,link==0u);
  var thigh=select(0.,1.,material==12u);
  var upper=select(0.,1.,link==2u);
  if(link==3u){
    lower=smoothstep(-.035,.07,p.y);
    thigh=smoothstep(.366,.487,p.y);
    upper=smoothstep(.73,1.,p.y);
  }
  var c=select(vec3f(.75,.64,.43),vec3f(.47,.084,.054),!isBone);
  if(material==2u||material==4u){c=vec3f(.76,.61,.47);}
  if(material>=5u&&material<=10u){
    let j=material-5u;
    let intensity=muscleActivity(s,j);
    c=mix(vec3f(.66,.108,.055),vec3f(1.,.74,.092),min(1.,2.65*intensity));
    let ratio=clamp(restLength(j)/muscleLength(s,j),.86,1.18);
    let level=array<vec4f,6>(vec4f(-.023,.204,.196,.078),vec4f(.019,.173,.19,.1),
      vec4f(-.056,.86,.15,.093),vec4f(.02,.96,.16,.075),
      vec4f(.033,.631,.19,.101),vec4f(-.023,.544,.118,.116))[j];
    let f=max(0.,1.-pow(abs((p.y-level.y)/level.z),2.));
    let dr=(sqrt(ratio)-1.)*f;
    p.x+=dr*(p.x-level.x);
    p.z+=dr*(p.z-sign(p.z)*level.w);
  }
  let distal=a+mix(rot(q.x,p.xy),rot(q.y,p.xy),lower);
  let femur=s.knee.zw+rot(q.z,p.xy-KNEE);
  var world=mix(mix(distal,femur,thigh),s.posture.xy+rot(q.w,p.xy-vec2f(0,LEG)),upper);
  var n=rot(mix(mix(mix(q.x,q.y,lower),q.z,thigh),q.w,upper),norm.xy);
  if(material==11u||material==9u||material==13u){
    let pat=s.patella;
    let weight=select(smoothstep(.376,.402,p.y)*(1.-smoothstep(.441,.518,p.y)),1.,material==11u);
    world=mix(world,pat.xy+capRotate(pat.zw,p.xy-APEX),weight);
    n=mix(n,capRotate(pat.zw,norm.xy),weight);
  }
  if(material==9u||material==5u||material==7u){
    let site=select(select(0u,1u,material==5u),4u,material==7u);
    var layer=s.thighTissue.inner;
    if(site==1u){layer=s.calfTissue.inner;}
    if(site==4u){layer=s.upperTissue[2].inner;}
    let delta=region(p,site)*tissueMotion(p,site,layer,select(q.z,q.y,site==1u));
    world+=delta.xy;p.z+=delta.z;
  }
  return Surface(proj(vec3f(world,p.z)),transpose(view())*vec3f(n,norm.z),vec4f(c,norm.w));
}
@fragment fn paint(f:Surface,@builtin(front_facing) face:bool)->@location(0) vec4f{
  let n=normalize(f.normal);
  return vec4f(shade(select(-n,n,face),f.paint.rgb,f.paint.w),1.);
}

// The inverse transform maps a view ray to the unit sphere. Its signed
// distance is |p|-1. Use the exact first root, or integrate the projected
// Gaussian with the same centre, orientation and covariance.
struct Cloud { @builtin(position) pos:vec4f, @location(0) o:vec3f,
  @location(1) d:vec3f, @location(2) dx:vec3f,@location(3) dy:vec3f,@location(4) colour:vec3f }
fn local(q:vec4f,v:vec3f)->vec3f{return v+2.*cross(q.xyz,cross(q.xyz,v)-q.w*v);}
@vertex fn cloud(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Cloud{
  let r=records[j];let halfAxis=r.sigma.xyz*2.;
  let q=r.rotation;let v=view();
  let a=mat3x3f(local(q,v[0]),local(q,v[1]),local(q,v[2]));
  let uv=quad[i]*vec2f(length(a[0]*halfAxis),length(a[1]*halfAxis))*select(1.,1.65,lens.mode==3.);
  let p=proj(r.center.xyz)+vec4f(uv*lens.scale,0,0);
  return Cloud(p,(a*vec3f(uv,0))/halfAxis,a[2]/halfAxis,a[0]/halfAxis,a[1]/halfAxis,r.paint.rgb);
}
struct Shade { @location(0) rgba:vec4f,@builtin(frag_depth) depth:f32 }
@fragment fn field(f:Cloud)->Shade{
  let a=dot(f.d,f.d);
  let t=-dot(f.o,f.d)/a;
  let p=f.o+t*f.d;
  let r2=dot(p,p);
  if(lens.mode==3.){
    let w=.71*exp(-2.*r2);
    return Shade(vec4f(sqrt(f.colour)*w,w),.5);
  }
  if(r2>1.){discard;}
  let root=t+sqrt((1.-r2)/a);
  let n=f.o+root*f.d;
  let normal=normalize(vec3f(dot(n,f.dx),dot(n,f.dy),dot(n,f.d)));
  return Shade(vec4f(shade(normal,f.colour,.92),1),f.pos.z-root*.25);
}

// Force paths and moment arms in the plane of action. Only a visual
// offset toward the camera separates the two legs in this inspection.
@vertex fn pathLine(@builtin(vertex_index)i:u32,@builtin(instance_index)j:u32)->Surface{
  let pair=jointPair(j,segmentAngle(bodies[0]));
  let r=route(j,pair.x,pair.y);
  let origin=jointOrigin(j,bodies[0]);
  let k=i/6u;
  var a=pathPoint(r,f32(k)/32.);
  var b=pathPoint(r,f32(k+1u)/32.);
  var col=select(vec3f(.1,.85,.86),vec3f(1.,.61,.17),(j%2u==0u)!=(j>=4u));
  if(k==32u){
    let axis=normalize(select(r.b,r.d,r.arc==0.)-r.a);
    a=vec2f(0);b=r.a-axis*dot(axis,r.a);
    col=vec3f(1,.93,.72);
  }
  let uv=quad[i%6u];
  let w=select(.0028,.0048,lens.selected==f32(j+1u));
  let frac=min(1.,(f32(k)+.5+.5*uv.x)/32.);
  let z=select(pathDepth(r,frac),r.z.x,k==32u);
  let point=origin+mix(a,b,.5+.5*uv.x)+uv.y*w*normalize(cw(b-a));
  var loc=proj(vec3f(point,z));
  loc.z=.01;
  return Surface(loc,vec3f(0,0,1),vec4f(col,1));
}
@fragment fn ink(f:Surface)->@location(0) vec4f{return f.paint;}
${surfaceCode}
`

const $=id=>document.getElementById(id)
const canvas=$('balance')
const options=new URLSearchParams(location.search)
const demo=options.get('demo')==='1'
function fault(message){$('status').hidden=false;$('status').textContent=message;canvas.dataset.failed='true'}

async function start(){
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)return fault('This live muscle experiment needs WebGPU. Try a current Chrome or Edge browser with hardware acceleration enabled.')
  const device=await adapter.requestDevice()
  device.lost.then(()=>fault('GPU connection lost. Reload to restart the simulation.'))
  device.onuncapturederror=e=>fault(e.error.message)
  const context=canvas.getContext('webgpu'),format=navigator.gpu.getPreferredCanvasFormat()
  context.configure({device,format})
  const module=device.createShaderModule({code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const lens=device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  const layout=device.createBindGroupLayout({entries:['read-only-storage','uniform','read-only-storage','read-only-storage'].map((type,binding)=>
    ({binding,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type}}))})
  async function loadWorld(massKg){
    const world=await makeStance(device,1,{massKg})
    const rig=await bindStance(device,world.bodies)
    const group=device.createBindGroup({layout,entries:[world.bodies,lens,rig.records,world.commands].map((buffer,binding)=>({binding,resource:{buffer}}))})
    return {world,rig,group}
  }
  const worlds=new Map([[74,loadWorld(74)]])
  let {world,rig,group}=await worlds.get(74)
  const pipe=device.createPipelineLayout({bindGroupLayouts:[layout]})
  const skin=[{arrayStride:12,attributes:[{shaderLocation:0,format:'sint16x4',offset:0},{shaderLocation:1,format:'snorm8x4',offset:8}]}]
  function pipeline(vertex,fragment,buffers=[],add=false){
    const sum={srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'}
    return device.createRenderPipelineAsync({layout:pipe,vertex:{module,entryPoint:vertex,buffers},
      fragment:{module,entryPoint:fragment,targets:[{format,blend:add?{color:sum,alpha:sum}:undefined}]},
      depthStencil:{format:'depth24plus',depthWriteEnabled:!add,depthCompare:add?'always':'less-equal'}})
  }
  const [floor,atlas,line,solid,splats,cover]=await Promise.all([pipeline('space','stage'),pipeline('atlas','paint',skin),
    pipeline('pathLine','ink'),pipeline('cloud','field'),pipeline('cloud','field',[],true),pipeline('envelope','glaze',skin)])
  const meshes=new Map()
  const depths=Object.fromEntries(regionIds.map(id=>[id,1]))
  function buffer(data,usage){
    const b=device.createBuffer({size:data.byteLength,usage:usage|GPUBufferUsage.COPY_DST})
    device.queue.writeBuffer(b,0,data)
    return b
  }
  let depth,reset=true,paused=false,last=0,remainder=0,kick=0,stimulus=0,pulse=0,strength=.2,mode=0,zoom=0
  let angle=demo ? .91 : .66,pitch=.10,drag,dirty=true
  $('form').value=options.get('form')==='F'?'F':'M'
  if(demo||options.get('view')==='tissue'){
    mode=4
    $('mode').value='4'
    $('tissues').hidden=false
    if(demo)Object.assign(depths,{chest:1.55,arm:1.45,glutes:1.3,abdomen:1.3,jaw:1.25})
  }
  function resize(){
    const d=Math.min(devicePixelRatio,1.6,1550/Math.max(1,canvas.clientHeight))
    canvas.width=Math.max(1,Math.round(d*canvas.clientWidth));canvas.height=Math.max(1,Math.round(d*canvas.clientHeight))
    depth?.destroy()
    depth=device.createTexture({size:[canvas.width,canvas.height],format:'depth24plus',usage:GPUTextureUsage.RENDER_ATTACHMENT})
    dirty=true
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  function pause(p){paused=p;$('stop').textContent=$('pause').textContent=paused?'Resume':'Pause';last=0}
  $('stop').onclick=()=>pause(!paused)
  $('layer').onclick=()=>{
    mode=mode===4?0:4
    $('layer').textContent=mode===4?'Anatomy':'Soft tissue'
    dirty=true
  }
  $('lab').onclick=()=>{$('lab').href='./reflex.html?view=tissue&form='+$('form').value}
  function restart(){reset=true;stimulus=pulse=kick=remainder=0;pause(false)}
  $('reset').onclick=restart
  $('mass').onchange=async()=>{
    const kg=+$('mass').value
    if(!worlds.has(kg))worlds.set(kg,loadWorld(kg))
    const next=await worlds.get(kg)
    if(kg!==+$('mass').value)return
    ;({world,rig,group}=next)
    restart()
  }
  $('form').onchange=()=>{dirty=true}
  $('pause').onclick=()=>pause(!paused)
  $('feedback').onchange=restart
  $('surface').onchange=restart
  $('speed').onchange=()=>{last=0}
  const shove=sign=>{kick+=sign*Number($('power').value);pause(false)}
  $('backward').onclick=()=>shove(-1)
  $('forward').onclick=()=>shove(1)
  $('power').oninput=()=>{$('force').textContent=$('power').value+' N·s'}
  $('mode').onchange=()=>{mode=+$('mode').value;$('tissues').hidden=mode!==4;dirty=true}
  function showDepth(){
    const id=$('site').value
    $('thickness').value=depths[id]
    $('millimetres').textContent=(1000*regionDepths[regionIds.indexOf(id)]*depths[id]).toFixed(1)+' mm'
  }
  $('site').onchange=showDepth
  $('thickness').oninput=()=>{
    depths[$('site').value]=Number($('thickness').value)
    showDepth()
    if(paused){
      world.command(0,{depth:depths})
      world.upload()
    }
    dirty=true
  }
  showDepth()
  $('region').onchange=()=>{zoom=+$('region').value;dirty=true}
  for(const b of document.querySelectorAll('[data-stimulus]')){
    b.onclick=()=>{stimulus=+b.dataset.stimulus;strength=.2;pulse=18;pause(false)}
  }
  $('bend').onclick=()=>{stimulus=6;strength=.7;pulse=stanceHz;pause(false)}
  canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,angle,pitch};canvas.setPointerCapture(e.pointerId)}
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onpointermove=e=>{
    if(!drag)return
    angle=drag.angle+(e.clientX-drag.x)*.009
    pitch=Math.max(.015,Math.min(.65,drag.pitch+(e.clientY-drag.y)*.005))
    dirty=true
  }
  canvas.onkeydown=e=>{
    if(!demo&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))shove(e.key==='ArrowRight'?1:-1)
    else if(e.key===' ')pause(!paused)
    else return
    e.preventDefault()
  }
  let pending=0,demoTick=0
  // Repeat only excitation and external impulses. No pose, root or
  // velocity reset between exercises. Split at exact physics ticks.
  const cycle=[72,312,1008,1752,2520]
  async function frame(t){
    if(canvas.dataset.failed)return
    requestAnimationFrame(frame)
    if(pending>=2||document.hidden)return
    const elapsed=last?Math.min((t-last)*.001,.08):0
    last=t
    if(!paused)remainder+=elapsed*stanceHz*Number($('speed').value)
    let ticks=reset?1:paused?0:Math.min(pulse||24,Math.floor(remainder))
    if(demo&&ticks&&meshes.size===4){
      if(demoTick===72){stimulus=6;strength=.7;pulse=240}
      if(demoTick===1008)kick=8
      if(demoTick===1752)kick=-8
      ticks=Math.min(ticks,cycle.find(t=>t>demoTick)-demoTick)
      demoTick=(demoTick+ticks)%2520
    }
    if(!ticks&&!dirty)return
    const encoder=device.createCommandEncoder()
    if(ticks){
      if(!reset)remainder-=ticks
      const control=$('feedback').value
      world.command(0,{reset,ticks,kick,reflex:control==='on',drive:control==='off'?0:1,friction:+$('surface').value,
        stimulus,amplitude:pulse ? strength : 0,depth:depths})
      world.upload();world.encode(encoder)
      kick=0;reset=false;pulse=Math.max(0,pulse-ticks)
    }
    const mesh=meshes.get((mode===4?'cover':'atlas')+$('form').value)
    const draw=!mesh&&(mode<2||mode===4)?2:mode
    if(draw===2||draw===3)rig.encode(encoder)
    const [height,center]=[[demo?2.32:2.15,.89],[.72,.28],[.8,.942],[.58,.533],[.98,1.36],[.60,1.648]][zoom]
    const aspect=canvas.width/canvas.height,sy=Math.min(2/height,2*aspect/(zoom ? .67 : 1.08))
    device.queue.writeBuffer(lens,0,new Float32Array([sy/aspect,sy,angle,draw,.02,center,stimulus,pitch]))
    const pass=encoder.beginRenderPass({
      colorAttachments:[{view:context.getCurrentTexture().createView(),clearValue:[0,0,0,1],loadOp:'clear',storeOp:'store'}],
      depthStencilAttachment:{view:depth.createView(),depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'discard'}})
    pass.setBindGroup(0,group)
    pass.setPipeline(floor);pass.draw(6)
    if(draw<2||draw===4){
      pass.setPipeline(draw===4?cover:atlas);pass.setVertexBuffer(0,mesh.vertex);pass.setIndexBuffer(mesh.index,'uint32')
      pass.drawIndexed(mesh.n)
      if(draw===1){pass.setPipeline(line);pass.draw(33*6,6)}
    }else{
      pass.setPipeline(draw===2?solid:splats);pass.draw(6,rig.count)
    }
    pass.end();device.queue.submit([encoder.finish()])
    pending++;device.queue.onSubmittedWorkDone().then(()=>pending--)
    dirty=false
    canvas.dataset.mode=String(draw)
    canvas.dataset.ready='true'
  }
  requestAnimationFrame(frame)
  async function loadMesh(kind,url){
    const result=await fetch(url)
    if(!result.ok)throw Error('Anatomy failed to load. Reload to try again.')
    const data=await result.arrayBuffer()
    const [version,vertices,n]=new Uint32Array(data,0,4)
    if(version!==1||16+vertices*12+n*4!==data.byteLength)throw Error('Unexpected anatomy data')
    const index=buffer(new Uint32Array(data,16+vertices*12,n),GPUBufferUsage.INDEX)
    for(const form of ['M','F']){
      const points=form==='M'?data:applyHeathForm(data,form)
      meshes.set(kind+form,{vertex:buffer(new Uint8Array(points,16,vertices*12),GPUBufferUsage.VERTEX),index,n})
    }
    dirty=true
  }
  await Promise.all([loadMesh('atlas','./heath-body.bin?v=bc6b4f84'),loadMesh('cover','./heath-envelope.bin?v=e2839fc8')])
  $('status').hidden=true
}
start().catch(e=>fault(e.message))
