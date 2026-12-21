// Length feedback is a controller on top of VBD. A signed error alters
// the contractile strain command. No vertex or velocity is written here.
export function lengthControl(device,solver,tip){
  return controller(device,solver,tip,false)
}

// Read the rotational state directly from GPU storage. Control can
// only write a requested shortening, never an angle or angular speed.
export function angleControl(device,solver){
  return controller(device,solver,0,true)
}

// Output xy are independent muscle shortening commands. z stores the
// integral, w the low-pass filtered *measured* torque from the capsule.
export function pairControl(device,solver){
  return controller(device,solver,0,true,true)
}
const pairSense=/* wgsl */`
  let dt=drive.w;
  let contact=mix(signal.w,x[6].w,1.-exp(-dt/.04));
  let error=drive.y-x[0].x;
  let relief=select(0.,clamp(contact,-.8,.8),drive.z>1.);
  // Unload the obstructed direction, including the stored integral.
  let I=clamp(signal.z+dt*(.54*error+1.35*relief),-.32,.32);
  let effort=I+.15*error-.017*x[0].y+.33*relief;
  var request=vec2f(max(drive.x,0.),max(-drive.x,0.));
  if(drive.z>0.){request=clamp(.035+vec2f(effort,-effort),vec2f(.035),vec2f(.36));}
  signal=vec4f(mix(signal.xy,request,1.-exp(-dt/.047)),select(0.,I,drive.z>0.),contact);
`

async function controller(device,solver,tip,hinge,pair=false){
  const U=GPUBufferUsage
  const sensor=device.createBuffer({size:16,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
  const control=device.createBuffer({size:16,usage:U.UNIFORM|U.COPY_DST})
  const module=device.createShaderModule({code:/* wgsl */`
@group(0) @binding(0) var<storage,read> x:array<vec4f>;
@group(0) @binding(1) var<storage,read_write> signal:vec4f;
@group(0) @binding(2) var<uniform> drive:vec4f;
@compute @workgroup_size(1)
fn sense(){
  ${pair?pairSense:hinge?`
  let d=x[0].x;
  let e=drive.y-d;
  let rate=x[0].y;
  let integral=clamp(signal.w+drive.w*.52*e,0.,.36);
  let effort=clamp(integral+.14*e-.016*rate,0.,.36);`:`
  let d=distance(x[0].xyz,x[${tip}].xyz);
  // Direct mode observes the stress test after its final solve.
  if(drive.z<0.){signal=vec4f(drive.x,d,0.,drive.x);return;}
  let v=(d-signal.y)/drive.w;
  let e=d-drive.y;
  // Bounded proportional and integral effort with a leaky velocity estimate.
  let rate=mix(signal.z,v,.16);
  let integral=clamp(signal.w+drive.w*17.*e,0.,.36);
  let effort=clamp(integral+2.4*e+.054*rate,0.,.36);`}
  ${pair?'':`
  let request=select(drive.x,effort,drive.z>0.);
  let activation=mix(signal.x,request,1.-exp(-drive.w/.047));
  signal=vec4f(activation,d,rate,select(activation,integral,drive.z>0.));`}
}`})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  if(errors.length)throw Error(errors.map(e=>e.message).join('\n'))
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'sense'}})
  const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[hinge?solver.hinge:solver.positions,sensor,control].map(
    (buffer,binding)=>({binding,resource:{buffer}}))})
  function reset(){device.queue.writeBuffer(sensor,0,new Float32Array([0,pair?0:.286,0,0]))}
  function observe(encoder){
    const pass=encoder.beginComputePass()
    pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.dispatchWorkgroups(1);pass.end()
  }
  reset()
  return {
    sensor,reset,
    // An agent may supply one scalar setpoint from GPU storage.
    encodeTarget(encoder,source,offset=0){
      encoder.copyBufferToBuffer(source,offset,control,4,4)
    },
    measureDirect(encoder,strain){
      device.queue.writeBuffer(control,0,new Float32Array([strain,0,-1,solver.dt]))
      observe(encoder)
    },
    target(strain,length,feedback){
      device.queue.writeBuffer(control,0,new Float32Array([strain,length,+feedback,solver.dt]))
    },
    encode(encoder,steps){
      for(let i=0;i<steps;i++){
        observe(encoder)
        solver.encode(encoder,1,sensor)
      }
    },
    destroy(){sensor.destroy();control.destroy()}
  }
}
