const c=Object.freeze({ground:0,box:1,capsule:2}),t=20,o=(e,r=0)=>`
struct Shape{ at:vec3f, kind:u32, turn:vec4f, half:vec3f, round:f32, speed:vec3f, rub:f32, spin:vec3f, on:f32 } // turn: x y z w; ground: turn takes +y to its normal; capsule: along y, half.y long
@group(${r}) @binding(${e}) var<storage,read> shapes:array<Shape>;
fn turned(q:vec4f,v:vec3f)->vec3f{ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
// Outward normal and distance (negative: inside).
fn outOf(s:Shape,p:vec3f)->vec4f{ let back=vec4f(-s.turn.xyz,s.turn.w); let q=turned(back,p-s.at); if(s.kind==0u){ return vec4f(turned(s.turn,vec3f(0.,1.,0.)),q.y); }
 if(s.kind==2u){ let d=q-vec3f(0.,clamp(q.y,-s.half.y,s.half.y),0.); let l=length(d); return vec4f(turned(s.turn,select(vec3f(1.,0.,0.),d/l,l>1e-9)),l-s.round); }
 let a=abs(q)-s.half; let sg=select(vec3f(-1.),vec3f(1.),q>=vec3f(0.)); let o=max(a,vec3f(0.)); let l=length(o); if(l>1e-9){ return vec4f(turned(s.turn,sg*o/l),l-s.round); }
 let m=max(a.x,max(a.y,a.z)); let n=select(select(vec3f(0.,0.,1.),vec3f(0.,1.,0.),a.y==m),vec3f(1.,0.,0.),a.x==m); return vec4f(turned(s.turn,sg*n),m-s.round); }
`;function l(e,r=new Float32Array(t),n=0){return r.set([...e.at??[0,0,0],0,...e.turn??[0,0,0,1],...e.half??[0,0,0],e.round??0,...e.speed??[0,0,0],e.rub??.8,...e.spin??[0,0,0],1],n),new Uint32Array(r.buffer,r.byteOffset+4*n+12,1)[0]=c[e.kind],r}function d(e,r=64){const n=e.createBuffer({label:"Surroundings",size:4*t*r,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return{buffer:n,most:r,set(a){if(a.length>r)throw Error("Too many shapes: "+a.length);const f=new Float32Array(t*r);a.forEach((s,u)=>l(s,f,t*u)),e.queue.writeBuffer(n,0,f)},destroy:()=>n.destroy()}}export{t as S,d as c,l as p,o as s};
