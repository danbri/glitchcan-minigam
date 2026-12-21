// Keep display speed separate from the rate of the solver's muscle demands.
import {anklePeak} from '../src/engine/characters/avbd-body.js'

export function effortSettings(query){
  function slider(key,min,max,step,base){
    const raw=query.get(key)
    if(!raw||!/^\d+$/.test(raw))return base
    const x=Number(raw)
    return x>=min&&x<=max&&(x-min)%step===0?x:base
  }
  const rate=slider('rate',70,130,5,100)
  const calfN=slider('calfN',0,anklePeak,50,anklePeak)
  const shinN=slider('shinN',0,anklePeak,50,anklePeak)
  const leg=['L','R'].includes(query.get('leg'))?query.get('leg'):'both'
  const capture=['1','2'].includes(query.get('capture'))?query.get('capture'):'0'
  const values={rate,calfN,shinN,leg,capture}
  const ankleLimits=['R','L'].flatMap(side=>leg==='both'||leg===side?[calfN,shinN]:[anklePeak,anklePeak])
  const command={ankleLimits,paceScale:rate/100,captureStep:capture!=='0',...(capture==='2'?{adaptReach:true}:{})}
  const suffix=rate===100&&calfN===anklePeak&&shinN===anklePeak&&leg==='both'&&capture==='0'
    ?'':'&'+new URLSearchParams(values)
  return {values,command,suffix}
}

export function bindEffort($,query,update){
  const initial=effortSettings(query).values
  const keys=Object.keys(initial)
  function change(){
    const params=new URLSearchParams(keys.map(key=>[key,$(key).value]))
    const data=effortSettings(params)
    $('rateValue').textContent=data.values.rate+'%'
    $('calfValue').textContent=data.values.calfN+' N'
    $('shinValue').textContent=data.values.shinN+' N'
    update(data)
  }
  for(const k of keys){
    $(k).value=initial[k]
    $(k).oninput=change
  }
  $('restoreEffort').onclick=()=>{
    $('calfN').value=$('shinN').value=anklePeak
    change()
  }
  $('effortPanel').hidden=false
  change()
}
