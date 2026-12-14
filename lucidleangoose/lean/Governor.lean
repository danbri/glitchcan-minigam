import Std

/-!
The memory governor's eviction (src/engine/governor.js, `free` and `enforce`).
A pass has a trigger `hi` and a target `lo` (`lo ≤ hi ≤ budget`). When the
measure (bytes of a kind, all bytes, or vertices, as the pools report them) is
above `hi`, the pass frees candidates in order until the measure is at most
`lo`. Candidates are the idle items that the pools offer, less every item on
screen (`visible`) or drawn in the current frame (`age < 1`).

Proved: the pass frees only candidates, in their order (`evict_sublist`), so
never an item on screen (`never_visible`); afterwards the measure is within the
budget or every candidate was freed (`pass_within_budget`); a later pass only
removes more items, so it keeps both facts (`later_pass`). Assumed, as the pools
promise: freeing an item lowers the measure by its `bytes`, the candidates'
bytes are part of the measure, and nothing is added while the pass runs.
-/
namespace Governor

structure Item where
  bytes : Nat
  visible : Bool
  age : Nat
  deriving DecidableEq

/-- The filter in `candidates()`: never on screen, not drawn in this frame. -/
def candidate (i : Item) : Bool := !i.visible && decide (1 ≤ i.age)

def sumB (l : List Item) : Nat := (l.map Item.bytes).sum

/-- `free(filter, done)`: stop as soon as the measure is at most `lo`. -/
def evict (lo : Nat) : Nat → List Item → List Item
  | _, [] => []
  | m, c :: cs => if m ≤ lo then [] else c :: evict lo (m - c.bytes) cs

def pass (hi lo m : Nat) (cs : List Item) : List Item :=
  if hi < m then evict lo m cs else []

theorem evict_sublist (lo : Nat) : ∀ (cs : List Item) (m : Nat), (evict lo m cs).Sublist cs := by
  intro cs
  induction cs with
  | nil => intro m; simp [evict]
  | cons c cs ih =>
    intro m
    simp only [evict]
    split
    · exact List.nil_sublist _
    · exact List.Sublist.cons_cons c (ih _)

theorem never_visible (hi lo m : Nat) (all : List Item) :
    ∀ i ∈ pass hi lo m (all.filter candidate), i.visible = false ∧ 1 ≤ i.age := by
  intro i hi'
  unfold pass at hi'
  split at hi'
  · have := (evict_sublist lo _ m).subset hi'
    simp only [List.mem_filter, candidate, Bool.and_eq_true, Bool.not_eq_true',
      decide_eq_true_eq] at this
    exact this.2
  · simp at hi'

/-- After the loop the measure is at most `lo`, or every candidate went. -/
theorem evict_post (lo : Nat) : ∀ (cs : List Item) (m : Nat), sumB cs ≤ m →
    m - sumB (evict lo m cs) ≤ lo ∨ evict lo m cs = cs := by
  intro cs
  induction cs with
  | nil => intro m _; right; simp [evict]
  | cons c cs ih =>
    intro m hm
    simp only [evict]
    split
    · left; simp [sumB]; omega
    · have hm' : sumB cs ≤ m - c.bytes := by simp [sumB] at hm ⊢; omega
      rcases ih (m - c.bytes) hm' with h | h
      · left; simp only [sumB, List.map_cons, List.sum_cons] at h ⊢; omega
      · right; rw [h]

/-- The hard budget: after a pass the measure is within the budget, or no candidate is left. -/
theorem pass_within_budget (hi lo b m : Nat) (cs : List Item) (hlo : lo ≤ hi) (hb : hi ≤ b)
    (hm : sumB cs ≤ m) :
    m - sumB (pass hi lo m cs) ≤ b ∨ pass hi lo m cs = cs := by
  unfold pass
  split
  · rcases evict_post lo cs m hm with h | h
    · left; omega
    · right; exact h
  · left; simp [sumB]; omega

/-- A later pass (the total, then the vertex cap) frees more items. The measure
    only falls, so a kind within its budget stays within it. -/
theorem later_pass (m freed more b : Nat) (h : m - freed ≤ b) : m - freed - more ≤ b := by omega

/-- Worked check on Moglob's factors (HIGH 0.85, LOW 0.7) in hundredths of a budget of 100:
    with one item on screen of 60 and idle items 20, 15, 10 the pass frees 20 and 15 and stops at 70. -/
example : pass 85 70 105 ([⟨20, false, 3⟩, ⟨15, false, 2⟩, ⟨10, false, 1⟩, ⟨60, true, 0⟩].filter candidate)
    = [⟨20, false, 3⟩, ⟨15, false, 2⟩] := by decide

end Governor
