// Browser fixtures used by ana-motor-webgpu.mjs --mechanics. The only CPU
// hand deformation here is the independent oracle for the compute pass.
import { handSurface, reliefCount, hypothenarBase } from './hand-gpu.js'
import { bindHands, handResponse } from './hand-tissue.js'
import table from './hand-table.json' with { type:'json' }
import frames from './docs/studies/hands/hand-frames.json' with { type:'json' }

function sample(w) {
  const start=w.ana_tick(0)+512*4
  return new Float32Array(w.memory.buffer,start,1246)
}

// Measure the actual rays and pads independent of camera foreshortening.
// Palm-local +x points towards the thumb, +z dorsally after reflection.
export function landmarks(w) {
  const s=sample(w)
  const pos=b=>[...s.slice(12*b,12*b+3)]
  const axis=(b,k)=>[0,1,2].map(i=>s[12*b+3+3*i+k])
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
  const mm=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))*1000
  const deg=cos=>Math.acos(Math.min(1,Math.max(-1,cos)))*180/Math.PI
  return table.sides.map(({links},side)=>{
    const ids=links.map(l=>l[0])
    const palm=ids[15], thumb=ids[14], meta=ids[12]
    const tip=pos(thumb).map((x,k)=>x-frames[14].long*axis(thumb,1)[k])
    const v=tip.map((x,k)=>x-pos(palm)[k])
    const local=[0,1,2].map(k=>1000*dot(axis(palm,k),v)*(k===2&&side?-1:1))
    const metacarpal=deg(dot(axis(meta,1),axis(palm,1)))
    const nail=deg(dot(axis(thumb,2),axis(palm,2)))
    const wrist=deg(dot(axis(side?32:3,1),axis(palm,1)))
    const span=mm(tip,pos(ids[0]))
    if(![...local,metacarpal,nail,wrist,span].every(Number.isFinite)) throw Error('Invalid hand frame')
    const pads=[2,5,8,11].map(i=>{
      const b=ids[i]
      const delta=pos(b).map((x,k)=>x-frames[i].long*axis(b,1)[k]-pos(palm)[k])
      return 1000*dot(axis(palm,2),delta)*(side?-1:1)
    })
    // Signed separation of the rounded thumb pad from the two
    // opposing fingers. Use the fitted capsule dimensions in metres.
    const pad=pos(thumb).map((x,k)=>x-(frames[14].long-frames[14].thick)*axis(thumb,1)[k])
    const gap=Math.min(...ids.slice(0,6).map((b,i)=>{
      const rel=pos(b).map((x,k)=>x-pad[k])
      const u=axis(b,1), f=frames[i]
      const length=f.long-(i%3===2?f.thick:0)
      const along=Math.min(length,Math.max(0,dot(rel,u)))
      return 1000*(Math.hypot(...rel.map((x,k)=>x-along*u[k]))-f.thick-frames[14].thick)
    }))
    return {local,metacarpal,nail,wrist,span,pads,gap}
  })
}

