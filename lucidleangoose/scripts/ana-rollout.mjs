// A whole trial on the GPU: all blocks in one queue, pushes, wind and requests from a plan,
// and one readback at the end. JavaScript does nothing between blocks. Used by ana-fast-lab.mjs.
// A WGSL pass after each block makes the checks of the full recorder (tick order, finite values,
// live policy, activation follows its command), keeps the named values and clears the tape.
// Why, and the comparison with the full recorder: docs/people-body/proprioception/lab-speed.md
import {interval,random} from './ana-stability.mjs'
import {measures} from './ana-recovery.mjs'
import {hill,secondsPerTick,terrain,modelWords,seedWords,poseWords,modeBase} from '../src/engine/ana/anatomy-gpu.js'
import {checkedMuscles,goalInputs,goalBase,goals,sceneWords,sensors} from '../src/engine/ana/ctrnn-gpu.js'

export const kept=['hip','com','speed','vx','vz','right','left','external','spin','up'],senses=['forward','side'].map(n=>sensors.indexOf(n))
const F=kept.length+senses.length,tail=interval*F,size=tail+2+goals.length,limit=2e-6

const digestWGSL=({width,at,M})=>/* wgsl */`
struct Body{dt:f32,slow:f32}
@group(0) @binding(0) var<storage,read_write> tape:array<f32>;
@group(0) @binding(1) var<storage,read> display:array<f32>;
@group(0) @binding(2) var<storage,read> bodies:array<Body>;
@group(0) @binding(3) var<storage,read_write> kept:array<f32>;
@group(0) @binding(4) var<uniform> block:vec4u;
var<workgroup> bad:atomic<u32>;
var<workgroup> worst:array<f32,${interval}>;
fn finite(x:f32)->bool{return (bitcast<u32>(x)&0x7f800000u)!=0x7f800000u;}
@compute @workgroup_size(${interval})
fn digest(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) j:u32){
  let row=group.x;let base=row*${interval*width}u;let k=base+j*${width}u;let out=row*${size}u;let body=bodies[row];
  let tick=f32(block.x*${interval}u+j);
  if(tape[k]!=tick){atomicOr(&bad,1u);}
  if(tape[k+2]!=1.){atomicOr(&bad,2u);}
  for(var i=0u;i<${width}u;i++){if(!finite(tape[k+i])){atomicOr(&bad,4u);}}
  for(var i=0u;i<${goals.length}u;i++){if(tape[k+${at.goals}u+i]!=tape[base+${at.goals}u+i]){atomicOr(&bad,8u);}}
  worst[j]=0.;
  if(j>0){
    for(var i=0u;i<${M}u;i++){
      let old=tape[k-${width}u+${at.local}u+4*i];let u=tape[k-${width}u+${at.command}u+i];let tau=select(.05,.025,u>old)*body.slow;
      worst[j]=max(worst[j],abs(tape[k+${at.local}u+4*i]-(old+(u-old)*body.dt/(tau+body.dt))));
    }
  }
  let to=out+j*${F}u;
${kept.map((n,i)=>`  kept[to+${i}u]=tape[k+${at.physical+measures.indexOf(n)}u];`).join('\n')}
${senses.map((s,i)=>`  kept[to+${kept.length+i}u]=tape[k+${at.x+s}u];`).join('\n')}
  workgroupBarrier();
  if(j==0){
    var most=0.;for(var i=0u;i<${interval}u;i++){most=max(most,worst[i]);}
    if(display[row*4096u+1970u]!=0. || display[row*4096u+3u]!=f32((block.x+1u)*${interval}u)){atomicOr(&bad,16u);}
    kept[out+${tail}u]=f32(atomicLoad(&bad));kept[out+${tail+1}u]=most;
    for(var i=0u;i<${goals.length}u;i++){kept[out+${tail+2}u+i]=tape[base+${at.goals}u+i];}
  }
  workgroupBarrier();
  // An empty slot: the recorder refuses a slot that is not empty. No exploration noise.
  tape[k]=-1.;tape[k+6]=0.;
}`

// Ground of a trial: a slope in degrees (positive: uphill in front of her) and bumps, in metres, from a seed.
// The profile has a sample each 16 cm along the walking direction and is level from side to side.
// She starts 4 m along it, at the height that the flat ground had.
const groundStart=4
export function groundFor({slope=0,bumps=0,seed=1},flat){
  const r=random(seed),h=Float32Array.from(flat,(y,k)=>y+Math.tan(slope*Math.PI/180)*(.16*k-groundStart)+bumps*(2*r()-1)),k=groundStart/.16
  return h.map(y=>y-h[k]+flat[k])
}

