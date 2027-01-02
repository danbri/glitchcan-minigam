// node scripts/ana-twin-trace.mjs <twin directory> > events.csv
import {load,analyze} from './ana-foot-analysis.mjs'
import {linkOffset} from './ana-sole.mjs'
import {width} from './ana-step-trial.mjs'
const round=x=>+x.toFixed(3)
const deg=x=>round(x*180/Math.PI)
export function trace(trial){
  const {path}=trial,{rows,summary}=analyze(trial)
  const events=summary.lift.flatMap(({side,low})=>low.map(e=>({...e,side}))).sort((a,b)=>a.start-b.start)
  const out=[]
  for(const {start,count,side,high,best} of events){
    const right=side==='right',other=right?'left':'right'
    const peak=rows.slice(start,start+count).reduce((a,b)=>a[side].gap>b[side].gap?a:b).tick
    const gate=t=>path[t].h[right?37:40]-path[t].h[5]
    const range=rows.slice(start-60,Math.min(start+count+60,rows.length))
    const crest=range.reduce((a,b)=>gate(a.tick)>gate(b.tick)?a:b).tick
    for(const [sample,t] of [['onset',start],['peak',peak]]){
      const row=rows[t],s=path[t]
      const pose=trial.reports[t-1]
      const x=pose[linkOffset(0)+3],z=pose[linkOffset(0)+9]
      const dx=1000*(pose[linkOffset(12)]-pose[linkOffset(15)])
      const lateral=(row.width*x-dx*z)/Math.hypot(x,z)
      out.push({cue:trial.goals.step??0,side,start,count,high,best,sample,t,
        worldZ:round(row.width),worldX:round(dx),lateral:round(lateral),heading:deg(Math.atan2(z,x)),proxy:round(width(s)*1000),
        collision:row[side].collision,load:round(row[other].load),phase:round(s.h[7]),gate:round(gate(t)),
        gatePeak:round(gate(crest)),lagMs:round((crest-start)*1000/240),
        stanceKnee:deg(s.physics[right?'kneeL':'kneeR']),swingKnee:deg(s.physics[right?'kneeR':'kneeL'])})
    }
  }
  return {summary,out}
}
if(import.meta.main){
  let header=true
  for(const trial of load(process.argv[2],0)){
    const {summary,out}=trace(trial)
    console.error(JSON.stringify(summary))
    for(const r of out){
      if(header)console.log(Object.keys(r).join(','))
      header=false
      console.log(Object.values(r).join(','))
    }
  }
}
