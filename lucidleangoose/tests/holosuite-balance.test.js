import test from 'node:test'
import assert from 'node:assert/strict'
import { balanceLab, levels, observe } from '../src/holosuite/balance.js'
import { features, cells } from '../src/engine/ana/ctrnn-gpu.js'
import { muscleCount, terrain, muscleReport } from '../src/engine/ana/anatomy-gpu.js'

function actor(){
  const links=new Float32Array(49*12)
  for(let i=0;i<49;i++)links.set([0,1,0,1,0,0,0,1,0,0,0,1],12*i)
  for(const b of [2,10,11])links[12*b+2]=.2
  for(const b of [8,13,14])links[12*b+2]=-.2
  const balanceReport=new Float32Array(2048)
  balanceReport[1972]=60
  balanceReport.set([.12,.91,.02,6,0,-3],1973)
  return {links,physicsTick:120,policyRound:42,revision:1,supportScale:1,
    neuralState:new Float32Array(features+cells+muscleCount),balanceReport}
}
test('spirit levels follow the local up axis and the physical right and left joints',()=>{
  const {links}=actor()
  assert.equal(levels(links).hips.roll,0)
  links[2*12+1]+= .4
  links[14*12+1]+=.4
  links[16*12+6]=-1;links[16*12+7]=0
  const g=levels(links)
  assert.equal(g.shoulders.roll,45)
  assert.equal(g.head.pitch,90)
  assert.equal(g.knees.roll,-45)
})

test('display report distinguishes self contacts from ground and neural excitation from activation and tension',()=>{
  const a=actor(),r=a.balanceReport
  assert.equal(observe(a).summary.support,null)
  r[1969]=3
  for(const [j,b] of [12,15,4].entries()){
    const i=2000+16*j
    r[i+1]=b;r[i+2]=j===2?1:1001;r[i+11]=[3,1,15][j];r[i+5]=j*.4
  }
  r[terrain-1]=.25;r[muscleReport+3*149]=12
  a.neuralState[features+cells+149]=.8
  const s=observe(a).summary
  assert.deepEqual(s.support,{normalShare:[.75,.25,0],pressureM:[.1,0,0],comMinusPressureXZ:[.02,.02]})
  assert.deepEqual(s.peak,{excitation:.8,activation:.25,tension:12})
  assert.deepEqual(s.velocityMS,[.1,0,-.05])
  assert.equal(s.seconds,.5)
})

test('WebMCP offers only bounded trial controls and reads one committed snapshot across tool calls',async()=>{
  const tools={},sent=[]
  const lab=balanceLab(args=>{sent.push(args);return {ok:true}},{registerTool(t){tools[t.name]=t}})
  await lab.bridge.ready
  assert.equal(lab.bridge.tools.length,6)
  assert.equal(tools.holosuite_balance.annotations.readOnlyHint,true)
  const a=actor()
  const r=a.balanceReport
  r[1969]=3
  r.set([.5*9.81*60,.5*9.81*60,0],23)
  r.set([.05,.96,0,-.12,0,0],1991)
  for(const [j,b] of [12,15,4].entries()){
    const i=2000+16*j
    r[i+1]=b;r[i+2]=1001;r[i+11]=1;r[i+5]=[.1,.16,.9][j]
  }
  r[terrain-muscleCount+26]=.3
  r[terrain-muscleCount+71]=.12
  lab.record(a,{move:'balance'})
  const [sample]=(await tools.holosuite_stance.execute({})).structuredContent.frames
  assert.equal(tools.holosuite_stance.annotations.readOnlyHint,true)
  assert.deepEqual(sample.stance.pressureMinusComXZ,[.08,0])
  assert.deepEqual(sample.stance.soleXZ,[[.1,0],[.16,0]])
  assert.deepEqual(sample.stance.calf,[.1,0])
  assert.deepEqual(sample.stance.splenius,[0,.12])
  assert.ok(sample.stance.terms.calfCost>0)
  assert.ok((await tools.holosuite_stance.execute({samples:61})).isError)
  const all=(await tools.holosuite_muscles.execute({limit:150})).structuredContent
  assert.equal(all.muscles.length,150)
  assert.equal(all.tick,120)
  const knees=(await tools.holosuite_joints.execute({match:'knee'})).structuredContent
  assert.deepEqual(knees.joints.map(j=>j.id),[20,26])
  assert.equal(knees.joints[0].sensorState.length,5)
  assert.equal((await lab.consoleAPI.call('holosuite_balance')).structuredContent.tick,120)
  const run=tools.holosuite_trial.execute
  for(const args of [{},{action:'restart',ticks:4},{action:'step',ticks:49},{action:'step',ticks:.1},
    {action:'pause',strengthPercent:201},{action:'play',cues:{walk:2}},{action:'play',cues:{knee:1}},
    ...[-1,6,1.5,NaN,'5'].map(surfaceShorteningPercent=>({action:'pause',surfaceShorteningPercent})),
    {action:'pause',layer:'other'},{action:'pause',activation:1},{action:'step',torque:1},{action:'step',limp:'true'}]){
    assert.ok((await run(args)).isError)
  }
  assert.equal(sent.length,0)
  await run({action:'step',ticks:1,cues:{steady:.1}})
  assert.equal(sent.length,1)
  const view={action:'pause',layer:'Skin',activation:true,surfaceShorteningPercent:5,strengthPercent:200}
  await run(view)
  assert.deepEqual(sent[1],view)
  a.physicsTick++
  lab.record(a,{})
  const read=async()=> (await tools.holosuite_trace.execute({id:149})).structuredContent.frames
  assert.deepEqual((await read()).map(f=>f.tick),[120,121])
  a.revision++
  lab.record(a,{})
  assert.equal((await read()).length,1)
  lab.close()
  assert.ok((await run({action:'restart'})).isError)
})

