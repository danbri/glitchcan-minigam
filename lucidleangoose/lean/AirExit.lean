import Std

/-!
`airExit` (src/engine/field-shader.js, WGSL; src/engine/field-sample.js, the CPU copy) does not skip a surface.

In a cut region every point inside a cutter is air: the region's distance is a fold of smooth maxima of the body and
the negated cutters, and a smooth maximum is at least the plain maximum (`smax_ge`), so the region's distance is at
least minus each cutter's distance (`cut_ge_cutter`) and is positive wherever a cutter's is negative (`cut_air`).

The jump: from `t`, each cutter gives `leave` (the ray parameter to its exit, or a value `≤ 0` when the point is not
inside), `next` is the largest `t + 0.9995 * leave`, and up to `n` hops follow (`airExit`, 4 in the engine) while
`next` grows by more than `0.0001 * (1 + t)` and `t` is not past `limit`. Under the condition that a positive
`leave` is sound (every ray point from `t` up to `t + leave` is inside that cutter) and that every point inside a
cutter is air, every point the jump passes over is air (`airExit_air`): no surface (`D ≤ 0`) lies in
`[start, airExit start)` (`no_surface_skipped`). The jump never moves back (`airExit_ge`).

The exits are sound for the two kinds the engine jumps through: a sharp box in its own frame, axis by axis
(`slab_inside`, `box_inside`: the leave is the nearest far slab), and an ellipsoid (`ellipsoid_inside`: in the
ellipsoid's unit frame `q(u) = a u^2 + 2 b u + c`, with `a = |dq|^2 > 0`, `c = |oq|^2 - 1 < 0`; any `r ≥ 0` with
`q r ≤ 0`, the exact root included, bounds an interval of inside points). The rotation into the cutter's frame is an
isometry, so the ray stays a line there (assumed, not proved here).

Not modelled (the gap): floating point. f32 `sqrt` and division can put the computed root a little past the true
one; the factor 0.9995 is there for that and the parity check (scripts/air-exit-parity-browser.mjs, 2,200 rays, worst
relative difference 3.7e-7 between f32 WGSL and f64 JavaScript) measures it, but no bound is proved. The engine also
replaces a direction component with `|d| < 1e-10` by `1e-10`; for `d = 0` and `0 < d < 1e-10` that is still sound
(`slab_inside_guard_pos`), for `-1e-10 < d < 0` the slab may be left early by at most `leave * 1e-10` along that
axis (not proved sound; the other axes bound `leave`, so it is sub-nanometre for metre-sized cutters).
Arithmetic is exact (rational), as in March.lean.
-/
set_option linter.unusedVariables false

namespace AirExit

/-- One step of the WGSL `regionDistance` fold of a cut: a smooth maximum (soften = 1 / (4 k)). -/
def smax (d o k : Rat) : Rat :=
  let h := max 0 (k - max (d - o) (o - d))
  max d o + (if k > 0 then h * h / (4 * k) else 0)

theorem smax_ge (d o k : Rat) : max d o ≤ smax d o k := by
  unfold smax
  by_cases hk : k > 0
  · simp only [hk, ite_true]
    generalize max 0 (k - max (d - o) (o - d)) = h
    have h2 : 0 ≤ h * h := by
      by_cases hh : 0 ≤ h
      · exact Rat.mul_nonneg hh hh
      · have : 0 ≤ (-h) * (-h) := Rat.mul_nonneg (by grind) (by grind)
        grind
    have hi : 0 < (4 * k)⁻¹ := Rat.inv_pos.mpr (by grind)
    have : 0 ≤ h * h / (4 * k) := by
      rw [Rat.div_def]; exact Rat.mul_nonneg h2 (Rat.le_of_lt hi)
    grind
  · simp only [hk, ite_false]; grind

/-- The distance of a cut region: the body, then each cutter negated (`cutters` holds their distances). -/
def cut (k body : Rat) (cutters : List Rat) : Rat :=
  cutters.foldl (fun d c => smax d (-c) k) body

theorem fold_ge_acc (k acc : Rat) (l : List Rat) : acc ≤ l.foldl (fun d c => smax d (-c) k) acc := by
  induction l generalizing acc with
  | nil => simp
  | cons c l ih =>
    simp only [List.foldl_cons]
    have := smax_ge acc (-c) k
    have := ih (smax acc (-c) k)
    grind

