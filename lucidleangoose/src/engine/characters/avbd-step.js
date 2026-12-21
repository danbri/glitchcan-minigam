// Nominal pitch stiffness in N m/rad, shared by the actuator and heel feedback.
export const ankleStiffness=960

// A free 3D stance with two rotational DOFs per link. A command
// requests a distance. Only the antagonists in hinge() supply active torque.
// Compile the longer reach separately. A runtime mix in the balance
// controller changes f32 rounding even for the old 0.18 m request.
export const stepCode=(forefoot,loading=false,longStride=false,smoothTransfer=false,heelResponse=false,tendons=false,varied=false,site=null)=>/* wgsl */`
const SHIFT=1.;
const LIFT=2.;
const SWING=3.;
const PLACE=4.;${smoothTransfer?`
// Only lane zero evaluates stepping and its associated balance law.
var<private> lateralTarget:f32;`:''}
// phase, side in stance (+1 right), actual footfalls, knee recruitment
var<workgroup> stepState:vec4f;
// horizontal aim relative to stance shoe, COM reference, arm offset, step length
var<workgroup> stepAim:vec4f;
// A cumulative footfall count includes earlier bouts. A restart from
// two planted shoes has no incoming heel strike to absorb.
${loading?'var<workgroup> landed:bool;':''}
var<workgroup> swingRoom:f32;
var<workgroup> thrust:vec2f;${heelResponse?`
var<workgroup> heelMoment:vec2f;`:''}
var<workgroup> sagittal:vec2f;
fn rollsFoot()->bool{
  return command[base+33u]>0.||command[base+34u]>0.||command[base+35u]>0.;
}
fn hipX()->f32{return q[0].x+leverAt(0u,vec3f(links[1].far,0.)).p.x;}
fn ankleX(i:u32)->f32{return q[i].x+leverAt(i,vec3f(links[i].near,0.)).p.x;}
fn approach(a:f32,b:f32,d:f32)->f32{return a+clamp(b-a,-d,d);}
fn stepping(pressure:vec2f,weight:f32)->f32{
  sagittal=vec2f(0.);
  for(var i=0u;i<11u;i++){sagittal+=links[i].mass*vec2f(q[i].x,rate[i].x);}
  // At the longer reach a sudden stop pitches the body over the
  // leading foot. Finish the current step and take one shorter one.
  // Committing that distance at LIFT also clears the extra-step flag.
  // An optional destination in local metres. Measure the hip rather
  // than commanding the root or pulling a foot onto its target.
  let destination=command[base+36u];
  let stop=command[base+29u]==0.||(destination>0.&&hipX()>=destination);
  let extra=stop&&stepAim.w>.14&&command[base+31u]>0.;
  // Aim for nearly parallel ankle positions when settling. A large
  // stagger leaves the body moving sideways on the next start.
  ${varied&&longStride?`// Sample the person's intent by completed footfalls. It cannot progress
  // while stalled. Commit reach only when the existing support gate opens.
  let surge=command[base+47u]>0.;
  let progress=stepState.z*.26+f32(u32(command[base+44u])%31u)*.137;
  let urgency=smoothstep(-.7,.55,gentle(progress,u32(command[base+44u])+503u));
  let request=command[base+29u]*select(1.,mix(.79,1.,urgency),surge);
  let distance=select(select(request,0.,stop),select(.065,.010,rollsFoot()),extra);`:
  'let distance=select(select(command[base+29u],0.,stop),select(.065,.010,rollsFoot()),extra);'}
  // Finish an airborne placement before honouring a stop request.
  if(distance==0.&&stepState.x==SHIFT){stepState.x=0.;stepState.y=0.;stepState.w=0.;}
  if(stepState.x==0.){
    ${loading?"landed=false;":""}
    stepAim.y=.5*(ankleX(5u)+ankleX(6u));
    if(distance==0.){return 0.;}
    stepState.x=SHIFT;
    // Restart from the loaded forward foot when the shoes are staggered.
    let lead=ankleX(5u)-ankleX(6u);
    stepState.y=select(select(1.,-1.,command[base+2u]<0.),sign(lead),abs(lead)>.035);
  }
  var dir=stepState.y;
  let stance=select(1u,0u,dir>0.);
  let f=6u-stance;
  let s=5u+stance;
  let gap=ankleX(f)-ankleX(s);${tendons&&longStride?`
  // Keep changes in balance, flexion and reach in step. Restore the
  // original rates for the initial lift and the short braking step.
  let pace=select(1.,command[base+42u]${varied?'*variation.x*select(1.,mix(.6,1.,urgency),surge)':''},landed&&stepAim.w>.22);`:''}
  let freeLoad=pressure[1u-stance]/weight;
  let power=pressure[stance]/weight;
  let bottom=11u+(1u-stance)*4u;
  var height=min(min(solePoint(bottom).y,solePoint(bottom+1u).y),
                 min(solePoint(bottom+2u).y,solePoint(bottom+3u).y));
  ${forefoot?`let ball=19u+2u*(1u-stance);
  height=min(height,min(solePoint(ball).y,solePoint(ball+1u).y));`:''}
  ${site?'height-=yardFloor(xyz(f));':''}
  // Allow the calf to shorten further only with clearance under
  // both ends of the sole. Ease off before the ankles pass.
  swingRoom=smoothstep(.008,.04,height)*(1.-smoothstep(-.07,.035,gap));
  let error=dir*(project()-lat[s].x);
  ${tendons&&longStride?`let placing=command[base+43u]>1.&&landed&&stepAim.w>.22;
  let projected=sagittal.x+.32*sagittal.y;
  let rear=projected-ankleX(s);
  // Projected weight behind the leading heel. In double support
  // release the weight shift and retain both contacts. In flight,
  // lower the trailing foot near its present location.
  let falling=placing&&rear< -.055&&gap<0.&&stepState.x<=SWING;
  if(falling){
    if(stepState.x==SHIFT){
      stepState.w=approach(stepState.w,0.,dt*2.6);
      stepAim.y=approach(stepAim.y,ankleX(s)+max(.5*gap,rear+.06),dt*1.2);
      stepAim.z=approach(stepAim.z,0.,dt*1.75);
      return 0.;
    }
    stepState.x=PLACE;
    stepAim.x=clamp(rear-.054,gap-.04,gap+.055);
  }
  `:''}if(stepState.x==SHIFT){
    stepAim.x=gap;
    ${tendons&&longStride?`// The forward capture point can cross the ankle before the
    // lateral projection is centred. If the rear foot has already
    // unloaded, a delayed lift leaves no way to recover forward.
    let capture=sagittal.x+.32*sagittal.y-ankleX(s);
    // 0.32 s approximates sqrt(COM height / g) at one metre.
    // Allow up to 75 mm medially (31 mm beyond the inside
    // edge of the pad) for a recovery step. Still require load.
    let urgent=command[base+43u]>0.&&landed&&stepAim.w>.22&&
      freeLoad<.03&&capture>0.&&error>-.075;
    `:''}if(power>.78&&freeLoad<.16&&${tendons&&longStride?'(error>-.036||urgent)':'error>-.036'}&&abs(stepAim.y-ankleX(s))<.065){
      stepState.x=LIFT;
      stepAim.w=distance;${longStride?`
      // A restart from staggered feet needs room to catch up.
      // Subtract the measured gap from this first reach only.
      if(!landed&&distance>.22&&gap< -.035){stepAim.w=clamp(distance+gap,.18,distance);}`:''}
    }
  }else if(stepState.x==LIFT){
    if(freeLoad<.01&&height>.019){stepState.x=SWING;}
  }else if(stepState.x==SWING){
    ${longStride?`// On longer steps, recruit extension while the free foot is
    // still approaching its target. Predict 40 ms ahead using sensed
    // shoe velocity, only after the ankle has passed its support.
    let longer=stepAim.w>.22&&landed;
    ${tendons?`// Measure the projected mass relative to the moving balance
    // reference. Only change the swing request while the foot is clear.
    let drift=sagittal.x+.32*sagittal.y-stepAim.y;
    let correction=select(0.,drift-clamp(drift,-.045,.075),placing);
    // A large forward reach can leave the pelvis stranded
    // behind the heel. Prefer earlier arrival to extra distance.
    let reach=stepAim.w+clamp(2.*correction,-.30,.012);
    let hurry=smoothstep(0.,.14,correction);
    stepAim.x=approach(stepAim.x,reach,dt*select(1.28,1.8+.85*hurry,longer)*pace);`:`let reach=stepAim.w;
    stepAim.x=approach(stepAim.x,reach,dt*select(1.28,1.8,longer));`}
    let ready=gap>reach-.048&&abs(rate[f].x)<.65;
    let arriving=gap>min(0.,reach-.09)&&gap+.04*rate[f].x>reach-.048;
    if(select(ready,arriving,longer)){stepState.x=PLACE;}`:`stepAim.x=approach(stepAim.x,stepAim.w,dt*1.28);
    if(gap>stepAim.w-.048&&abs(rate[f].x)<.65){stepState.x=PLACE;}`}
  }else if(stepState.x==PLACE&&freeLoad>.08&&stepState.w<.22){
    stepState.x=SHIFT;
    ${tendons&&longStride?'if(placing&&gap< -.025){dir= -dir;}':''}
    stepState.y= -dir;
    stepState.z+=1.;
    ${loading?"landed=true;":""}
    dir= -dir;
  }
  let up=stepState.x==LIFT||stepState.x==SWING;
  stepState.w=approach(stepState.w,select(0.,.49,up),dt*select(2.6,4.2,up)${tendons&&longStride?'*pace':''});
  let bias=select(0.,command[base+31u],stepAim.w>.14);
  var forward=select(.5*bias*stepAim.w,(.65+bias)*stepAim.w,stepState.x>=SWING);
  var increment=select(dt*.55,f32(dt)*.88,bias>0.);
  ${loading?`// Move the balance reference across the supporting ankle without
  // the second acceleration at SWING. In double support stay within
  // reach of the pressure and lateral balance gate for lifting.
  if(bias>0.&&landed){
    let dx=stepAim.y-ankleX(s);
    forward=(.65+bias)*stepAim.w;
    if(stepState.x==SHIFT){forward=min(.054,forward);}
    ${longStride?`let longer=stepAim.w>.22;
    increment=dt*mix(select(1.25,1.4,longer),select(.315,.41,longer),smoothstep(-.045,.04,dx));`:
      'increment=dt*mix(1.25,.315,smoothstep(-.045,.04,dx));'}
  }`:''}
  // Keep constant evaluation of the original short-step increment.
  // A runtime f32 multiply changes the roundoff over many steps.
  stepAim.y=approach(stepAim.y,ankleX(s)+forward,increment${tendons&&longStride?'*pace':''});
  stepAim.z=approach(stepAim.z,clamp(1.2*(ankleX(5u)-ankleX(6u)),-.31,.31),dt*1.75);
  ${smoothTransfer?`lateralTarget=select(WIDTH,.039,stepState.x>=SWING);
  if(landed&&stepAim.w>.22&&(stepState.x==LIFT||stepState.x==SWING)){
    // Transfer smoothly as the trailing shoe clears the floor. Keep
    // the new support target as the feet pass and clearance falls.
    let release=max(smoothstep(.005,.035,height),smoothstep(-.16,-.07,gap));
    lateralTarget=mix(WIDTH,.039,release);
  }
  `:''}return dir;
}
// Coronal control shares the pressure filter and bounded hip and
// ankle antagonists with standing. Aim towards the loaded shoe on
// lift, then shift the pressure outwards to initiate the return.
fn stepBalance(mass:f32){
  cog=centre();
  var pressure=vec2f(0.);
  for(var j=0u;j<8u;j++){pressure[j/4u]-=lambda[11u+j].y;}
  ${forefoot?'for(var j=0u;j<4u;j++){pressure[j/2u]-=lambda[19u+j].y;}':''}
  let weight=mass*${site?.g??9.81};
  ${heelResponse?`// Before warm start changes lambda, read both heel corners on lane zero.
  // A normal pointing up acts behind the ankle. lambda.y stores its negative.
  for(var j=0u;j<2u;j++){
    let h=11u+4u*j;
    let axle=ankleX(5u+j);
    let t0=(solePoint(h).x-axle)*lambda[h].y;
    let t1=(solePoint(h+1u).x-axle)*lambda[h+1u].y;
    heelMoment[j]=max(0.,t0+t1);
  }
  `:''}let intent=stepping(pressure,weight);
  // Recruit the trailing plantarflexors in double support as the
  // leading foot accepts weight. Parallel feet give no push. Release
  // at LIFT so the unsupported toes can clear the ground.
  thrust=vec2f(0.);
  if(stepAim.w>.14&&stepState.x==SHIFT&&intent!=0.){
    let back=select(0u,1u,intent>0.);
    let lead=1u-back;
    let trail=ankleX(5u+back);
    let gap=ankleX(5u+lead)-trail;
    let loadGate=smoothstep(.04,.35,pressure[lead]/weight);
    thrust[back]=command[base+30u]${varied?'*variation.z':''}*loadGate*smoothstep(.06,.15,gap);
  }
  let load=(pressure.x-pressure.y)/max(1.,pressure.x+pressure.y);
  let sense=mix(lambda[0].y,load,.18);
  lambda[0]=vec4f(0.,sense,0.,0.);
  redistribution=vec4f(0.,0.,0.,sense);
  let mid=mix(.5*(lat[5].x+lat[6].x),select(lat[6].x+WIDTH,lat[5].x-WIDTH,intent>0.),abs(intent));
  let z=cog.x-mid;
  let error=intent*${smoothTransfer?'lateralTarget':'select(WIDTH,.039,stepState.x>=SWING)'}-z;
  let lean=z/.77;
  let shift=sign(z)*smoothstep(.034,.09,abs(z))*abs(intent);
  for(var j=0u;j<2u;j++){
    let signZ=1.-2.*f32(j);
    if(stepState.x<=SHIFT){
      let share=.5*(1.+shift*signZ);
      let spread=(1.-share)*abs(shift)*clamp((lat[5].x-lat[6].x-2.*WIDTH)*(-290.),0.,27.);
      let correct=mass*(6.*error-3.3*cog.y);
      let hip=mix(490.*lean+correct,490.*lean,abs(shift))-share*weight*z+spread*shift;
      let urge=select(mass*(6.*error-4.*cog.y),mass*10.*(error-.28*cog.y),intent!=0.);
      moment[j]=vec2f(hip,-230.*lean-urge);
    }else if(signZ!=intent){
      // The projected COM steers the free hip. Keep room between
      // the two soles even when the predicted crossing is small.
      let spread=clamp(.068+signZ*(project()-lat[6u-j].x),.109,.175);
      let reach=lat[6u-j].x+signZ*spread;
      let correct=clamp(1400.*(lat[5u+j].x-reach)+92.*velocity[5u+j].x,-135.,135.);
      moment[j]=vec2f(490.*(lat[1u+j].y-lat[0].y)+correct,-230.*lat[3u+j].y);
    }else{
      let hold=490.*lat[1u+j].y-signZ*.085*weight+38.*velocity[0].y;
      let stabilise=mass*(-24.*error+8.*cog.y);
      moment[j]=vec2f(hold,-230.*lat[3u+j].y+stabilise);
    }
    if(command[base+19u]==0.){moment[j]=vec2f(0.);}
  }
}
// Joint equilibria, not angle constraints. Hip and ankle have
// opposing offsets to shorten the leg while keeping the sole level.
fn stepDrive(i:u32,mass:f32)->f32{
  let k=family(i);
  let signZ=select(-1.,1.,i%2u==1u);
  let swing=signZ!=stepState.y&&stepState.x>=LIFT;
  let arm=signZ*stepAim.z*command[base+32u]${varied?'*variation.y':''};
  if(k==3u){return .135+arm;}
  if(k==4u){return -.38+min(0.,arm)*.34;}
  let leg=(i-1u)%2u;
  let foot=5u+leg;
  let aim=select(ankleX(foot),ankleX(6u-leg)+stepAim.x,swing);
  // On the final short placement, flex the supporting knee further.
  // Otherwise the unloaded shoe can hover until the trunk rolls past it.
  let depth=${loading?'select(.16,.21,stepAim.w<=.065)':'.16'};
  let squat=select(0.,depth,!swing&&stepState.x==PLACE)*smoothstep(.0,.30,.45-stepState.w);
  // The trailing knee yields as the heel rises. Opposite hip and
  // ankle offsets keep this bend out of the sole pitch demand.
  var knee=.145+squat+select(1.25*thrust[leg],stepState.w,swing);
  var pitch=thrust[leg];
  if(swing&&stepAim.w>.14&&rollsFoot()){
    let gap=ankleX(foot)-ankleX(6u-leg);
    // Hand off to the free ankle as the knee recruits. A sudden
    // change in calf demand here can slide a still-loaded toe.
    let trail=1.-smoothstep(-.16,-.02,gap);
    let lifted=smoothstep(.0,.25,stepState.w);
    // A short starting step has no prior loaded push to carry over.
    let push=command[base+30u]*smoothstep(.085,.16,-stepAim.x);
    knee+=mix(1.25*push,command[base+35u],lifted)*trail;
    pitch+=mix(push,command[base+33u],lifted)*trail-command[base+34u]*smoothstep(.03,.17,gap);
    pitch+=.85*command[base+33u]*swingRoom;
    ${forefoot?`// The distal pad is still bearing on the ground as the heel
    // lifts. Release some plantarflexor demand until it clears.
    if(stepState.x==LIFT){pitch-=.37*max(0.,bend[leg])*trail;}`:''}
  }
  ${loading?`// After landing let the lead knee yield. Retain dorsiflexor
  // demand as the heel takes weight. Release both as the balance
  // reference passes the sensed ankle, independently of elapsed time.
  let supporting=signZ==stepState.y&&stepAim.w>.14&&landed;
  let aheadOfFoot=stepAim.y-ankleX(foot);
  // The filtered pressure share rises from zero on heel strike.
  // A full knee demand on the first contact tick can unload the heel.
  let accept=smoothstep(.0,.22,.5+.5*signZ*lambda[0].y);
  if(supporting){knee+=.11*accept*(1.-smoothstep(.0,.11,aheadOfFoot));}`:''}
  let theta=clamp((hipX()-aim)/.87,-.41,.41);
  let torso=clamp(.90*(q[0].z-.037)+.13*rate[0].z,-.19,.19);
  if(k==0u){return theta-.49*knee-.037+select(torso,-(q[0].z-.037),swing);}
  if(k==1u){return knee;}
  let ahead=sagittal.x+.43*sagittal.y-stepAim.y-.038;
  let share=clamp(.5+.5*signZ*lambda[0].y,0.,1.);
  let reflex=clamp((.022*mass+.14)*2.*share*ahead,-.21,.21);
  var demand= -theta-.51*knee+reflex+pitch;
  ${longStride?`if(supporting){
    // With the higher mass-scaled reflex gain, hand off earlier
    // to avoid driving pressure back towards the heel.
    let longStep=stepAim.w>.22;
    let onset=.025-select(0.,.015*smoothstep(65.,80.,mass),longStep);
    demand-=select(.13,.15,longStep)*(1.-smoothstep(onset,onset+.1,aheadOfFoot));
  }`:loading?'if(supporting){demand-=.13*(1.-smoothstep(.025,.125,aheadOfFoot));}':''}
  ${heelResponse?`// Oppose a lowering forefoot through the dorsiflexor pair. The input
  // is the last completed tick. A rising shoe or unloaded heel gives
  // zero correction. Saturate at 1 rad/s and limit extra demand to .06 rad.
  if(supporting&&stepAim.w>.22){
    demand-=min(heelMoment[leg]/${ankleStiffness}.,.06)*clamp(rate[foot].z,0.,1.);
  }
  `:''}return demand;
}
`
