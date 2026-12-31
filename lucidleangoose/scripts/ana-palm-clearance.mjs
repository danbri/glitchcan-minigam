// Offline Holosuite check. Use the production vertex blend on the
// committed skin and bone buffers. The tet weights end at the wrist.
// No copies, test labels or measurements are added to the live app.
import './garments/figure-node.mjs'
const { bonesWGSL } = await import('../src/engine/ana/skin.js')
const { BONE_INDEX } = await import('../src/engine/characters/skin-shapes.js')

const probe = bonesWGSL(0,0) + /* wgsl */ `
@group(0) @binding(1) var<storage,read> body:array<u32>;
@group(0) @binding(2) var<storage,read_write> points:array<vec4f>;

@compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) id:vec3u){
  if(id.x>=arrayLength(&points)){return;}
  let k=id.x*24u;
  let b=(vec4u(body[k+18])>>vec4u(0,8,16,24))&vec4u(255);
  let c=(vec4u(body[k+19])>>vec4u(0,8,16,24))&vec4u(255);
  if(c.z!=1){return;}
  let a=bitcast<vec4f>(vec4u(body[k+12],body[k+13],body[k+14],body[k+15]));
  let d=bitcast<vec2f>(vec2u(body[k+16],body[k+17]));
  let p=vec4f(bitcast<vec3f>(vec3u(body[k],body[k+1],body[k+2])),1.);
  let left=p.z<0.;
  let palm=select(${BONE_INDEX.palm[0]}u,${BONE_INDEX.palm[1]}u,left);
  // Keep only vertices predominantly carried by a phalanx, including
  // its half-turn frame. Exclude the first metacarpal and thumb web.
  var thumb=0.;var finger=0.;
  for(var j=0u;j<6;j++){
    let q=select(b[j&3],c[j&3],j>=4)-palm;
    let w=select(a[j&3],d[j&1],j>=4);
    let ray=q%16;
    if(q<32 && ray>=14){thumb+=w;}
    if(q<32 && ray>=1 && ray<=12){finger+=w;}
  }
  if(max(thumb,finger)<=.5){return;}
  let tag=select(0.,2.,left)+select(1.,2.,thumb>.5);
  points[id.x]=vec4f(1000.*moved(blend(b,c,a,d),p),tag);
}`

export async function trackPalms(page) {
  await page.addInitScript(code=>{
    let device, skin, bones
    const create=GPUDevice.prototype.createBuffer
    GPUDevice.prototype.createBuffer=function(desc){
      const buffer=create.call(this,desc)
      if(desc.label==='Ana · body'){device=this;skin=buffer}
      if(desc.label==='Ana · bones')bones=buffer
      return buffer
    }
    window.palmClearance=async()=>{
      if(!skin || !bones || skin.size%96)throw Error('Missing live Ana skin or bone palette')
      const module=device.createShaderModule({code})
      const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'inspect'}})
      const size=skin.size/96*16,U=GPUBufferUsage
      const target=device.createBuffer({size,usage:U.STORAGE|U.COPY_SRC})
      const copy=device.createBuffer({size,usage:U.MAP_READ|U.COPY_DST})
      const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[bones,skin,target].map((buffer,binding)=>({binding,resource:{buffer}}))})
      const cmd=device.createCommandEncoder(),pass=cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(Math.ceil(size/(16*64)))
      pass.end()
      cmd.copyBufferToBuffer(target,0,copy,0,size)
      device.queue.submit([cmd.finish()])
      await copy.mapAsync(GPUMapMode.READ)
      const a=new Float32Array(copy.getMappedRange()),sets=[[],[],[],[]]
      for(let i=0;i<a.length;i+=4)if(a[i+3])sets[a[i+3]-1].push([a[i],a[i+1],a[i+2]])
      copy.destroy()
      target.destroy()
      // The closest pair of vertices gives an upper bound. Project all
      // points onto their separation axis for a conservative lower bound
      // on the distance between convex hulls of the sampled regions.
      return [0,2].map(side=>{
        const fingers=sets[side],thumb=sets[side+1]
        if(thumb.length<50 || fingers.length<200 || fingers.length<=thumb.length)throw Error('Incomplete phalanx surfaces')
        let upper=Infinity,axis
        for(const p of thumb)for(const q of fingers){
          const x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2],r=x*x+y*y+z*z
          if(r<upper){upper=r;axis=[x,y,z]}
        }
        upper=Math.sqrt(upper)
        const project=p=>(p[0]*axis[0]+p[1]*axis[1]+p[2]*axis[2])/upper
        const lower=Math.min(...thumb.map(project))-Math.max(...fingers.map(project))
        return {thumb:thumb.length,fingers:fingers.length,lower,upper}
      })
    }
  },probe)
}
