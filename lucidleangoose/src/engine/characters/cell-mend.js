// Muscle cells that a movement presses flat or turns over, put right on the GPU: a turned cell shows as a dark hole. Each bad cell pulls its eight corners half the way to its own
// shape at rest, turned as the cell is; the bad cells at a corner share the move. Good cells are not touched. Same rule with numbers: scripts/layers/mend-check.py.
// Record: docs/people-body/body-sdf.md, "Cells that turn over".

/** low: a cell is bad when the volume at one of its corners is less than this part of rest. mix: part of the shape at rest in the goal. least: below this volume the goal is the shape at rest. */
export const MEND = Object.freeze({ low: 0.15, mix: 0.5, least: 0.12, rounds: 8, turns: 12 })

export const mendWGSL = (corners, cells) => /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> places:array<vec4f>; // m, both sides
@group(0) @binding(1) var<storage,read> rest:array<vec4f>;         // m
@group(0) @binding(2) var<storage,read> cells:array<u32>;
@group(0) @binding(3) var<storage,read_write> sums:array<atomic<i32>>; // for each corner: the moves of its bad cells, and their number
@group(0) @binding(4) var<uniform> size:vec4f; // x: the scale of the figure
const CORNERS=${corners}u; const CELLS=${cells}u; const FINE=1048576.;
fn cornerOf(c:u32,k:u32)->u32{ return cells[8u*(c%CELLS)+k]+select(0u,CORNERS,c>=CELLS); }
/** The nearest turn of a matrix, by small steps from the frame of its first two columns. */
fn turnOf(m:mat3x3f)->mat3x3f{
 let a=m[0]/max(length(m[0]),1e-9); var b=m[1]-a*dot(a,m[1]); b/=max(length(b),1e-9); var r=mat3x3f(a,b,cross(a,b));
 for(var i=0;i<${MEND.turns};i++){ let w=(cross(r[0],m[0])+cross(r[1],m[1])+cross(r[2],m[2]))/(abs(dot(r[0],m[0])+dot(r[1],m[1])+dot(r[2],m[2]))+1e-6); let t=length(w); if(t<1e-5){break;} let u=w/t; let c=cos(t); let s=sin(t); for(var k=0;k<3;k++){ let v=r[k]; r[k]=v*c+cross(u,v)*s+u*(dot(u,v)*(1.-c)); } }
 return r; }
@compute @workgroup_size(32) fn look(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CELLS){return;} var p:array<vec3f,8>; var mid=vec3f(0.); for(var k=0u;k<8u;k++){ p[k]=places[cornerOf(g.x,k)].xyz/size.x; mid+=p[k]*.125; }
 let r0=rest[cornerOf(g.x,0u)].xyz; let side=rest[cornerOf(g.x,7u)].xyz-r0; var least=9.;
 for(var k=0u;k<8u;k++){ let x=(p[k|1u]-p[k&6u])/side.x; let y=(p[k|2u]-p[k&5u])/side.y; let z=(p[k|4u]-p[k&3u])/side.z; least=min(least,dot(x,cross(y,z))); }
 if(!(least<${MEND.low})){return;}
 var m=mat3x3f(vec3f(0.),vec3f(0.),vec3f(0.)); for(var k=0u;k<8u;k++){ let q=(p[k]-mid)*.25; m[0]+=q*select(-1.,1.,(k&1u)!=0u)/side.x; m[1]+=q*select(-1.,1.,(k&2u)!=0u)/side.y; m[2]+=q*select(-1.,1.,(k&4u)!=0u)/side.z; }
 let turn=turnOf(m); var goal=turn*${MEND.mix}+m*${(1 - MEND.mix).toFixed(2)}; if(determinant(goal)<${MEND.least}){ goal=turn; }
 for(var k=0u;k<8u;k++){ let u=(vec3f(select(0.,1.,(k&1u)!=0u),select(0.,1.,(k&2u)!=0u),select(0.,1.,(k&4u)!=0u))-.5)*side; let go=vec3i(clamp(mid+goal*u-p[k],vec3f(-.2),vec3f(.2))*FINE); let i=4u*cornerOf(g.x,k); atomicAdd(&sums[i],go.x); atomicAdd(&sums[i+1u],go.y); atomicAdd(&sums[i+2u],go.z); atomicAdd(&sums[i+3u],1); } }
@compute @workgroup_size(64) fn shiftAll(@builtin(global_invocation_id) g:vec3u){
 if(g.x>=2u*CORNERS){return;} let i=4u*g.x; let n=atomicExchange(&sums[i+3u],0); if(n==0){return;} let go=vec3f(f32(atomicExchange(&sums[i],0)),f32(atomicExchange(&sums[i+1u],0)),f32(atomicExchange(&sums[i+2u],0)))/(FINE*f32(n)); places[g.x]=vec4f(places[g.x].xyz+go*size.x,places[g.x].w); }
`
/** device; places, cells: buffers of muscle-bodies.js; rest: both sides, 4 numbers for each corner, m; count: { corners, cells } of one side. */
export async function createCellMend({ device }, { places, cells, rest, count }) {
  const U = GPUBufferUsage, make = (label, size, usage) => device.createBuffer({ label: 'Cells · ' + label, size, usage: usage | U.COPY_DST }), at = make('rest', rest.byteLength, U.STORAGE), size = make('scale', 16, U.UNIFORM), one = new Float32Array([1, 0, 0, 0]); device.queue.writeBuffer(at, 0, rest); device.queue.writeBuffer(size, 0, one)
  const module = device.createShaderModule({ label: 'Cells that turn over', code: mendWGSL(count.corners, count.cells) }), wrong = (await module.getCompilationInfo()).messages.find((m) => m.type === 'error'); if (wrong) throw Error('Cells ' + wrong.lineNum + ':' + wrong.linePos + ' ' + wrong.message)
  const layout = device.createBindGroupLayout({ entries: ['storage', 'read-only-storage', 'read-only-storage', 'storage', 'uniform'].map((type, binding) => ({ binding, visibility: GPUShaderStage.COMPUTE, buffer: { type } })) })
  const [look, move] = await Promise.all(['look', 'shiftAll'].map((entryPoint) => device.createComputePipelineAsync({ label: 'Cells · ' + entryPoint, layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }), compute: { module, entryPoint } })))
  const group = device.createBindGroup({ layout, entries: [places, at, cells, make('moves', 32 * count.corners, U.STORAGE), size].map((buffer, binding) => ({ binding, resource: { buffer } })) }); let fresh = false
  return {
    /** matrices: the bones of the figure or of the layers; only the scale counts. */
    update(M) { const k = Math.hypot(M[0], M[4], M[8]); if (Math.abs(k - one[0]) > 1e-6) { one[0] = k; device.queue.writeBuffer(size, 0, one) } fresh = true },
    /** Before the passes of a picture, once for each update, after the join. */
    place(cmd) { if (!fresh) return; fresh = false; const pass = cmd.beginComputePass({ label: 'Cells that turn over' }); pass.setBindGroup(0, group); for (let i = 0; i < MEND.rounds; i++) { pass.setPipeline(look); pass.dispatchWorkgroups(Math.ceil((2 * count.cells) / 32)); pass.setPipeline(move); pass.dispatchWorkgroups(Math.ceil((2 * count.corners) / 64)) } pass.end() },
  }
}
