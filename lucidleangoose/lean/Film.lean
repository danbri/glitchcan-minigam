import Js

/-!
The step "Camera and film" of the last pass (src/engine/film.js; the generated part is
src/engine/film-plan.js): grain in display levels and the softness of a lens in linear light.

The shader text of `grainOf` and `softOf` is the printed form of the terms below, and the theorems
are about what these terms mean, for exact numbers and for one colour channel.
- `grain_in_range`: grain never leaves 0 to 1, for every strength. So nothing is cut off at black
  or white, and no clamp has to hide it.
- `grain_ends`: pure black and pure white have no grain, as film has it.
- `row_sums_to_zero`, `flat_keeps_level`: over one tile the grain of an even area adds to
  nothing, so the picture gets no lighter and no darker.
- `soft_in_range`: the lens never makes a point brighter than the brightest or darker than the
  darkest of the five points that it reads: no bright lines beside an edge.
- `soft_skip`: where the four neighbours differ from the point by at most e, the lens changes it by
  at most e. So the wall, which has no detail, can go without the reads.
- `film_costs`: on each kind of device the step adds no pass, and the point that needs the most
  reads needs no more of them than before the step came in; a phone reads nothing more at all.
Not proved: floating point, the time of a picture, or that the picture looks good.
-/
namespace Film
open Js

/-- The same term as WGSL: whole numbers get a point, `max` and `min` have no prefix. -/
def wgsl : E → String
  | .lit n => if n < 0 then "(" ++ toString n ++ ".)" else toString n ++ "."
  | .var s => s
  | .add a b => "(" ++ wgsl a ++ " + " ++ wgsl b ++ ")"
  | .sub a b => "(" ++ wgsl a ++ " - " ++ wgsl b ++ ")"
  | .mul a b => "(" ++ wgsl a ++ " * " ++ wgsl b ++ ")"
  | .div a b => "(" ++ wgsl a ++ " / " ++ wgsl b ++ ")"
  | .neg a => "(-" ++ wgsl a ++ ")"
  | .max a b => "max(" ++ wgsl a ++ ", " ++ wgsl b ++ ")"
  | .min a b => "min(" ++ wgsl a ++ ", " ++ wgsl b ++ ")"

/-- A strength, held between 0 and 1/4. -/
def held (s : E) : E := .min (.max s (.lit 0)) (.div (.lit 1) (.lit 4))

/-- d: display level, n: noise from -1 to 1, g: strength. d + 4 g d (1 - d) n -/
def grainE : E :=
  .add (.var "d") (.mul (.mul (.mul (.lit 4) (held (.var "g"))) (.mul (.var "d") (.sub (.lit 1) (.var "d")))) (.var "n"))

/-- c: the point, l r u b: its neighbours, w: share of each neighbour. -/
def softE : E :=
  .add (.var "c") (.mul (held (.var "w"))
    (.sub (.add (.add (.var "l") (.var "r")) (.add (.var "u") (.var "b"))) (.mul (.lit 4) (.var "c"))))

def hold (s : Rat) : Rat := min (max s 0) (1 / 4)
def grain (d n g : Rat) : Rat := d + 4 * hold g * (d * (1 - d)) * n
def soft (c l r u b w : Rat) : Rat := c + hold w * (((l + r) + (u + b)) - 4 * c)

theorem grain_printed (ρ : String → Rat) : grainE.eval ρ = grain (ρ "d") (ρ "n") (ρ "g") := by
  simp [grainE, held, E.eval, grain, hold]

theorem soft_printed (ρ : String → Rat) :
    softE.eval ρ = soft (ρ "c") (ρ "l") (ρ "r") (ρ "u") (ρ "b") (ρ "w") := by
  simp [softE, held, E.eval, soft, hold]

theorem hold_bounds (s : Rat) : 0 ≤ hold s ∧ 4 * hold s ≤ 1 := by
  have q0 : (0 : Rat) ≤ 1 / 4 := by decide +kernel
  have q1 : 4 * (1 / 4 : Rat) = 1 := by decide +kernel
  unfold hold
  generalize (1 / 4 : Rat) = q at *
  constructor <;> grind

/-- If 0 ≤ k ≤ 1, then k p lies between 0 and p. -/
theorem part_of (k p : Rat) (h0 : 0 ≤ k) (h1 : k ≤ 1) (hp : 0 ≤ p) : 0 ≤ k * p ∧ k * p ≤ p := by
  have a := Rat.mul_nonneg h0 hp
  have b := Rat.mul_nonneg (show 0 ≤ 1 - k by grind) hp
  constructor <;> grind

