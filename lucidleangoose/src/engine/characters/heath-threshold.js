// A low bevelled cable protector. The mesh and heel/toe queries use
// the same dimensions. X crosses it, Z runs along it, units are metres.
import {plaza} from './heath-plaza.js'
export const deck={half:.12,span:1.05,bevel:.20,height:.032}
export function deckMesh(g){
  const {half,span,bevel,height}=deck
  const corners=(a,b,y)=>[[-a,y,-b],[-a,y,b],[a,y,b],[a,y,-b]]
  const lo=corners(half+bevel,span+bevel,0),hi=corners(half,span,height)
  const quad=(a,b,c,d,color)=>{
    g.tri(a,b,c,color,'threshold')
    g.tri(a,c,d,color,'threshold')
  }
  quad(...hi,'#343435')
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    quad(lo[i],lo[j],hi[j],hi[i],'#efa732')
  }
}

// Express the fixed world surface in the two feet's moving coordinate
// frame once per physics batch. No phase or scheduled step knows its site.
export const streetGround=/* wgsl */`
var<private> deckFrame:vec4f;
fn setupGround(i:u32,hip:f32){
  let deck=social[${plaza.strip}u];
  if(dot(deck.zw,deck.zw)<.5){return;}
  let pose=social[${plaza.people}u+i];
  let cross=vec2f(-deck.w,deck.z);
  let delta=pose.xy-deck.xy;
  if(dot(delta,delta)>6.25){return;}
  let turn=vec2f(dot(pose.zw,deck.zw),dot(pose.zw,cross));
  deckFrame=vec4f(vec2f(dot(delta,deck.zw),dot(delta,cross))-hip*turn,turn);
}
fn groundAt(p:vec2f)->vec3f{
  if(all(deckFrame.zw==vec2f(0.))){return vec3f(0.);}
  let right=vec2f(-deckFrame.w,deckFrame.z);
  let q=deckFrame.xy+deckFrame.zw*p.x+right*p.y;
  let edge=abs(q)-vec2f(${deck.half},${deck.span});
  let d=max(edge.x,edge.y);
  let h=${deck.height}*(1.-clamp(d/${deck.bevel},0.,1.));
  let normal=select(vec2f(0,sign(q.y)),vec2f(sign(q.x),0),edge.x>=edge.y);
  let slope=select(0.,-${deck.height}/${deck.bevel},d>0.&&d<${deck.bevel});
  return vec3f(h,slope*dot(normal,deckFrame.zw),slope*dot(normal,right));
}
`
