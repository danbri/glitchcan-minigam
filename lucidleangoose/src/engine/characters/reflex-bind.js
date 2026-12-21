// Shared four-texel Gaussian layout (engine/gpu-splats.js). A local sphere
// SDF at 2 sigma and the full Gaussian can consume the same animated buffer.
import {stanceLayout,stateFloats,sole,soleDrop} from './reflex-balance.js'

export const fieldLayout=/* wgsl */`
struct Record { center:vec4f, rotation:vec4f, sigma:vec4f, paint:vec4f }
`

// Bind an authored model to any island in a batch. +z is lateral.
// Local shape rows are [frame, anterior, up, lateral, rx, ry, rz, angle,
// linear red, green, blue, opacity]. The first three frames are the foot,
// shank and trunk. Frames 3–8 follow the six paths, 9 and 10 the thigh and patella.
// Frames 11–12 bind lateral hip paths, 13–14 the upper arm and forearm.
export function stanceModel(forefoot=false){
  const rows=[]
  const enamel=[.72,.62,.43],bone=[.84,.81,.68],dark=[.045,.083,.086],joint=[.12,.22,.22]
  function part(frame,x,y,z,rx,ry,rz,a=0,paint=enamel){
    rows.push(frame,x,y,z,rx,ry,rz,a,...paint,1)
  }
  // Axial skeleton and a cutaway rib cage. The arms use trunk-local coordinates.
  part(2,-.026,.008,0,.107,.102,.155,0,joint)
  part(2,-.055,.307,0,.034,.29,.033,-.045,bone)
  part(2,-.006,.403,0,.108,.177,.158,-.08,dark)
  part(2,.006,.575,0,.056,.106,.056,.24,joint)
  part(2,.022,.686,0,.098,.11,.085,.02)
  part(2,.066,.642,0,.068,.077,.072,.12)
  part(2,.116,.664,0,.026,.033,.032,-.27,bone)
  part(2,.105,.684,0,.025,.011,.064,0,dark)
  part(2,.109,.616,0,.022,.006,.033,.09,joint)
  part(2,-.012,.693,0,.074,.089,.086,.19,joint)
  for(const sign of [-1,1]){
    const z=.0772*sign
    for(let j=0;j<6;j++){
      const radius=Math.sqrt(1-((j-2.8)/4.7)**2)
      part(2,.002,.292+.043*j,.068*sign,.118*radius,.015,.113*radius,.18,bone)
    }
    part(2,.032,.669,.078*sign,.023,.029,.012,-.09,joint)
    part(13,0,.526,.179*sign,.069,.074,.063,.05)
    part(13,-.03,.39,.211*sign,.046,.151,.046,.16,joint)
    part(13,-.052,.252,.221*sign,.039,.042,.038,0,bone)
    part(14,-.006,.137,.218*sign,.039,.141,.038,-.345)
    part(14,.051,-.059,.217*sign,.029,.095,.04,-.16,joint)
    part(9,.008,.226,.086*sign,.042,.224,.042,-.053,bone)
    part(9,.005,.015,z,.041,.041,.044,0,joint)
    part(10,.003,.020,z*.89,.011,.021,.021,.09)
    part(1,.011,.233,z,.025,.216,.031,.025,bone)
    part(1,-.007,.228,z+.03*sign,.013,.206,.012,.05)
    // Proximal tibial flare, tibial tuberosity and head of the
    // fibula. The narrow shafts alone missed the two insertions.
    part(1,0,.404,z+.006*sign,.036,.032,.041,0,bone)
    part(1,.026,.378,z+.009*sign,.021,.038,.019,0,bone)
    part(1,-.018,.392,z+.032*sign,.017,.025,.016,0,bone)
    part(1,0,0,z,.042,.043,.043,0,joint)
    part(0,sole[0],.04-soleDrop,z,.041,.04,.045)
    if(forefoot){
      part(0,.036,-.034,z,.084,.026,.044,.22,joint)
      part(0,.100,.022-soleDrop,z,.035,.022,.044,0,bone)
    }else part(0,.055,-.037,z,.103,.031,.044,.19,joint)
    part(0,sole[1],.021-soleDrop,z,.039,.021,.044)
    for(let j=0;j<2;j++)part(11+j,0,0,z,.024,.07,.016,0,[.58,.092,.044])
    // Offset along each path is a fraction of the current length.
    for(let i=0;i<6;i++){
      const r=[.042,.022,.069,.038,.041,.025][i]
      for(let k=0;k<16;k++)part(3+i,0,(k+.5)/16,z,.004,.5/16,.004,0,bone)
      part(3+i,0,[.68,.59,.61,.5,.62,.59][i],z,r,[.375,.388,.46,.425,.35,.34][i],r*1.06,0,[.58,.092,.044])
    }
  }
  return new Float32Array(rows)
}

