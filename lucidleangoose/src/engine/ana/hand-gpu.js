// The render surface has no independent mass budget. Derive millimetre
// offsets from the same tick as the muscles, impulses and palm velocities.
// 48 channels per side, then both hypothenar offsets, then two SI spring states.
import table from './hand-table.json' with { type: 'json' }

export const digitBase = 15000
export const reliefBase = 1472
export const hypothenarBase = 96
export const reliefCount = hypothenarBase + 2
// Estimated radius from the fitted peak tension at ~0.30 N/mm² specific tension.
// This describes the reference mesh. The vertex fit applies the body scale.
export const hypothenarRadius = Math.sqrt(table.pulls[34][1] / (.30 * Math.PI))
export const handMotionWGSL = /* wgsl */ `
const digitBase=${digitBase}u;
const reliefBase=${reliefBase}u;
const archLinks=array<u32,4>(${table.sides.flatMap(s=>s.arch.map(a=>a.link+'u')).join(',')});
const digitLinks=array<u32,32>(${table.sides.flatMap(s=>s.links.map(([b])=>b+'u')).join(',')});
const digitJoints=array<u32,46>(${table.sides.flatMap(s=>s.joints.map(([j])=>j+'u')).join(',')});

fn relaxSurface(index:u32,goal:f32,tau:f32,step:f32){
 let old=p(index);
 let blend=select(1.-exp(-step/tau),1.,p(3)<=1.);
 save(index,mix(old,goal,blend));
}
fn handEffort(t:u32)->f32{
 let peak=m(tendonBase+48*t+2);
 return clamp(report[id*4096+muscleReport+3*(72+t)]/max(peak,.0001),0.,1.);
}
fn handMotion(side:u32){
 let offset=reliefBase+48*side;
 let signZ=select(1.,-1.,side==1);
 let step=dt*m(2);
 let first=${table.pulls.length}u*side;
 var effort=0.;
 for(var finger=0u;finger<4;finger++){
   let j=23*side+3+4*finger;
   let flex=smoothstep(-8.,82.,degrees(angle(digitJoints[j])));
   let curl=smoothstep(0.,95.,degrees(angle(digitJoints[j+2])));
   let t=first+5*finger;
   let ext=handEffort(t+2);
   relaxSurface(offset+finger,.55+1.65*flex,.024,step);
   relaxSurface(offset+4+finger,.22+.85*curl,.021,step);
   relaxSurface(offset+8+finger,.14+1.05*sqrt(ext),.041,step);
   effort+=.25*max(ext,max(handEffort(t),handEffort(t+1)));
 }
 let thumb=max(max(handEffort(first+21),handEffort(first+22)),
               max(handEffort(first+23),handEffort(first+24)));
 relaxSurface(offset+44,1.65*sqrt(thumb),.052,step);

 // Approximate a constant-volume muscle belly. The same normalized
 // fibre length drives the force curve. Do not infer a contraction from
 // the gesture, activation or a force when the muscle is isometric.
 let odm=72u+first+34u;
 let ratio=report[id*4096+muscleReport+1+3*odm];
 let radial=${hypothenarRadius}*(inverseSqrt(clamp(ratio,.6,1.5))-1.);
 relaxSurface(reliefBase+${hypothenarBase}u+side,radial,.036,step);

 // Resolve the normal on each participating link separately, including
 // internal finger-on-finger contact. Ignore shear for pad compression.
 var pressure:array<vec2f,16>;
 for(var n=0u;n<work[id].count;n++){
   let c=contact(n);
   let force=work[id].lambda[n].x*m(1)/dt;
   for(var k=0u;k<16;k++){
     var linkId=digitLinks[16*side+k];
     // The mobile metacarpals feed the common palm pressure channel.
     // Classify the normal in the actual contacting bone's frame.
     if(k==15){
       for(var j=0u;j<2;j++){
         let ray=archLinks[2*side+j];
         if(c.a==ray || c.b==ray){linkId=ray;}
       }
     }
     if(c.a!=linkId && c.b!=linkId){continue;}
     let z=signZ*dot(parts[linkId].r[2],c.n)*select(-1.,1.,c.a==linkId);
     if(z>=.3){pressure[k].x+=force;}
     if(z<=-.3){pressure[k].y+=force;}
   }
 }
 for(var k=0u;k<16;k++){
   let pad=pressure[k].x;let back=pressure[k].y;
   let depth=select(1.35,3.,k==15);
   let padMM=max(depth,abs(m(digitBase+3+digitLinks[16*side+k])));
   let halfLoad=m(digitBase+2);
   relaxSurface(offset+12+k,-padMM*pad/(pad+halfLoad),select(.045,.016,pad>0.),step);
   relaxSurface(offset+28+k,-m(digitBase+1)*back/(back+2.*halfLoad),select(.032,.014,back>0.),step);
 }

 // Track the actual palm COM in world space, including angular motion.
 // Use the corrected mass ledger, so grouped submissions and irregular
 // redraws give the same inertial response. Project to the bind frame once.
 let palm=digitLinks[16*side+15];
 let d=rows+24*palm+4;
 let v=vec3f(ledger[d],ledger[d+1],ledger[d+2]);
 let h=reliefBase+${reliefCount}u+9*side;
 var disp=vec3f(0.);var rate=vec3f(0.);
 if(p(3)>1.){
   let accelPalm=clamp((v-pv(h))/step,vec3f(-45.),vec3f(45.));
   let omega=67.+43.*effort+18.*thumb;
   disp=pv(h+3);rate=pv(h+6);
   rate-=step*(.65*accelPalm+omega*omega*disp+.86*omega*rate);
   disp+=step*rate;
 }
 save3(h,v);save3(h+3,disp);save3(h+6,rate);
 let mm=1000.*disp*inverseSqrt(1.+dot(disp,disp)/.000009);
 save3(offset+45,(transpose(parts[palm].r)*mm)*vec3f(1.,1.,signZ));
}
`

