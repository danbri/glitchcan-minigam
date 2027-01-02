// node scripts/ana-foot-analysis.mjs <record directory> [batch numbers...]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {bodies} from './ana-cohort.mjs'
import {quiet} from './ana-feedback-trials.mjs'
import {checkActivation} from './ana-muscle-record.mjs'
import {muscleTape,muscleBlock,verifyMuscleTape} from './ana-muscle-ppo.mjs'
import {replayMuscles} from './ana-muscle-replay.mjs'
import {goalInputs} from '../src/engine/ana/ctrnn-gpu.js'
import {interval} from './ana-stability.mjs'
import {digest} from './ana-hardware-host.mjs'
import {labSources,policy,capacity,blocks,words,batches,recipes} from './ana-foot-record.mjs'
import {soleReader,linkOffset,ankles} from './ana-sole.mjs'

const module=new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url)))
const condition=bodies(module)(quiet()[0].condition).condition
const reader=soleReader(condition)
const sides=Object.keys(ankles)
const round=x=>+x.toFixed(4)
const dot=(r,i,q,j)=>r[i]*q[j]+r[i+1]*q[j+1]+r[i+2]*q[j+2]
const bw=74*9.81/240
export function load(dir,n){
  const plan=JSON.parse(readFileSync(join(dir,'plan.json')))
  const {version,probe}=labSources()
  const name=plan.recipes[n]
  if(name!=='twin')assert.equal(name,recipes[n])
  const lanes=name==='twin'?batches[1]:batches[n]
  const actor=policy(name)
  assert.equal(plan.probe,probe)
  assert.equal(plan.version,version)
  assert.equal(plan.actors[n],digest(JSON.stringify(actor)))
  assert.deepEqual(plan.batches[n],lanes)
  const buf=readFileSync(join(dir,n+'.bin'))
  assert.equal(buf.length,4*words*blocks)
  const data=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
  return lanes.map((goals,i)=>{
    assert.deepEqual(plan.tickets[i].condition,quiet()[0].condition)
    const path=[],reports=[]
    for(let b=0;b<blocks;b++){
      const at=b*words+i*muscleBlock
      const tape=muscleTape(data.subarray(at,at+muscleBlock),i,b*interval)
      const cues=goalInputs((goals.step?b>=10:b>=20&&b<60)?goals:{})
      for(const [t,s] of tape.entries()){
        const k=b*words+capacity*muscleBlock+(t*capacity+i)*4096
        const r=data.subarray(k,k+4096)
        assert.equal(r[3],s.tick+1)
        assert.equal(r[1970],0)
        assert.ok(s.live&&s.scale===0&&s.mode===0&&s.hand===0&&s.recover===1&&s.physics.external===0)
        assert.ok(s.goals.every((v,j)=>v===cues[j]))
        path.push(s)
        reports.push(r)
      }
    }
    const replay=checkReplay(name,actor,path)
    checkActivation(path,condition.physical)
    return {path,reports,goals,name,replay}
  })
}

function checkReplay(name,actor,path){
  if(!['step','twin'].includes(name)){verifyMuscleTape(actor,path);return 'full'}
  const expected=replayMuscles(actor,path,undefined,path.map(s=>s.command))
  let maxH=0,maxU=0,tick=-1,cell=-1,first=-1
  for(const [t,s] of path.entries()){
    s.h.forEach((v,j)=>{
      const d=Math.abs(v-expected[t].h[j])
      if(d>maxH){maxH=d;tick=t;cell=j}
      if(d>2e-6&&first<0)first=t
    })
    s.mean.forEach((v,j)=>{maxU=Math.max(maxU,Math.abs(v-expected[t].u[j]))})
  }
  const result={maxH,maxU,tick,cell,first}
  assert.ok(maxU<2e-6)
  for(let t=0;t<path.length;t+=8){
    const p=path[t-1]
    verifyMuscleTape(actor,path.slice(t,t+8),p&&{...p,kind:actor.kind,u:p.command})
  }
  return result
}