export function checkHands(device,batch,bound) {
  const U=GPUBufferUsage
  const channels=device.createBuffer({size:4*reliefCount,usage:U.COPY_SRC|U.COPY_DST})
  const reference=handResponse()
  async function download(buffer) {
    const read=device.createBuffer({size:buffer.size,usage:U.COPY_DST|U.MAP_READ})
    const cmd=device.createCommandEncoder()
    cmd.copyBufferToBuffer(buffer,0,read,0,buffer.size)
    device.queue.submit([cmd.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange().slice())
    read.destroy()
    if(!data.every(Number.isFinite)) throw Error('Nonfinite hand deformation')
    return data
  }
  async function read(actor) {
    const cmd=device.createCommandEncoder()
    batch.copyHands(actor.runtime,cmd,channels)
    device.queue.submit([cmd.finish()])
    return download(channels)
  }
  return {
    async tick(actor){
      const actual=await read(actor)
      const expected=reference.step(sample(actor.w),1/240)
      for(let i=0;i<reliefCount;i++) if(i>=hypothenarBase || i%48<45) bound('handReliefMm',Math.abs(actual[i]-expected[i]),.0001)
    },
    async compare(single,grouped){
      const a=await read(single), b=await read(grouped)
      const channel=a.findIndex((v,i)=>v!==b[i])
      if(channel>=0) throw Error('Hand lag depends on submission size at '+channel+': '+a[channel]+' vs '+b[channel])
      const lag=[45,93].map(i=>Math.hypot(...a.slice(i,i+3)))
      if(!lag.every(v=>v>.001 && v<3)) throw Error('Invalid inertial motion '+lag)
      // Both dorsal knuckles and both palm pads, with an extra mesh
      // channel to catch damage to unrelated attributes or UVs.
      const pos=[],nor=[],base=[],wrists=[]
      for(const sign of [1,-1]){
        const z=.2*sign
        wrists.push({at:[0,0,z],k:1})
        for(const [x,y,d] of [[.019,-.085,1],[0,-.082,1],[.008,-.05,-1],[.02,-.035,-1],[-.021,-.04,-1]]){
          const p=[x,y,z+sign*d*.009], n=[0,0,sign*d]
          pos.push(...p);nor.push(...n);base.push(...p,...n,17)
        }
      }
      const n=pos.length/3
      const fit=bindHands({n,pos,nor,part:new Uint8Array(n).fill(1)},wrists,7)
      if(fit.points.length!==n) throw Error('Incomplete hand fixture')
      const rest=new Float32Array(base), ref=rest.slice()
      const body=device.createBuffer({size:rest.byteLength,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
      const uniform=device.createBuffer({size:96,usage:U.COPY_DST|U.COPY_SRC})
      device.queue.writeBuffer(body,0,rest)
      const surface=await handSurface(device,body,(cmd,buffer)=>batch.copyHands(single.runtime,cmd,buffer))
      surface.bind(fit,rest)
      for(const calm of [false,false,true]){
        surface.update(uniform,0,calm)
        const vertices=await download(body)
        if(calm){a.fill(0,45,48);a.fill(0,93,96)}
        fit.apply(rest,ref,a)
        if(ref.every((v,i)=>v===rest[i])) throw Error('No surface motion')
        ref.forEach((v,i)=>bound('handVertex',Math.abs(vertices[i]-v),1e-6))
        const fine=await download(uniform)
        if(!fine.every((v,i)=>v===a[i<12?i:i+36])) throw Error('Hand shading mismatch')
      }
      surface.close()
      body.destroy()
      uniform.destroy()
      channels.destroy()
      return lag
    }
  }
}

// Distance between any two finite centre lines. Test the unconstrained
// closest points and the four boundaries separately, including parallels.
function segmentDistance([a,b],[c,d]){
  const sub=(x,y)=>x.map((v,i)=>v-y[i])
  const dot=(x,y)=>x.reduce((q,v,i)=>q+v*y[i],0)
  const u=sub(b,a), v=sub(d,c), r=sub(a,c)
  const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),ur=dot(u,r),vr=dot(v,r)
  const det=uu*vv-uv*uv
  let best=Infinity
  function test(s,t){
    s=Math.min(1,Math.max(0,s))
    t=Math.min(1,Math.max(0,t))
    best=Math.min(best,Math.hypot(...r.map((x,i)=>x+s*u[i]-t*v[i])))
  }
  if(det>1e-20)test((uv*vr-vv*ur)/det,(uu*vr-uv*ur)/det)
  for(const end of [0,1]){
    test(end,vv?(vr+end*uv)/vv:0)
    test(uu?(end*uv-ur)/uu:0,end)
  }
  return best
}

// Read the subject's own collision descriptors. Compare both phalanges
// of the thumb with every phalanx of each finger. No camera, reference
// hand length or fixed radii enter this measurement.
function thumbClearance(w){
  const ptr=w.gpu_model()
  const m=new Float32Array(w.memory.buffer,ptr,w.gpu_model_words())
  const s=sample(w)
  return table.sides.map(({links},side)=>{
    const ids=links.map(l=>l[0])
    function cap(i){
      const a=9000+10*i,b=12*m[a+7]
      const ends=[a,a+3].map(p=>[0,1,2].map(k=>{
        const o=b+3+3*k
        return s[b+k]+s[o]*m[p]+s[o+1]*m[p+1]+s[o+2]*m[p+2]
      }))
      return {ends,r:m[a+6]}
    }
    let min=Infinity,pairs=0
    for(let j=0;j<m[7819];j++){
      const o=10000+6*j
      if(m[o]!==2)continue
      const i=m[o+1],k=m[o+2]
      if(!ids.slice(0,12).includes(m[9007+10*i]) || !ids.slice(13,15).includes(m[9007+10*k]))continue
      const a=cap(i), b=cap(k)
      min=Math.min(min,1000*(segmentDistance(a.ends,b.ends)-a.r-b.r-m[o+3]))
      pairs++
    }
    if(pairs!==24 || !Number.isFinite(min))throw Error('Incomplete thumb pairs on hand '+side)
    const q=[...s.slice(975+23*side,979+23*side)]
    return {mm:min,q}
  })
}

// The reported normal impulse belongs to the last substep. Compare the
// two local surfaces in that contact, ignoring tangential friction.
function loadedDigits(w){
  const state=sample(w)
  const rows=new Float32Array(w.memory.buffer,w.gpu_mailbox(),4016)
  const mass=new Float32Array(w.memory.buffer,w.gpu_model(),3)[1]
  return table.sides.map(({links},side)=>{
    const ids=links.map(l=>l[0])
    let peak=0,depth=0,sum=0,pair=null
    for(let j=0;j<rows[1969];j++){
      const o=2000+16*j, a=rows[o+1], b=rows[o+2]
      const i=ids.indexOf(a), k=ids.indexOf(b)
      if(i<0 || i>=12 || k<13 || k>14 || rows[o+11]<=0)continue
      const force=rows[o+11]*mass*240
      peak=Math.max(peak,force)
      sum+=force
      const mm=-1000*rows[o+14]
      if(mm<=depth)continue
      depth=mm
      const pad=id=>(side?-1:1)*[0,1,2].reduce((v,q)=>v+rows[o+8+q]*state[12*id+5+3*q],0)
      pair=[i,k,pad(a),-pad(b)]
    }
    return {peak,sum,depth,pair}
  })
}

// Different bodies share the dispatch, never a palm frame. Two extra
// copies of Ana receive opposite commands with muscle strength zero.
// Compare actual published joint origins, independent of the ray sensor.
export async function checkThumbRelease(module,batch,device) {
  const actors=Array.from({length:14},(_,i)=>{
    const w=new WebAssembly.Instance(module,{}).exports
    w.ana_who(i < 12 ? i : 0)
    w.ana_body(2)
    if(!w.gpu_stand(i < 12 ? .8+i*.03 : 1,0,0)) throw Error('Hand cohort initialisation')
    return {runtime:w,mode:'hands',hand:1}
  })
  function rays({runtime:w}){
    const frame=sample(w)
    return table.sides.map(({links},side)=>{
      const palm=12*links[15][0], a=12*links[12][0], b=12*links[13][0]
      const v=[0,1,2].map(k=>frame[b+k]-frame[a+k])
      return [0,1,2].map(k=>v.reduce((d,c,i)=>d+c*frame[palm+3+3*i+k],0)*
        (side && k===2?-1:1)/Math.hypot(...v))
    })
  }
  const records=new Map(actors.map(a=>[a,[[],[]]]))
  async function hold(){
    for(let i=0;i<15;i++){
      await batch.step(actors.reverse(),8)
      for(const a of actors)loadedDigits(a.runtime).forEach((v,s)=>records.get(a)[s].push(v))
    }
    actors.reverse()
    return actors.map(rays)
  }
  // The two direct muscle lines are actual attachment sites from the
  // published body. Check excursion against measured length, independent
  // of the GPU capacity calculation and of rendered skin influences.
  // Read both actual skin channels from the same committed GPU snapshots.
  // Only the test downloads these, once per hold.
  async function palms(){
    const cmd=device.createCommandEncoder()
    const buffers=actors.map(({runtime})=>{
      const b=device.createBuffer({size:4*reliefCount,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
      batch.copyHands(runtime,cmd,b)
      return b
    })
    device.queue.submit([cmd.finish()])
    return Promise.all(buffers.map(async (b,i)=>{
      await b.mapAsync(GPUMapMode.READ)
      const mm=new Float32Array(b.getMappedRange()).slice(hypothenarBase)
      b.destroy()
      return measure(actors[i].runtime,mm)
    }))
  }
  function measure(w,mm){
    const s=sample(w)
    if(s[1067]!==35) throw Error('Missing hypothenar readout')
    return [0,1].map(side=>{
      const o=1068+10*side
      const length=Math.hypot(...[0,1,2].map(j=>s[o+4+j]-s[o+7+j]))
      const cup=i=>s[1063+2*side+i]*180/Math.PI
      return {ring:cup(0),little:cup(1),reliefMm:mm[side],length,activation:s[o],force:s[o+1]}
    })
  }
  const gaps=()=>actors.slice(0,12).map(a=>thumbClearance(a.runtime))
  for(const a of actors)a.hand=0
  await hold()
  const rest=gaps()
  for(let i=0;i<3;i++)await batch.step(actors,8)
  const raised=gaps()
  for(const a of actors)a.hand=1
  const closed=await hold()
  const clenched=gaps()
  const fist=await palms()
  const twins=()=>actors.slice(12).map(a=>sample(a.runtime))
  const identical=([a,b])=>a.every((x,i)=>Number.isFinite(x) && x===b[i])
  if(!identical(twins())) throw Error("Different starting states in the muscle-off check")
  for(const a of actors) a.hand=2
  for(const a of actors.slice(12)) a.runtime.ana_limp(1)
  actors[13].hand=1
  const opened=await hold()
  const spread=await palms()
  const extended=gaps()
  if(!identical(twins()))
    throw Error('Hand command changed physical state with muscles off')
  actors.length=12
  for(const a of actors) a.hand=1
  const again=await hold()
  const returnFist=await palms()
  for(const a of actors)a.hand=0
  await hold()
  const released=gaps()
  return actors.map((_,i)=>opened[i].map(([radial,distal,dorsal],side)=>{
    const start=closed[i][side][2], end=again[i][side][2]
    if(!(radial>.4 && distal<-.6 && dorsal>-.4 && dorsal<-.1 &&
        dorsal-start>.18 && dorsal-end>.18 && Math.abs(start-end)<.1))
      throw Error('Opening or return failed '+[i,side,radial,distal,dorsal,start,end])
    const palm=[fist[i][side],spread[i][side],returnFist[i][side]]
    const [a,b,c]=palm
    if(!palm.every(p=>Object.values(p).every(Number.isFinite) &&
             p.little>=-3.5 && p.little<=22.5 && p.ring>=-3.5 && p.ring<=10.5) ||
       !(a.force>0 && c.force>0 && a.activation>b.activation &&
         Math.min(a.little,c.little)-b.little>2 &&
         Math.min(a.reliefMm,c.reliefMm)>b.reliefMm+.01 &&
         b.length-Math.max(a.length,c.length)>.0003))
      throw Error('Hypothenar contraction or release failed '+JSON.stringify({i,side,palm}))
    const clearance=[rest,raised,clenched,extended,released].map(v=>v[i][side])
    const loads=records.get(actors[i])[side]
    const deepest=loads.reduce((a,b)=>a.depth>b.depth?a:b)
    const maximum=Math.max(...loads.map(l=>l.peak))
    const held=[14,29,44,59,74].map(j=>loads[j].sum)
    return {radial,distal,dorsal,start,end,palm,clearance,deepest,maximum,held}
  }))
}

// Isolate the production contact functions. The oracle evaluates depth
// directly at a known load rather than repeating the shader's inverse.
export async function checkDigitContact(device) {
  const {digitContactWGSL}=await import('./contacts-gpu.js')
  const cases=[]
  for(const z of [-1,-.42,0,1])for(const t of [-1,.75,1]){
    for(const f of [.001,.5,3.5,7,12,14])for(const sign of [-1,1]){
      const mm=sign===1?.00084:.0011, mass=sign===1?.82:1.12
      const pad=(1+z)*1.35/2+(1+t)*1.85/2
      const back=(2-z-t)*.65/2
      const gap=-mm*(pad*f/(3.5+f)+back*f/(7+f))
      const k=1/(mass*mm*(pad*3.5/(3.5+f)**2+back*7/(7+f)**2))
      cases.push([sign,z,t,mm,mass,gap,k,f])
    }
  }
  const values=new Float32Array(cases.flat()),size=values.byteLength
  const U=GPUBufferUsage
  const output=device.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
  const read=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
  device.queue.writeBuffer(output,0,values)
  const module=device.createShaderModule({code:digitContactWGSL+`
    @group(0) @binding(0) var<storage,read_write> data:array<f32>;
    @compute @workgroup_size(1) fn samplePair(@builtin(global_invocation_id) id:vec3u){
      let i=id.x*8;
      let s=data[i];
      let a=digitSurface(1.35*s,data[i+1]*s,.65);
      let b=digitSurface(1.85*s,data[i+2]*s,.65);
      let row=digitPair(data[i+5],a+b,data[i+3],data[i+4],3.5);
      data[i+6]=row.x;
      data[i+7]=-row.x*row.y*data[i+4];
      let line=vec3f(0.,.05,0.);
      let pt=vec3f(.01,.04,0.);
      data[i]=segmentPair(line,vec3f(0.),-pt).x;
      data[i+1]=segmentPair(vec3f(0.),line,pt).y;
    }`})
  const pipe=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'samplePair'}})
  const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass()
  pass.setPipeline(pipe)
  pass.setBindGroup(0,device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:output}}]}))
  pass.dispatchWorkgroups(cases.length)
  pass.end()
  encoder.copyBufferToBuffer(output,0,read,0,size)
  device.queue.submit([encoder.finish()])
  await read.mapAsync(GPUMapMode.READ)
  const data=new Float32Array(read.getMappedRange().slice())
  output.destroy()
  read.destroy()
  for(const [i,row] of cases.entries()){
    for(const k of [0,1,6,7]){
      const expected=k<2?.8:row[k]
      if(!(Math.abs(data[i*8+k]/expected-1)<1e-5))
        throw Error('Digit contact '+i+' channel '+k+' got '+data[i*8+k]+' expected '+expected)
    }
  }
}
