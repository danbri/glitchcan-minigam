// Muscles held under the skin form of the pose, on the GPU: a corner of a muscle cell may not come nearer to the form than it was at rest, less SLACK. So the fat keeps
// its thickness, and tissue and skin agree. Same rule with numbers only: scripts/layers/join-check.py. Record: docs/people-body/body-sdf.md, "Join of tissue and skin form".
import { COUNT, NEED, airWGSL, bendWGSL, field, poseSuit, posed } from '../ana/suit-body.js'

/** mm. The pull is whole down to NEAR below the skin at rest, and nothing at FAR. INSIDE: the middles of the cells stay so far inside. MOST: the greatest move. */
export const JOIN = Object.freeze({ slack: 2.5, soft: 1, near: 20, far: 70, inside: 2, most: 30 })
const POINTS = 7 // for each cell: its middle and the middles of its faces

export const joinWGSL = (corners, cells) => field + bendWGSL + airWGSL + /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read_write> rest:array<vec4f>;   // m, and the depth under the form at rest, mm
@group(0) @binding(2) var<storage,read_write> middle:array<f32>;   // depth of the middles at rest, mm
@group(0) @binding(3) var<storage,read> cells:array<u32>;
@group(0) @binding(4) var<storage,read_write> shift:array<vec4f>;  // the move of each corner, mm; then the push of each cell and its size
@group(0) @binding(5) var<storage,read_write> strongest:array<atomic<u32>>;
const CORNERS=${corners}u; const CELLS=${cells}u; const ALL=${2 * corners}u; const BOTH=${2 * cells}u;
/** Way out and distance, from four values round the place. One call of body() in the code: more of them take long to compile. */
fn slope(q:vec3f)->vec4f{ var g=vec4f(1e-9,0.,0.,0.); for(var i=0u;i<4u;i++){ let k=vec3f(select(-1.,1.,i==0u||i==3u),select(-1.,1.,i>=2u),select(-1.,1.,i==1u||i==3u)); let v=body(q+k*1.5); g+=vec4f(k*v,v*.25); } return vec4f(normalize(g.xyz),g.w); }
fn fade(deep:f32)->f32{ return 1.-smoothstep(${JOIN.near.toFixed(1)},${JOIN.far.toFixed(1)},deep); }
/** Where the form has a surface: not the head, the hands and the toes. There the depth gets a large number, which switches the pull off. */
fn held(r:vec3f)->f32{ return smoothstep(.09,.12,r.y)*(1.-smoothstep(1.41,1.44,r.y))*select(smoothstep(.86,.89,r.y),1.,abs(r.z)<.17); }
fn cornerOf(c:u32,k:u32)->u32{ return cells[8u*(c%CELLS)+k]+select(0u,CORNERS,c>=CELLS); }
fn share(j:u32,k:u32)->f32{ var u=vec3f(.5); if(j>0u){ u[(j-1u)/2u]=f32((j-1u)&1u); } let w=select(1.-u,u,vec3<bool>((k&1u)!=0u,(k&2u)!=0u,(k&4u)!=0u)); return w.x*w.y*w.z; }
/** The breath goes on after the join, and the form of the pose is without it: so it is taken off first and comes back at the end. Its share as in wallWays() of breathing.js. */
fn aired(i:u32)->vec3f{ let r=rest[i].xyz; return airWay(r*1000.,1.-smoothstep(.125,.165,abs(r.z)))*S[0].w*.001; }
fn now(i:u32)->vec3f{ return places[i].xyz*1000./S[0].w+shift[i].xyz; }
@compute @workgroup_size(64) fn restCorners(@builtin(global_invocation_id) g:vec3u){ if(g.x>=ALL){return;} let r=rest[g.x].xyz; rest[g.x].w=-body(r*1000.)+500.*(1.-held(r)); }
@compute @workgroup_size(32) fn restMiddles(@builtin(global_invocation_id) g:vec3u){ if(g.x>=BOTH){return;} for(var j=0u;j<${POINTS}u;j++){ var p=vec3f(0.); for(var k=0u;k<8u;k++){ p+=share(j,k)*rest[cornerOf(g.x,k)].xyz; } middle[${POINTS}u*g.x+j]=-body(p*1000.)+500.*(1.-held(p)); } }
@compute @workgroup_size(64) fn pull(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=ALL){return;} atomicStore(&strongest[g.x],0u); places[g.x]=vec4f(places[g.x].xyz-aired(g.x),places[g.x].w); let from_=places[g.x].xyz*1000./S[0].w; let deep=rest[g.x].w; let w=fade(deep); var q=from_;
 for(var i=0;i<2&&w>0.;i++){ let v=slope(q); let x=(deep+v.w-${JOIN.slack.toFixed(1)})/${JOIN.soft.toFixed(1)}; let go=select(log(1.+exp(min(x,30.))),x,x>30.)*${JOIN.soft.toFixed(1)}*w; if(go<.02){break;} q-=v.xyz*go; }
 let m=q-from_; shift[g.x]=vec4f(m*min(1.,${JOIN.most.toFixed(1)}/max(length(m),1e-6)),0.); }
