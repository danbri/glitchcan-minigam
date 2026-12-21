import {stepCommand} from './heath-presets.mjs'
import {habit} from './heath-habits.mjs'

// Commands are requests to the existing pressure-gated controller.
// No change to link poses, contact, muscle strength or the 120 Hz solver.
export function tempoProfile(person){
  return {habit:habit(person).profile}
}

// Six-second WebGPU search winners. Keep the reports out of the demo bundle.
// Tests compare these eight command values with both saved searches.
const trials={
  matched:{
    quiet:{stepLength:.2549,paceScale:1.3557,forwardBias:.1561,pushOff:.0766,heelLead:.0847,toeOff:.2167,flexion:.143,armSwing:.9922},
    hurry:{stepLength:.2984,paceScale:1.0358,forwardBias:.1422,pushOff:.0811,heelLead:.1536,toeOff:.3277,flexion:.2848,armSwing:.5502}
  },
  trial:{
    quiet:{stepLength:.2455,paceScale:1.042,forwardBias:.2044,pushOff:.1677,heelLead:.0585,toeOff:.2512,flexion:.2564,armSwing:.5896},
    hurry:{stepLength:.3069,paceScale:1.7,forwardBias:.1956,pushOff:.1471,heelLead:.0577,toeOff:.3165,flexion:.1964,armSwing:1.1441}
  }
}

export function tempoCommand(person,gait,stop,effort,roll='full',trial=null){
  const base=stepCommand(person,true,stop,roll,true,true)
  if(trial){
    const p=trials[trial][gait]
    return {...base,...effort,...p,stepLength:stop?0:p.stepLength,
      paceScale:Math.min(1.7,p.paceScale*(effort?.paceScale??1)),
      pushOff:roll==='flat'?base.pushOff:p.pushOff,
      heelLead:base.heelLead?p.heelLead:0,toeOff:base.toeOff?p.toeOff:0,flexion:base.flexion?p.flexion:0}
  }
  if(gait==='walk')return {...base,...effort}
  return {...base,...effort,stepLength:stop?0:.32,forwardBias:.17,
    paceScale:Math.min(1.7,1.6*(effort?.paceScale??1)),surge:gait==='vary'}
}
