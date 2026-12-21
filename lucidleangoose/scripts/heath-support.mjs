// Compare the GPU block with independent scalar bisection of force balance.
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {supportCode} from '../src/engine/characters/vbd-support.js'

const n=4096, data=new Float32Array(n*12)
let seed=42
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
for(let i=0;i<n;i++){
  const depth=Array.from({length:4},()=>random()*.06-.02)
  const springs=depth.map(()=>random()<.2?0:random()*50000)
  data.set([...depth,...springs,10**(2+5*random())],12*i)
}
// Two pelvis and two posterior thigh samples, left and right, metres.
// A finite top face can disappear completely, or cover only one side.
const x=[-.09,.09,-.09,.09],z=[-.07,-.07,.07,.07]
const bench=(i,cx,width,height)=>{
  const d=z.map(v=>height-(v<0?.44:.445))
  const k=x.map(u=>Math.abs(u-cx)<=width/2?15000:0)
  data.set([...d,...k,75*120**2],12*i)
}
bench(0,0,.44,.46)
bench(1,.2,.32,.46)
bench(2,.4,.32,.46)
bench(3,0,.44,.43)

const result=await withRecoveryPage(page=>page.evaluate(async ({code,input,n})=>{
  const device=await (await navigator.gpu.requestAdapter()).requestDevice()
  device.pushErrorScope('validation')
  const module=device.createShaderModule({code:code+`
    @group(0) @binding(0) var<storage,read_write> a:array<vec4f>;
    @compute @workgroup_size(64)
    fn main(@builtin(global_invocation_id) id:vec3u){
      let j=id.x*3u;
      let r=solveSupport(a[j],a[j+1u],a[j+2u].x);
      a[j]=r.load;
      a[j+1u]=vec4f(r.lift);
    }`})
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}})
  const size=input.length*4,U=GPUBufferUsage
  const buffer=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC|U.COPY_DST})
  const out=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
  device.queue.writeBuffer(buffer,0,new Float32Array(input))
  const enc=device.createCommandEncoder(),pass=enc.beginComputePass()
  pass.setPipeline(pipeline)
  pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}}]}))
  pass.dispatchWorkgroups(n/64)
  pass.end()
  enc.copyBufferToBuffer(buffer,0,out,0,size)
  device.queue.submit([enc.finish()])
  const error=await device.popErrorScope()
  if(error)throw Error(error.message)
  await out.mapAsync(GPUMapMode.READ)
  return [...new Float32Array(out.getMappedRange())]
},{code:supportCode,input:[...data],n}))

let maxLift=0,maxForce=0
for(let i=0;i<n;i++){
  const j=12*i,D=data.slice(j,j+4)
  const load=(y,p)=>Math.max(0,D[p]-y)*data[j+4+p]
  let lo=0,hi=Math.max(0,...D)
  for(let t=0;t<60;t++){
    const mid=(lo+hi)/2
    if(D.reduce((s,_,p)=>s+load(mid,p),0)>mid*data[j+8])lo=mid
    else hi=mid
  }
  maxLift=Math.max(maxLift,Math.abs(result[j+4]-hi))
  const f=result.slice(j,j+4)
  f.forEach((v,p)=>{
    assert.ok(v>=0)
    if(!data[j+4+p]||D[p]<=result[j+4])assert.equal(v,0)
    maxForce=Math.max(maxForce,Math.abs(v-load(hi,p)))
  })
  if(i<4){
    const total=f.reduce((a,b)=>a+b)
    const moment=f.reduce((s,v,p)=>s+x[p]*v,0)
    if(i===0)assert.ok(total>0&&moment===0)
    if(i===1)assert.ok(total>0&&Math.abs(moment/total-.09)<1e-7)
    if(i>=2)assert.equal(total,0)
    console.log({i,total,moment})
  }
}
console.log({n,maxLift,maxForce})
assert.ok(maxLift<1e-7&&maxForce<.002)
