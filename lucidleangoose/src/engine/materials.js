// The surface finishes of Lucid Goose's SDF characters and vehicles, written once in the material language
// (material-ir.js) and compiled to WGSL for the WebGPU field pass (field-shader.js) and to GLSL for the WebGL2
// stage (field-material-gl.js). Design: docs/sdf-materials-20261215.md. Skill: node-compositing, section 7c.
//
// The contract with the two hosts (the WGSL field shader and the GLSL baked-mesh material):
//   Ctx      what the host knows at a surface point: p (actor frame), loc (the region's own frame for a
//            one-primitive region, else p), q (the point in the REST frame of the region's first primitive:
//            field-rest.js; patterns on it move with the skin), turn (the quaternion from q's frame to the actor), view (unit, to the eye), ng (the
//            geometric normal), sun (unit; env 4: actor frame, env 5: world frame), fur (detail 0..1, env 4),
//            footprint (metres a pixel covers at p), species (env 2/3 animal), wear (a unit's extra rust),
//            env (the lighting: 0..3 the dragon worlds, 4 a character under the world's light, 5 hard
//            surfaces under the world's sun and sky, 6 a cave, 7 a body in water: field-water.js), along (a
//            primitive's own parameter at the point: the profile parameter 0..1 of a sweep or a bell, else 0;
//            0 on the WebGL2 bake), rest (p carried back to the actor's rest pose by the rigid parts that hold it:
//            a pattern on rest, or on q, stays on the skin of a moving part; field-rest.js), bend (the quaternion
//            from the rest pose to now there: a direction fixed to the body). Env 4: species is the character's
//            height (m; 0 unknown). In env 5, view, ng and sun are in the world frame.
//   Light    the raw light vectors of the view state (field-gpu.js slots 20-35) and the lamps' level.
//   Surface  what a finish changes. Defaults (m_surfaceColor): albedo = paint, n = ng, spec .055, rough 30,
//            no scatter, cavity 1, no sheen, diffuse -1 (none), glow 1, rim tint 1, emitColor -1 (the albedo),
//            emit = the paint's emission, blend 0, opacity 1 (below 1: the field pass blends the surface over what
//            is behind it, premultiplied; m_surfaceColor returns the premultiplied colour and the opacity).
//   occlusion(p, n)  an extern the host provides: 1 minus the field's occlusion along n (WGSL: two probes of
//            the region's distance; GLSL: baked per vertex along the geometric normal).
//   thickness(p, d)  an extern: the path (m) from p along d inside the region to where it leaves (WGSL: a short
//            march of the region's distance, at most 0.6 m; GLSL: a fixed 0.08 m, the bake has no inside).
// A material: (name :id N :model character|hard :desc "..." :surface (do ...) :shade (do ...)).
// :surface runs with c (Ctx) and s (Surface, a var) in scope and changes s. :shade (hard model only) runs with
// t (HardTerms) and s in scope and sets rgb (a var, starts at t.diffuse); without it the default mix is used.
// Ids are what the field data stores (field-program.js finishIndex): 0..15 character, 16.. hard surfaces.
import { compileMaterials } from './material-ir.js'
import { sexprToMaterialLibrary } from './lucid-sexpr.js'

