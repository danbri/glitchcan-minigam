// One command bit is a fresh request. The second bit stays high until Stop.
// Humans own motion.zw (mode and elapsed seconds). Animals use it for gait.
import { SOLE, SOLE_HALF } from '../engine/characters/muscle-body/model.js'
import { fruit } from './hall.js'

export const intentWGSL=({body,bodyFloats,thing})=>/* wgsl */ `
const WATCH=0.;
const REACH=1.;
const HOLD=2.;
const OPEN_HAND=3.;
const TRACK=4.;
const APPROACH=5.;
const counter=vec3f(${fruit.x},${fruit.y},${fruit.z});

fn grip(p:vec3f)->bool{
  // First six capsules in person(): two per digit. Check signed clearance
  // to the actual thumb and at least one opposing finger, in solver axes.
  var finger=false;
  var thumb=false;
  let centre=transpose(hall)*p;
  for(var k=0u;k<6u;k++){
    let a=bodies[${body.capA/4}u+k];
    let d=bodies[${body.capB/4}u+k].xyz-a.xyz;
    let q=centre-a.xyz;
    let gap=length(q-d*clamp(dot(q,d)/max(1e-9,dot(d,d)),0.,1.))-a.w-${fruit.r};
    if(gap<=.004){
      if(k>=4u){thumb=true;}else{finger=true;}
    }
  }
  return thumb && finger;
}

fn readyForCounter(p:vec3f)->bool{
  let d=abs(p-counter);
  let mid=.5*(link(0u,12u)+link(0u,15u));
  let speed=length(things[${thing.v/4}u].xyz);
  return d.y<=.012 && max(d.x,d.z)<=.016 && speed<=.08 &&
    length(mid.xz+vec2f(0,.025))<=.025 && people[0].phase==0u && people[0].down==0u;
}

// Slot zero is one measured, flat, axis-aligned tabletop at y=0.
// Project the *whole* planned sole, including yaw, against each axis.
// Keep a 25 mm margin in body units. No extrapolation across unknown edges.
fn supported(ankle:vec2f,heading:f32)->bool{
  let deck=shapes[0];
  if(deck.on==0. || deck.kind!=1u || abs(deck.at.y+deck.half.y)>.001){return false;}
  let axis=forward(heading);
  let centre=ankle+axis*${(SOLE[1]+SOLE[0])/2};
  let extent=abs(axis)*${(SOLE[1]-SOLE[0])/2}+abs(axis.yx)*${SOLE_HALF};
  let padded=extent+vec2f(.025);
  if(any(abs(centre-deck.at.xz)+padded>deck.half.xz)){return false;}
  // The toe can clip the base of a box even with a clear ankle. Treat
  // overlap of the projected bounds conservatively at this scale.
  for(var k=1u;k<arrayLength(&shapes);k++){
    let b=shapes[k];
    if(b.at.y+b.half.y<=.001 || b.at.y-b.half.y>.17){continue;}
    if(all(abs(centre-b.at.xz)<b.half.xz+padded)){return false;}
  }
  return true;
}

fn stepRequest(i:u32,leg:u32,ask:vec3f)->bool{
  if(people[i].down!=0u || people[i].stepper==0u || people[i].phase!=0u){return false;}
  let support=12u+3u*(1u-leg);
  let column=bodies[i*${bodyFloats/4}u+${body.r/4}u+3u*support].xyz;
  let angle=atan2(-column.z,column.x)+.5*ask.z;
  let lateral=(1.-2.*f32(leg))*(.23+ask.y);
  let landingXZ=link(i,support).xz+forward(angle)*ask.x-vec2f(cos(angle),-sin(angle))*lateral;
  if(!supported(landingXZ,angle+.5*ask.z)){return false;}
  let fromFoot=link(i,12u+3u*leg).xz;
  // A box can clear the toes but obstruct the trunk or head. Check the
  // vertical envelope ahead. This veto grants no low-posture skill.
  let trunk=.5*(link(i,support).xz+landingXZ)+.06*forward(angle);
  for(var j=1u;j<arrayLength(&shapes);j++){
    let b=shapes[j];
    let y=clamp(b.at.y,.54,1.59);
    if(outOf(b,vec3f(trunk.x,y,trunk.y)).w<.245){return false;}
  }
  // Sample the prospective swept shoe. The muscle solver still owns
  // unloading, the actual landing and any intervening recovery step.
  for(var k=1u;k<=3u;k++){
    let point=mix(fromFoot,landingXZ,f32(k)/3.);
    let toe=point+.072*forward(angle);
    for(var j=1u;j<arrayLength(&shapes);j++){
      if(outOf(shapes[j],vec3f(toe.x,.074,toe.y)).w<.10){return false;}
    }
    for(var j=0u;j<N;j++){
      if(j==i){continue;}
      let other=old[j];
      let next=other.loc.xz+other.motion.xy*.10*f32(k);
      if(distance(next,toe)<other.body.y+.115){return false;}
    }
  }
  people[i].easy=1u;
  people[i].leg=leg;
  people[i].ask=ask;
  people[i].led=1u;
  people[i].t=0.;
  people[i].phase=3u;
  return true;
}

// Track once per request, with a possible second placement of the
// trailing foot. A low fruit is outside the existing arm skill.
fn tryApple(previous:vec2f,p:vec3f,dt:f32,fresh:bool)->vec2f{
  var mode=previous.x;
  var age=previous.y+dt;
  let low=p.y<.33;
  let ready=readyForCounter(p);
  if(low && (fresh || mode==REACH || mode==HOLD)){
    mode=TRACK;
    if(fresh){age=0.;}else{age=2.;}
  }else if(fresh){
    if(mode==HOLD || mode==REACH){mode=OPEN_HAND;}
    else{mode=select(WATCH,REACH,ready);}
    age=0.;
  }else if(mode==REACH){
    if(p.y>counter.y+.025 && grip(p)){mode=HOLD;}
    else if(age>2.85 || (age<1.20 && !ready)){mode=WATCH;}
  }else if(mode==HOLD && !grip(p)){mode=WATCH;}
  if(mode==OPEN_HAND && age>=.60){mode=WATCH;}
  let mid=.5*(link(0u,12u)+link(0u,15u));
  let delta=p.xz-mid.xz;
  if(mode==TRACK && low && age>=.32 && age<.86 && delta.y>.18 && length(delta)<.83){
    let leg=select(0u,1u,delta.x>0.);
    let ask=vec3f(clamp(delta.y-.19,.045,.15),min(abs(delta.x)*.20,.05),clamp(.38*delta.x,-.10,.10));
    if(stepRequest(0u,leg,ask)){mode=APPROACH;age=0.;}
  }else if(mode==APPROACH && age>=.75){
    let leg=select(1u,0u,link(0u,12u).z<link(0u,15u).z);
    if(age>1.50 || stepRequest(0u,leg,vec3f(0.,-.055,0.))){mode=TRACK;age=2.;}
  }
  var time=0.;
  if(mode==REACH || mode==HOLD){time=age;}
  if(mode==OPEN_HAND){time=-1.;}
  reach(time);
  let down=mode==TRACK || mode==APPROACH;
  let watch=smoothstep(0.,.55,time);
  // A positive neck twist moves solver +X towards -Z, which is Hall +X.
  let turn=clamp(.37*delta.x,-.13,.13);
  people[0].drive[58]=.085*frame.z+select(.068*watch,.14,down);
  people[0].drive[60]=select(0.,max(0.,turn),down);
  people[0].drive[61]=select(.034*watch,max(0.,-turn),down);
  return vec2f(mode,age);
}

fn aisle(i:u32,elapsed:f32)->f32{
  let r=link(i,12u).z;
  let l=link(i,15u).z;
  let remaining=1.32-max(r,l);
  if(elapsed>=.59 && remaining>.025 && stepRequest(i,select(0u,1u,r>l),vec3f(min(.115,remaining),-.01,0.))){
    return 0.;
  }
  return elapsed;
}
`
