import {writer,firstNote,participantNames,stageBindings,interpret,expression} from './heath-director.mjs'
import {capacity,plaza} from '../src/engine/characters/heath-plaza.js'
import {sceneData} from './heath-promenade.mjs'

// Scene knowledge. A prior can make a visible thing interesting. It
// cannot make a person notice an object through the back of their head.
export const encounters={
  gull:{usual:'wharf',span:1.06,sudden:.21,threat:.02,speed:4.9,altitude:2.22},
  drone:{usual:'titan',span:.65,sudden:.24,threat:.06,speed:4.3,altitude:2.21},
  dragon:{mythical:true,span:3.4,sudden:.75,threat:.58,speed:5.8,altitude:2.87}
}
export function salience(place,{usual,span,sudden,threat,mythical}){
  const unusual=usual===place?0:.24
  return Math.min(1,.07+unusual+.16*Math.min(1,span/3)+.27*sudden+.61*threat+(mythical?.42:0))
}
export function flight(place,kind){
  const e=encounters[kind]
  return [salience(place,e),e.speed,e.altitude,e.span]
}
// One plugin choice lasts at most two seconds of simulation. Nothing
// here can write body state, skip perception, or name a hidden person.
export function suggestion(reply,seen){
  if(!reply||!seen.includes(reply.prefer)||!Number.isFinite(reply.seconds))return null
  return {prefer:reply.prefer,seconds:Math.min(2,Math.max(0,reply.seconds))}
}