export const LIBRARY_SOURCE = /* lisp */ `
(library
 (structs
  (Ctx :fields [p vec3 loc vec3 q vec3 turn vec4 view vec3 ng vec3 sun vec3 fur f32 footprint f32 species f32 wear f32 env f32 along f32 rest vec3 bend vec4])
  (Surface :fields [albedo vec3 n vec3 spec f32 rough f32 scatter vec3 cavity f32 sheen vec3 diffuse f32 glow f32 rim vec3 emitColor vec3 emit f32 blend f32 opacity f32])
  (Light :fields [flame vec4 beacon vec4 accent vec4 control vec4 lamp f32])
  (HardTerms :fields [albedo vec3 diffuse vec3 fresnel f32 sky vec3 horizon vec3 glint vec3 key vec3 nh f32 ndl f32 fill vec3]))
 (consts
  ; Hair (docs/crumble-c-anatomy-20261215.md): inward displacement depth (also the field shader's hairRelief),
  ; the Turing wavenumber k_c (scripts/fields/turing-kc.mjs), its six fixed directions and phases, the locks.
  (HAIR_DEPTH 0.035)
  (TURING_K 7)
  (TURING_DIRS [[0.894 0.447 0] [-0.276 0.447 0.851] [-0.276 0.447 -0.851] [0.724 -0.447 0.526] [0.724 -0.447 -0.526] [0 1 0]])
  (TURING_PHASE [0.3 1.9 4.1 2.6 5.2 0.8])
  (LOCK_DEPTH 0.04)
  (LOCK_SCALE [7 1.4 7])
  ; A medusa's bell (finish jelly), in the bell's frame (metres; y the axis, the apex at 0): the gonads' ring
  ; centre and ring radius, the ring canal's radius; for the jellyfish of worlds/jellyfish.js (1.2 m bell).
  (GONAD_R 0.42)
  (GONAD_W 0.2)
  (RING_R 1.02))
 (functions
  (unit :args [p vec3] :type vec3 :body (return (mul p (inverseSqrt (max 1e-18 (dot p p))))))
  (spin :args [q vec4 v vec3] :type vec3
   :body (return (add v (mul 2 (cross q.xyz (add (cross q.xyz v) (mul q.w v)))))))
  (hash3 :args [p vec3] :type f32
   :body (do (let q (fract (mul p 0.1031)))
             (let r (add q (vec3 (dot q (add q.yzx (vec3 33.33))))))
             (return (fract (mul (add r.x r.y) r.z)))))
  (noise3 :desc "Value noise in 0..1." :args [p vec3] :type f32
   :body (do (let i (floor p)) (let f (fract p)) (let u (mul f f (sub (vec3 3) (mul 2 f))))
             (let a (mix (mix (hash3 i) (hash3 (add i (vec3 1 0 0))) u.x) (mix (hash3 (add i (vec3 0 1 0))) (hash3 (add i (vec3 1 1 0))) u.x) u.y))
             (let b (mix (mix (hash3 (add i (vec3 0 0 1))) (hash3 (add i (vec3 1 0 1))) u.x) (mix (hash3 (add i (vec3 0 1 1))) (hash3 (add i (vec3 1 1 1))) u.x) u.y))
             (return (mix a b u.z))))
  (grad3 :args [i vec3] :type vec3
   :body (do (let h (mul (hash3 i) 6.2832)) (let z (sub (mul (hash3 (add i (vec3 17.1))) 2) 1))
             (let r (sqrt (max 0 (sub 1 (mul z z))))) (return (vec3 (mul r (cos h)) (mul r (sin h)) z))))
  (corner :args [i vec3 f vec3 o vec3] :type f32 :body (return (dot (grad3 (add i o)) (sub f o))))
  (perlin3 :desc "Perlin gradient noise, about -1..1." :args [p vec3] :type f32
   :body (do (let i (floor p)) (let f (fract p))
             (let u (mul f f f (add (mul f (sub (mul f 6) (vec3 15))) (vec3 10))))
             (let x0 (mix (corner i f (vec3 0 0 0)) (corner i f (vec3 1 0 0)) u.x))
             (let x1 (mix (corner i f (vec3 0 1 0)) (corner i f (vec3 1 1 0)) u.x))
             (let x2 (mix (corner i f (vec3 0 0 1)) (corner i f (vec3 1 0 1)) u.x))
             (let x3 (mix (corner i f (vec3 0 1 1)) (corner i f (vec3 1 1 1)) u.x))
             (return (mul 1.6 (mix (mix x0 x1 u.y) (mix x2 x3 u.y) u.z)))))
  (cell :args [p vec2] :type f32
   :body (do (let u (fract (mul p.xyx 0.1031))) (let v (add u (vec3 (dot u (add u.yzx (vec3 33.33))))))
             (return (fract (mul (add v.x v.y) v.z)))))
  (scour :desc "One pass of wire wool. The two channels hold scuffed lacquer and deeper cuts. Coordinates in mm."
   :args [uv vec2 extent vec2 fw f32] :type vec2
   :body (do
     (let grid (div uv extent))
     (let h (cell (floor grid)))
     (let d (sub (fract grid) (vec2 0.5)))
     (let k (sub (fract (mul h 19.7)) 0.5))
     (let j (sub (fract (mul h 6.13)) 0.5))
     (let x (add d.x (mul 0.47 j)))
     (let slope (add (mul k 2.8) (mul x 2.9 (sub (fract (mul h 13.8)) 0.5))))
     (let y (mul extent.y (add d.y (mul 0.59 (sub h 0.5)) (mul x slope))))
     (let tail (sub 1 (smoothstep 0.065 (add 0.425 (mul k 0.22)) (abs x))))
     (let fade (mul tail (sub 1 (smoothstep 0.37 0.5 (max (abs d.y) (abs d.x))))))
     (let band (sub 1 (smoothstep 0 (add 12 (mul j 12)) (abs y))))
     (let freq (add 0.39 (mul 0.49 h) (mul x k 0.34)))
     (let fibre (mul y freq))
     (let wire (abs (sub (fract fibre) 0.5)))
     (let scale (mul freq fw))
     (let width (clamp scale 0.15 0.5))
     (let rake (fract (add (mul (floor fibre) 0.382) (mul 9 h))))
     (let strand (mul (sub 1 (smoothstep 0 width wire)) (div 0.19 width) (add 0.045 (mul 0.94 rake))))
     (let wool (mul band (mix strand 0.1 (smoothstep 0.26 0.75 scale)) (smoothstep 0.07 0.38 (fract (mul h 5.4)))))
     (let edge (max 0.84 (mul fw 1.13)))
     (let core (mul (sub 1 (smoothstep 0 edge (abs y))) (div 0.84 edge) (smoothstep 0.46 0.8 (fract (mul h 4.91)))))
     (let pressure (add 0.64 (mul 0.36 (smoothstep 0.04 0.49 (abs (sub (fract (add (mul x 4) (mul h 8))) 0.5))))))
     (return (mul (vec2 wool (mul core pressure)) fade))))
  (abrasion :desc "Crossing strokes on a rigid part. Filter in part metres and skip beyond the detail range."
   :args [q vec3 footprint f32] :type vec2
   :body (do
     (when (ge footprint 0.002) (return (vec2 0)))
     (let p (mul q 1000))
     (let fw (mul 4300 footprint))
     (let a (vec2 (dot p (vec3 0.92 -0.39 0.52)) (dot p (vec3 0.39 0.92 -0.41))))
     (let b (vec2 (dot p (vec3 -0.77 -0.64 0.73)) (dot p (vec3 0.64 -0.77 0.47))))
     (let first (scour a (vec2 164 37) fw))
     (let second (scour b (vec2 69 21) fw))
     (return (mul (max first second) (sub 1 (smoothstep 0.00045 0.002 footprint))))))
  (pigment :desc "2D value noise in 0..1 (the pattern of most finishes)." :args [p vec2] :type f32
   :body (do (let i (floor p)) (let s (fract p)) (let a (mul s s (sub (vec2 3) (mul 2 s))))
             (return (mix (mix (cell i) (cell (add i (vec2 1 0))) a.x) (mix (cell (add i (vec2 0 1))) (cell (add i (vec2 1 1))) a.x) a.y))))
  (hairWarp :desc "Value-noise warp of the hair pattern (slope <= 1.5 per cell, .3 cells/m)." :args [q vec3] :type vec3
   :body (do (let s (mul q 0.3))
             (return (sub (vec3 (noise3 s) (noise3 (add s (vec3 19.7 3.1 7.3))) (noise3 (add s (vec3 5.2 23.9 11.4)))) (vec3 0.5)))))
  (turing :desc "The Turing field T (w, -1..1) and its gradient (xyz): six plane waves at k_c, warped." :args [q vec3] :type vec4
   :body (do (let w (add q (hairWarp q)))
             (let t (sum i 6 (cos (add (mul TURING_K (dot (at TURING_DIRS i) w)) (at TURING_PHASE i)))))
             (let g (neg (sum i 6 (mul (sin (add (mul TURING_K (dot (at TURING_DIRS i) w)) (at TURING_PHASE i))) TURING_K (at TURING_DIRS i)))))
             (return (mul (vec4 (div g 6) (div t 6)) (vec4 1.6 1.6 1.6 1.6)))))
  (caustic :desc "Caustics: a moving web of bright lines on surfaces under water, 0..1 (two drifting value noises)." :args [p vec2 t f32] :type f32
   :body (do (let a (add (mul p 1.9) (vec2 (mul t 0.31) (mul t -0.23))))
             (let b (add (mul p 2.7) (vec2 (mul t -0.27) (mul t 0.19)) (vec2 5.3 1.7)))
             (let n (add (pigment a) (pigment b)))
             (return (pow (sub 1 (abs (sub n 1))) 6))))
  (gelOpacity :desc "Opacity of clear gel: Beer-Lambert over the path through it (k per metre), a floor and a Fresnel rim." :args [thick f32 k f32 floor f32 rim f32] :type f32
   :body (return (clamp (add floor (mul (sub 1 floor) (sub 1 (exp (mul (neg k) thick)))) (mul 0.45 rim)) 0 1)))
  (locks :desc "Hair locks: value noise stretched along the bone (local y)." :args [q vec3] :type f32
   :body (return (noise3 (mul q LOCK_SCALE))))
  (tone :desc "The field pass's roll-off to display levels (linear knee at .6, then 1/2.2)." :args [rgb vec3] :type vec3
   :body (do (let highlight (max (vec3 0) (sub rgb (vec3 0.6))))
             (return (pow (clamp (add (min rgb (vec3 0.6)) (mul 0.4 (sub (vec3 1) (exp (mul (neg highlight) 2.5))))) (vec3 0) (vec3 1)) (vec3 0.454545)))))
  (srgbDecode :desc "sRGB levels to linear light (scene-output.js sceneDecode)." :args [x vec3] :type vec3
   :body (do (let c (max x (vec3 0)))
             (return (mix (div c 12.92) (pow (div (add c 0.055) 1.055) (vec3 2.4)) (step (vec3 0.04045) c)))))
  (srgbEncode :desc "Linear light to sRGB levels, over 1 where the light is (scene-output.js sceneEncode)." :args [x vec3] :type vec3
   :body (do (let c (max x (vec3 0)))
             (return (mix (mul c 12.92) (sub (mul 1.055 (pow (max c (vec3 1e-9)) (vec3 0.416667))) 0.055) (step (vec3 0.0031308) c)))))
  (emitOver :desc "Emission in linear light (HDR: no roll-off, no clamp) over a toned surface in display levels."
   :args [display vec3 light vec3] :type vec3
   :body (do (when (le (max light.r (max light.g light.b)) 0) (return display))
             (return (srgbEncode (add (srgbDecode display) light)))))
  (shadeDefault :desc "The hard-surface mix of a finish with no :shade." :args [t HardTerms s Surface] :type vec3
   :body (return (add t.diffuse (add (mul t.sky t.fresnel 0.1) (mul t.key (pow t.nh 30) 0.05))))))
 (externs
  (occlusion :args [p vec3 n vec3] :type f32)
  (thickness :args [p vec3 d vec3] :type f32))
 (materials
  (plain :id 0 :model character :desc "Paint as it is.")
  (scale :id 1 :model character :desc "Soft imbricated skin: staggered ridges, not cells."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let wave (pigment (mul a 4)))
     (let uv (add (mul a (vec2 37 47)) (mul wave 2)))
     (let scallop (sin (add uv.y (mul 1.6 (cos (mul uv.x 0.5))) (mul 0.32 (sin (mul uv.x 1.5))))))
     (let grain (pigment (mul a 43)))
     (let pore (pow (add 0.5 (mul 0.5 scallop)) 4))
     (set s.n (unit (add s.n (vec3 (mul 0.065 (sin uv.x) scallop) (mul 0.06 scallop) (mul 0.065 (sub grain 0.5))))))
     (set s.albedo (mul s.albedo (sub (add 0.57 (mul 0.33 wave) (mul 0.18 grain)) (mul 0.145 pore))))
     (set s.spec (add 0.1 (mul 0.066 wave)))
     (set s.rough 51)))
  (horn :id 2 :model character :desc "Banded horn with a fine grain."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let grain (pigment (mul a (vec2 62 14))))
     (let band (add 0.5 (mul 0.5 (sin (add (mul c.loc.y 49) (mul c.loc.x 4) (mul grain 2))))))
     (set s.albedo (mul s.albedo (add 0.8 (mul 0.053 band) (mul 0.16 grain))))
     (set s.n (unit (add s.n (vec3 0.008 (mul band 0.021) 0))))
     (set s.spec 0.104)))
  (belly :id 3 :model character :desc "Soft skin; under a character light (env 4) bare skin: matte, a faint rim."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (set s.albedo (mul s.albedo (add 0.9 (mul 0.08 (pigment (mul a 19))) (mul 0.04 (pigment (mul a 51))))))
     (set s.rim (vec3 0.25))
     (when (eq c.env 4) (set s.spec 0.012) (set s.rough 14))))
  (wing :id 4 :model character :desc "A thin membrane: striae, veins and light through it."
   :surface (do (let uv c.loc.xy)
     (let face (clamp (dot c.ng c.view) 0 1))
     (let grain (pigment (mul uv (vec2 4.3 9))))
     (let stria (add (mul uv.x 40) (mul (sin (add (mul uv.y 4) grain)) 1.6)))
     (let veins (pow (add 0.5 (mul 0.5 (sin (add stria (mul 2.3 grain))))) 10))
     (let density (sub (add 0.76 (mul grain 0.33) (mul 0.13 (sin (mul stria 0.36)))) (mul veins 0.21)))
     (set s.albedo (mul s.albedo density))
     (set s.scatter (mul s.albedo (vec3 1.35 0.7 0.33) (add 0.24 (mul 0.55 face)) (add 0.55 (mul 0.55 (max c.ng.z 0)))))
     (set s.spec 0.018)))
  (flesh :id 5 :model character :desc "Wet flesh: a broad sheen." :surface (do (set s.spec 0.22) (set s.rough 65)))
  (gem :id 6 :model character :desc "A hard bright glint (eyes, gems)." :surface (do (set s.spec 0.88) (set s.rough 105)))
  (fur :id 7 :model character :desc "Short fur: grain along the body; finer on small animals (species > 0)."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let uv (mul a (if (gt c.species 0) 4.2 1)))
     (let grain (add (mul 0.7 (pigment (mul (add uv (vec2 (mul (sin (mul uv.y 11)) 0.013) 0)) (vec2 82 18)))) (mul 0.3 (pigment (mul uv 113)))))
     (set s.albedo (mul s.albedo (add 0.89 (mul 0.15 grain))))
     (set s.n (unit (add s.n (vec3 (mul 0.07 (sub grain 0.5)) 0.01 0))))
     (set s.spec 0.018)))
  (toasted :id 8 :model character :desc "Baked sugar: a gradual caramel edge, fine pores and a warm rim."
   :surface (do (let a (add c.loc.xy (mul c.loc.z (vec2 0.63 0.73))))
     (let rim (pow (sub 1 (clamp (dot c.ng c.view) 0 1)) 3))
     (let crust (add (mul 0.63 (pigment (mul a 0.72))) (mul 0.25 (pigment (mul a 2.2))) (mul 0.12 (pigment (mul a 6.1)))))
     (let grain (pigment (mul a 12.5)))
     (let pore (smoothstep 0.72 0.96 grain))
     (let toasted (smoothstep 0.46 0.82 (add crust (mul 0.065 pore) (mul 0.085 (max 0 s.n.y)))))
     (set s.albedo (mul s.albedo (mix (vec3 1 0.995 0.98) (vec3 0.79 0.292 0.076) toasted)))
     (set s.albedo (mul s.albedo (sub 1 (mul 0.18 pore))))
     (set s.scatter (mul (vec3 0.125 0.053 0.019) (add 0.28 rim) (sub 1 toasted)))
     (set s.spec (add 0.024 (mul 0.068 toasted)))))
  (hair :id 9 :model character
   :desc "Hair (Crumble, the loris, any furred character): stripes of a Turing field, locks along a combed flow fixed to the body (down and back in the rest pose, turned with each part; Perlin swirl), two Marschner-like highlights along the strands (R white, TRT tinted) and light through the hair from behind (TT), roots darker than tips, grime by rest height, tips that let the background through at grazing angles near the eye. All patterns are in the rest pose (c.q, c.rest), scaled by the body's height (c.species in env 4; 12.7 m, Crumble's, if 0). Fine strands fade with distance (c.fur, c.footprint); stripes and sheen stay."
   :surface (do
     (let size (if (gt c.species 0) c.species 12.7))
     (let k (div 12.7 size))
     (let q (mul c.q k)) (let n0 s.n)
     (let tz (turing q))
     (let stripe (add 0.5 (mul 0.5 (clamp tz.w -1 1))))
     (let gW (spin c.turn tz.xyz))
     ; the comb: down and back in the rest pose (down the limbs, back along the trunk), turned with the part
     (var comb (spin c.bend (vec3 0 -1 -0.6)))
     (set comb (sub comb (mul n0 (dot n0 comb))))
     (when (lt (dot comb comb) 1e-6) (set comb (cross n0 (vec3 1 0 0))))
     (set comb (unit comb))
     (var tang (cross n0 gW))
     (let strength (clamp (div (length tang) (mul 1.6 TURING_K)) 0 1))
     (set tang (unit (add tang (mul comb 1e-4))))
     (set tang (if (lt (dot tang comb) 0) (neg tang) tang))
     (var flow (unit (mix comb tang (mul 0.75 strength (abs (dot tang comb))))))
     (let swirl (mul 0.8 (perlin3 (mul q 0.45))))
     (set flow (unit (add (mul flow (cos swirl)) (mul (cross n0 flow) (sin swirl)))))
     (let across (cross n0 flow))
     (let sw (add q (mul 1.2 (hairWarp q)) (vec3 (mul 0.12 tz.w) 0 (mul 0.12 tz.w))))
     (let fine (noise3 (add (mul sw (vec3 18 3 18)) (vec3 4.1))))
     (let strand (smoothstep 0.2 0.8 (add (mul 0.5 (locks sw)) (mul 0.5 fine))))
     (let clump (noise3 (add (mul q (vec3 2.4 0.5 2.4)) (vec3 9.3))))
     ; locks are 1/7 (of Crumble's metres) wide: fade them where a pixel covers more than half of one
     (let detail (mul (mix 0.6 1 c.fur) (clamp (sub 1 (sub (mul c.footprint k 12) 0.5)) 0 1)))
     (let lk (locks q))
     (let e 0.05)
     (let lg (sub (vec3 (locks (add q (vec3 e 0 0))) (locks (add q (vec3 0 e 0))) (locks (add q (vec3 0 0 e)))) (vec3 lk)))
     (let lockN (mul (spin c.turn (div lg e)) LOCK_DEPTH 1.6))
     (let n (unit (sub (add n0 (mul lockN (mix 0.5 1 c.fur)) (mul across (mul (sub strand 0.5) 0.7 detail))) (mul gW (mul HAIR_DEPTH 0.12 c.fur)))))
     (set s.n n)
     ; root (0) to tip (1) within a lock: the gaps between locks are roots
     (let tip (mix 0.6 (smoothstep 0.15 0.85 strand) detail))
     ; colour: stripes, clumps, grime by rest height (more on the lower limbs), grubby specks
     (let r (mul c.rest k))
     (let dirt (add (mul 0.6 (noise3 (add (mul r 0.7) (vec3 3.1)))) (mul 0.4 (noise3 (mul r 2.3)))))
     (let low (sub 1 (smoothstep 0.5 6 r.y)))
     (let grime (clamp (sub (add (mul 0.3 dirt) (mul 0.6 low)) 0.1) 0 0.8))
     (var albedo (mul s.albedo (mul (add 0.88 (mul 0.18 stripe)) (add 0.9 (mul 0.2 clump)) (mix 1 (add 0.45 (mul 1 strand)) detail) (add 0.62 (mul 0.55 lk)))))
     (set albedo (mix albedo (mul albedo (vec3 1.5 1.3 1.1)) (mul 0.5 strand detail stripe)))
     (set albedo (mix albedo (vec3 0.105 0.08 0.055) (mul grime 0.7)))
     (set albedo (mul albedo (sub 1 (mul 0.35 (step 0.86 (hash3 (floor (mul q 7)))) grime detail))))
     (set s.albedo albedo)
     ; along the strands (Kajiya-Kay lobes shifted as Marschner's): R toward the root, white; TRT toward the tip, tinted
     (let L c.sun)
     (let H (unit (add L c.view)))
     (let t1 (unit (add flow (mul n 0.12))))
     (let t2 (unit (sub flow (mul n 0.2))))
     (let s1 (pow (sqrt (max 0 (sub 1 (mul (dot t1 H) (dot t1 H))))) 60))
     (let s2 (pow (sqrt (max 0 (sub 1 (mul (dot t2 H) (dot t2 H))))) 22))
     ; TT: light through the hair from behind, at the silhouette, more through the tips
     (let tt (mul (pow (clamp (neg (dot c.view L)) 0 1) 3) (pow (sub 1 (abs (dot n0 c.view))) 2) (add 0.4 (mul 0.6 tip))))
     (let tl (dot flow L))
     (set s.diffuse (mix (max (dot n L) 0) (div (mul (sqrt (max 0 (sub 1 (mul tl tl)))) (max 0 (add (dot n L) 0.25))) 1.25) 0.6))
     (set s.sheen (add (mul (add (mul (vec3 0.05 0.047 0.043) s1) (mul albedo 1.1 s2)) (add 0.6 (mul 0.4 stripe)) (mix 1 (add 0.6 (mul 0.8 strand)) detail)) (mul albedo 1.6 tt)))
     (set s.glow (mul (add 0.6 (mul 0.4 (smoothstep 0.2 0.9 stripe))) (add 0.6 (mul 0.4 strand))))
     (set s.cavity (mul (clamp (occlusion c.p n) 0.35 1) (add 0.6 (mul 0.4 (smoothstep 0 2.4 r.y))) (add 0.92 (mul 0.08 stripe)) (mix 0.8 1 tip)))
     (set s.spec 0)
     (set s.rough 12)
     (set s.rim (mul albedo 5))
     (set s.emitColor (mul (vec3 1 0.62 0.3) 0.5))
     ; at grazing angles near the eye the tips of the locks let what is behind through: a soft, hairy edge
     (let graze (smoothstep 0.75 0.97 (sub 1 (abs (dot c.ng c.view)))))
     (set s.opacity (sub 1 (mul 0.9 graze c.fur detail (smoothstep 0.35 0.8 (sub 1 fine)))))))
  (jelly :id 10 :model character
   :desc "A medusa's bell (Chrysaora, the compass jellyfish): clear gel whose opacity follows the path through it, a soft Fresnel rim, light scattered inside; seen through the gel, in the bell's own frame (c.q): four gonads between the radial canals (drawn a few centimetres deeper: parallax), sixteen radial canals, the ring canal, sixteen brown V marks and the brown centre; thirty-two lappets cut at the margin (c.along: the bell's profile parameter); the margin glows (emit, bioluminescence) at night in water (env 7)."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 3))
     (let thick (thickness c.p (neg c.view)))
     (let vq (spin (vec4 (neg c.turn.xyz) c.turn.w) c.view))
     (let deep (sub c.q (mul vq 0.07)))
     (let r (length (vec2 deep.x deep.z)))
     (let phi (atan2 deep.z deep.x))
     (let ang (mul (sub (fract (div (add phi 0.7854) 1.5708)) 0.5) 1.5708))
     (let w (vec2 (sub (mul r (cos ang)) GONAD_R) (mul r (sin ang))))
     (let fold (add 0.6 (mul 0.4 (sin (mul (atan2 w.y w.x) 11)))))
     (let gonad (mul (smoothstep 0.075 0.03 (abs (sub (length w) GONAD_W))) (smoothstep 0.2 0.05 w.x) fold))
     (let rs (length (vec2 c.q.x c.q.z)))
     (let ps (atan2 c.q.z c.q.x))
     (let canals (mul (smoothstep 0.93 1 (cos (mul ps 16))) (smoothstep 0.3 0.5 rs)))
     (let ring (smoothstep 0.04 0.01 (abs (sub rs RING_R))))
     (let s16 (mul (sub (fract (div ps 0.3927)) 0.5) 0.3927))
     (let vx (mul rs (cos s16)))
     (let vy (abs (mul rs (sin s16))))
     (let vee (mul (smoothstep 0.045 0.015 (abs (sub vy (mul (sub vx 0.22) 0.3)))) (smoothstep 0.2 0.28 vx) (smoothstep 0.98 0.8 vx)))
     (let brown (max (mul vee 0.85) (smoothstep 0.2 0.1 rs)))
     (let lobe (sub 0.9 (mul 0.08 (sqrt (abs (sin (mul ps 16)))))))
     (let cut (smoothstep lobe (add lobe 0.025) c.along))
     (var albedo (mix s.albedo (vec3 0.86 0.5 0.62) (mul gonad 0.8)))
     (set albedo (mix albedo (vec3 0.42 0.22 0.1) brown))
     (set albedo (add albedo (mul (vec3 0.08 0.08 0.07) (max canals ring))))
     (set s.albedo albedo)
     (var opacity (gelOpacity thick 5 0.1 rim))
     (set opacity (max opacity (max (mul 0.72 gonad) (mul 0.78 brown))))
     (set opacity (max opacity (mul 0.3 (max canals ring))))
     (set s.opacity (mul opacity (sub 1 cut)))
     (set s.scatter (mul (vec3 0.42 0.58 0.72) (add 0.3 (mul 0.7 (sub 1 (exp (mul -5 thick)))))))
     (set s.spec 0.6)
     (set s.rough 70)
     (set s.rim (vec3 0.75 0.92 1))
     (set s.emitColor (vec3 0.2 0.85 1))
     (set s.emit (add (mul 2.2 (smoothstep 0.78 0.92 c.along)) (mul 0.06 gonad)))))
  (frill :id 11 :model character
   :desc "An oral arm's frilled curtain: thin translucent gel, folds in the normal, a paler edge, light through it, a night glow on the edges of the folds."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 3))
     (let thick (thickness c.p (neg c.view)))
     (let fold (sub (pigment (vec2 (mul (add c.p.x c.p.z) 7) (mul c.p.y 2.5))) 0.5))
     (let crimp (sin (add (mul c.p.y 23) (mul fold 4))))
     (set s.n (unit (add s.n (mul (vec3 fold (mul crimp 0.35) (neg fold)) 0.5))))
     (set s.albedo (mul s.albedo (add 0.85 (mul 0.3 (add 0.5 (mul 0.5 crimp))))))
     (set s.opacity (gelOpacity thick 14 0.3 rim))
     (set s.scatter (mul s.albedo (vec3 0.55 0.5 0.48) (add 0.4 (mul 0.6 face))))
     (set s.spec 0.4)
     (set s.rough 55)
     (set s.rim (vec3 0.9 0.85 0.85))
     (set s.emitColor (vec3 0.2 0.8 1))
     (set s.emit (add 0.04 (mul 0.32 rim)))))
  (gel :id 12 :model character
   :desc "Fine clear gel (tentacles): mostly see-through, a rim, light scattered inside, a faint glow at night."
   :surface (do
     (let face (clamp (dot c.ng c.view) 0 1))
     (let rim (pow (sub 1 face) 2))
     (let thick (thickness c.p (neg c.view)))
     (let bead (add 0.5 (mul 0.5 (sin (mul (add c.p.x c.p.y c.p.z) 41)))))
     (set s.albedo (mul s.albedo (add 0.85 (mul 0.25 bead))))
     (set s.opacity (gelOpacity thick 30 0.35 rim))
     (set s.scatter (mul s.albedo 0.6))
     (set s.spec 0.35)
     (set s.rough 45)
     (set s.rim (vec3 0.9 0.8 0.75))
     (set s.emitColor (vec3 0.2 0.8 1))
     (set s.emit 0.25)))
  (scoria :id 13 :model character
   :desc "Scoria and ash in metres (Squibb's crater and cave): dark pitted rock in reddish oxidised blotches, paler ash on what faces up, pits that tilt the normal. Colour and normal only: no displacement, so the march is unchanged."
   :surface (do (let a (add c.p.xz (mul c.p.y (vec2 0.71 0.37))))
     (let blot (add (mul 0.6 (pigment (mul a 0.13))) (mul 0.4 (pigment (mul a 0.41)))))
     (let grain (pigment (mul a 3.7)))
     (let pit (smoothstep 0.7 0.92 (pigment (add (mul a 9.1) (vec2 3 1)))))
     (let red (clamp (mul 2.2 (sub blot 0.45)) 0 1))
     (let ash (mul (smoothstep 0.55 0.95 s.n.y) (smoothstep 0.35 0.7 (pigment (add (mul a 0.9) (vec2 11 7))))))
     (let tinted (mix s.albedo (mul s.albedo (vec3 1.45 0.9 0.72)) red))
     (set s.albedo (mul (mix tinted (vec3 0.15 0.14 0.13) (mul 0.6 ash)) (add 0.75 (mul 0.4 grain)) (sub 1 (mul 0.5 pit))))
     (let tilt (vec3 grain (pigment (add (mul a 3.1) (vec2 5 2))) (pigment (add (mul a 2.9) (vec2 9 4)))))
     (set s.n (unit (add s.n (mul 0.3 (sub tilt 0.5)))))))
  (eye :id 14 :model character
   :desc "A nocturnal animal's eye (the slow loris): a dark wet cornea with a sharp glint and a sky rim; behind it the tapetum lucidum sends a lamp's light back towards the lamp, so the eye shines amber when the light is near the viewer. The shine's level is the paint's emission (the caller sets it from the angle between the lamp, the eye and the viewer); the disc fades towards the eye's edge (the pupil looks at the viewer)."
   :surface (do
     (let facing (clamp (dot c.ng c.view) 0 1))
     (set s.albedo (mul s.albedo (add 0.55 (mul 0.45 (smoothstep 0.55 0.95 facing)))))
     (set s.spec 0.9)
     (set s.rough 220)
     (set s.cavity 1)
     (set s.rim (vec3 0.35 0.4 0.5))
     (set s.emitColor (vec3 1 0.52 0.12))
     (set s.glow (pow facing 6))))
  (paint :id 16 :model hard :desc "A clear coat over paint: Schlick's Fresnel reflects the sky, a sharp sun glint."
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul t.fresnel 0.5))) (mul t.fresnel t.sky 0.9) t.glint (mul t.key (pow t.nh 40) 0.08))))
  (glass :id 17 :model hard :desc "Tinted glass that mostly reflects."
   :shade (set rgb (add (mul t.albedo t.fill 0.35) (mul (mix 0.06 1 t.fresnel) t.sky (add 0.55 (div (mul 0.45 t.albedo) (max 0.001 (max t.albedo.r (max t.albedo.g t.albedo.b)))))) t.glint)))
  (chrome :id 18 :model hard :desc "Chrome: the sky in the paint's colour."
   :shade (set rgb (add (mul t.albedo (mix t.sky t.horizon 0.3) (mix 0.75 1 t.fresnel)) (mul t.albedo t.key t.ndl 0.2) (mul t.glint 1.4))))
  (rubber :id 19 :model hard :desc "Rubber: matte, a broad faint sheen."
   :shade (set rgb (add (mul t.diffuse 0.9) (mul t.sky t.fresnel 0.12) (mul t.key (pow t.nh 18) 0.03))))
  (lamp :id 20 :model hard :desc "A lamp lens; it glows by the lamps' level (Light.lamp) times its emission."
   :shade (set rgb (add (mul t.diffuse 0.5) (mul t.fresnel t.sky 0.5) t.glint)))
  (rust :id 21 :model hard
   :desc "Paint that rusts from the ground up (the rest pose's metres, c.rest: the patches stay on a moving limb; most below 1.3 m), in blotches and streaks that run down, with dark pits that also tilt the normal. A gradient, so it shows at phone size. c.wear adds to it (a unit's wear; Parkie)."
   :surface (do (let r c.rest) (let a (add r.xy (mul r.z (vec2 0.63 0.73))))
     (let blot (add (mul 0.6 (pigment (mul a 2.7))) (mul 0.4 (pigment (mul a 7.3)))))
     (let drip (pigment (vec2 (mul (add r.x r.z) 13) (mul r.y 1.1))))
     (let rust (clamp (add (mul 0.9 (smoothstep 1.4 0.1 r.y)) (mul 1.7 (sub blot 0.5)) (mul 0.6 (sub drip 0.45)) c.wear) 0 1))
     (let grain (pigment (mul a 41)))
     (let pit (mul (smoothstep 0.68 0.93 grain) rust))
     (set s.albedo (mul (mix s.albedo (mix (vec3 0.46 0.16 0.045) (vec3 0.15 0.055 0.025) (pigment (mul a 11))) rust) (sub 1 (mul 0.55 pit))))
     (set s.n (unit (add s.n (mul 0.45 rust (sub (vec3 grain (pigment (add (mul a 37) 7)) (pigment (add (mul a 29) 3))) 0.5)))))
     (set s.blend rust))
   :shade (set rgb (mix (add (mul t.diffuse (sub 1 (mul t.fresnel 0.3))) (mul t.fresnel t.sky 0.3) (mul t.glint 0.4)) (add (mul t.diffuse 0.92) (mul t.key (pow t.nh 10) 0.025)) s.blend)))
  ; ---- People (characters/person-field.js), drawn as a fleet in env 5: Drift City's walkers' materials
  ; (drift-city/src/scene.wgsl surface() case 24, parts 1-8; propPerson's 20-27), values copied, not restyled.
  ; Patterns use the part's own frame (c.q: the frame of the region's first primitive), so they do not slide over
  ; a person who walks; c.species is the night level (0 day .. 1 night; field-fleet.js fleetState); fine detail
  ; fades to its mean where a pixel is larger than it (c.footprint). Emission is added after the roll-off and
  ; scaled by the lamps' level (Light.lamp = 0.3 + 0.7 x night for people, body.js lampLevel): a finish that
  ; copies Drift's (k0 + k1 x windows) divides by it.
  (suit :id 22 :model hard
   :desc "Drift's workwear suit, upper body (case 24, part 1): quilted insulation in bands, a stitched seam, wear in the weave, mottling; a soft broad sheen."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 110)) 0 1))
     (var wv 0.5)
     (when (gt fine 0) (set wv (mix 0.5 (noise3 (mul q 55)) fine)))
     (let mo (noise3 (add (mul q 6) (vec3 3.1 7.7 1.3))))
     (let fq (clamp (sub 1.6 (mul c.footprint 120)) 0 1))
     (let groove (mix 0.225 (pow (abs (sin (mul c.rest.y 26))) 12) fq))
     (let quilt (sub 1 (mul 0.22 groove)))
     (let u (add (mul q.x 3) (mul q.z 3)))
     (let fw (max 0.002 (mul c.footprint 4.3)))
     (let seam (mul (smoothstep (add 0.0075 fw) (sub 0.0075 fw) (abs (sub (fract u) 0.5))) (clamp (div 0.0075 fw) 0 1) (step -0.15 q.y)))
     (var a (mul s.albedo quilt (add 0.82 (mul 0.26 wv)) (add 0.85 (mul 0.25 mo))))
     (set a (mix a (add (mul a 0.55) (vec3 0.03)) seam))
     (set s.albedo a)
     (set s.n (unit (add s.n (vec3 0 (mul 0.16 fq (sin (mul c.rest.y 52))) 0))))
     (set s.blend mo))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.12) (mul t.key (pow t.nh 12) (add 0.22 (mul 0.2 s.blend)) 0.12))))
  (suitLeg :id 23 :model hard
   :desc "Drift's suit on the legs (case 24, part 1): the weave and mottling, and tholin dust climbing from the boots (Drift: to 0.35 m, 0.7 m on lopers; here by the distance down the leg in the thigh's frame, c.q.y, about 0.71 m less it above the ground of a 1.7 m person)."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 110)) 0 1))
     (var wv 0.5)
     (when (gt fine 0) (set wv (mix 0.5 (noise3 (mul q 55)) fine)))
     (let mo (noise3 (add (mul q 6) (vec3 3.1 7.7 1.3))))
     (var a (mul s.albedo (add 0.82 (mul 0.26 wv)) (add 0.85 (mul 0.25 mo))))
     (let high (sub 0.71 q.y))
     (let dustH (add 0.5 (mul 0.2 mo)))
     (set a (mix a (mul (vec3 0.32 0.2 0.1) (add 0.8 (mul 0.3 wv))) (mul (smoothstep dustH 0.05 high) 0.85)))
     (set s.albedo a)
     (set s.blend mo))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.12) (mul t.key (pow t.nh 12) (add 0.22 (mul 0.2 s.blend)) 0.12))))
  (boot :id 24 :model hard
   :desc "Boots and gloves (case 24, part 2): scuffed rubber, caked with tholin at the soles (what faces down)."
   :surface (do
     (let fine (clamp (sub 2 (mul c.footprint 80)) 0 1))
     (var sc 0.5)
     (when (gt fine 0) (set sc (mix 0.5 (noise3 (mul c.q 40)) fine)))
     (let cake (clamp (add (mul 0.9 (smoothstep 0.35 -0.45 c.ng.y)) (mul 0.25 (sub sc 0.5))) 0 0.9))
     (set s.albedo (mix (mul s.albedo (add 0.8 (mul 0.5 sc))) (vec3 0.28 0.17 0.09) cake))
     (set s.blend sc))
   :shade (set rgb (add (mul t.diffuse 0.95) (mul t.fresnel t.sky 0.2) (mul t.key (pow t.nh (add 8 (mul 10 s.blend))) 0.5 0.1))))
  (visor :id 25 :model hard
   :desc "Visors and bubble helmets (case 24, part 3): black glass with the sky in it (0.3 + 0.6 Fresnel), a sharp glint, tinted by the paint (gold for gliders), the face faintly lit inside, more at night (half Drift's 0.03 + 0.18: here it is added after the tone transform; it fades to the rim as the square of n.v)."
   :surface (do
     (let night c.species)
     (set s.emitColor (vec3 1 0.7 0.45))
     ; the glow is inside the glass: full where the visor faces you, none at the rim (where the sky is)
     (let face (clamp (dot s.n c.view) 0 1))
     (set s.emit (div (mul (add 0.015 (mul 0.09 night)) face face) (add 0.3 (mul 0.7 night)))))
   :shade (do
     (let tint (div t.albedo (max 0.001 (max t.albedo.r (max t.albedo.g t.albedo.b)))))
     (set rgb (add (mul t.albedo t.fill 0.04) (mul t.sky (add 0.3 (mul 0.6 t.fresnel)) (mix (vec3 1) tint 0.7)) (mul t.glint 1.6) (mul t.key (pow t.nh 200) 0.6)))))
  (shell :id 26 :model hard
   :desc "Android shells (case 24, part 7): black lacquer, brass, porcelain or chrome; hard and polished (spec 1.3, rough 0.12), the sky in it (0.2 + 0.6 Fresnel). Fine scratches scatter its glints."
   :surface (do
     (let wear (abrasion c.q c.footprint))
     (set s.blend (max wear.x wear.y))
     (set s.albedo (mix s.albedo (vec3 0.28 0.3 0.32) (mul 0.62 s.blend))))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.5 t.fresnel))) (mul t.sky (add 0.2 (mul 0.6 t.fresnel)) (mix (vec3 1) t.albedo 0.5)) (mul (add (mul t.key (pow t.nh 60) 0.4) t.glint) (sub 1 (mul 0.7 s.blend))))))
  (mask :id 27 :model hard
   :desc "An android's masked face (the shell, part 7) with plates: a brow line over the lit slit, seams down the cheeks, a grille at the mouth and a ridge for the nose, in the head's frame (c.q, +z the face; metres of a 0.115 m head). Lines fade where a pixel is wider than them."
   :surface (do
     (let q c.q)
     (let fw (max 0.0015 c.footprint))
     (let front (smoothstep 0.02 0.07 q.z))
     (let brow (smoothstep (add 0.003 fw) 0 (abs (sub q.y 0.035))))
     (let cheek (mul (smoothstep (add 0.003 fw) 0 (abs (sub (abs q.x) 0.05))) (smoothstep 0.01 -0.01 q.y) (smoothstep -0.09 -0.06 q.y)))
     (let grilleBox (mul (smoothstep 0.034 0.028 (abs q.x)) (smoothstep -0.085 -0.08 q.y) (smoothstep -0.045 -0.05 q.y)))
     (let grille (mul grilleBox (smoothstep 0.35 0.7 (abs (sin (mul q.y 520)))) (clamp (div 0.004 fw) 0 1)))
     (let lines (mul front (max (max brow cheek) grille) (clamp (div 0.006 fw) 0 1)))
     (set s.albedo (mul s.albedo (sub 1 (mul 0.6 lines))))
     (let ridge (mul front (smoothstep 0.012 0 (abs q.x)) (smoothstep 0.03 0.0 q.y) (smoothstep -0.05 -0.03 q.y)))
     (set s.n (unit (add s.n (mul (spin c.turn (vec3 (mul (sign q.x) 0.35 ridge) (mul 0.5 brow front) 0)) 1)))))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.5 t.fresnel))) (mul t.sky (add 0.2 (mul 0.6 t.fresnel)) (mix (vec3 1) t.albedo 0.5)) (mul t.key (pow t.nh 60) 0.4) t.glint)))
  (band :id 28 :model hard
   :desc "Retroreflective bands (case 24, part 1: albedo 0.6, 0.62, 0.58): they flare where they face the viewer, 0.9 x pow(n.v, 4) x (0.04 + 0.35 x night), in (0.9, 0.95, 0.85)."
   :surface (do
     (let night c.species)
     (let face (clamp (dot c.ng c.view) 0 1))
     (set s.emitColor (vec3 0.9 0.95 0.85))
     (set s.emit (div (mul 0.9 (pow face 4) (add 0.04 (mul 0.35 night))) (add 0.3 (mul 0.7 night))))))
  (cape :id 29 :model hard
   :desc "A glider's wing-cape (case 24, part 5): neon cloth (the paint, Drift's neon x 0.6), light through it from behind (0.45), a glow of its own (0.05 + 0.4 x night), a sheen at grazing angles."
   :surface (do
     (let night c.species)
     (set s.emit (div (add 0.05 (mul 0.4 night)) (mul 0.6 (add 0.3 (mul 0.7 night)))))
     (set s.n (unit (add s.n (mul 0.12 (sub (vec3 (noise3 (mul c.p 7)) 0.5 (noise3 (add (mul c.p 7) (vec3 5.1)))) (vec3 0.5)))))))
   :shade (set rgb (add (mul t.diffuse 0.9) (mul t.albedo t.key (max 0 (neg t.ndl)) 0.45) (mul t.albedo (add t.key t.fill) 0.4 (pow (div (max 0 (sub t.fresnel 0.04)) 0.96) 0.6)))))
  (fitting :id 30 :model hard
   :desc "Packs, belts and fittings (case 24, parts 4 and 10). Wire wool dulls the enamel. A cut shows blue-green primer and sometimes bright metal."
   :surface (do
     (let wear (abrasion c.q c.footprint))
     (let lacquer (mul s.albedo (add 0.8 (mul 0.3 (noise3 (add (mul c.q 7) (vec3 2.3)))))))
     (let scourTint (mix lacquer (vec3 0.48 0.34 0.245) (mul 0.78 wear.x)))
     (let groove (mix (vec3 0.016 0.185 0.19) (vec3 0.55 0.56 0.58) (smoothstep 0.73 0.97 wear.y)))
     (set s.albedo (mix scourTint groove wear.y))
     (set s.blend (max wear.x wear.y)))
   :shade (set rgb (add (mul t.diffuse (sub 1 (mul 0.4 t.fresnel))) (mul t.fresnel t.sky (add 0.5 (mul 0.4 s.blend))) (mul t.key (pow t.nh (sub 18 (mul 7 s.blend))) (sub 0.15 (mul 0.082 s.blend))) (mul t.glint (sub 0.5 (mul 0.42 s.blend))))))
  (cloth :id 31 :model hard
   :desc "Wool and cotton (propPerson case 20: albedo x 0.78 + 0.34 wool noise, a tweed fleck 0.05; spec 0.06): matte with a fabric sheen at grazing angles (the key and fill along the rim)."
   :surface (do
     (let q c.q)
     (let fine (clamp (sub 2 (mul c.footprint 90)) 0 1))
     (var wool 0.5)
     (when (gt fine 0) (set wool (mix 0.5 (noise3 (mul q 38)) fine)))
     (let fleck (mul (step 0.93 (hash3 (floor (mul q 180)))) (clamp (sub 2 (mul c.footprint 400)) 0 1)))
     (set s.albedo (add (mul s.albedo (add 0.78 (mul 0.34 wool))) (mul (vec3 0.05) fleck))))
   :shade (set rgb (add (mul t.diffuse 0.97) (mul t.albedo (add t.key t.fill) 0.35 (pow (div (max 0 (sub t.fresnel 0.04)) 0.96) 0.6)) (mul t.key (pow t.nh 8) 0.012)))))
 (models
  (shadeCharacter :desc "Envs 0-4: the dragon worlds' fire and gem light (0-3) and a character under the world's sun, sky and a lantern (4)."
   :args [c Ctx s Surface L Light] :type vec3
   :body (do
     (let env c.env) (let n s.n) (let albedo s.albedo) (let p c.p) (let view c.view)
     (let rim (pow (sub 1 (clamp (dot c.ng view) 0 1)) 3))
     (let yaw L.control.z)
     (let day (if (eq env 1) 0 1))
     (let localSun (vec3 (add (mul 0.77 (cos yaw)) (mul 0.67 (sin yaw))) 0.43 (sub (mul 0.77 (sin yaw)) (mul 0.67 (cos yaw)))))
     (let key (unit (if (eq env 2) localSun (mix (vec3 0.55 0.85 0.55) (vec3 -0.6 0.88 0.67) day))))
     (let sun (unit (vec3 -0.79 0.45 -0.57)))
     (let sky (mix (vec3 0.29 0.19 0.147) (vec3 0.41 0.55 0.8) (add (mul n.y 0.5) 0.5)))
     (let warm (vec3 1 0.445 0.16))
     (let diffuse (max 0 (dot key n)))
     (let bounce (max 0 (dot sun n)))
     (let occ (if (eq env 1) (add 0.32 (mul 0.68 (smoothstep 0.02 1.32 p.y))) 1))
     (let front (mix (vec3 0.49 0.72 1.12) (vec3 1.18 1.01 0.82) day))
     (let base (mul albedo (add (mul sky (mix 0.39 0.61 day)) (mul diffuse front) (mul warm bounce 2.12))))
     (let glint (mul s.spec (pow (max 0 (dot (unit (add view key)) n)) s.rough)))
     (let border (mul (add 0.011 (mul 0.64 rim)) (add 0.18 (mul 1.55 bounce))))
     (var rgb (mul occ (add base s.scatter (mul front glint) (mul warm border) (mul (vec3 0.26 0.52 0.95) rim diffuse 0.33))))
     (when (eq env 2)
       (let ambient (mix (vec3 0.26 0.24 0.216) (vec3 0.59 0.77 1) (add 0.5 (mul 0.5 n.y))))
       (let foot (if (eq c.species 2) 1 (add 0.37 (mul 0.63 (smoothstep 0 (if (eq c.species 1) 0.16 1.2) p.y)))))
       (let skyGloss (mul (vec3 0.13 0.2 0.29) rim (add 0.4 (mul 0.6 (max n.y 0)))))
       (set rgb (mul foot (add (mul albedo (add ambient (mul (vec3 1.08 1 0.83) diffuse))) (mul s.scatter 0.6) skyGloss glint))))
     (when (eq env 3)
       ; warm backlight and cool sky fill in the clearing, in each fox's own frame
       (let toLight (unit (vec3 (add (mul -0.32 (cos yaw)) (mul 0.85 (sin yaw))) 0.48 (sub (mul -0.32 (sin yaw)) (mul 0.85 (cos yaw))))))
       (let fill (mix (vec3 0.35 0.3 0.29) (vec3 0.6 0.68 0.78) (add 0.5 (mul 0.5 n.y))))
       (let sunlit (max 0 (dot n toLight)))
       (let edgeLight (mul (vec3 1 0.62 0.23) rim (add 0.09 (mul 0.78 sunlit))))
       (let gleam (add (mul 0.82 s.spec (pow (max 0 (dot (unit (add view toLight)) n)) s.rough)) (mul 0.54 glint)))
       (let shadow (add 0.34 (mul 0.66 (smoothstep 0 0.165 p.y))))
       (set rgb (mul shadow (add (mul albedo (add fill (mul (vec3 0.9 0.67 0.39) sunlit))) edgeLight (vec3 gleam) s.scatter))))
     (when (eq env 4)
       ; wrapped diffuse with a warm band where light enters the fur, a back-lit halo, field AO, a lantern
       (let sunDir c.sun)
       (let keyLight L.accent.xyz)
       (let skyLight (mul (mix (vec3 0.3 0.28 0.26) (vec3 0.56 0.66 0.86) (add 0.5 (mul 0.5 n.y))) L.accent.w))
       (let ndl (dot n sunDir))
       (let wrapped (max 0 (div (add ndl 0.45) 1.45)))
       (let enter (mul (vec3 1 0.6 0.4) (max 0 (sub wrapped (max ndl 0)))))
       (let halo (mul rim (add (mul skyLight 0.55) (mul keyLight 0.9 (pow (max 0 (dot (neg view) sunDir)) 2))) s.rim))
       (let gloss (mul s.spec (pow (max 0 (dot (unit (add view sunDir)) n)) s.rough) keyLight))
       (let toLamp (sub L.flame.xyz p))
       (let lampFall (div L.flame.w (add 1 (mul 0.09 (dot toLamp toLamp)))))
       (let lamp (mul (vec3 1 0.6 0.28) lampFall (add 0.25 (mul 0.75 (max 0 (div (add (dot n (unit toLamp)) 0.3) 1.3))))))
       (let direct (if (ge s.diffuse 0) (add s.diffuse (mul 0.3 enter)) (add (max ndl 0) (mul 0.55 enter))))
       (set rgb (add (mul s.cavity (add (mul albedo (add skyLight (mul keyLight direct) lamp)) halo (mul s.sheen keyLight))) gloss))
       (set rgb (add rgb (mul (if (lt s.emitColor.x 0) albedo s.emitColor) s.emit s.glow))))
     (when (eq env 6)
       ; a cave (worlds/placed.js fieldLight, field-actors.js caveState; docs/squibb-chamber-20261215.md): daylight
       ; comes in by the opening only. L.accent: the opening's centre on the ground (xyz) and its radius (w);
       ; L.control.z, w: the sun's azimuth and the sine of its elevation, all in the field's own frame (y up).
       ; The sun lights a point when the ray to it leaves by the opening; the sky by the share of it the opening
       ; covers; under them a faint warm bounce. The flame and the beacon (the lava) below add their light.
       (let opening L.accent.xyz)
       (let mouth L.accent.w)
       (let depth (max 0 (sub opening.y p.y)))
       (let rise L.control.w)
       (let level (sqrt (max 0 (sub 1 (mul rise rise)))))
       (let toSun (vec3 (mul level (sin L.control.z)) rise (mul level (cos L.control.z))))
       (let daylight (smoothstep -0.06 0.1 rise))
       (let across (length (sub (vec2 p.x p.z) (vec2 opening.x opening.z))))
       (let skyShare (mul (sub 1 (div depth (sqrt (add (mul depth depth) (mul mouth mouth))))) (smoothstep (mul 2.5 mouth) mouth across)))
       (let reach (div depth (max rise 0.02)))
       (let exit (length (sub (add (vec2 p.x p.z) (mul (vec2 toSun.x toSun.z) reach)) (vec2 opening.x opening.z))))
       (let sunSeen (if (gt depth 0) (smoothstep mouth (mul 0.85 mouth) exit) 1))
       (let skyLight (mul (vec3 0.33 0.42 0.58) skyShare (add 0.55 (mul 0.45 n.y))))
       (let sunLight (mul (vec3 1.18 1.01 0.82) sunSeen (max 0 (dot n toSun))))
       (let warmth (mul (vec3 0.05 0.032 0.024) (add 0.6 (mul 0.4 (max n.y 0)))))
       (set rgb (mul albedo (add warmth (mul daylight (add skyLight sunLight))))))
     (when (eq env 7)
       ; a body in water (field-water.js; c.sun, the world's sun in the actor's frame): L.flame.xyz the water's
       ; extinction per metre, L.flame.w the surface's height; L.accent the sun's light (rgb) and the sky's (w);
       ; L.beacon.w the time (s) for caustics; c.species the night level (the glow). The sun and sky fall off
       ; with the water above the point (Beer-Lambert); gel takes a wrapped diffuse, light through it from
       ; behind, its scatter and a rim of the sky; the colour comes back premultiplied by s.opacity.
       (let under (max 0 (sub L.flame.w p.y)))
       (let dim (exp (mul (neg L.flame.xyz) under)))
       (let sunDir c.sun)
       (let keyLight (mul L.accent.xyz dim))
       (let skyLight (mul (mix (vec3 0.16 0.26 0.27) (vec3 0.36 0.52 0.56) (add 0.5 (mul 0.5 n.y))) L.accent.w dim))
       (let ndl (dot n sunDir))
       (let wrap (max 0 (div (add ndl 0.6) 1.6)))
       (let through (pow (max 0 (dot (neg view) sunDir)) 3))
       (let caust (mul (caustic (vec2 p.x p.z) L.beacon.w) (smoothstep 0 0.3 under) (max 0 ndl)))
       (let lit (add skyLight (mul keyLight (add wrap (mul 1.6 caust)))))
       (let inner (mul s.scatter (add skyLight (mul keyLight (add (mul 0.6 wrap) (mul 1.4 through))))))
       (let gloss (mul s.spec (pow (max 0 (dot (unit (add view sunDir)) n)) s.rough) keyLight))
       (let sheen (mul rim (add skyLight (mul keyLight 0.3)) s.rim))
       (let glow (mul s.emitColor s.emit c.species))
       (set rgb (add (mul (add (mul albedo lit) inner) s.opacity) gloss sheen glow)))
     (when (and (ne env 4) (ne env 7))
       (set rgb (add rgb (mul albedo s.emit)))
       ; a cave light's own colours (env 6; field-actors.js caveState; a Drift room's two lamps, titan-rooms.js):
       ; L.control.y packs the beacon's and the flame's r g b at 4 bits each, beacon 4096 + flame; 0 for none
       (let packed (if (eq env 6) L.control.y 0))
       (let hiB (floor (div packed 4096)))
       (let loF (sub packed (mul hiB 4096)))
       (let bR (floor (div hiB 256)))
       (let bG (floor (div (sub hiB (mul bR 256)) 16)))
       (let ownGem (div (vec3 bR bG (sub hiB (add (mul bR 256) (mul bG 16)))) 15))
       (let fR (floor (div loF 256)))
       (let fG (floor (div (sub loF (mul fR 256)) 16)))
       (let ownFire (div (vec3 fR fG (sub loF (add (mul fR 256) (mul fG 16)))) 15))
       (let toFire (sub L.flame.xyz p))
       (let heat (div L.flame.w (add 0.2 (dot toFire toFire))))
       (let fire (if (gt loF 0.5) ownFire (vec3 1 0.23 0.026)))
       (set rgb (add rgb (mul fire heat (add albedo 0.12) (add 0.29 (mul 0.71 (max 0 (dot n (unit toFire))))))))
       (let toGem (sub L.beacon.xyz p))
       ; the beacon's colour: L.accent (the gem's), or in a cave (env 6, where L.accent is the opening) the lava's or
       ; the light's own
       (let gem (if (eq env 6) (if (gt hiB 0.5) ownGem (vec3 1 0.42 0.12)) L.accent.xyz))
       (set rgb (add rgb (div (mul gem L.beacon.w (add 0.018 albedo) (max 0 (dot n (unit toGem)))) (add 0.16 (dot toGem toGem))))))
     (return rgb)))
  (shadeHard :desc "Env 5: hard surfaces (vehicles, Parkie) under the world's sun and sky (world frame), then the finish's own mix (:shade); its emission is added after the roll-off (surfaceColor)."
   :args [c Ctx s Surface L Light id f32] :type vec3
   :body (do
     (let n s.n) (let v c.view) (let albedo s.albedo)
     (let sun c.sun) (let key L.accent.xyz) (let amb L.accent.w) (let zenith L.flame.xyz)
     (let horizon (mix zenith (mul (vec3 0.86 0.88 0.9) amb) 0.55))
     (let r (reflect (neg v) n))
     (let ground (add (mul (vec3 0.05 0.05 0.052) amb) (mul key 0.02)))
     (let sky (if (lt r.y -0.02) ground (mix horizon zenith (smoothstep 0 0.6 r.y))))
     (let face (clamp (dot n v) 0 1))
     (let fresnel (add 0.04 (mul 0.96 (pow (sub 1 face) 5))))
     (let ndl (max (dot n sun) 0))
     (let fill (mul (mix (vec3 0.36 0.34 0.31) (vec3 0.62 0.7 0.82) (add 0.5 (mul 0.5 n.y))) amb))
     ; the car's own shade underneath (actor metres, ground at y=0)
     (let under (add 0.45 (mul 0.55 (smoothstep 0.05 0.55 c.p.y))))
     (let diffuse (mul albedo (add (mul key ndl) (mul fill under))))
     (let hv (unit (add v sun)))
     (let nh (max (dot n hv) 0))
     (let glint (mul key (pow nh 420) 6 (step 0 ndl)))
     (return (shade id (HardTerms albedo diffuse fresnel sky horizon glint key nh ndl fill) s))))
  (surfaceColor :desc "The whole surface: the finish (by id) on the paint, the lighting model of the env, the roll-off; rgb premultiplied by the opacity (w)."
   :args [c Ctx paint vec4 id f32 L Light] :type vec4
   :body (do
     (let s (surface id c (Surface (max paint.xyz (vec3 0)) c.ng 0.055 30 (vec3 0) 1 (vec3 0) -1 1 (vec3 1) (vec3 -1) paint.w 0 1)))
     ; a hard surface's lamps (L.lamp: the emitter's radiance, emissive.js) are light, not paint: after the roll-off,
     ; in the finish's emission colour (emitColor; below 0: the albedo)
     (when (eq c.env 5) (return (vec4 (emitOver (tone (shadeHard c s L id)) (mul (if (lt s.emitColor.x 0) s.albedo s.emitColor) s.emit L.lamp)) 1)))
     (when (eq c.env 7) (return (vec4 (tone (shadeCharacter c s L)) s.opacity)))
     (return (vec4 (mul (tone (shadeCharacter c s L)) s.opacity) s.opacity))))))
`