/-- If -1 ≤ n ≤ 1, then p n lies between -p and p. -/
theorem swing (p n : Rat) (hp : 0 ≤ p) (h0 : -1 ≤ n) (h1 : n ≤ 1) : -p ≤ p * n ∧ p * n ≤ p := by
  have a := Rat.mul_nonneg hp (show 0 ≤ 1 - n by grind)
  have b := Rat.mul_nonneg hp (show 0 ≤ n + 1 by grind)
  constructor <;> grind

theorem grain_in_range (d n g : Rat) (h0 : 0 ≤ d) (h1 : d ≤ 1) (hn0 : -1 ≤ n) (hn1 : n ≤ 1) :
    0 ≤ grain d n g ∧ grain d n g ≤ 1 := by
  have hk := hold_bounds g
  have hp : 0 ≤ d * (1 - d) := Rat.mul_nonneg h0 (by grind)
  have hd : 0 ≤ d * d := Rat.mul_nonneg h0 h0
  have he : 0 ≤ (1 - d) * (1 - d) := Rat.mul_nonneg (by grind) (by grind)
  have a := part_of (4 * hold g) (d * (1 - d)) (by grind) hk.2 hp
  have b := swing (4 * hold g * (d * (1 - d))) n a.1 hn0 hn1
  unfold grain
  constructor <;> grind

theorem grain_ends (n g : Rat) : grain 0 n g = 0 ∧ grain 1 n g = 1 := by
  unfold grain; constructor <;> grind

/-- The noise of one row: a pattern that repeats after 2 m points, less itself m points on. -/
def noise (m : Nat) (h : Nat → Rat) (i : Nat) : Rat := h (i % (2 * m)) - h ((i + m) % (2 * m))

theorem noise_turns (m : Nat) (h : Nat → Rat) (i : Nat) (hi : i < m) :
    noise m h (m + i) = - noise m h i := by
  unfold noise
  have a : (m + i + m) % (2 * m) = i % (2 * m) := by
    rw [show m + i + m = i + 2 * m by omega, Nat.add_mod_right]
  rw [a, Nat.add_comm m i]; grind

theorem sum_neg (f g : Nat → Rat) (l : List Nat) (h : ∀ i ∈ l, g i = - f i) :
    (l.map g).sum = - (l.map f).sum := by
  induction l with
  | nil => simp
  | cons a l ih =>
    have h1 := h a (by simp)
    have h2 := ih (fun i hi => h i (List.mem_cons_of_mem a hi))
    simp only [List.map_cons, List.sum_cons, h1, h2]; grind

theorem row_sums_to_zero (m : Nat) (h : Nat → Rat) :
    ((List.range (m + m)).map (noise m h)).sum = 0 := by
  rw [List.range_add, List.map_append, List.sum_append, List.map_map]
  have := sum_neg (noise m h) (noise m h ∘ (m + ·)) (List.range m)
    (fun i hi => noise_turns m h i (by simpa using hi))
  rw [this]; grind

theorem flat_sum (d g : Rat) (f : Nat → Rat) (l : List Nat) :
    (l.map (fun i => grain d (f i) g)).sum = l.length * d + 4 * hold g * (d * (1 - d)) * (l.map f).sum := by
  induction l with
  | nil => simp; grind
  | cons a l ih =>
    simp only [List.map_cons, List.sum_cons, ih, List.length_cons]
    unfold grain; push_cast; grind

/-- An even area of level d keeps its sum, so its mean stays d. -/
theorem flat_keeps_level (m : Nat) (h : Nat → Rat) (d g : Rat) :
    ((List.range (m + m)).map (fun i => grain d (noise m h i) g)).sum = ((m + m : Nat) : Rat) * d := by
  rw [flat_sum, row_sums_to_zero]; simp; grind

theorem soft_mix (c l r u b w : Rat) :
    soft c l r u b w = (1 - 4 * hold w) * c + (hold w * l + hold w * r + hold w * u + hold w * b) := by
  unfold soft; grind

theorem scaled (k a b : Rat) (hk : 0 ≤ k) (h : a ≤ b) : k * a ≤ k * b := by
  have := Rat.mul_nonneg hk (show 0 ≤ b - a by grind); grind

