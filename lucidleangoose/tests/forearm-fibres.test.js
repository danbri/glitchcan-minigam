import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { COUNT } from '../src/engine/characters/layer-rig.js'
import { tissueMaterial } from '../src/engine/ana/tissue-run.js'
import { pathGroups, trunkChannels, fibreWork } from '../src/engine/ana/tissue-drive.js'
import { forearmGroups } from '../src/engine/ana/forearm-groups.js'
import { swingTables, swingStiffness } from '../src/engine/characters/swing.js'
import { linkCount } from '../src/engine/ana/anatomy-gpu.js'
import { activationPaths } from '../src/holosuite/activation-paths.js'
const bytes=path=>readFileSync(new URL(path,import.meta.url))
const {instance:{exports:w}}=await WebAssembly.instantiate(bytes('../src/engine/ana/controller.wasm'),{})
w.ana_who(0)
w.ana_body(2)
assert.ok(w.gpu_stand(1,0,0))
const rest=Array.from({length:linkCount},(_,j)=>[0,1,2].map(k=>w.ana_rest(j,k)))
const file=await readHeadSdf(bytes('../public/characters/ana-tissue.bin'))
const {tables,values}=tissueMaterial(file,rest)
const old=tissueMaterial(file,rest,{forearms:false}).tables
const first=old.muscles, groups=forearmGroups.flat()
const {families:{start,data},vol}=tables
const forearm=file.volume.groups.indexOf('forearm')

test('every forearm motor signal feeds its own compartment and side',()=>{
  assert.equal(tables.muscles,first+24)
  const sides=pathGroups(['forearm'])
  for(const [s,rows] of forearmGroups.entries()){
    assert.deepEqual(rows.flatMap(r=>r.channels).sort((a,b)=>a-b),sides[s])
    for(const row of rows){
      const a=new Float32Array(150)
      for(const channel of row.channels)a[channel]=1
      const work=fibreWork(a).slice(trunkChannels.length)
      work.forEach((v,i)=>assert.ok(Math.abs(v-Number(groups[i]===row))<1e-6))
    }
  }
})

test('heat follows loaded fibres above the wrist and the muscle fraction is conserved',()=>{
  const display=activationPaths(rest)
  const axes=groups.map(({channels,weights},j)=>{
    const i=display.findIndex((v,k)=>k%12===8 && v===channels[0])-8
    assert.ok(i>=0)
    channels.forEach((channel,k)=>{
      const at=i+12*k
      assert.equal(display[at+8],channel)
      assert.equal(display[at+10],k ? 0 : channels.length)
      assert.ok(Math.abs(display[at+11]-weights[k])<1e-6)
      assert.deepEqual(display.subarray(i,i+8),display.subarray(at,at+8))
    })
    const site=at=>rest[display[at+3]].map((v,k)=>v+display[at+k])
    const a=site(i),b=site(i+4)
    const d=b.map((v,k)=>v-a[k]), length=Math.hypot(...d)
    const side=+(j>=12)
    assert.ok(length>.055 && length<.225)
    assert.ok(Math.min(a[1],b[1])>rest[54+side][1]+.05)
    return d.map(v=>v/length)
  })
  const volume=new Float64Array(groups.length)
  for(let t=0;t<tables.T;t++){
    const g=file.a.group[t]
    if((g>>1)!==forearm || !tables.stuff[9*t+3]){
      assert.equal(start[t],old.families.start[t])
      continue
    }
    const at=start[t]
    assert.equal(data[at],4)
    let sum=0
    for(let k=0;k<4;k++){
      const row=at+1+5*k,index=data[row]-first,share=data[row+1]
      assert.equal(+(index>=12),g%2)
      axes[index].forEach((v,j)=>assert.ok(Math.abs(v-data[row+2+j])<1e-6))
      sum+=share
      volume[index]+=vol[t]*share*file.a.made[2*t+1]/255
    }
    assert.ok(Math.abs(sum-1)<1e-6)
  }
  for(const [i,v] of volume.entries())assert.ok(v>0,groups[i].name)
  assert.deepEqual(tables.mass,old.mass)
})

test('equal forearm efforts preserve stiffness, with no regional double counting',()=>{
  const before=swingTables(file,undefined,old)
  const after=swingTables(file,undefined,tables)
  const work=new Float32Array(tables.muscles)
  for(let j=0;j<24;j++){
    assert.ok(after.changes[first+j].at.length>0,groups[j].name)
    work[first+j]=j<12 ? .25 : .75
  }
  for(const side of [0,1]){
    const lane=2*forearm+side
    assert.equal(after.changes[lane].at.length,0)
    work[lane]=side ? .75 : .25
  }
  const a=swingStiffness(before,work,before.rest.slice())
  const b=swingStiffness(after,work,after.rest.slice())
  a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-6*Math.max(1,Math.abs(v))))
})
