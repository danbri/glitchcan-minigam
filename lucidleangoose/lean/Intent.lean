import Std

/-! Estuary Hall. These guards use exact rational metres and metres
per second. The model excludes WGSL execution, rounding and later motion. -/
namespace Intent

/-- A new counter reach requires a settled apple. The signed horizontal
errors dx and dz are relative to its rest position. -/
def ready (t r y dx dz speed : Rat) : Prop :=
  (y - (t + r)).abs ≤ 12 / 1000 ∧ dx.abs ≤ 16 / 1000 ∧
  dz.abs ≤ 16 / 1000 ∧ speed ≤ 8 / 100

theorem floor_rejected (t r y dx dz speed : Rat)
    (counter : 30 / 100 ≤ t) (floor : y ≤ r + 2 / 100) :
    ¬ ready t r y dx dz speed := by
  rintro ⟨height, _⟩
  unfold Rat.abs at height
  grind

theorem displaced_or_fast_rejected (t r y dx dz speed : Rat)
    (bad : dx.abs > 16 / 1000 ∨ dz.abs > 16 / 1000 ∨ speed > 8 / 100) :
    ¬ ready t r y dx dz speed := by
  unfold ready
  grind

/-- Modes 0 idle, 1 reach, 2 held, 3 release, 4 tracking, 5 approaching.
This guard leaves other decisions to the rest of the controller. -/
def preempt (mode : Nat) (y : Rat) (freshPick : Bool) : Nat :=
  if y < 33 / 100 ∧ (mode = 1 ∨ mode = 2 ∨ freshPick) then 4 else mode

theorem low_tracks (mode : Nat) (y : Rat) (freshPick : Bool)
    (low : y < 33 / 100) (active : mode = 1 ∨ mode = 2 ∨ freshPick) :
    preempt mode y freshPick = 4 := by
  exact ite_eq_left ⟨low, active⟩

theorem low_inactive (mode : Nat) (y : Rat) (freshPick : Bool) (low : y < 33 / 100) :
    preempt mode y freshPick ≠ 1 ∧ preempt mode y freshPick ≠ 2 := by
  unfold preempt
  grind

/-- With the result fed back and no new pick, even a change in height
cannot restore a reach or hold at the next guard check. -/
theorem next_without_command (mode : Nat) (y nextY : Rat) (freshPick : Bool)
    (low : y < 33 / 100) :
    let next := preempt (preempt mode y freshPick) nextY false
    next ≠ 1 ∧ next ≠ 2 := by
  have := low_inactive mode y freshPick low
  grind [preempt]

/-- Apply separately on x and z. The projected fore/aft and lateral
offsets of an arbitrary sole point must be bounded by the corresponding
extents. The remaining margin absorbs a bounded surface registration error.
This describes a proposed landing, not recovery or motion after commitment. -/
theorem tabletop_axis (centre long wide along across error half : Rat)
    (fits : centre.abs + long + wide + 25 / 1000 ≤ half)
    (u : along.abs ≤ long) (v : across.abs ≤ wide)
    (registration : error.abs ≤ 25 / 1000) :
    (centre + along + across + error).abs ≤ half := by
  unfold Rat.abs at *
  grind

end Intent
