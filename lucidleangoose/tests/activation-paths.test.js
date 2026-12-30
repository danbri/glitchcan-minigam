import { test } from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {activationPaths} from '../src/holosuite/activation-paths.js'
import {linkCount,muscleCount,tendonBase} from '../src/engine/ana/anatomy-gpu.js'

test('Holosuite registers all activation channels to the physical links on their own side', async()=>{
  const {instance:{exports:w}}=await WebAssembly.instantiate(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)),{})
  w.ana_who(0)
  w.ana_body(2)
  assert.ok(w.gpu_stand(1,0,0))
  const rest=Array.from({length:linkCount},(_,b)=>[0,1,2].map(k=>w.ana_rest(b,k)))
  const data=activationPaths(rest),paths=Array.from({length:muscleCount},()=>[])
  assert.ok(data.every(Number.isFinite))
  for(let i=0;i<data.length;i+=12){
    const channel=data[i+8],width=data[i+9]
    assert.ok(width>0 && width<.05)
    const endpoints=[i,i+4].map(j=>{
      const b=data[j+3]
      assert.ok(Number.isInteger(b) && b>=0 && b<linkCount)
      return rest[b].map((v,k)=>v+data[j+k])
    })
    paths[channel].push(endpoints)
  }
  assert.ok(paths.every(p=>p.length))
  // Compare world-space sites with the installed mechanical route table,
  // including cylinder guides, the girdle and both radius attachments.
  const ptr=w.gpu_model(),model=new Float32Array(w.memory.buffer,ptr,w.gpu_model_words())
  const close=(a,b)=>assert.ok(Math.hypot(...a.map((x,k)=>x-b[k]))<1e-6,a+' vs '+b)
  for(let i=0;i<72;i++){
    const first=tendonBase+32*(i-72)+8
    assert.equal(paths[i].length,model[first+19]?2:1)
    paths[i].forEach(([a,b],k)=>{
      const offset=first+12*k
      const pivot=rest[model[offset+7]&31]
      close(a,pivot.map((v,j)=>v+model[offset+j]))
      close(b,pivot.map((v,j)=>v+model[offset+4+j]))
    })
  }
  for(let i=142;i<150;i++){
    const offset=tendonBase+48*(i-72)
    if(model[offset+7]!==-2)continue // Clavicular hinge stores only a length polynomial.
    const sc=rest[i<146?56:57]
    const [[a,b]]=paths[i]
    close(a,sc.map((v,j)=>v+model[offset+32+j]))
    close(b,sc.map((v,j)=>v+model[offset+35+j]+model[offset+38+j]))
  }
  for(const [start,count] of [[0,36],[72,35],[142,4]]){
    for(let j=start;j<start+count;j++){
      const r=paths[j].flat(),l=paths[j+count].flat()
      assert.equal(r.length,l.length)
      for(const [i,[x,y,z]] of r.entries()){
        const [u,v,w]=l[i]
        // Cervical sites use the measured head midline except at the sternum.
        const mid=(j===34 && i>0)||j===35?rest[16][2]:0
        assert.ok(Math.hypot(x-u,y-v,z+w-2*mid)<.001,'asymmetric channel '+j)
      }
    }
  }
})
