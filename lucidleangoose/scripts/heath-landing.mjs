// Compare the same rate and force measurements on any loading traces.
// node scripts/heath-landing.mjs /tmp/smooth.json /tmp/heel.json
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {ana,mira2,streetCast} from './heath-presets.mjs'
import {ballArrival,supportIntervals} from './heath-stride-work.mjs'
const summary=new Map()
const people=[ana,mira2,streetCast.find(p=>p.id==='eli')]
const tendons=process.argv[4]==='--tendon'
assert.equal(process.argv.length,tendons?5:4,'Supply --smooth and --heel traces, or --heel and --tendon traces followed by --tendon')
console.log('person,trial,heel_tick,side,heel_deg,ball_delay_ticks,before_deg_s,at_contact_deg_s,brake_minus_ball_ticks,peak_braking_N,braking_impulse_Ns')
for(const [i,key] of (tendons?['heel','tendon']:['smooth','heel']).entries()){
  const traces=JSON.parse(readFileSync(process.argv[2+i]))
  assert.equal(traces.length,people.length)
  for(const [j,{id,kg}] of people.entries()){
    const samples=traces[j]
    const stances=supportIntervals(samples,kg*9.81)
    assert.ok(stances.length>=16)
    const measurements=[]
    for(const period of stances){
      const row=ballArrival(samples,period)
      assert.ok(row,id+' missing heel-to-ball interval at '+period.start)
      measurements.push(row)
      console.log([id,key,...row.map(x=>typeof x==='number'?+x.toFixed(5):x)].join(','))
    }
    const mean=k=>measurements.reduce((total,row)=>total+row[k],0)/measurements.length
    const metrics={rate:mean(4),peak:mean(7),impulse:mean(8),delay:mean(3)}
    if(!i){summary.set(id,metrics);continue}
    // Regression limits for the named fixtures, not normative gait data.
    const previous=summary.get(id)
    assert.ok(metrics.peak<=previous.peak*1.15,id+' braking spike')
    assert.ok(metrics.impulse<=previous.impulse*1.2,id+' braking impulse')
    assert.ok(metrics.delay<=previous.delay+6,id+' delayed ball contact')
    if(tendons){
      // Use the same ceiling for all three actors. A path change
      // alone does not promise a second 25% drop in Mira2's peak.
      assert.ok(metrics.rate<1.1*previous.rate,id+' forefoot speed')
    }else if(id==='mira2'){
      assert.ok(metrics.rate<.75*previous.rate,'fast forefoot descent')
      assert.ok(metrics.peak<.75*previous.peak,'Mira2 braking')
      assert.ok(metrics.impulse<previous.impulse,'Mira2 impulse')
    }
  }
}
