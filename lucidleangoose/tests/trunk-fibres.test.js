import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { tissueSetup } from '../src/engine/characters/tissue.js'
import { tissueReference } from '../src/engine/characters/tissue-solve.js'
import { COUNT } from '../src/engine/characters/layer-rig.js'
import { linkCount } from '../src/engine/ana/anatomy-gpu.js'
import { trunkChannels, pathGroups } from '../src/engine/ana/tissue-drive.js'
import { trunkFibres } from '../src/engine/ana/trunk-fibres.js'
import { activationPaths } from '../src/holosuite/activation-paths.js'

const bytes=path=>readFileSync(new URL(path,import.meta.url))
const {instance:{exports:w}}=await WebAssembly.instantiate(bytes('../src/engine/ana/controller.wasm'),{})
w.ana_who(0)
w.ana_body(2)
assert.ok(w.gpu_stand(1,0,0))
const rest=Array.from({length:linkCount},(_,j)=>[0,1,2].map(k=>w.ana_rest(j,k)))
const file=await readHeadSdf(bytes('../public/characters/ana-tissue.bin'))
const {tables,values}=tissueSetup(file,COUNT)
const mixed=trunkFibres(file,tables,rest)
const {start,data}=mixed.families
const {vol,grad,tet,node}=tables

test('the same SDF sites carry the display and the active stress, preserving muscle volume per tet',()=>{
  const display=activationPaths(rest)
  const groups=pathGroups(file.volume.groups)
  const directions=new Map()
  for(let i=0;i<display.length;i+=12){
    const channel=display[i+8]
    if(!trunkChannels.includes(channel))continue
    const point=p=>rest[display[p+3]].map((v,k)=>v+display[p+k])
    const a=point(i),d=point(i+4).map((v,k)=>v-a[k])
    directions.set(channel,d.map(v=>v/Math.hypot(...d)))
  }
  assert.equal(directions.size,12)
  assert.equal(mixed.muscles,tables.muscles+directions.size)
  assert.equal(mixed.mass,tables.mass)
  const volume=new Map()
  for(let t=0;t<tables.T;t++){
    const g=file.a.group[t],region=file.volume.groups[g>>1]
    const expected=['chest','abdomen'].includes(region) && tables.stuff[9*t+3]>0
    assert.equal(!!start[t],expected)
    if(!expected)continue
    const first=start[t]
    assert.equal(data[first],groups[g].length)
    let sum=0
    for(let j=0;j<data[first];j++){
      const row=first+1+5*j
      const channel=trunkChannels[data[row]-tables.muscles],share=data[row+1]
      assert.equal(channel,groups[g][j])
      assert.ok(share>0 && share<=1)
      sum+=share
      volume.set(channel,(volume.get(channel)??0)+share*vol[t]*file.a.made[2*t+1]/255)
      directions.get(channel).forEach((v,k)=>assert.ok(Math.abs(v-data[row+2+k])<1e-6))
    }
    assert.ok(Math.abs(sum-1)<1e-6)
  }
  for(const channel of trunkChannels)assert.ok(volume.get(channel)>0)
})

test('each isolated path shortens its own weighted fibres with the bones at rest',()=>{
  const fixed=new Float32Array(12*COUNT)
  for(let i=0;i<COUNT;i++)fixed.set([1,0,0,0,0,1,0,0,0,0,1,0],12*i)
  const solve=lane=>{
    const solver=tissueReference(mixed,{...values,beat:[0,0,0],press:0})
    if(lane!=null)solver.work[lane]=.35
    solver.step(1/60,fixed,2)
    const check=solver.check()
    assert.equal(check.refused,0)
    assert.equal(check.turned,0)
    return solver.show
  }
  const off=solve(null)
  // Integrate the projected stretch over just the path's muscle fraction.
  for(let j=0;j<trunkChannels.length;j++){
    const lane=tables.muscles+j,on=solve(lane)
    let sum=0,total=0
    for(let t=0;t<tables.T;t++)if(start[t]){
      const row=start[t]+1+5*(j%3)
      if(data[row]!==lane)continue
      const amount=vol[t]*data[row+1]*file.a.made[2*t+1]/255
      const fibre=x=>{
        const f=[0,0,0]
        for(let i=0;i<4;i++){
          let g=0
          for(let k=0;k<3;k++)g+=grad[12*t+3*i+k]*data[row+2+k]
          for(let k=0;k<3;k++)f[k]+=g*(x[3*tet[4*t+i]+k]-node[3*tet[4*t]+k])
        }
        return Math.hypot(...f)
      }
      sum+=amount*(fibre(off)-fibre(on))
      total+=amount
    }
    assert.ok(sum/total>0,'channel '+trunkChannels[j]+' failed to shorten')
  }
})
