import AirExit
import Js
import March

/-!
Exact arithmetic for field-shader.js and field-sample.js. Keep the vector
transform and the hardware sqrt outside this scalar contract. A real square
root need not be rational. The statements cover inputs satisfying its defining
identities. Actual shader precision is exercised by tests/field-rays.test.js.
-/
namespace FieldGeometry

private theorem square_nonneg (x : Rat) : 0 ≤ x * x := by
  by_cases hx : 0 ≤ x
  · exact Rat.mul_nonneg hx hx
  · have : 0 ≤ (-x) * (-x) := Rat.mul_nonneg (by grind) (by grind)
    grind

/-- In the quadratic q(u) = a u² + 2 b u + c, m minimizes q.
    Evaluating at the closest point gives the shader's squared radial gap. -/
theorem closest (a b c m u : Rat) (hm : a * m = -b) :
    a * u * u + 2 * b * u + c =
    a * (u - m) * (u - m) - (a * m * m - c) := by grind

theorem line_miss (a b c m u : Rat) (ha : 0 < a) (hm : a * m = -b)
    (gap : a * m * m - c < 0) : 0 < a * u * u + 2 * b * u + c := by
  rw [closest a b c m u hm]
  have hn := square_nonneg (u - m)
  have := Rat.mul_nonneg (Rat.le_of_lt ha) hn
  grind

/- Tiny selection node. The operands only contain variables, + and -,
   which print identically in JS and WGSL. WGSL select takes false first. -/
structure Choice where
  lhs : Js.E
  rhs : Js.E
  yes : Js.E
  no : Js.E

def Choice.eval (e : Choice) (ρ : String → Rat) :=
  if e.lhs.eval ρ ≥ e.rhs.eval ρ then e.yes.eval ρ else e.no.eval ρ

def Choice.test (e : Choice) := e.lhs.js ++ " >= " ++ e.rhs.js
def Choice.js (e : Choice) := e.test ++ " ? " ++ e.yes.js ++ " : " ++ e.no.js
def Choice.wgsl (e : Choice) := "select(" ++ e.no.js ++ ", " ++ e.yes.js ++ ", " ++ e.test ++ ")"

def chord : Choice :=
  let t := Js.E.var "t"
  let h := Js.E.var "h"
  ⟨t, h, .sub t h, .add t h⟩

theorem chord_eval (ρ : String → Rat) :
    chord.eval ρ = if ρ "t" ≥ ρ "h" then ρ "t" - ρ "h" else ρ "t" + ρ "h" := rfl

/-- The emitted candidate passes both clip comparisons iff a root exists in
    the interval. When accepted it is the first root. Endpoints are included. -/
theorem chord_clip (ρ : String → Rat) (a b c limit : Rat)
    (ha : 0 < a) (hp : 0 ≤ ρ "h") (hm : a * ρ "t" = -b)
    (hh : a * ρ "h" * ρ "h" = a * ρ "t" * ρ "t" - c) :
    let hit := chord.eval ρ
    let root := fun u => 0 ≤ u ∧ u ≤ limit ∧ a * u * u + 2 * b * u + c = 0
    ((0 ≤ hit ∧ hit ≤ limit) ↔ ∃ u, root u) ∧
      (∀ u, root u → root hit ∧ hit ≤ u) := by
  rw [chord_eval]
  dsimp
  have first := AirExit.first_in_chord a b c (ρ "t") (ρ "h") limit
  constructor
  · constructor
    · intro clip
      refine ⟨_, clip.1, clip.2, ?_⟩
      rw [AirExit.chord_roots a b c _ _ _ ha hm hh]
      split <;> grind
    · rintro ⟨u, lo, hi, zero⟩
      have h := first u ha hp hm hh zero lo hi
      exact ⟨h.1, h.2.2.1⟩
  · rintro u ⟨lo, hi, zero⟩
    have h := first u ha hp hm hh zero lo hi
    exact ⟨⟨h.1, h.2.2⟩, h.2.1⟩

/-- Extra expansion beyond the common blend margin on one world axis. -/
def extra : Js.E :=
  .mul (.max (.lit 0) (.sub (.mul (.var "span") (.div (.div (.lit 1) (.lit 2)) (.var "r"))) (.lit 1))) (.var "blend")

theorem extra_eval (ρ : String → Rat) :
    extra.eval ρ = max 0 (ρ "span" * (1 / 2 / ρ "r") - 1) * ρ "blend" := by
  simp [extra, Js.E.eval]

/-- If the radial scale k obeys the estimator bound and the axis support
    bounds the unit surface, the expanded half-extent contains the sample.
    Projection and minimum-radius hypotheses are geometric obligations. -/
theorem axis_envelope (ρ : String → Rat) (k x : Rat)
    (hr : 0 < ρ "r") (hw : 0 ≤ ρ "span") (hd : 0 ≤ ρ "blend")
    (radial : (k - 1) * ρ "r" ≤ ρ "blend") (proj : x ≤ k * (ρ "span" / 2)) :
    x ≤ ρ "span" / 2 + ρ "blend" + extra.eval ρ := by
  rw [extra_eval]
  let r := ρ "r"
  let w := ρ "span"
  let d := ρ "blend"
  have half : 1 / 2 / r * r = (1 : Rat) / 2 := Rat.div_mul_cancel (by unfold r; grind)
  have nonneg : 0 ≤ w * (1 / 2 / r) := by
    apply Rat.mul_nonneg hw
    rw [Rat.div_def]
    exact Rat.mul_nonneg (by grind) (Rat.le_of_lt (Rat.inv_pos.mpr hr))
  have p := Rat.mul_le_mul_of_nonneg_left radial nonneg
  have q := Rat.mul_le_mul_of_nonneg_right (show w * (1 / 2 / r) - 1 ≤ max 0 (w * (1 / 2 / r) - 1) by grind) hd
  have eq : w * (1 / 2 / r) * ((k - 1) * r) = (k - 1) * (w / 2) := by
    calc
      _ = (k - 1) * w * (1 / 2 / r * r) := by grind
      _ = _ := by rw [half]; grind
  grind

