import{m as I,n as W,o as T,A as _,q as S,t as C,u as F,v as R,w as V,x as D,y as H,z as E,B as X}from"./holosuite-hxWjU3ZD.js";import{p as Y}from"./analytic-head-data-CvkDL-Tc.js";import{h as L}from"./head-pick-DUuSOOYq.js";const $={masseter:[[[5.6,.3,7],[4.7,-5.6,5.1]],[[6.2,0,5.6],[5.2,-5,4.2]],[[6.4,-.2,3.6],[5.3,-4.5,2.9]]],temporalis:[[[5.8,6.4,6.1],[5.3,-.4,5.7]],[[6.7,7.2,3.8],[5.6,-.4,5.4]],[[7,6.4,1],[5.6,-.4,5.2]],[[6.6,4,-2],[5.6,-.5,5]]],openers:[[[2.4,-8.3,5.2],[.8,-6.9,9.4],4]],pterygoid:[[[2.6,-.4,5.6],[5.2,.4,3.2],5]]};function J(n,o,d){const u=.035+.57*d,p=(o?1:-1)*(F.sc[2]+u*(F.ac[2]-F.sc[2])),h=F.sc[1]+u*(F.ac[1]-F.sc[1])-.033;let l=0,t=.15;for(let i=0;i<12;i++){const m=(l+t)*.5;R(n,[m,h,p],"rest")[0]<-_.fat.chest?l=m:t=m}return[(l+t)*.5,h,p,-3]}function G(n,o,d,u){const p=(o?1:-1)*u;let h=-100,l=70;for(;l>h&&L(n,[l,d,p]).distance>-4;)l-=2;if(l<=h&&u>1)return G(n,o,d,.9*u);if(l<=h)throw Error("Missing facial attachment at "+[d,p]);h=l,l+=2;for(let t=0;t<8;t++){const i=(l+h)/2;L(n,[i,d,p]).distance>-4?l=i:h=i}return[...[(l+h)/2,d,p].map((t,i)=>(t+V[i])/1e3),-4+D(d)]}function K({common:n,person:o},d,u=T(_)){const p=Y(d),h=[];for(const[l,t]of n.muscles.entries())for(const i of[0,1]){const m=(e,r=!1)=>[...o.hard.map(a=>a[0]*(i?-e[0]:e[0])+a[1]*e[1]+a[2]*e[2]+a[3]),r?-2:-1],x=e=>[0,0,0,i?n.a.mirror[e]:e],g=(t.at??[]).map(x),v=(e,r,a,c=!1,y=null,f=null)=>h.push({id:t.id,side:i,a:e,b:r,c:y,d:f,width:a*.001,ring:c,channel:2*l+i}),w=(e,r)=>{for(let a=1;a<e.length;a++)v(...e[a-1],r,!1,...e[a])},b=(e,r,a)=>w(e.map((c,y)=>[c,r[y]]),a);if(t.id==="buccinator"){const e=n.muscles.find(r=>r.lips==="outer").at;w([[[4.6,-1,6.7],x(e[3])],[[5,-2.7,5.8],g[0]],[[4.4,-4.7,6.7],x(e[5])]].map(([r,a],c)=>[m(r,c===2),a]),3.3)}else if(t.id==="masseter"||t.id==="temporalis")w($[t.id].map(([e,r])=>[m(e),m(r,!0)]),t.id==="masseter"?6:4);else if($[t.id])for(const[e,r,a]of $[t.id])v(m(e),m(r,!0),a);else if(t.lips||t.ring||t.lid){const e=(a,c)=>x(a[Math.round(c*(a.length-1))]);let r;t.ring?r=g.map((a,c)=>c<=6?e(n.a.lashL,c/6):e(n.a.lashU,(12-c)/6)):t.lips==="outer"?r=n.muscles.find(a=>a.lips==="inner").at.map(x):t.lips==="inner"&&(r=g.map((a,c)=>e(c<=4?n.a.lipU:n.a.lipL,Math.min(c,8-c)/8+.5)));for(let a=1;a<g.length;a++)v(g[a-1],g[a],t.lid?1.7:2.3,!0,r?.[a-1],r?.[a])}else if(t.id==="platysma"){g.sort((y,f)=>o.a.p[3*f[3]]-o.a.p[3*y[3]]);const e=[m([1,-6.8,9.5],!0),...g],r=e.map((y,f)=>J(u,i,f/(e.length-1))),a=e.map((y,f)=>G(p,i,-159,1+7.5*f)),c=e.map((y,f)=>G(p,i,-142+3*f,1+7.5*f));b(r,a,1.6),b(a,c,1.5),b(c,e,1.5)}else if(t.id.startsWith("frontalis")){const e=t.id==="frontalisInner",r=e?[...g,x(n.muscles.find(f=>f.id==="frontalisOuter").at[0])]:g,a=e?[1,11,21,33]:[33,43,50],c=a.map(f=>G(p,i,65-.003*f*f,f)),y=a.map(f=>G(p,i,45-.002*f*f,f));b(c,y,2.1),b(y,r,2.1)}else if(t.bone){const e=14*t.r/Math.sqrt(g.length);for(const r of g)v(m(t.bone,t.jaw),r,e)}}return h}const M=16,B=12,Q=(n,o)=>`
struct Fibre { a:vec4f, b:vec4f, c:vec4f, d:vec4f, shape:vec4f }
@group(1) @binding(0) var<storage,read> paths:array<Fibre>;
@group(1) @binding(1) var<storage,read> rig:array<mat3x4f>;
@group(1) @binding(2) var<storage,read> points:array<f32>;
@group(1) @binding(3) var<storage,read> normals:array<f32>;
@group(1) @binding(4) var<uniform> facePose:array<vec4f,${n+3}>;
@group(1) @binding(5) var<storage,read> effort:array<f32>;
fn landmark(a:vec4f)->vec3f {
 if(a.w< -2.5){
   let h=rig[${S("head")}u];
   let chest=rig[${S("chest")}u];
   let delta=vec4f(a.xyz,1.)*chest-vec4f(0.,0.,0.,1.)*h;
   let onChest=(h*delta).xyz/max(dot(h[0].xyz,h[0].xyz),1e-8);
   return mix(a.xyz,onChest,4.+a.w);
 }
 if(a.w< -1.5){
   let j=${n}u;
   return vec4f(a.xyz,1.)*mat3x4f(facePose[j],facePose[j+1u],facePose[j+2u]);
 }
 if(a.w<0.){return a.xyz;}
 let i=3u*u32(a.w);
 return vec3f(points[i],points[i+1u],points[i+2u])-.003*vec3f(normals[i],normals[i+1u],normals[i+2u]);
}
struct Band {
 @builtin(position) pos:vec4f, @location(0) p:vec3f,
 @location(1) way:vec3f, @location(2) rest:vec3f, @location(3) colour:vec3f
}
@vertex fn fibreVertex(@builtin(instance_index) id:u32,@builtin(vertex_index) v:u32)->Band{
 let f=paths[id]; let a=landmark(f.a); let b=landmark(f.b);
 let power=effort[u32(f.shape.z)]; let h=rig[${S("head")}u];
 let axis=normalize(b-a+vec3f(1e-8));
 let radial=normalize(.5*(a+b)-vec3f(${o.join()})+vec3f(1e-8));
 var across=cross(radial,axis);
 if(length(across)<.01){across=cross(select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(axis.y)>.9),axis);}
 across=normalize(across);
 let up=cross(axis,across);
 let end=f32(v/(${B+1}u))/${M}.;
 let sheet=f.shape.y>1.;
 let t=select(clamp((end-.125)/.75,0.,1.),end,sheet);
 let cap=(end-.125-.75*t)*12.5663706;
 let angle=f32(v%${B+1}u)*6.2831853/${B}.;
 let belly=sin(t*3.14159265);
 let width=f.shape.x*mix(.62+.38*belly,1.,min(1.,f.shape.y))*(1.+.12*power);
 let flat=select(.48,.21,f.a.w< -2.5);
 let depth=flat*width;
 var normal=normalize(cos(cap)*(across*cos(angle)*flat+up*sin(angle))+axis*sin(cap));
 let centre=mix(a,b,t)+up*belly*min(.005,.11*distance(a,b))*(1.-f.shape.y);
 var x=centre+cos(cap)*(width*across*cos(angle)+depth*up*sin(angle))+axis*depth*sin(cap);
 if(sheet){
   let outer=mix(a,b,t);
   let inner=mix(landmark(f.c),landmark(f.d),t);
   let gap=.5*(outer-inner);
   let mid=outer-gap;
   let tangent=normalize(gap+vec3f(1e-8));
   let surfaceNormal=cross(axis,tangent);
   let radialOut=normalize(mid-vec3f(${o.join()})+vec3f(1e-8));
   let direction=select(-1.,1.,dot(surfaceNormal,radialOut)>0.);
   let out=normalize(select(radialOut,surfaceNormal*direction,length(surfaceNormal)>.01));
   let r=f.shape.x*(1.+.14*power);
   let swell=select(0.,min(.002,.045*distance(a,b))*belly,f.shape.y>2.);
   x=mid+cos(angle)*gap+out*(r*sin(angle)+swell);
   normal=normalize(tangent*cos(angle)*r+out*max(length(gap),.0005)*sin(angle));
 }
 let spread=effort[0]; let key=fract(.618034*(1.+floor(f.shape.z*.5)));
 let turn=f.shape.w*spread*(.3+.65*key);
 let q=x-vec3f(${o.join()});
 let delta=vec3f(q.x*cos(turn)-q.z*sin(turn)-q.x,0.,q.x*sin(turn)+q.z*cos(turn)-q.z);
 let travel=vec3f(.1*sin(spread*3.14159),.18*spread*(key-.5),f.shape.w*spread*(.14+.18*key));
 let p=vec4f(x+delta+travel,1.)*h-F.eye.xyz;
 let n=normalize(vec4f(normal,0.)*h);
 let red=mix(vec3f(.415,.135,.105),vec3f(.54,.165,.122),power)*(.92+.16*key);
 let tone=mix(red,vec3f(.78,.58,.43),.32*(1.-belly)*(1.-min(1.,f.shape.y)));
 return Band(project(p),p,n,x,tone);
}
@fragment fn fibreFragment(i:Band)->Seen{
 let n=normalize(i.way); let eye=normalize(-i.p);
 let rgb=standard(i.colour,n,eye,.88,i.p+F.eye.xyz,i.pos.xy)+.16*i.colour*max(0.,dot(n,eye));
 return seen(give(rgb,${C("muscles").n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`;async function Z({device:n,light:o,asset:d},u,p,{wgsl:h,layout:l,targets:t}){const{face:i,surface:m}=u,x=K(i,u.skinForm.data),g=new Float32Array(x.flatMap(s=>[...s.a,...s.b,...s.c??s.a,...s.d??s.b,s.width,s.c?s.ring?2:3:+s.ring,1+s.channel,s.side?1:-1])),v=[];for(let s=0;s<M;s++)for(let z=0;z<B;z++){const k=s*(B+1)+z,P=k+B+1;v.push(k,P,k+1,k+1,P,P+1)}const w=GPUBufferUsage,b=new Float32Array(i.act.length+1),e=d("Face · attachments",g,w.STORAGE),r=d("Face · recruitment",b,w.STORAGE),a=d("Face · sweep triangles",new Uint16Array(v),w.INDEX),c=[e,p.world,...m.moving.slice(0,2),m.uniform,r],y=n.createBindGroupLayout({entries:c.map((s,z)=>({binding:z,visibility:GPUShaderStage.VERTEX,buffer:{type:z===4?"uniform":"read-only-storage"}}))}),f=n.createBindGroup({layout:y,entries:c.map((s,z)=>({binding:z,resource:{buffer:s}}))}),A=n.createBindGroupLayout({entries:[]}),O=n.createBindGroup({layout:A,entries:[]}),N=o.wgsl+(/fn project\(/.test(o.wgsl)?"":I)+h+W(!0)+Q(m.jawRow,i.person.hard.map(s=>s[3])),j=n.createShaderModule({label:"Facial muscle sweeps",code:N}),U=await n.createRenderPipelineAsync({label:"Facial muscles",layout:n.createPipelineLayout({bindGroupLayouts:[o.layout,y,A,l]}),vertex:{module:j,entryPoint:"fibreVertex"},fragment:{module:j,entryPoint:"fibreFragment",targets:t},multisample:{count:4},depthStencil:{format:"depth32float",depthWriteEnabled:!0,depthCompare:"greater"}});return{draw(s,z,k){b[0]=k,b.set(i.act,1),n.queue.writeBuffer(r,0,b),s.setPipeline(U),s.setBindGroup(0,o.bindGroup),s.setBindGroup(1,f),s.setBindGroup(2,O),s.setBindGroup(3,z),s.setIndexBuffer(a,"uint16"),s.drawIndexed(v.length,x.length)},close(){e.destroy(),r.destroy(),a.destroy()}}}const q=async n=>{if(!E[n])return null;const o=await fetch(E[n]);if(!o.ok)throw Error("The distance field of the head did not load.");return X(await o.arrayBuffer())};async function re(n,o,d){const[u,p]=await Promise.all([q("ana-head-skin.bin"),q("ana-head-bones.bin")]),h=o.face.rest;if(!u)throw Error("No data for the skin of the head");let l=0;for(let e=0;e<u.a.base.length;e++)l=Math.max(l,Math.abs(u.a.base[e]-h[e]));if(l>5e-4)throw Error("The distance field is of an older face ("+(1e3*l).toFixed(1)+" mm away): run scripts/layers/head-sdf.mjs");const t={...u,bodies:[...u.bodies,...p?.bodies??[]]},i=await H({...n,person:o.surface,data:t,palette:d}),{paintWith:m,renderLayered:x,close:g,explode:v}=i;let w,b=0;return Object.assign(i,{bones:!!p,async paintWith(e){const[r]=await Promise.all([Z(n,o,d,e),m(e)]);w=r},explode(e){b=e,v(e)},renderLayered(e,r,a){x(e,r,a),r.muscles&&w?.draw(e,a,b)},close(){w?.close(),g()}})}export{re as createHeadField};
