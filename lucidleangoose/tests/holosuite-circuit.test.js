import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { circuit,project,spectralOrder } from '../src/holosuite/circuit.js'
import { defaultWeights,features, cells, muscleLayout as L } from '../src/engine/ana/ctrnn-gpu.js'
import { cameraView } from '../src/holosuite/view.js'
import trial from '../src/holosuite/direct-quiet.json' with {type:'json'}

test('the experimental view reads only actor weights from a saved PPO checkpoint',()=>{
  const path=new URL('../docs/people-body/direct-quiet/round-'+trial.round+'.json',import.meta.url)
  const {state}=JSON.parse(readFileSync(path,'utf8'))
  assert.deepEqual(trial,{round:state.round,actor:state.actor})
})

for(const policy of [trial.actor,{kind:'ana-ctrnn-v3',weights:defaultWeights()}]){
  test(policy.kind+' preserves GPU sample order and accounts for each coefficient once',()=>{
    const {nodes,edges,order,direct}=circuit(policy)
    const outputs=nodes.filter(n=>n.group==='out')
    const inputs=nodes.filter(n=>n.group==='cue'||n.group==='sense')
    const hidden=nodes.filter(n=>n.group==='cell')
    assert.equal(inputs.length,direct?67:47)
    assert.equal(outputs.length,direct?150:22)
    assert.equal(new Set(outputs.map(n=>n.name)).size,outputs.length)
    assert.deepEqual(new Set(order),new Set(nodes))
    assert.equal(edges.length,direct?1488:450)
    assert.equal(new Set(edges.map(e=>e.index)).size,edges.length)
    const w=policy.weights
    for(const e of edges)assert.equal(e.w,w[e.index])
    const indices=edges.map(e=>e.index)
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
      if(!direct)continue
      const k=L.rowStart+i*L.rowWidth+cells
      assert.equal(n.bias,w[k])
      assert.equal(n.tau,w[k+1])
      assert.deepEqual([...n.local],w.slice(k+3,k+7))
      indices.push(k,k+1,k+3,k+4,k+5,k+6)
    }
    assert.deepEqual(indices.sort((a,b)=>a-b),Array.from(w.keys()))
    assert.ok(nodes.every(n=>Number.isInteger(n.link)&&n.link>=0&&n.link<49))
    if(direct)assert.deepEqual([72,92,107,127].map(i=>outputs[i].link),[17,29,34,46])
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
