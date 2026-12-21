// One row per independently solved actor. No pose data from earlier runs.
// Run --control for the previous lift rule, --long for a sustained walk,
// --limits for reduced actuator capacity or --loss for a disabled path.
import assert from 'node:assert/strict'
import {ana,mira2,streetCast,stepCommand} from './heath-presets.mjs'
import {bodyHz,stanceProfile,anklePeak} from '../src/engine/characters/avbd-body.js'
import {loadingTrace} from './heath-loading-trace.mjs'
import {routedPull} from './heath-tendon-reference.mjs'
import {supportIntervals,ballArrival} from './heath-stride-work.mjs'

const actors=[ana,mira2,streetCast.find(p=>p.id==='eli')]
const captureStep=!process.argv.includes('--control')
const seconds=process.argv.includes('--long')?20:9
const reduced=process.argv.includes('--limits'),loss=process.argv.includes('--loss')
const rates=loss?[1]:reduced?[.7,1,1.15]:[.7,.85,1,1.15,1.3]
const full=[anklePeak,anklePeak,anklePeak,anklePeak]
const variants=loss?{right_calf:[0,3400,3400,3400],right_shin:[3400,0,3400,3400],
  left_calf:[3400,3400,0,3400],left_shin:[3400,3400,3400,0]}:
  reduced?{calf:[1800,3400,1800,3400],shin:[3400,900,3400,900],both:[2550,1400,2550,1400]}:{full}
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b)/xs.length:''
const rad=Math.PI/180
const csv=['person,seconds,capture_enabled,pace_scale,trial,calf_R_N,shin_R_N,calf_L_N,shin_L_N,loss_tick,landings,recovery_lifts,final_x_m,speed_after_2s_m_s,heel_contacts,ball_intervals,mean_peak_braking_N,mean_braking_Ns,mean_before_ball_deg_s,peak_normal_bw,calf_R_cap_ticks,shin_R_cap_ticks,calf_L_cap_ticks,shin_L_cap_ticks,ankle_samples,max_force_error_N,max_moment_error_Nm']
for(const [label,ankleLimits] of Object.entries(variants)){
  const rows=actors.flatMap(p=>rates.map(paceScale=>({id:p.id,...stanceProfile(p),depth:p.depth,transfer:1,
    ...stepCommand(p,true,false,'full',true,true),paceScale,ankleLimits,captureStep})))
  const traces=await loadingTrace(rows,bodyHz*seconds,{inspect:true})
  for(const [i,p] of rows.entries()){
    const samples=traces[i],failed=samples.find(r=>r.lost)?.tick
    // No credit for repeated poses after the solver's loss gate.
    const a=failed===undefined?samples:samples.slice(0,failed+1)
    const w=p.massKg*9.81
    const contacts=supportIntervals(a,w)
    const hits=contacts.map(t=>ballArrival(a,t)).filter(Boolean)
    const caps=[0,0,0,0]
    let saves=0,maxForce=0,maxMoment=0
    for(let k=1;k<a.length;k++){
      const old=a[k-1],now=a[k]
      if(old.phase===1&&now.phase===2&&old.lateral<-.036001){
        const side=old.side
        assert.ok(captureStep&&old.lateral>-.075001&&old.capture>=0,'invalid capture step')
        assert.ok(old.legs[side].total>.78*w&&old.legs[1-side].total<.03*w,'invalid pressure gate')
        saves++
      }
      for(const [side,r] of now.legs.entries()){
        let moment=0
        for(const j of [0,1]){
          const index=2*side+j,limit=ankleLimits[index]
          const {lever,tension}=routedPull(j,r.ankle*rad,r.goal,old.legs[side].ankle*rad,limit)
          const force=(j?r.shin:r.calf)*anklePeak
          assert.ok(force>=0&&force<=limit+.0002)
          if(force>=limit-.0002)caps[index]++
          maxForce=Math.max(maxForce,Math.abs(force-tension))
          moment-=lever*tension
        }
        maxMoment=Math.max(maxMoment,Math.abs(moment-r.moment))
      }
    }
    assert.ok(maxForce<1&&maxMoment<.05,p.id+' force or moment disagrees with reference')
    const end=a.at(-1)
    const speed=failed===undefined?(end.cx-a[2*bodyHz].cx)/(seconds-2):''
    const row=[p.id,seconds,+captureStep,p.paceScale,label,...ankleLimits,failed??'',end.count,saves,
      end.cx,speed,contacts.length,hits.length,mean(hits.map(x=>x[7])),mean(hits.map(x=>x[8])),
      mean(hits.map(x=>x[4])),Math.max(...a.flatMap(r=>r.legs.map(l=>l.total)))/w,
      ...caps,2*(a.length-1),maxForce,maxMoment]
    csv.push(row.map(x=>typeof x==='number'?+x.toFixed(6):x).join(','))
  }
}
console.log(csv.join('\n'))