// Given a world-space constraint point in the old frame, track that same
// material point through one finite step. For Q = R1 R0^T, the Cayley vector
// w obeys (Q-I)r = w x ((Q+I)r/2). Keep world roll and yaw terms separate.
export function motion(a,b,id,pt){
  const k=linkOffset(id),l=k+3
  const q=(i,j)=>dot(b,l+3*i,a,l+3*j)
  const mult=2/(1+q(0,0)+q(1,1)+q(2,2))
  const wx=mult*(q(2,1)-q(1,2)),wy=mult*(q(0,2)-q(2,0))
  const r=pt.map((x,i)=>x-a[k+i])
  const next=r.map((_,i)=>r.reduce((v,x,j)=>v+x*q(i,j),0))
  const roll=-wx*(next[1]+r[1])/2,yaw=wy*(next[0]+r[0])/2
  const slide=b[k+2]+next[2]-pt[2]
  return {slide,roll,yaw,err:Math.abs(slide+roll+yaw-(b[k+2]-a[k+2]))}
}
const blank=()=>({inward:0,free:0,slide:0,roll:0,yaw:0,light:0,saturated:0,collision:0})
function segment(rows,start,end){
  const out={}
  for(const side of sides){
    const stats=blank()
    for(let t=start+1;t<=end;t++){
      const m=rows[t][side]
      for(const k in stats)stats[k]+=m[k]
    }
    out[side]=Object.fromEntries(Object.entries(stats).map(([k,x])=>[k,round(x)]))
  }
  return out
}
function lifts(rows,start,end,side,strict){
  const out=[],other=side==='right'?'left':'right'
  let count=0,best=0,run=0,high=-Infinity
  for(let t=start;t<=end;t++){
    const s=rows[t],foot=s[side]
    if(foot.load<.02){
      count++
      high=Math.max(high,foot.gap)
      run=foot.gap>5&&s[other].load>.55&&!s.other?run+1:0
      best=Math.max(run,best)
    }else{
      if(strict?best>=24:count>=15)out.push({start:t-count,count,best,high:round(high)})
      count=best=run=0
      high=-Infinity
    }
  }
  return out
}
export function analyze({name,goals,path,reports,replay}){
  const start=name==='step'||name==='twin'?240:480,rows=[]
  const fall=path.findIndex(s=>s.physics.hip<.6)
  const drop=path.findIndex(s=>s.physics.hip<.75),end=(drop<0?path.length:drop)-1
  let gapError=0,tapeError=0,closure=0,checks=0
  for(let t=1;t<=end;t++){
    const r=reports[t-1],prev=reports[t-2],s=path[t]
    assert.equal(r[1],s.physics.hip)
    const sole=reader.lowest(r),points=prev&&reader.samples(prev)
    const approx=reader.fromTape(s,path[t-1])
    const row={tick:t,other:s.physics.other,hip:r[1]}
    for(const side of sides){
      const id=ankles[side],k=linkOffset(id),mm=side==='right'?-1000:1000
      const result=blank()
      const loaded=[]
      let total=0
      for(let j=0;j<r[1969];j++){
        const a=2000+16*j,f=r[a+11],b=r[a+2]
        if(r[a+1]!==id&&b!==id)continue
        if(b!==1001){
          if(r[a+1]+b===27&&f>0)result.collision=1
          continue
        }
        if(prev){
          const p=points[side].find(p=>p.key===r[a])
          gapError=Math.max(gapError,Math.abs(p.gap-r[a+14]))
          checks++
        }
        if(f>0){total+=f;loaded.push(a)}
      }
      assert.ok(Math.abs(total/bw-s.physics[side])<1e-4)
      tapeError=Math.max(tapeError,Math.abs(approx[side].gap-sole[side].gap))
      if(prev){
        result.inward=mm*(r[k+2]-prev[k+2])
        if(!total)result.free=result.inward
        if(total/bw<.02)result.light=result.inward
        for(const a of loaded){
          const f=r[a+11],weight=f/total
          const d=motion(prev,r,id,[r[a+5],r[a+6],r[a+7]])
          closure=Math.max(closure,d.err)
          for(const term of ['slide','roll','yaw'])result[term]+=mm*weight*d[term]
          if(Math.hypot(r[a+12],r[a+13])>=.95*r[a+15]*f)result.saturated+=mm*weight*d.slide
        }
      }
      row[side]={...result,z:r[k+2]*1000,load:s.physics[side],gap:sole[side].gap*1000}
    }
    row.width=row.right.z-row.left.z
    rows[t]=row
  }
  assert.ok(gapError<1e-6&&closure<1e-6&&tapeError<1e-5,JSON.stringify({gapError,tapeError,closure}))
  const peak=rows.slice(start).reduce((a,b)=>a.width<b.width?a:b)
  const spans=[start+48,peak.tick].map(t=>({t,width:round(rows[t].width),...segment(rows,start,t)}))
  const lift=sides.map(side=>({side,low:lifts(rows,start,end,side,false),clear:lifts(rows,start,end,side,true),
    max:round(Math.max(...rows.slice(start).map(r=>r[side].gap)))}))
  const hit=rows.findIndex(r=>r?.right.collision)
  const early={initial:rows[1].width,hit,first:rows[start+240].width,
    pre:segment(rows,1,start),toHit:hit>start?segment(rows,start,hit-1):null}
  const summary={name,goals,fall,end,early,width:round(rows[start].width),spans,lift,
    checks,gapError,closure,tapeError,replay}
  return {summary,rows}
}
if(import.meta.main){
  const [dir,...args]=process.argv.slice(2)
  let header=true
  const csv=args[0]==='--csv'
  if(csv)args.shift()
  for(const n of args.length?args.map(Number):JSON.parse(readFileSync(join(dir,'plan.json'))).recipes.keys()){
    for(const trial of load(dir,n)){
      if(!csv)console.log(JSON.stringify(analyze(trial).summary))
      else for(const row of windows(trial)){
        if(header)console.log(Object.keys(row).join(','))
        header=false
        console.log(Object.values(row).join(','))
      }
    }
  }
}