// The contract of the per-material functions (material-ir.js compiles :surface and :shade into these).
const CONTRACT = Object.freeze({
  models: ['character', 'hard'],
  surface: { args: ['c', 'Ctx', 's0', 'Surface'], type: 'Surface', input: 's0', fallback: 's0' },
  shade: { args: ['t', 'HardTerms', 's', 'Surface'], type: 'vec3', input: 't.diffuse', fallback: 'm_shadeDefault(t,s)' },
})

function normalize(lib) {
  return {
    structs: Object.fromEntries(Object.entries(lib.structs ?? {}).map(([k, v]) => [k, v.fields])),
    consts: lib.consts ?? {},
    functions: lib.functions ?? {},
    externs: lib.externs ?? {},
    materials: lib.materials ?? {},
    models: lib.models ?? {},
    contract: CONTRACT,
  }
}

/** The shipped library, parsed (structs, consts, functions, externs, materials, models). */
export const library = Object.freeze(normalize(sexprToMaterialLibrary(LIBRARY_SOURCE)))

let current = library,
  version = 0
const cache = new Map()

/** The library the shaders are compiled from now: the shipped one plus any model's own materials. */
export const materialLibrary = () => current
/** Increases when a model's materials change the library (field-gpu.js rebuilds its pipelines). */
export const materialVersion = () => version