// One tick of a kept recording. The names are those of the full recorder.
class Tick{constructor(data,k){this.data=data;this.k=k}get physics(){return this}get x(){return this}}
kept.forEach((n,i)=>Object.defineProperty(Tick.prototype,n,{get(){return this.data[this.k+i]}}))
senses.forEach((s,i)=>Object.defineProperty(Tick.prototype,s,{get(){return this.data[this.k+kept.length+i]}}))

export async function rollouts({device,parts,capacity,practice,build,lanes,layout:{width,at,M},still}){
  const {models,poses,scene,neural,history,input,ledger,display,pipelines,dynamics,motor,wide,entries,motions,memory,words,ledgerWords,netBytes}=parts
  const U=GPUBufferUsage,own=[],buffer=(size,usage)=>{const b=device.createBuffer({size,usage});own.push(b);return b}
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module:device.createShaderModule({code:digestWGSL({width,at,M})}),entryPoint:'digest'}})
  const info=buffer(8*capacity,U.STORAGE|U.COPY_DST),nets=Math.ceil(capacity/6),bank=buffer(nets*netBytes,U.COPY_SRC|U.COPY_DST)
  const proof=buffer(4*capacity*(words+ledgerWords),U.MAP_READ|U.COPY_DST)
  let out,read,room=0
  // The start of a body depends on its condition only. Model and pose of each are kept.
  const starts=new Map()
  function start(spec){
    if(!spec.ground)return standing(spec)
    // The build is the slow part, so the same body on other ground uses it again.
    const {ground,...body}=spec,s=standing(body),pose=s.pose.slice(),profile=groundFor(ground,s.condition.terrain)
    pose[0]+=groundStart;pose.set(profile,terrain)
    return {...s,pose,condition:{...s.condition,terrain:profile}}
  }
  function standing(spec){
    const key=JSON.stringify(spec);let s=starts.get(key)
    if(s)return s
    if(spec.air?.some(v=>v))throw Error('Constant wind belongs in the plan')
    const {runtime:w,condition}=build(spec),ptr=w.gpu_pose_begin()
    if(!ptr)throw Error('Motor rejected tick')
    const pose=new Float32Array(poseWords);pose.set(new Float32Array(w.memory.buffer,ptr,seedWords))
    pose[modeBase+4]=pose[modeBase+5]=1;pose[11]=spec.strength;pose.fill(0,26,30);pose.set(condition.terrain,terrain)
    s={pose,condition,model:Float32Array.from(condition.physical)}
    if(s.model.length!==modelWords)throw Error('Unexpected model')
    if(starts.size>=4096)starts.clear()
    starts.set(key,s);return s
  }
  let serial=0
  async function run(jobs,blocks,errors){
    const rows=jobs.flatMap(job=>job.tickets.map(ticket=>({job,ticket,from:start(ticket.condition)}))),n=rows.length
    if(n>capacity||jobs.length>nets)throw RangeError('Too many bodies in one trial')
    const stride=Math.ceil(4*size*n/256)*256
    if(stride*blocks>room){out?.destroy();read?.destroy();room=stride*blocks;out=device.createBuffer({size:room,usage:U.STORAGE|U.COPY_SRC});read=device.createBuffer({size:room,usage:U.MAP_READ|U.COPY_DST})}
    serial=serial%0xffffff+1
    const P=new Float32Array(n*poseWords),W=new Float32Array(n*modelWords),C=new Float32Array(n*sceneWords),I=new Float32Array(2*n)
    const goal=blocks*n,G=new Float32Array(goal*goals.length),E=new Float32Array(goal*4),clock=new Uint32Array(64*blocks)
    const moves=Array.from({length:blocks},()=>[])
    rows.forEach((r,i)=>{
      const {physical}=r.from.condition;P.set(r.from.pose,i*poseWords);W.set(r.from.model,i*modelWords)
      P.set([i,motions.indexOf('balance'),0,1,2*i*memory,(2*i+1)*memory,serial],i*poseWords+16)
      C.set([1,0,physical[0],0,0],i*sceneWords);I.set([secondsPerTick(physical[0]),physical[2]*physical[3]],2*i)
      const scale=interval*physical[1]*physical[2];let last=''
      for(let b=0;b<blocks;b++){
        const wish=r.job.goals(r.ticket,b),key=JSON.stringify(wish),push=r.job.push(r.ticket,b)
        if(key!==last||b===0){last=key;G.set(goalInputs(wish),(b*n+i)*goals.length);moves[b].push([4*(b*n+i)*goals.length,scene,4*(i*sceneWords+goalBase),4*goals.length])}
        if(push[0]||push[1]){E.set([push[0]/scale,0,push[1]/scale,interval],4*(b*n+i));moves[b].push([4*(G.length+4*(b*n+i)),poses,4*(i*poseWords+26),16])}
      }
    })
    for(let b=0;b<blocks;b++)clock[64*b]=b
    const plan=device.createBuffer({size:4*(G.length+E.length),usage:U.COPY_SRC|U.COPY_DST}),clocks=device.createBuffer({size:clock.byteLength,usage:U.UNIFORM|U.COPY_DST}),q=device.queue
    q.writeBuffer(plan,0,G);q.writeBuffer(plan,4*G.length,E);q.writeBuffer(clocks,0,clock)
    q.writeBuffer(poses,0,P);q.writeBuffer(models,0,W);q.writeBuffer(scene,0,C);q.writeBuffer(info,0,I)
    // Each network goes to the GPU once, and the GPU copies it to the rows of its bodies.
    jobs.forEach((job,k)=>q.writeBuffer(bank,k*netBytes,checkedMuscles(job.actor)))
    let cmd=device.createCommandEncoder()
    rows.forEach((r,i)=>cmd.copyBufferToBuffer(bank,jobs.indexOf(r.job)*netBytes,neural,i*netBytes,netBytes))
    for(let b=0;b<blocks;b++){
      for(const [from,to,at,bytes] of moves[b])cmd.copyBufferToBuffer(plan,from,to,at,bytes)
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[practice,display,info].map((buffer,binding)=>({binding,resource:{buffer}}))
        .concat({binding:3,resource:{buffer:out,offset:b*stride,size:stride}},{binding:4,resource:{buffer:clocks,offset:256*b,size:16}})})
      const pass=cmd.beginComputePass()
      for(let t=0;t<interval;t++)pipelines.forEach((p,k)=>{pass.setPipeline(p);pass.setBindGroup(0,k===1?motor:dynamics);pass.dispatchWorkgroups(wide.includes(entries[k])?Math.ceil(n/lanes):n)})
      pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(n);pass.end()
      q.submit([cmd.finish()]);cmd=device.createCommandEncoder()
    }
    const bytes=stride*blocks,end=4*n*words
    cmd.copyBufferToBuffer(out,0,read,0,bytes);cmd.copyBufferToBuffer(input,0,proof,0,end);cmd.copyBufferToBuffer(ledger,0,proof,end,4*n*ledgerWords)
    q.submit([cmd.finish()])
    await Promise.all([read.mapAsync(GPUMapMode.READ,0,bytes),proof.mapAsync(GPUMapMode.READ,0,end+4*n*ledgerWords)])
    const data=new Float32Array(read.getMappedRange(0,bytes)).slice(),seen=new Float32Array(proof.getMappedRange(0,end+4*n*ledgerWords)).slice()
    read.unmap();proof.unmap();plan.destroy();clocks.destroy()
    if(errors.length)throw Error(errors.join('\n'))
    const paths=rows.map(({from:{condition:{physical,spec,terrain:floor}},ticket,job},i)=>{
      let kg=0;const frame=seen.subarray(i*words,(i+1)*words),links=seen.subarray(n*words+i*ledgerWords,n*words+(i+1)*ledgerWords)
      for(let k=0;k<links.length;k+=24)kg+=links[k]
      if(!(Math.abs(kg-74*physical[1])<.0001)||frame[7]!==Math.fround(spec.strength)||frame[11]!==physical[3]||floor.some((v,k)=>v!==frame[hill+k]))throw Error('Incorrect physical condition at readback')
      // A heap of limbs after a fall can have more contacts than the solver holds (flag 16). The fall is
      // already the result, so the last good tick then stands for the rest. Before a fall it is an error.
      const path=[];let down=false,last,ended=false
      for(let b=0;b<blocks;b++){
        const o=b*stride/4+i*size
        ended||=down&&(data[o+tail]&16)!==0
        if(ended){for(let j=0;j<interval;j++)path.push(last);continue}
        if(data[o+tail]!==0||!(data[o+tail+1]<limit))throw Error(`Recording refused at block ${b} of ${ticket.id}: flags ${data[o+tail]}, activation error ${data[o+tail+1]}`)
        if(goalInputs(job.goals(ticket,b)).some((v,k)=>v!==data[o+tail+2+k]))throw Error('Wrong request in block '+b)
        const load=Math.hypot(...job.push(ticket,b))/interval
        for(let j=0;j<interval;j++){
          const s=new Tick(data,o+j*F)
          if(!(Math.abs(s.external*physical[1]*physical[2]-load)<=1e-5))throw Error('Wrong impulse in block '+b)
          path.push(s);last=s;down||=s.hip<.5
        }
      }
      return path
    })
    let k=0;for(const job of jobs)job.resolve(job.tickets.map(()=>paths[k++]))
  }
  return {run,clean(){for(let i=0;i<capacity;i++)device.queue.writeBuffer(practice,i*still.byteLength,still)},close(){for(const b of [...own,out,read])b?.destroy()}}
}
