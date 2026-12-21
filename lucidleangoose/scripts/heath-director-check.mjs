// Identical staging and cue. At 3.6 s, replace the direction for part of
// the cast only. Read AVBD hips, feet and failure flags, never draw poses.
import assert from 'node:assert/strict'
import {withRecoveryPage} from './heath-recovery-fixture.mjs'
import {prepareAudience,attentionShader} from './heath-attention.mjs'
import {stageSites,compileNote,firstNote,participantNames,applyExits} from './heath-director.mjs'
import {plaza} from '../src/engine/characters/heath-plaza.js'
import {streetCast,ana,mira2} from './heath-presets.mjs'
import {habit,fitStaff} from './heath-habits.mjs'
import {stanceSites,walkingOrder} from './heath-ensemble.mjs'
import {stanceProfile} from '../src/engine/characters/avbd-body.js'

const cast=streetCast.map(p=>p.id==='nell'?mira2:p.id==='robin'?ana:fitStaff(p))
const names=participantNames(cast)
const rows=cast.map((p,i)=>({...stanceProfile(p),...walkingOrder(p,i,true,true).command,...habit(p).command,habit:habit(p).profile}))
const site=prepareAudience(stageSites(stanceSites(false,true)),'wharf','dragon',true)
site[15]=1/15
const revision={action:'hold',focus:'path',expression:'calm',
  parts:names.filter((_,i)=>i%2===0).map(person=>({person,action:'walk'}))}
const notes=[firstNote,revision].map(note=>Array.from(compileNote(note,names)))
const source=attentionShader(true)
const readings=await withRecoveryPage(async page=>{
  await page.addScriptTag({content:'const capacity=16;'+applyExits.toString()})
  return page.evaluate(async({rows,site,source,notes})=>{
    const d=await (await navigator.gpu.requestAdapter()).requestDevice()
    const U=GPUBufferUsage
    const errs=[]
    d.onuncapturederror=e=>errs.push(e.error.message)
    const batch=await fixture.makeBodyAVBD(d,rows,1,{spatial:true,walking:true,forefoot:true,loading:true,
      longStride:true,smoothTransfer:true,heelResponse:true,tendons:true,sweeps:'adaptive'})
    const module=d.createShaderModule({code:source})
    for(const e of (await module.getCompilationInfo()).messages)if(e.type==='error')throw Error(e.lineNum+' '+e.message)
    const pipe=await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'attend'}})
    const create=size=>d.createBuffer({size,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
    const city=create(site.length*4),pose=create(512),advice=create(128),stage=create(256),exits=create(256)
    const group=d.createBindGroup({layout:pipe.getBindGroupLayout(0),
      entries:[city,pose,advice,stage,exits].map((buffer,binding)=>({binding,resource:{buffer}}))})
    d.queue.writeBuffer(city,0,new Float32Array(site))
    const n=150,read=d.createBuffer({size:512*n,usage:U.MAP_READ|U.COPY_DST})
    for(let frame=0;frame<n;frame++){
      const enc=d.createCommandEncoder()
      if(frame===0||frame===54){
        d.queue.writeBuffer(stage,0,new Float32Array(notes[+(frame>0)]))
        enc.clearBuffer(exits)
      }
      batch.advanceBatch(16,!frame,frame?rows:rows.map(()=>({})),240)
      batch.upload()
      if(frame)applyExits(enc,exits,batch)
      batch.encode(enc)
      for(let i=0;i<16;i++){
        const {buffer,offset}=batch.bindings(i)[0]
        enc.copyBufferToBuffer(buffer,offset+44*4,pose,16*i,16)
        enc.copyBufferToBuffer(buffer,offset+8*4,pose,16*(i+16),16)
        enc.copyBufferToBuffer(buffer,offset+44*4,read,frame*512+16*i,4)
        enc.copyBufferToBuffer(buffer,offset+11*4,read,frame*512+16*i+4,4)
        enc.copyBufferToBuffer(buffer,offset+14*4,read,frame*512+16*i+8,4)
      }
      const pass=enc.beginComputePass()
      pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1);pass.end()
      enc.copyBufferToBuffer(exits,0,read,frame*512+256,256)
      d.queue.submit([enc.finish()])
    }
    await read.mapAsync(GPUMapMode.READ)
    const a=new Float32Array(read.getMappedRange())
    if(errs.length||!a.every(Number.isFinite))throw Error(errs.join()||'nonfinite')
    return rows.map((_,i)=>{
      const value=(f,k)=>a[128*f+4*i+k]
      let lost=-1
      for(let f=0;f<n;f++)if(value(f,1)){lost=f;break}
      return [value(53,66),value(53,65),value(53,0),value(70,64),value(149,0),value(149,2),lost]
    })
  },{rows,site:Array.from(site),source,notes})
})
console.log('person,onset_s,goal_m,hip_at_revision_m,stride_after_revision_m,final_hip_m,steps,loss_frame')
for(const [i,r] of readings.entries())console.log([names[i],...r.map(v=>+v.toFixed(4))].join(','))
// Use the actual cue time. An observer who missed the event, or just
// received it, should not be forced to travel before the revision.
for(const [i,[onset,goal,hip,stride,end,steps,loss]] of readings.entries()){
  assert.equal(loss,-1,names[i]+' lost support')
  if(onset===0)assert.ok(goal===0&&Math.abs(hip)<.08)
  if(onset>0&&onset<2.6)assert.ok(hip>.12&&steps>0)
  if(i%2)assert.equal(stride,0)
  else assert.ok(stride>.2&&end-hip>.45)
}
assert.ok(readings.filter(r=>r[2]>.12).length>=8)
