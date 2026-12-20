import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepareVolume} from '../src/engine/characters/vbd-mesh.js'
import {spindle,volumes} from '../src/engine/characters/vbd-spindle.js'
import {reference} from '../scripts/vbd-reference.mjs'
import {volumeConfig} from '../src/engine/characters/avbd-volume.js'
import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {prepareHinge} from '../src/engine/characters/vbd-hinge.js'

test('VBD colour dispatches have disjoint force elements and complete incidence',()=>{
  const mesh=spindle(),prepared=prepareVolume(mesh)
  const {colors,index,edges,vertices,mass,volume}=prepared
  const fixed=new Set(mesh.fixed),free=colors.flat()
  assert.equal(mesh.points.length,325)
  assert.equal(mesh.tets.length,1296)
  assert.equal(new Set(free).size,mesh.points.length-fixed.size)
  assert.ok(free.every(i=>!fixed.has(i)))
  const assigned=new Map(colors.flatMap((ids,k)=>ids.map(i=>[i,k])))
  let total=0
  mesh.tets.forEach((tet,k)=>{
    const active=tet.filter(i=>!fixed.has(i))
    assert.equal(new Set(active.map(i=>assigned.get(i))).size,active.length)
    for(const [corner,i] of tet.entries()){
      const j=index[4*i]
      assert.ok(edges.subarray(j,j+index[4*i+1]).includes(4*k+corner))
      total++
    }
  })
  assert.equal(total,edges.length)
  free.forEach((i,k)=>assert.equal(index[4*k+2],i))
  mesh.points.forEach((_,i)=>assert.equal(vertices[4*i+3]===0,fixed.has(i)))
  const dv=volumes(mesh).map(Math.abs)
  assert.ok(Math.abs(volume-dv.reduce((a,b)=>a+b))<1e-12)
  const expected=dv.reduce((a,v,i)=>a+v*mesh.materials[i].rho,.18)
  assert.ok(Math.abs(expected-mass.reduce((a,b)=>a+b))<1e-11)
})

test('VBD shape gradients reconstruct identity, including reversed orientation',()=>{
  const mesh={points:[[0,0,0],[.12,.01,0],[.02,.11,.003],[-.01,.003,.10]]}
  for(const ids of [[0,1,2,3],[1,0,2,3]]){
    const {elements}=prepareVolume({...mesh,tets:[ids]},{rho:1,mu:1,lambda:2})
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      let sum=0
      for(let k=1;k<=3;k++)sum+=(mesh.points[ids[k]][i]-mesh.points[ids[0]][i])*elements[4*k+j]
      assert.ok(Math.abs(sum-Number(i===j))<1e-6)
    }
  }
  assert.throws(()=>prepareVolume({...mesh,tets:[[0,0,1,2]]}),/Degenerate/)
})

test('Independent one-apex implicit solution with damping matches the closed form',()=>{
  const mesh={points:[[0,0,0],[1,0,0],[0,0,1],[0,1,0]],fixed:[0,1,2],colors:[[3]],tets:[[0,1,2,3]]}
  const options={rho:24,mu:30,lambda:90,kd:.03,gravity:[0,-9,0],initialVelocity:[0,0,0],dt:.1,iterations:1,steps:1}
  const x=reference(mesh,options)
  assert.ok(Math.abs(x[10]-(1-9/(100+20*1.3)))<1e-12)
})

test('AVBD accumulates the hard multiplier after each sweep and caps a finite ramp',()=>{
  const mesh={points:[[0,0,0],[1,0,0],[0,0,1],[0,1,0]],fixed:[0,1,2],colors:[[3]],tets:[[0,1,2,3]]}
  const options={rho:24,mu:30,lambda:90,kd:0,gravity:[0,-9,0],initialVelocity:[0,0,0],dt:.1,iterations:2,steps:1}
  const value=cfg=>reference(mesh,{...options,avbd:volumeConfig(cfg)})[10]
  const first=-9/120
  assert.ok(Math.abs(value({beta:0})-(1+(-9-15*first)/120))<1e-12)
  assert.ok(Math.abs(value({mode:'finite',start:.2,beta:100})-(1+first))<1e-12)
  assert.ok(Math.abs(value({mode:'finite',start:.2,beta:0})-(1-9/108))<1e-12)
})

test('AVBD rejects unsafe parameters and acceleration before creating GPU resources',async()=>{
  for(const invalid of [{start:0},{mode:'other'},{gamma:1},{alpha:-1},{beta:NaN},{beta:-1}]){
    assert.throws(()=>volumeConfig(invalid),/AVBD/)
  }
  await assert.rejects(createVBD(null,spindle(),{avbd:{},spectralRadius:.85}),/spectralRadius/)
})

test('The free tendon fan fits its insertion at rest and rejects invalid joints',()=>{
  const mesh=spindle({load:0})
  for(const offset of [0,.048]){
    const data=prepareHinge(mesh,{offset})
    assert.deepEqual([...new Uint32Array(data.buffer,72,2)],[mesh.tip,mesh.sides+1])
    for(let i=0;i<=mesh.sides;i++){
      const [x,y,z]=mesh.points[mesh.tip+i]
      const length=Math.hypot(x-data[8]-offset*Math.cos(data[0]),y-data[9]-offset*Math.sin(data[0]),z-data[10])
      assert.ok(Math.abs(length-data[20+i])<1e-7)
    }
  }
  for(const config of [{offset:.3},{count:100},{mass:0},{pivot:[1,1]},{angle:2},{stiffness:-1}]){
    assert.throws(()=>prepareHinge(mesh,config),/hinge/)
  }
})