import { interventions } from '../src/holosuite/interventions.js'
import { defaultWeights, muscleLayout as L } from '../src/engine/ana/ctrnn-gpu.js'

test('lab edits address individual connections and pins atomically, using the same callbacks as WebMCP',async()=>{
  const base=defaultWeights(),before=base.weights.slice(),overlay=interventions(base)
  let weights,pins
  const sink={setWeights(data){weights=data.weights},setClamps(v){pins=v}}
  const tools={}
  const lab=balanceLab(({input})=>{
    overlay.edit(sink,input)
    return {ok:true}
  },{registerTool(tool){tools[tool.name]=tool}},(input,row)=>overlay.inspect(input,row))
  await lab.bridge.ready
  lab.record(actor(),{})
  assert.equal(lab.bridge.tools.length,10)
  assert.equal(tools.holosuite_neural.annotations.readOnlyHint,true)
  assert.equal(tools.holosuite_edit.annotations.readOnlyHint,false)
  const edit=tools.holosuite_edit.execute
  const bias={target:'muscle',id:149,field:'bias',value:.125}
  const pin={bank:'excitation',id:149,value:.25}
  for(const invalid of [{parameters:[bias],clamps:[pin,{...pin,value:2}]},
    ...[.49,1.1,NaN,'1'].map(motorInputScale=>({motorInputScale,parameters:[bias]})),
    {parameters:[{...bias,value:NaN}]},{clamps:[{...pin,bank:'joint'}]},
    {parameters:[{...bias,field:'tau',value:0}]},{parameters:[{...bias,id:150}]},
    {parameters:[{...bias,field:'central',from:cells}]},{parameters:[{...bias,from:0}]},
    {clamps:[{...pin,unknown:2}]},{release:[{id:1}]},{clamps:null},{}]){
    assert.ok((await edit(invalid)).isError)
    assert.equal(overlay.modified,false)
    assert.equal(weights,undefined)
    assert.equal(pins,undefined)
  }
  const central={target:'central',id:5,from:3,value:.5}
  const parameters=[bias,...['sensor','cue','recurrent'].map(field=>({...central,field})),
    {...bias,field:'central',from:7,value:-.5}]
  assert.ok((await edit({parameters,clamps:[pin,{bank:'sensor',id:2,value:-1}]})).structuredContent.ok)
  const saved=overlay.snapshot
  const row=L.rowStart+149*L.rowWidth
  for(const i of [5*features+3,L.cueStart+5*L.cues+3,cells*features+5*cells+3])assert.equal(weights[i],.5)
  assert.equal(weights[row+7],-.5)
  assert.equal(weights[row+cells],.125)
  assert.equal(pins[features+cells+149],.25)
  assert.equal(pins[2],-1)
  const view=async()=> (await lab.consoleAPI.call('holosuite_neural',{bank:'excitation',offset:149})).structuredContent
  assert.equal((await view()).nodes[0].clamp,.25)
  await edit({motorInputScale:.5})
  const scaled=overlay.snapshot
  assert.equal((await view()).motorInputScale,.5)
  assert.equal((await view()).changes.find(p=>p.id===149&&p.field==='bias').effective,.0625)
  assert.equal(weights[row+7],-.25)
  assert.equal(weights[row+cells],.0625)
  assert.equal(weights[row+cells+1],before[row+cells+1])
  assert.equal(weights[row+cells+2],before[row+cells+2])
  assert.equal(weights[row+cells+4],before[row+cells+4])
  assert.equal(weights[row+cells+5],before[row+cells+5]/2)
  assert.equal(weights[row+cells+6],before[row+cells+6]/2)
  await edit({motorInputScale:.5,parameters:[{...bias,value:.25}]})
  assert.equal(weights[row+7],-.25)
  assert.equal(weights[row+cells],.125)
  overlay.restore(sink,scaled)
  assert.equal(weights[row+cells],.0625)
  await edit({motorInputScale:1})
  assert.equal(weights[row+7],-.5)
  assert.equal(weights[row+cells],.125)
  assert.equal((await view()).nodes[0].clamp,.25)
  await edit({release:[{bank:'excitation',id:149}]})
  assert.equal((await view()).nodes[0].clamp,null)
  assert.equal(pins[2],-1)
  await edit({reset:true})
  assert.equal(overlay.modified,false)
  assert.deepEqual(weights,before)
  assert.deepEqual(base.weights,before)
  assert.ok(pins.every(v=>v===-2))
  overlay.restore(sink,saved)
  assert.equal((await view()).nodes[0].clamp,.25)
  lab.close()
})

