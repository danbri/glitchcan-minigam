// What the Holosuite WebMCP tools and the Node MCP server share: argument checks, the
// answer format and the margin of stability. Limits come from lean/AnaTools.lean.
import {standingArea} from './tool-limits.js'

export const integer=(minimum,maximum,description)=>({type:'integer',minimum,maximum,...(description?{description}:{})})
export const number=(minimum,maximum,description)=>({type:'number',minimum,maximum,...(description?{description}:{})})

// A small, strict part of JSON Schema. An unknown field is an error, never ignored.
export function checkValue(x,p,name){
  const bad=()=>{throw Error('Invalid '+name)}
  if(p.type==='object'){
    if(!x||typeof x!=='object'||Array.isArray(x))throw Error(name==='input'?'Expected an argument object':'Invalid '+name)
    for(const [k,v] of Object.entries(x)){
      if(!Object.hasOwn(p.properties,k))throw Error('Unknown field '+k)
      checkValue(v,p.properties[k],k)
    }
    for(const k of p.required??[])if(!Object.hasOwn(x,k))throw Error('Missing '+k)
  }else if(p.type==='array'){
    if(!Array.isArray(x)||x.length<p.minItems||x.length>p.maxItems)bad()
    for(const item of x)checkValue(item,p.items,name)
  }else if(typeof x!==(p.type==='integer'?'number':p.type)||
    (p.enum&&!p.enum.includes(x))||
    (typeof x==='number'&&(!Number.isFinite(x)||x<p.minimum||x>p.maximum))||
    (p.type==='integer'&&!Number.isInteger(x))||
    (p.maxLength&&x.length>p.maxLength))bad()
}
export function makeTool({name,description,properties={},required=[],readOnly=true,run,open=()=>true}){
  const inputSchema={type:'object',properties,required,additionalProperties:false}
  return {name,description,inputSchema,annotations:{readOnlyHint:readOnly},async execute(input={}){
    try{
      if(!open())throw Error('Lab closed')
      checkValue(input,inputSchema,'input')
      const data=await run(input)
      return {structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]}
    }catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
  }}
}

// Margin of stability (Hof 2005), m: from the mass centre plus its speed times sqrt(height/g)
// to the nearest edge of the normal two-foot standing area. Negative: outside. It is NOT
// the edge of one foot during a one-leg stand. x forward and z right of the middle of stance.
export function reach({x,z,vx,vz,height}){
  const k=Math.sqrt(Math.max(.3,height)/9.81)
  return {x:x+vx*k,z:z+vz*k}
}
export function edges({x,z}){
  const {side,back,front}=standingArea
  return {right:side-z,left:side+z,back:x+back,front:front-x}
}
export function marginAt(state){
  const e=edges(reach(state)),[edge,metres]=Object.entries(e).reduce((a,b)=>b[1]<a[1]?b:a)
  return {metres,edge}
}
