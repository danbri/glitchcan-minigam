// node scripts/ana-hold-replay.mjs [new-summary.json] [--current]
// Read-only development replays. No optimizer and no writes to shared recipes.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {inside} from './ana-feedback-lateral-search.mjs'
import {readerFor} from './ana-step-trial.mjs'
import {openLab} from './ana-feedback-cma.mjs'
import {reference} from './ana-feedback-trials.mjs'
import {comparisonPanel,comparisonScore} from './ana-hold-baseline.mjs'
import {holds,judge,brief} from './ana-arm-search.mjs'
import {checkReadout} from './ana-step-pair-gpu.mjs'
import {checkDirectPolicy} from './ana-check-policy.mjs'
import {wire} from './ana-feedback-lateral.mjs'
import {interval} from './ana-stability.mjs'

const blocks=80
function panel(reverse,current){
  return (current?holds(980001):comparisonPanel()).map(t=>{
    if(!reverse||!t.request)return t
    const {right,left,steady}=t.request.goals
    return {...t,request:{...t.request,goals:right?{left:right,steady}:{right:left,steady}}}
  })
}

// Verify that the side intervention is the first difference in the recorded
// sensory, physical and muscle histories. This covers the entire control lanes.
function before(path,end){
  const h=createHash('sha256')
  for(let i=0;i<end;i++){
    const s=path[i]
    h.update(s.x).update(s.h).update(s.command).update(s.local).update(JSON.stringify(s.physics))
  }
  return h.digest('hex')
}
const round=v=>+v.toFixed(5)
function longest(values){
  let best=0,run=0
  for(const ok of values){run=ok?run+1:0;best=Math.max(best,run)}
  return best
}
// Half-open intervals in ticks relative to the request. Keep timing, not
// just a total. Adjacent low-load intervals need not have the same clearance.
function extend(ranges,t){
  if(ranges.at(-1)?.[1]===t)ranges.at(-1)[1]++
  else ranges.push([t,t+1])
}
function support(ticket,path,score){
  const {from,to,goals}=ticket.request
  const side=goals.right?'right':'left',other=goals.right?'left':'right'
  const dt=path[0].seconds,start=from*interval,end=to*interval
  const fell=path.findIndex(s=>s.physics.hip<.6)
  const stop=fell<0?end:Math.min(end,fell-48)
  const reader=readerFor(ticket),valid=[],lowLoadTicks=[],clearTicks=[]
  let unloaded=0,unknown=0,peak=null,first=null,gate=0,iliacus=0,edge=0
  let half=null,minOther=Infinity
  // Exploratory check using just the height, posture and motion limits
  // from inside(). Its foot-load and two-foot geometry tests do not apply.
  let settledTicks=0
  const right=side==='right'
  for(let t=start;t<stop;t++){
    const s=path[t],p=s.physics
    const lift=(1+s.h[right?1:0])/2
    if(half===null&&lift>.5)half=t
    minOther=Math.min(minOther,p[other])
    gate=Math.max(gate,lift)
    edge=Math.max(edge,(1+s.h[right?79:73])/2)
    iliacus=Math.max(iliacus,s.local[4*(right?49:13)])
    let ok=false
    if(p[side]>=.4&&p[other]<.02){
      extend(lowLoadTicks,t-start)
      unloaded++
      let gap
      try{gap=reader.fromTape(s,path[t-1])[other].gap}
      catch(e){
        if(!/clipped|gravity/i.test(e.message))throw e
        unknown++
      }
      if(gap!==undefined){
        assert.ok(Number.isFinite(gap))
        peak=peak===null?gap:Math.max(peak,gap)
        ok=gap>=.005&&p.other<.015&&p.hip>=.6
      }
    }
    if(ok){
      extend(clearTicks,t-start)
      if(p.hip>.8&&p.com>.86&&p.up>.93&&p.speed<.18&&p.spin<.5)settledTicks++
    }
    if(ok&&first===null)first=t
    valid.push(ok)
  }
  // The stock score counts qualifying ticks at nominal 240 Hz.
  assert.equal(unloaded,Math.round(score.lifted*240))
  const clear=longest(valid)*dt
  const back=longest(path.slice(-240).map(s=>inside(s.physics)))*dt
  return {side,cue:goals[side],from,to,dt,lowLoadTicks,clearTicks,
    settledTicks,firstClearSpin:first===null?null:round(path[first].physics.spin),
    halfLiftAfterCue:half===null?null:round((half-start)*dt),
    minOtherLoad:Number.isFinite(minOther)?round(minOther):null,
    firstClearAfterCue:first===null?null:round((first-start)*dt),
    below60cmFromRelease:fell<0?null:round((fell-end)*dt),
    unknown,peakGapMm:peak===null?null:round(1000*peak),clear:round(clear),back:round(back),
    passed:score.fall===null&&clear>=.25&&back>=.5,
    peakLiftCell:round(gate),peakEdgeCell:round(edge),peakFreeIliacus:round(iliacus)}
}
// A zero-valued hidden state contributes half of a (1+h)/2 lift input.
// These are normalized neural signals, before clipping and muscle dynamics.
function startup(path){
  return [0,23,59,119].map(t=>{
    const s=path[t]
    return {seconds:round((t+1)*s.seconds),
      rightFreeSignal:round((1+s.h[0])/2),leftFreeSignal:round((1+s.h[1])/2),
      rightIliacusCommand:round(s.command[13]),leftIliacusCommand:round(s.command[49])}
  })
}
function analyse(actor,rows,scoreTrial){
  assert.equal(rows.length,6)
  const trials=rows.map(({ticket,path})=>{
    assert.equal(path.length,blocks*interval)
    const commandError=checkReadout(actor,path)
    const score=scoreTrial(ticket,path,blocks)
    assert.ok(Number.isFinite(score.task))
    const prefix=before(path,ticket.request?ticket.request.from*interval:path.length)
    return {id:ticket.id,commandError,prefix,score,
      ...(ticket.request?{support:support(ticket,path,score)}:{})}
  })
  return {summary:brief(trials.map(t=>t.score)),trials,startup:startup(rows[5].path)}
}
export async function compare(start,record,current=false){
  const scoreTrial=current?judge:comparisonScore
  const gains=JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/cma/start-holds-'+start+'.json',import.meta.url))).gains
  const actor=wire(reference(),gains)
  const original=analyse(actor,await record(actor,false),scoreTrial)
  const crossed=analyse(actor,await record(actor,true),scoreTrial)
  const pairs=[]
  for(let i=0;i<6;i++){
    const a=original.trials[i],b=crossed.trials[i]
    assert.equal(a.prefix,b.prefix,'Different histories before request in '+a.id)
    if(i>=4){assert.deepEqual(a.score,b.score);continue}
    const [r,l]=a.support.side==='right'?[a,b]:[b,a]
    assert.equal(l.support.side,'left')
    assert.equal(r.support.cue,l.support.cue)
    pairs.push({id:a.id,rightMinusLeft:round(r.support.clear-l.support.clear)})
  }
  return {original,crossed,pairs}
}
async function replay(start,current){
  const lab=await openLab(6)
  try{
    const data=await compare(start,(actor,reverse)=>lab.record(actor,panel(reverse,current),blocks,()=>false),current)
    return {adapter:lab.adapter,...data}
  }finally{await lab.close()}
}
if(import.meta.main){
  checkDirectPolicy()
  const current=process.argv.includes('--current')
  const [file]=process.argv.slice(2).filter(a=>a!=='--current')
  const [a,b]=await Promise.all(['a','b'].map(k=>replay(k,current)))
  const result=JSON.stringify({seed:980001,blocks,protocol:current?'current':'4c6570c57',a,b},null,2)+'\n'
  if(file)writeFileSync(file,result,{flag:'wx'})
  else process.stdout.write(result)
}
