import Std

/-!
A sweep is the union of spheres along a quadratic Bézier, with the radius
itself interpolated as the fourth component. A query inside a ray loop
tests the endpoints and four clamped Newton stations. The following
bounds hold for *every* station, regardless of convergence. Arithmetic
here is exact. The runtime adds a margin and independently tests floating point output.
-/
namespace Field

def quadratic (a b c t : Rat) :=
  a + t * (2 * (b - a) + t * (c - a - 2 * (b - a)))

def lerp (a b t : Rat) := (1-t) * a + t * b

theorem mix_lower (a b t lo : Rat) (ha : lo ≤ a) (hb : lo ≤ b)
    (ht : 0 ≤ t) (hu : t ≤ 1) : lo ≤ lerp a b t := by
  have left := Rat.mul_nonneg (a := 1-t) (b := a-lo) (by grind) (by grind)
  have right := Rat.mul_nonneg (b := b-lo) ht (by grind)
  unfold lerp
  grind

theorem curve_lower (a b c t lo : Rat)
    (ha : lo ≤ a) (hb : lo ≤ b) (hc : lo ≤ c) (ht : 0 ≤ t) (hu : t ≤ 1) :
    lo ≤ quadratic a b c t := by
  have h := mix_lower _ _ t lo (mix_lower a b t lo ha hb ht hu)
    (mix_lower b c t lo hb hc ht hu) ht hu
  have eq : quadratic a b c t = lerp (lerp a b t) (lerp b c t) t := by
    unfold quadratic lerp
    grind
  exact eq.symm ▸ h

-- x is a signed axis (any of ±X, ±Y, ±Z). The box support on that axis
-- is at least each control's signed coordinate plus its own radius.
theorem axis_bound (x a b c ra rb rc support t norm : Rat)
    (ha : a + ra ≤ support) (hb : b + rb ≤ support) (hc : c + rc ≤ support)
    (ht : 0 ≤ t) (hu : t ≤ 1)
    (component : x - quadratic a b c t ≤ norm) :
    x - support ≤ norm - quadratic ra rb rc t := by
  have h := curve_lower (x-a-ra) (x-b-rb) (x-c-rc) t (x-support)
    (by grind) (by grind) (by grind) ht hu
  have eq : quadratic (x-a-ra) (x-b-rb) (x-c-rc) t =
      x - quadratic a b c t - quadratic ra rb rc t := by
    unfold quadratic
    grind
  rw [eq] at h
  grind

-- Negative inputs are used in a smooth maximum for both union and cutters.
-- Once current + lower ≥ k, no station can affect that maximum or its blend.
def smoothMax (curr other k scale : Rat) :=
  let h := max 0 (k - max (curr-other) (other-curr))
  max curr other + scale * h * h

theorem skip (curr lower actual k scale : Rat) (hk : 0 ≤ k)
    (bound : lower ≤ actual) (guard : k - curr ≤ lower) :
    smoothMax curr (-actual) k scale = curr := by
  have win : max curr (-actual) = curr := by grind
  have zero : max 0 (k - max (curr - -actual) (-actual - curr)) = 0 := by grind
  simp [smoothMax, win, zero, Rat.add_zero]

-- A quadratic is contained in the half-subdivided hull. The middle
-- control contributes at most one half. We can discard it after computing
-- two new controls, even for a radius that varies along the stroke.
def upper (a b c : Rat) := max (max a c) ((b + max a c) / 2)

theorem half_hull (a b c t : Rat) (ht : 0 ≤ t) (hu : t ≤ 1) :
    quadratic a b c t ≤ upper a b c := by
  have endpoints : a ≤ upper a b c ∧ c ≤ upper a b c := by unfold upper; grind
  have first : (a+b)/2 ≤ upper a b c := by unfold upper; grind
  have last : (b+c)/2 ≤ upper a b c := by unfold upper; grind
  have mid : (a+2*b+c)/4 ≤ upper a b c := by grind
  by_cases left : t ≤ 1/2
  · have h := curve_lower (-a) (-(a+b)/2) (-(a+2*b+c)/4) (2*t) (-upper a b c)
      (by grind) (by grind) (by grind) (by grind) (by grind)
    have eq : -quadratic a b c t = quadratic (-a) (-(a+b)/2) (-(a+2*b+c)/4) (2*t) := by
      unfold quadratic
      grind
    rw [← eq] at h
    grind
  · have h := curve_lower (-(a+2*b+c)/4) (-(b+c)/2) (-c) (2*t-1) (-upper a b c)
      (by grind) (by grind) (by grind) (by grind) (by grind)
    have eq : -quadratic a b c t = quadratic (-(a+2*b+c)/4) (-(b+c)/2) (-c) (2*t-1) := by
      unfold quadratic
      grind
    rw [← eq] at h
    grind