// One workgroup owns the plaza. Snapshot the previous *visible* signals,
// then synchronise before independent decisions. Never read a neighbour's
// chosen ID, private plan or current-frame decision to infer their gaze.
export const attentionShader=stage=>sceneData+/* wgsl */`
@group(0) @binding(0) var<storage,read_write> city:Plaza;
@group(0) @binding(1) var<storage,read> pose:array<vec4f,32>;
@group(0) @binding(2) var<storage,read> advice:array<vec2f,16>;
${stage?stageBindings:''}
var<workgroup> eye:array<vec3f,16>;
var<workgroup> showing:array<vec4f,16>;
var<workgroup> incident:vec4f;
var<workgroup> clock:f32;
fn forward(d:vec2f,yaw:f32)->vec2f{
  return cos(yaw)*d+sin(yaw)*vec2f(d.y,-d.x);
}
fn aim(d:vec2f,r:vec3f)->vec2f{
  let side=dot(vec2f(d.y,-d.x),r.xz);
  return vec2f(atan2(side,dot(d,r.xz)+.000001),-atan2(r.y,max(.01,length(r.xz))));
}
fn clear(i:u32,end:vec3f)->bool{
  let ray=end-eye[i];
  for(var k=0u;k<16u;k++){
    let rel=eye[k]-eye[i];
    let along=dot(rel.xz,ray.xz)/max(.0001,dot(ray.xz,ray.xz));
    let diff=rel-along*ray;
    if(along>.04&&along<.96&&diff.y> -.11&&dot(diff.xz,diff.xz)<.0256){return false;}
  }
  return true;
}
@compute @workgroup_size(16)
fn attend(@builtin(local_invocation_index)i:u32){
  let dt=city.forward.w;
  let lane=city.people[i];
  let d=lane.zw;
  let p=pose[i];
  // Actual shoulder location plus an estimate of eye height above it.
  let xy=lane.xy+(p.z+.045)*d;
  eye[i]=vec3f(xy.x,p.w+.247,xy.y);
  let prev=city.social[i];
  let old=city.report[i];
  let state=city.paths[i];
  let head=vec2f(prev.x,city.activity[i].z);
  let sight=head+city.agendas[i].xy;
  let hz=forward(d,sight.x);
  showing[i]=vec4f(hz.x*cos(sight.y),-sin(sight.y),hz.y*cos(sight.y),old.z);
  if(i==0u){
    clock=city.time.y+dt;
    let t=city.incident.w+dt;
    let x=10.-city.flightSpec.y*t;
    incident=vec4f(x,city.flightSpec.z+.014*x*x,3.84+.11*x,t);
    city.incident=incident;
    city.time.x=beltOffset(city.time.x,dt);
    city.time.y=clock;
  }
  workgroupBarrier();
  if(city.access.z==f32(i+1u)){
    city.eye.x+=xy.x;
    city.eye.y+=eye[i].y-1.6;
    city.eye.z+=xy.y;
  }
  if(dt<=0.){return;}
  let bias=select(-9.,advice[i].x,clock<advice[i].y);
  let temperament=fract(.13+f32(i)*.618034);
  let airborne=incident.xyz-eye[i];
  let range=length(airborne);
  let aligned=dot(normalize(airborne),showing[i].xyz);
  let priority=city.flightSpec.x;
  let visible=incident.w<4.85&&range<6.8&&aligned> -.08&&
    dot(d,airborne.xz)> -.13*length(airborne.xz)&&clear(i,incident.xyz);
  let direct=visible&&range<2.05+1.7*temperament+priority*4.6&&aligned>.57-.58*priority;
  var score=.34;
  var chosen= -1.;
  var via= -1.;
  var neighbour= -1.;
  var demo=0.;
  var witness= -1.;
  var best=0.;
  var seen=0u;
  let age=city.agendas[i].w;
  let phase=fract(clock*(.28+.14*temperament)+temperament);
  // An intermittent social glance. Keep a fixation briefly, then release.
  for(var j=0u;j<16u;j++){
    if(j==i){continue;}
    let delta=eye[j]-eye[i];
    let gap=length(delta);
    let ray=delta/max(.001,gap);
    let front=dot(ray.xz,d);
    if(gap>3.35||front<.07||dot(ray,showing[i].xyz)<.04||!clear(i,eye[j])){continue;}
    seen|=1u<<j;
    let point=showing[j];
    let held=old.x==f32(j)&&age<.67;
    let mutual=smoothstep(.81,.99,-dot(ray,point.xyz));
    let pull=.08+.19*(1.-gap/3.35)+.09*mutual+point.w*.6+
      select(0.,.22,phase<.29)+select(0.,.19,held)+select(0.,.36,bias==f32(j));
    if(pull>score){chosen=f32(j);score=pull;}
    // Which other face is this neighbour visibly attending to? Also
    // allow a moving object a little lead for eye/head pursuit latency.
    if(city.access.w>.5){
      let offset=incident.xyz-eye[j];
      let pointed=dot(point.xyz,normalize(offset));
      let glancing=point.y>.115||point.w>.28;
      // A brief glance at something familiar rarely propagates far.
      let curious=range<2.75+1.8*temperament+3.*priority&&
        gap<1.93+priority&&dot(ray,point.xyz)<.85;
      let clarity=pointed+.12*point.w-.018*gap;
      if(visible&&curious&&glancing&&pointed>.92&&clarity>demo){
        demo=clarity;witness=f32(j);
      }
      let signal=point.w+.26*mutual+.13*(1.-gap/3.35);
      if(signal>best){best=signal;neighbour=f32(j);}
    }
  }
  let guided=witness>=0.;
  let sustained=old.x== -2.&&visible;
  if(visible&&(direct||guided||sustained||bias== -2.)){
    let pull=.46+.79*priority+select(0.,.22,guided||sustained)+select(0.,.30,bias== -2.);
    if(pull>score){
      chosen= -2.;
      if(sustained){via=old.y;}else if(!direct&&guided){via=witness;}
    }
  }
  ${stage?interpret:''}
  let own=smoothstep(.68,2.25,abs(pose[16u+i].z));
  var startle=max(own,select(0.,priority*(1.-smoothstep(.24,.94,age)),chosen== -2.&&old.x==chosen));
  if(chosen>=0.){startle=max(startle,.45*showing[u32(chosen)].w);}
  ${stage?expression:''}
  let alarm=mix(old.z,startle,1.-exp(-dt*select(3.,12.,startle>old.z)));
  var demand=vec2f(.037*sin(6.283185*phase),.068);
  if(chosen>=0.){demand=aim(d,eye[u32(chosen)]-eye[i]);}
  if(chosen== -2.){demand=aim(d,airborne);}
  // Eyes arrive first. A damped neck takes over the large rotations.
  let goal=clamp(demand*.79,vec2f(-1.04,-.52),vec2f(1.04,.38));
  let rate=vec2f(prev.y,state.x);
  let k=mix(103.,207.,alarm);
  let velocity=clamp((rate+dt*k*(goal-head))/(1.+dt*(18.+dt*k)),vec2f(-4.),vec2f(4.));
  let turn=head+dt*velocity;
  let eyes=clamp(mix(state.yz,demand,1.-exp(-dt*33.))-turn,vec2f(-.4,-.29),vec2f(.4,.29));
  var reaction=0.;
  if(neighbour>=0.){reaction=showing[u32(neighbour)].w;}
  city.paths[i]=vec4f(velocity.y,turn+eyes,reaction);
  city.social[i]=vec4f(turn.x,velocity.x,0.,1.);
  city.activity[i].z=turn.y;
  city.report[i]=vec4f(chosen,via,alarm,neighbour);
  city.agendas[i]=vec4f(eyes,f32(seen),select(0.,age+dt,chosen==old.x));
  // The nearest salient neighbour may be looking at another person.
  // Estimate the referent only from the observer’s own visible candidates.
  var other= -1.;
  var nearest=.976;
  if(neighbour>=0.){
    let j=u32(neighbour);
    if(dot(showing[j].xyz,normalize(eye[i]-eye[j]))>nearest){
      other=f32(i);nearest=dot(showing[j].xyz,normalize(eye[i]-eye[j]));
    }
    for(var k=0u;k<16u;k++){
      if((seen&(1u<<k))==0u||k==j){continue;}
      let align=dot(showing[j].xyz,normalize(eye[k]-eye[j]));
      if(align>nearest){other=f32(k);nearest=align;}
    }
    if(visible&&dot(showing[j].xyz,normalize(incident.xyz-eye[j]))>.935){other= -2.;}
  }
  city.jobs[i]=vec4f(f32(visible),f32(direct),witness,other);
}
`

