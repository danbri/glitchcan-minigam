// Analyse a recorded trajectory at successive load transfers. Keep
// the reduced pendulum estimate separate from the measured momentum.
import {writeFileSync} from 'node:fs'
import {bodyHz} from '../src/engine/characters/avbd-body.js'

export function stepReturns(cases,traces,path){
  const table=['person,condition,landing_tick,side,ticks,shift,lift,swing,place,double_support,flight,advance_m,v_in_mps,v_min_mps,v_out_mps,braking_Ns,forward_Ns,pendulum_dv_mps,ground_dv_mps,impact_dv_mps']
  for(const [i,c] of cases.entries()){
    const a=traces[i]
    let prev
    for(const r of a){
      if(r.lost)break
      if(!r.k||r.count===a[r.k-1].count)continue
      if(prev){
        // Decision k confirms a load measured at k-1. Count phases
        // after the decision, including the next touchdown sample.
        const span=a.slice(prev.k,r.k)
        const first=a[prev.k-1],last=a[r.k-1]
        const ticks=[0,0,0,0,0],contacts=[0,0,0]
        let braking=0,forward=0,pendulum=0
        for(const t of span){
          ticks[t.phase]++
          contacts[+(t.load[0]>10)+ +(t.load[1]>10)]++
          braking+=Math.min(0,t.fx)/bodyHz
          forward+=Math.max(0,t.fx)/bodyHz
          // Flat floor, constant CoM height and small rate of change
          // of centroidal angular momentum. Undefined without support.
          pendulum+=t.cop===null?NaN:9.81*(t.cx-t.cop)/t.cy/bodyHz
        }
        // A brake and restart span contains standing ticks. Exclude it.
        if(ticks[0]){prev=r;continue}
        const impact=c.action==='push'&&prev.k<=301&&r.k>301?5:0
        const values=[last.cx-first.cx,first.vx,Math.min(...span.map(t=>t.vx)),last.vx,
          braking,forward,pendulum,(braking+forward)/c.massKg,impact/c.massKg]
        table.push([c.id,c.action,r.k-1,r.dir>0?'R':'L',span.length,...ticks.slice(1),contacts[2],contacts[0],
          ...values.map(v=>Number.isFinite(v)?v.toFixed(5):'')].join(','))
      }
      prev=r
    }
  }
  writeFileSync(path,table.join('\n')+'\n')
}