theorem tighter (a b c : Rat) : upper a b c ≤ max (max a c) b := by
  unfold upper
  grind

-- For each of the six signed axes add the corresponding radius BEFORE
-- subdividing. This gives a lower bound on distance and a tighter proxy.
theorem distance_lower (x a b c ra rb rc t norm : Rat)
    (ht : 0 ≤ t) (hu : t ≤ 1) (component : x - quadratic a b c t ≤ norm) :
    x - upper (a+ra) (b+rb) (c+rc) ≤ norm - quadratic ra rb rc t := by
  have h := half_hull (a+ra) (b+rb) (c+rc) t ht hu
  have eq : quadratic (a+ra) (b+rb) (c+rc) t =
      quadratic a b c t + quadratic ra rb rc t := by
    unfold quadratic
    grind
  rw [eq] at h
  grind

-- Upper bound on the debit of a single smooth union. This remains valid
-- for a zero-width union. Repeating charges one k/4 per subsequent stroke.
def debit (h k : Rat) := if k > 0 then h*h/(4*k) else 0

theorem debit_le (h k : Rat) (hz : 0 ≤ h) (hk : h ≤ k) :
    debit h k ≤ k / 4 := by
  unfold debit
  split
  · rename_i pos
    have xx := Rat.mul_le_mul_of_nonneg_left hk hz
    have xy := Rat.mul_le_mul_of_nonneg_right hk (by grind : 0 ≤ k)
    have p : 0 < 4*k := by grind
    apply Classical.byContradiction
    intro bad
    have wrong := (Rat.lt_div_iff p).mp (by grind : k/4 < h*h/(4*k))
    grind
  · grind

theorem smooth_step (a b k lo spent : Rat) (ha : lo - spent ≤ a)
    (hb : lo ≤ b) (hk : 0 ≤ k) (hs : 0 ≤ spent) :
    let h := max 0 (k - max (a-b) (b-a))
    lo - (spent + k/4) ≤ min a b - debit h k := by
  let h := max 0 (k - max (a-b) (b-a))
  have hz : 0 ≤ h := by unfold h; grind
  have hk' : h ≤ k := by unfold h; grind
  have keep := debit_le h k hz hk'
  change lo - (spent + k/4) ≤ min a b - debit h k
  grind

def emitAxis (axis : String) : String :=
  let signed (negative : Bool) :=
    let coord := fun (s : String) => (if negative then "-" else "") ++ s ++ "." ++ axis
    let assign := if negative then "min." ++ axis ++ " = -" else "max." ++ axis ++ " = "
    "  box." ++ assign ++ "upper(" ++ coord "a" ++ " + r.x, " ++ coord "b" ++
    " + r.y, " ++ coord "c" ++ " + r.z)\n"
  signed true ++ signed false

def javascript : String :=
  "// Generated by lean/Field.lean. Run npm run generate:lean to update.\n" ++
  "function upper(a, b, c) {\n  const end = Math.max(a, c)\n" ++
  "  return Math.max(end, (b + end) * 0.5)\n}\n" ++
  "export function sweepBounds(box, a, b, c, r) {\n" ++
  String.join (["x","y","z"].map emitAxis) ++ "}\n" ++
  "export function blendBudget(k, count) { return k * (count - 1) * 0.25 }\n" ++
  "export function outsideBand({ min, max }, p, cutoff) {\n" ++
  "  return p.x - max.x > cutoff || min.x - p.x > cutoff ||\n" ++
  "    p.y - max.y > cutoff || min.y - p.y > cutoff ||\n" ++
  "    p.z - max.z > cutoff || min.z - p.z > cutoff\n}\n"

end Field