/** WGSL or GLSL source of the current library (cached per version). */
export function materialSource(lang) {
  const key = lang + version
  let s = cache.get(key)
  if (!s) {
    // keep the current version only: an edited material (a live drag) makes a version a step
    for (const k of cache.keys()) if (k.startsWith(lang)) cache.delete(k)
    cache.set(key, (s = compileMaterials(current, lang)))
  }
  return s
}

/** Finish names by id, for one model: character (0..15) or hard (16..). */
export const finishNames = (model) =>
  Object.entries(current.materials)
    .filter(([, m]) => m.model === model)
    .sort((a, b) => a[1].id - b[1].id)
    .map(([name]) => name)

/** The id of a finish name, or -1. */
export const finishId = (name) => (Object.hasOwn(current.materials, name) ? current.materials[name].id : -1)

/**
 * Add or replace materials from a model document (doc.materials: { name: { id?, model, surface, shade } }).
 * A new name takes the next free id of its model. The changed library is compiled for both languages before it
 * is used, so a fault throws here with the material's name and nothing changes. Returns the names changed.
 */
export function useMaterials(materials) {
  if (!materials || typeof materials !== 'object') return []
  const next = { ...current, materials: { ...current.materials } }
  const changed = []
  for (const [name, m] of Object.entries(materials)) {
    const old = next.materials[name]
    const model = m.model ?? old?.model ?? 'character'
    let id = m.id ?? old?.id
    if (id === undefined) {
      const used = new Set(Object.values(next.materials).map((x) => x.id))
      id = model === 'hard' ? 16 : 0
      while (used.has(id)) id++
      if (model === 'character' && id > 15) throw Error('No free character finish id for ' + name)
    }
    const entry = { ...m, id, model }
    if (old && JSON.stringify(old) === JSON.stringify(entry)) continue
    next.materials[name] = entry
    changed.push(name)
  }
  if (!changed.length) return changed
  compileMaterials(next, 'wgsl')
  compileMaterials(next, 'glsl')
  current = Object.freeze(next)
  version++
  return changed
}

