// Learned residual recruitment and conditional motion forecasts. The tiny
// empirical denoiser and the physics solver share one WebGPU workgroup.
// Reproduce this bank and actor with scripts/runner/train.py.
import learned from './run-policy.json' with {type:'json'}
export const referenceBank=new Float32Array(learned.bank.flat())

export const runControl=/* wgsl */`
@group(0) @binding(4) var<storage,read> windows:array<vec4f>;
const W=array<f32,22>(${learned.actor.join(',')});
var<workgroup> forecast:array<vec3f,4>;
var<workgroup> controller:u32;
var<workgroup> pace:f32;

// Each row holds observed bend, pitch, elbow, two angular rates, pace
// class and the next two triples. The prior is an empirical distribution.
// Its conditional Gaussian denoiser is a normalised mixture, evaluated at
// noise sigma infinity, .5, .25. Deterministic DDIM starts at zero noise.
fn predict(side:u32){
  let knee=start[3u+side].z-start[1u+side].z;
  let elbow=start[7u+side].z-start[9u+side].z;
  let now=vec3f(knee,-start[1u+side].z,elbow);
  let rates=vec3f(.06*(rate[3u+side].z-rate[1u+side].z),-.08*rate[1u+side].z,
    clamp((pace-2.4)*2.+.45*(pace-hipSpeed),0.,1.));
  // Replacing the horizon by the current observation tests the planner.
  if(controller==2u){forecast[side*2u]=now;forecast[side*2u+1u]=now;return;}
  var x=vec3f(0.);var y=vec3f(0.);
  for(var k=0u;k<3u;k++){
    var a=vec3f(0.);var b=vec3f(0.);var z=0.;
    for(var i=0u;i<arrayLength(&windows);i+=3u){
      let u=windows[i];let v=windows[i+1u];let w=windows[i+2u];
      let da=(now-u.xyz)*vec3f(2.3,3.1,1.);
      let db=(rates-vec3f(u.w,v.xy))*vec3f(1.9,2.1,1.7);
      let nearPose=vec3f(v.zw,w.x);let farPose=w.yzw;
      let dx=x-nearPose;let dy=y-farPose;
      let loss=dot(da,da)+dot(db,db)+select(0.,select(4.,16.,k==2u),k>0u)*(dot(dx,dx)+dot(dy,dy));
      let weight=exp(-.5*min(60.,loss));
      a+=weight*nearPose;b+=weight*farPose;z+=weight;
    }
    x=mix(x,a/z,select(1.,.5,k==1u));
    y=mix(y,b/z,select(1.,.5,k==1u));
  }
  forecast[side*2u]=x;forecast[side*2u+1u]=y;
}
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
fn recruit(j:u32,demand:f32)->f32{
  if(controller==0u||controller==3u||j==15u){return demand;}
  let side=(j-1u)%2u;
  let m=mix(forecast[side*2u],forecast[side*2u+1u],.35);
  let run=sat((f32(elapsed)-80.)/100.);
  let speed=run*clamp((pace-2.65)*3.,-1.,1.);
  let errorSpeed=run*clamp((pace-hipSpeed)*2.,-1.,1.);
  let a=f32(age)*dt+select(.325739,0.,side==stance);
  let c=sat((a-.08)/.15);
  let mid=c*sat((.39-a)/.2);let end=sat((a-.19)/.2);
  let swing=sat((a-.17)/.09);
  if(j<=2u){
    let adjust=(W[5]+W[12]*speed+W[13]*errorSpeed)*sat((a-.24)/.22)
      +run*swing*W[14]*(-m.y-start[0].z-demand);
    return demand+adjust+select(0.,W[15]*speed+W[16]*errorSpeed,
      side==stance&&a<.1841602&&loadBW(side)>.03);
  }
  if(j<=4u){
    return demand+(W[3]+W[9]*(1.-run))*(1.-c)+W[4]*mid
      +run*swing*(W[10]*(m.x-demand)+W[11]*end);
  }
  if(j<=6u){
    return demand+(W[0]+W[6]*(1.-run))*(1.-c)+(W[1]+W[7]*speed+W[8]*errorSpeed)*mid+W[2]*end;
  }
  if(j<=8u){return demand+run*(W[17]+W[18]*m.y+W[19]*speed*m.y);}
  return demand+run*(W[20]*(-m.z-demand)+W[21]);
}
`
