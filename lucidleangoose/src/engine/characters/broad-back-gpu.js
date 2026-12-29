// The rest sheet is fitted once by broadBack(). Only the solved bone
// palette changes per frame. A workgroup shares its scapular landmarks.
import CHEST from './ana-chest.json' with { type: 'json' }
import { GRID, OVER } from './broad-back.js'

const { NY, NA, LOW, DY, DA } = GRID
const landmarks = CHEST.blade.length
const code = /* wgsl */ `
struct Sheet {
  end:vec3f, arm:u32, middle:vec3f, blade:u32,
  ellipse:vec3f, chest:u32, first:u32, count:u32, side:f32, pad:f32,
  level:array<f32,${NY*NA}>
}
struct Fibre { p:vec3f, share:f32, height:f32, row:array<u32,5>, weight:array<f32,5> }
@group(0) @binding(0) var<storage,read> palette:array<vec4f>;
@group(0) @binding(1) var<storage,read> sheets:array<Sheet>;
@group(0) @binding(2) var<storage,read> fibres:array<Fibre>;
@group(0) @binding(3) var<storage,read> blade:array<vec4f>;
@group(0) @binding(4) var<storage,read_write> changes:array<vec4f>;
var<workgroup> tips:array<vec3f,${landmarks}>;
var<workgroup> way:vec3f;
var<workgroup> thin:f32;

fn world(row:u32,p:vec3f)->vec3f {
  let v=vec4f(p,1.);
  return vec3f(dot(palette[row],v),dot(palette[row+1u],v),dot(palette[row+2u],v));
}
fn local(row:u32,p:vec3f)->vec3f {
  let a=palette[row]; let b=palette[row+1u]; let c=palette[row+2u];
  let axis=vec3f(a.x,b.x,c.x);
  return mat3x3f(a.xyz,b.xyz,c.xyz)*(p-vec3f(a.w,b.w,c.w))/max(dot(axis,axis),1e-12);
}
fn polar(p:vec3f,e:vec3f)->vec3f {
  let r=vec2f(e.y*(e.x-p.x),e.z*abs(p.z));
  return vec3f(p.y,atan2(r.y,r.x),length(r));
}
fn surface(side:u32,polarPoint:vec3f)->f32 {
  let cell=clamp((polarPoint.xy-vec2f(${LOW},0.))/vec2f(${DY},${DA}),
    vec2f(0.),vec2f(${NY-1.001},${NA-1.001}));
  let i=u32(cell.x)*${NA}u+u32(cell.y); let j=i+${NA}u;
  let f=fract(cell);
  return mix(mix(sheets[side].level[i],sheets[side].level[i+1u],f.y),
             mix(sheets[side].level[j],sheets[side].level[j+1u],f.y),f.x);
}
@compute @workgroup_size(64)
fn glide(@builtin(global_invocation_id) g:vec3u,@builtin(local_invocation_index) k:u32) {
  let side=g.y; let chest=sheets[side].chest; let e=sheets[side].ellipse;
  if(k==0u){
    let end=sheets[side].end; let middle=sheets[side].middle;
    way=local(chest,world(sheets[side].arm,end))-end;
    thin=clamp(length(end-middle)/max(length(end+way-middle),1e-6),.6,1.2);
  }
  for(var n=k;n<${landmarks}u;n+=64u){
    let point=blade[n].xyz*vec3f(1.,1.,sheets[side].side);
    tips[n]=polar(local(chest,world(sheets[side].blade,point)),e);
  }
  workgroupBarrier();
  if(g.x>=sheets[side].count){return;}
  let i=sheets[side].first+g.x;
  let s=fibres[i].share;
  let keep=smoothstep(.005,.04,length(way))*smoothstep(.02,.2,s);
  // Slot zero holds breathing. Overwrite even on return to a hanging arm.
  if(keep==0.){changes[i+1u]=vec4f(0.);return;}
  var p=fibres[i].p+s*way;
  let r=polar(p,e);
  let hold=1.-smoothstep(.5,.85,s);
  var to=surface(side,r);
  if(hold>0.){
    for(var n=0u;n<${landmarks}u;n++){
      let delta=(r.xy-tips[n].xy)*vec2f(1.,.1);
      let d=dot(delta,delta);
      if(d<.0016){
        // smoothstep requires increasing edges in WGSL.
        let lift=max(0.,tips[n].z+${OVER}-to);
        to+=lift*(1.-smoothstep(.0002,.0016,d));
      }
    }
  }
  let f=1.+hold*(max(.3,to+thin*fibres[i].height)-r.z)/max(r.z,.2);
  p=vec3f(e.x+(p.x-e.x)*f,p.y,p.z*f);
  var q=vec3f(0.);
  for(var h=0u;h<5u;h++){
    let w=fibres[i].weight[h];
    if(w==0.){break;}
    q+=w*world(fibres[i].row[h],p);
  }
  changes[i+1u]=vec4f(keep*q,keep);
}`

export async function backPipeline(device) {
  const label='Tissue · back glide'
  const module=device.createShaderModule({label,code})
  return device.createComputePipelineAsync({label,layout:'auto',compute:{module,entryPoint:'glide'}})
}

// The palette holds three vec4f rows per bone. CPU offsets are in floats.
export function bindBack(device,pipeline,storage,palette,changes,sides) {
  const stride=16+NY*NA
  const sheets=new Float32Array(stride*sides.length), ids=new Uint32Array(sheets.buffer)
  const fibres=new Float32Array(16*sides.reduce((n,{back})=>n+back.list.length,0))
  const rows=new Uint32Array(fibres.buffer)
  let width=0
  for(const [i,{rest,back,from}] of sides.entries()){
    const {side,end,middle,arm,chest,blade,mid,a,c,table,own,carry,part}=back.sheet
    const o=stride*i, count=back.list.length
    width=Math.max(width,count)
    sheets.set(end,o); ids[o+3]=arm/4
    sheets.set(middle,o+4); ids[o+7]=blade/4
    sheets.set([mid,a,c],o+8); ids[o+11]=chest/4
    ids[o+12]=from-1; ids[o+13]=count; sheets[o+14]=side
    sheets.set(table,o+16)
    for(const [j,index] of back.list.entries()){
      const p=16*(from-1+j)
      fibres.set(rest.subarray(3*index,3*index+3),p)
      fibres[p+3]=back.share[j]
      fibres[p+4]=own[j]
      for(let k=0;k<5;k++){
        rows[p+5+k]=carry[5*j+k]/4
        fibres[p+10+k]=part[5*j+k]
      }
    }
  }
  const blade=new Float32Array(CHEST.blade.flatMap(p=>[...p,0]))
  const buffers=[palette,...[sheets,fibres,blade].map(d=>storage(d.byteLength,d)),changes]
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:buffers.map((buffer,binding)=>({binding,resource:{buffer}}))})
  return pass=>{
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(Math.ceil(width/64),sides.length)
  }
}
