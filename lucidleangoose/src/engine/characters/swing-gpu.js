// The swing of soft tissue (swing.js) in a compute shader, and from the points of the skin of the volume to any other points that are tied to them. Nothing comes back to the processor.
// Check against the reference: scripts/swing-gpu-check.mjs. Record: docs/people-body/body-sdf.md, "The swing of the soft body".
import { ROUNDS, stepsOf, TENSION, LINEAR_RANGE, surfaceScale } from './swing.js'

// Transpose muscle-major contributions once per rest design. Each invocation
// owns one diagonal/edge entry, including all groups that share that entry.
// The final row is a sentinel so a coefficient with no fibres needs no branch.
export function stiffnessRows({ rest, changes }) {
  const rows = new Uint32Array(2 * (rest.length + 1))
  const base = new Float32Array(rows.buffer)
  const next = new Uint32Array(rest.length)
  for (const { at } of changes) for (const i of at) next[i]++
  let count = 0
  for (let i = 0; i < rest.length; i++) {
    base[2*i] = rest[i]
    rows[2*i+1] = count
    count += next[i]
    next[i] = rows[2*i+1]
  }
  rows[2*rest.length+1] = count
  const terms = new Uint32Array(2 * Math.max(1, count))
  const delta = new Float32Array(terms.buffer)
  changes.forEach(({ at, value }, group) => {
    for (let j = 0; j < at.length; j++) {
      const k = 2 * next[at[j]]++
      terms[k] = group
      delta[k+1] = value[j]
    }
  })
  return { rows, terms }
}

const stiffnessWGSL = `
struct Row { base:f32, start:u32 }
struct Term { group:u32, delta:f32 }
@group(0) @binding(0) var<storage, read> row:array<Row>;
@group(0) @binding(1) var<storage, read> term:array<Term>;
@group(0) @binding(2) var<storage, read> work:array<f32>;
@group(0) @binding(3) var<storage, read_write> result:array<f32>;
@compute @workgroup_size(64) fn assemble(@builtin(global_invocation_id) id:vec3u) {
  let i = id.x;
  if (i >= arrayLength(&result)) { return; }
  var value = row[i].base;
  for (var j = row[i].start; j < row[i+1u].start; j++) {
    let t = term[j];
    let a = work[t.group];
    if (a > 0.) { value += min(a, 1.) * t.delta; }
  }
  result[i] = value;
}`

// Eight wave lanes in free-node order followed by four motion lanes in
// full volume order. No extra storage binding on mobile WebGPU devices.
const WAVE_LANES = 8, STRIDE = 256
// Oriented pairs around each surface sample, in the original SDF volume
// index space. Pack after the skin indices to keep the mobile binding count.
export function skinFans(skin,faces) {
  const fans = new Map(Array.from(skin,i=>[i,[]]))
  for(let i=0;i<(faces?.length??0);i+=3)for(let k=0;k<3;k++){
    fans.get(faces[i+k])?.push(faces[i+(k+1)%3],faces[i+(k+2)%3])
  }
  const rows = Array.from(skin,i=>fans.get(i))
  const data = new Uint32Array(2*skin.length+1+rows.reduce((n,f)=>n+f.length,0))
  data.set(skin)
  let offset=2*skin.length+1
  for(let i=0;i<rows.length;i++){
    data[skin.length+i]=offset
    data.set(rows[i],offset)
    offset+=rows[i].length
  }
  data[2*skin.length]=offset
  return data
}

