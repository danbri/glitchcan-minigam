// Compare the dance alignment cue at matched instants from the intact trials.
// node scripts/ana-stance-stack.mjs <record directory>
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sensorTau,sensorFeedback,sensors} from '../src/engine/ana/ctrnn-gpu.js'
import {bodies} from './ana-cohort.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {loadBatch} from './ana-stance-analysis.mjs'
import {onset} from './ana-stance-intervention.mjs'
import {interval} from './ana-stability.mjs'

const create=bodies(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))))
const {physical:m}=create(quiet()[0].condition).condition
const link=i=>16384+24*i
const xyz=k=>Array.from(m.subarray(k,k+3))
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i])
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const length=v=>Math.hypot(...v)
const rotate=(r,p)=>r.map(axis=>dot(axis,p))
const identity=[[1,0,0],[0,1,0],[0,0,1]]

// Undo one ordinary sensor update. Reject clipped measurements instead of
// inferring angles or accelerations from saturated signals.
export function raw(s,prev,name){
  const i=sensors.indexOf(name)
  assert.ok(i>=0)
  const a=-Math.expm1(-s.seconds/sensorTau)
  const input=prev.x[i]+(s.x[i]-prev.x[i])/a
  assert.ok(Math.abs(input)<.99999,'Clipped '+name)
  return input-sensorFeedback*prev.x[i]
}

export function alignment(s,prev){
  // Reproduce place() for pelvis -> thorax -> head in pelvis coordinates.
  // This reference chain has no fixed rotation or oblique axes.
  const centre=xyz(link(0)+4)
  let origin=[0,0,0],basis=identity,parent=0
  const gx=-raw(s,prev,'Pelvis gravity X'),gz=-raw(s,prev,'Pelvis gravity Z')
  assert.ok(s.x[sensors.indexOf('Pelvis gravity Y')]<0)
  const up=[gx,Math.sqrt(1-gx*gx-gz*gz),gz]
  const forward=[1-gx*gx,-gx*up[1],-gx*gz].map(x=>x/Math.sqrt(1-gx*gx))
  const right=[0,-gz,up[1]].map(x=>x/Math.sqrt(1-gx*gx))
  const result={}
  for(const id of [1,16]){
    const l=link(id)
    assert.equal(m[l+3],parent)
    for(let i=0;i<3;i++)assert.deepEqual(xyz(l+12+3*i),identity[i])
    origin=add(origin,rotate(basis,xyz(l)))
    for(let j=m[l+21];j<m[l+21]+m[l+22];j++){
      assert.equal(m[7920+6*j+5],0)
      const axis=m[168+12*j],i=(axis+1)%3,k=(axis+2)%3
      const q=raw(s,prev,'J'+j+' Angle')*Math.PI*m[169+12*j]
      basis=basis.map(row=>{
        const v=row.slice()
        v[i]=Math.cos(q)*row[i]+Math.sin(q)*row[k]
        v[k]=Math.cos(q)*row[k]-Math.sin(q)*row[i]
        return v
      })
    }
    const d=add(add(origin,rotate(basis,xyz(l+4))),centre,-1)
    const localUp=up.map((_,i)=>dot(up,basis.map(row=>row[i])))
    if(id===1)assert.ok(Math.abs(localUp[1]-s.physics.up)<1e-5)
    if(id===16){
      assert.ok(Math.abs(localUp[0]+raw(s,prev,'Head gravity X'))<1e-5)
      assert.ok(Math.abs(localUp[2]+raw(s,prev,'Head gravity Z'))<1e-5)
    }
    result[id===1?'thorax':'head']=[dot(forward,d),dot(right,d)].map(v=>1000*v)
    parent=id
  }
  return result
}

export function compare(paths){
  const rows=[]
  for(const path of paths){
    for(let t=(onset+1)*interval;t<path.length;t+=6){
      const s=path[t],p=s.physics
      rows.push({direction:s.body,ms:(t-onset*interval)*1000/240,...alignment(s,path[t-1]),
        vx:p.vx,vz:p.vz,copX:p.copX,copZ:p.copZ,forwardCell:s.h[67],sideCell:s.h[41],
        rightShare:p.right/(p.right+p.left),invertRL:s.command[28]-s.command[64],
        tibialis:(s.command[27]+s.command[63])/2})
    }
  }
  let widest=null,moving=null
  for(const a of rows)for(const b of rows){
    if(a.direction!==b.direction || a.ms>=b.ms || a.vx*b.vx+a.vz*b.vz>=0)continue
    const axis=['left','right'].includes(a.direction)?'vz':'vx'
    if(a[axis]*b[axis]>=0)continue
    const head=length(add(a.head,b.head,-1)),thorax=length(add(a.thorax,b.thorax,-1))
    if(Math.max(head,thorax)>5)continue
    const speedGap=Math.hypot(a.vx-b.vx,a.vz-b.vz)
    const slower=Math.min(Math.abs(a[axis]),Math.abs(b[axis]))
    const pair={head,thorax,speedGap,slower,a,b}
    if(!widest||speedGap>widest.speedGap)widest=pair
    if(!moving||slower>moving.slower)moving=pair
  }
  return {samples:rows.length,widest,moving}
}
if(import.meta.main)console.log(JSON.stringify(compare(loadBatch(process.argv[2],0).slice(1,5)),null,2))
