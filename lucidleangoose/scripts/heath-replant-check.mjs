// Replay the same disturbance in adjacent WebGPU islands, with at
// most one new push allowed in the second island of each pair.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'
const eli=streetCast.find(p=>p.id==='eli')
const screen=process.argv.includes('--screen')
const long=process.argv.includes('--hold')
const trials=[]
function pair(p,mm,side=1,impulse=15,extra={}){
  for(const replant of [false,true])trials.push(trial(p,impulse,side,{
    id:p.id,softLanding:true,settle:true,clearance:true,replant,
    bank:{start:.165,width:.05,rise:mm*.001},...extra}))
}
for(const side of [1,-1]){
  pair(eli,30,side)
  pair(mira2,36,side)
}
if(!long&&!screen){
  for(const p of streetCast)if(p!==eli)pair(p,30)
  for(const mm of [0,-20,10,15,28,32,34,36])pair(eli,mm)
  for(const p of [ana,mira2])pair(p,30)
  for(const n of [13,14,16,17])pair(eli,30,1,n)
  for(const timing of [{early:true},{late:true}])pair(eli,30,1,15,timing)
}
const all=await recoveryTrace(trials,long?20:5,{screen})
const lost=r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65
const lines=['id,kg,side,rise_mm,impulse_Ns,hold_s,control_loss_tick,loss_tick,trigger_tick,margin_mm,flight_tick,landing_tick,takeoff_peak_N,landing_peak_N,slip_mm,share_pct,speed_mm_s']
let unchanged=0,rescued=0,slips=0,failed=0
for(let i=0;i<all.length;i+=2){
  const t=trials[i],weight=t.massKg*9.81
  const a=all[i],b=all[i+1],s=b.at(-1),k=b.findIndex(r=>r.retried)
  const peak=fn=>Math.max(...b.map(fn))
  const land=b.flatMap((r,j)=>r.samples===1?[j]:[])
  const label=[t.id,t.massKg,t.transfer,Math.round(t.bank.rise*1000),t.impulse,t.early?1.5:t.late?4.5:3]
  const side=t.transfer
  const margin=r=>r.outer-side*(r.z+.32*r.v)
  const stance=r=>side===1?r.r:r.l
  const other=r=>side===1?r.lKnee:r.rKnee
  // The control trajectory supplies an independent first eligible
  // tick. Read no state produced by the extra push for this decision.
  const decision=a.findIndex(r=>!lost(r)&&r.mode>=5&&r.samples>0&&
    side*r.v>.035&&stance(r)>.7*weight&&margin(r)<.008&&r.knee>.4&&r.knee>=other(r))
  assert.equal(k,decision<0?-1:decision+1,'decision '+label)
  const before=k<0?b.length:k
  assert.deepEqual(b.slice(0,before),a.slice(0,before),'changed early '+label)
  assert.ok(peak(r=>r.pins)<.001&&peak(r=>r.depth)<.001,'contact error '+label)
  const failedAt=b.findIndex(lost),baseline=a.findIndex(lost)
  const slip=peak(r=>r.slip),share=Math.min(s.r,s.l)/weight
  const flight=k<0?-1:b.findIndex((r,j)=>j>k&&r.samples<0)
  const takeoff=flight<=0?0:Math.max(...b.slice(k,flight).map(r=>r.l+r.r))
  if(k<0){
    unchanged++
  }else{
    assert.ok(b.slice(k).every(r=>r.retried===1&&r.margin===s.margin))
    assert.ok(Math.abs(s.margin-margin(b[k-1]))<1e-6,'margin '+label)
    assert.equal(land.length,2,'need two contacts '+label)
    assert.ok(land[0]<k&&flight>k&&land[1]>flight&&takeoff>weight,'no second takeoff '+label)
    assert.ok(b.slice(flight,land[1]).every(r=>r.l+r.r===0),'contact in flight '+label)
    assert.ok(baseline>0&&failedAt<0,'unnecessary or failed push '+label)
    rescued++
  }
  if(slip>.008)slips++
  if(failedAt>=0)failed++
  // Report both the high-slip 32 mm trial and the 36 mm Eli trip.
  if(t.id!=='eli'||t.bank.rise<.036-1e-6){
    assert.ok(failedAt<0&&share>.35&&Math.abs(s.v)<.015,'support '+label)
  }
  if(t.id!=='eli'||Math.abs(t.bank.rise-.032)>1e-6)assert.ok(slip<.008,'slip '+label)
  if(long){
    const tail=b.slice(600)
    const low=Math.min(...tail.map(r=>Math.min(r.l,r.r)/weight))
    const drift=f=>Math.max(...tail.map(f))-Math.min(...tail.map(f))
    console.log(label,'hold',low,'mm',1e3*Math.max(drift(r=>r.lz),drift(r=>r.rz)))
    assert.ok(low>.30,'long hold '+label)
  }
  const tick=n=>n<0?'':n
  const row=[...label,tick(baseline),tick(failedAt),tick(k),k<0?'':(1e3*s.margin).toFixed(2),
    tick(flight),land[1]??'',k<0?'':Math.round(takeoff),Math.round(s.peak),
    (1e3*slip).toFixed(2),(100*share).toFixed(2),(1e3*s.v).toFixed(2)]
  lines.push(row.join(','))
  console.log(lines.at(-1))
}
assert.ok(rescued>=4&&failed<=1&&slips<=1)
console.log({unchanged,rescued,failed,slips})
if(process.env.TABLE)writeFileSync(process.env.TABLE,lines.join('\n')+'\n')
