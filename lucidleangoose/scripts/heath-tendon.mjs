// CPU double-precision reference for the anatomical ankle option.
// Read a --tendon trace from heath-loading.mjs. Reconstruct lengths with
// circle geometry, then take central differences without GPU arm data.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
const refs=paths.slice(0,2).map(cable)
const data=JSON.parse(readFileSync(process.argv[2],'utf8'))
const csv=['person,side,frames,wrapped_calf,free_calf,min_calf_mm,max_calf_mm,min_shin_mm,max_shin_mm,max_arm_um,max_force_N,max_moment_Nm,max_display_Nm']
const rad=Math.PI/180
assert.equal(data.length,3)
for(const [i,series] of data.entries()){
  assert.equal(series.length,20*bodyHz+1)
  for(const k of [0,1]){
    const magnitudes=[[],[]]
    let wrapped=0,armError=0,forceError=0,momentError=0,displayError=0
    for(let t=1;t<series.length;t++){
      const leg=series[t].legs[k],q=leg.ankle*rad,old=series[t-1].legs[k].ankle*rad
      let moment=0,display=0
      if(refs[0].wrapped(q))wrapped++
      for(const [j,{length,arm}] of refs.entries()){
        const lever=arm(q),scale=[.043,.034][j]
        const f=.06*anklePeak*.047/scale+.5/(scale*scale)*
          (960*(length(q)-length(leg.goal))+74*bodyHz*(length(q)-length(old)))
        const tension=Math.max(0,Math.min(anklePeak,f))
        const actual=(j?leg.shin:leg.calf)*anklePeak
        const reported=j?leg.shinArm:leg.calfArm
        assert.ok(actual>=0&&actual<=anklePeak)
        assert.ok(j?lever>0:lever<0)
        magnitudes[j].push(1000*Math.abs(lever))
        armError=Math.max(armError,Math.abs(lever-reported)*1e6)
        forceError=Math.max(forceError,Math.abs(tension-actual))
        moment-=lever*tension
        display-=reported*actual
      }
      momentError=Math.max(momentError,Math.abs(moment-leg.moment))
      displayError=Math.max(displayError,Math.abs(display-leg.moment))
    }
    const n=series.length-1
    csv.push([['ana','mira2','eli'][i],['R','L'][k],n,wrapped,n-wrapped,
      ...magnitudes.flatMap(a=>[Math.min(...a),Math.max(...a)]).map(v=>v.toFixed(4)),
      ...[armError,forceError,momentError,displayError].map(v=>v.toFixed(7))].join(','))
    assert.ok(wrapped>0&&wrapped<n,'exercise both routes')
    assert.ok(armError<.5&&forceError<1&&momentError<.05&&displayError<.00004,csv.at(-1))
  }
}
console.log(csv.join('\n'))
