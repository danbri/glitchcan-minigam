// CPU double-precision reference for the anatomical ankle option.
// Read a --tendon trace from heath-loading.mjs. Reconstruct lengths with
// circle geometry, then take central differences without GPU arm data.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {refs,routedPull} from './heath-tendon-reference.mjs'
import {bodyHz,anklePeak} from '../src/engine/characters/avbd-body.js'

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
      for(const j of refs.keys()){
        const {lever,tension}=routedPull(j,q,leg.goal,old)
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
