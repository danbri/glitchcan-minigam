// The #1177 software table was measured at 4c6570c57. In aa477a393 the
// curriculum changed the random draws, cue durations and reward. Preserve
// only the six comparison stimuli and original points, never training inputs.
import {holds,judge} from './ana-arm-search.mjs'
import {inside} from './ana-feedback-lateral-search.mjs'
import {interval} from './ana-stability.mjs'

export function comparisonPanel(){
  const from=[19,11,15,18]
  const strength=[.9740846725704614,.9232784960709978,.9822045218257699,.9523135015566367]
  return holds(980001).map((t,i)=>{
    if(i<4)return {...t,request:{goals:{[i%2?'left':'right']:strength[i],steady:1},from:from[i],to:from[i]+35}}
    if(i===4)return {...t,shove:{block:11,impulse:[-7.38959475994805,-4.773463522349316]}}
    return t
  })
}
export function comparisonScore(ticket,path,blocks){
  const s=judge(ticket,path,blocks)
  if(s.kind!=='hold')return s
  const f=path.findIndex(t=>t.physics.hip<.6)
  const alive=f<0?1:f/(blocks*interval)
  const back=f<0?path.slice(-240).filter(t=>inside(t.physics)).length/240:0
  return {...s,task:2*alive+.5*s.light+5.5*Math.sqrt(Math.min(1,s.lifted/2.5))+2*back}
}
