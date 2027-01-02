import hands from './hand-table.json' with {type:'json'}
import { cells, features, muscleWGSL, muscleLayout, checkedMuscles, defaultWeights, sceneWords, goalBase, goalInputs } from './ctrnn-gpu.js'
import { reliefBase, reliefCount, digitBase } from './hand-gpu.js'
// WebGPU reconstructs the articulated anatomy, then computes
// one excitation per muscle. Muscle forces, contacts and all integration run in WGSL.
import { reportContacts as maxContacts } from './contacts-gpu.js'
import { mechanicsShader, mechanicsWGSL, scratchWords } from './mechanics-gpu.js'
import { muscleClockWGSL, linkCount, muscleCount, muscleReport, tendonBase, jointCount, fibres, hill, terrain, modelWords, seedWords, poseWords, jointInputs, modeBase, loadHistory, splitBase, splitWords, frameWords, ledgerWords } from './anatomy-gpu.js'
export const corePaths=Object.freeze([30,31,32,33,66,67,68,69])
export const motions = ['balance','walk','trail','sprint','rise','dance','box','hands','star','reach','chair','circuit','run','fall','flow']
// Use one body configuration for the studio, live trials and practice.
// The low-level batch also supports fixed masses for reference comparisons.
export function studioActor(runtime, mode, {hand=0, recover=true, elastic=true, scene, goals}={}) {
  return {runtime,mode,hand,recover,elastic,palmInertia:true,...(scene?{scene}:{}),...(goals?{goals}:{})}
}

