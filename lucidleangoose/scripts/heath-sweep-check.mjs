// Let each solve evolve independently. The impulse audit separately
// compares one tick from common starting conditions.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {streetCast,mira2} from './heath-presets.mjs'
import {trial,recoveryTrace} from './heath-recovery-fixture.mjs'

const eli=streetCast.find(p=>p.id==='eli')
const long=process.argv.includes('--hold')
const rows=[]
for(const [p,mm] of [[eli,30],[eli,32],[mira2,36]]){
  for(const sweeps of [16,32,64,'adaptive']){
    rows.push(trial(p,15,1,{sweeps,softLanding:true,settle:true,clearance:true,replant:true,
      bank:{start:.165,width:.05,rise:mm*.001}}))
  }
}
const trace=await recoveryTrace(rows,long?20:5)
const table=['name,rise_mm,policy,loss_tick,retry_tick,mean_sweeps,cap_ticks,peak_Ns,rms_Ns,slip_mm,light_pct,travel_mm']
for(const [i,t] of rows.entries()){
  const a=trace[i],loss=a.findIndex(r=>r.y<.99||Math.abs(r.roll)>.6||Math.abs(r.pitch)>.65)
  const moving=a.slice(1,loss<0?a.length:loss+1)
  const tail=a.slice(long?600:-1)
  const range=f=>Math.max(...tail.map(f))-Math.min(...tail.map(f))
  const travel=1e3*Math.max(range(r=>r.lz),range(r=>r.rz))
  const light=Math.min(...tail.map(r=>Math.min(r.l,r.r)))/(t.massKg*9.81)
  const max=f=>Math.max(...moving.map(f))
  const mean=f=>moving.reduce((sum,r)=>sum+f(r),0)/moving.length
  const error=r=>Math.hypot(r.ex,r.ey,r.ez)
  const entry=[t.name,Math.round(t.bank.rise*1e3),t.sweeps,loss,a.findIndex(r=>r.retried),
    mean(r=>r.sweeps).toFixed(2),moving.filter(r=>r.sweeps===64).length,
    max(error).toFixed(5),Math.sqrt(mean(r=>error(r)**2)).toFixed(5),
    (1e3*max(r=>r.slip)).toFixed(2),(light*100).toFixed(2),long?travel.toFixed(2):'']
  table.push(entry.join(','))
}
console.log(table.join('\n'))
if(process.env.TABLE)writeFileSync(process.env.TABLE,table.join('\n')+'\n')
