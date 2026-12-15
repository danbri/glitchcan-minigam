import Std

/-!
Sphere tracing is safe when the field is Lipschitz. A field `f` is
`L`-Lipschitz for a distance `dist` when `|f p - f q| ≤ L * dist p q`. A march
step from `t` of `s * |f| / L` with `0 ≤ s ≤ 1` cannot cross the surface
`f = 0`: the field keeps its sign on the whole step (`step_keeps_sign`, and
`march_keeps_sign` for any number of steps). The engine assumes `L = 1` for
every primitive. It steps `0.96 * |d|` on the GPU and `0.85 * |d|` on the CPU.

The operators keep the constant: union (min), intersection (max),
subtraction (max with a negated cutter), the polynomial smooth minimum and the
smooth operators built from it, an offset (round), a shell (abs), rotation and
translation (isometries), and a scale that multiplies the child distance by the
smallest scale factor (`scaled`, with `diag_scale_sq` for a diagonal scale).

A smooth union of `n` operands that are all at least `lo` is at least
`lo - k * inflation n` (`fold_lower`). `inflation` is the exact worst case: it
is attained when all operands are equal (`fold_tight`). `inflationUp` is a
table rounded up to multiples of 2^-20, and `inflation_le_up` proves that it
is an upper bound. Arithmetic is exact (rational). Float rounding is not modelled.
-/
set_option linter.unusedVariables false

namespace March

def absQ (x : Rat) : Rat := max x (-x)

/-- The polynomial smooth minimum, exactly as `smoothMin` in field-sample.js. -/
def smin (a b k : Rat) : Rat :=
  let h := max 0 (k - max (a - b) (b - a))
  min a b - (if k > 0 then h * h / (4 * k) else 0)

theorem smin_comm (a b k : Rat) : smin a b k = smin b a k := by
  unfold smin; grind

theorem smin_shift (a b c k : Rat) : smin (a + c) (b + c) k = smin a b k + c := by
  unfold smin
  have e1 : max (a + c - (b + c)) (b + c - (a + c)) = max (a - b) (b - a) := by grind
  have e2 : min (a + c) (b + c) = min a b + c := by grind
  rw [e1, e2]; grind

-- phi d = smin d 0 k, k > 0
theorem phi_form (d k : Rat) (hk : 0 < k) :
    smin d 0 k = min d 0 - (max 0 (k - max d (-d)))^2 * (1 / (4 * k)) := by
  unfold smin
  have : max (d - 0) (0 - d) = max d (-d) := by grind
  rw [this]; simp only [hk, ite_true]; grind

