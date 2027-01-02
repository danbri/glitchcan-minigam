#!/usr/bin/env node
// MCP server for Ana in Node: JSON-RPC on stdin and stdout, no browser and no network listener.
//   DAWN=<path to webgpu/index.js> node scripts/ana-mcp.mjs     ("ana" in .mcp.json; `npm i --no-save webgpu` gives Dawn)
// Tools: ana-lab-tools.mjs. Guide: docs/people-body/ana-mcp.md
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

// Only answers may use stdout.
const write=process.stdout.write.bind(process.stdout)
console.log=console.info=console.warn=console.error
if(!process.env.DAWN){
  for(const at of ['../node_modules/webgpu/index.js','../../node_modules/webgpu/index.js']){const f=fileURLToPath(new URL(at,import.meta.url));if(existsSync(f)){process.env.DAWN=f;break}}
}
process.env.BATCH??='24'
const noDawn='The simulator needs Dawn: run `npm i --no-save webgpu` in lucidleangoose, or set DAWN. Without a GPU also install mesa-vulkan-drivers.'
const {labTools}=await import('./ana-lab-tools.mjs'),{labs}=await import('./ana-feedback-cma.mjs')
const {tools,close}=labTools(()=>process.env.DAWN?labs():Promise.reject(Error(noDawn)))
const protocols=['2025-06-18','2025-03-26','2024-11-05']
const send=message=>write(JSON.stringify({jsonrpc:'2.0',...message})+'\n')
async function answer({id,method,params}){
  if(id===undefined||id===null)return
  const fail=(code,message)=>send({id,error:{code,message}})
  if(method==='initialize')return send({id,result:{protocolVersion:protocols.includes(params?.protocolVersion)?params.protocolVersion:protocols[0],
    capabilities:{tools:{}},serverInfo:{name:'ana-lab',version:'1.0.0'},
    instructions:'Experiments on Ana, a muscle-driven body with a small recurrent network. Call ana_versions, then ana_run, then ana_read. Change one thing for each run and keep an unchanged run with the same bodies to compare. Nothing here changes the live page.'}})
  if(method==='ping')return send({id,result:{}})
  if(method==='tools/list')return send({id,result:{tools:tools.map(({execute,...t})=>t)}})
  if(method!=='tools/call')return fail(-32601,'Method not found: '+method)
  const tool=tools.find(t=>t.name===params?.name)
  if(!tool)return fail(-32602,'Unknown tool: '+params?.name)
  send({id,result:await tool.execute(params.arguments??{})})
}
let text=''
process.stdin.setEncoding('utf8')
process.stdin.on('data',chunk=>{
  text+=chunk
  for(let i;(i=text.indexOf('\n'))>=0;){
    const line=text.slice(0,i).trim();text=text.slice(i+1)
    if(!line)continue
    let message
    try{message=JSON.parse(line)}catch{send({id:null,error:{code:-32700,message:'Parse error'}});continue}
    answer(message).catch(e=>send({id:message.id,error:{code:-32603,message:e.message}}))
  }
})
const quit=()=>{close().finally(()=>process.exit(0))}
process.stdin.on('end',quit);process.on('SIGTERM',quit)
