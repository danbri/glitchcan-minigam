import Std

/-!
Worst stopping distance for the straight pavement experiment.
Tick = 1/60 s, speed unit = 1/120 m/s, distance unit = 1/7200 m.
The speed cap is 456 units (3.8 m/s). Braking removes 7 units per tick
(3.5 m/s²) before the position update. Natural subtraction saturates.
Assumptions concern the proxy only. These lemmas do not certify perception,
floating point, traction, other agents, the map, or the live quadruped.
-/
namespace Pavement

def travel : Nat → Nat → Nat
  | 0, _ => 0
  | n + 1, v => v - 7 + travel n (v - 7)

theorem monotone (ticks : Nat) (lo hi : Nat) (h : lo ≤ hi) :
    travel ticks lo ≤ travel ticks hi := by
  induction ticks generalizing lo hi with
  | zero => simp [travel]
  | succ n ih =>
    simp only [travel]
    exact Nat.add_le_add (by omega) (ih _ _ (by omega))

theorem stops (v : Nat) (h : v ≤ 456) : v - 66 * 7 = 0 := by omega

/-- If at most six ticks passed since observation (at most 6 * 456 units
of motion), the next 66 braking ticks stay within 2.42 m, rounded up. -/
theorem budget (lag v : Nat) (hlag : lag ≤ 6 * 456) (hv : v ≤ 456) :
    lag + travel 66 v ≤ 17424 := by
  have h := monotone 66 v 456 hv
  have exactStop : travel 66 456 = 14625 := by decide
  omega

/-- The gate is measured to the near edge of the driveway. Allow for
the nose (0.70 m) and the vehicle buffer (1.25 m). -/
theorem clearance (gap lag v : Nat) (hgap : 17424 + 5040 + 9000 ≤ gap)
    (hlag : lag ≤ 6 * 456) (hv : v ≤ 456) :
    9000 ≤ gap - (lag + travel 66 v + 5040) := by
  have := budget lag v hlag hv
  omega

end Pavement

#print axioms Pavement.stops
#print axioms Pavement.budget
#print axioms Pavement.clearance
