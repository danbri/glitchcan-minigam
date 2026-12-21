// Bind the Lucid crowd's near-field programs to a live Heath body.
// Static tables come from the authored SDF at build time. Only this pass
// resolves joints, materials and world bounds. No pose leaves the GPU.
import {stanceLayout} from './reflex-balance.js'
import {fieldLayout} from './reflex-bind.js'

export const fieldKinds=['casual','coat','loper','glider','android','exo']
const anchors=['root','pelvis','chest','neck','head','capAt','pelvisAt','chestAt','waist','hem',
  'bagAt','packAt','collarAt','beltAt','lampAt','bandAt','capeAt']
const limbs=['Hip','Knee','Ankle','Heel','Toe','Shoulder','Elbow','Wrist','Hand','Calf','Shin','PistonA','PistonB','ClawA','ClawB']
const solids=['ellipsoid','taper','cone','cylinder','box','torus']
const finishes=['rubber','cloth','suit','suitLeg','fitting','shell','mask','visor','lamp','paint','band','cape','boot']
function index(names,name){
  const n=names.indexOf(name)
  if(n<0)throw Error('Unknown Heath field parameter '+name)
  return n
}
function channel(name){
  if(!name)return 0
  if(anchors.includes(name))return anchors.indexOf(name)
  if(!['l','r'].includes(name[0]))throw Error('Unknown Heath anchor '+name)
  return (name[0]==='l'?-1:1)*(32+index(limbs,name.slice(1)))
}

// One header per smooth group, followed by its primitives. Every descriptor
// is six vec4s. Freestanding points and segments use the same anchor indices.
export function packField(groups,form){
  const rows=groups.map(()=>Array(24).fill(0))
  for(const [i,{k,shapes}] of groups.entries()){
    const h=rows[i]
    h[0]=rows.length;h[1]=shapes.length;h[2]=k;h[3]=groups.length;h[4]=Number(form==='M')
    for(const shape of shapes){
      const {type,frame,a,b,offset,rotation,radii,r1,r2,round,rgb,finish,emit}=shape
      const point=x=>typeof x==='string'?[0,0,0,channel(x)]:[...(x||[0,0,0]),channel(frame)]
      const p=point(a||offset),q=point(b)
      const xyz=radii??[0,0,0]
      rows.push([...p,...q,...xyz,round??0,...rgb,index(finishes,finish),
        ...(rotation||[0,0,0]).map(x=>x*Math.PI/180),emit||0,index(solids,type),r1||0,r2||0,0])
    }
  }
  if(!groups.length||rows.some(r=>r.length!==24||!r.every(Number.isFinite)))throw Error('Invalid crowd field')
  return rows.flat().map(n=>+n.toPrecision(7))
}

