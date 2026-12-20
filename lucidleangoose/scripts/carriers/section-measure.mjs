// Independent controls for rest profile and volumetric locking.
// node --no-warnings scripts/carriers/section-measure.mjs > docs/people-body/sections.json
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {solidRun,soleusInputs} from './solid-run.mjs'
import {lineSections} from '../../src/engine/characters/muscle-volume.js'
import {sectionRadius} from '../../src/engine/characters/muscle-belly.js'

const {abs,max,sqrt}=Math
const profiles=JSON.parse(readFileSync(new URL('../../docs/studies/05-figures/walk/cast.json',import.meta.url)))
const input=(name,speed)=>soleusInputs(profiles.find(p=>p.name===name),speed)
const areaRatio=sqrt(2*Math.SQRT2/Math.PI)
const mm=1000*areaRatio
function delta(a,b){
  let junction=0,radius=0,force=0
  for(let i=0;i<a.length;i++){
    junction=max(junction,1000*abs(a[i].belly-b[i].belly))
    radius=max(radius,mm*abs(a[i].radius-b[i].radius))
    force+=abs(a[i].tension-b[i].tension)
  }
  return {peakJunctionMm:junction,peakMidRadiusMm:radius,meanAbsTensionN:force/a.length}
}
function matched(inputs){
  const {m,take,first,last}=inputs
  const base=solidRun(inputs,{fixedProfile:true})
  const line=[]
  const rest=base.rest,init=mm*rest[rest.length/2]
  const samples=[]
  let growth=0,focus=0,absolute=0
  for(let i=first;i<=last;i++){
    const path=take.series[i].calves[0].branches[0],solid=base.frames[i]
    const q=lineSections(rest,path.belly,path.focus)
    const radii={solid:mm*solid.radius,matched:mm*q[q.length/2],
      uniform:init*sqrt(m.restLength/path.belly),original:1000*m.radius*path.scale}
    line.push({belly:path.belly,tension:path.tension,radius:q[q.length/2]})
    const diff=radii.matched-radii.solid
    growth+=abs(diff)
    focus+=abs(radii.uniform-radii.solid)
    absolute+=abs(radii.original-radii.solid)
    if([59,102,181].includes(i)){
      samples.push({i,radii,solidN:solid.tension,lineN:path.tension})
    }
  }
  const active=base.frames.slice(first,last+1)
  return {rest:{solid:init,original:m.radius*1000},samples,
    meanAbsoluteMidRadiusGapMm:{original:absolute/line.length,matched:growth/line.length,noFocus:focus/line.length},
    lineVsSolid:delta(line,active)}
}

function sweep(inputs,bulkRatio){
  const {first,last}=inputs
  const results=[]
  let old={}
  for(const slices of [8,16,32,64]){
    const state={slices},series={}
    for(const pressure of ['cell','section']){
      const run=solidRun(inputs,{slices,pressure,bulkRatio,fixedProfile:true})
      const f=series[pressure]=run.frames.slice(first,last+1)
      assert.ok(run.summary.minJ>0&&run.summary.maxResidual<.0001)
      // Second differences of radial stretch flag local wiggles which
      // integrated volume or a middle-section measurement could miss.
      let roughness=0,shortening=0
      for(const s of f){
        const u=s.positions,r=run.rest
        shortening=max(shortening,1000*(r.at(-2)-s.belly))
        for(let i=3;i<u.length-2;i+=2){
          roughness=max(roughness,abs(u[i-2]/r[i-2]-2*u[i]/r[i]+u[i+2]/r[i+2]))
        }
      }
      state[pressure]={...run.summary,maxShorteningMm:shortening,peakStretchSecondDifference:roughness,
        versusPrevious:old[pressure]?delta(f,old[pressure]):undefined}
    }
    state.betweenLaws=delta(series.cell,series.section)
    old=series
    results.push(state)
  }
  return {bulkRatio,results}
}
function series(name,speed,levels){
  const x=input(name,speed)
  const fixed=solidRun(x,{fixedProfile:true,slices:16}),resampled=solidRun(x,{slices:16})
  const window=r=>r.frames.slice(x.first,x.last+1)
  return {name,speed,frames:x.last-x.first+1,restSampling:delta(window(fixed),window(resampled)),
    shapes:matched(x),sweeps:levels.map(level=>sweep(x,level))}
}
// Compare corresponding material sections, including the finite ends.
// Radius here means that of an equal-area circle. Use the same eight
// guide intervals with the coarse and fine solids, without refitting.
function shapeCheck(name,speed){
  const x=input(name,speed),rows=[]
  for(const slices of [8,64]){
    const run=solidRun(x,{slices,fixedProfile:true})
    const errors={original:[],matched:[],uniform:[]}
    for(let i=x.first;i<=x.last;i++){
      const path=x.take.series[i].calves[0].branches[0],q=run.frames[i].positions
      const ratio=path.belly/x.m.restLength
      const section=lineSections(run.rest,path.belly,path.focus)
      const uniform=lineSections(run.rest,path.belly,0)
      for(let j=0;j<=8;j++){
        const k=2*j*slices/8+1,target=mm*q[k]
        errors.original.push(abs(1000*x.m.radius*sectionRadius(j/8,ratio,path.focus)-target))
        errors.matched.push(abs(mm*section[k]-target))
        errors.uniform.push(abs(mm*uniform[k]-target))
      }
    }
    const stats=v=>{
      v.sort((a,b)=>a-b)
      return {meanMm:v.reduce((a,b)=>a+b)/v.length,p95Mm:v[Math.ceil(.95*v.length)-1],peakMm:v.at(-1)}
    }
    rows.push({slices,original:stats(errors.original),matched:stats(errors.matched),uniform:stats(errors.uniform)})
  }
  return {name,speed,frames:x.last-x.first+1,rows}
}
const cases=[series('V',1.4,[25,100,400]),series('VII',1.15,[100])]
const shapes=[shapeCheck('V',1.4),shapeCheck('VII',1.15),shapeCheck('B',1.28)]
console.log(JSON.stringify({cases,shapes},(_,v)=>typeof v==='number'?+v.toPrecision(8):v,2))
