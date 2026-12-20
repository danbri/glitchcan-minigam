import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lineSections, lineTaper, muscleVolume, volumeMesh } from '../src/engine/characters/muscle-volume.js'
import { tricepsSurae } from '../src/engine/characters/triceps-surae.js'
import { solidRun, soleusInputs } from '../scripts/carriers/solid-run.mjs'

const m=tricepsSurae(.42,{arm:-.019,fmax:7000,radius:.024,a:.48},{shared:false}).material.branches[0]
const length=m.restLength+m.tendonRestLength
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
function volumes(q){
  const {points,cells}=volumeMesh(q)
  return cells.map(([i,j,k,l])=>{
    const relative=n=>points[n].map((v,d)=>v-points[i][d])
    const [a,b,c]=[j,k,l].map(relative)
    return (a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6
  })
}
function checkCells(unit,frame){
  const cells=volumes(frame.positions)
  assert.ok(cells.every(v=>Number.isFinite(v)&&v>0))
  close(frame.volume,cells.reduce((a,b)=>a+b,0))
  const initial=volumes(unit.rest)
  const J=cells.map((v,i)=>v/initial[i])
  close(frame.minJ,Math.min(...J))
  close(frame.maxJ,Math.max(...J))
}

test('the oriented mesh has one closed exterior, no seams, and the original material volume and mass',()=>{
  for(const slices of [8,16,32]){
    const unit=muscleVolume(m,{slices}),{skin,cells}=volumeMesh(unit.rest)
    const faces=new Map()
    const key=face=>[...face].sort((a,b)=>a-b).join(',')
    for(const cell of cells)for(let i=0;i<4;i++){
      const k=key(cell.filter((_,j)=>j!==i))
      faces.set(k,(faces.get(k)||0)+1)
    }
    assert.ok([...faces.values()].every(k=>k===1||k===2))
    assert.deepEqual(new Set(skin.map(key)),new Set([...faces].filter(([,k])=>k===1).map(([k])=>k)))
    close(unit.mass.filter((_,i)=>i%2===0).reduce((a,b)=>a+b,0),1060*m.volume)
    unit.step(1/648,length,0)
    const state=unit.sample()
    assert.deepEqual(state.positions,unit.rest)
    assert.equal(state.iterations,0)
    close(state.volume,m.volume)
    checkCells(unit,state)
  }
})

test('active shortening widens a free section, can do positive work and recovers after the tendon goes slack',()=>{
  const unit=muscleVolume(m)
  const before=unit.sample()
  let work=0,last=length
  for(let i=1;i<=360;i++){
    const path=length-.04*m.restLength*Math.min(1,Math.max(0,(i-100)/100))
    unit.step(1/648,path,.65*Math.min(1,i/80))
    const s=unit.sample()
    work+=s.tension*(last-path)
    if(i%20===0)checkCells(unit,s)
    last=path
  }
  const act=unit.sample()
  assert.ok(work>0&&act.belly<.97*m.restLength&&act.radius>before.radius)
  for(let i=1;i<=430;i++)unit.step(1/648,last,.65*Math.max(0,1-i/60))
  const after=unit.sample()
  close(after.belly,m.restLength,1e-6)
  close(after.radius,before.radius,1e-6)
  assert.equal(after.tension,0)
  checkCells(unit,after)
  assert.deepEqual(before.positions,unit.rest)
  unit.step(0,length,1)
  assert.deepEqual(unit.sample(),after)
  assert.throws(()=>unit.step(.01,-1,1),RangeError)
  assert.throws(()=>muscleVolume(m,{slices:0}),RangeError)
})

test('replaying one guided soleus path is independent of drawing and checks every tetrahedron during the walk',()=>{
  const cast=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json',import.meta.url)))
  const inputs=soleusInputs(cast.find(p=>p.name==='V'))
  const run=solidRun(inputs), passive=solidRun(inputs,{active:false})
  const half=solidRun(inputs,{subdivide:2})
  assert.equal(run.frames.length,inputs.take.series.length)
  assert.ok(run.summary.maxResidual<1e-4&&run.summary.peakVolumeError<.001)
  assert.ok(run.summary.minJ>.98&&run.summary.maxJ<1.02)
  for(const [i,s] of run.frames.entries()){
    checkCells(run,s)
    assert.equal(s.path,passive.frames[i].path)
    close(s.belly,half.frames[i].belly,.0005)
    close(s.radius,half.frames[i].radius,.0001)
  }
  assert.ok(run.frames[59].belly<passive.frames[59].belly)
  assert.equal(run.frames[59].tension,0)
  assert.ok(run.frames[102].tension>500)
})

test('fixed profile refinement only subdivides existing frusta, with the same distributed mass',()=>{
  const base=muscleVolume(m).rest
  for(const slices of [8,16,32,64]){
    const {rest,mass}=muscleVolume(m,{slices,fixedProfile:true})
    const step=slices/8
    for(let j=0;j<=slices;j++){
      const k=Math.min(7,Math.floor(j/step)),t=j/step-k
      for(const d of [0,1])close(rest[2*j+d],(1-t)*base[2*k+d]+t*base[2*k+2+d])
    }
    close(mass.reduce((a,x,k)=>k%2?a:a+x,0),m.volume*1060)
  }
})

test('the line proxy matches every rest station, including finite ends, and conserves exact mesh volume',()=>{
  const {rest}=muscleVolume(m)
  const neutral=lineSections(rest,m.restLength)
  rest.forEach((x,k)=>close(neutral[k],x))
  const gpu=lineTaper(),equivalent=Math.sqrt(2*Math.SQRT2/Math.PI)
  for(const scale of [.7,.95,1.25])for(const focus of [0,.3,.65]){
    const points=lineSections(rest,m.restLength*scale,focus)
    const tets=volumes(points)
    assert.ok(tets.every(v=>v>0))
    close(tets.reduce((a,b)=>a+b,0),m.volume)
    if(!focus)gpu.forEach((r,i)=>close(points[2*i+1]*equivalent,m.radius*r/Math.sqrt(scale)))
    else assert.ok(points[9]>rest[9]/Math.sqrt(scale))
  }
  assert.throws(()=>lineSections(rest,0),RangeError)
})

test('mean pressure can conceal local volume error even in a stable, converged solve',()=>{
  assert.throws(()=>muscleVolume(m,{pressure:'unknown'}),RangeError)
  const cast=JSON.parse(readFileSync(new URL('../docs/studies/05-figures/walk/cast.json',import.meta.url)))
  const input=soleusInputs(cast.find(p=>p.name==='V'))
  const mean=solidRun(input,{pressure:'section',fixedProfile:true})
  const fine=solidRun(input,{pressure:'section',slices:64,fixedProfile:true})
  for(const run of [mean,fine]){
    assert.ok(run.summary.minJ>0&&run.summary.peakVolumeError<.001)
    assert.ok(run.summary.maxResidual<1e-4)
    for(const i of [59,102,181])checkCells(run,run.frames[i])
  }
  assert.ok(mean.summary.minJ<.8&&fine.summary.minJ>.9)
})