// Frame header and geometry offsets are shared with d3/motor_frame.rs.
const count = muscleCount
const words=frameWords, stride=count+4, brainWords=muscleLayout.brainWords
const memory=brainWords, brainStart=0
const controllerInputs=memory=>/* wgsl */ `
@group(0) @binding(0) var<storage,read> body:array<f32>;
@group(0) @binding(1) var<storage,read_write> history:array<f32>;
@group(0) @binding(2) var<storage,read_write> result:array<f32>;
// Keep the history ABI independent of the number of active muscles.
var<workgroup> state:array<f32,${memory}>;
var<workgroup> out:array<f32,${count}>;
${muscleClockWGSL}
var<private> b:u32;
fn x(i:u32)->f32{return body[b+i];}
fn vec(i:u32)->vec3f{return vec3f(x(i),x(i+1),x(i+2));}
fn joint(j:u32)->u32{return 128+12*j;}
fn q(j:u32)->f32{return x(joint(j));}
fn dq(j:u32)->f32{return x(joint(j)+1);}
fn surface(u:f32)->f32{
 let p=clamp(u/.16,0.,99.);
 let i=min(98u,u32(p));
 return mix(x(${hill}u+i),x(${hill+1}u+i),p-f32(i));
}
fn foot(n:u32)->vec3f{return vec(32+20*n);}
fn load(n:u32)->f32{return x(35+20*n);}
`
export const directMotorWGSL=controllerInputs(muscleLayout.brainWords)+muscleWGSL(terrain+64,count,fibres,words)
// A tick never depends on a CPU physics result. The working copy is
// committed on-device only after validating the complete cohort. An
// interrupted submission leaves the previous pose and memory intact.
export async function motorBatch(device, capacity = 16, { audit = false, contactRows = 32, lanes = 1, networks = 1, weights=defaultWeights(), lab=false } = {}) {
  if(lab && capacity!==1)throw Error('Interventions require an isolated actor')
  const parameters=checkedMuscles(weights)
  // Optional bank order matches the monitor, followed by integrated activations.
  const activationOffset=features+cells+count
  const pinWords=activationOffset+count
  const U = GPUBufferUsage
  const limit = Math.min(device.limits.maxBufferSize, device.limits.maxStorageBufferBindingSize)
  const reportWords = 4096
  // The contact block is between the joint data and 80 words of
  // activation state. Transfer a prefix and the tail on ordinary frames.
  const contactBase=2000, rowWords=16
  if (!Number.isInteger(contactRows) || contactRows<0 || contactRows>maxContacts)
    throw RangeError('Invalid contact transfer size')
  const tail=contactBase+maxContacts*rowWords
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > device.limits.maxComputeWorkgroupsPerDimension ||
      capacity * scratchWords * 4 > limit) throw RangeError('Invalid motor batch capacity')
  if(networks!==1&&networks!==capacity)throw RangeError('Use one network, or one for each body')
  const module = device.createShaderModule({ code: lab?controllerInputs(brainWords)+muscleWGSL(terrain+64,count,fibres,words,true):directMotorWGSL, label: 'Ana · muscle controller' })
  const physics = device.createShaderModule({ code: lab?mechanicsShader(activationOffset):mechanicsWGSL, label: 'Ana · articulated dynamics' })
  const layout = device.createBindGroupLayout({ entries:Array.from({length:lab?8:7}, (_,binding)=>({
    binding, visibility:GPUShaderStage.COMPUTE, buffer:{type:binding===0||binding===5||binding===7?'read-only-storage':'storage'},
  })) })
  const mechanicsLayout=device.createPipelineLayout({bindGroupLayouts:[layout]})
  // Serial stages can solve one body per vector lane (see mechanics-gpu.js).
  const wide=['factor','gather','integrate']
  const entries=['observe','control','factor','collisions','gather','jacobians','integrate','transport']
  const pipelines=await Promise.all(entries.map(entryPoint=>device.createComputePipelineAsync({
    label:'Ana · '+entryPoint,layout:entryPoint==='control'?'auto':mechanicsLayout,
    compute:{module:entryPoint==='control'?module:physics,entryPoint,
      constants:{...(entryPoint==='integrate'?{compactContacts:+(contactRows<maxContacts)}:{}),
        ...(wide.includes(entryPoint)?{lanes}:{})}},
  })))
  const buffers=[]
  const buffer = (label, width, usage) => {
    const b = device.createBuffer({ label, size:4*capacity*width, usage })
    buffers.push(b)
    return b
  }
  const copy = U.COPY_SRC | U.COPY_DST
  const models = buffer('Ana · anatomy', modelWords, U.STORAGE | U.COPY_DST)
  const poses = buffer('Ana · physical state', poseWords, U.STORAGE | copy)
  const snapshot = buffer('Ana · committed bodies', poseWords + memory, copy)
  const debugUsage = audit ? U.COPY_SRC : 0
  const input = buffer('Ana · observations', words, U.STORAGE | debugUsage)
  const ledger = buffer('Ana · link motion', ledgerWords, U.STORAGE | U.COPY_SRC)
  const inspect = audit ? buffer('Ana · anatomy comparison', words + ledgerWords, U.MAP_READ | U.COPY_DST) : null
  const history = buffer('Ana · controller memory', 2*memory, U.STORAGE | copy)
  const output = buffer('Ana · excitations', stride, U.STORAGE | U.COPY_SRC)
  const scratch = buffer('Ana · articulated solve', scratchWords, U.STORAGE)
  // Committed joint origins, rotation rows and angular/linear velocities.
  // Dispatch order can change at any tick. Preserve these by actor slot.
  const linkWords = linkCount*18
  // The muscle report is adjacent to the links. Keep force, normalized
  // length and rate in the same atomic publication, in actor slot order.
  const reportStart = terrain+64, muscleOffset = muscleReport-reportStart
  const committedWords = reportWords-reportStart
  const committedLinks = buffer('Ana · committed links', committedWords, copy)
  const display = buffer('Ana · render state', reportWords, U.STORAGE | copy)
  const scene=buffer('Ana · head sensors',sceneWords,U.STORAGE|U.COPY_DST)
  const neural=device.createBuffer({label:'Ana · continuous feedback',size:networks*parameters.byteLength,usage:U.STORAGE|U.COPY_DST})
  buffers.push(neural)
  for(let i=0;i<networks;i++)device.queue.writeBuffer(neural,i*parameters.byteLength,parameters)
  // Reserve capacity once. Only map and transfer the used prefix.
  const driveWords=lab?8*count:0
  const read = buffer('Ana · display download', reportWords+stride+ledgerWords+brainWords+driveWords, U.MAP_READ | U.COPY_DST)
  let spill
  const transfers = {batches:0, bytes:0, spills:0, peakContacts:0, peakConstraints:0, rows:contactRows}
  const bind=(layout,resources)=>device.createBindGroup({layout,
    entries:resources.map((buffer,binding)=>({binding,resource:{buffer}}))})
  const pins=lab?buffer('Ana · diagnostic clamps',pinWords,U.STORAGE|U.COPY_DST):null
  const recruitment=lab?buffer('Ana · neural contributions',driveWords,U.STORAGE|U.COPY_SRC):null
  const mechanics=[models,poses,input,ledger,scratch,output,display]
  const controller=[input,history,output,display,scene,neural]
  if(lab){
    device.queue.writeBuffer(pins,0,new Float32Array(pinWords).fill(-2))
    mechanics.push(pins)
    controller.push(pins,recruitment)
  }
  const dynamics=bind(layout,mechanics)
  const motor=bind(pipelines[1].getBindGroupLayout(0),controller)
  const states = new Map()
  const free = Array.from({ length:capacity }, (_,i) => capacity-1-i)
  let busy = false, closed = false, serial = 0
  function available() {
    if (closed || busy) throw Error('GPU motor batch unavailable')
  }
  return {
    // One shared policy per cohort. Swapping weights changes no pose,
    // muscle excitation or recurrent state until the next live tick.
    setWeights(data=defaultWeights(),row=0){
      available()
      if(!Number.isInteger(row)||row<0||row>=networks)throw RangeError('Invalid network row')
      device.queue.writeBuffer(neural,row*parameters.byteLength,checkedMuscles(data))
    },
    setClamps(values){
      available()
      if(!pins || !(values instanceof Float32Array) || values.length!==pinWords ||
        !values.every((x,i)=>x===-2 || (x>=(i<features+cells?-1:0) && x<=1)))
        throw RangeError('Invalid diagnostic clamps')
      device.queue.writeBuffer(pins,0,values)
    },
    get brainSize(){return brainWords},
    get transfers() { return {...transfers} },
    // A render may run while the next submission is pending. Only the
    // last committed snapshot is safe to sample. A restart invalidates it.
    copyLinks(w, cmd, buffer) {
      const state = states.get(w)
      if (!state || state.fresh || !w.motor_read(0,0)) throw Error('No committed physical pose')
      cmd.copyBufferToBuffer(committedLinks, 4*committedWords*state.slot, buffer, 0, 4*linkWords)
    },
    copyMuscles(w,cmd,buffer) {
      const state=states.get(w)
      if(!state || state.fresh || !w.motor_read(0,0)){
        cmd.clearBuffer(buffer,0,12*muscleCount)
        return
      }
      cmd.copyBufferToBuffer(committedLinks,4*(committedWords*state.slot+muscleOffset),buffer,0,12*muscleCount)
    },
    // Read only committed recurrent history, even during a new submission.
    copyBrain(w,cmd,buffer,offset=0) {
      const s=states.get(w)
      if(!s || s.fresh || !w.motor_read(0,0))throw Error('No committed brain')
      const from=s.slot*(poseWords+memory)+poseWords+brainStart
      cmd.copyBufferToBuffer(snapshot,4*from,buffer,offset,4*brainWords)
    },
    copyActivation(w, cmd, buffer) {
      const state = states.get(w)
      if (!state || state.fresh || !w.motor_read(0,0)) {
        cmd.clearBuffer(buffer, 0, 4*muscleCount)
        return
      }
      const start = state.slot*(poseWords+memory) + terrain - muscleCount
      cmd.copyBufferToBuffer(snapshot, 4*start, buffer, 0, 4*muscleCount)
    },
    // Separate mass centres for one pair of links. No additional
    // readback on the animation path, including when inertia is enabled.
    readThighMass(w) { return this.readMassPair(w,0) },
    readPalmMass(w) { return this.readMassPair(w,1) },
    async readMassPair(w,pair) {
      const state=states.get(w)
      if(!state || state.fresh || !w.motor_read(0,0)) throw Error('No committed physical pose')
      const cmd=device.createCommandEncoder()
      const bytes=4*splitWords/2
      const data=device.createBuffer({size:bytes,usage:U.COPY_DST|U.MAP_READ})
      try{
        const offset=state.slot*(poseWords+memory)+splitBase
        cmd.copyBufferToBuffer(snapshot,4*offset+pair*bytes,data,0,bytes)
        device.queue.submit([cmd.finish()])
        await data.mapAsync(GPUMapMode.READ)
        const raw=new Float32Array(data.getMappedRange())
        return Array.from({length:4},(_,i)=>{
          const o=16*i,vec=k=>Array.from(raw.subarray(o+k,o+k+3))
          return {link:pair?hands.sides[i>>1].links[15][0]:i<2?10:13,part:i%2?'mobile':'core',mass:raw[o+3],
            world:vec(0),worldVelocity:vec(4),linearEnergy:raw[o+7],
            body:vec(8),bodyVelocity:vec(12)}
        })
      }finally{data.destroy()}
    },
    copyHands(w, cmd, buffer) {
      const state = states.get(w)
      if (!state || state.fresh || !w.motor_read(0,0)) {
        cmd.clearBuffer(buffer, 0, 4*reliefCount)
        return
      }
      const start = state.slot*(poseWords+memory) + reliefBase
      cmd.copyBufferToBuffer(snapshot,4*start,buffer,0,4*reliefCount)
    },
    release(w) {
      available()
      const state = states.get(w)
      if (state) { states.delete(w); free.push(state.slot) }
    },
    async step(actors, ticks=1) {
      available()
      const n = actors.length
      const bodies = actors.map(a => a.runtime)
      if (!Number.isInteger(ticks) || ticks<1 || ticks>32 || (audit && !audit.lastOnly && ticks!==1)) throw RangeError('Invalid physics interval')
      if (!n || n > capacity || new Set(bodies).size !== n ||
          actors.some(a => a.runtime.gpu_frame_words?.() !== jointInputs ||
            a.runtime.gpu_ledger_words?.() !== ledgerWords ||
            a.runtime.gpu_pose_words?.() !== seedWords || a.runtime.gpu_model_words?.() !== modelWords ||
            !a.runtime.gpu_supported() || !motions.includes(a.mode) || a.runtime.motor_path_count() !== 72 ||
            ![0,1,2,3].includes(a.hand ?? 0)))
        throw Error('Expected distinct articulated actors with a supported movement')
      const requests=actors.map(a=>goalInputs(a.goals))
      const incoming = bodies.filter(w => !states.has(w))
      if (incoming.length > free.length) throw Error('Release unused actors before adding more')
      const begun = []
      busy = true
      serial = serial % 0xffffff + 1
      try {
        const cmd=device.createCommandEncoder()
        for (const w of incoming) states.set(w, {slot:free.pop(),fresh:true})
        for (const [i, a] of actors.entries()) {
          const w = bodies[i], state=states.get(w)
          const slot=state.slot, at=4*poseWords*i, from=4*(poseWords+memory)*slot
          const start=w.motor_read(0,0)
          if(state.fresh && start!==0) throw Error('A new actor must start at tick zero')
          const first=start===0
          const ptr=first?w.gpu_pose_begin():w.gpu_reserve()
          if(!ptr) throw Error('Motor rejected tick')
          const mailbox=w.gpu_mailbox()
          const event=new Float32Array(w.memory.buffer,mailbox,105).slice()
          begun.push({w,mailbox,start,event})
          if(first){
            const model=w.gpu_model()
            state.length=new Float32Array(w.memory.buffer,model,1)[0]
            const material=new Float32Array(w.memory.buffer,model+4*digitBase,3)
            if(!material.every(x=>x>0))throw Error('Reload the controller for digit contact')
            const shoulder=new Float32Array(w.memory.buffer,model+4*7912,8)
            if(!shoulder.every((x,i)=>i%2 ? x<0 : x>0)) throw Error('Reload the controller for scapular contact')
            // A mixed controller and shader build could silently treat
            // the saddle as two constant radii. Check both physical rows.
            for(const side of [0,1]){
              const row=tendonBase+48*(22+side*hands.pulls.length)
              if(new Float32Array(w.memory.buffer,model+4*(row+7),1)[0]!==-3)
                throw Error('Reload the controller for thumb opposition')
            }
            device.queue.writeBuffer(models, slot*modelWords*4, w.memory.buffer, model, modelWords*4)
            device.queue.writeBuffer(poses,at,w.memory.buffer,ptr,seedWords*4)
            // A new body can reuse any dispatch row. No warm-start impulse,
            // hand filter or foot history belongs to its previous occupant.
            cmd.clearBuffer(poses,at+4*seedWords,4*(modeBase+4-seedWords))
            device.queue.writeBuffer(poses,at+4*(modeBase+4),new Float32Array([+!!a.elastic,+!!a.palmInertia]))
            cmd.clearBuffer(poses,at+4*(modeBase+6),4*(poseWords-modeBase-6))
          }else{
            // Leave the event fields alone. Only GPU state can supply
            // positions, velocities, activation and prior contact impulses.
            for(const [lo,hi] of [[0,11],[12,16],[23,26],[30,terrain],[seedWords,splitBase],[loadHistory,poseWords]])
              cmd.copyBufferToBuffer(snapshot,from+4*lo,poses,at+4*lo,4*(hi-lo))
            cmd.copyBufferToBuffer(snapshot,from+4*poseWords,history,8*memory*i,4*memory)
          }
          const environment=a.scene
          const nProps=environment?.count??0
          if(!Number.isInteger(nProps)||nProps<0||nProps>8)throw RangeError('Invalid object count')
          const wind=environment?.air??[0,0]
          if(wind.length!==2||!wind.every(Number.isFinite))throw RangeError('Invalid wind')
          const sceneAt=4*sceneWords*i
          // Write zeros too. The previous dispatch may have used this row
          // for a different body or a request which has since expired.
          device.queue.writeBuffer(scene,sceneAt+4*goalBase,requests[i])
          device.queue.writeBuffer(scene,sceneAt,new Float32Array([1,nProps,state.length,...wind]))
          {
            // Read last tick's tension, contact and head rows, in actor
            // order even after a change of cohort. Later substeps already
            // have the preceding integration in this dispatch row.
            if(!first)cmd.copyBufferToBuffer(committedLinks,4*committedWords*slot,display,4*(i*reportWords+reportStart),4*committedWords)
            if(nProps)cmd.copyBufferToBuffer(environment.buffer,0,scene,sceneAt+32,9*32)
            else cmd.clearBuffer(scene,sceneAt+32,9*32)
          }
          device.queue.writeBuffer(poses,at+44,event,0,1)
          device.queue.writeBuffer(poses,at+16*4,new Float32Array([slot,motions.indexOf(a.mode),a.hand??0,
            +(a.recover!==false),2*i*memory,(2*i+1)*memory,serial]))
          device.queue.writeBuffer(poses,at+26*4,event,1,4)
          device.queue.writeBuffer(poses,at+terrain*4,event,5,100)
        }
        let pass=cmd.beginComputePass()
        for(let t=0;t<ticks;t++) for(const [k,pipeline] of pipelines.entries()){
          pass.setPipeline(pipeline)
          pass.setBindGroup(0,k===1?motor:dynamics)
          pass.dispatchWorkgroups(wide.includes(entries[k])?Math.ceil(n/lanes):n)
          if(inspect && k===0 && t===ticks-1){
            pass.end()
            cmd.copyBufferToBuffer(input,0,inspect,0,n*words*4)
            cmd.copyBufferToBuffer(ledger,0,inspect,n*words*4,n*ledgerWords*4)
            pass=cmd.beginComputePass()
          }
        }
        pass.end()
        const budget=transfers.rows
        const prefix=contactBase+budget*rowWords
        const packed=prefix+reportWords-tail
        // Optional observer, one extra slice of the existing display map.
        // Never feed the decoded values back into the controller.
        const brainRow=n*(packed+stride+ledgerWords)
        const monitor=actors.some(a=>a.monitor)
        const driveRow=brainRow+(monitor?n*brainWords:0)
        const bytes=4*(driveRow+driveWords)
        if(lab)cmd.copyBufferToBuffer(recruitment,0,read,driveRow*4,driveWords*4)
        if(monitor)for(let i=0;i<n;i++){
          const pos=(2*i+ticks%2)*memory+brainStart
          cmd.copyBufferToBuffer(history,4*pos,read,4*(brainRow+i*brainWords),4*brainWords)
        }
        cmd.copyBufferToBuffer(output,0,read,0,n*stride*4)
        if(packed===reportWords) cmd.copyBufferToBuffer(display,0,read,n*stride*4,n*reportWords*4)
        else for(let i=0;i<n;i++){
          const dst=n*stride+i*packed, src=i*reportWords
          cmd.copyBufferToBuffer(display,4*src,read,4*dst,4*prefix)
          cmd.copyBufferToBuffer(display,4*(src+tail),read,4*(dst+prefix),4*(reportWords-tail))
        }
        cmd.copyBufferToBuffer(ledger,0,read,n*(packed+stride)*4,n*ledgerWords*4)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(GPUMapMode.READ,0,bytes)
        const result=new Float32Array(read.getMappedRange(0,bytes))
        // If a pile-up exceeds the prefix, fetch only the extra rows
        // from the same display buffer before publishing any actor.
        let extraWords=0, extra
        const overflows=[]
        for(let i=0;i<n;i++){
          const rows=result[n*stride+i*packed+1969]
          if(!Number.isInteger(rows) || rows<0 || rows>maxContacts) throw Error('Invalid GPU contact count')
          transfers.peakContacts=Math.max(transfers.peakContacts,rows)
          if(rows<=budget) continue
          const size=(rows-budget)*rowWords
          overflows.push({i,size,offset:extraWords})
          extraWords+=size
        }
        if(extraWords){
          spill??=buffer('Ana · additional contact rows',tail-prefix,U.MAP_READ|U.COPY_DST)
          const more=device.createCommandEncoder()
          for(const {i,size,offset} of overflows)
            more.copyBufferToBuffer(display,4*(i*reportWords+prefix),spill,4*offset,4*size)
          device.queue.submit([more.finish()])
          await spill.mapAsync(GPUMapMode.READ,0,4*extraWords)
          extra=new Float32Array(spill.getMappedRange(0,4*extraWords))
          if(!extra.every(Number.isFinite)) throw Error('Invalid extra contact data')
          // Keep a high-water mark for this cohort. Leave a little
          // headroom so sustained contact needs just one map next time.
          transfers.rows=Math.min(maxContacts,Math.ceil(transfers.peakContacts/8)*8)
          transfers.spills++
        }
        transfers.batches++
        transfers.bytes+=bytes+4*extraWords
        if(inspect){
          const size=n*(words+ledgerWords)*4
          await inspect.mapAsync(GPUMapMode.READ,0,size)
          const data=new Float32Array(inspect.getMappedRange(0,size))
          for(const [i,w] of bodies.entries()){
            const at=n*words+i*ledgerWords
            audit(w,data.subarray(i*words,(i+1)*words),data.subarray(at,at+ledgerWords))
          }
        }
        const commit=device.createCommandEncoder()
        for(const [i,{w,mailbox,start}] of begun.entries()){
          const a=i*stride, b=n*stride+i*packed
          // The mailbox doubles as event input. Read the solved row
          // count here, before publication reuses the first 105 words.
          transfers.peakConstraints=Math.max(transfers.peakConstraints,result[b+30])
          const ptr=w.gpu_output()
          if(!ptr || result[a+count+3]!==serial || result[b+1971]!==serial || result[b+3]!==start+ticks)
            throw Error('Invalid or stale motor tick')
          const drives=result.subarray(a,a+count), frame=result.subarray(b,b+packed)
          if(!drives.every(x=>x>=0 && x<=1) || frame[1970] || frame[1969]>maxContacts || !frame.every(Number.isFinite))
            throw Error('Invalid GPU physics state at '+start+' for actor '+i+' fault '+frame[1970])
          new Float32Array(w.memory.buffer,ptr,count).set(drives)
          const mirror=new Float32Array(w.memory.buffer,mailbox,reportWords)
          mirror.set(frame.subarray(0,prefix))
          mirror.set(frame.subarray(prefix),tail)
          const at=n*(packed+stride)+i*ledgerWords
          const links=result.subarray(at,at+ledgerWords)
          if(!links.every(Number.isFinite)) throw Error('Nonfinite GPU mass ledger')
          new Float32Array(w.memory.buffer,mailbox+4*reportWords,ledgerWords).set(links)
          const slot=states.get(w).slot
          commit.copyBufferToBuffer(display,4*(i*reportWords+reportStart),committedLinks,4*committedWords*slot,4*committedWords)
          const to=4*(poseWords+memory)*slot
          commit.copyBufferToBuffer(poses,4*poseWords*i,snapshot,to,4*poseWords)
          commit.copyBufferToBuffer(history,4*memory*(2*i+ticks%2),snapshot,to+4*poseWords,4*memory)
        }
        for(const {i,size,offset} of overflows){
          const {w,mailbox}=begun[i]
          new Float32Array(w.memory.buffer,mailbox+4*prefix,size).set(extra.subarray(offset,offset+size))
        }
        device.queue.submit([commit.finish()])
        return begun.map(({w,event},i)=>{
          if(event[4]>0) w.gpu_consume_shove(ticks)
          w.gpu_publish()
          states.get(w).fresh=false
          const at=i*stride
          const gait=n*stride+i*packed+1987
          const massMode=(start,side)=>{
            // Palm rows follow the variable-length contact prefix.
            const j=n*stride+i*packed+(start>=tail?prefix+start-tail:start)+6*side
            return {kg:result[j],offset:result[j+1],speed:result[j+2],relativeKinetic:result[j+3],
              potential:result[j+4],dissipation:result[j+5]}
          }
          const lumbar=n*stride+i*packed+1966
          const slip=n*stride+i*packed+prefix+4090-tail
          return {
            drives:actors[i].measure ? result.slice(at,at+count) : null,
            neuralPeak:Math.max(...result.subarray(at,at+count)),
            spineEnergy:result[lumbar]+result[lumbar+1]+result[lumbar+2],
            recruitment:lab?result.slice(driveRow,driveRow+driveWords):null,
            monitor:monitor && actors[i].monitor
              ? result.slice(brainRow+i*brainWords,brainRow+(i+1)*brainWords) : null,
            // Right then left, metres since entry into this motion.
            soleSlip:[0,2].map(k=>({path:result[slip+k],forward:result[slip+k+1]})),
            thighs:[massMode(1954,0),massMode(1954,1)],palms:[massMode(4078,0),massMode(4078,1)],
            phase:result[at+count]&3, runRequested:result[at+count]>=4,
            steps:result[at+count+1], recovery:result[at+count+2],
            aerialSteps:result[gait], bestAerialSteps:result[gait+1],
            forwardLandings:result[gait+2], stepSpeed:result[gait+3],
          }
        })
      }catch(e){
        for (const {w} of begun) w.gpu_abort()
        for (const w of incoming) { free.push(states.get(w).slot); states.delete(w) }
        throw e
      }finally{
        if(spill?.mapState==='mapped')spill.unmap()
        if(read.mapState==='mapped')read.unmap()
        if(inspect?.mapState==='mapped')inspect.unmap()
        busy=false
      }
    },
    close(){
      if(busy) throw Error('Motor tick in progress')
      closed=true
      for(const b of buffers)b.destroy()
      states.clear()
    },
  }
}
