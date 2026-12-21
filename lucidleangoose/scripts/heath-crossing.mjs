// Drive the actual plaza cast, including the delayed starts and destinations.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'
import {plaza} from '../src/engine/characters/heath-plaza.js'
import {streetCast,ana,mira2,streetLook,chestSupport,chestTransfer} from './heath-presets.mjs'
import {contactCode} from './heath-contact-view.mjs'
import {stanceLayout,stateFloats} from '../src/engine/characters/reflex-balance.js'
import {dressSource} from './heath-wardrobe.mjs'
import {lensCode,personShader} from './heath-human.mjs'
import {transferCode} from './heath-surface.mjs'
import {cityCode} from './heath-promenade.mjs'
import {walkingOrder,stanceSites} from './heath-ensemble.mjs'

const individual=process.argv.includes('--individual')
const tendons=individual||process.argv.includes('--tendon')
const heelResponse=tendons||process.argv.includes('--heel')
const smoothTransfer=heelResponse||process.argv.includes('--smooth')
const stride=smoothTransfer||process.argv.includes('--stride')
const loading=stride||process.argv.includes('--loading')
const forefoot=loading||process.argv.includes('--toe')
const edges=forefoot?6:4
const cast=streetCast.map(p=>p.id==='robin'?ana:p.id==='nell'?mira2:p)
const titan=!process.argv.includes('--wharf')
const map=stanceSites(titan,true)
const looks=cast.map((p,i)=>streetLook(p,i,titan?'titan':'wharf'))
const rows=cast.map((p,i)=>({...walkingOrder(p,i,forefoot,stride,individual),...stanceProfile(p),depth:p.depth,
  support:chestSupport(p.form,'balance')}))
// Get actual heel and toe vertices of both shoes in the selected street outfits.
// Compare the world positions from the shipping vertex path with the
// mean of the two raw contact corners. Independent CPU lane transform.
const sources=['F','M'].map(form=>readFileSync('docs/studies/picture-house/heath-human-'+form+'.bin'))
const packed=cast.flatMap((p,i)=>{
  const src=sources[+(p.form==='M')]
  const look=looks[i]
  const {bytes}=dressSource(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength),p.form,look,p.source??p.id,!titan&&(i===5||i===11))
  const xyz=new Int16Array(bytes.buffer)
  const shoes=[1,-1].map(sign=>{
    const sole=[]
    for(let j=0;j<bytes.length;j+=24)if(xyz[j/2+1]===-820&&Math.sign(xyz[j/2+3])===sign)sole.push(j)
    sole.sort((a,b)=>xyz[a/2]-xyz[b/2])
    // The cap fan's centre at the bend line, between its two edges.
    const ball=sole.find(j=>xyz[j/2]===1000&&xyz[j/2+2]===xyz[sole[0]/2+2])
    if(forefoot)assert.notEqual(ball,undefined,p.id)
    return [sole[0],sole.at(-1),ball]
  })
  const samples=[...shoes.flatMap(s=>s.slice(0,2)),...shoes.map(s=>s[2])]
  return samples.slice(0,edges).flatMap(j=>Array.from(new Uint32Array(bytes.buffer,j,6)))
})
const shader=stanceLayout+lensCode+transferCode+personShader(true,true)+cityCode+(loading?contactCode(true,true):'')+`
@group(0) @binding(4) var<storage,read> words:array<u32>;
@group(0) @binding(5) var<storage,read_write> result:array<vec4f>;
fn halves(v:u32)->vec2i{
  return vec2i(bitcast<i32>(v<<16u)>>16u,bitcast<i32>(v)>>16u);
}
@compute @workgroup_size(${edges})
fn fittedEdge(@builtin(local_invocation_index) j:u32){
  let i=u32(lens.selected)*${edges}u+j;
  let b=6u*i;
  let v=Tailoring(vec4i(halves(words[b]),halves(words[b+1u])),unpack4x8snorm(words[b+2u]),
    unpack2x16float(words[b+3u]),unpack4x8unorm(words[b+4u]),unpack4x8unorm(words[b+5u]));
  result[i]=vec4f(place(fitPerson(v)).world,1.);
  ${loading?`if(j<2u){
    let slot=u32(lens.selected);
    let point=pressurePoint(slot,j);
    result[${cast.length*edges}u+slot*2u+j]=vec4f(streetPoint(point.xyz),point.w);
  }`:''}
}`
// Neutral tint. Match the scene's shape and garment support uniforms.
const lenses=cast.map((p,i)=>[1,1,1,12,0,0,i,0,...p.shape,
  chestTransfer(p.form,'walk',looks[i]),1,p.face??i,+(p.form==='F')])