/** The definitions of the named finishes, as a doc's `materials` record (for the s-expression of a model). */
export function materialsOf(names) {
  const out = {}
  for (const n of names) if (Object.hasOwn(current.materials, n)) out[n] = current.materials[n]
  return out
}

/** Back to the shipped library (tests). */
export function resetMaterials() {
  current = library
  version++
}

// The finish names a Lucid document uses (material.finish or params.finish of any node).
function finishesUsed(doc) {
  const used = new Set()
  const walk = (x, depth = 0) => {
    if (!x || typeof x !== 'object' || depth > 96) return
    if (Array.isArray(x)) return x.forEach((v) => walk(v, depth + 1))
    if (typeof x.finish === 'string') used.add(x.finish)
    for (const [k, v] of Object.entries(x)) if (k !== 'materials') walk(v, depth + 1)
  }
  walk(doc.root)
  walk(doc.defs)
  return used
}

/**
 * The document with the definitions of every finish it uses in `materials` (its own first, the library's for
 * the rest), so an agent that reads the model's s-expression (live-model.js, lucid_get_source) reads its
 * materials and can edit them. A library entry it leaves unchanged changes nothing when compiled (useMaterials).
 */
export function withMaterials(doc) {
  if (doc?.fieldVersion !== 1) return doc
  const own = doc.materials ?? {}
  const missing = [...finishesUsed(doc)].filter((n) => !Object.hasOwn(own, n))
  if (!missing.length) return doc
  return { ...doc, materials: { ...materialsOf(missing), ...own } }
}
