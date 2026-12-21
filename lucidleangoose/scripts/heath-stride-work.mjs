// One sample per physics step. Forward kinetic energy of the centre of
// mass only. A contact's contribution is F · vCOM, not local work at
// the sole. The latter is nearly zero when the supporting foot sticks.
import assert from 'node:assert/strict'
import {bodyHz} from '../src/engine/characters/avbd-body.js'

export const heading='person,condition,touchdown_tick,foot,other_touchdown_tick,advance_m,v_start_m_s,v_min_m_s,v_end_m_s,double_s,single_s,delta_v_double_m_s,delta_v_single_m_s,lead_double_J,trail_double_J,lead_single_J,trail_single_J,delta_forward_KE_J,impulse_residual_Ns,work_residual_J,lead_ankle_J,trail_ankle_J'

export function supportIntervals(samples,weight){
  const cutoff=.05*weight
  const contacts=[]
  for(const side of [0,1]){
    let start
    for(const r of samples){
      if(r.legs[side].total>cutoff){
        start??=r.tick
      }else if(start!==undefined){
        if(start>0&&r.tick-start>=bodyHz*.25)contacts.push({start,side,end:r.tick})
        start=undefined
      }
    }
  }
  return contacts.sort((a,b)=>a.start-b.start)
}

export function strideWork(samples,person,condition){
  const mass=person.massKg
  const cutoff=.05*mass*9.81
  const contacts=supportIntervals(samples,mass*9.81)
  const rows=[]
  for(let k=1;k<contacts.length;k++){
    const {start,side}=contacts[k-1],end=contacts[k].start
    assert.notEqual(side,contacts[k].side,'missing opposite foot')
    const first=samples[start-1],last=samples[end-1]
    let minimum=first.vx,impulseError=0,workError=0
    const ticks=[0,0],delta=[0,0],work=[0,0,0,0],ankle=[0,0]
    for(let t=start;t<end;t++){
      const a=samples[t-1],b=samples[t]
      const dv=b.vx-a.vx,mid=.5*(a.vx+b.vx)
      minimum=Math.min(minimum,b.vx)
      // These measurements are for walking, with one continuous stance
      // from this contact through the next touchdown. Reject flight.
      assert.ok(b.legs[side].total>cutoff,person.id+' support interrupted')
      const single=+(b.legs[1-side].total<=cutoff)
      ticks[single]++
      delta[single]+=dv
      let impulse=0
      for(const j of [0,1]){
        const i=j===0?side:1-side
        const u=b.legs[i]
        const dp=u.fx/bodyHz
        impulse+=dp
        work[2*single+j]+=dp*mid
        ankle[j]+=u.moment*(u.ankle-a.legs[i].ankle)*Math.PI/180
      }
      const residual=mass*dv-impulse
      impulseError+=residual
      workError+=residual*mid
    }
    const energy=mass*.5*(last.vx**2-first.vx**2)
    assert.ok(Math.abs(energy-work.reduce((a,b)=>a+b)-workError)<1e-8)
    assert.ok(Math.abs(workError)<.2,person.id+' unresolved forward work')
    const numbers=[last.cx-first.cx,first.vx,minimum,last.vx,...ticks.map(n=>n/bodyHz),...delta,...work,
      energy,impulseError,workError,...ankle]
    rows.push([person.id,condition,start,side?'L':'R',end,...numbers.map(x=>x.toFixed(6))].join(','))
  }
  return rows
}

// The support law used to switch its lateral target on entering SWING.
// Measure *total* normal force around this event, independent of how
// pressure was divided between left and right or between heel and toe.
// A symmetric window catches a shock shifted off the event tick.
export function liftWindows(samples,massKg){
  const load=s=>s.legs.reduce((sum,leg)=>sum+leg.total,0)/(massKg*9.81)
  const events=[]
  for(let i=5;i<samples.length-5;i++){
    if(samples[i-1].phase!==2||samples[i].phase!==3||!samples[i].count)continue
    const loads=samples.slice(i-5,i+6).map(load)
    const jumps=loads.slice(1).map((x,k)=>Math.abs(x-loads[k]))
    events.push({tick:samples[i].tick,before:loads[4],during:loads[5],after:loads[6],
      min:Math.min(...loads),max:Math.max(...loads),jump:Math.max(...jumps)})
  }
  return events
}

// Threshold is shared with the gold contact marks. The speed over the
// interval ending at first ball contact is already affected by that
// contact, so report the last complete interval *before* it as well.
export function ballArrival(samples,{side,start,end}){
  const at=k=>samples[k].legs[side]
  const early=start+Math.ceil(.65*(end-start))
  let ball=start,brake=start,impulse=0
  while(ball<end&&at(ball).ball<=10)ball++
  if(ball>=end||ball<=start+1)return null
  for(let k=start;k<early;k++){
    if(at(k).fx<at(brake).fx)brake=k
    impulse+=Math.max(0,-at(k).fx)/bodyHz
  }
  const speed=k=>(at(k).foot-at(k-1).foot)*bodyHz
  return [start,side?'L':'R',at(start).foot,ball-start,speed(ball-1),
    speed(ball),brake-ball,Math.max(0,-at(brake).fx),impulse]
}
