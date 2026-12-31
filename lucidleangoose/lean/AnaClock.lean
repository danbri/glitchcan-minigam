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

namespace AnaClock

-- One tick at fixed observation and shared hidden state. A row computes
-- a bounded goal and a fraction from its own tau. Activation has its own
-- implicit update. Later ticks can couple through physics and sensors.
structure MotorRow where
  goal : Rat
  blend : Rat

def fire (old : Rat) (r : MotorRow) := advance old r.goal r.blend

def contract (u a dt rise release : Rat) :=
  advance a u (fraction dt (if u > a then rise else release))

theorem cascade (r : MotorRow) (old a dt rise release : Rat)
    (hg : 0 ≤ r.goal ∧ r.goal ≤ 1) (hf : 0 < r.blend ∧ r.blend < 1)
    (ho : 0 ≤ old ∧ old < 1) (ha : 0 ≤ a ∧ a < 1)
    (hd : 0 < dt) (hr : 0 < rise) (hl : 0 < release) :
    let u := fire old r
    0 ≤ u ∧ u < 1 ∧ 0 ≤ contract u a dt rise release ∧ contract u a dt rise release < 1 := by
  have h := within old r.goal _ hf.1 hf.2
  have hu : 0 ≤ fire old r ∧ fire old r < 1 := by unfold fire; grind
  have hp : 0 < (if fire old r > a then rise else release) := by split <;> assumption
  have hc := bounded a (fire old r) dt _ hd hp (by grind) (by grind)
  unfold contract
  grind

-- Signed angle, rate, gravity, velocity bias and inertial moment form
-- distinct sensor slots. Every central row reads all five for all 82 axes.
def jointSensor (axis : Fin 82) (field : Fin 5) : Nat :=
  47 + 5 * axis.val + field.val

theorem jointSensor_range (j : Fin 82) (a : Fin 5) :
    47 ≤ jointSensor j a ∧ jointSensor j a < 457 := by
  unfold jointSensor
  omega

def jointInput (cell : Fin 120) (j : Fin 82) (a : Fin 5) : Nat :=
  494 * cell.val + jointSensor j a

theorem distinct_joint_inputs (c d : Fin 120) (i j : Fin 82) (a b : Fin 5) :
    jointInput c i a = jointInput d j b ↔ c = d ∧ i = j ∧ a = b := by
  constructor
  · intro heq
    unfold jointInput jointSensor at heq
    have same : c = d := by omega
    subst d
    exact ⟨rfl, by omega, by omega⟩
  · rintro ⟨rfl, rfl, rfl⟩
    rfl

theorem before_recurrence (c : Fin 120) (j : Fin 82) (a : Fin 5) :
    jointInput c j a < 59280 := by
  unfold jointInput jointSensor
  omega

-- Row k occupies 127 weights following 73920 shared and 2400 cue weights.
def coefficient (k : Fin 150) (field : Fin 127) := 76320 + k.val * 127 + field.val
theorem distinct_rows (i j : Fin 150) (a b : Fin 127) :
    coefficient i a = coefficient j b ↔ i = j ∧ a = b := by
  unfold coefficient
  omega

def command (rows : Fin 150 → MotorRow) (old : Fin 150 → Rat) (i : Fin 150) :=
  fire (old i) (rows i)

theorem single_edit (r : Fin 150 → MotorRow) (old : Fin 150 → Rat)
    (edit : MotorRow) (i j : Fin 150) (a dt rise release : Rat) (h : i ≠ j) :
    let changed := fun k => if k = i then edit else r k
    command changed old j = command r old j ∧
    contract (command changed old j) a dt rise release =
      contract (command r old j) a dt rise release := by
  simp [command, Ne.symm h]

-- Lists of nonzero slots are supplied by the live WebGPU probe in
-- dispatch order. Each must be a singleton, with no missing rows.
def pulseMap (u a : List (List Nat)) : Prop :=
  u = (List.range 150).map (fun i => [i]) ∧ a = u

end AnaClock

namespace AnaClock

-- Offline exploration projects an arbitrary latent sample into the
-- excitation interval reachable in this physical tick at minimum tau.
def project (old proposal f : Rat) :=
  let lo := old * (1-f)
  min (min 1 (lo+f)) (max lo proposal)

theorem sample_bounds (old proposal f : Rat) (ho : 0 ≤ old ∧ old ≤ 1)
    (hf : 0 < f ∧ f < 1) :
    let u := project old proposal f
    0 ≤ u ∧ u ≤ 1 ∧ old*(1-f) ≤ u ∧ u ≤ old*(1-f)+f ∧
    (old < 1 → u < 1) ∧ (0 < old → 0 < u) := by
  have low := within old 0 f hf.1 hf.2
  have high := within old 1 f hf.1 hf.2
  unfold advance at low high
  unfold project
  grind

-- At zero innovation the slower learned filter already satisfies the
-- envelope. The practice projection must leave its mean unchanged.
theorem zero_innovation (old goal b f : Rat) (ho : 0 ≤ old ∧ old ≤ 1)
    (hg : 0 ≤ goal ∧ goal ≤ 1) (hb : 0 < b ∧ b ≤ f) (hf : f < 1) :
    project old (advance old goal b) f = advance old goal b := by
  have h := within old goal b hb.1 (by grind)
  have h₁ : 0 ≤ old*(f-b) := Rat.mul_nonneg ho.1 (by grind)
  have h₂ : 0 ≤ (1-old)*(f-b) := Rat.mul_nonneg (by grind) (by grind)
  have h₃ : 0 ≤ goal*b := Rat.mul_nonneg hg.1 (by grind)
  have h₄ : 0 ≤ (1-goal)*b := Rat.mul_nonneg (by grind) (by grind)
  unfold advance at h
  unfold project advance
  grind

end AnaClock

namespace AnaClock

-- Given the measured commands (including any exploration), replay one
-- physiological update per command. The sign test can change each tick.
def integrate (dt rise release a : Rat) (commands : List Rat) :=
  commands.foldl (fun old u => contract u old dt rise release) a

-- An arbitrary block boundary must carry the state forward. The two
-- lists can have different lengths, either can include ground contact.
theorem submit_blocks (dt rise release a : Rat) (xs ys : List Rat) :
    integrate dt rise release (integrate dt rise release a xs) ys =
      integrate dt rise release a (xs ++ ys) := by
  simp [integrate, List.foldl_append]

-- Solver-time rates and physical-time rates agree over a whole tape,
-- even when contraction and release alternate across submissions.
theorem tape_clock (dt rise release scale a : Rat) (commands : List Rat)
    (hd : 0 < dt) (hr : 0 < rise) (hl : 0 < release) (hs : 0 < scale) :
    integrate dt (rise/scale) (release/scale) a commands =
      integrate (dt*scale) rise release a commands := by
  induction commands generalizing a with
  | nil => rfl
  | cons u rest ih =>
    have step : contract u a dt (rise/scale) (release/scale) =
        contract u a (dt*scale) rise release := by
      unfold contract
      by_cases h : u > a
      · simp only [ite_eq_left h, physical_clock dt rise scale hd hr hs]
      · simp only [ite_eq_right h, physical_clock dt release scale hd hl hs]
    change integrate _ _ _ (contract u a _ _ _) rest = integrate _ _ _ (contract u a _ _ _) rest
    rw [step, ih]

end AnaClock