@compute @workgroup_size(32) fn middles(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=BOTH){return;} var best=0.; var spot=vec3f(0.); var at:array<vec3f,8>; for(var k=0u;k<8u;k++){ at[k]=now(cornerOf(g.x,k)); }
 for(var j=0u;j<${POINTS}u;j++){ let deep=middle[${POINTS}u*g.x+j]; let w=fade(deep); if(w<=0.){continue;} var p=vec3f(0.); for(var k=0u;k<8u;k++){ p+=share(j,k)*at[k]; } let go=clamp(body(p)+min(deep,${JOIN.inside.toFixed(1)}),0.,${JOIN.most.toFixed(1)})*w; if(go>best){ best=go; spot=p; } }
 if(best<.05){return;} shift[ALL+g.x]=vec4f(-slope(spot).xyz*best,best); let mark=(u32(best*100.)<<17u)|g.x; for(var k=0u;k<8u;k++){ atomicMax(&strongest[cornerOf(g.x,k)],mark); } }
@compute @workgroup_size(64) fn settle(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=ALL){return;} var m=shift[g.x].xyz; let mark=atomicLoad(&strongest[g.x]); if(mark>0u){ m+=shift[ALL+(mark&131071u)].xyz; } m*=min(1.,${JOIN.most.toFixed(1)}/max(length(m),1e-6)); places[g.x]=vec4f(places[g.x].xyz+m*S[0].w*.001+aired(g.x),places[g.x].w); }
`
/** device; places, cells: buffers of muscle-bodies.js; rest: both sides, 4 numbers for each corner, m; count: { corners, cells } of one side. */
export async function createSkinJoin({ device }, { places, cells, rest, count }) {
  if (2 * count.cells >= 1 << 17) throw Error('Too many cells for the join with the skin')
  const U = GPUBufferUsage, make = (label, size) => device.createBuffer({ label: 'Join · ' + label, size, usage: U.STORAGE | U.COPY_DST }), at = make('rest', rest.byteLength), form = make('form', 16 * COUNT), still = make('form at rest', 16 * COUNT)
  device.queue.writeBuffer(at, 0, rest); const straight = new Float32Array(12 * 110); for (let b = 0; b < 110; b++) straight.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * b); device.queue.writeBuffer(still, 0, poseSuit(straight))
  const module = device.createShaderModule({ label: 'Join of tissue and skin', code: joinWGSL(count.corners, count.cells) }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Join ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message)
  const C = GPUShaderStage.COMPUTE, layouts = [device.createBindGroupLayout({ entries: ['storage', 'storage', 'storage', 'read-only-storage', 'storage', 'storage'].map((type, binding) => ({ binding, visibility: C, buffer: { type } })) }), device.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: { type: 'read-only-storage' } }] })], layout = device.createPipelineLayout({ bindGroupLayouts: layouts })
  const [restCorners, restMiddles, pull, middles, settle] = await Promise.all(['restCorners', 'restMiddles', 'pull', 'middles', 'settle'].map((entryPoint) => device.createComputePipelineAsync({ label: 'Join · ' + entryPoint, layout, compute: { module, entryPoint } })))
  const data = device.createBindGroup({ layout: layouts[0], entries: [places, at, make('middles', 8 * count.cells * POINTS), cells, make('moves', 32 * (count.corners + count.cells)), make('strongest', 8 * count.corners)].map((buffer, binding) => ({ binding, resource: { buffer } })) }), shape = (buffer) => device.createBindGroup({ layout: layouts[1], entries: [{ binding: 0, resource: { buffer } }] }), groups = { still: shape(still), now: shape(form) }
  const run = (cmd, group, steps) => { const pass = cmd.beginComputePass({ label: 'Join of tissue and skin' }); pass.setBindGroup(0, data); pass.setBindGroup(1, group); for (const [pipeline, n] of steps) { pass.setPipeline(pipeline); pass.dispatchWorkgroups(n) } pass.end() }, corners = Math.ceil((2 * count.corners) / 64), many = Math.ceil((2 * count.cells) / 32), numbers = new Float32Array(4 * COUNT)
  { const cmd = device.createCommandEncoder(); run(cmd, groups.still, [[restCorners, corners], [restMiddles, many]]); device.queue.submit([cmd.finish()]) }
  let fresh = false
  return {
    /** matrices: the bones of the figure for this picture, as for the skin. air: the breath that is in the places of the muscles. */
    update(matrices, air = 0, surfacePose = null) {
      if (surfacePose) surfacePose.request(form)
      else device.queue.writeBuffer(form, 0, posed(matrices, numbers, NEED, air))
      fresh = true
    },
    /** Before the passes of a picture, once for each update. */
    place(cmd) { if (!fresh) return; fresh = false; run(cmd, groups.now, [[pull, corners], [middles, many], [settle, corners]]) },
  }
}
