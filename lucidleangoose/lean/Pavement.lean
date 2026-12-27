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

/-- One camera tracking step in radians and seconds, using exact rationals.
The target velocity has already been limited. Writing acceleration as a
change in velocity also covers a zero-length step. This local bound makes
no claim about floating-point rounding or viewer comfort. -/
theorem camera_step_budget (yaw v desired maxV A dt : Rat)
    (hv : -maxV ≤ v ∧ v ≤ maxV) (htarget : -maxV ≤ desired ∧ desired ≤ maxV)
    (hA : 0 ≤ A) (hdt : 0 ≤ dt ∧ dt ≤ 1 / 20) :
    let v' := v + max (-(A * dt)) (min (desired - v) (A * dt))
    let yaw' := yaw + dt * v'
    (-maxV ≤ v' ∧ v' ≤ maxV) ∧
    (v' - v).abs ≤ A * dt ∧ A * dt ≤ A / 20 ∧
    (yaw' - yaw).abs ≤ dt * maxV ∧ dt * maxV ≤ maxV / 20 := by
  intro v' yaw'
  have hlimit := Rat.mul_nonneg hA hdt.1
  have hspeed : -maxV ≤ v' ∧ v' ≤ maxV := by
    unfold v'
    grind
  refine ⟨hspeed, ?_, ?_, ?_, ?_⟩
  · unfold v' Rat.abs
    grind
  · have := Rat.mul_le_mul_of_nonneg_left hdt.2 hA
    grind
  · have lo := Rat.mul_le_mul_of_nonneg_left hspeed.1 hdt.1
    have hi := Rat.mul_le_mul_of_nonneg_left hspeed.2 hdt.1
    unfold yaw' Rat.abs
    grind
  · have := Rat.mul_le_mul_of_nonneg_right hdt.2 (show 0 ≤ maxV by grind)
    grind

/-- Static cross-section, in millimetres, of one straight of the Jubilee Park run.
The half-width of the dog proxy is 250, a car part radius is 950.
The parked centre is bounded by 2978 - 1150. On either rail the sampler's
stationary-car margin (480 + 160) fits. This says nothing about a turning car. -/
theorem parked_gap (rail centre : Int) (hr : 4350 - 570 ≤ rail)
    (hc : centre ≤ 2978 - 1150) :
    centre + 950 + 200 ≤ 2978 ∧ centre + 950 + 480 + 160 ≤ rail - 250 := by
  omega

/-- A hazard check at each successive tenth of a second, retaining the
first actor in case of a tie. The terminal index is exclusive. -/
def forecast (hit : Nat → Bool) (first t count : Nat) : Nat :=
  match count with
  | 0 => first
  | n+1 => if hit t && decide (t < first) then t else forecast hit first (t+1) n

/-- Once the forecast reaches a previously found conflict, no later
sample of this actor can replace it. No assumption about its motion. -/
theorem skip_later (hit : Nat → Bool) (first t count : Nat) (h : first ≤ t) :
    forecast hit first t count = first := by
  induction count generalizing t with
  | zero => rfl
  | succ n ih =>
    simp only [forecast, decide_eq_false (Nat.not_lt.mpr h), Bool.and_false]
    exact ih _ (by omega)

/-- One soft contact step with closing speed u, h = dt · damping and
k = dt · stiffness · penetration. The change in relative normal speed
stays within budget L. Damping alone cannot reverse the approach. -/
theorem contact_impulse_bound (u h k L : Rat)
    (hu : 0 ≤ u) (hh : 0 ≤ h) (hk : 0 ≤ k) (hL : 0 ≤ L) :
    let J := min L ((h * u + k) / (1 + h))
    0 ≤ J ∧ J ≤ L ∧ (k = 0 → J ≤ u) := by
  have hd : 0 < 1 + h := by grind
  have hd0 : 1 + h ≠ 0 := by grind
  have lower : 0 ≤ (h * u + k) / (1 + h) := by
    apply Rat.le_of_mul_le_mul_right _ hd
    rw [Rat.zero_mul, Rat.div_mul_cancel hd0]
    exact Rat.add_nonneg (Rat.mul_nonneg hh hu) hk
  refine ⟨by grind, by grind, ?_⟩
  intro hk0
  have upper : (h * u + k) / (1 + h) ≤ u := by
    apply Rat.le_of_mul_le_mul_right _ hd
    rw [Rat.div_mul_cancel hd0]
    grind
  grind

end Pavement
