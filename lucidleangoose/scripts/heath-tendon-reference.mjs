// Independent double-precision circle construction for a pair driven
// at full effort. q, target and old use radians. Forces use newtons.
import {paths} from '../src/engine/characters/reflex-balance.js'
import {bodyHz,anklePeak} from '../src/engine/characters/avbd-body.js'

function cable({from:[x,y],to,via,wrap,lateral:[z,w,h]}) {
  const [X,Y]=via??to
  const r=Math.abs(wrap),a=Math.hypot(x,y),b=Math.hypot(X,Y)
  const s=Math.sign(wrap)
  const touch=Math.atan2(s*(x*Y-y*X),x*X+y*Y)-Math.acos(r/a)-Math.acos(r/b)
  const straight=Math.sqrt(a*a-r*r)+Math.sqrt(b*b-r*r)
  const tail=Math.hypot(X-to[0],Y-to[1],w-h)
  const length=q=>{
    const arc=touch+s*q
    const planar=arc>0 ? straight+arc*r :
      Math.hypot(X-x*Math.cos(q)-y*Math.sin(q),Y-y*Math.cos(q)+x*Math.sin(q))
    return Math.hypot(planar,w-z)+tail
  }
  const eps=1e-6
  return {length,wrapped:q=>touch+s*q>0,
    arm:q=>(length(q+eps)-length(q-eps))/(2*eps)}
}
export const refs=paths.slice(0,2).map(cable)

export function routedPull(j,q,target,old,limit=anklePeak){
  const {arm,length}=refs[j],scale=[.043,.034][j]
  const f=.06*anklePeak*.047/scale+.5/(scale*scale)*
    (960*(length(q)-length(target))+74*bodyHz*(length(q)-length(old)))
  return {lever:arm(q),tension:Math.max(0,Math.min(limit,f))}
}