const code=paired=>stanceLayout+fieldLayout+/* wgsl */`
// Evaluate the very same sagittal route in the shank frame as AVBD.
// The first sample rides the solved foot and the last rides the shin.
// Blend only the pin residual and roll near the ankle. This projection
// adds no torsional leverage to the sagittal actuator.
fn ankleSample(s:Body,path:Route,u:f32)->vec3f{
  let local=pathPoint(path,u);
  let z=s.locomotion.x*pathDepth(path,u);
  let atFoot=s.ankle.xy+rot(s.angle.y,local);
  let atShin=s.knee.zw+rot(s.angle.y,local-KNEE);
  let t=smoothstep(0.,min(.1,path.span),u*path.len);
  return spatialPoint(s,vec3f(mix(atFoot,atShin,t),z),t,0.);
}
struct Part { at:vec4f, axes:vec4f, paint:vec4f }
@group(0) @binding(0) var<storage,read> bodies:array<Body>;
@group(0) @binding(1) var<storage,read> model:array<Part>;
@group(0) @binding(2) var<storage,read_write> outputRows:array<Record>;
@compute @workgroup_size(64)
fn bind(@builtin(global_invocation_id) gid:vec3u){
  let n=arrayLength(&model);let i=gid.x;
  if(i>=arrayLength(&outputRows)){return;}
  let shape=model[i%n];
  let body=${paired?'select(0u,1u,shape.at.w<0.)':'i/n'};
  let frame=u32(shape.at.x);
  let q=segmentAngle(bodies[body]);
  let ankle=bodies[body].ankle.xy;
  let hip=bodies[body].posture.xy;
  let isTrunk=frame==2u||frame>=13u;
  var c=select(ankle,hip,isTrunk);
  var a=select(q[min(frame,1u)],q.w,isTrunk);
  if(frame==9u){a=q.z;c=bodies[body].knee.zw;}
  if(frame==10u){
    var patella=bodies[body].patella;
    if(bodies[body].locomotion.w<0.){
      let cap=capFrame(route(4u,q.y,q.z));
      patella=vec4f(bodies[body].knee.zw+cap.xy,cap.zw);
    }
    a=atan2(patella.z,patella.w);c=patella.xy;
  }
  var shift=shape.at.yz;
  var r=shape.axes.xyz;
  var paint=shape.paint;
  var z=shape.at.w;
  if(frame==11u||frame==12u){
    let j=frame-11u+select(0u,2u,z<0.);
    let distal=hipAttachment(bodies[body],j,false);
    let proximal=hipAttachment(bodies[body],j,true);
    let axis=normalize(proximal-distal);
    let rotation=normalize(vec4f(axis.z,0.,-axis.x,1.+axis.y));
    // AVBD publishes normalized antagonist tension. Keep the full
    // scale, including high loads that the older highlight clipped.
    let gain=select(3.,1.,bodies[body].locomotion.w<0.);
    let colour=mix(paint.xyz,vec3f(1.,.71,.105),clamp(gain*bodies[body].side.activation[j],0.,1.));
    outputRows[i]=Record(vec4f((distal+proximal)*.5,1),rotation,
      vec4f(r.x*.5,distance(distal,proximal)*.25,r.z*.5,0),vec4f(colour,1));
    return;
  }
  let stance=bodies[body].locomotion.w<0.;
  let rise=bodies[body].locomotion.z;
  if(stance&&frame==2u){shift.y+=rise*smoothstep(.0,.526,shift.y);}
  var shapeAngle=a+shape.axes.w;
  if(frame==2u&&stance&&shift.y>.58+rise){
    let neck=vec2f(0.,.552+rise);
    let nod=bodies[body].spine.w;
    shift=neck+rot(nod,shift-neck);
    shapeAngle+=nod;
  }
  if(frame==0u&&bodies[body].locomotion.w< -3.5&&shift.x>=MTP.x){
    let extension=bodies[body].tension.x;
    shift=toePoint(shift,extension);
    shapeAngle-=extension;
  }
  ${paired?`if(frame>=13u){
    // The two hinges are the authored joint centres, in the trunk frame.
    var shoulder=vec2f(0.,.526);var elbow=vec2f(-.052,.252);
    if(stance){
      let reach=bodies[body].locomotion.y;
      let sh=vec2f(-.009,.466+rise);
      let el=sh+vec2f(-.012,-.291*reach);
      if(frame==14u){shift=el+reach*(shift-elbow);}
      else{
        let along=(shoulder.y-shift.y)/.274;
        shift+=mix(sh-shoulder,el-elbow,along);
      }
      r.y*=reach;
      shoulder=sh;elbow=el;
    }
    let arms=bodies[body].arms;
    if(frame==14u){
      shift=elbow+rot(arms.y,shift-elbow);
      shapeAngle+=arms.y;
    }
    shift=shoulder+rot(arms.x,shift-shoulder);
    shapeAngle+=arms.x;
  }`:''}
  // Match the solver's half-angle polynomial even on GPUs with
  // relaxed native trigonometry. rot uses clockwise angles.
  var orientation=vec4f(0,0,rot(.5*shapeAngle,vec2f(1.,0.)).yx);
  if(frame>=3u&&frame<=8u){
    let j=frame-3u;let pair=jointPair(j,q);
    let routed=j<2u&&bodies[body].locomotion.w< -4.5;
    let angles=select(pair,vec2f(pair.x-pair.y,0.),routed);
    let path=route(j,angles.x,angles.y);
    let rest=restLength(j);
    let start=max(0.,shift.y-r.y);let finish=min(1.,shift.y+r.y);
    let p=vec3f(pathPoint(path,start),sign(z)*pathDepth(path,start));
    let t=vec3f(pathPoint(path,finish),sign(z)*pathDepth(path,finish));
    // Transform both ends before fitting the path. Adjacent pieces
    // then share the same endpoint, even across a rolling joint.
    let s=bodies[body];
    let pivot=vec3f(jointOrigin(j,s),0.);
    let h=pivot+p;
    let k=pivot+t;
    var nearPoint=boundPoint(s,h,smoothstep(-.035,.07,h.y-ankle.y),smoothstep(-.15,.12,h.y-hip.y));
    var farPoint=boundPoint(s,k,smoothstep(-.035,.07,k.y-ankle.y),smoothstep(-.15,.12,k.y-hip.y));
    if(routed){
      nearPoint=ankleSample(s,path,start);
      farPoint=ankleSample(s,path,finish);
    }
    let d=farPoint-nearPoint;
    let dir=select(d,-d,d.y<0.)*inverseSqrt(max(1.e-16,dot(d,d)));
    orientation=normalize(vec4f(dir.z,0.,-dir.x,1.+dir.y));
    let stretch=sqrt(rest/path.len);
    // Overlap the tapered caps of tendon pieces. Meeting at the tips
    // alone left a visible chain of beads under magnification.
    let halfLength=.5*length(d)*select(1.32,1.,shape.axes.x>.01);
    r=vec3f(r.x*stretch,halfLength,r.z*stretch);
    if(shape.axes.x>.01){
      let activity=muscleActivity(s,j);
      let gain=select(2.4,1.,stance);
      paint=vec4f(mix(paint.xyz,vec3f(1.,.71,.105),clamp(gain*activity,0.,1.)),1.);
    }
    outputRows[i]=Record(vec4f((nearPoint+farPoint)*.5,1),orientation,vec4f(r*.5,0),paint);
    return;
  }
  // In 3D the shank turns about the solved knee, whose Y already
  // includes roll. Pitch the offset before rolling it exactly once.
  if(frame==1u&&bodies[body].locomotion.w< -1.5){
    c=bodies[body].knee.zw;
    shift-=KNEE;
  }
  c+=rot(a,shift);
  let leg=select(1.,0.,frame==0u);
  let trunk=select(0.,1.,isTrunk);
  let s=bodies[body];
  var center=boundPoint(s,vec3f(c,z),leg,trunk);
  var turn=.5*select(leg*(1.-trunk)*s.side.roll.x,spatialAngle(s,c.y,leg,trunk),s.locomotion.w< -1.5);
  if(s.locomotion.w< -1.5&&s.supportPoint.y>0.&&frame>=13u){
    let arm=armRoll(s,vec2f(c.y,z),select(0.,1.,frame==14u));
    center=vec3f(c.x,arm.xy);
    turn=.5*arm.z;
  }
  let rollQ=rot(-turn,vec2f(1.,0.));
  let v=vec3f(rollQ.y,0,0);
  orientation=orientation*rollQ.x+vec4f(orientation.w*v+cross(v,orientation.xyz),-dot(v,orientation.xyz));
  outputRows[i]=Record(vec4f(center,1),orientation,vec4f(r*.5,0),paint);
}
`

export async function bindStance(device,bodies,model=stanceModel(),paired=false){
  if(!model.length||model.length%12||!model.every(Number.isFinite))throw RangeError('Invalid model')
  for(let i=0;i<model.length;i+=12){
    if(!Number.isInteger(model[i])||model[i]<0||model[i]>14||Math.min(...model.subarray(i+4,i+7))<=0)throw RangeError('Invalid frame or axes')
  }
  const count=model.length/12*(paired?1:bodies.size/(stateFloats*4))
  const parts=device.createBuffer({size:model.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})
  device.queue.writeBuffer(parts,0,model)
  const records=device.createBuffer({size:count*64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
  const module=device.createShaderModule({code:code(paired)})
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'bind'}})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
    entries:[bodies,parts,records].map((buffer,binding)=>({binding,resource:{buffer}}))})
  function encode(encoder){
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline);pass.setBindGroup(0,group)
    pass.dispatchWorkgroups(Math.ceil(count/64));pass.end()
  }
  return {count,records,encode,destroy(){parts.destroy();records.destroy()}}
}
