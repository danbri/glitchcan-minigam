// The solid things round the characters, one list in one buffer for every solver on the GPU: ground, boxes, balls, capsules, each one can move. m, in the world.
// Record: docs/character-physics-gpu.md.

export const KINDS = Object.freeze({ ground: 0, box: 1, capsule: 2 }) // a ball is a capsule without length
export const SHAPE_FLOATS = 20
/** WGSL: the list and the way out of the nearest shape. binding: its number in the group. */
export const surroundingsWGSL = (binding, group = 0) => /* wgsl */ `
struct Shape{ at:vec3f, kind:u32, turn:vec4f, half:vec3f, round:f32, speed:vec3f, rub:f32, spin:vec3f, on:f32 } // turn: x y z w; ground: turn takes +y to its normal; capsule: along y, half.y long
@group(${group}) @binding(${binding}) var<storage,read> shapes:array<Shape>;
fn turned(q:vec4f,v:vec3f)->vec3f{ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
// Outward normal and distance (negative: inside).
fn outOf(s:Shape,p:vec3f)->vec4f{ let back=vec4f(-s.turn.xyz,s.turn.w); let q=turned(back,p-s.at); if(s.kind==0u){ return vec4f(turned(s.turn,vec3f(0.,1.,0.)),q.y); }
 if(s.kind==2u){ let d=q-vec3f(0.,clamp(q.y,-s.half.y,s.half.y),0.); let l=length(d); return vec4f(turned(s.turn,select(vec3f(1.,0.,0.),d/l,l>1e-9)),l-s.round); }
 let a=abs(q)-s.half; let sg=select(vec3f(-1.),vec3f(1.),q>=vec3f(0.)); let o=max(a,vec3f(0.)); let l=length(o); if(l>1e-9){ return vec4f(turned(s.turn,sg*o/l),l-s.round); }
 let m=max(a.x,max(a.y,a.z)); let n=select(select(vec3f(0.,0.,1.),vec3f(0.,1.,0.),a.y==m),vec3f(1.,0.,0.),a.x==m); return vec4f(turned(s.turn,sg*n),m-s.round); }
`
/** One shape as numbers. { kind: 'ground'|'box'|'capsule', at, turn (x y z w), half, round, speed, spin, rub } */
export function packShape(s, out = new Float32Array(SHAPE_FLOATS), o = 0) {
  out.set([...(s.at ?? [0, 0, 0]), 0, ...(s.turn ?? [0, 0, 0, 1]), ...(s.half ?? [0, 0, 0]), s.round ?? 0, ...(s.speed ?? [0, 0, 0]), s.rub ?? 0.8, ...(s.spin ?? [0, 0, 0]), 1], o); new Uint32Array(out.buffer, out.byteOffset + 4 * o + 12, 1)[0] = KINDS[s.kind]; return out
}
/** The buffer of up to `most` shapes. set(list) at any time; shapes that are not there have on = 0. */
export function createSurroundings(device, most = 64) {
  const buffer = device.createBuffer({ label: 'Surroundings', size: 4 * SHAPE_FLOATS * most, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST })
  return { buffer, most, set(list) { if (list.length > most) throw Error('Too many shapes: ' + list.length); const d = new Float32Array(SHAPE_FLOATS * most); list.forEach((s, i) => packShape(s, d, SHAPE_FLOATS * i)); device.queue.writeBuffer(buffer, 0, d) }, destroy: () => buffer.destroy() }
}
