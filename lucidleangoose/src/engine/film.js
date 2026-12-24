// The step "Camera and film" (compositor node `film`): grain, the softness of a lens, light that spreads in the film round very bright points, and raised blacks.
// It is part of the last pass that a picture has anyway (ana/look.js, gpu-finish.js), so it adds no pass. The formulas of grain and lens and the number of
// reads come from lean/Film.lean; what is proved is in that file. Phones and headsets get grain and blacks only, which read nothing. Off in a headset.
// Record: docs/film-20261224.md. Lessons: the skill node-compositing.
import { FILM_READS, FILM_TERMS, HALF } from './film-plan.js'

/** Strengths at the value 1 of the node: grain and blacks in display levels, lens and spread as shares of light. */
export const FILM = Object.freeze({ grain: 0.034, soft: 0.11, halo: 0.10, fade: 0.014 })
/** What the node changes when nobody moved it. */
export const FILM_START = Object.freeze({ grain: 1, soft: 1, halo: 1, fade: 1 })
export const readsOf = (tier) => FILM_READS[tier] ?? FILM_READS.desktop

/**
 * The numbers for the shaders: film [grain, blacks, turn of the noise, points for each grain] and lens [softness, spread, near reads, far reads].
 * node: values of the node, or null for none. height: of the target. time: s; the grain changes 12 times in a second, and not at all with still.
 */
export function filmNumbers(node, { height, time = 0, still = false, tier = 'desktop' }) {
  if (!node) return { film: [0, 0, 0, 1], lens: [0, 0, 0, 0] }
  const { near, far } = readsOf(tier), k = (name) => Math.max(0, Number(node[name]) || 0) * FILM[name]
  return { film: [k('grain'), k('fade'), still ? 0 : Math.floor(time * 12) % 4096, Math.max(1, Math.round(height / 1100))], lens: [k('soft'), k('halo'), k('soft') > 0 ? near : 0, k('halo') > 0 ? far : 0] }
}

/** grained(display colour, place on the target, film): blacks and grain. The noise of a tile adds to nothing (row_sums_to_zero): a pattern less the same pattern half a tile on (f(x) - f(x + HALF), with f = one byte in the first half and the next byte in the second). */
export const FADE_WGSL = `
fn faded(d:vec3f,fade:f32)->vec3f{ return fade*vec3f(1.,.94,.88)+d*(1.-fade); }
`
export const FILM_WGSL = FILM_TERMS + FADE_WGSL + `
// Four random bytes make three differences; the other half of a tile has the same bytes the other way round, so one number for each point is enough.
fn filmNoise(p:vec2u,turn:u32)->vec3f{ var v=(p.x&${HALF - 1}u)|((p.y&${2 * HALF - 1}u)<<7u)|(turn<<14u); v=v*747796405u+2891336453u; v=((v>>((v>>28u)+4u))^v)*277803737u; v=(v>>22u)^v; let q=unpack4x8unorm(v); return (q.xyz-q.yzw)*select(1.,-1.,(p.x&${HALF}u)!=0u); }
fn grained(d:vec3f,at:vec2f,film:vec4f)->vec3f{
 if(film.x+film.y<=0.){return d;} let b=faded(d,film.y); if(film.x<=0.){return b;} let n=filmNoise(vec2u(at/film.w),u32(film.z));
 return grainOf(b,mix(vec3f(n.x),n,.30),film.x); }
`
/** The reads of the lens. at(p) -> linear light at a point of the target, a vec3f. For a pass that has the light of the picture. */
export const LENS_WGSL = `
fn lensed(c:vec3f,p:vec2i,height:f32,lens:vec4f)->vec3f{
 var o=c; if(lens.z>0.){ let r=max(1,i32(round(height/1300.))); o=softOf(c,at(p-vec2i(r,0)),at(p+vec2i(r,0)),at(p-vec2i(0,r)),at(p+vec2i(0,r)),lens.x); }
 // Red light goes farthest in film: a warm, weak ring round points that are nearly white.
 let n=i32(lens.w); if(n>0){ var s=vec3f(0.); for(var i=0;i<n;i++){ let a=f32(i)*2.39996+.6; let r=height*.0145*sqrt((f32(i)+.5)/f32(n)); let q=at(p+vec2i(round(r*vec2f(cos(a),sin(a))))); s+=min(max(q-vec3f(.72),vec3f(0.)),vec3f(2.)); } o+=s/f32(n)*lens.y*vec3f(1.6,.62,.26); }
 return o; }
`
