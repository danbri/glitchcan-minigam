// Flat street tasks. A seat/step provides a support frame. Motor requests
// still pass through the existing shoulder/elbow and leg antagonists.
// b.speeds stores time in support, intent hip x and which leg took the load.
// Never reuse this scratch state for the standing dynamometer.
export const restCode=/* wgsl */`
fn atRest(i:u32,seat:f32)->Body{
  var s=initLeg(i);
  let side=s.locomotion.x;
  let sitting=seat>0.;
  s.angle=vec4f(0.,0.,select(.063,.18,sitting),0.);
  s.ankle=vec4f(select(.047*side,.406+.046*side,sitting),FLOOR,0.,0.);
  s.supportPoint=vec4f(s.ankle.x,0.,0.,1.);
  s.arms=vec4f(select(.01,-.45,sitting),select(-.38,-1.22,sitting),0.,0.);
  s.speeds=vec4f(.65,0.,1.,0.);
  s=bendLeg(s,vec2f(0.,select(.92,seat+.102,sitting)),vec2f(0));
  s.rate=vec4f(0);s.knee.y=0.;
  return s;
}
// Leave the supporting ankle in place. Bring the trailing foot alongside
// by lifting it and braking before it takes weight. A chair carries the
// upper body. For standing, request the remaining load through the soles.
fn gather(o:Body,cmd:Command,intent:vec4f,weight:f32,acc:vec2f,gesture:f32,seat:f32)->Body{
  var s=o;
  let trailing=s.locomotion.x!=intent.z;
  let air=trailing&&intent.x<.42;
  let support=select(weight,0.,air);
  let dx=intent.y+select(.044,-.057,trailing)-s.ankle.x;
  let height=.061*sin(3.14159*min(1.,intent.x/.42));
  let want=vec2f(165.*dx,780.*(FLOOR+height-s.ankle.y))-vec2f(23.,46.)*s.ankle.zw;
  let load=select(MASS*support*acc,-.035*MASS*(want+vec2f(0,G)),air);
  let pitch=-.06*(900.*s.angle.x+56.*s.rate.x);
  let gain=contract(&s,momentsFor(o,load,pitch-.025*load.y),cmd.drive);
  s.rate.x+=H*gain*pitch/.06;
  s.angle.x+=H*s.rate.x;
  let pad=clearance(s.ankle.x,0.,s.angle.x);
  if(air){
    let v=o.ankle.zw+H*(gain*want+vec2f(0,(gain-1.)*G));
    let p=o.ankle.xy+H*v;
    s.ankle=vec4f(p.x,max(p.y,pad),v.x,select(v.y,0.,p.y<pad));
  }else{
    let pivot=select(SOLE.x,SOLE.y,o.angle.x>0.);
    let foot=vec2f(pivot,-FLOOR);
    let x=o.ankle.x+rot(o.angle.x,foot).x-rot(s.angle.x,foot).x;
    let pos=vec2f(x,pad);
    s.ankle=vec4f(pos,(pos-o.ankle.xy)/H);
  }
  s.supportPoint=vec4f(s.ankle.x,0.,0.,select(1.,0.,air));
  let reaction=min(gain,1.22)*support*MASS*acc;
  s.load=vec4f(.6*reaction.y,.4*reaction.y,reaction.x,.031);
  let side=select(.16,1.,s.locomotion.x*gesture>0.);
  let talk=side*abs(gesture);
  let rest=select(vec2f(-.02,-.39),vec2f(-.40,-1.27),seat>0.);
  s.arms=armMotor(o.arms,rest+talk*vec2f(-.61,-.97),cmd.drive);
  // When a volume owns the elbow, only the shoulder motor contributes.
  // The spine and tissue see the last completed elbow solve until the next one.
  if(seat>0.&&s.locomotion.x==cmd.solvedArm){
    s.arms.y=o.arms.y;s.arms.w=o.arms.w;
  }
  return s;
}
fn settle(a:ptr<function,Body>,b:ptr<function,Body>,cmd:Command,task:vec4f){
  let old=*a;let far=*b;
  var aim=far.speeds;
  if(aim.x<=0.){
    let lead=select(-1.,1.,old.ankle.x>far.ankle.x);
    aim=vec4f(0.,max(old.ankle.x,far.ankle.x)-.044,lead,0.);
  }
  aim.x=min(2.,aim.x+H);
  let seat=task.x;let sitting=seat>0.;
  let gesture=task.y;
  let hip=old.posture.xy;let v=old.sense.xy;
  // Unbend after braking, leaving a little knee flexion under load.
  let stand=.92+select(0.,.031*smoothstep(.54,1.03,aim.x),seat==0.);
  let restHeight=select(stand,seat+.102,sitting);
  let hold=vec2f(aim.y,restHeight)-hip;
  var acc=vec2f(clamp(32.*hold.x-10.*v.x,-5.,5.),clamp(G+133.*hold.y-20.*v.y,2.,18.));
  // First move pressure towards the trailing heel. A short push through
  // the soles starts the pendulum before releasing either contact.
  let starting=seat<0.&&aim.x>=.61;
  if(starting){acc.x=clamp(9.1*(.092-hold.x),.6,2.3);}
  let share=select(.5*smoothstep(.42,.60,aim.x),.82,starting);
  let left=select(share,1.-share,aim.z>0.);
  let floorLoad=select(1.,.13,sitting);
  var first=gather(old,cmd,aim,left*floorLoad,acc,gesture,seat);
  var other=gather(far,cmd,aim,(1.-left)*floorLoad,acc,gesture,seat);
  let total=first.load+other.load;
  let reaction=vec2f(total.z,total.x+total.y)/MASS;
  let chair=select(vec2f(0),vec2f(0.,max(0.,acc.y-reaction.y)),sitting);
  let vel=v+H*(reaction+chair-vec2f(0,G));
  let root=hip+H*vel;
  // Reduced lumbar flexor/extensor about the pelvis. The two contacts
  // take its reaction. Small changes of attention shift the rib cage.
  let lean=select(.058,.16,sitting)+task.z*.32+select(0.,.075,starting);
  let torque=cmd.drive*clamp(360.*(lean-old.angle.z)-86.*old.rate.z,-74.,74.);
  first.rate.z=old.rate.z+H*torque/(5.4*MASS_SCALE);
  first.angle.z=old.angle.z+H*first.rate.z;
  other.rate.z=first.rate.z;other.angle.z=first.angle.z;
  balanceSpine(&first,&other,gesture*.34,0.,cmd.drive);
  let roll=old.side.roll.xy;
  let w=roll.y+H*(cmd.drive*(.5*gesture-39.*roll.x)-10.*roll.y);
  let tilt=roll.x+H*w;
  let r=vec4f(tilt,w,sin(tilt),cos(tilt)-1.);
  *a=finishLeg(first,old,root,vel,cmd,r);
  *b=finishLeg(other,far,root,vel,cmd,r);
  (*b).speeds=aim;
  (*a).side.support=vec4f(other.load.x+other.load.y,first.load.x+first.load.y,0,0);
  (*b).side.support=(*a).side.support;
  (*a).cloth=dressStep(old.cloth,vec2f(vel.x-v.x,0.),vec2f(0),vec2f(0),vel.x,H);
  (*b).cloth=(*a).cloth;
}
`
