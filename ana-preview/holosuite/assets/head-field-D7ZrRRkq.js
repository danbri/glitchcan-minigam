import{n as S,A as B,o as F,q as _,t as w,u as M,v as P,w as E,x as N,y as q,z as L}from"./holosuite-fKF4GZC5.js";import{p as U}from"./analytic-head-data-2a8-2F-w.js";import{h as A}from"./head-pick-DUuSOOYq.js";import{s as T}from"./sweep-surface-D_7GtvGg.js";const $={masseter:[[[5.6,.3,7],[4.7,-5.6,5.1]],[[6.2,0,5.6],[5.2,-5,4.2]],[[6.4,-.2,3.6],[5.3,-4.5,2.9]]],temporalis:[[[5.8,6.4,6.1],[5.3,-.4,5.7]],[[6.7,7.2,3.8],[5.6,-.4,5.4]],[[7,6.4,1],[5.6,-.4,5.2]],[[6.6,4,-2],[5.6,-.5,5]]],openers:[[[2.4,-8.3,5.2],[.8,-6.9,9.4],4]],pterygoid:[[[2.6,-.4,5.6],[5.2,.4,3.2],5]]};function C(s,l,f){const d=.035+.57*f,u=(l?1:-1)*(w.sc[2]+d*(w.ac[2]-w.sc[2])),h=w.sc[1]+d*(w.ac[1]-w.sc[1])-.033;let i=0,t=.15;for(let n=0;n<12;n++){const p=(i+t)*.5;M(s,[p,h,u],"rest")[0]<-B.fat.chest?i=p:t=p}return[(i+t)*.5,h,u,-3]}function z(s,l,f,d){const u=(l?1:-1)*d;let h=-100,i=70;for(;i>h&&A(s,[i,f,u]).distance>-4;)i-=2;if(i<=h&&d>1)return z(s,l,f,.9*d);if(i<=h)throw Error("Missing facial attachment at "+[f,u]);h=i,i+=2;for(let t=0;t<8;t++){const n=(i+h)/2;A(s,[n,f,u]).distance>-4?i=n:h=n}return[...[(i+h)/2,f,u].map((t,n)=>(t+P[n])/1e3),-4+E(f)]}function G({common:s,person:l},f,d=S(B)){const u=U(f),h=[];for(const[i,t]of s.muscles.entries())for(const n of[0,1]){const p=(a,r=!1)=>[...l.hard.map(e=>e[0]*(n?-a[0]:a[0])+e[1]*a[1]+e[2]*a[2]+e[3]),r?-2:-1],b=a=>[0,0,0,n?s.a.mirror[a]:a],m=(t.at??[]).map(b),v=(a,r,e,o=!1,g=null,c=null)=>h.push({id:t.id,side:n,a,b:r,c:g,d:c,width:e*.001,ring:o,channel:2*i+n}),x=(a,r)=>{for(let e=1;e<a.length;e++)v(...a[e-1],r,!1,...a[e])},y=(a,r,e)=>x(a.map((o,g)=>[o,r[g]]),e);if(t.id==="buccinator"){const a=s.muscles.find(r=>r.lips==="outer").at;x([[[4.6,-1,6.7],b(a[3])],[[5,-2.7,5.8],m[0]],[[4.4,-4.7,6.7],b(a[5])]].map(([r,e],o)=>[p(r,o===2),e]),3.3)}else if(t.id==="masseter"||t.id==="temporalis")x($[t.id].map(([a,r])=>[p(a),p(r,!0)]),t.id==="masseter"?6:4);else if($[t.id])for(const[a,r,e]of $[t.id])v(p(a),p(r,!0),e);else if(t.lips||t.ring||t.lid){const a=(e,o)=>b(e[Math.round(o*(e.length-1))]);let r;t.ring?r=m.map((e,o)=>o<=6?a(s.a.lashL,o/6):a(s.a.lashU,(12-o)/6)):t.lips==="outer"?r=s.muscles.find(e=>e.lips==="inner").at.map(b):t.lips==="inner"&&(r=m.map((e,o)=>a(o<=4?s.a.lipU:s.a.lipL,Math.min(o,8-o)/8+.5)));for(let e=1;e<m.length;e++)v(m[e-1],m[e],t.lid?1.7:2.3,!0,r?.[e-1],r?.[e])}else if(t.id==="platysma"){m.sort((g,c)=>l.a.p[3*c[3]]-l.a.p[3*g[3]]);const a=[p([1,-6.8,9.5],!0),...m],r=a.map((g,c)=>C(d,n,c/(a.length-1))),e=a.map((g,c)=>z(u,n,-159,1+7.5*c)),o=a.map((g,c)=>z(u,n,-142+3*c,1+7.5*c));y(r,e,1.6),y(e,o,1.5),y(o,a,1.5)}else if(t.id.startsWith("frontalis")){const a=t.id==="frontalisInner",r=a?[...m,b(s.muscles.find(c=>c.id==="frontalisOuter").at[0])]:m,e=a?[1,11,21,33]:[33,43,50],o=e.map(c=>z(u,n,65-.003*c*c,c)),g=e.map(c=>z(u,n,45-.002*c*c,c));y(o,g,2.1),y(g,r,2.1)}else if(t.bone){const a=14*t.r/Math.sqrt(m.length);for(const r of m)v(p(t.bone,t.jaw),r,a)}}return h}const O=16,k=12,I=(s,l)=>`
struct Fibre { a:vec4f, b:vec4f, c:vec4f, d:vec4f, shape:vec4f }
@group(1) @binding(0) var<storage,read> paths:array<Fibre>;
@group(1) @binding(1) var<storage,read> rig:array<mat3x4f>;
@group(1) @binding(2) var<storage,read> points:array<f32>;
@group(1) @binding(3) var<storage,read> normals:array<f32>;
@group(1) @binding(4) var<uniform> facePose:array<vec4f,${s+3}>;
@group(1) @binding(5) var<storage,read> effort:array<f32>;
fn landmark(a:vec4f)->vec3f {
 if(a.w< -2.5){
   let h=rig[${F("head")}u];
   let chest=rig[${F("chest")}u];
   let delta=vec4f(a.xyz,1.)*chest-vec4f(0.,0.,0.,1.)*h;
   let onChest=(h*delta).xyz/max(dot(h[0].xyz,h[0].xyz),1e-8);
   return mix(a.xyz,onChest,4.+a.w);
 }
 if(a.w< -1.5){
   let j=${s}u;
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
 let power=effort[u32(f.shape.z)]; let h=rig[${F("head")}u];
 let axis=normalize(b-a+vec3f(1e-8));
 let radial=normalize(.5*(a+b)-vec3f(${l.join()})+vec3f(1e-8));
 var across=cross(radial,axis);
 if(length(across)<.01){across=cross(select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(axis.y)>.9),axis);}
 across=normalize(across);
 let up=cross(axis,across);
 let end=f32(v/(${k+1}u))/${O}.;
 let sheet=f.shape.y>1.;
 let t=select(clamp((end-.125)/.75,0.,1.),end,sheet);
 let cap=(end-.125-.75*t)*12.5663706;
 let angle=f32(v%${k+1}u)*6.2831853/${k}.;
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
   let radialOut=normalize(mid-vec3f(${l.join()})+vec3f(1e-8));
   let direction=select(-1.,1.,dot(surfaceNormal,radialOut)>0.);
   let out=normalize(select(radialOut,surfaceNormal*direction,length(surfaceNormal)>.01));
   let r=f.shape.x*(1.+.14*power);
   let swell=select(0.,min(.002,.045*distance(a,b))*belly,f.shape.y>2.);
   x=mid+cos(angle)*gap+out*(r*sin(angle)+swell);
   normal=normalize(tangent*cos(angle)*r+out*max(length(gap),.0005)*sin(angle));
 }
 let spread=effort[0]; let key=fract(.618034*(1.+floor(f.shape.z*.5)));
 let turn=f.shape.w*spread*(.3+.65*key);
 let q=x-vec3f(${l.join()});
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
 return seen(give(rgb,${_("muscles").n}u,i.p,n,i.rest,i.pos.xy),i.pos.z,15u);
}`;async function W({device:s,light:l,asset:f},d,u,{wgsl:h,layout:i,targets:t}){const{face:n,surface:p}=d,b=G(n,d.skinForm.data),m=new Float32Array(b.flatMap(e=>[...e.a,...e.b,...e.c??e.a,...e.d??e.b,e.width,e.c?e.ring?2:3:+e.ring,1+e.channel,e.side?1:-1])),v=GPUBufferUsage,x=new Float32Array(n.act.length+1),y=f("Face · attachments",m,v.STORAGE),a=f("Face · recruitment",x,v.STORAGE),r=await T({device:s,light:l,asset:f},{wgsl:h,layout:i,targets:t},{label:"Facial muscles",rings:O,sides:k,count:b.length,code:I(p.jawRow,n.person.hard.map(e=>e[3])),buffers:[y,u.world,...p.moving.slice(0,2),p.uniform,a],uniform:4});return{draw(e,o,g){x[0]=g,x.set(n.act,1),s.queue.writeBuffer(a,0,x),r.draw(e,o)},close(){y.destroy(),a.destroy(),r.close()}}}const j=async s=>{if(!q[s])return null;const l=await fetch(q[s]);if(!l.ok)throw Error("The distance field of the head did not load.");return L(await l.arrayBuffer())};async function Y(s,l,f){const[d,u]=await Promise.all([j("ana-head-skin.bin"),j("ana-head-bones.bin")]),h=l.face.rest;if(!d)throw Error("No data for the skin of the head");let i=0;for(let a=0;a<d.a.base.length;a++)i=Math.max(i,Math.abs(d.a.base[a]-h[a]));if(i>5e-4)throw Error("The distance field is of an older face ("+(1e3*i).toFixed(1)+" mm away): run scripts/layers/head-sdf.mjs");const t={...d,bodies:[...d.bodies,...u?.bodies??[]]},n=await N({...s,person:l.surface,data:t,palette:f}),{paintWith:p,renderLayered:b,close:m,explode:v}=n;let x,y=0;return Object.assign(n,{bones:!!u,async paintWith(a){const[r]=await Promise.all([W(s,l,f,a),p(a)]);x=r},explode(a){y=a,v(a)},renderLayered(a,r,e){b(a,r,e),r.muscles&&x?.draw(a,e,y)},close(){x?.close(),m()}})}export{Y as createHeadField};