// Compact audit trail. Signed totals over disjoint phases and 0.2 s onset.
export function windows(trial){
  const {rows,summary:s}=analyze(trial)
  const start=trial.name==='step'||trial.name==='twin'?240:480
  const ranges=[[start,start+48],[start+48,Math.min(s.end,1440)]]
  if(s.end>1440)ranges.push([1440,Math.min(s.end,1536)])
  if(s.end>1536)ranges.push([1536,s.end])
  const phases=ranges.map(()=>'interval')
  ranges.push([1,start],[start,start+240])
  phases.push('before','firstSecond')
  if(s.early.hit>start){ranges.push([start,s.early.hit-1]);phases.push('beforeCollision')}
  ranges.push([start,s.spans[1].t],[start,s.end])
  phases.push('narrowest','all')
  return ranges.flatMap(([from,to],index)=>{
    const m=segment(rows,from,to)
    const part=rows.slice(from+1,to+1)
    return sides.map(side=>{
      const points=part.length?part:[rows[from]]
      const values=key=>points.map(r=>r[side][key])
      return {actor:s.name,cue:Object.keys(s.goals)[0]??'none',value:Object.values(s.goals)[0]??0,
        phase:phases[index],
        side,from,to,fall:s.fall,z0:round(rows[from][side].z),z1:round(rows[to][side].z),
        width:round(rows[to].width),...m[side],minLoad:round(Math.min(...values('load'))),
        maxGap:round(Math.max(...values('gap'))),off:part.filter(r=>!r[side].load).length}
    })
  })
}
