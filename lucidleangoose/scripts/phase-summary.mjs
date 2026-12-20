// node scripts/phase-summary.mjs
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

function stats(rows,i) {
  const values=rows.map(r=>r[i])
  const count=f=>values.filter(f).length
  const later=values.map(v=>v[5]).sort((a,b)=>a-b)
  const pct=p=>later[Math.ceil(p*later.length)-1]
  return {
    arrival:count(v=>v[4]>60), later:count(v=>v[5]>60),
    left:count(v=>v[5]>60 && v[7]==='L'), right:count(v=>v[5]>60 && v[7]==='R'),
    median:pct(.5),p95:pct(.95),max:pct(1), peaks:count(v=>v[10]>6),
    resets:count(v=>v[13]), boxGapMm:Math.min(...values.map(v=>v[14]??Infinity)),
  }
}
const combined=[]
function changes(cases) {
  // Stored distances have one decimal place. A difference of exactly
  // 10.0 mm must stay outside both strict thresholds.
  const delta=cases.map(r=>Math.round(10*r[5][5])-Math.round(10*r[6][5]))
  console.log('Over 60 mm in both',cases.filter(r=>r[5][5]>60&&r[6][5]>60).length,
    'improved >10 mm',delta.filter(d=>d>100).length,'worse >10 mm',delta.filter(d=>d< -100).length)
}
for(const name of ['positive','negative']){
  const {turn,rows}=JSON.parse(readFileSync(new URL('../docs/people-body/phase-'+name+'.json',import.meta.url)))
  combined.push(...rows)
  console.log('Side',turn[0])
  // Support is sampled before the two player paths and timings diverge.
  const starts=new Map()
  for(const [hz,id,carry,,,a,b] of rows) {
    const key=[hz,id,carry].join('/')
    const support=[a.slice(0,4),b.slice(0,4)]
    if(starts.has(key)) assert.deepEqual(support,starts.get(key))
    starts.set(key,support)
  }
  const states={}
  for(const [a,b] of starts.values()) {
    const key=a[3]+' to '+b[3]
    states[key]=(states[key]??0)+1
  }
  console.log('Starts',starts.size,states)
  for(const d of [1,-1]){
    const cases=rows.filter(r=>r[3]===d)
    const maxGap=cases.map(r=>r[8]).sort((a,b)=>a-b)
    console.log(d===1?'East':'West',cases.length,'paths')
    console.table({original:stats(cases,5),half:stats(cases,6)})
    changes(cases)
    console.log('Median max root gap (mm)',maxGap[Math.ceil(cases.length/2)-1])
  }
}
console.log('All',combined.length,'pairs')
console.table({original:stats(combined,5),half:stats(combined,6)})
changes(combined)

const reports=JSON.parse(readFileSync(new URL('../docs/people-body/phase-ticks.json',import.meta.url)))
const events=reports.flatMap(r=>['original','half'].map(k=>({...r[k],hz:r.hz,run:k}))).filter(t=>t.travelMm>60)
const bins=[
  ['up to one display frame',t=>t.first.frame===t.frame-1],
  ['longer and below 100 ms',t=>t.first.frame<t.frame-1&&t.ageMs<100],
  ['at least 100 ms',t=>t.ageMs>=100],
]
console.log(reports.length,'pairs selected on either later peak over 60 mm,',events.length,'events')
console.table(bins.map(([name,rule])=>{
  const selected=events.filter(rule)
  const median=values=>values.sort((a,b)=>a-b)[Math.ceil(values.length/2)-1]
  return {
    loadDuration:name,original:selected.filter(x=>x.run==='original').length,half:selected.filter(x=>x.run==='half').length,
    firstMps:median(selected.map(x=>+Math.hypot(x.first.incoming[0],x.first.incoming[2]).toFixed(2))),
    fastestMps:median(selected.map(x=>x.incomingMps)),everyTickSliding:selected.filter(x=>x.ticks.every(t=>t.sliding)).length,
    maxMm:Math.max(...selected.map(t=>t.travelMm)),
  }
}))
