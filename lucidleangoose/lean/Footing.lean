import Std

/-!
The biped skill selects the first candidate satisfying its support rule.
A specialisation adds requirements; it cannot rescue an unsupported foot.
This is about decisions given sample results. It cannot guarantee a landing.
The box lemma concerns exact arithmetic in the same rotated local frame.
-/
namespace Footing

variable {α : Type}

def refine (supported extra : α → Bool) (p : α) := supported p && extra p

/-- A stronger skill retains the original gate even if the preferred step
changes. Applies to the runner's opposite-foot preview on any pad layout. -/
theorem inherited (supported extra : α → Bool) (xs : List α) (p : α)
    (h : xs.find? (refine supported extra) = some p) :
    supported p = true ∧ extra p = true := by
  have ok : refine supported extra p = true := List.find?_some h
  simpa [refine] using ok

/-- In particular we may stop looking at the next foot when even the base
rule finds no ground among the candidates. -/
theorem no_step (supported extra : α → Bool) (xs : List α)
    (h : xs.find? supported = none) :
    xs.find? (refine supported extra) = none := by
  apply List.find?_eq_none.mpr
  intro x hx
  have no := List.find?_eq_none.mp h x hx
  simp [refine, no]

/-- Lucid stores a rounded box's outside half extents. The contact solver
stores the core half extents. They feed identical arguments to the outer
length and inner max, along each local axis. -/
theorem rounded_axis (p half radius : Rat) :
    p.abs - half + radius = p.abs - (half - radius) := by
  grind

end Footing