theorem phi_mono (d1 d2 k : Rat) (hk : 0 < k) (h12 : d1 ≤ d2) : smin d1 0 k ≤ smin d2 0 k := by
  rw [phi_form d1 k hk, phi_form d2 k hk]
  generalize hx : 1 / (4 * k) = x
  have hx4 : 4 * k * x = 1 := by subst hx; grind
  have xpos : 0 < x := by
    apply Classical.byContradiction; intro bad
    have := Rat.mul_le_mul_of_nonneg_left (c := 4 * k) (show x ≤ 0 by grind) (by grind)
    grind
  -- regions
  by_cases r1 : d2 ≤ -k
  · have a1 : max 0 (k - max d1 (-d1)) = 0 := by grind
    have a2 : max 0 (k - max d2 (-d2)) = 0 := by grind
    rw [a1, a2]; grind
  by_cases r3 : k ≤ d1
  · have a1 : max 0 (k - max d1 (-d1)) = 0 := by grind
    have a2 : max 0 (k - max d2 (-d2)) = 0 := by grind
    rw [a1, a2]; grind
  -- lower value of phi on the band and outside
  have band (d : Rat) (l : -k < d) (u : d < k) :
      min d 0 - (max 0 (k - max d (-d)))^2 * x = d / 2 - k / 4 - d * d * x := by
    have hh : max 0 (k - max d (-d)) = k - max d (-d) := by grind
    rw [hh]
    by_cases s : 0 ≤ d
    · have m1 : max d (-d) = d := by grind
      have m2 : min d 0 = 0 := by grind
      rw [m1, m2]
      have : (k - d)^2 * x = k * k * x - 2 * d * k * x + d * d * x := by grind
      rw [this]
      have : k * k * x = k / 4 := by grind
      have : d * k * x = d / 4 := by grind
      grind
    · have m1 : max d (-d) = -d := by grind
      have m2 : min d 0 = d := by grind
      rw [m1, m2]
      have : (k - -d)^2 * x = k * k * x + 2 * d * k * x + d * d * x := by grind
      rw [this]
      have : k * k * x = k / 4 := by grind
      have : d * k * x = d / 4 := by grind
      grind
  have range (d : Rat) (l : -k < d) (u : d < k) : -k ≤ d / 2 - k / 4 - d * d * x ∧ d / 2 - k / 4 - d * d * x ≤ 0 := by
    have p1 := Rat.mul_nonneg (a := 3 * k - d) (b := k + d) (by grind) (by grind)
    have p2 := Rat.mul_nonneg (a := (k - d) * (k - d)) (b := x) (by
      have := Rat.mul_nonneg (a := k - d) (b := k - d) (by grind) (by grind); exact this) (by grind)
    have p3 := Rat.mul_nonneg (a := (3 * k - d) * (k + d)) (b := x) p1 (by grind)
    have e1 : (3 * k - d) * (k + d) * x = 3 * (k * k * x) + 2 * (d * k * x) - d * d * x := by grind
    have e2 : (k - d) * (k - d) * x = k * k * x - 2 * (d * k * x) + d * d * x := by grind
    have : k * k * x = k / 4 := by grind
    have : d * k * x = d / 4 := by grind
    grind
  by_cases b1 : -k < d1
  · by_cases b2 : d2 < k
    · rw [band d1 b1 (by grind), band d2 (by grind) b2]
      have p := Rat.mul_nonneg (a := d2 - d1) (b := 1 / 2 - (d1 + d2) * x) (by grind) (by
        have : (d1 + d2) * x ≤ 2 * k * x := Rat.mul_le_mul_of_nonneg_right (by grind) (by grind)
        grind)
      have e : (d2 - d1) * (1 / 2 - (d1 + d2) * x) = d2 / 2 - d1 / 2 - d2 * d2 * x + d1 * d1 * x := by grind
      grind
    · have a2 : max 0 (k - max d2 (-d2)) = 0 := by grind
      rw [band d1 b1 (by grind), a2]
      have := range d1 b1 (by grind)
      grind
  · have a1 : max 0 (k - max d1 (-d1)) = 0 := by grind
    rw [a1]
    by_cases b2 : d2 < k
    · rw [band d2 (by grind) b2]
      have := range d2 (by grind) b2
      grind
    · have a2 : max 0 (k - max d2 (-d2)) = 0 := by grind
      rw [a2]; grind

theorem smin_nonpos_k (a b k : Rat) (hk : k ≤ 0) : smin a b k = min a b := by
  unfold smin
  have : ¬ k > 0 := by grind
  simp only [this, ite_false]; grind

