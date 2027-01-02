// The agent tools against their Lean contract, and the MCP server over stdio. No GPU is needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {addresses} from './ana-tool-vectors.js'
import {limits,reservedSeeds,seedOffsets,skillWeights} from '../src/holosuite/tool-limits.js'
import {marginAt,checkValue} from '../src/holosuite/toolset.js'
import {muscleLayout as L,features,cells} from '../src/engine/ana/ctrnn-gpu.js'
import {load,edited,ticketFor,trim,labTools,incoming} from '../scripts/ana-lab-tools.mjs'

const call=async(tools,name,args)=>{const r=await tools.find(t=>t.name===name).execute(args);if(r.isError)throw Error(r.content[0].text);return r.structuredContent}

test('each named edit changes exactly the weight that Lean gives',()=>{
  assert.equal(L.parameters,limits.parameters)
  const base=load('stand-6')
  for(const [name,address] of addresses){
    const [target,id,field,from]=name.split(' '),value=field==='tau'?.5:1.25
    const w=edited('stand-6',{parameters:[{target,id:+id,field,value,...(from===undefined?{}:{from:+from})}]}).weights
    const changed=[];base.weights.forEach((v,i)=>{if(v!==w[i])changed.push(i)})
    assert.deepEqual(changed,[address],name);assert.equal(w[address],value)
  }
})
test('edits outside the network are refused',()=>{
  for(const p of [{target:'joint',id:0,field:'bias',value:1},{target:'muscle',id:150,field:'bias',value:1},{target:'central',id:0,field:'sensor',from:features,value:1},
    {target:'central',id:cells,field:'bias',value:1},{target:'muscle',id:0,field:'tau',value:0},{target:'muscle',id:0,field:'central',from:0,value:9}])
    assert.throws(()=>edited('stand-6',{parameters:[p]}),undefined,JSON.stringify(p))
})
test('the margin is the distance to the nearest edge',()=>{
  const at=(x,z)=>marginAt({x,z,vx:0,vz:0,height:1})
  assert.deepEqual(at(0,0),{metres:.1,edge:'back'})
  assert.equal(at(.1,0).edge,'front');assert.ok(Math.abs(at(.1,0).metres-.015)<1e-12)
  assert.ok(at(0,.13).metres<0);assert.equal(at(0,.13).edge,'right')
  assert.ok(marginAt({x:0,z:0,vx:.5,vz:0,height:1}).metres<0)
  for(let i=0;i<2000;i++){
    const r=()=>.4*(Math.random()-.5),[x,z,a,b]=[r(),r(),r(),r()],d=Math.max(Math.abs(a-x),Math.abs(b-z))
    assert.ok(at(a,b).metres>=at(x,z).metres-d-1e-12)
    assert.equal(at(x,z).metres>0,Math.abs(z)<.121&&x>-.1&&x<.115)
  }
})
test('events stay inside the trial, and the final tests stay closed',()=>{
  assert.equal(ticketFor({push:{at:.9,degrees:90,newtonSeconds:5}},0,10).shove.block,9)
  assert.throws(()=>ticketFor({push:{at:1,degrees:90,newtonSeconds:5}},0,10),/after the end/)
  assert.throws(()=>ticketFor({request:{from:.5,to:.5,cues:{right:1}}},0,10),/ends before/)
  const [x,z]=ticketFor({push:{at:0,degrees:90,newtonSeconds:5}},0,10).shove.impulse
  assert.ok(Math.abs(x)<1e-12&&Math.abs(z-5)<1e-12)
  for(const o of seedOffsets)assert.ok(reservedSeeds.every(s=>s-o<0||s-o>limits.maxSeed))
  assert.equal(Object.values(skillWeights).reduce((a,b)=>a+b),100)
})
test('the store drops only the oldest runs',()=>{
  const runs=[5,9,4,3].map((size,id)=>({id,size}))
  assert.deepEqual(trim(runs,16).map(r=>r.id),[1,2,3]);assert.deepEqual(trim(runs,7).map(r=>r.id),[2,3]);assert.equal(trim(runs,21).length,4)
  assert.ok(limits.maxBodies*limits.maxBlocks*limits.ticksPerBlock<=limits.storeTicks)
})
test('a run can be read back, and wrong arguments are errors',async()=>{
  // A stand-in for the simulator: a body that moves to the right and falls after 0.5 s.
  const path=Array.from({length:240},(_,tick)=>{const x=new Float32Array(features);x[1]=6*tick*.0005
    return {tick,x,command:new Float32Array(150).fill(tick/240),local:new Float32Array(600),physics:{hip:tick<120?.96:.3,right:1,left:0,com:1,up:1,speed:0,vx:0,vz:.12}}})
  const {tools}=labTools(async()=>[{adapter:'test',record:async(a,tickets)=>tickets.map(ticket=>({ticket,path}))}])
  const r=await call(tools,'ana_run',{version:'stand-6',seconds:1,bodies:[{},{push:{at:.2,degrees:0,newtonSeconds:5}}]})
  assert.equal(r.bodies.length,2);assert.equal(r.bodies[0].fellAt,.5);assert.equal(r.bodies[0].leastMargin.edge,'right');assert.equal(r.bodies[0].longestOnOneFoot.right,.5)
  const m=await call(tools,'ana_read',{run:r.run,body:1,view:'motion',samples:3});assert.deepEqual(m.rows.map(x=>x[0]),[0,.5,.996]);assert.equal(m.conditions.push.newtonSeconds,5)
  const q=await call(tools,'ana_read',{run:r.run,body:0,view:'muscles',match:'soleus'});assert.deepEqual(q.muscles.map(x=>x.id).sort((a,b)=>a-b),[26,62])
  await assert.rejects(call(tools,'ana_read',{run:'run-9',body:0,view:'motion'}),/Unknown run/)
  await assert.rejects(call(tools,'ana_run',{version:'stand-6',seconds:1,bodies:[{force:1}]}),/Unknown field force/)
  await assert.rejects(call(tools,'ana_run',{version:'../x',seconds:1,bodies:[{}]}),/Unknown version/)
  await assert.rejects(call(tools,'ana_run',{version:'stand-6',seconds:1,bodies:[{seed:950001}]}),/Invalid seed/)
  await assert.rejects(call(tools,'ana_run',{version:'stand-6',seconds:1,bodies:[{}],edit:{clamps:[]}}),/Unknown field clamps/)
  assert.throws(()=>checkValue({a:NaN},{type:'object',properties:{a:{type:'number',minimum:0,maximum:1}}},'input'))
})
test('cells of a recipe have names',()=>{
  const r=incoming(load('stand-6'),'muscle',26,40)
  assert.match(r.name,/soleus/i)
  assert.ok(r.strongest.some(c=>c.name==='forward'||c.name==='vx'),JSON.stringify(r.strongest.slice(0,5)))
})
test('the MCP server answers over stdio',async()=>{
  const p=spawn(process.execPath,[new URL('../scripts/ana-mcp.mjs',import.meta.url).pathname],{env:{...process.env,DAWN:''},stdio:['pipe','pipe','ignore']})
  const answers=new Map();let text=''
  const all=new Promise((resolve,reject)=>{p.on('error',reject);p.stdout.on('data',d=>{text+=d;for(let i;(i=text.indexOf('\n'))>=0;){const m=JSON.parse(text.slice(0,i));text=text.slice(i+1);answers.set(m.id,m);if(answers.size===5)resolve()}})})
  const send=m=>p.stdin.write(JSON.stringify({jsonrpc:'2.0',...m})+'\n')
  send({id:1,method:'initialize',params:{protocolVersion:'2025-06-18'}});send({method:'notifications/initialized'});send({id:2,method:'tools/list'})
  send({id:3,method:'tools/call',params:{name:'ana_versions'}});send({id:4,method:'tools/call',params:{name:'nothing'}});send({id:5,method:'nothing'})
  await all;p.stdin.end()
  assert.equal(answers.get(1).result.protocolVersion,'2025-06-18')
  assert.deepEqual(answers.get(2).result.tools.map(t=>t.name),['ana_versions','ana_run','ana_read','ana_network','ana_score','ana_job'])
  assert.ok(answers.get(3).result.structuredContent.live.some(v=>v.name==='stand-6'))
  assert.equal(answers.get(4).error.code,-32602);assert.equal(answers.get(5).error.code,-32601)
})