const fieldPose=stanceLayout+fieldLayout+/* wgsl */`
struct SourcePiece { a:vec4f,b:vec4f,size:vec4f,paint:vec4f,turn:vec4f,kind:vec4f }
@group(0) @binding(0) var<storage,read> pose:array<Body>;
@group(0) @binding(1) var<storage,read> parts:array<SourcePiece>;
@group(0) @binding(2) var<storage,read_write> shaped:array<Record>;
@group(0) @binding(3) var<storage,read> fit:array<f32>;

fn product(a:vec4f,b:vec4f)->vec4f{
  return vec4f(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));
}
fn axisAngle(d:vec3f,a:f32)->vec4f{return vec4f(d*sin(.5*a),cos(.5*a));}
fn turnPoint(q:vec4f,v:vec3f)->vec3f{return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
fn alongY(v:vec3f)->vec4f{
  let n=normalize(v);
  if(n.y<-.999999){return vec4f(1,0,0,0);}
  return normalize(vec4f(n.z,0.,-n.x,1.+n.y));
}
// SDF authoring uses left/up/forward. The solver uses forward/up/right.
// Return xyz and clockwise angle in the sagittal plane of the anchor.
fn anchor(id:i32,radius:f32)->vec4f{
  let side=select(-1.,1.,id>=0);
  let s=pose[select(0u,1u,id<0&&arrayLength(&pose)>1u)];
  let q=s.angle.z;
  let standing=s.locomotion.w<0.;
  let reach=select(1.,s.locomotion.y,standing);
  let rise=select(0.,s.locomotion.z,standing);
  let hip=s.posture.xy;
  let lift=(hip.y-s.ankle.y)*s.side.roll.wz;
  let p=vec3f(hip.x,hip.y+lift.x,lift.y);
  if(abs(id)>=32){
    // The atlas spreads the ankles at the floor, never the hip sockets.
    let h=p+vec3f(0.,0.,side*(WIDTH-SPREAD));
    let a=vec3f(s.ankle.xy,side*WIDTH);
    let k=sidePoint(s,vec3f(s.knee.zw,side*.0772),1.,0.);
    let sh=p+vec3f(rot(q,vec2f(-.009,select(.503,.466+rise,standing))),side*select(.171,.193,parts[0].b.x>.5));
    let upper=q+s.arms.x;let lower=upper+s.arms.y;
    let el=sh+vec3f(rot(upper,vec2f(-.012,select(-.318,-.291*reach,standing))),side*.046);
    let wrist=el+vec3f(rot(lower,vec2f(.025,-.258*reach)),side*.006);
    let key=abs(id)-32;
    switch key {
      case 0:{return vec4f(h,q);}
      case 1:{return vec4f(k,s.angle.y);}
      case 2:{return vec4f(a,s.angle.x);}
      case 3,4:{
        let end=vec2f(select(SOLE.x,SOLE.y,key==4),radius-FLOOR);
        return vec4f(a+vec3f(rot(s.angle.x,end),0.),s.angle.x);
      }
      case 5:{return vec4f(sh,upper);}
      case 6:{return vec4f(el,lower);}
      case 7:{return vec4f(wrist,lower);}
      case 8:{return vec4f(wrist+vec3f(rot(lower,vec2f(.012,-.126)),0.),lower);}
      case 9:{return vec4f(mix(k,a,.3)+vec3f(-.012,0.,0.)+s.calfTissue.outer.displacement.xyz,s.angle.y);}
      case 10:{return vec4f(mix(k,a,.62),s.angle.y);}
      case 11:{return vec4f(mix(h,k,.2)+vec3f(-.07,0,0),s.knee.x);}
      case 12:{return vec4f(mix(k,a,.35)+vec3f(-.06,0,0),s.angle.y);}
      default:{return vec4f(a+vec3f(rot(s.angle.x,vec2f(.16,radius-FLOOR)),select(-.035,.035,key==13)),s.angle.x);}
    }
  }
  var u=vec3f(0);
  var turn=q;
  var lag=vec3f(0);
  switch id {
    case 2:{u.y=.455;}
    case 3:{u.y=.576;}
    case 4,5:{
      u=vec3f(.025,.681,0.);
      if(id==4){lag=.28*s.upperTissue[3].outer.displacement.xyz;}
    }
    case 6:{u.y=.083;lag=s.upperTissue[2].outer.displacement.xyz;}
    case 7:{u=vec3f(.01,.387,0);lag=s.upperTissue[4].outer.displacement.xyz;}
    case 8:{u.y=.112;lag=s.upperTissue[1].outer.displacement.xyz;}
    case 9:{
      let knees=.5*(s.knee.zw+pose[arrayLength(&pose)-1u].knee.zw);
      return vec4f(p+vec3f(.5*(s.cloth.hem.x+s.cloth.hem.y),.5*(knees.y-hip.y),0.),q);
    }
    case 10:{
      let swing=s.cloth.bag.xy;
      u=vec3f(-.192,.118,.098);
      lag=vec3f(min(swing.x,.021),dot(swing,swing)/.76,swing.y);
      turn-=swing.x/.38;
    }
    case 11:{u=vec3f(-.198,.267,0);lag=vec3f(s.cloth.pack.x,0.,s.cloth.pack.y);}
    case 12:{u.y=.56;}
    case 13:{u.y=.10;}
    case 14:{u=vec3f(.215,.383,0);}
    case 15:{u.y=.316;}
    case 16:{
      let slope=max(q+.16,.19+s.cloth.cape.x);
      let hinge=vec3f(rot(q,vec2f(-.105,.507)),0.);
      let swing=rot(slope,vec2f(0.,-radius*cos(s.cloth.cape.y)));
      return vec4f(p+hinge+vec3f(swing,radius*sin(s.cloth.cape.y)),1.5707963+slope);
    }
    default:{}
  }
  u.y+=rise*smoothstep(.0,.503,u.y);
  return vec4f(p+vec3f(rot(q,u.xy),u.z)+lag,turn);
}
`

