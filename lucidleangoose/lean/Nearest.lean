/-!
The skin of the body in two steps (findWGSL and onceWGSL in src/engine/ana/suit-body.js).

A picture point is covered by a list of surfaces, each with a depth. Depth is reversed: the larger
number is nearer, and a surface replaces the stored one only when it is strictly nearer.
- `nearest_then_shade`: colour each surface and keep the nearest colour, or keep the nearest
  surface and colour it at the end: the same colour, for every order of the surfaces.
- `shade_runs`: the second way runs the material at most once for each point.
- `one_step_runs`: the first way runs it once for each surface.
Not proved: floating point, the place worked out again from the stored distance, edges with several
samples, or the time of a picture. Those are measured.
-/
namespace Nearest

/-- The depth test 'greater': the new one wins only when it is strictly nearer. -/
def keep {α : Type} (old : Option (Nat × α)) (new : Nat × α) : Option (Nat × α) :=
  match old with
  | none => some new
  | some o => if o.1 < new.1 then some new else some o

def draw {α : Type} (start : Option (Nat × α)) (l : List (Nat × α)) : Option (Nat × α) :=
  l.foldl keep start

def paint {α β : Type} (shade : α → β) (s : Nat × α) : Nat × β := (s.1, shade s.2)

theorem keep_paint {α β : Type} (shade : α → β) (o : Option (Nat × α)) (n : Nat × α) :
    keep (o.map (paint shade)) (paint shade n) = (keep o n).map (paint shade) := by
  cases o with
  | none => rfl
  | some o => by_cases h : o.1 < n.1 <;> simp [keep, paint, h]

theorem draw_paint {α β : Type} (shade : α → β) (l : List (Nat × α)) :
    ∀ o : Option (Nat × α),
      draw (o.map (paint shade)) (l.map (paint shade)) = (draw o l).map (paint shade) := by
  induction l with
  | nil => intro o; rfl
  | cons a l ih =>
    intro o
    simp only [draw, List.map_cons, List.foldl_cons]
    rw [keep_paint]
    exact ih (keep o a)

theorem nearest_then_shade {α β : Type} (shade : α → β) (l : List (Nat × α)) :
    draw none (l.map (paint shade)) = (draw none l).map (paint shade) :=
  draw_paint shade l none

/-- Runs of the material: once for each surface, or once for what is stored at the end. -/
def oneStep {α : Type} (l : List (Nat × α)) : Nat := l.length
def twoSteps {α : Type} (l : List (Nat × α)) : Nat := (draw none l).toList.length

theorem one_step_runs {α : Type} (l : List (Nat × α)) : oneStep l = l.length := rfl

theorem shade_runs {α : Type} (l : List (Nat × α)) : twoSteps l ≤ 1 := by
  unfold twoSteps; cases draw none l <;> simp

end Nearest
