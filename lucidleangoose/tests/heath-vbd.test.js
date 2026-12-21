import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepareVolume} from '../src/engine/characters/vbd-mesh.js'
import {spindle,volumes} from '../src/engine/characters/vbd-spindle.js'
import {reference} from '../scripts/vbd-reference.mjs'
import {volumeConfig} from '../src/engine/characters/avbd-volume.js'
import {createVBD} from '../src/engine/characters/vertex-block-descent.js'
import {prepareHinge,restOffset} from '../src/engine/characters/vbd-hinge.js'
import {elbow,sweep,toss} from '../src/engine/characters/vbd-elbow.js'
import {launchState,ballSize,ballOffset} from '../src/engine/characters/vbd-ball.js'

test('A throw initializes only the ball and clears the previous contact history',()=>{
  const state=launchState(toss('tennis'))
  assert.equal(ballOffset+ballSize,restOffset)
  assert.ok(Math.abs(state[7]-.057)<1e-7&&state[8]===.75)
  assert.deepEqual(state.slice(9),new Float32Array(ballSize-9))
  assert.deepEqual(launchState(null),new Float32Array(ballSize))
  for(const invalid of [{velocity:[1,0]},{radius:0},{mass:0},{mass:1e-50},
    {position:[0,0,NaN]},{restitution:-.1},{restitution:1.1}]){
    assert.throws(()=>launchState({...toss(),...invalid}),/free ball/)
  }
})

test('The posterior cam has its intended wrap and each muscle owns its tet range',()=>{
  for(const sizes of [{},{layers:8,sides:10}]){
    const mesh=elbow(sizes),{hinge,tets,points}=mesh,{extensor,count}=hinge
    const data=prepareHinge(mesh,hinge)
    const {first,radius,reference,split}=extensor
    assert.deepEqual([...new Uint32Array(data.buffer,80,2)],[first,split])
    tets.forEach((tet,i)=>assert.ok(tet.every(v=>(v>=points.length/2)===(i>=split))))
    for(let i=0;i<count;i++){
      const [x,y,z]=points[first+i]
      const fitted=Math.hypot(x+radius,y,z)+radius*(Math.PI+reference)
      assert.ok(Math.abs(data[restOffset+count+i]-fitted)<1e-7)
    }
    for(const invalid of [{first:0},{radius:0},{reference:2},{split:-1},{shaft:NaN}]){
      assert.throws(()=>prepareHinge(mesh,{...hinge,extensor:{...extensor,...invalid}}),/extensor/)
    }
  }
  assert.deepEqual(sweep(-1),sweep(227))
  assert.deepEqual(sweep(53),sweep(173))
  assert.ok(sweep(-1)[1]>0&&sweep(53)[1]<0)
})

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
      assert.ok(Math.abs(length-data[restOffset+i])<1e-7)
    }
  }
  for(const config of [{offset:.3},{count:100},{mass:0},{pivot:[1,1]},{angle:2},{stiffness:-1}]){
    assert.throws(()=>prepareHinge(mesh,config),/hinge/)
  }
})

test('VBD rejects invalid origins before allocation',async()=>{
  for(const worldOrigin of [[0,1],[NaN,0,1],[0,Infinity,0]])
    await assert.rejects(createVBD(null,{}, {worldOrigin}),/world origin/)
})

test('Rebase world pivots and launches before float packing and preserve local lengths and velocities',()=>{
  const origin=[1e6,-500000,125000]
  const move=p=>Float64Array.from(p,(v,i)=>v+origin[i])
  const body=elbow(),pivot=[.03125,-.015625,.0625]
  const hinge={...body.hinge,pivot}
  const relocated={...hinge,pivot:move(pivot)}
  assert.deepEqual(prepareHinge(body,relocated,origin),prepareHinge(body,hinge))
  assert.deepEqual([...relocated.pivot],[...move(pivot)])
  for(const bad of [null,['0',0,0],[Infinity,0,0],[0,NaN,0]])
    assert.throws(()=>prepareHinge(body,{...hinge,pivot:bad},origin),/hinge/)
  const single=spindle({load:0})
  assert.deepEqual(prepareHinge(single,{},origin),prepareHinge(single,{}))
  for(const name of ['tennis','volley']){
    const ball=toss(name),world={...ball,position:move(ball.position)}
    assert.deepEqual(launchState(world,origin),launchState(ball))
    assert.deepEqual([...world.position],[...move(ball.position)])
  }
  assert.deepEqual(launchState(null,origin),launchState(null))
})

test('Repeated volume islands reject invalid layouts and unsupported hinges before allocation',async()=>{
  const mesh=spindle({layers:6,sides:6})
  for(const options of [{copies:0},{copies:1.5},{copies:3},{copies:3,island:true,hinge:{}}]){
    await assert.rejects(createVBD(null,mesh,options),/copies/)
  }
  const limits={maxComputeWorkgroupsPerDimension:65535,maxStorageBufferBindingSize:134217728,
    maxBufferSize:268435456,maxUniformBufferBindingSize:65536}
  for(const [m,copies] of [[mesh,1025],[{...mesh,dragArea:mesh.points.map(()=>0)},820],[spindle({layers:42}),2]]){
    await assert.rejects(createVBD({limits},m,{copies,island:true}),/island or buffer/)
  }
})

test('Effective aerodynamic area preserves node connectivity and occupies one spare f32',()=>{
  const mesh=spindle({layers:6,sides:6}),plain=prepareVolume(mesh)
  const dragArea=mesh.points.map((_,i)=>i*1e-6)
  const loaded=prepareVolume({...mesh,dragArea})
  const floats=new Float32Array(loaded.index.buffer)
  for(const [i,area] of dragArea.entries()){
    assert.equal(floats[4*i+3],Math.fround(area))
    assert.deepEqual(loaded.index.subarray(4*i,4*i+3),plain.index.subarray(4*i,4*i+3))
  }
  for(const bad of [[],...[-1,NaN,Infinity,1e40].map(a=>dragArea.map(()=>a))]){
    assert.throws(()=>prepareVolume({...mesh,dragArea:bad}),/drag area/)
  }
})
