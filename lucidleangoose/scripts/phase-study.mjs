// node scripts/phase-study.mjs 1 > docs/people-body/phase-positive.json
// node scripts/phase-study.mjs -1 > docs/people-body/phase-negative.json
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { crossing } from './walker-response.mjs'
import { recordEntry } from './entry-study.mjs'

const sides = ['hindL','hindR']
const rounded = n => +n.toFixed(5)
const mm = x => Math.round(x*10000)/10
export const fields = ['turnPhase','leftLoad','rightLoad','turnSupport','firstMm','laterMm','frame','foot',
  'point','otherMm','peak','peakFrame','slideMs','resets','boxGapMm']

// Sample the last settled pose BEFORE steering or the approach starts.
// Both feet can carry weight. Never assign support from the clock alone.
function turn(p) {
  const {body,sim}=p.nearBody
  const load=sides.map(k=>{
    const leg=sim.limb(k)
    return leg.contact ? leg.force[1]/(body.trunk.mass*9.81) : 0
  })
  const mask=(load[0]>=.02?1:0)+(load[1]>=.02?2:0)
  return [rounded(p.phase%1),...load.map(rounded),['none','L','R','both'][mask]]
}

function observer(hz, prior, capture) {
  const entry=recordEntry(hz)
  const route=[]
  let maxGap=0, mark, gapAtFour
  let atEntry, longest=0, at=null, side=null, point=null, other=null
  return {
    route,
    get mark(){ return mark },
    gaps(){ return [mm(gapAtFour),mm(maxGap)] },
    inspect(f,p,player,feet,peak) {
      if(prior) {
        const ref=prior[f-3*hz]
        assert.equal(player?.x,ref[2])
        assert.equal(player?.z,ref[3])
        const gap=Math.hypot(p.x-ref[0],p.z-ref[1])
        if(f===4*hz) gapAtFour=gap
        maxGap=Math.max(maxGap,gap)
      } else {
        route.push([p.x,p.z,player?.x,player?.z])
        if(f===4*hz) mark={x:player.x,z:player.z}
      }
      entry.inspect(f,p,player,feet,peak)
      if(f===4*hz) atEntry=mm(Math.max(feet[0]?.step??0,feet[1]?.step??0))
      if(f>4*hz) for(let j=0;j<2;j++) {
        const pad=feet[j]
        if(pad?.step>longest) {
          longest=pad.step
          at=f
          side=j?'R':'L'
          point=pad.point
          other=feet[1-j]?.step==null?null:mm(feet[1-j].step)
        }
      }
      capture?.(f,p,player,feet,peak)
    },
    finish(trial,initial,reference) {
      const obs=entry.finish(trial)
      if(reference) assert.deepEqual(obs,reference.slice(5,15))
      assert.equal(mm(longest),obs[4])
      assert.equal(atEntry,Math.max(obs[1]??0,obs[2]??0))
      return [...initial,atEntry,mm(longest),at,side,point,other,Math.max(...obs.slice(6,9)),obs[9],
        trial.slidingMs,trial.falls[0],trial.minimumBoxGapMm]
    }
  }
}

// Keep the player path fixed. The walker's pivot is allowed to move
// with the supporting leg. Each has a second, pose-only walker whose
// path, leg pose and reaction forces the crossing harness checks too.
export function phasePair(hz,seed,carry,direction,sign,{reference,capture,before,mark}={}) {
  if(mark!==undefined) assert.ok(Number.isFinite(mark.x)&&Number.isFinite(mark.z),'Expected a world X/Z mark')
  assert.ok(sign===1 || sign===-1)
  const names=['approach','appear']
  const rows=names.map(name=>[hz,seed,carry,direction,name])
  let prior, start
  for(const phaseOffset of [0,.5]) {
    const observers=names.map((name,i)=>observer(hz,prior?.[i].route,capture?.(phaseOffset,name)))
    let initial
    const result=crossing(hz,seed,carry,direction,{
      phaseOffset, mark:mark??prior?.[1].mark, approach:observers[0].inspect, appear:observers[1].inspect,
      beforeTurn(p) {
        if(!start) start=[p.x,p.z,p.heading,p.phase]
        assert.deepEqual([p.x,p.z,p.heading],start.slice(0,3))
        assert.ok(Math.abs(p.phase-start[3]-phaseOffset)<1e-10)
        if(!initial) before?.(phaseOffset,p)
        const state=turn(p)
        if(initial) assert.deepEqual(state,initial)
        initial=state
      }
    },sign*.6)
    for(const [i,name] of names.entries()) {
      if(!phaseOffset && reference) assert.deepEqual(rows[i],reference[i].slice(0,5))
      rows[i].push(observers[i].finish(result[name],initial,phaseOffset?null:reference?.[i]))
      if(phaseOffset) rows[i].push(...observers[i].gaps())
    }
    prior=observers
  }
  return rows
}

function run(sign) {
  const file=sign===1?'entry.json':'entry-mirror.json'
  const ref=JSON.parse(readFileSync(new URL('../docs/people-body/'+file,import.meta.url)))
  const rows=[]
  for(let i=0;i<ref.rows.length;i+=2) {
    const [hz,seed,carry,direction]=ref.rows[i]
    rows.push(...phasePair(hz,seed,carry,direction,sign,{reference:ref.rows.slice(i,i+2)}))
  }
  console.log(JSON.stringify({turn:[sign*.6,.85],columns:['hz','seed','carry','direction','entry','original','half','gapAtFourMm','maxGapMm'],fields,rows}))
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) run(Number(process.argv[2]))