export const attentionCode=attentionShader(false)

// Keep the cable protector and escalator phase independent of the visitor.
// The same flight samples position the visible object and the stimulus.
export function prepareAudience(a,place,kind,social){
  a.set([0,1,0,+social],4*plaza.access)
  a.set(flight(place,kind),4*plaza.flight)
  a[4*plaza.event+3]=0
  for(let i=0;i<capacity;i++)a.set([-1,-1,0,-1],4*(plaza.report+i))
  return a
}
export async function audience(device,city,hips,cast,compile,scene,fail,stage=false){
  const U=GPUBufferUsage
  const advice=device.createBuffer({size:capacity*8,usage:U.STORAGE|U.COPY_DST})
  const extra=stage?Array.from({length:2},()=>device.createBuffer({size:capacity*16,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})):[]
  const [instructions,exits]=extra
  const pipe=await device.createComputePipelineAsync({layout:'auto',compute:{module:await compile(attentionShader(stage)),entryPoint:'attend'}})
  const group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),
    entries:[city,hips,advice,...extra].map((buffer,binding)=>({binding,resource:{buffer}}))})
  const read=device.createBuffer({size:city.size,usage:U.MAP_READ|U.COPY_DST})
  const $=id=>document.getElementById(id)
  const selector=$('watcher')
  const names=participantNames(cast)
  names.forEach((s,i)=>selector.add(new Option(s,i)))
  selector.value=String(names.indexOf('Mira2'))
  let pending=false,next=0,epoch=0,provider=null,deadline=0,busy=false
  const director=stage?writer(cast,data=>{
    device.queue.writeBuffer(instructions,0,data)
    device.queue.writeBuffer(exits,0,new Float32Array(capacity*4))
  },(number,action)=>{
    $('revision').textContent='Note '+number+' · '+action
    for(const b of $('directions').querySelectorAll('button[value]'))b.setAttribute('aria-pressed',String(b.value===action))
  }):null
  if(director){
    window.lucidDirector={revise:director.revise,setWriter:director.setWriter}
    director.revise(firstNote)
    $('directions').hidden=false
    for(const b of $('directions').querySelectorAll('button[value]'))b.onclick=()=>{
      if(b.value==='scatter')$('flyby').click()
      director.revise(b.value==='scatter'?{...firstNote,cue:'now'}:{action:b.value,focus:'path',expression:'calm'})
      if($('pause').textContent==='Resume')$('pause').click()
    }
  }
  // Opt-in host hook. A slow or failed reply never stalls the solver.
  window.lucidAttention={setPolicy(fn){
    if(fn!==null&&typeof fn!=='function')throw TypeError('Expected a policy function or null')
    provider=fn
    reset()
  }}
  function reset(){
    epoch++;next=deadline=0;busy=false
    director?.revise(firstNote)
    device.queue.writeBuffer(advice,0,new Float32Array(2*capacity))
  }
  function step(enc,close){
    device.queue.writeBuffer(city,plaza.access*16+8,new Float32Array([close?1+Number(selector.value):0]))
    const pass=enc.beginComputePass()
    pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1);pass.end()
  }
  function sample(enc,now,force,close){
    if(!close&&!provider&&!director?.active)return
    if(pending||!force&&now<next)return
    pending=true;next=now+95
    const stamp=epoch
    enc.copyBufferToBuffer(city,0,read,0,city.size)
    return async()=>{
      try{
        await read.mapAsync(GPUMapMode.READ)
        if(epoch!==stamp)return
        const data=new Float32Array(read.getMappedRange())
        const {place,kind}=scene()
        const time=data[plaza.time*4+1]
        const list=[...names,kind]
        const name=id=>id===-2?kind:id===-1?'path':names[id]
        const observations=names.map((person,i)=>{
          const j=4*(plaza.report+i),a=4*(plaza.agendas+i),b=4*(plaza.jobs+i)
          const peer=data[j+3]
          return {person,focus:name(data[j]),via:data[j+1]<0?null:name(data[j+1]),
            alarm:+data[j+2].toFixed(2),visible:list.filter((_,k)=>k===capacity?data[b]:data[a+2]&(1<<k)),
            neighbour:peer<0?null:{person:name(peer),appearsToWatch:data[b+3]===-1?null:name(data[b+3]),
              startled:data[4*(plaza.paths+i)+3]>.32}}
        })
        const ob=observations[+selector.value],peer=ob.neighbour
        $('watchTarget').textContent='Watching '+ob.focus+(ob.via?' · followed '+ob.via:'')+(ob.alarm>.32?' · startled':'')
        $('watchPeer').textContent=peer?peer.person+(peer.startled?' looks startled':' nearby')+(peer.appearsToWatch?' · looking at '+peer.appearsToWatch:''):'No clear cue nearby'
        if((provider||director?.active)&&!busy&&time>=deadline){
          deadline=time+1;busy=true
          const policy=director?.active?input=>director.consult(input):provider
          // Only observations are shared. Preserve an independent allowlist.
          const allowed=observations.map(o=>o.visible.slice())
          Promise.resolve().then(()=>policy({place,time,observations})).then(replies=>{
            if(epoch!==stamp||!Array.isArray(replies))return
            for(const [i,person] of names.entries()){
              const pick=suggestion(replies.find(r=>r?.person===person),allowed[i])
              if(pick)device.queue.writeBuffer(advice,i*8,new Float32Array([pick.prefer===kind?-2:names.indexOf(pick.prefer),time+pick.seconds]))
            }
          }).catch(e=>console.warn('Attention policy unavailable',e)).finally(()=>{if(epoch===stamp)busy=false})
        }
      }catch(e){fail(e)}
      finally{if(read.mapState==='mapped')read.unmap();pending=false}
    }
  }
  return {reset,step,sample,exits}
}
