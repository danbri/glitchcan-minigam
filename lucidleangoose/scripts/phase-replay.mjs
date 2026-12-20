// node scripts/phase-replay.mjs [--check | --offsets]
// Replay selected failures AND controls against the original street lines.
// Ordinary mode shows what changed. --check requires the published results.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fields, phasePair } from './phase-study.mjs'
import { parcelGaps } from './walker-response.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../docs/people-body/phase-'+name+'.json',import.meta.url)))
const mm=x=>Math.round(x*100000)/100

export function replayRoute({hz,seed,carry,direction,sign,mark}) {
  assert.ok(Number.isFinite(mark?.x)&&Number.isFinite(mark?.z),'Missing player mark')
  const details=new Map()
  const rows=phasePair(hz,seed,carry,direction,sign,{mark,
    capture(offset,entry) {
      const phase=offset?'B':'A'
      const result={entry,phase,roundedMm:null,closestFrame:null,resetFrame:null}
      details.set(entry+phase,result)
      const field={}
      let closest=Infinity
      return (f,p,player)=>{
        const t=f/hz
        if(p.nearBody.falls && result.resetFrame===null) result.resetFrame=f
        const present=t>=(entry==='appear'?4:3)&&t<5.5
        assert.equal(!!player,present)
        if(!present)return
        // A common line for A and B is insufficient if both were re-aimed.
        assert.equal(player.x,mark.x+direction*1.65*(t-4))
        assert.equal(player.z,mark.z)
        if(!carry)return
        const {round}=parcelGaps(field,p,player)
        assert.ok(Number.isFinite(round))
        if(round<closest){
          closest=round
          result.roundedMm=mm(round)
          result.closestFrame=f
        }
      }
    }
  })
  return {rows,details}
}

export function compareRoutes(routes) {
  const studies=[read('positive'),read('negative')]
  for(const study of studies)assert.deepEqual(study.fields,fields)
  const gaps=read('clearance')
  const changes=[],runs=[]
  for(const route of routes){
    const {seed,hz,carry,direction,sign}=route
    const study=studies.find(s=>Math.sign(s.turn[0])===sign)
    const {rows,details}=replayRoute(route)
    for(const row of rows){
      const entry=row[4]
      const baseline=study.rows.find(([h,id,c,d,e])=>h===hz&&id===seed&&c===carry&&d===direction&&e===entry)
      assert.ok(baseline,'No published crossing for '+JSON.stringify(route))
      const compare=(phase,metric,before,now)=>{
        if(before!==now)changes.push({seed,hz,entry,phase,metric,before,now})
      }
      for(const [i,phase] of ['A','B'].entries()){
        const result=details.get(entry+phase)
        const actual=row[5+i],expected=baseline[5+i]
        for(const [j,key] of fields.entries())compare(phase,key,expected[j],actual[j])
        // Original rounded minima are available for the sharp overlaps.
        if(expected[14]<0){
          assert.equal(phase,'B')
          assert.equal(entry,'appear')
          const saved=gaps.find(g=>g.seed===seed&&g.hz===hz&&g.direction===direction&&g.side===study.turn[0])
          assert.ok(saved)
          compare(phase,'roundedMm',saved.roundedMm,result.roundedMm)
          compare(phase,'closestFrame',saved.f,result.closestFrame)
          compare(phase,'resetFrame',saved.resetFrame,result.resetFrame)
        }
        runs.push({seed,hz,...result,...Object.fromEntries(fields.map((key,j)=>[key,actual[j]]))})
      }
      for(const j of [7,8])compare('A/B',study.columns[j],baseline[j],row[j])
    }
  }
  return {changes,runs}
}

// Keep the X coordinate and the crossing time. Move both player paths in
// world Z by one centimetre either side of the fixed line. Never steer the
// player back towards the walker after a turn or a change in the controller.
function offsets(routes) {
  const zMm=[-10,0,10]
  const measures=['firstMm','laterMm','frame','foot','peak','slideMs','resets','resetFrame','roundedMm','closestFrame']
  const runs=zMm.map(dz=>compareRoutes(routes.map(r=>({
    ...r,mark:{x:r.mark.x,z:r.mark.z+dz/1000}
  }))).runs)
  const rows=runs[1].map(({seed,hz,entry,phase},i)=>{
    const key=[seed,hz,entry,phase]
    return [...key,...runs.map(take=>{
      const r=take[i]
      assert.deepEqual([r.seed,r.hz,r.entry,r.phase],key)
      return measures.map(name=>r[name])
    })]
  })
  return {columns:['seed','hz','entry','phase',...zMm.map(mm=>mm+' mm')],measures,rows}
}

function report(routes,strict) {
  const {changes,runs}=compareRoutes(routes)
  console.log(routes.length,'fixed player lines,',runs.length,'walks. Selected controls and known failures.')
  console.table(['A','B'].map(phase=>{
    const selected=runs.filter(r=>r.phase===phase)
    const over=fn=>selected.filter(fn).length
    return {phase,at4sOver60mm:over(r=>r.firstMm>60),laterOver60mm:over(r=>r.laterMm>60),
      peakOver6x:over(r=>r.peak>6),resets:over(r=>r.resets>0),
      overlaps:over(r=>r.roundedMm<0),minGapMm:Math.min(...selected.map(r=>r.roundedMm??Infinity))}
  }))
  assert.equal(runs.filter(r=>r.roundedMm!==null).length,4*routes.filter(r=>r.carry).length)
  if(changes.length) console.table(changes)
  console.log(changes.length,'changes from the published measurements.')
  if(strict && changes.length)process.exitCode=1
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const routes=read('routes')
  const [flag,...extra]=process.argv.slice(2)
  assert.ok(!extra.length&&[undefined,'--offsets','--check'].includes(flag),
    'Usage: node scripts/phase-replay.mjs [--check | --offsets]')
  if(flag==='--offsets')console.log(JSON.stringify(offsets(routes)))
  else report(routes,flag==='--check')
}