const placement=fieldPose+/* wgsl */`
fn point(j:vec4f,r:f32)->vec4f{
  let f=anchor(i32(j.w),r);
  return f+vec4f(rot(f.w,j.zy),-j.x,0.);
}
fn piece(d:SourcePiece)->Record{
  let a=point(d.a,select(d.kind.y,d.size.z,i32(d.a.w)==16));
  let t=u32(d.kind.x);
  var pos=a.xyz;
  var dims=d.size;
  let face=product(axisAngle(vec3f(0,0,1),-a.w),vec4f(0,.70710678,0,.70710678));
  var pick=product(face,product(axisAngle(vec3f(1,0,0),d.turn.x),
    product(axisAngle(vec3f(0,1,0),d.turn.y),axisAngle(vec3f(0,0,1),d.turn.z))));
  if(t>=1u&&t<=3u){
    let b=point(d.b,d.kind.z);
    pos=.5*(a.xyz+b.xyz);
    let axis=b.xyz-a.xyz;
    dims=vec4f(d.kind.y,.5*length(axis),d.kind.z,0.);
    pick=alongY(axis);
  }
  if(t==5u){dims=vec4f(d.kind.yz,0.,0.);}
  // Coat and suit are loose outer layers. Local volume and motion are
  // coupled to the tissue columns. Rigid fittings retain authored sizes.
  let joint=abs(i32(d.a.w));
  let s=pose[select(0u,1u,d.a.w<0.&&arrayLength(&pose)>1u)];
  if(joint==16){pick=product(pick,axisAngle(vec3f(0,1,0),-s.cloth.cape.y));}
  if(joint==8&&t==2u){
    // Keep local +X forward, +Y down the skirt and +Z towards the left.
    // Opposing thighs bias their own halves of the hem, never the waist.
    let axis=pos-a.xyz;
    pick=product(axisAngle(vec3f(0,0,1),atan2(axis.x,-axis.y)),vec4f(1,0,0,0));
    dims.w=clamp((s.cloth.hem.x-s.cloth.hem.y)/.31,-.48,.48);
    // Ease over the thigh envelope including the extra radius needed
    // where a bent leg crosses a shearing panel.
    let ease=.016*abs(dims.w)+.011*max(0.,fit[8]-1.);
    dims.x+=max(0.,.012*(fit[11]-1.))+.5*ease;
    dims.z+=ease;
  }
  if(d.paint.w>=1.&&d.paint.w<=3.){
    if(t==0u&&joint==7){dims.z+=.014*(fit[14]-1.);}
    if(t==0u&&joint==6){dims.z+=.015*(fit[12]-1.);}
    if(t==0u&&joint==41){let g=1.+.12*(fit[9]-1.);dims.x*=g;dims.z*=g;}
    if(t==1u&&joint==6){dims.x+=.018*(fit[11]-1.);pos+=s.upperTissue[1].outer.displacement.xyz;}
    if(t==1u&&joint==32){dims.x+=.011*(fit[8]-1.);pos+=s.thighTissue.outer.displacement.xyz*.55;}
    if(t==1u&&joint==37&&abs(i32(d.b.w))==38){
      dims.x+=.011*(fit[10]-1.);pos+=s.upperTissue[0].outer.displacement.xyz*.55;
    }
  }
  return Record(vec4f(pos,d.kind.x),pick,dims,d.paint);
}
@compute @workgroup_size(32)
fn fitOutfit(@builtin(global_invocation_id) gid:vec3u){
  let j=gid.x;
  if(j>=u32(parts[0].a.w)){return;}
  let header=parts[j].a;
  var lo=vec3f(1e9);var hi=-lo;
  let start=u32(header.x);let end=start+u32(header.y);
  for(var i=start;i<end;i++){
    let r=piece(parts[i]);shaped[i]=r;
    let t=u32(r.center.w);let u=r.sigma.xyz;
    var size=u;
    if(t>=1u&&t<=3u){size=vec3f(max(u.x,u.z))+vec3f(0,u.y,0);}
    if(t==2u){size.x+=abs(r.sigma.w)*u.z+.01;}
    if(t==5u){size=vec3f(u.x+u.y,u.y,u.x+u.y);}
    let box=abs(turnPoint(r.rotation,vec3f(size.x,0,0)))+
      abs(turnPoint(r.rotation,vec3f(0,size.y,0)))+
      abs(turnPoint(r.rotation,vec3f(0,0,size.z)));
    lo=min(lo,r.center.xyz-box);hi=max(hi,r.center.xyz+box);
  }
  shaped[j]=Record(vec4f((lo+hi)*.5,header.x),vec4f(0),vec4f((hi-lo)*.5+.003+header.z*.5,header.y),vec4f(header.z,0,0,0));
}`

