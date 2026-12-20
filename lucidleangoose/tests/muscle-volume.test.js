import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { muscleVolume, volumeMesh } from '../src/engine/characters/muscle-volume.js'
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
