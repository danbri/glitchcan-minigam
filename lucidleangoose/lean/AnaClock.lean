import Std

/-!
Time and activation contract for the WebGPU actor. Theorems use rational
seconds. For the CTRNN the decay is a parameter, since the shader's exp
and tanh and the f32 operations are checked separately on actual GPU rows.
-/
namespace AnaClock

def advance (x target fraction : Rat) : Rat := x + (target-x)*fraction

theorem within (x target f : Rat) (hf : 0 < f) (hf' : f < 1) :
    (x < target → x < advance x target f ∧ advance x target f < target) ∧
    (target < x → target < advance x target f ∧ advance x target f < x) ∧
    (target = x → advance x target f = x) := by
  unfold advance
  have h : 0 < 1-f := by grind
  constructor
  · intro a
    have d : 0 < target-x := by grind
    have := Rat.mul_pos d hf
    have := Rat.mul_pos d h
    grind
  constructor
  · intro a
    have d : 0 < x-target := by grind
    have := Rat.mul_pos d hf
    have := Rat.mul_pos d h
    grind
  · grind

-- Implicit Euler for da/dt = (u-a)/tau. At each tick choose the rise
-- or release time from the sign of u-a. Both choices must be positive.
def fraction (dt tau : Rat) := dt / (tau+dt)

theorem gradual (dt tau : Rat) (hd : 0 < dt) (ht : 0 < tau) :
    0 < fraction dt tau ∧ fraction dt tau < 1 := by
  have hp : 0 < tau+dt := by grind
  unfold fraction
  rw [Rat.lt_div_iff hp, Rat.div_lt_iff hp]
  grind

theorem implicit_step (old u dt tau : Rat) (hd : 0 < dt) (ht : 0 < tau) :
    let next := advance old u (fraction dt tau)
    (next-old)*tau = dt*(u-next) := by
  have hp : tau+dt ≠ 0 := by grind
  have h : dt / (tau+dt) * (tau+dt) = dt := Rat.div_mul_cancel hp
  unfold advance fraction
  grind

-- An arbitrary time-varying sequence of bounded excitations preserves
-- the activation interval, including changes between rise and release.
theorem bounded (old u dt tau : Rat) (hd : 0 < dt) (ht : 0 < tau)
    (ha : 0 ≤ old ∧ old ≤ 1) (hu : 0 ≤ u ∧ u ≤ 1) :
    let a := advance old u (fraction dt tau)
    0 ≤ a ∧ a ≤ 1 ∧ (old < 1 → a < 1) ∧ (0 < old → 0 < a) := by
  obtain ⟨hp,hl⟩ := gradual dt tau hd ht
  have h := within old u _ hp hl
  grind

-- The solver advances in body units. timeScale = sqrt(lengthScale)
-- seconds per solver second. The packed time constant is tau/timeScale.
theorem physical_clock (dt tau scale : Rat)
    (hd : 0 < dt) (ht : 0 < tau) (hs : 0 < scale) :
    fraction dt (tau/scale) = fraction (dt*scale) tau := by
  have h : 0 < tau/scale := by rw [Rat.lt_div_iff hs]; grind
  have hs' : scale ≠ 0 := by grind
  have h1 : tau/scale * scale = tau := Rat.div_mul_cancel hs'
  have h2 : tau/scale+dt ≠ 0 := by grind
  have h3 : tau+dt*scale ≠ 0 := by have := Rat.mul_pos hd hs; grind
  have h4 : dt / (tau/scale+dt) * (tau/scale+dt) = dt := Rat.div_mul_cancel h2
  unfold fraction
  have h5 : dt / (tau/scale+dt) * (tau+dt*scale) = dt*scale := by grind
  exact (Rat.mul_div_cancel (a := dt / (tau/scale+dt)) h3).symm.trans (congrArg (fun n => n / (tau+dt*scale)) h5)

-- Frozen target for two ticks only. With exp(-step/tau) as the
-- retention, successive updates multiply retention, regardless of how
-- many mechanical ticks are submitted in one frame.
theorem recurrent_pair (h z r s : Rat) :
    advance (advance h z (1-r)) z (1-s) = advance h z (1-r*s) := by
  unfold advance
  grind

theorem reference_rates :
    advance 0 1 (fraction (1/240) (25/1000)) = 1/7 ∧
    advance 1 0 (fraction (1/240) (50/1000)) = 12/13 := by unfold advance fraction; grind

-- Four words after the activations contain status, never a muscle.
def address (body : Nat) (muscle : Fin 150) := body*154 + muscle.val
theorem isolated (a b : Nat) (i j : Fin 150) :
    address a i = address b j ↔ a = b ∧ i = j := by
  unfold address
  omega

end AnaClock