theorem cut_ge_cutter (k body c : Rat) (l : List Rat) (hc : c ∈ l) : -c ≤ cut k body l := by
  unfold cut
  induction l generalizing body with
  | nil => simp at hc
  | cons c' l ih =>
    simp only [List.foldl_cons]
    rcases List.mem_cons.mp hc with h | h
    · subst h
      have := smax_ge body (-c) k
      have := fold_ge_acc k (smax body (-c) k) l
      grind
    · exact ih (smax body (-c') k) h

/-- Inside a cutter (its distance negative) the cut region is air (its distance positive). -/
theorem cut_air (k body c : Rat) (l : List Rat) (hc : c ∈ l) (hin : c < 0) : 0 < cut k body l := by
  have := cut_ge_cutter k body c l hc
  grind

/-- The engine's shrink factor 0.9995 and stop tolerance 0.0001. -/
def shrink : Rat := 9995 / 10000
def tol : Rat := 1 / 10000

/-- One hop from `t`: the largest `t + 0.9995 * leave` over the cutters (`leaves`, each a function of the ray
parameter), and `t` itself. -/
def hop (leaves : List (Rat → Rat)) (t : Rat) : Rat :=
  leaves.foldl (fun n l => max n (t + shrink * l t)) t

/-- Up to `n` hops, as the WGSL loop: stop when `next` does not grow by more than `tol * (1 + t)`; after a hop past
`limit`, return it. -/
def airExit (leaves : List (Rat → Rat)) : Nat → Rat → Rat → Rat
  | 0, t, _ => t
  | n + 1, t, limit =>
    let next := hop leaves t
    if next ≤ t + tol * (1 + t) then t
    else if next > limit then next
    else airExit leaves n next limit

theorem fold_max_ge (t : Rat) (leaves : List (Rat → Rat)) (acc : Rat) :
    acc ≤ leaves.foldl (fun n l => max n (t + shrink * l t)) acc := by
  induction leaves generalizing acc with
  | nil => simp
  | cons l ls ih =>
    simp only [List.foldl_cons]
    have := ih (max acc (t + shrink * l t))
    grind

theorem hop_ge (leaves : List (Rat → Rat)) (t : Rat) : t ≤ hop leaves t := fold_max_ge t leaves t

/-- Below a fold of maxima: below the start, or below one of the terms. -/
theorem fold_max_lt (t s : Rat) (leaves : List (Rat → Rat)) (acc : Rat)
    (h : s < leaves.foldl (fun n l => max n (t + shrink * l t)) acc) :
    s < acc ∨ ∃ l ∈ leaves, s < t + shrink * l t := by
  induction leaves generalizing acc with
  | nil => simp at h; exact Or.inl h
  | cons l ls ih =>
    simp only [List.foldl_cons] at h
    rcases ih (max acc (t + shrink * l t)) h with h1 | ⟨l', hl', h2⟩
    · by_cases hm : s < acc
      · exact Or.inl hm
      · exact Or.inr ⟨l, List.mem_cons_self .., by grind⟩
    · exact Or.inr ⟨l', List.mem_cons_of_mem _ hl', h2⟩

variable {D : Rat → Rat} {inside : (Rat → Rat) → Rat → Prop}

/-- The condition: a positive leave is sound (the ray is inside that cutter from `t` up to `t + leave`), and every
point inside a cutter is air (`cut_air` gives it for a cut region). -/
structure Sound (leaves : List (Rat → Rat)) (inside : (Rat → Rat) → Rat → Prop) (D : Rat → Rat) : Prop where
  exit : ∀ l ∈ leaves, ∀ t s, 0 < l t → t ≤ s → s < t + l t → inside l s
  air : ∀ l ∈ leaves, ∀ s, inside l s → 0 < D s

theorem hop_air (leaves : List (Rat → Rat)) (hs : Sound leaves inside D) (t s : Rat)
    (h0 : t ≤ s) (h1 : s < hop leaves t) : 0 < D s := by
  rcases fold_max_lt t s leaves t h1 with h | ⟨l, hl, h2⟩
  · grind
  · have hpos : 0 < l t := by
      apply Classical.byContradiction; intro bad
      have : shrink * l t ≤ 0 := by
        have := Rat.mul_le_mul_of_nonneg_left (c := shrink) (show l t ≤ 0 by grind) (by unfold shrink; grind)
        grind
      grind
    have hle : shrink * l t ≤ l t := by
      have := Rat.mul_le_mul_of_nonneg_right (c := l t) (show shrink ≤ 1 by unfold shrink; grind) (by grind)
      grind
    exact hs.air l hl s (hs.exit l hl t s hpos h0 (by grind))

/-- Every point the jump passes over is air. -/
theorem airExit_air (leaves : List (Rat → Rat)) (hs : Sound leaves inside D) :
    ∀ (n : Nat) (t limit s : Rat), t ≤ s → s < airExit leaves n t limit → 0 < D s := by
  intro n
  induction n with
  | zero => intro t limit s h0 h1; simp [airExit] at h1; grind
  | succ n ih =>
    intro t limit s h0 h1
    simp only [airExit] at h1
    by_cases hstop : hop leaves t ≤ t + tol * (1 + t)
    · simp only [hstop, ite_true] at h1; grind
    · simp only [hstop, ite_false] at h1
      by_cases hlim : hop leaves t > limit
      · simp only [hlim, ite_true] at h1
        exact hop_air leaves hs t s h0 h1
      · simp only [hlim, ite_false] at h1
        by_cases hn : s < hop leaves t
        · exact hop_air leaves hs t s h0 hn
        · exact ih (hop leaves t) limit s (by grind) h1

/-- The jump never moves back. -/
theorem airExit_ge (leaves : List (Rat → Rat)) : ∀ (n : Nat) (t limit : Rat), t ≤ airExit leaves n t limit := by
  intro n
  induction n with
  | zero => intro t limit; simp [airExit]
  | succ n ih =>
    intro t limit
    simp only [airExit]
    have := hop_ge leaves t
    by_cases hstop : hop leaves t ≤ t + tol * (1 + t)
    · simp only [hstop, ite_true]; grind
    · simp only [hstop, ite_false]
      by_cases hlim : hop leaves t > limit
      · simp only [hlim, ite_true]; grind
      · simp only [hlim, ite_false]; have := ih (hop leaves t) limit; grind

/-- No surface is skipped: a surface point (`D s ≤ 0`) at or after `start` is at or after the jump's end, so the
march that starts there meets it (March.lean `march_keeps_sign` then keeps it from being crossed). -/
theorem no_surface_skipped (leaves : List (Rat → Rat)) (hs : Sound leaves inside D) (n : Nat) (start limit s : Rat)
    (h0 : start ≤ s) (hsurf : D s ≤ 0) : airExit leaves n start limit ≤ s := by
  apply Classical.byContradiction; intro h
  have := airExit_air leaves hs n start limit s h0 (by grind)
  grind

/-! The exits of the two kinds, in the cutter's frame (`o` the point, `d` the direction, `h` the half size). -/

def absQ (x : Rat) : Rat := max x (-x)

/-- Below `x / d` with `d > 0`: `u * d < x`. -/
theorem mul_lt_of_lt_div_pos (u x d : Rat) (hd : 0 < d) (h : u < x / d) : u * d < x :=
  (Rat.lt_div_iff hd).mp h

/-- Below `x / d` with `d < 0`: `x < u * d` (the order turns over). -/
theorem lt_mul_of_lt_div_neg (u x d : Rat) (hd : d < 0) (h : u < x / d) : x < u * d := by
  have c := Rat.div_mul_cancel (a := x) (show d ≠ 0 by grind)
  have := Rat.mul_lt_mul_of_pos_right (show 0 < x / d - u by grind) (show 0 < -d by grind)
  grind

/-- One slab of a box: from inside (`|o| < h`), every `u` in `[0, far)` stays inside, where `far` is the larger of
the two slab parameters (`(-h - o) / d`, `(h - o) / d`), as the WGSL `max((-dim - o) * inv, (dim - o) * inv)`. -/
theorem slab_inside (o d h u : Rat) (hin : absQ o < h) (hd : d ≠ 0) (hu0 : 0 ≤ u)
    (hu : u < max ((-h - o) / d) ((h - o) / d)) : absQ (o + u * d) < h := by
  unfold absQ at *
  have hb : u < (-h - o) / d ∨ u < (h - o) / d := by
    by_cases q : (-h - o) / d ≤ (h - o) / d
    · exact Or.inr (by grind)
    · exact Or.inl (by grind)
  by_cases dpos : 0 < d
  · have m0 : 0 ≤ u * d := Rat.mul_nonneg hu0 (by grind)
    rcases hb with b | b
    · have := mul_lt_of_lt_div_pos u _ d dpos b; grind
    · have := mul_lt_of_lt_div_pos u _ d dpos b; grind
  · have dneg : d < 0 := by grind
    have m0 : u * d ≤ 0 := by
      have := Rat.mul_le_mul_of_nonneg_left (c := u) (show d ≤ 0 by grind) hu0
      grind
    rcases hb with b | b
    · have := lt_mul_of_lt_div_neg u _ d dneg b; grind
    · have := lt_mul_of_lt_div_neg u _ d dneg b; grind

/-- A direction component of 0 leaves the slab coordinate where it is. -/
theorem slab_inside_zero (o h u : Rat) (hin : absQ o < h) : absQ (o + u * 0) < h := by
  rw [Rat.mul_zero, Rat.add_zero]; exact hin

/-- The engine's guard for `0 < d < 1e-10` (WGSL: `select(d, 1e-10, abs(d) < 1e-10)`): the slab parameter with
`g = 1e-10 ≥ d` in place of `d` is at most the true one, so the guarded exit is still inside. -/
theorem slab_inside_guard_pos (o d h u g : Rat) (hin : absQ o < h) (hd : 0 < d) (hg : d ≤ g) (hu0 : 0 ≤ u)
    (hu : u < max ((-h - o) / g) ((h - o) / g)) : absQ (o + u * d) < h := by
  unfold absQ at *
  have gpos : 0 < g := by grind
  have hb : u < (-h - o) / g ∨ u < (h - o) / g := by
    by_cases q : (-h - o) / g ≤ (h - o) / g
    · exact Or.inr (by grind)
    · exact Or.inl (by grind)
  have m0 : 0 ≤ u * g := Rat.mul_nonneg hu0 (by grind)
  have md : 0 ≤ u * d := Rat.mul_nonneg hu0 (by grind)
  have mg : u * d ≤ u * g := Rat.mul_le_mul_of_nonneg_left hg hu0
  rcases hb with b | b
  · have := mul_lt_of_lt_div_pos u _ g gpos b; grind
  · have := mul_lt_of_lt_div_pos u _ g gpos b; grind

/-- A sharp box: the leave is the nearest far slab (WGSL `min(far.x, min(far.y, far.z))`); before it, every axis is
inside. Axes with `d = 0` put no bound (their slab parameter is taken as larger than any leave). -/
theorem box_inside (ox oy oz dx dy dz hx hy hz u : Rat)
    (ix : absQ ox < hx) (iy : absQ oy < hy) (iz : absQ oz < hz) (hu0 : 0 ≤ u)
    (bx : dx = 0 ∨ u < max ((-hx - ox) / dx) ((hx - ox) / dx))
    (byy : dy = 0 ∨ u < max ((-hy - oy) / dy) ((hy - oy) / dy))
    (bz : dz = 0 ∨ u < max ((-hz - oz) / dz) ((hz - oz) / dz)) :
    absQ (ox + u * dx) < hx ∧ absQ (oy + u * dy) < hy ∧ absQ (oz + u * dz) < hz := by
  have axis (o d h : Rat) (i : absQ o < h) (b : d = 0 ∨ u < max ((-h - o) / d) ((h - o) / d)) :
      absQ (o + u * d) < h := by
    by_cases hd : d = 0
    · subst hd; exact slab_inside_zero o h u i
    · exact slab_inside o d h u i hd hu0 (b.resolve_left hd)
  exact ⟨axis ox dx hx ix bx, axis oy dy hy iy byy, axis oz dz hz iz bz⟩

/-- `u < min a (min b c)` gives `u` below each. -/
theorem lt_min3 (u a b c : Rat) (h : u < min a (min b c)) : u < a ∧ u < b ∧ u < c := by grind

/-- An ellipsoid, in its unit frame: `q u = a u^2 + 2 b u + c` is `|oq + u dq|^2 - 1`. From inside (`c < 0`), any
`r ≥ 0` with `q r ≤ 0` (the exact exit root `(-b + sqrt (b^2 - a c)) / a` has `q r = 0`) bounds inside points:
`q u < 0` for `0 ≤ u < r` (a convex `q` lies under its chord). -/
theorem ellipsoid_inside (a b c r u : Rat) (ha : 0 < a) (hc : c < 0) (hr : 0 ≤ r)
    (hq : a * r * r + 2 * b * r + c ≤ 0) (hu0 : 0 ≤ u) (hu : u < r) : a * u * u + 2 * b * u + c < 0 := by
  -- q u - [(1 - u/r) q 0 + (u/r) q r] = a u (u - r) ≤ 0, and the chord is negative for u < r.
  have rpos : 0 < r := by grind
  have key : r * (a * u * u + 2 * b * u + c) = (r - u) * c + u * (a * r * r + 2 * b * r + c) + a * u * r * (u - r) := by
    grind
  have t1 : (r - u) * c < 0 := by
    have := Rat.mul_lt_mul_of_pos_left (a := c) (b := 0) (c := r - u) hc (by grind)
    grind
  have t2 : u * (a * r * r + 2 * b * r + c) ≤ 0 := by
    have := Rat.mul_le_mul_of_nonneg_left (c := u) hq hu0
    grind
  have t3 : a * u * r * (u - r) ≤ 0 := by
    have p : 0 ≤ a * u * r := Rat.mul_nonneg (Rat.mul_nonneg (by grind) hu0) hr
    have := Rat.mul_le_mul_of_nonneg_left (c := a * u * r) (show u - r ≤ 0 by grind) p
    grind
  have : r * (a * u * u + 2 * b * u + c) < 0 := by grind
  apply Classical.byContradiction; intro bad
  have := Rat.mul_nonneg (show 0 ≤ r by grind) (show 0 ≤ a * u * u + 2 * b * u + c by grind)
  grind

/-- The quadratic is the squared length in the unit frame, less 1 (per axis: (o + u d)^2 = o^2 + 2 u o d + u^2 d^2). -/
theorem ellipsoid_form (ox oy oz dx dy dz u : Rat) :
    (ox + u * dx) * (ox + u * dx) + (oy + u * dy) * (oy + u * dy) + (oz + u * dz) * (oz + u * dz) - 1
      = (dx * dx + dy * dy + dz * dz) * u * u + 2 * (ox * dx + oy * dy + oz * dz) * u
        + (ox * ox + oy * oy + oz * oz - 1) := by
  grind

/- The isolated ellipsoid path in field-shader.js and field-sample.js.
   Parameter zero is the clipped entry. Assume the computed closest
   parameter m and half-chord h satisfy the exact quadratic identities.
   This does not model the rounding of dot products or square roots. -/
theorem chord_roots (a b c m h u : Rat) (ha : 0 < a)
    (hm : a * m = -b) (hh : a * h * h = a * m * m - c) :
    a * u * u + 2 * b * u + c = 0 ↔ u = m - h ∨ u = m + h := by
  have factor : a * u * u + 2 * b * u + c = a * (u - (m - h)) * (u - (m + h)) := by
    grind
  rw [factor]
  grind

/-- If a hit is available in the clipped interval, select the first one.
    Covers a tangent and the case where only the exit remains. -/
theorem first_in_chord (a b c m h limit u : Rat) (ha : 0 < a) (hp : 0 ≤ h)
    (hm : a * m = -b) (hh : a * h * h = a * m * m - c)
    (hroot : a * u * u + 2 * b * u + c = 0) (hu : 0 ≤ u) (hl : u ≤ limit) :
    let t := if m ≥ h then m - h else m + h
    0 ≤ t ∧ t ≤ u ∧ t ≤ limit ∧ a * t * t + 2 * b * t + c = 0 := by
  dsimp
  rw [chord_roots a b c m h u ha hm hh] at hroot
  split <;> rw [chord_roots a b c m h _ ha hm hh] <;> grind

end AirExit
