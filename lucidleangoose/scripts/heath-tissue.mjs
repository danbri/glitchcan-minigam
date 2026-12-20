// First run STANCE_TRACE=... node scripts/stance-gpu.mjs. This test also
// isolates tissue in a stationary frame so that activation cannot hide
// behind acceleration of the bones. Only tests read GPU data back.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {tissueCode,tissueFloats,regionIds} from '../src/engine/characters/reflex-tissue.js'
import {stateFloats,tissueStart} from '../src/engine/characters/reflex-balance.js'

const trace=JSON.parse(readFileSync(process.argv[2],'utf8'))
const start=tissueStart
const bend=trace.results[trace.trials.findIndex(t=>t.amplitude===.7)]
assert.equal(bend[0].length,stateFloats)
function response(offset){
  const s=bend.map(row=>row.slice(start+offset,start+offset+8))
  const xy=s.map(row=>1000*Math.hypot(row[0],row[1]))
  const peakMm=Math.max(...xy)
  assert.ok(xy.at(-1)<.05&&peakMm>.1)
  return {peakMm,peakMs:25*(xy.indexOf(peakMm)-79),finalMm:xy.at(-1)}
}
const layers={thighMuscle:response(0),thighFat:response(8),calfMuscle:response(16),calfFat:response(24)}
for(let i=2;i<regionIds.length;i++)layers[regionIds[i]+'Fat']=response(i*tissueFloats+8)
assert.ok(layers.thighFat.peakMm>layers.thighMuscle.peakMm)
assert.ok(layers.calfFat.peakMm>layers.calfMuscle.peakMm)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
  '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
  '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
try{
  const page=await browser.newPage()
  await page.route('https://tissue.test/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://tissue.test/')
  const rows=await page.evaluate(async code=>{
    const adapter=await navigator.gpu.requestAdapter()
    const device=await adapter.requestDevice()
    const module=device.createShaderModule({code:code+`
      struct Trial { peak:vec4f, last:vec4f, check:vec4f }
      @group(0) @binding(0) var<storage,read_write> trial:array<Trial>;
      @compute @workgroup_size(8)
      fn run(@builtin(local_invocation_index) i:u32){
        let recruit=select(0.,.65,i%2u==1u);
        var inner=MUSCLE;if(i==2u||i==3u){inner=FAT;}
        let base=layerCoeff(inner,.042,.235,recruit);
        let fat=layerCoeff(FAT,.019,.235,recruit);
        var s:Column;var p=vec4f(0);var err=0.;var at100=0.;
        let hz=select(240u,480u,i>=6u);
        for(var k=0u;k<hz;k++){
          let dv=select(vec3f(0),vec3f(.18,0,0),i>=4u&&k==0u);
          s=stepColumn(s,base,fat,dv,1./f32(hz));
          let a=s.inner.displacement;let b=s.outer.displacement;
          let scale=fibreScale(a.w);
          err=max(err,abs(scale.x*scale.y*scale.z-1.));
          p=max(p,abs(vec4f(a.x,b.x,a.w,b.w)));
          if(k+1u==hz/10u){at100=b.x;}
        }
        trial[i]=Trial(p,vec4f(s.inner.displacement.xw,s.outer.displacement.xw),
          vec4f(err,at100,base.rest.w,fat.rest.w));
      }`})
    const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==="error")
    if(errors.length)throw Error(errors.map(m=>m.message).join(" / "))
    const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'run'}})
    const size=8*12*4
    const dest=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const read=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
    const encoder=device.createCommandEncoder()
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:dest}}]}))
    pass.dispatchWorkgroups(1);pass.end();encoder.copyBufferToBuffer(dest,0,read,0,size)
    device.queue.submit([encoder.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const data=new Float32Array(read.getMappedRange())
    const rows=Array.from({length:8},(_,i)=>[...data.slice(12*i,12*i+12)])
    read.unmap();device.destroy();return rows
  },tissueCode)
  assert.ok(rows.flat().every(Number.isFinite))
  assert.ok(rows[0].every(x=>x===0))
  assert.deepEqual(rows[2],rows[3],'A passive column must ignore recruitment')
  assert.ok(rows[1][5]<-.10&&Math.abs(rows[1][5]-rows[1][10])<.0005)
  assert.ok(rows.every(r=>r[11]===0&&r[8]<1e-5))
  assert.ok(rows[4][1]>rows[4][0]&&Math.abs(rows[4][6])<.00005)
  assert.ok(rows[5][0]<rows[4][0],'Activated tissue should stiffen')
  const deltaMm=1000*Math.abs(rows[6][1]-rows[4][1])
  assert.ok(deltaMm<.5)
  console.log(JSON.stringify({adapter:trace.name,layers,impulse:{deltaV:.18,
    passivePeakMm:1000*rows[4][0],recruitedPeakMm:1000*rows[5][0],outerPeakMm:1000*rows[4][1],
    outerPeak480HzMm:1000*rows[6][1],deltaMm},maxLocalVolumeError:Math.max(...rows.map(r=>r[8])),
    fibreStretchAt65Percent:Math.exp(rows[1][5])},(_,v)=>typeof v==='number'?+v.toPrecision(6):v,2))
}finally{await browser.close()}