// Input from packField is baked with the page, so the Three-based crowd
// authoring tools never have to load on a phone. Swap the static buffer on
// selection. The simulation and the renderer share the same pose buffers.
export async function fieldBinder(device){
  const module=device.createShaderModule({label:'Heath · dress',code:placement})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'fitOutfit'}})
  const entries=Object.values(__HEATH_OUTFITS__)
  const capacity=Math.max(...entries.map(a=>a.length))
  const source=device.createBuffer({size:capacity*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  const records=device.createBuffer({size:capacity/24*64,usage:GPUBufferUsage.STORAGE})
  let name,count,group
  return {records,
    use(key){
      if(key===name)return
      const data=new Float32Array(__HEATH_OUTFITS__[key])
      count=data[3];name=key
      device.queue.writeBuffer(source,0,data)
    },
    connect(world){
      group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[world.bodies,source,records,world.commands].map((buffer,binding)=>({binding,resource:{buffer}}))})
    },
    encode(encoder){
      const pass=encoder.beginComputePass()
      pass.setPipeline(pipeline);pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(Math.ceil(count/32));pass.end()
      return count
    }
  }
}


// A tight billboard per SDF union. Evaluate only its own primitive range,
// preserving the source blend widths and the nearest material. Write true
// hit depth so the ball, other parts and the mesh floor occlude one another.
export const outfitCode=/* wgsl */`
struct Panel {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec3f,
  @location(1) @interpolate(flat) id:u32,
}
@vertex fn panel(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Panel{
  let g=records[j];let v=view();
  let h=transpose(mat3x3f(abs(v[0]),abs(v[1]),abs(v[2])))*g.sigma.xyz;
  let u=quad[i]*h.xy;
  return Panel(proj(g.center.xyz)+vec4f(u*lens.scale,0,0),vec3f(u,h.z),j);
}
fn shapeDistance(r:Record,p:vec3f)->f32{
  let u=local(r.rotation,p-r.center.xyz);
  let size=r.sigma.xyz;
  let kind=u32(r.center.w);
  if(kind==0u){
    let k=length(u/size);
    return k*(k-1.)/max(.00001,length(u/(size*size)));
  }
  if(kind==4u){
    let d=abs(u)-size+vec3f(r.sigma.w);
    return length(max(d,vec3f(0)))+min(max(d.x,max(d.y,d.z)),0.)-r.sigma.w;
  }
  var d=vec2f(length(u.xz),u.y);
  if(kind==2u){
    let fall=clamp(.5+.5*u.y/size.y,0.,1.);
    let across=vec2f(u.x+r.sigma.w*fall*u.z,u.z);
    // Shallow flutes running from the fitted waist to the free edge.
    let fold=cos(12.*atan2(across.y,across.x)+2.*r.sigma.w*fall);
    d.x=length(across)-.005*fall*fall*fold;
  }
  if(kind==5u){return length(d-vec2f(size.x,0))-size.y;}
  let ba=vec2f(size.z-size.x,2.*size.y);
  let uv=d+vec2f(0.,size.y);
  if(kind==1u){
    // Taper with spherical ends (the envelope of a sliding ball).
    let slope=clamp(ba.x/max(ba.y,.00001),-.99999,.99999);
    let y=clamp(uv.y+uv.x*slope*inverseSqrt(1.-slope*slope),0.,ba.y);
    return length(uv-vec2f(0.,y))-size.x-y*slope;
  }
  // Capped cones include cylinders as the equal-radius case.
  let cap=vec2f(max(0.,d.x-select(size.x,size.z,u.y>0.)),abs(d.y)-size.y);
  let corner=vec2f(size.z,size.y);
  let edge=d-corner+ba*clamp(dot(corner-d,ba)/max(dot(ba,ba),1e-9),0.,1.);
  let signD=select(1.,-1.,edge.x<0.&&cap.y<0.);
  // Conservative step for the sheared coat.
  return signD*sqrt(min(dot(cap,cap),dot(edge,edge)))*select(1.,.58,kind==2u);
}
fn partAt(g:Record,x:vec3f)->vec2f{
  let start=u32(g.center.w);let end=start+u32(g.sigma.w);
  let k=g.paint.x;
  var m=1e6;var id=start;
  for(var j=start;j<end;j++){
    let d=shapeDistance(records[j],x);
    if(d<m){id=j;}
    let s=max(k-abs(d-m),0.);
    m=min(m,d)-.25*s*s/max(.00001,k);
  }
  return vec2f(m,f32(id));
}
fn surfacePaint(r:Record,n:vec3f,p:vec3f)->vec3f{
  let f=u32(r.paint.w);
  let base=shade(n,r.paint.rgb,.94);
  if(f==8u){return min(vec3f(1.),sqrt(r.paint.rgb)*1.45);}
  let v=reflect(vec3f(0,0,-1),n);
  let sky=mix(vec3f(.032,.071,.073),vec3f(.59,.765,.8),smoothstep(-.12,.72,v.y));
  let bar=exp(-65.*abs(v.y-.22))*smoothstep(.05,.35,abs(v.x));
  let key=pow(max(0.,dot(v,normalize(vec3f(-.61,.69,.46)))),70.);
  let rim=pow(1.-clamp(n.z,0.,1.),3.);
  if(f==7u){
    return .31*base+sky*vec3f(.55,.73,.84)+vec3f(1.,.86,.55)*(.7*key+.56*bar)+rim*.38;
  }
  if((f>=4u&&f<=6u)||f==9u||f==10u){
    return .84*base+sky*.19+(.36*key+.27*bar+.19*rim)*vec3f(1.,.96,.86);
  }
  let localP=local(r.rotation,p-r.center.xyz);
  if(u32(r.center.w)==2u){
    let edge=r.sigma.y-localP.y;
    let seam=1.-smoothstep(.001,.005,abs(edge-.018));
    return base*(1.-.19*seam)+.045*rim;
  }
  if(f==2u||f==3u){
    let seam=abs(fract(localP.y*12.)-.5);
    return base*(.87+.13*smoothstep(.01,.065,seam))+.15*rim;
  }
  return base+.065*rim;
}
@fragment fn suit(f:Panel)->Shade{
  let g=records[f.id];
  let v=view();
  let base=g.center.xyz+v*vec3f(f.uv.xy,0.);
  var t=f.uv.z;
  for(var j=0u;j<54u;j++){
    let p=base+v[2]*t;
    let hit=partAt(g,p);
    if(hit.x<.00055){
      let e=vec2f(.0008,-.0008);
      let n=normalize(e.xyy*partAt(g,p+e.xyy).x+e.yyx*partAt(g,p+e.yyx).x+
        e.yxy*partAt(g,p+e.yxy).x+e.xxx*partAt(g,p+e.xxx).x);
      let colour=surfacePaint(records[u32(hit.y)],transpose(v)*n,p);
      return Shade(vec4f(colour,1),f.pos.z-.08*t);
    }
    t-=.91*hit.x;
    if(t< -f.uv.z){break;}
  }
  discard;return Shade();
}
`
