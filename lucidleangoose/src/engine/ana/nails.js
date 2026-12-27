// Finger nails of Ana as form in the skin shader: plate, half-moon, free edge and the fold round it, on the straight hand at rest. So the edge is sharp at each distance; the picture of the hand (1024 texels for the whole body) had rough nails and none on the right thumb.
// Record: docs/people-body/hands.md. Tests: tests/nails.test.js.
import BONES from '../../../docs/studies/hands/hand-frames.json' with { type: 'json' }

/** Last bone of each digit in hand-frames.json; width and length of the nail plate, mm: sizes of an adult hand of 18 cm. */
export const NAILS = [
  { n: 'index', bone: 2, wide: 10.4, long: 11.4 }, { n: 'middle', bone: 5, wide: 10.9, long: 12 }, { n: 'ring', bone: 8, wide: 10.1, long: 11.4 }, { n: 'little', bone: 11, wide: 8.4, long: 9.4 }, { n: 'thumb', bone: 14, wide: 13.4, long: 13.6 },
]
/** Distance from the end of the finger to the free edge, mm. */
export const EDGE = 0.9
const f = (v) => { const t = String(+v.toFixed(5)); return /[.e]/.test(t) ? t : t + '.' }, vec = (v) => `vec3f(${v.map(f)})`
const column = (r, k) => [r[k], r[3 + k], r[6 + k]]
/** Place in mm and axes of each nail in the straight hand: across, along (to the wrist), out of the back of the finger. */
export const nails = NAILS.map(({ n, bone, wide, long }) => { const b = BONES[bone]; return { n, at: b.at.map((v) => 1000 * v), x: column(b.r, 0), y: column(b.r, 1), z: column(b.r, 2), half: [wide / 2, long / 2], middle: -1000 * b.long + EDGE + long / 2, high: 1350 * b.thick } }) // high: over this height is the finger beside it

/**
 * fingerNail(p, px): p, place at rest in mm of the mesh, px: size of a pixel in mm. palm: { at, k } of the right wrist (figure.js, wrists), m. The left hand is the mirror image.
 * plate, 0 to 1; edge: the free white edge; moon: the pale half-moon; fold: shade in the fold round the plate; near: 1 on the plate and round it, 0 farther away.
 */
export const nailsWGSL = ({ at, k }) => `
struct Nail { plate:f32, edge:f32, moon:f32, fold:f32, near:f32 }
fn nailOn(o:vec3f,x:vec3f,y:vec3f,z:vec3f,half:vec2f,middle:f32,high:f32,px:f32,was:Nail)->Nail{
 let out=dot(o,z); let a=dot(o,x); let b=dot(o,y)-middle; if(out<0.||out>high||abs(a)>1.8*half.x||abs(b)>1.8*half.y){ return was; }
 let u=abs(a)/half.x; let v=abs(b)/half.y; let e=pow(pow(u,3.2)+pow(v,select(3.2,2.5,b>0.)),1./3.); let d=(1.-e)*half.x; let soft=.5*px+.06; let back=smoothstep(.4,2.,out);
 let plate=smoothstep(-soft,soft,d)*back; let white=b+half.y-.10*half.x*u*u; // the free edge is a little curved
 return Nail(plate,plate*(1.-smoothstep(1.-soft,1.+soft,white)),plate*(1.-smoothstep(-soft-.25,soft+.25,length(vec2f(a,(b-half.y)*.95))-.46*half.x)),exp(-d*d/(.16+px*px))*smoothstep(-.75*half.y,-.35*half.y,b)*back,(1.-smoothstep(1.25,1.6,e))*back); }
fn fingerNail(p:vec3f,px:f32)->Nail{ let q=(vec3f(p.xy,abs(p.z))-${vec(at.map((v) => 1000 * v))})/${f(k)}; var o=Nail(0.,0.,0.,0.,0.);
${nails.map((n) => ` o=nailOn(q-${vec(n.at)},${vec(n.x)},${vec(n.y)},${vec(n.z)},vec2f(${n.half.map(f)}),${f(n.middle)},${f(n.high)},px,o); // ${n.n}`).join('\n')}
 return o; }
`
/** The same in JavaScript, for tests and pictures without a GPU: the nail at place q (mm) of the straight right hand, or null. depth: mm inside the edge of the plate. */
export function nailAt(q) {
  for (const { n, at, x, y, z, half, middle, high } of nails) { const o = q.map((v, i) => v - at[i]), on = (a) => o[0] * a[0] + o[1] * a[1] + o[2] * a[2], u = Math.abs(on(x)) / half[0], b = on(y) - middle, depth = (1 - (u ** 3.2 + (Math.abs(b) / half[1]) ** (b > 0 ? 2.5 : 3.2)) ** (1 / 3)) * half[0]; if (on(z) > 1.2 && on(z) < high && depth > 0) return { n, depth, out: on(z) } }
  return null
}
/** A wrist for shaders that are only compiled or tested. */
export const NO_WRIST = { at: [0, 0, 0], k: 1 }