theorem smin_mono (a a' b b' k : Rat) (ha : a ≤ a') (hb : b ≤ b') :
    smin a b k ≤ smin a' b' k := by
  by_cases hk : 0 < k
  · have s1 : smin a b k ≤ smin a' b k := by
      have e1 := smin_shift (a - b) 0 b k
      have e2 := smin_shift (a' - b) 0 b k
      simp only [Rat.zero_add, Rat.sub_add_cancel] at e1 e2
      rw [e1, e2]
      have := phi_mono (a - b) (a' - b) k hk (by grind)
      grind
    have s2 : smin a' b k ≤ smin a' b' k := by
      rw [smin_comm a' b, smin_comm a' b']
      have e1 := smin_shift (b - a') 0 a' k
      have e2 := smin_shift (b' - a') 0 a' k
      simp only [Rat.zero_add, Rat.sub_add_cancel] at e1 e2
      rw [e1, e2]
      have := phi_mono (b - a') (b' - a') k hk (by grind)
      grind
    grind
  · rw [smin_nonpos_k _ _ _ (by grind), smin_nonpos_k _ _ _ (by grind)]
    grind

/-- One-Lipschitz in the larger of the two input changes. -/
theorem smin_lip (a a' b b' k δ : Rat) (ha : absQ (a - a') ≤ δ) (hb : absQ (b - b') ≤ δ) :
    absQ (smin a b k - smin a' b' k) ≤ δ := by
  unfold absQ at *
  have up := smin_mono a' (a + δ) b' (b + δ) k (by grind) (by grind)
  have dn := smin_mono a (a' + δ) b (b' + δ) k (by grind) (by grind)
  rw [smin_shift] at up dn
  grind

/-! Lipschitz fields and the operators that keep the constant. -/

def Lip {P : Type} (L : Rat) (dist : P → P → Rat) (f : P → Rat) : Prop :=
  ∀ p q, absQ (f p - f q) ≤ L * dist p q

section
variable {P : Type} {dist : P → P → Rat} {L : Rat} {f g : P → Rat}

theorem lip_union (hf : Lip L dist f) (hg : Lip L dist g) :
    Lip L dist (fun p => min (f p) (g p)) := by
  intro p q; have := hf p q; have := hg p q; unfold absQ at *; grind

theorem lip_intersect (hf : Lip L dist f) (hg : Lip L dist g) :
    Lip L dist (fun p => max (f p) (g p)) := by
  intro p q; have := hf p q; have := hg p q; unfold absQ at *; grind

theorem lip_neg (hf : Lip L dist f) : Lip L dist (fun p => -f p) := by
  intro p q; have := hf p q; unfold absQ at *; grind

theorem lip_subtract (hf : Lip L dist f) (hg : Lip L dist g) :
    Lip L dist (fun p => max (f p) (-g p)) :=
  lip_intersect hf (lip_neg hg)

theorem lip_smooth_union (k : Rat) (hf : Lip L dist f) (hg : Lip L dist g) :
    Lip L dist (fun p => smin (f p) (g p) k) := by
  intro p q
  exact smin_lip _ _ _ _ k _ (hf p q) (hg p q)

theorem lip_smooth_subtract (k : Rat) (hf : Lip L dist f) (hg : Lip L dist g) :
    Lip L dist (fun p => -smin (-f p) (g p) k) :=
  lip_neg (lip_smooth_union k (lip_neg hf) hg)

theorem lip_smooth_intersect (k : Rat) (hf : Lip L dist f) (hg : Lip L dist g) :
    Lip L dist (fun p => -smin (-f p) (-g p) k) :=
  lip_neg (lip_smooth_union k (lip_neg hf) (lip_neg hg))

/-- Round: an offset by any constant. -/
theorem lip_offset (r : Rat) (hf : Lip L dist f) : Lip L dist (fun p => f p - r) := by
  intro p q; have := hf p q; unfold absQ at *; grind

/-- Shell: `abs d - t`. -/
theorem lip_shell (t : Rat) (hf : Lip L dist f) : Lip L dist (fun p => absQ (f p) - t) := by
  intro p q; have := hf p q; unfold absQ at *; grind

/-- A larger constant is also a bound. -/
theorem lip_weaken (L' : Rat) (hd : ∀ p q, 0 ≤ dist p q) (hL : L ≤ L') (hf : Lip L dist f) :
    Lip L' dist f := by
  intro p q
  have := hf p q
  have := Rat.mul_le_mul_of_nonneg_right hL (hd p q)
  grind

/-- A map that moves points apart by at most `c` (a rotation and translation has `c = 1`). -/
theorem lip_comp {Q : Type} {distQ : Q → Q → Rat} (m : Q → P) (c : Rat) (hL : 0 ≤ L)
    (hm : ∀ x y, dist (m x) (m y) ≤ c * distQ x y) (hf : Lip L dist f) :
    Lip (L * c) distQ (fun x => f (m x)) := by
  intro x y
  have h1 := hf (m x) (m y)
  have h2 := Rat.mul_le_mul_of_nonneg_left (hm x y) hL
  have e : L * (c * distQ x y) = L * c * distQ x y := by grind
  grind

/-- Scale. The child is evaluated at `S p` and its distance multiplied by
    `smin`, where `S` shrinks distances by no more than `smin`
    (`smin * dist (S p) (S q) ≤ dist p q`). The constant is unchanged. The
    GLSL compiler uses `S p = p * sign(s) / max(|s|, 1e-5)` and
    `smin = min |s|` (lucid-compiler.js); `diag_scale_sq` proves the premise. -/
theorem scaled (S : P → P) (sm : Rat) (hs : 0 ≤ sm) (hL : 0 ≤ L)
    (hS : ∀ p q, sm * dist (S p) (S q) ≤ dist p q) (hf : Lip L dist f) :
    Lip L dist (fun p => sm * f (S p)) := by
  intro p q
  have h1 := hf (S p) (S q)
  have h2 := Rat.mul_le_mul_of_nonneg_left h1 hs
  have h3 := Rat.mul_le_mul_of_nonneg_left (hS p q) hL
  have e1 : sm * (L * dist (S p) (S q)) = L * (sm * dist (S p) (S q)) := by grind
  have e2 : absQ (sm * f (S p) - sm * f (S q)) = sm * absQ (f (S p) - f (S q)) := by
    unfold absQ
    have a := Rat.mul_le_mul_of_nonneg_left (show f (S p) - f (S q) ≤ max (f (S p) - f (S q)) (-(f (S p) - f (S q))) by grind) hs
    have b := Rat.mul_le_mul_of_nonneg_left (show -(f (S p) - f (S q)) ≤ max (f (S p) - f (S q)) (-(f (S p) - f (S q))) by grind) hs
    by_cases h : 0 ≤ f (S p) - f (S q)
    · have : max (f (S p) - f (S q)) (-(f (S p) - f (S q))) = f (S p) - f (S q) := by grind
      rw [this]
      have := Rat.mul_nonneg hs h
      grind
    · have : max (f (S p) - f (S q)) (-(f (S p) - f (S q))) = -(f (S p) - f (S q)) := by grind
      rw [this]
      have := Rat.mul_nonneg hs (show 0 ≤ -(f (S p) - f (S q)) by grind)
      grind
  grind
end

/-- Squared Euclidean distance in three dimensions. -/
def dist2 (p q : Rat × Rat × Rat) : Rat :=
  (p.1 - q.1) * (p.1 - q.1) + (p.2.1 - q.2.1) * (p.2.1 - q.2.1) + (p.2.2 - q.2.2) * (p.2.2 - q.2.2)

theorem sq_mono (x u sm : Rat) (hu : 0 < u) (hs : 0 ≤ sm) (h : sm ≤ u) :
    sm * sm * ((x / u) * (x / u)) ≤ x * x := by
  have e : x / u * u = x := Rat.div_mul_cancel (by grind)
  have hxx : 0 ≤ (x / u) * (x / u) := by
    by_cases h0 : 0 ≤ x / u
    · exact Rat.mul_nonneg h0 h0
    · have := Rat.mul_nonneg (show 0 ≤ -(x / u) by grind) (show 0 ≤ -(x / u) by grind); grind
  have h2 : sm * sm ≤ u * u := by
    have := Rat.mul_le_mul_of_nonneg_left h hs
    have := Rat.mul_le_mul_of_nonneg_right h (show 0 ≤ u by grind)
    grind
  have h3 := Rat.mul_le_mul_of_nonneg_right h2 hxx
  have e2 : u * u * ((x / u) * (x / u)) = x * x := by
    have : u * u * ((x / u) * (x / u)) = (x / u * u) * (x / u * u) := by grind
    rw [this, e]
  grind

/-- A diagonal scale by divisors no smaller than `sm` shrinks squared
    distances by at most `sm²`. This is the premise of `scaled` for the
    Euclidean distance (take square roots). -/
theorem diag_scale_sq (u v w sm : Rat) (hu : sm ≤ u) (hv : sm ≤ v) (hw : sm ≤ w) (hs : 0 < sm)
    (p q : Rat × Rat × Rat) :
    sm * sm * dist2 (p.1 / u, p.2.1 / v, p.2.2 / w) (q.1 / u, q.2.1 / v, q.2.2 / w) ≤ dist2 p q := by
  unfold dist2
  simp only
  have d1 : p.1 / u - q.1 / u = (p.1 - q.1) / u := by grind
  have d2 : p.2.1 / v - q.2.1 / v = (p.2.1 - q.2.1) / v := by grind
  have d3 : p.2.2 / w - q.2.2 / w = (p.2.2 - q.2.2) / w := by grind
  rw [d1, d2, d3]
  have := sq_mono (p.1 - q.1) u sm (by grind) (by grind) hu
  have := sq_mono (p.2.1 - q.2.1) v sm (by grind) (by grind) hv
  have := sq_mono (p.2.2 - q.2.2) w sm (by grind) (by grind) hw
  grind

/-! The march. -/

/-- One step of length below `|g t| / L` cannot reach a sign change. -/
theorem step_keeps_sign (g : Rat → Rat) (L t u : Rat) (hL : 0 < L)
    (hg : ∀ x y, absQ (g x - g y) ≤ L * absQ (x - y))
    (ht : t ≤ u) (hu : L * (u - t) < absQ (g t)) :
    (0 < g t → 0 < g u) ∧ (g t < 0 → g u < 0) := by
  have h := hg u t
  unfold absQ at *
  have : max (u - t) (-(u - t)) = u - t := by grind
  rw [this] at h
  grind

/-- A field Lipschitz in space is Lipschitz along a ray with a unit direction. -/
theorem ray_lip {P : Type} {dist : P → P → Rat} (f : P → Rat) (ray : Rat → P) (L : Rat)
    (hL : 0 ≤ L) (hr : ∀ x y, dist (ray x) (ray y) ≤ absQ (x - y)) (hf : Lip L dist f) :
    ∀ x y, absQ (f (ray x) - f (ray y)) ≤ L * absQ (x - y) := by
  intro x y
  have := hf (ray x) (ray y)
  have := Rat.mul_le_mul_of_nonneg_left (hr x y) hL
  grind

/-- The march: `t (i+1) = t i + s * |g (t i)| / L`. -/
def march (g : Rat → Rat) (s L t0 : Rat) : Nat → Rat
  | 0 => t0
  | i + 1 => let t := march g s L t0 i; t + s * absQ (g t) / L

theorem absQ_nonneg (x : Rat) : 0 ≤ absQ x := by unfold absQ; grind

theorem march_mono (g : Rat → Rat) (s L t0 : Rat) (hs : 0 ≤ s) (hL : 0 < L) (i : Nat) :
    march g s L t0 i ≤ march g s L t0 (i + 1) := by
  simp only [march]
  have := Rat.mul_nonneg hs (absQ_nonneg (g (march g s L t0 i)))
  have : 0 ≤ s * absQ (g (march g s L t0 i)) / L := by
    have e : s * absQ (g (march g s L t0 i)) / L = s * absQ (g (march g s L t0 i)) * (1 / L) := by grind
    rw [e]
    apply Rat.mul_nonneg this
    apply Classical.byContradiction; intro bad
    have := Rat.mul_le_mul_of_nonneg_left (c := L) (show 1 / L ≤ 0 by grind) (by grind)
    have : L * (1 / L) = 1 := by grind
    grind
  grind

theorem march_step (g : Rat → Rat) (s L t0 : Rat) (hL : 0 < L) (i : Nat) :
    L * (march g s L t0 (i + 1) - march g s L t0 i) = s * absQ (g (march g s L t0 i)) := by
  simp only [march]
  grind

/-- Never skips a surface. Starting at `t0` with `g t0 > 0`, while no visited
    point lies exactly on the surface, every point from `t0` to the n-th step
    has `g > 0`. Inside (`g t0 < 0`) apply it to `-g`. -/
theorem march_keeps_sign (g : Rat → Rat) (s L t0 : Rat) (hs0 : 0 ≤ s) (hs1 : s ≤ 1) (hL : 0 < L)
    (hg : ∀ x y, absQ (g x - g y) ≤ L * absQ (x - y)) (h0 : 0 < g t0) :
    ∀ n, (∀ i ≤ n, g (march g s L t0 i) ≠ 0) →
      ∀ u, t0 ≤ u → u ≤ march g s L t0 n → 0 < g u := by
  intro n
  induction n with
  | zero =>
    intro _ u h1 h2
    have : u = t0 := by simp only [march] at h2; grind
    subst this; exact h0
  | succ n ih =>
    intro hz u h1 h2
    have ih' := ih (fun i hi => hz i (by omega))
    have tn := march_mono g s L t0 hs0 hL n
    by_cases hu : u ≤ march g s L t0 n
    · exact ih' u h1 hu
    have start : t0 ≤ march g s L t0 n := by
      clear ih ih' hz h1 h2 hu tn
      induction n with
      | zero => simp [march]
      | succ m ihm => exact Rat.le_trans ihm (march_mono g s L t0 hs0 hL m)
    have gn := ih' _ start Rat.le_refl
    have st := march_step g s L t0 hL n
    have sa : s * absQ (g (march g s L t0 n)) ≤ absQ (g (march g s L t0 n)) := by
      have := Rat.mul_le_mul_of_nonneg_right hs1 (absQ_nonneg (g (march g s L t0 n)))
      grind
    by_cases last : u = march g s L t0 (n + 1)
    · subst last
      have h := hg (march g s L t0 (n + 1)) (march g s L t0 n)
      have nz := hz (n + 1) (by omega)
      unfold absQ at h sa st
      have : max (march g s L t0 (n + 1) - march g s L t0 n) (-(march g s L t0 (n + 1) - march g s L t0 n)) =
        march g s L t0 (n + 1) - march g s L t0 n := by grind
      rw [this] at h
      grind
    · have lt : L * (u - march g s L t0 n) < absQ (g (march g s L t0 n)) := by
        have : u < march g s L t0 (n + 1) := by grind
        have := Rat.mul_lt_mul_of_pos_left this hL
        grind
      exact (step_keeps_sign g L _ u hL hg (by grind) lt).1 gn

/-! Smooth-union inflation. -/

def step (e : Rat) : Rat := e + (1 - e) * (1 - e) / 4

/-- `infl n`: the inflation, in units of `k`, after `n` smooth unions (`n + 1` operands). -/
def infl : Nat → Rat
  | 0 => 0
  | n + 1 => step (infl n)

/-- Inflation for a region of `count` operands, as the JavaScript table is indexed. -/
def inflation (count : Nat) : Rat := infl (count - 1)

/-- The left fold that field-sample.js and the WGSL march compute. -/
def sfold (k acc : Rat) (l : List Rat) : Rat := l.foldl (fun a b => smin a b k) acc

theorem step_range (e : Rat) (h0 : 0 ≤ e) (h1 : e ≤ 1) : 0 ≤ step e ∧ step e ≤ 1 ∧ e ≤ step e := by
  unfold step
  have a := Rat.mul_nonneg (show 0 ≤ 1 - e by grind) (show 0 ≤ 1 - e by grind)
  have b := Rat.mul_le_mul_of_nonneg_left (show 1 - e ≤ 1 by grind) (show 0 ≤ 1 - e by grind)
  grind

theorem infl_range (n : Nat) : 0 ≤ infl n ∧ infl n ≤ 1 := by
  induction n with
  | zero => simp [infl]; decide
  | succ n ih => simp only [infl]; have := step_range _ ih.1 ih.2; grind

/-- The exact value of one smooth union at the worst case. -/
theorem smin_worst (lo k e : Rat) (hk : 0 ≤ k) (h0 : 0 ≤ e) (h1 : e ≤ 1) :
    smin (lo - k * e) lo k = lo - k * step e := by
  by_cases kp : 0 < k
  · have sh := smin_shift (-(k * e)) 0 lo k
    have e1 : -(k * e) + lo = lo - k * e := by grind
    rw [Rat.zero_add, e1] at sh
    rw [sh]
    unfold smin step
    simp only [kp, ite_true]
    have m1 : max (-(k * e) - 0) (0 - -(k * e)) = k * e := by
      have := Rat.mul_nonneg hk h0; grind
    have m2 : min (-(k * e)) 0 = -(k * e) := by
      have := Rat.mul_nonneg hk h0; grind
    rw [m1, m2]
    have hh : max 0 (k - k * e) = k * (1 - e) := by
      have := Rat.mul_nonneg hk (show 0 ≤ 1 - e by grind); grind
    rw [hh]
    have : k * (1 - e) * (k * (1 - e)) / (4 * k) = k * ((1 - e) * (1 - e) / 4) := by
      have : (4 * k) ≠ 0 := by grind
      grind
    rw [this]
    grind
  · have k0 : k = 0 := by grind
    subst k0
    rw [smin_nonpos_k _ _ _ (by grind)]
    grind

theorem smin_lower (acc b lo k e : Rat) (hk : 0 ≤ k) (h0 : 0 ≤ e) (h1 : e ≤ 1)
    (ha : lo - k * e ≤ acc) (hb : lo ≤ b) : lo - k * step e ≤ smin acc b k := by
  rw [← smin_worst lo k e hk h0 h1]
  exact smin_mono _ _ _ _ k ha hb

/-- A smooth union of operands that are all at least `lo` is at least `lo - k * inflation`. -/
theorem fold_lower (k lo : Rat) (hk : 0 ≤ k) :
    ∀ (l : List Rat) (acc : Rat) (j : Nat), lo - k * infl j ≤ acc → (∀ b ∈ l, lo ≤ b) →
      lo - k * infl (j + l.length) ≤ sfold k acc l := by
  intro l
  induction l with
  | nil => intro acc j h _; simpa [sfold] using h
  | cons b l ih =>
    intro acc j h hall
    simp only [sfold, List.foldl_cons]
    have r := infl_range j
    have next := smin_lower acc b lo k (infl j) hk r.1 r.2 h (hall b (by simp))
    have := ih (smin acc b k) (j + 1) (by simpa [infl] using next) (fun x hx => hall x (by simp [hx]))
    simp only [sfold] at this
    have e : j + 1 + l.length = j + (l.length + 1) := by omega
    rw [e] at this
    simpa using this

theorem union_lower (k lo d0 : Rat) (l : List Rat) (hk : 0 ≤ k) (h0 : lo ≤ d0) (hall : ∀ b ∈ l, lo ≤ b) :
    lo - k * inflation (l.length + 1) ≤ sfold k d0 l := by
  have := fold_lower k lo hk l d0 0 (by simp only [infl, Rat.mul_zero]; grind) hall
  simpa [inflation] using this

/-- The bound is attained: equal operands inflate by exactly `k * inflation`. -/
theorem fold_tight (k lo : Rat) (hk : 0 ≤ k) :
    ∀ (n j : Nat), sfold k (lo - k * infl j) (List.replicate n lo) = lo - k * infl (j + n) := by
  intro n
  induction n with
  | zero => intro j; simp [sfold]
  | succ n ih =>
    intro j
    simp only [sfold, List.replicate_succ, List.foldl_cons]
    have r := infl_range j
    rw [smin_worst lo k _ hk r.1 r.2]
    have := ih (j + 1)
    simp only [sfold, infl] at this
    rw [this]
    have e : j + 1 + n = j + (n + 1) := by omega
    rw [e]

/-- Each union adds at most a quarter: the old `blendBudget` (k * (count - 1) / 4) is looser. -/
theorem infl_le_quarter (n : Nat) : infl n ≤ n / 4 := by
  induction n with
  | zero => simp [infl] <;> grind
  | succ n ih =>
    simp only [infl, step]
    have r := infl_range n
    have := Rat.mul_le_mul_of_nonneg_left (show 1 - infl n ≤ 1 by grind) (show 0 ≤ 1 - infl n by grind)
    have c : ((n + 1 : Nat) : Rat) = (n : Rat) + 1 := by simp
    rw [c]
    grind

/-! The table that the JavaScript reads: rounded up to multiples of 2^-20, capped at 1. -/

def grid : Int := 1048576

def upNum : Nat → Int
  | 0 => 0
  | n + 1 =>
    let c := (step ((upNum n : Rat) / grid) * grid).ceil
    if c ≤ grid then c else grid

def up (n : Nat) : Rat := (upNum n : Rat) / grid

theorem le_ceil_div (q : Rat) : q ≤ (((q * grid).ceil : Int) : Rat) / grid := by
  have h := @Rat.le_ceil (q * grid)
  have g : (0 : Rat) < grid := by unfold grid; decide
  have e : q = q * grid / grid := by rw [Rat.mul_div_cancel (by grind)]
  have m := Rat.mul_le_mul_of_nonneg_right h (show 0 ≤ (1 : Rat) / grid by
    apply Classical.byContradiction; intro bad
    have := Rat.mul_le_mul_of_nonneg_left (c := (grid : Rat)) (show 1 / (grid : Rat) ≤ 0 by grind) (by grind)
    have : (grid : Rat) * (1 / grid) = 1 := by grind
    grind)
  grind

theorem step_mono (a b : Rat) (ha : 0 ≤ a) (hab : a ≤ b) (hb : b ≤ 1) : step a ≤ step b := by
  unfold step
  have := Rat.mul_nonneg (show 0 ≤ b - a by grind) (show 0 ≤ 2 + a + b by grind)
  grind

theorem up_range (n : Nat) : 0 ≤ up n ∧ up n ≤ 1 := by
  have g : (0 : Rat) < grid := by unfold grid; decide
  induction n with
  | zero => simp [up, upNum] <;> grind
  | succ n ih =>
    unfold up at *
    simp only [upNum]
    have st := step_range _ ih.1 ih.2
    have lc := le_ceil_div (step ((upNum n : Rat) / grid))
    split
    · rename_i c
      have : ((step ((upNum n : Rat) / grid) * grid).ceil : Rat) ≤ (grid : Int) := by
        exact Rat.intCast_le_intCast.mpr c
      constructor
      · grind
      · have := Rat.mul_le_mul_of_nonneg_right this (show 0 ≤ (1 : Rat) / grid by
          apply Classical.byContradiction; intro bad
          have := Rat.mul_le_mul_of_nonneg_left (c := (grid : Rat)) (show 1 / (grid : Rat) ≤ 0 by grind) (by grind)
          have : (grid : Rat) * (1 / grid) = 1 := by grind
          grind)
        grind
    · grind

/-- The generated table is a sound upper bound for every count. -/
theorem infl_le_up (n : Nat) : infl n ≤ up n := by
  have g : (0 : Rat) < grid := by unfold grid; decide
  induction n with
  | zero => simp [infl, up, upNum] <;> grind
  | succ n ih =>
    have r := infl_range n
    have u := up_range n
    have u' := up_range (n + 1)
    have mono := step_mono _ _ r.1 ih u.2
    unfold up at *
    simp only [infl, upNum] at *
    have lc := le_ceil_div (step ((upNum n : Rat) / grid))
    split
    · grind
    · have := step_range _ r.1 r.2
      grind

/-- Group skip. `lo` is how far the point is outside the stroke boxes on one
    axis (every stroke value is at least `lo`: `Field.distance_lower`). The
    group box is those boxes grown by `margin ≥ k * inflation`. If the point is
    more than `cutoff` outside the grown box, the whole smooth union is more
    than `cutoff`. With `cutoff` the best distance so far, the group cannot
    change the minimum, so field-sample.js may skip it with no slack. -/
theorem group_skip (k lo margin cutoff d0 : Rat) (l : List Rat) (hk : 0 ≤ k)
    (h0 : lo ≤ d0) (hall : ∀ b ∈ l, lo ≤ b)
    (hm : k * inflation (l.length + 1) ≤ margin) (hout : cutoff < lo - margin) :
    cutoff < sfold k d0 l := by
  have := union_lower k lo d0 l hk h0 hall
  grind

theorem group_skip_up (k lo margin cutoff d0 : Rat) (l : List Rat) (hk : 0 ≤ k)
    (h0 : lo ≤ d0) (hall : ∀ b ∈ l, lo ≤ b)
    (hm : k * up (l.length) ≤ margin) (hout : cutoff < lo - margin) :
    cutoff < sfold k d0 l := by
  apply group_skip k lo margin cutoff d0 l hk h0 hall _ hout
  have := Rat.mul_le_mul_of_nonneg_left (infl_le_up l.length) hk
  simp only [inflation, Nat.add_sub_cancel]
  grind


/-! ## Half resolution: the block stop is conservative

On the Quest and phone tiers the fields march at half resolution (field-upsample.js). Each half pixel covers a
2 x 2 block of full pixels; its march stops at the FARTHEST mesh depth of the block. Reversed Z stores nearer as
larger, so the farthest depth is the smallest value (`lowest`, the `down` shader's `min`). Depth along a ray falls
as `t` grows (`Falling`). Then the block's stop is at or beyond the stop of every pixel of the block
(`block_stop_beyond`), so a field surface in front of any pixel's mesh lies inside the half-resolution march
interval (`half_keeps_visible`). The step rule is unchanged (`s = 0.96`, `march_keeps_sign`): the half-resolution
target only doubles the hit tolerance (the pixel footprint), which the sign argument does not use. Not modelled:
the half pixel's ray is the block centre's ray, not each full pixel's own ray. -/

/-- Depth along a ray in reversed Z: a larger `t` is farther and stores a smaller depth. -/
def Falling (depth : Rat → Rat) : Prop := ∀ a b, a < b → depth b < depth a

/-- The smallest stored depth of a block (the farthest mesh), as the `down` shader folds it. -/
def lowest (acc : Rat) (l : List Rat) : Rat := l.foldl min acc

theorem lowest_le_acc (acc : Rat) (l : List Rat) : lowest acc l ≤ acc := by
  induction l generalizing acc with
  | nil => simp [lowest]
  | cons x xs ih =>
    have := ih (min acc x)
    simp only [lowest, List.foldl_cons] at *
    grind

theorem lowest_le (acc : Rat) (l : List Rat) : ∀ d ∈ l, lowest acc l ≤ d := by
  induction l generalizing acc with
  | nil => intro d hd; simp at hd
  | cons x xs ih =>
    intro d hd
    rcases List.mem_cons.mp hd with h | h
    · have := lowest_le_acc (min acc x) xs
      simp only [lowest, List.foldl_cons] at *
      grind
    · have := ih (min acc x) d h
      simp only [lowest, List.foldl_cons] at *
      exact this

/-- A smaller stored depth is met no sooner along the ray. -/
theorem stop_order (depth : Rat → Rat) (hf : Falling depth) (a b : Rat) (h : depth a ≤ depth b) : b ≤ a := by
  apply Classical.byContradiction
  intro hn
  have := hf a b (by grind)
  grind

/-- The block's stop (where the ray meets the block's stored depth) is at or beyond each pixel's stop. -/
theorem block_stop_beyond (depth : Rat → Rat) (hf : Falling depth) (acc : Rat) (pixels : List Rat)
    (tBlock : Rat) (hBlock : depth tBlock = lowest acc pixels)
    (d : Rat) (hd : d ∈ pixels) (tPixel : Rat) (hPixel : depth tPixel = d) : tPixel ≤ tBlock := by
  apply stop_order depth hf
  have := lowest_le acc pixels d hd
  grind

/-- A field surface at `u` in front of some pixel's mesh (`u ≤` that pixel's stop) is inside the
    half-resolution march interval: the shorter interval never cuts it away. -/
theorem half_keeps_visible (depth : Rat → Rat) (hf : Falling depth) (acc : Rat) (pixels : List Rat)
    (tBlock : Rat) (hBlock : depth tBlock = lowest acc pixels)
    (d : Rat) (hd : d ∈ pixels) (tPixel : Rat) (hPixel : depth tPixel = d)
    (u : Rat) (hu : u ≤ tPixel) : u ≤ tBlock := by
  have := block_stop_beyond depth hf acc pixels tBlock hBlock d hd tPixel hPixel
  grind

end March
