const _=`
@group(0) @binding(0) var<storage,read> v:array<f32>;
@group(0) @binding(1) var<storage,read_write> muscles:array<vec2f>;

fn stride(b:u32,j:u32,i:u32)->f32{
 let p=b+16u;
 let t=v[b+1u]; let ramp=min(t/.36,1.);
 let left=j>=23u || (j>=13u && j<17u);
 let side=select(1.,-1.,left);
 let x=v[b+9u]*side; let y=v[b+10u]*side;
 let q=v[i]; let dq=v[i+1u]; let extra=v[i+3u];
 if(j==3u || j==13u){return extra+ramp*24.*(.1-v[p+23u]*x-q);}
 if(j==6u || j==16u){return extra+ramp*14.*(1.4-q);}
 if(j<17u || j>=29u){return extra;}
 let lateral=side*(v[b+4u]*v[p+16u]+v[b+6u]*v[p+17u]);
 let load=v[b+select(7u,8u,left)];
 var servo:vec3f;
 switch ((j-17u)%6u){
  case 0u: { servo=vec3f(v[p+1u]+v[p+2u]*x+v[p+3u]*y+v[p+13u]*(v[b+3u]-v[p+14u])+v[p+15u]*v[b+5u],v[p+11u],v[p+12u]); }
  case 1u: { servo=vec3f(v[p+18u]+lateral,300.,26.); }
  case 2u: { servo=vec3f(0.,70.,6.); }
  case 3u: { servo=vec3f(max(0.,v[p+4u]+v[p+5u]*x+v[p+6u]*y+v[p+7u]*v[b+11u]),v[p+19u],v[p+20u]); }
  case 4u: { servo=vec3f(v[p+8u]+v[p+9u]*x+v[p+10u]*y,v[p+21u],6.); }
  default: { servo=vec3f(lateral,75.,5.); }
 }
 return ramp*(servo.y*(servo.x-q)-servo.z*dq-v[i+8u]*(1.-v[p+22u]*load));
}

fn goal(row:u32, k:u32, f:f32)->f32{ return mix(v[row+k-9u],v[row+k],f); }
fn rise(b:u32,j:u32,i:u32)->f32{
 let guard=v[i+2u];
 if(j>=31u || (j>=7u && j<13u)){return guard;}
 let t=v[b+1u]; var dt=t;
 var row=b+16u; var stage=0u;
 for(;stage<4u;stage++){
  if(dt<v[row]){break;}
  dt-=v[row];row+=9u;
 }
 if(stage==4u && v[b+3u]==0.){dt=0.;}
 let w=select(smoothstep(0.,.65*v[row],dt),1.,stage==0u);
 let asym=goal(row,8u,w)*v[b+2u]*select(1.,-1.,j>=23u);
 let k=select(j,j-10u,j>=13u && j<17u);
 let axis=select(k,k-6u,k>=23u && k<29u);
 var servo:vec3f;
 switch axis{
  case 0u: {servo=vec3f(goal(row,1u,w),340.,28.);}
  case 1u: {servo=vec3f(0.,180.,18.);}
  case 2u: {servo=vec3f(0.,90.,9.);}
  case 3u: {servo=vec3f(goal(row,5u,w),80.,6.);}
  case 4u: {servo=vec3f(goal(row,7u,w),75.,6.);}
  case 5u: {servo=vec3f(0.,20.,1.8);}
  case 6u: {servo=vec3f(goal(row,6u,w),45.,3.);}
  case 17u: {servo=vec3f(goal(row,2u,w)+asym,490.,29.);}
  case 18u: {servo=vec3f(.11,210.,16.);}
  case 19u: {servo=vec3f(0.,90.,6.);}
  case 20u: {servo=vec3f(goal(row,3u,w)-.6*asym,420.,23.);}
  case 21u: {servo=vec3f(goal(row,4u,w),190.,8.);}
  case 22u: {servo=vec3f(0.,100.,4.);}
  case 29u: {servo=vec3f(.33,28.,2.5);}
  default: {servo=vec3f(0.,12.,1.);}
 }
 let effort=servo.y*(clamp(servo.x,v[i+6u],v[i+7u])-v[i])-servo.z*v[i+1u];
 return mix(guard,effort,min(t/.08,1.));
}
@compute @workgroup_size(128)
fn control(@builtin(workgroup_id) group:vec3u,@builtin(local_invocation_index) j:u32){
 if(j>=71u){return;}
 let b=group.x*703u; let i=b+64u+9u*j;
 var reflex=v[i+2u]; var extra=v[i+3u];
 if(v[b]==1.){extra=stride(b,j,i);}
 if(v[b]==2.){reflex=rise(b,j,i);}
 let tau=reflex+extra;
 let capacity=vec2f(v[i+4u],v[i+5u]);
 muscles[group.x*71u+j]=min(vec2f(1.),vec2f(.02)+max(vec2f(0.),vec2f(tau,-tau))/max(capacity,vec2f(1e-20)));
}`;async function A(t,a=16){if(!Number.isInteger(a)||a<1||a>t.limits.maxComputeWorkgroupsPerDimension)throw RangeError("Invalid motor batch capacity");const k=t.createShaderModule({code:_,label:"Ana · muscle control"}),j=await t.createComputePipelineAsync({layout:"auto",compute:{module:k,entryPoint:"control"}}),v=GPUBufferUsage,n=568,m=(e,c)=>t.createBuffer({size:e*a,usage:c}),w=m(703*4,v.STORAGE|v.COPY_DST),d=m(n,v.STORAGE|v.COPY_SRC),i=m(n,v.MAP_READ|v.COPY_DST),E=t.createBindGroup({layout:j.getBindGroupLayout(0),entries:[w,d].map((e,c)=>({binding:c,resource:{buffer:e}}))}),x=new Float32Array(a*703);let l=!1,y=!1;return{async step(e,c=!1,g=null){if(y||l)throw Error("GPU motor batch unavailable");const u=e.length;if(!u||u>a||new Set(e).size!==u||e.some(f=>!f.gpu_supported()))throw Error("Expected distinct locomotion controllers with no tick pending");l=!0;try{for(const[r,s]of e.entries()){const o=s.gpu_begin(c);if(!o)throw Error("Motor rejected tick");x.set(new Float32Array(s.memory.buffer,o,703),r*703)}t.queue.writeBuffer(w,0,x,0,u*703);const f=t.createCommandEncoder(),p=f.beginComputePass();p.setPipeline(j),p.setBindGroup(0,E),p.dispatchWorkgroups(u),p.end(),f.copyBufferToBuffer(d,0,i,0,u*n),t.queue.submit([f.finish()]),await i.mapAsync(GPUMapMode.READ,0,u*n);const h=new Float32Array(i.getMappedRange(0,u*n));if(!h.every(r=>r>=0&&r<=1))throw Error("Invalid muscle excitation");for(const[r,s]of e.entries()){const o=s.gpu_output();if(!o)throw Error("Motor changed during tick");new Float32Array(s.memory.buffer,o,142).set(h.subarray(r*2*71,(r+1)*2*71))}let b=0;for(const[r,s]of e.entries()){const o=s.gpu_commit();if(o<0)throw Error("Motor rejected command");b=Math.max(b,o),g&&(g[r]=Math.max(g[r]||0,o))}return b}finally{i.mapState==="mapped"&&i.unmap(),l=!1}},close(){if(l)throw Error("Motor tick in progress");y=!0;for(const e of[w,d,i])e.destroy()}}}export{A as motorBatch,_ as motorWGSL};