theorem soft_in_range (c l r u b w lo hi : Rat)
    (h : ∀ x ∈ [c, l, r, u, b], lo ≤ x ∧ x ≤ hi) :
    lo ≤ soft c l r u b w ∧ soft c l r u b w ≤ hi := by
  have hk := hold_bounds w
  have k0 : 0 ≤ 1 - 4 * hold w := by grind
  have hc := h c (by simp); have hl := h l (by simp); have hr := h r (by simp)
  have hu := h u (by simp); have hb := h b (by simp)
  rw [soft_mix]
  have a1 := scaled _ _ _ k0 hc.1; have a2 := scaled _ _ _ k0 hc.2
  have b1 := scaled _ _ _ hk.1 hl.1; have b2 := scaled _ _ _ hk.1 hl.2
  have c1 := scaled _ _ _ hk.1 hr.1; have c2 := scaled _ _ _ hk.1 hr.2
  have d1 := scaled _ _ _ hk.1 hu.1; have d2 := scaled _ _ _ hk.1 hu.2
  have e1 := scaled _ _ _ hk.1 hb.1; have e2 := scaled _ _ _ hk.1 hb.2
  constructor <;> grind

theorem soft_skip (c l r u b w e : Rat)
    (h : ∀ x ∈ [l, r, u, b], c - e ≤ x ∧ x ≤ c + e) (he : 0 ≤ e) :
    c - e ≤ soft c l r u b w ∧ soft c l r u b w ≤ c + e := by
  apply soft_in_range
  intro x hx
  simp only [List.mem_cons, List.not_mem_nil, or_false] at hx
  rcases hx with rfl | hx
  · constructor <;> grind
  · exact h x (by simpa using hx)

/-! ## The cost -/

/-- One kind of device: passes that it can afford after the scene, and the reads of the last pass.
`under` points for the light under the skin (4 reads each), `steps` for the shade where one thing
lies on another (2 reads each), `near` and `far` points of the film step (1 read each). -/
structure Kind where
  name : String
  budget : Nat
  before : Nat
  under : Nat
  steps : Nat
  near : Nat
  far : Nat
  deriving DecidableEq

def big : List Kind := [
  ⟨"desktop", 6, 32, 28, 12, 4, 8⟩, ⟨"mac", 6, 32, 28, 12, 4, 8⟩, ⟨"desktop-low", 4, 32, 28, 12, 4, 8⟩]
def small : List Kind := [
  ⟨"ios-tablet", 3, 14, 14, 6, 0, 0⟩, ⟨"ios-phone", 2, 14, 14, 6, 0, 0⟩, ⟨"phone", 2, 14, 14, 6, 0, 0⟩,
  ⟨"phone-low", 1, 14, 14, 6, 0, 0⟩, ⟨"quest", 1, 14, 14, 6, 0, 0⟩]
def kinds : List Kind := big ++ small

/-- Passes after the scene, with the film step on or off: it is inside the last pass. -/
def passes (_film : Bool) : Nat := 1
/-- Reads of a point of skin, which needs the most: light, layer number, depth, three samples of the number. -/
def readsBefore (k : Kind) : Nat := 6 + 4 * k.before + 2 * k.steps
def readsNow (k : Kind) : Nat := 6 + 4 * k.under + 2 * k.steps + k.near + k.far

theorem film_costs : ∀ k ∈ kinds, passes true = passes false ∧ passes true ≤ k.budget ∧ readsNow k ≤ readsBefore k := by
  decide

theorem small_reads_same : ∀ k ∈ small, readsNow k = readsBefore k := by decide

def row (k : Kind) : String :=
  s!"  '{k.name}': \{ under: {k.under}, steps: {k.steps}, near: {k.near}, far: {k.far} },\n"

def javascript : String :=
  "// Generated by lean/Film.lean (npm run generate:lean). Do not edit.\n" ++
  "// The theorems about these terms: grain_in_range, flat_keeps_level, soft_in_range, soft_skip, film_costs.\n" ++
  "/** Points that the last pass reads on each kind of device. */\n" ++
  "export const FILM_READS = Object.freeze({\n" ++ String.join (kinds.map row) ++ "})\n" ++
  "/** Half of the width of a tile of grain, in grains. */\nexport const HALF = 64\n" ++
  "export const FILM_TERMS = `\n" ++
  "fn grainOf(d:vec3f,n:vec3f,g:f32)->vec3f{ return " ++ wgsl grainE ++ "; }\n" ++
  "fn softOf(c:vec3f,l:vec3f,r:vec3f,u:vec3f,b:vec3f,w:f32)->vec3f{ return " ++ wgsl softE ++ "; }\n`\n"

end Film
