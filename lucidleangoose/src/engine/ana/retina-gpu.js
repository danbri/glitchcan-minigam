// Head camera, independent of the spectator camera. A fixed convolutional
// front end extracts bright objects and contrast in each hemifield.
// Each workgroup processes one body. No image or object list leaves WebGPU.
export const retinaWGSL=/* wgsl */ `
var<workgroup> pixels:array<vec2f,192>;
var<workgroup> pools:array<vec4f,128>;
fn sampleEye(index:u32)->vec2f{
 let eye=headPosition();
 let uv=(vec2f(f32(index%16),f32(index/16))+.5-vec2f(8.,6.))/6.;
 let ray=normalize(headFrame()*vec3f(1.,-.18-uv.y,uv.x));
 let height=eye.y-surface(eye.x);
 var depth=24.;
 var light=.32+.23*ray.y;
 if(ray.y<-.03){
   let d=max(.0,-height/ray.y);
   depth=clamp((surface(eye.x+d*ray.x)-eye.y)/ray.y,0.,24.);
   let p=eye.xz+depth*ray.xz;
   light=.14+.09*cos(6.283*p.x)*cos(6.283*p.y);
 }
 var pop=0.;
 for(var i=0u;i<u32(roomSense(1));i++){
   let j=8+8*i;
   let rel=scene3(j)/roomSense(2)-eye;
   let r=roomSense(j+3)/roomSense(2);
   let z=dot(rel,ray);
   let d=z*z-dot(rel,rel)+r*r;
   if(d<0. || z<=0.){continue;}
   let hit=z-sqrt(d);
   if(hit<=0. || hit>=depth){continue;}
   depth=hit;
   pop=select(.45,1.,roomSense(j+7)>0.);
   light=.45+.5*sqrt(d)/r;
 }
 return vec2f(pop,light);
}
fn eyePixel(u:i32,v:i32)->vec2f{
 return pixels[16*clamp(v,0,11)+clamp(u,0,15)];
}
fn see(lane:u32){
 // Read the previous committed scene after tick zero. Hold between frames.
 let expose=roomSense(0)>0. && x(3)>0. && (u32(x(3))-1u)%12u==0u;
 if(expose){
   for(var j=lane;j<192;j+=128){pixels[j]=sampleEye(j);}
 }
 workgroupBarrier();
 var pool=vec4f(0.);
 if(expose){
   for(var j=lane;j<192;j+=128){
     let u=i32(j%16);let v=i32(j/16);
     let near=eyePixel(u-1,v)+eyePixel(u+1,v)+eyePixel(u,v-1)+eyePixel(u,v+1);
     let a=pixels[j];
     // Centre-surround contrast and a smoothed salience channel.
     let feature=max(vec2f(0.),vec2f(.5*a.x+.125*near.x,abs(a.y-.25*near.y)-.028));
     pool+=select(vec4f(feature,0.,0.),vec4f(0.,0.,feature),u>=8);
   }
 }
 pools[lane]=pool;
 workgroupBarrier();
 if(expose && lane==0){
   var total=vec4f(0.);
   for(var j=0u;j<128;j++){total+=pools[j];}
   for(var j=0u;j<4;j++){state[retina+j]=min(1.,total[j]*.2);}
 }
 workgroupBarrier();
}
`