// Immutable fit data is uploaded only when body dimensions change. Write
// just XYZ and normal into the existing shared vertex buffer. No per-frame
// readback, re-skinning on the host, or accumulation on the previous frame.
export async function handSurface(device, body, copyHands, volume) {
  const U=GPUBufferUsage
  const module=device.createShaderModule({label:'Ana · hand surface',code: /* wgsl */ `
@group(0) @binding(0) var<storage,read> fit:array<f32>;
@group(0) @binding(1) var<storage,read> basis:array<f32>;
@group(0) @binding(2) var<storage,read> relief:array<f32>;
@group(0) @binding(3) var<storage,read_write> mesh:array<f32>;
@compute @workgroup_size(64)
fn deform(@builtin(global_invocation_id) id:vec3u){
 let i=id.x*10;
 if(i>=arrayLength(&fit)){return;}
 let at=u32(fit[i]);let end=u32(fit[i+2]);
 var delta=vec4f(0.);
 for(var k=u32(fit[i+1]);k<end;k+=5){
   let weight=vec4f(basis[k+1],basis[k+2],basis[k+3],basis[k+4]);
   delta+=relief[u32(basis[k])]*weight;
 }
 let n=vec3f(fit[i+7],fit[i+8],fit[i+9]);
 let shift=n*(delta.x*fit[i+3]);
 let normal=normalize((1.+dot(n,delta.yzw))*n-delta.yzw);
 for(var j=0u;j<3;j++){
   mesh[at+j]=fit[i+4+j]+shift[j];
   mesh[at+3+j]=normal[j];
 }
}
`})
  const pipeline=await device.createComputePipelineAsync({
    layout:'auto',compute:{module,entryPoint:'deform'},label:'Ana · hand surface'
  })
  const channels=device.createBuffer({label:'Ana · hand relief',size:4*reliefCount,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC})
  const upload=(label,data)=>{
    const buffer=device.createBuffer({label,size:data.byteLength,usage:U.STORAGE|U.COPY_DST})
    device.queue.writeBuffer(buffer,0,data)
    return buffer
  }
  let points, weights, group, count
  return {
    bind({points:vertices,weights:basis},base){
      points?.destroy()
      weights?.destroy()
      count=vertices.length
      if(!count) throw Error('No hand surface vertices')
      const fit=new Float32Array(count*10)
      vertices.forEach(({at,first,end,scale},i)=>{
        fit.set([at,first,end,scale],10*i)
        fit.set(base.subarray(at,at+6),10*i+4)
      })
      volume?.bind({points:vertices},base)
      points=upload('Ana · hand rest vertices',fit)
      weights=upload('Ana · hand response gradients',basis)
      group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),
        entries:[points,weights,channels,body].map((buffer,binding)=>({binding,resource:{buffer}}))})
    },
    update(uniform,handOffset,calm){
      const cmd=device.createCommandEncoder()
      copyHands(cmd,channels)
      if(volume){
        // The active volume replaces both coarse thenar/hypothenar hills.
        // Leave contact, knuckle, long tendon and inertial loads intact.
        for(const side of [0,1])cmd.clearBuffer(channels,4*(48*side+44),4)
        cmd.clearBuffer(channels,4*hypothenarBase,8)
        volume.recruit(cmd)
      }
      for(const side of [0,1]){
        const base=4*48*side
        if(calm) cmd.clearBuffer(channels,base+4*45,12)
        cmd.copyBufferToBuffer(channels,base,uniform,4*(handOffset+12*side),4*12)
      }
      const pass=cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0,group)
      pass.dispatchWorkgroups(Math.ceil(count/64))
      volume?.solve(pass)
      pass.end()
      device.queue.submit([cmd.finish()])
    },
    close(){
      points?.destroy()
      weights?.destroy()
      volume?.close()
      channels.destroy()
    },
  }
}
