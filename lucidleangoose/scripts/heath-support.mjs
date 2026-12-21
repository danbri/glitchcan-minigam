// Compare the GPU block with independent scalar bisection of force balance.
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {supportCode,supportRollCode} from '../src/engine/characters/vbd-support.js'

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
      // Independent 32-tick histories after the static samples.
      if(id.x<5u){
        let arm=vec4f(-.09,.09,-.09,.09);
        let inertia=vec2f(75.,4.)*14400.;
        // Start at static equilibrium with all four patches loaded.
        var q=vec2f(-75.*9.81/60000.,0.);
        var speed=vec2f(0.);
        for(var t=0u;t<32u;t++){
          var centre=0.;
          if(t>=8u){
            if(id.x==1u){centre=.2;}
            if(id.x==2u){centre=-.2;}
            if(id.x==3u){centre=.4;}
            if(id.x==4u&&t<16u){centre=.2;}
          }
          let k=select(vec4f(0.),vec4f(15000.),abs(arm-centre)<=vec4f(.16));
          let predicted=speed/120.-vec2f(9.81/14400.,0.);
          let free=q+predicted;
          let block=solveRollingSupport(-free.x-arm*free.y,k,arm,inertia);
          let dx=predicted+block.delta;
          q+=dx;
          speed=dx*120.;
          let index=(${n}u+id.x*32u+t)*3u;
          a[index]=vec4f(q,speed);
          a[index+1u]=block.load;
          a[index+2u]=vec4f(block.delta,centre,0.);
        }
      }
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
},{code:supportCode+supportRollCode,input:[...data,...Array(5*32*12).fill(0)],n}))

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

// Reconstruct force and moment from observed motion, independent of
// the GPU's correction values. Test immediate loss, symmetry and return.
const tick=(i,t)=>result.slice(12*(n+32*i+t),12*(n+32*i+t+1))
let worstN=0,worstNm=0
for(let i=0;i<5;i++){
  let v=0,w=0
  for(let t=0;t<32;t++){
    const [y,r,vy,vr,...row]=tick(i,t)
    const centre=t<8?0:[0,.2,-.2,.4,t<16?.2:0][i]
    let force=0,torque=0
    x.forEach((arm,p)=>{
      const f=Math.abs(arm-centre)>.16?0:15000*Math.max(0,-y-arm*r)
      assert.ok(Math.abs(f-row[p])<.001)
      force+=f
      torque+=arm*f
    })
    worstN=Math.max(worstN,Math.abs(75*((vy-v)*120+9.81)-force))
    worstNm=Math.max(worstNm,Math.abs(4*(vr-w)*120-torque))
    v=vy
    w=vr
    if(t<8||i===0)assert.ok(Math.abs(r)<1e-6&&Math.abs(v)<1e-5)
    if(i===2)assert.ok(Math.abs(r+tick(1,t)[1])<1e-6)
    if(i===3&&t>=8)assert.ok(Math.abs(vy+9.81*(t-7)/120)<1e-5&&force===0)
  }
  console.log(i,tick(i,31).slice(0,4))
}
assert.ok(tick(1,31)[1]>.1)
assert.ok(tick(4,31)[3]<0)
console.log({worstN,worstNm})
assert.ok(worstN<.01&&worstNm<.001)