test('a second lab batch fits over a full recipe and excess edits fail atomically',()=>{
  const overlay=interventions(defaultWeights())
  const sink={setWeights(){}}
  const batch=start=>Array.from({length:256},(_,j)=>({
    target:'muscle',id:Math.floor((start+j)/cells),field:'central',from:(start+j)%cells,value:1.5
  }))
  for(const start of [0,256])overlay.edit(sink,{parameters:batch(start)})
  const saved=overlay.snapshot
  assert.equal(saved.weights.size,512)
  assert.throws(()=>overlay.edit(sink,{parameters:batch(512).slice(0,1),motorInputScale:.5}),/512/)
  assert.equal(overlay.snapshot,saved)
})

test('isolate is transactional, clears both directions and restores the selected actor',async()=>{
  const base=defaultWeights(),overlay=interventions(base)
  let weights
  const sink={setWeights(data){weights=data.weights},setClamps(){}}
  const lab=balanceLab(({input})=>{
    overlay.edit(sink,input)
    return {ok:true}
  },null,(input,row)=>overlay.inspect(input,row))
  await lab.bridge.ready
  lab.record(actor(),{})
  const edit=input=>lab.consoleAPI.call('holosuite_edit',input)
  const inspect=async()=> (await lab.consoleAPI.call('holosuite_neural',{})).structuredContent
  const c=45,isolate=[{id:c}]
  const rec=features*cells
  const out=L.rowStart+34*L.rowWidth
  const param={target:'muscle',id:34,field:'central',from:c,value:.25}
  await edit({parameters:[param]})
  const prior=overlay.snapshot
  for(const input of [{isolate:[{id:95}]},{isolate:[{}]},{isolate,parameters:[{...param,from:120}]}]){
    assert.ok((await edit(input)).isError)
    assert.equal(overlay.snapshot,prior)
    assert.equal(weights[out+c],.25)
  }
  await edit({isolate})
  assert.deepEqual((await inspect()).isolated,[c])
  assert.deepEqual((await inspect()).changes,[])
  assert.equal(overlay.modified,true)
  for(const k of [c*features+1,rec+c*cells+4,rec+2*cells+c,L.tau-cells+c,L.cueStart+c*L.cues,out+c])
    assert.equal(weights[k],0)
  assert.equal(weights[L.tau+c],base.weights[L.tau+c])
  assert.equal(weights[rec+2*cells+3],base.weights[rec+2*cells+3])
  await edit({parameters:[{...param,value:base.weights[out+c]}]})
  assert.equal(weights[out+c],base.weights[out+c])
  assert.equal((await inspect()).changes.length,1)
  await edit({reset:true,isolate,parameters:[param]})
  assert.equal(weights[out+c],.25)
  assert.equal(weights[rec+c*cells+4],0)
  await edit({reset:true})
  assert.deepEqual(weights,base.weights)
  assert.deepEqual((await inspect()).isolated,[])
  assert.equal(overlay.modified,false)
  overlay.restore(sink,prior)
  assert.equal(weights[out+c],.25)
  assert.equal(weights[rec+c*cells+4],base.weights[rec+c*cells+4])
  lab.close()
})
