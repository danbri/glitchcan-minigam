import test from 'node:test'
import assert from 'node:assert/strict'
import {ballCode} from '../src/engine/characters/heath-ball.js'

// CHROMIUM=/usr/bin/chromium node --test tests/heath-ball.test.js
test('Heath receives the opposite ball impulse once, then the ball bounces on the floor',
  {skip: !process.env.CHROMIUM}, async () => {
    const {chromium}=await import('playwright')
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:[
      '--enable-unsafe-webgpu','--use-vulkan=swiftshader','--use-angle=swiftshader',
      '--enable-unsafe-swiftshader','--enable-features=Vulkan']})
    try{
      const page=await browser.newPage()
      await page.route('https://ball.test/',r=>r.fulfill({body:'<!doctype html>'}))
      await page.goto('https://ball.test/')
      const rows=await page.evaluate(async code=>{
        const device=await (await navigator.gpu.requestAdapter()).requestDevice()
        const module=device.createShaderModule({code:code+`
          struct Trial { contact:vec4f, outgoing:vec4f, tally:vec4f }
          @group(0) @binding(0) var<storage,read_write> trials:array<Trial>;
          @compute @workgroup_size(3) fn run(@builtin(local_invocation_index) i:u32){
            let shoulder=vec2f(.4,1.5);
            let h=1./240.;
            let drift=vec2f(select(0.,1.,i==2u),0.);
            var b=launchBall(min(i+1u,2u),shoulder,select(12.,65.,i==2u));
            var r:Trial;
            for(var k=0u;k<240u;k++){
              let top=shoulder+f32(k)*h*drift;
              let mobility=mat3x3f(vec3f(.035,0,0),vec3f(0,.035,0),vec3f(0,0,.19));
              let s=ballStep(b,top-vec2f(0.,.55),top,drift,drift,mobility,-.08,h);
              if(s.impulse.x!=0.){
                r.contact=vec4f(s.point,s.impulse);
                r.outgoing=vec4f(s.ball.v.x,b.p.zw,b.v.z);
                r.tally.x+=1.;
              }
              if(b.v.y<0. && s.ball.v.y>0.){r.tally.y+=1.;}
              r.tally.z=min(r.tally.z,s.ball.p.y-b.p.z+.08);
              b=s.ball;
            }
            r.tally.w=b.v.w;
            trials[i]=r;
          }`})
        const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'run'}})
        const size=3*12*4
        const out=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
        const read=device.createBuffer({size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})
        const encoder=device.createCommandEncoder(),pass=encoder.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0,device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
          entries:[{binding:0,resource:{buffer:out}}]}))
        pass.dispatchWorkgroups(1)
        pass.end()
        encoder.copyBufferToBuffer(out,0,read,0,size)
        device.queue.submit([encoder.finish()])
        await read.mapAsync(GPUMapMode.READ)
        const data=new Float32Array(read.getMappedRange())
        return Array.from({length:3},(_,i)=>Array.from(data.slice(12*i,12*i+12)))
      },ballCode)
      for(const [i,[x,y,jx,jy,vx,r,m,e,hits,bounces,clearance,life]] of rows.entries()){
        const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,`${a} vs ${b}`)
        const speed=i===2?65:12,drift=i===2?1:0
        near(r,i===0?.105:.0335)
        near(m,i===0?.27:.057)
        assert.equal(hits,1)
        assert.ok(Math.abs(x-.54-drift*1.6/(speed+drift))<.005 && Math.abs(y-1.375)<.005)
        near(jy,0)
        near(jx+m*(vx+speed),0)
        near(vx-(drift+(.035+.19*(y-.95)**2)*jx),e*(speed+drift))
        assert.ok(bounces>=1 && clearance>=-1e-6)
        near(life,2)
      }
    }finally{await browser.close()}
  })
