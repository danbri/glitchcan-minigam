// One instance record, one pose palette and one vertex layout for different
// anatomies. Index i in the scene owns bones [i * LINKS, (i + 1) * LINKS).
import { LINKS } from './muscle-body/model.js'

export const words=16
export const vertexFormat={arrayStride:56,attributes:[
  ['float32x3',0],['float32x3',12],['float32x3',24],['float32x2',36],['float32',44],['uint8x4',48],['unorm8x4',52],
].map(([format,offset],shaderLocation)=>({format,offset,shaderLocation}))}

export function surface({position,normal,color,uv,layer,joints,weights,index}){
  const n=position.length/3, data=new ArrayBuffer(vertexFormat.arrayStride*n), f=new Float32Array(data), b=new Uint8Array(data)
  if(!Number.isInteger(n)||normal.length!==position.length||color.length!==position.length)throw Error('Invalid surface')
  for(let i=0;i<n;i++){
    const k=i*14
    for(let j=0;j<3;j++){f[k+j]=position[i*3+j];f[k+j+3]=normal[i*3+j];f[k+j+6]=color[i*3+j]}
    f[k+9]=uv?.[2*i]??0; f[k+10]=uv?.[2*i+1]??0; f[k+11]=layer?.[i]??0
    let sum=0, max=0
    for(let j=0;j<4;j++){
      const joint=joints?.[4*i+j]??0,w=weights?.[4*i+j]??(j===0?1:0)
      if(!(joint>=0 && joint<LINKS && w>=0 && w<=1.001))throw Error('Out of range joint or weight')
      const p=k*4+48+j
      b[p]=joint;b[p+4]=Math.round(255*w)
      if(b[p+4]>b[k*4+52+max])max=j
      sum+=b[p+4]
    }
    if(Math.abs(sum-255)>2)throw Error('Unnormalised skin')
    b[k*4+52+max]+=255-sum
  }
  return {vertices:b,indices:Uint32Array.from(index)}
}

export const castWGSL = /* wgsl */ `
struct Actor {
  loc:vec4f,   // metres xyz and heading
  motion:vec4f,// ground velocity xz, stride phase, activity
  body:vec4f,  // body type, envelope radius, individual speed and seed
  sense:vec4f  // neck turn, alertness, interest and time
}
const LINKS=${LINKS}u;
fn forward(yaw:f32)->vec2f{return vec2f(sin(yaw),cos(yaw));}
`