const frames=210
const trace=await withRecoveryPage(page=>page.evaluate(async ({tendons,heelResponse,smoothTransfer,longStride,rows,frames,map,lenses,shader,packed,people,forefoot,loading,edges,stateFloats})=>{
  const d=await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors=[]
  d.onuncapturederror=e=>errors.push(e.error.message)
  const sim=await fixture.makeBodyAVBD(d,rows,1,{spatial:true,walking:true,forefoot,loading,longStride,smoothTransfer,heelResponse,tendons,sweeps:'adaptive'})
  const U=GPUBufferUsage
  const module=d.createShaderModule({code:shader})
  const pipeline=await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'fittedEdge'}})
  const store=(data,usage=U.STORAGE)=>{
    const buffer=d.createBuffer({size:data.byteLength,usage:usage|U.COPY_DST})
    d.queue.writeBuffer(buffer,0,data)
    return {buffer}
  }
  const vertices=store(new Uint32Array(packed)),city=store(new Float32Array(map))
  const solved=loading?d.createBindGroup({layout:pipeline.getBindGroupLayout(1),
    entries:[{binding:4,resource:{buffer:sim.memory}}]}):null
  const result=store(new Float32Array(rows.length*(edges+(loading?2:0))*4),U.STORAGE|U.COPY_SRC)
  const groups=rows.map((_,i)=>{
    const [pose,controls]=sim.bindings(i)
    const lens=store(new Float32Array(lenses[i]),U.UNIFORM)
    return d.createBindGroup({layout:pipeline.getBindGroupLayout(0),
      entries:[pose,lens,city,controls,vertices,result].map((resource,binding)=>({binding,resource}))})
  })
  const size=sim.bodies.size+sim.memory.size+result.buffer.size
  const read=d.createBuffer({size:(frames+1)*size,usage:U.COPY_DST|U.MAP_READ})
  for(let n=0;n<=frames;n++){
    const enc=d.createCommandEncoder()
    sim.advanceBatch(16,!n,rows.map(({command,delay,depth,support})=>({...command,depth,support,
      stepLength:(n-1)*16<delay?0:command.stepLength})),240)
    sim.upload()
    sim.encode(enc)
    const pass=enc.beginComputePass()
    pass.setPipeline(pipeline)
    if(solved)pass.setBindGroup(1,solved)
    for(const group of groups){pass.setBindGroup(0,group);pass.dispatchWorkgroups(1)}
    pass.end()
    enc.copyBufferToBuffer(sim.bodies,0,read,n*size,sim.bodies.size)
    enc.copyBufferToBuffer(sim.memory,0,read,n*size+sim.bodies.size,sim.memory.size)
    enc.copyBufferToBuffer(result.buffer,0,read,n*size+sim.bodies.size+sim.memory.size,result.buffer.size)
    d.queue.submit([enc.finish()])
  }
  await read.mapAsync(GPUMapMode.READ)
  if(errors.length)throw Error(errors.join('\n'))
  const state=new Float32Array(read.getMappedRange())
  return rows.map((_,i)=>Array.from({length:frames+1},(_,n)=>{
    const k=(sim.bindings(i)[0].offset+n*size)/4
    const site=(people+i)*4
    const links=(n*size+sim.bodies.size)/4
    let error=0
    for(let j=0;j<edges;j++){
      const l=links+i*sim.strideFloats+(11+2*j)*16+12
      const mid=axis=>(state[l+axis]+state[l+axis+16])*.5
      const index=links+sim.memory.size/4+4*edges*i+4*j
      const x=map[site]+map[site+2]*mid(0)-map[site+3]*mid(2)
      const z=map[site+1]+map[site+3]*mid(0)+map[site+2]*mid(2)
      error=Math.max(error,Math.hypot(state[index]-x,state[index+1]-mid(1),state[index+2]-z))
    }
    let pressureError=0,points=0
    if(loading)for(const leg of [0,1]){
      const index=links+sim.memory.size/4+4*(edges*rows.length+2*i+leg)
      const pose=k+leg*stateFloats
      const sum=[0,0,0]
      let load=0
      for(const pair of [11+4*leg,13+4*leg,19+2*leg])for(const edge of [0,1]){
        const p=links+i*sim.strideFloats+16*(pair+edge)
        const force= -state[p+9]
        load+=force
        for(let dim=0;dim<3;dim++)sum[dim]+=force*state[p+12+dim]
      }
      if(Math.abs(load-state[index+3])>.001||Math.abs(load-state[pose+32]-state[pose+33])>.001)
        throw Error('Contact load mismatch')
      if(load<=10)continue
      points++
      const [x,y,z]=sum.map(v=>v/load)
      const dx=map[site]+map[site+2]*x-map[site+3]*z-state[index]
      const dz=map[site+1]+map[site+3]*x+map[site+2]*z-state[index+2]
      pressureError=Math.max(pressureError,Math.hypot(dx,y-state[index+1],dz),
        Math.abs(x-state[pose]-state[pose+35]))
    }
    return {error,pressureError,points,bend:state[k+20],x:state[k+44],lost:state[k+11],steps:state[k+14],phase:state[k+12],pitch:state[k+4]}
  }))
},{tendons,heelResponse,smoothTransfer,longStride:stride,rows,frames,map:Array.from(map),lenses,shader,packed,forefoot,loading,edges,stateFloats,people:plaza.people}))
const output=['person,'+(individual?'rate_percent,':'')+'brake_after_m,steps,final_hip_m,last_phase,lost,peak_pitch_deg,max_edge_error_um'+(forefoot?',peak_R_toe_deg':'')+(loading?',pressure_points,max_cop_error_um':'')]
let nearest=Infinity
for(const [i,states] of trace.entries()){
  const last=states.at(-1)
  const k=(plaza.people+i)*4
  for(const [n,{x}] of states.entries())for(let j=0;j<i;j++){
    const m=(plaza.people+j)*4
    nearest=Math.min(nearest,Math.hypot(map[k]+map[k+2]*x-map[m]-map[m+2]*trace[j][n].x,map[k+1]-map[m+1]))
  }
  output.push([cast[i].id,...(individual?[Math.round(rows[i].command.paceScale*100)]:[]),rows[i].command.walkTo.toFixed(3),last.steps,last.x.toFixed(3),last.phase,
    +states.some(r=>r.lost),Math.round(Math.max(...states.map(r=>r.pitch))*180/Math.PI),
    (1e6*Math.max(...states.map(r=>r.error))).toFixed(3),...(forefoot?[(Math.max(...states.map(r=>r.bend))*180/Math.PI).toFixed(2)]:[]),
    ...(loading?[states.reduce((n,r)=>n+r.points,0),(1e6*Math.max(...states.map(r=>r.pressureError))).toFixed(3)]:[])].join(','))
}
console.log(output.join('\n'),'\nMinimum horizontal separation of lane centres',nearest)
assert.ok(nearest>.8)
for(const [i,states] of trace.entries()){
  const last=states.at(-1)
  assert.ok(states.every(s=>Number.isFinite(s.x)&&!s.lost&&s.error<.000005),cast[i].id)
  if(loading)assert.ok(states.every(s=>s.pressureError<.000005)&&states.some(s=>s.points===2),cast[i].id)
  if(forefoot)assert.ok(states.some(s=>s.bend>.05),cast[i].id)
  assert.ok(last.steps>=4&&last.phase===0&&last.x>=rows[i].command.walkTo,cast[i].id)
}
if(process.env.TABLE)writeFileSync(process.env.TABLE,output.join('\n')+'\n')
