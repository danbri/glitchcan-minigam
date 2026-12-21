import {stepCommand} from './heath-presets.mjs'
import {habit} from './heath-habits.mjs'

// Commands are requests to the existing pressure-gated controller.
// No change to link poses, contact, muscle strength or the 120 Hz solver.
export function tempoProfile(person){
  return {habit:habit(person).profile}
}

export function tempoCommand(person,gait,stop,effort,roll='full'){
  const base=stepCommand(person,true,stop,roll,true,true)
  if(gait==='walk')return {...base,...effort}
  return {...base,...effort,stepLength:stop?0:.32,forwardBias:.2,
    paceScale:Math.min(1.7,1.65*(effort?.paceScale??1)),surge:gait==='vary'}
}
