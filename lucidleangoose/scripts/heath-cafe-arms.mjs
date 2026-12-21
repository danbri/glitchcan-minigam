// A conversation supplies a requested flexion. The volume solve owns
// the corresponding angular state in Body, including its angular rate.
import {stanceHz,stanceLayout} from '../src/engine/characters/reflex-balance.js'
import {plaza} from '../src/engine/characters/heath-plaza.js'
import {elbow} from '../src/engine/characters/vbd-elbow.js'
import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {pairControl} from '../src/engine/characters/vbd-feedback.js'

export const cafeSides={robin:-1,nell:1,mira2:1,ana:-1}
const hz=120
const code=stanceLayout+/* wgsl */`
@group(0) @binding(0) var<storage,read_write> person:array<Body>;
@group(0) @binding(1) var<storage,read> street:array<vec4f>;
@group(0) @binding(2) var<uniform> who:vec2u;
@group(0) @binding(3) var<storage,read_write> frame:vec4f;
@group(0) @binding(4) var<storage,read> link:array<vec4f>;
@group(0) @binding(5) var<storage,read> signal:vec4f;
@group(0) @binding(6) var<storage,read_write> meter:vec4f;
const quarter=1.570796327;
@compute @workgroup_size(1)
fn prepare(){
  let i=who.y;
  let upper=person[i].angle.z+person[i].arms.x;
  let gravity=rot(-upper,vec2f(0.,-9.81));
  let cue=street[${plaza.activity}u+who.x].y;
  let reach=max(0.,person[i].locomotion.x*cue);
  frame=vec4f(gravity,0.,1.27+.70*reach-quarter);
}
@compute @workgroup_size(1)
fn publish(){
  let i=who.y;
  // The hinge is counterclockwise from forward, the street rig
  // clockwise from hanging. The transform is relative to the humerus.
  person[i].arms.y= -quarter-link[0].x;
  person[i].arms.w= -link[0].y;
  meter=vec4f(-person[i].arms.y,frame.w+quarter,signal.xy);
}`

export async function cafeArms(device,city,crowd,compile){
  const U=GPUBufferUsage
  const module=await compile(code)
  const [prepare,publish]=await Promise.all(['prepare','publish'].map(entryPoint=>
    device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint}})))
  const mesh=elbow({layers:6,sides:6})
  const actors=crowd.flatMap(({world,p},index)=>cafeSides[p.id]?[{world,p,index}]:[])
  const nodes=await Promise.all(actors.map(async({world,p,index})=>{
    const hinge={...mesh.hinge,angle:-.36}
    const solver=await createVBD(device,mesh,{hinge,island:true,avbd:{},iterations:4,dt:1/hz})
    const controller=await pairControl(device,solver)
    controller.target(0,0,1)
    const who=device.createBuffer({size:8,usage:U.UNIFORM|U.COPY_DST})
    device.queue.writeBuffer(who,0,new Uint32Array([index,+(cafeSides[p.id]<0)]))
    const scratch=()=>device.createBuffer({size:16,usage:U.STORAGE|U.COPY_SRC})
    const input=scratch(),meter=scratch()
    const buffers=[world.bodies,city,who,input,solver.hinge,controller.sensor,meter]
    function dispatch(pipeline,bindings){
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:bindings.map(binding=>({binding,resource:{buffer:buffers[binding]}}))})
      return enc=>{
        const pass=enc.beginComputePass()
        pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1);pass.end()
      }
    }
    const sample=dispatch(prepare,[0,1,2,3])
    const apply=dispatch(publish,[0,2,3,4,5,6])
    let payload=0
    return {p,meter,
      load(heavy){payload=heavy ? .08 : 0;solver.drive({payload})},
      advance(enc,n,reset){
        if(reset){
          solver.reset()
          // Start seated with tone. Approximate holding effort measured
          // at rest on this specimen. Subsequent load changes have no
          // access to this seed and must be sensed through motion.
          const effort=.11+1.10*payload
          device.queue.writeBuffer(controller.sensor,0,new Float32Array([.035+effort,.035,effort,0]))
        }
        sample(enc)
        solver.encodeGravity(enc,input)
        controller.encodeTarget(enc,input,12)
        controller.encode(enc,n)
        apply(enc)
      }}
  }))
  let remainder=0
  return {nodes,encode(enc,ticks,reset){
    // Preserve the half step across odd numbers of street ticks. At
    // reset both seated characters start at the same simulation time.
    remainder=reset?0:remainder+ticks*hz
    const steps=Math.floor(remainder/stanceHz)
    remainder-=steps*stanceHz
    if(steps||reset)for(const node of nodes)node.advance(enc,steps,reset)
  }}
}

// Only the optional display reads back. The control loop, position and
// velocity transfer, costume, body and shadow all stay on the GPU.
export function armDisplay(device,arms,resume){
  const bar=document.getElementById('armLoad')
  const buttons=arms.nodes.map(({p,load})=>{
    const button=document.createElement('button')
    button.setAttribute('aria-pressed','false')
    button.setAttribute('aria-label','Add 80 grams to '+p.name+'’s wrist')
    const readout=document.createElement('span')
    button.append(p.name+' ',readout)
    button.onclick=()=>{
      const active=button.getAttribute('aria-pressed')!=='true'
      button.setAttribute('aria-pressed',String(active))
      load(active);resume()
    }
    bar.insertBefore(button,bar.querySelector("button"))
    return readout
  })
  bar.hidden=false
  const bytes=16*buttons.length
  const read=device.createBuffer({size:bytes,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
  let busy=false,next=0
  return (enc,now,reset)=>{
    if(busy||(!reset&&now<next))return
    busy=true;next=now+180
    arms.nodes.forEach(({meter},i)=>enc.copyBufferToBuffer(meter,0,read,i*16,16))
    return async()=>{
      await read.mapAsync(GPUMapMode.READ)
      try{
        const data=new Float32Array(read.getMappedRange())
        buttons.forEach((el,i)=>{
          const degrees=Math.round(data[4*i]*180/Math.PI)
          el.textContent=degrees+'°'
          el.parentElement.title='Goal '+Math.round(data[4*i+1]*180/Math.PI)+'° · flexor drive '+Math.round(data[4*i+2]*100)+'% · extensor drive '+Math.round(data[4*i+3]*100)+'%'
        })
      }finally{read.unmap();busy=false}
    }
  }
}