/-- The largest stretch w of a shear with gradient magnitude g satisfies
    w² = 1 + gw. x is displacement along the slope and z along the normal.
    An orthogonal component is unchanged. The shader divides by w. -/
theorem shear_bound (x z g w : Rat) (hg : 0 ≤ g) (hw : 0 < w)
    (spec : w * w = 1 + g * w) :
    x * x + (z + g * x) * (z + g * x) ≤ w * w * (x * x + z * z) := by
  have identity : w * (w * w * (x * x + z * z) - (x * x + (z + g * x) * (z + g * x))) =
      g * ((x - w * z) * (x - w * z)) := by grind
  have nonneg := Rat.mul_nonneg hg (square_nonneg (x - w * z))
  apply Classical.byContradiction
  intro bad
  have := Rat.mul_lt_mul_of_pos_left
    (show w * w * (x * x + z * z) - (x * x + (z + g * x) * (z + g * x)) < 0 by grind) hw
  grind

/-- A cell may omit the right operand when two *uniform* error bounds
    separate it from the running left fold by at least the blend width.
    Only a scalar field statement. Does not justify a material tie-break. -/
theorem prune_cell (a b centerA centerB da db k : Rat)
    (upper : a ≤ centerA + da) (lower : centerB - db ≤ b)
    (gap : centerA + da + max 0 k ≤ centerB - db) :
    March.smin a b k = a := by
  have far : max 0 (k - max (a - b) (b - a)) = 0 := by grind
  unfold March.smin
  rw [far, show min a b = a by grind]
  dsimp only
  split
  · rw [Rat.div_def]; grind
  · grind

/-- For equal error budgets, use a strict comparison to keep ties.
    a and b in the generated function are the centre samples. -/
def guardExpr : Js.B :=
  .gt (.sub (.var "b") (.var "r"))
    (.add (.add (.var "a") (.var "r")) (.max (.lit 0) (.var "k")))

theorem guard_sound (ρ : String → Rat) (a b : Rat)
    (upper : a ≤ ρ "a" + ρ "r") (lower : ρ "b" - ρ "r" ≤ b)
    (pass : guardExpr.eval ρ) : March.smin a b (ρ "k") = a := by
  apply prune_cell a b _ _ _ _ _ upper lower
  simp [guardExpr, Js.B.eval, Js.E.eval] at pass
  grind

/-- Point proxy for a bounded taper in a smooth union. The squared
    comparison avoids a sqrt. It may keep unnecessary work when the
    threshold is negative, but will never falsely skip in this model. -/
def proxyExpr : Js.B :=
  let threshold := Js.E.add (.add (.var "r") (.var "a")) (.var "k")
  .gt (.var "l2") (.mul threshold threshold)

theorem proxy_sound (ρ : String → Rat) (l b : Rat)
    (lengthSq : ρ "l2" = l * l) (norm : 0 ≤ l) (width : 0 ≤ ρ "k")
    (enclosure : l - ρ "r" ≤ b) (pass : proxyExpr.eval ρ) :
    March.smin (ρ "a") b (ρ "k") = ρ "a" := by
  simp [proxyExpr, Js.B.eval, Js.E.eval, lengthSq] at pass
  let t := ρ "r" + ρ "a" + ρ "k"
  have lt : t < l := by
    apply Classical.byContradiction
    intro bad
    have h : l ≤ t := by grind
    have := Rat.mul_le_mul_of_nonneg_left h norm
    have := Rat.mul_le_mul_of_nonneg_right h (show 0 ≤ t by grind)
    grind
  exact prune_cell _ _ (ρ "a") b 0 0 _ (by grind) (by grind) (by grind)

def experiment : String :=
  "// Generated by lean/FieldGeometry.lean for the cell audit and shader benchmark only.\n" ++
  Js.fn "canDrop" ["a", "b", "r", "k"] guardExpr.js ++
  "export const proxyWGSL = '" ++ proxyExpr.js ++ "'\n"

/-- Source-over on one premultiplied channel stays in gamut. -/
theorem channel_over (c alpha bg : Rat) (hc : 0 ≤ c) (ha : c ≤ alpha)
    (hop : alpha ≤ 1) (hb : 0 ≤ bg) (hb1 : bg ≤ 1) :
    0 ≤ c + (1 - alpha) * bg ∧ c + (1 - alpha) * bg ≤ 1 := by
  have := Rat.mul_nonneg (show 0 ≤ 1 - alpha by grind) hb
  have := Rat.mul_le_mul_of_nonneg_left hb1 (show 0 ≤ 1 - alpha by grind)
  grind

def javascript : String :=
  "// Generated by lean/FieldGeometry.lean. Run npm run generate:lean to update.\n" ++
  Js.fn "chordHit" ["t", "h"] chord.js ++
  "export const chordHitWGSL = '" ++ chord.wgsl ++ "'\n" ++
  Js.fn "extraExtent" ["span", "r", "blend"] extra.js

end FieldGeometry