export const swingWGSL = /* wgsl */ `
struct Step{ h:f32, big:f32, stiff:f32, gain:f32, w:f32, turn:u32, sub:f32, time:f32, first:u32, size:f32, restScale:f32, most:f32, n:u32, skin:u32, pad:vec2u }
struct Node{ rest:vec3f, mass:f32, share:vec4f, bone:vec4u, full:u32, deep:f32, start:u32, end:u32 }
@group(0) @binding(7) var<storage,read> stiffness:array<f32>;
@group(0) @binding(0) var<uniform> S:Step;
@group(0) @binding(1) var<storage,read> node:array<Node>;
@group(0) @binding(2) var<storage,read> edge:array<u32>;
@group(0) @binding(3) var<storage,read_write> state:array<vec4f>;
@group(0) @binding(4) var<storage,read> bones:array<vec4f>; // three rows for each matrix, at the size of the rest pose
@group(0) @binding(5) var<storage,read> skin:array<u32>; // full tissue index
@group(0) @binding(8) var<storage,read_write> field:array<vec4f>;
@group(0) @binding(6) var<storage,read_write> way:array<vec4f>; // of each point of the skin, m in the world; w: 1 / size of the person
const U=0u; const V=1u; const BASE=2u; const WENT=3u; const KICK=4u; const RIGHT=5u; const GUESS=6u;
fn at(lane:u32,i:u32)->u32{ return lane*S.n+i; }
// The rest shape is that of a standing person: her weight is in it. Only the change of direction acts.
// Rotate the standing preload with the material. Each bone has three
// rows, so R * local +Y is the second column in world coordinates.
@compute @workgroup_size(64) fn begin(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n){ return; } let q=node[i]; let p=vec4f(q.rest,1.); var b=vec3f(0.); var up=vec3f(0.);
 for(var k=0u;k<4u;k++){ let m=3u*q.bone[k]; let s=q.share[k]; b+=s*vec3f(dot(bones[m],p),dot(bones[m+1u],p),dot(bones[m+2u],p)); up+=s*vec3f(bones[m].y,bones[m+1u].y,bones[m+2u].y); }
 if(S.first==1u){ state[at(U,i)]=vec4f(0.); state[at(V,i)]=vec4f(0.); state[at(WENT,i)]=vec4f(0.); state[at(BASE,i)]=vec4f(b,0.); return; }
 let was=state[at(WENT,i)]; let now=(b-state[at(BASE,i)].xyz)/S.time; // was.w 0: the bones have no speed yet, they begin at this one
 state[at(KICK,i)]=vec4f(was.w*(was.xyz-now)/S.sub+S.h*9.81*(up-vec3f(0.,1.,0.)),0.); state[at(WENT,i)]=vec4f(now,1.); state[at(BASE,i)]=vec4f(b,0.); }
// (big M + stiff K) v' = M (v + kick) - h K (u + h/4 v)
@compute @workgroup_size(64) fn right(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n){ return; } let q=node[i]; let v=state[at(V,i)].xyz; var s=stiffness[i]*(state[at(U,i)].xyz+.25*S.h*v);
 // See tension() in swing.js. Each directed edge evaluates the same
 // extension, with opposite signs. This persists even when velocity is zero.
 let base=state[at(BASE,i)].xyz;
 for(var j=q.start;j<q.end;j++){
   let e=edge[j]&0x7fffffffu;let k=stiffness[S.n+j];
   s+=k*(state[at(U,e)].xyz+.25*S.h*state[at(V,e)].xyz);
   let edgeNow=state[at(BASE,e)].xyz-base;
   let rest=select(1.,S.restScale,(edge[j]&0x80000000u)!=0u);
   let ratio=rest*distance(q.rest,node[e].rest)/max(length(edgeNow),1e-8);
   s+=min(k,0.)*${TENSION}*clamp(1.-ratio,0.,${LINEAR_RANGE}*ratio)*edgeNow;
 }
 let x=v+state[at(KICK,i)].xyz; state[at(RIGHT,i)]=vec4f(q.mass*x-S.h*s,0.); state[at(GUESS,i)]=vec4f(x,0.); state[at(GUESS+1u,i)]=vec4f(x,0.); }
@compute @workgroup_size(64) fn round(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n){ return; } let q=node[i]; let from_=GUESS+S.turn; let to=at(GUESS+1u-S.turn,i); let d=S.big*q.mass+S.stiff*stiffness[i]; let x=state[at(from_,i)].xyz; var s=vec3f(0.);
 for(var j=q.start;j<q.end;j++){ let e=edge[j]&0x7fffffffu; s+=stiffness[S.n+j]*state[at(from_,e)].xyz; }
 let y=state[to].xyz; state[to]=vec4f(y+S.w*(x+S.gain*((state[at(RIGHT,i)].xyz-S.stiff*s)/d-x)-y),0.); }
@compute @workgroup_size(64) fn finish(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=S.n){ return; } let x=state[at(GUESS,i)].xyz; let v=state[at(V,i)].xyz; var u=state[at(U,i)].xyz+.5*S.h*(v+x); let good=dot(u,u)<1.&&dot(x,x)<1e4; // also false for a number that is none
 state[at(U,i)]=vec4f(select(vec3f(0.),u,good),0.); state[at(V,i)]=vec4f(select(vec3f(0.),x,good),0.); }
// Scatter the motion of free nodes to the original SDF volume order.
// XYZ is in reference metres. W is the available fraction of the wave.
// The volume pass can reduce it to protect adjacent cells.
@compute @workgroup_size(64) fn propose(@builtin(global_invocation_id) g:vec3u){
 let i=g.x; if(i>=S.n){return;}
 let u=state[at(U,i)].xyz;
 let l=length(u); let m=S.most*node[i].deep;
 let scale=m*tanh(min(l/max(m,1e-9),20.))/max(l,1e-12);
 field[node[i].full]=vec4f(select(vec3f(0.),u*scale,l>1e-9),1.);
}
// Every material point, including compliant attachments. Differencing in
// pelvis coordinates removes translation and rotation, including omega x r.
// The solver offset U is in world axes. V alone omits transport by bones.
@compute @workgroup_size(64) fn motion(@builtin(global_invocation_id) g:vec3u){
 let i=g.x; let count=arrayLength(&node);
 if(i>=count){return;}
 let q=node[i];
 var base=vec3f(0.);
 if(i<S.n){
   base=state[at(BASE,i)].xyz;
 }else{
   // Attached nodes have no wave state. Their actual bulk displacement
   // still follows the same validated field as all the free nodes.
   let rest=vec4f(q.rest,1.);
   for(var k=0u;k<4u;k++){
     let m=3u*q.bone[k];
     base+=q.share[k]*vec3f(dot(bones[m],rest),dot(bones[m+1u],rest),dot(bones[m+2u],rest));
   }
 }
 let p=base+field[q.full].xyz;
 let r=p-vec3f(bones[0].w,bones[1].w,bones[2].w);
 let localPos=S.size*(bones[0].xyz*r.x+bones[1].xyz*r.y+bones[2].xyz*r.z);
 let world=S.size*p;
 let inv=select(1./max(S.time,1e-8),0.,S.first==1u);
 let o=at(${WAVE_LANES}u,q.full);
 state[o+2u*count]=vec4f((world-state[o].xyz)*inv,0.);
 state[o+3u*count]=vec4f((localPos-state[o+count].xyz)*inv,0.);
 state[o]=vec4f(world,q.mass);
 state[o+count]=vec4f(localPos,0.);
}
// Publish exactly the field consumed by the internal SDF lattice,
 // including solved movement at compliant bone attachments.
@compute @workgroup_size(64) fn show(@builtin(global_invocation_id) g:vec3u){
 let j=g.x; if(j>=S.skin){return;}
 let i=skin[j];
 way[j]=vec4f(S.size*field[i].xyz,1./S.size);
 // Compare the oriented area vectors with and without the accepted
 // tissue displacement. A rigid turn or translation cancels out.
 let o=at(${WAVE_LANES}u,0u);
 let p=state[o+i].xyz;
 var before=vec3f(0.);
 var after=vec3f(0.);
 for(var k=skin[S.skin+j];k<skin[S.skin+j+1u];k+=2u){
   let a=skin[k]; let b=skin[k+1u];
   let u=state[o+a].xyz-p; let v=state[o+b].xyz-p;
   let du=S.size*(field[a].xyz-field[i].xyz);
   let dv=S.size*(field[b].xyz-field[i].xyz);
   before+=cross(u-du,v-dv);
   after+=cross(u,v);
 }
 // Vector part of the shortest rotation quaternion. Reject degenerate
 // or reversed fans at folded joints where there is no reliable normal.
 let mag=length(before)*length(after);
 let c=dot(before,after);
 var rotation=vec3f(0.);
 if(mag>1e-16 && c>0.){
   rotation=cross(before,after)*inverseSqrt(2.*mag*(mag+c))*smoothstep(0.,.25,c/mag);
 }
 way[S.skin+j]=vec4f(rotation,0.);
}
`
export const spreadWGSL = /* wgsl */ `
@group(0) @binding(0) var<storage,read> way:array<vec4f>; @group(0) @binding(1) var<storage,read> tie:array<vec4u>; @group(0) @binding(2) var<storage,read_write> to:array<vec4f>;
@compute @workgroup_size(64) fn spread(@builtin(global_invocation_id) g:vec3u){ let i=g.x; if(i>=arrayLength(&tie)){ return; } let t=tie[i]; let s=unpack4x8unorm(t.z); to[i]=vec4f(1000.*way[0].w*(way[t.x&0xffffu].xyz*s.x+way[t.x>>16u].xyz*s.y+way[t.y&0xffffu].xyz*s.z+way[t.y>>16u].xyz*s.w),0.);
 let count=arrayLength(&tie);
 if(arrayLength(&to)>=2u*count){
   let off=arrayLength(&way)/2u;
   to[count+i]=way[off+(t.x&0xffffu)]*s.x+way[off+(t.x>>16u)]*s.y+
               way[off+(t.y&0xffffu)]*s.z+way[off+(t.y>>16u)]*s.w;
 }
}
`
/** tables: swingTables (or a copy from a thread). skin: for each point the node of the volume. */
export async function createSwingGpu(device, tables, skin, recruitment = null, sharedBones = null) {
  const U = GPUBufferUsage, { N, nodes: count } = tables, buffer = (label, size, usage) => device.createBuffer({ label: 'Swing · ' + label, size, usage: usage | U.COPY_DST }), put = (b, d) => { device.queue.writeBuffer(b, 0, d); return b }
  const nodes = buffer('nodes', 64 * count, U.STORAGE), edges = buffer('edges', 4 * tables.to.length, U.STORAGE), state = buffer('state', 16 * (WAVE_LANES * N + 4 * count), U.STORAGE | U.COPY_SRC), matrices = 1 + tables.index.reduce((a, b) => Math.max(a, b), 0), bones = sharedBones ?? buffer('bones', 48 * matrices, U.STORAGE), way = buffer('way', 32 * skin.length, U.STORAGE | U.COPY_SRC), most = 1 + ROUNDS, steps = buffer('steps', STRIDE * most, U.UNIFORM)
  if (bones.size < 48 * matrices) throw Error('Incomplete surface bone palette')
  const fans = skinFans(skin,tables.faces)
  const points = put(buffer('skin', fans.byteLength, U.STORAGE), fans)
  const field = buffer('node displacement', 16 * tables.nodes, U.STORAGE | U.COPY_SRC)
  const assemble = await device.createComputePipelineAsync({
    label: 'Swing · activation', layout: 'auto',
    compute: { module: device.createShaderModule({ code: stiffnessWGSL }), entryPoint: 'assemble' },
  })
  const stiffness = buffer('stiffness', 4 * tables.rest.length, U.STORAGE)
  const restWork = new Float32Array(Math.max(1, tables.changes.length))
  if (recruitment && recruitment.size !== restWork.byteLength) throw Error('Mismatched tissue recruitment')
  const active = recruitment ?? buffer('activation', restWork.byteLength, U.STORAGE)
  const packed = stiffnessRows(tables)
  const rows = buffer('rest coefficients', packed.rows.byteLength, U.STORAGE)
  const terms = buffer('muscle contributions', packed.terms.byteLength, U.STORAGE)
  const activation = device.createBindGroup({
    layout: assemble.getBindGroupLayout(0),
    entries: [rows, terms, active, stiffness].map((buffer, binding) => ({ binding, resource: { buffer } })),
  })
  let span = null
  /** Again after a change of the body. */
  function fill(t, data = stiffnessRows(t)) {
    if (data.rows.byteLength !== rows.size || data.terms.byteLength !== terms.size ||
        t.changes.length !== tables.changes.length || t.N !== N || t.nodes !== count) throw Error('Swing topology changed')
    span = t.span
    const f = new Float32Array(16 * count), u = new Uint32Array(f.buffer)
    // Keep the wave adjacency indices unchanged. Append the attached
    // samples after them. Each writes to its own original volume index.
    let attached = N
    for (let j = 0; j < count; j++) {
      const i = t.free[j] < 0 ? attached++ : t.free[j], o = 16 * i
      for (let c = 0; c < 3; c++) f[o + c] = t.place[3 * j + c]
      f[o + 3] = t.fullMass[j]
      for (let k = 0; k < 4; k++) {
        f[o + 4 + k] = t.share[4 * j + k]
        u[o + 8 + k] = t.index[t.bone[4 * j + k]]
      }
      u[o + 12] = j
      if (i >= N) continue
      f[o + 13] = t.deep[j] * t.stretch[j]
      u[o + 14] = t.start[i]
      u[o + 15] = t.start[i + 1]
    }
    put(rows, data.rows); put(terms, data.terms)
    // The boundary bit travels with each neighbour, using the existing
    // storage binding. Both the force and solve passes mask the index.
    put(nodes, f); put(edges, t.to.map((id,j)=>id | (t.shell[j]<<31)))
  }
  fill(tables, packed)
  const V = GPUShaderStage.COMPUTE, layout = device.createBindGroupLayout({ entries: ['uniform', 'read-only-storage', 'read-only-storage', 'storage', 'read-only-storage', 'read-only-storage', 'storage', 'read-only-storage', 'storage'].map((type, binding) => ({ binding, visibility: V, buffer: { type, hasDynamicOffset: !binding } })) }), pipelineLayout = device.createPipelineLayout({ bindGroupLayouts: [layout] }), module = device.createShaderModule({ label: 'Swing', code: swingWGSL }), pipe = {}
  await Promise.all(['begin', 'right', 'round', 'finish', 'propose', 'motion', 'show'].map(async (entryPoint) => { pipe[entryPoint] = await device.createComputePipelineAsync({ label: 'Swing · ' + entryPoint, layout: pipelineLayout, compute: { module, entryPoint } }) }))
  const spread = await device.createComputePipelineAsync({ label: 'Swing · spread', layout: 'auto', compute: { module: device.createShaderModule({ code: spreadWGSL }), entryPoint: 'spread' } })
  const group = device.createBindGroup({ layout, entries: [{ buffer: steps, size: 64 }, nodes, edges, state, bones, points, way, stiffness, field].map((b, binding) => ({ binding, resource: b.size === 64 && b.buffer ? b : { buffer: b } })) }), words = new ArrayBuffer(STRIDE * most), ties = [], copies = []; let fresh = true
  let restScale=1
  const encode = (work, predict = false) => {
    const cmd = device.createCommandEncoder({ label: 'Swing' })
    if (predict) cmd.clearBuffer(field)
    if (work) { const pass = cmd.beginComputePass({ label: 'Swing' }); work(pass); pass.end() }
    if (predict) { device.queue.submit([cmd.finish()]); return }
    if (ties.length) { const pass = cmd.beginComputePass({ label: 'Swing · spread' }); pass.setPipeline(spread); for (const t of ties) { pass.setBindGroup(0, t.group); pass.dispatchWorkgroups(Math.ceil(t.count / 64)) } pass.end() } for (const c of copies) {
      cmd.copyBufferToBuffer(way, 0, c.buffer, c.offset, 16 * skin.length)
      if(c.rotation!=null) cmd.copyBufferToBuffer(way,16*skin.length,c.buffer,c.rotation,16*skin.length)
    }
    device.queue.submit([cmd.finish()])
  }
  return {
    // Reference-volume kg in world.w, already accounted for by the rigid
    // segment masses. GPU clients can bind the state and index from first.
    motion: { buffer: state, first: WAVE_LANES * N, count },
    way, field, fill, again: () => encode(null),
    setSurfaceScale(value) { restScale=surfaceScale(value) },
    /** node (4 x uint16) and share (4 x unorm8) of points: their swing, in mm at the size of the rest pose, goes to the buffer `to` (vec4f each) after each step. -> take it away again */
    tie({ node, share }, to) { const count = share.length / 4, d = new Uint32Array(4 * count), a = new Uint32Array(node.buffer, node.byteOffset, 2 * count), b = new Uint32Array(share.buffer, share.byteOffset, count); for (let i = 0; i < count; i++) d.set([a[2 * i], a[2 * i + 1], b[i], 0], 4 * i); const from = put(buffer('ties', d.byteLength, U.STORAGE), d), t = { count, group: device.createBindGroup({ layout: spread.getBindGroupLayout(0), entries: [way, from, to].map((b, binding) => ({ binding, resource: { buffer: b } })) }) }; ties.push(t); return () => { ties.splice(ties.indexOf(t), 1); from.destroy() } },
    /** The swing of all points of the skin also to this buffer, at this place, after each step. */
    copy(to, offset, rotation=null) { copies.push({ buffer: to, offset, rotation }) },
    /** A shared normalized rig needs only its actor scale. Standalone
     * clients can still supply world matrices. First clears pose history. */
    step(time, palette, { first = false, work = null, volume = null, size = Math.hypot(palette[0], palette[4], palette[8]) } = {}) {
      if (!sharedBones) put(bones, Float32Array.from(palette.subarray(0, 12 * matrices), (v) => v / size))
      first ||= fresh; if (!first && !(time > 0)) return; fresh = false
      if (work && work.length !== tables.changes.length) throw Error('Invalid muscle group count')
      if (!recruitment) put(active, work ?? restWork)
      // Limit the elastic integration horizon during a stall, but use
      // actual elapsed simulation time for velocities and impulses.
      const s = stepsOf(Math.min(.05, time || 1 / 60), tables.values, span), f = new Float32Array(words), u = new Uint32Array(words), one = (k, w, turn, begin) => { const o = (STRIDE / 4) * k; f.set([s.h, s.big, s.stiff, s.gain, w], o); u[o + 5] = turn; f[o + 6] = s.sub; f[o + 7] = time; u[o + 8] = begin; f[o + 9] = size; f[o + 10] = restScale; f[o + 11] = tables.values.most; u[o + 12] = N; u[o + 13] = skin.length }
      one(0, 0, 0, +first); s.w.forEach((w, k) => one(1 + k, w, k & 1, 0)); device.queue.writeBuffer(steps, 0, words, 0, STRIDE * (1 + ROUNDS))
      const go = (pass, name, k = 0, count = N) => {
        pass.setPipeline(pipe[name])
        pass.setBindGroup(0, group, [STRIDE * k])
        pass.dispatchWorkgroups(Math.ceil(count / 64))
      }
      encode((pass) => {
        pass.setPipeline(assemble)
        pass.setBindGroup(0, activation)
        pass.dispatchWorkgroups(Math.ceil(tables.rest.length / 64))
        go(pass,'begin')
        if (!first) for (let i = 0; i < s.sub; i++) {
          go(pass,'right')
          for (let k = 0; k < ROUNDS; k++) go(pass,'round',1+k)
          go(pass,'finish')
        }
        go(pass,'propose')
      },true)
      // Submission order is the barrier. Never map the field on the host.
      volume?.update(time,first)
      encode(pass=>{
        go(pass,'motion',0,count)
        go(pass,'show',0,skin.length)
      })
    },
    // Diagnostic readback of the four full-volume motion lanes.
    async readMotion() {
      const size = 64 * count
      const read = device.createBuffer({ size, usage: U.COPY_DST | U.MAP_READ })
      const cmd = device.createCommandEncoder()
      cmd.copyBufferToBuffer(state, 16 * WAVE_LANES * N, read, 0, size)
      device.queue.submit([cmd.finish()])
      try {
        await read.mapAsync(GPUMapMode.READ)
        const data = new Float32Array(read.getMappedRange().slice(0))
        const lane = i => data.subarray(4*count*i, 4*count*(i+1))
        return { count, world: lane(0), body: lane(1), worldVelocity: lane(2), bodyVelocity: lane(3) }
      } finally { read.destroy() }
    },
    /** For checks: the swing of the points of the skin, 4 numbers each, m in the world. */
    async read(rotation=false) { const b = device.createBuffer({ size: way.size/2, usage: U.COPY_DST | U.MAP_READ }), c = device.createCommandEncoder(); c.copyBufferToBuffer(way, rotation?b.size:0, b, 0, b.size); device.queue.submit([c.finish()]); await b.mapAsync(GPUMapMode.READ); const d = new Float32Array(b.getMappedRange().slice(0)); b.destroy(); return d },
    destroy() { for (const b of [nodes, edges, state, way, steps, points, stiffness, rows, terms, field]) b.destroy(); if (!sharedBones) bones.destroy(); if (!recruitment) active.destroy() },
  }
}
