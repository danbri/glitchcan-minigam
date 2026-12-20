// From lucidleangoose. Record a rejected response as well as the checks.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { muscleVolume,volumeMesh } from '../../src/engine/characters/muscle-volume.js'
import { solidRun,soleusInputs } from './solid-run.mjs'

const cast=JSON.parse(readFileSync(new URL('../../docs/studies/05-figures/walk/cast.json',import.meta.url)))
const {max,min,abs}=Math
const rows=[]
const radEq=Math.sqrt(4*Math.sin(Math.PI/4)/Math.PI)
function metrics(x,y){
  let joint=0,radius=0,force=0,mean=0
  for(let i=0;i<x.length;i++){
    joint=max(joint,1000*abs(x[i].belly-y[i].belly))
    radius=max(radius,1000*abs(x[i].radius-y[i].radius))
    const gap=abs(x[i].tension-y[i].tension)
    force=max(force,gap)
    mean+=gap
  }
  return {maxJunctionMm:joint,maxMidRadiusMm:radius,maxTensionN:force,meanAbsTensionN:mean/x.length}
}
function release(m,damping){
  const solid=muscleVolume(m,{damping})
  let work=0,peak=0,short=0,bulge=0
  const base=solid.sample()
  let last=base.path
  for(let i=1;i<=790;i++){
    const path=base.path-.04*m.restLength*min(1,max(0,(i-100)/100))
    solid.step(1/648,path,.65*max(0,min(1,i/80,1-(i-360)/60)))
    const s=solid.sample()
    work+=s.tension*(last-path)
    peak=max(peak,s.peakSpeed)
    short=max(short,1-s.belly/base.belly)
    bulge=max(bulge,s.radius/base.radius-1)
    last=path
  }
  const f=solid.sample()
  return {damping,workJ:work,peakSpeed:peak,maxShortening:short,maxBulge:bulge,finalErrorMm:abs(f.belly-base.belly)*1000,finalN:f.tension}
}
let detail
for(const name of ['V','VII'])for(const speed of [.9,1.15,1.4]){
  const input=soleusInputs(cast.find(p=>p.name===name),speed)
  const {m,first,last,take}=input
  const view=run=>run.frames.slice(first,last+1)
  const run=solidRun(input)
  const active=view(run),passive=view(solidRun(input,{active:false}))
  assert.ok(run.summary.minJ>0)
  const reduced=take.series.slice(first,last+1).map(f=>{
    const z=f.calves[0].branches[0]
    return {belly:z.belly,tension:z.tension,radius:z.scale*m.radius}
  })
  const gap=metrics(active.map(f=>({...f,radius:f.radius*radEq})),reduced)
  const lost=active.filter((s,i)=>s.tension===0&&reduced[i].tension>20&&take.series[i+first].left>=80).length
  rows.push({name,speed,frames:active.length,...run.summary,solidVsLine:gap,slackWithLineOver20NAndFootOver80N:lost})
  if(name!=='V'||speed!==1.4)continue
  const noSheet=view(solidRun(input,{sheath:0}))
  const fine=solidRun(input,{slices:16}),veryFine=solidRun(input,{slices:32})
  const half=view(solidRun(input,{subdivide:2})),quarter=view(solidRun(input,{subdivide:4}))
  const mesh=volumeMesh(run.rest)
  const point=s=>({bellyMm:1000*s.belly,radiusMm:1000*s.radius*radEq,tensionN:s.tension,minJ:s.minJ,maxJ:s.maxJ})
  detail={name,speed,first,last,points:mesh.points.length,cells:mesh.cells.length,
    material:m,release:[release(m,1),release(m,0)],
    stepToHalf:metrics(active,half),halfToQuarter:metrics(half,quarter),
    eightToSixteen:metrics(active,view(fine)),sixteenToThirtyTwo:metrics(view(fine),view(veryFine)),
    sixteen:fine.summary,thirtyTwo:veryFine.summary,
    noSheet:metrics(active,noSheet),passive:metrics(active,passive),
    events:[59,102,181].map(frame=>{
      const i=frame-first,s=active[i],line=reduced[i]
      return {frame,loadN:take.series[frame].left,activation:s.activation,pathMm:1000*s.path,solid:point(s),
        freeSlackMm:1000*max(0,m.tendonRestLength+s.belly-s.path),passive:point(passive[i]),fine:point(fine.frames[frame]),
        line:{bellyMm:line.belly*1000,radiusMm:line.radius*1000,tensionN:line.tension}}
    })}
}
console.log(JSON.stringify({hz:72,substeps:9,rows,detail},(_,v)=>typeof v==='number'?+v.toPrecision(8):v,2))
