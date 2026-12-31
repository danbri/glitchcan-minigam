import test from 'node:test'
import assert from 'node:assert/strict'
import { circuit,project,spectralOrder } from '../src/holosuite/circuit.js'
import { readFileSync } from 'node:fs'
import { defaultWeights,policyRound,features, cells, muscleLayout as L } from '../src/engine/ana/ctrnn-gpu.js'
import { cameraView } from '../src/holosuite/view.js'
import { expandedLearner } from '../scripts/ana-expand.mjs'

test('Holosuite uses exact actor weights from the expansion or a recorded continuation',()=>{
  const saved=policyRound===24 ? expandedLearner('0'.repeat(40)) :
    JSON.parse(readFileSync(new URL('../docs/people-body/proprioception/round-'+policyRound+'.json',import.meta.url))).state
  const deployed=defaultWeights()
  assert.equal(saved.round,policyRound)
  assert.equal(saved.actor.kind,deployed.kind)
  assert.ok(saved.actor.weights.every((w,i)=>w===deployed.weights[i]))
})

test('the wider policy inherits the direct muscle optimizer and has distinct new cells',()=>{
  const state=expandedLearner('0'.repeat(40))
  assert.equal(state.actor.weights.length,L.parameters)
  assert.equal(state.actorAdam.step,48)
  assert.equal(state.decisions,25200)
  for(let i=0;i<cells;i++){
    assert.ok(state.actor.weights.slice(i*features,(i+1)*features).some(Boolean))
    assert.ok(state.actor.weights[L.rowStart+i])
  }
})

{
  const policy=defaultWeights()
  test(policy.kind+' preserves GPU sample order and accounts for each coefficient once',()=>{
    const {nodes,edges,order}=circuit(policy)
    const outputs=nodes.filter(n=>n.group==='out')
    const inputs=nodes.filter(n=>n.group==='cue'||n.group==='sensor')
    const hidden=nodes.filter(n=>n.group==='cell')
    assert.equal(inputs.length,514)
    assert.equal(outputs.length,150)
    assert.equal(new Set(outputs.map(n=>n.name)).size,outputs.length)
    assert.deepEqual(new Set(order.map(n=>n.id)),new Set(nodes.map(n=>n.id)))
    assert.equal(edges.length,94724)
    assert.equal(hidden.length,120)
    const learned=edges.filter(e=>e.index!==null)
    assert.equal(edges.length-learned.length,features)
    assert.equal(new Set(learned.map(e=>e.index)).size,learned.length)
    const w=policy.weights
    for(const e of learned)assert.equal(e.w,w[e.index])
    const indices=learned.map(e=>e.index)
    for(const [i,n] of hidden.entries()){
      assert.equal(n.slot,features+i)
      assert.equal(n.tau,w[L.tau+i])
      assert.equal(n.bias,w[L.tau-cells+i])
      indices.push(L.tau+i,L.tau-cells+i)
      for(const a of [...inputs,...hidden])assert.ok(n.edges.some(e=>e.a===a&&e.b===n))
    }
    for(const [i,n] of outputs.entries()){
      assert.equal(n.slot,features+cells+i)
      for(const a of hidden)assert.ok(n.edges.some(e=>e.a===a&&e.b===n))
      const k=L.rowStart+i*L.rowWidth+cells
      assert.equal(n.bias,w[k])
      assert.equal(n.tau,w[k+1])
      assert.deepEqual(n.local,w.slice(k+3,k+7))
      indices.push(k,k+1,k+3,k+4,k+5,k+6)
    }
    assert.deepEqual(indices.sort((a,b)=>a-b),Array.from(w.keys()))
    assert.ok(nodes.every(n=>Number.isInteger(n.link)&&n.link>=0&&n.link<60))
    assert.deepEqual([72,92,107,127].map(i=>outputs[i].link),[17,29,34,46])
  })
}

test('spectral rank follows weight groups and excludes zero-degree padding',()=>{
  const nodes=Array.from({length:5},(_,id)=>({id}))
  const edge=(a,b,w)=>({a:nodes[a],b:nodes[b],w})
  const order=spectralOrder(nodes,[edge(0,2,-2),edge(2,1,.05),edge(1,3,1),edge(4,4,.9)]).map(n=>n.id)
  assert.equal(order.at(-1),4)
  for(const [a,b] of [[0,2],[1,3]])assert.equal(Math.abs(order.indexOf(a)-order.indexOf(b)),1)
})

test('physical anchors use the live perspective camera and stage aspect',()=>{
  const centre=[1,2,3]
  for(const angle of [0,1,-1.5]){
    const view=cameraView(centre,angle,.4,4,0)
    const [x,y]=project(view,centre,390,600)
    assert.ok(Math.abs(x-195)<1e-6&&Math.abs(y-300)<1e-6)
    const p=centre.map((c,i)=>c+view.rt[i]*view.f*4)
    assert.ok(Math.abs(project(view,p,390,600)[0]-495)<1e-6)
  }
})

test('every local coordinate and moving mass reaches the central bank and has its real link',async()=>{
  const {jointLabels}=await import('../src/holosuite/circuit.js')
  const {jointCount,jointInputs,tissueInputs,localInputs,frameWords}=await import('../src/engine/ana/anatomy-gpu.js')
  const {contextCount,sensors}=await import('../src/engine/ana/ctrnn-gpu.js')
  const {readFileSync}=await import('node:fs')
  const runtime=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(new URL('../src/engine/ana/controller.wasm',import.meta.url))),{}).exports
  runtime.ana_who(0);runtime.ana_body(2)
  assert.ok(runtime.gpu_stand(1,0,0))
  const ptr=runtime.gpu_model()
  const m=new Float32Array(runtime.memory.buffer,ptr,runtime.gpu_model_words())
  assert.equal(runtime.gpu_frame_words(),jointInputs)
  assert.equal(jointLabels.length,jointCount)
  assert.equal(tissueInputs-jointInputs,82*5)
  assert.equal(localInputs-tissueInputs,4*4)
  assert.equal(frameWords-localInputs,7*3)
  const {nodes}=circuit(defaultWeights())
  assert.equal(new Set(sensors).size,494)
  for(let j=0;j<jointCount;j++){
    const body=m[168+j*12+2]
    assert.equal(jointLabels[j].link,body,'Joint '+j)
    for(let i=0;i<5;i++)assert.equal(nodes[contextCount+5*j+i].link,body)
  }
  for(const n of nodes.slice(contextCount,features)){
    assert.equal(n.group,'sensor')
    assert.equal(n.edges.filter(e=>e.b.group==='cell'&&e.w!==0).length,120,n.name)
  }
})
