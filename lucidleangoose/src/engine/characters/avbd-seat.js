// A separate reset condition for the spatial island. All angles in
// clockwise radians, coordinates in metres. Put both soles on the floor
// and assemble outward from the hip with the same pins as the solver.
import {soleDrop} from './reflex-balance.js'

export const seatTop=.46,seatHalfWidth=.22,seatHalfDepth=.19
const pitch=[.15,-1.47,-1.47,.16,.16,0,0,.26,.26,-1.05,-1.05]
const rot=(i,x,y)=>[Math.cos(pitch[i])*x+Math.sin(pitch[i])*y,Math.cos(pitch[i])*y-Math.sin(pitch[i])*x]
export function sitAtReset(out,base,links){
  let hip=soleDrop
  for(const i of [3,5])hip-=rot(links[i][0],links[i][5],links[i][6])[1]
  const joints=[[0,hip]]
  links.forEach(([p,,,x,y,ax,ay],i)=>{
    if(i)joints[i]=rot(p,ax,ay).map((d,k)=>joints[p][k]+d)
    const [cx,cy]=rot(i,x,y)
    out.set([joints[i][0]+cx,joints[i][1]+cy,pitch[i]],base+i*16)
  })
}

export const seatCode=/* wgsl */`
// The top is a finite rectangle. The gluteal pads belong to the root,
// the posterior thigh pads to their respective femurs. Re-evaluate each
// lever in its own link frame on every AVBD trial.
var<workgroup> grip:array<vec2f,4>;
struct SeatPatch { arm:Lever, force:vec3f, bound:f32, strain:vec2f }
fn shearLimit(v:vec2f,cap:f32)->vec2f{
  return v*min(1.,cap/max(1e-8,length(v)));
}
fn seatPatch(j:u32)->SeatPatch{
  let pelvis=j<2u;
  let i=select(j-1u,0u,pelvis);
  let pad=select(vec3f(links[i].near+vec2f(0.,-.12),0.),
    vec3f(links[1].far+vec2f(-.025,0.),select(WIDTH,-WIDTH,j==1u)),pelvis);
  let arm=leverAt(i,pad);
  let p=xyz(i)+arm.p;
  let gap=p.y-select(.082,.095,pelvis)-command[base+29u];
  if(gap>=0.||abs(p.x)>${seatHalfDepth}||abs(p.z-command[base+30u])>${seatHalfWidth}){
    return SeatPatch(arm,vec3f(0.),0.,vec2f(0.));
  }
  let a=rot(start[i].z,pad.xy);
  let r=rot(-before[i].y,vec2f(a.y,pad.z));
  let speed=(p-(vec3f(start[i].xy,before[i].x)+vec3f(a.x,r)))*hz;
  let normal=max(0.,-22000.*gap-380.*speed.y);
  // Static shear memory only while loaded. Moving the top replaces
  // it with a stationary surface, without a sideways launch impulse.
  let limit=command[base+4u]*normal;
  let strain=shearLimit(grip[j]+dt*speed.xz,limit/30000.);
  let shear=shearLimit(30000.*strain+500.*speed.xz,limit);
  // Gradient sign is opposite the physical reaction. Isotropic
  // diagonal bounds the separate normal and shear slopes.
  return SeatPatch(arm,vec3f(shear.x,-normal,shear.y),select(0.,30000.+500.*hz,normal>0.),strain);
}
fn addSeat(b:ptr<function,Spatial>,j:u32){
  let samplePad=seatPatch(j);
  if(samplePad.bound>0.){addForce(b,samplePad.arm,samplePad.force,samplePad.bound);}
}
fn seatGradient()->vec3f{
  var total=vec3f(0.);
  for(var j=0u;j<4u;j++){total+=seatPatch(j).force;}
  return total;
}
// Previous right/left patch reactions and filtered imbalance.
var<workgroup> cushion:vec4f;
fn steadySeat(weight:f32){
  let pressure=cushion.x+cushion.y;
  let side=(cushion.x-cushion.y)/max(.45*weight,pressure);
  let cue=select(0.,side,abs(side)>.25);
  cushion.z=mix(cushion.z,cue,.12);
  let enabled=command[base+31u];
  let tilt=lat[0].y+.18*velocity[0].y;
  let hip=clamp(400.*tilt-.04*weight*cushion.z,-110.,110.);
  let ankle=clamp(180.*tilt-.026*weight*cushion.z,-34.,34.);
  for(var j=0u;j<2u;j++){
    moment[j]+=enabled*vec2f(hip,ankle);
  }
}
fn seatedDemand(i:u32)->f32{
  return array<f32,5>(-1.62,1.63,-.16,.11,-1.31)[family(i)];
}
`
