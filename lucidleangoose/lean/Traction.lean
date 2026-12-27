import Resident

/-! Estuary limb slots, stance and steering. Indices are natural numbers and
coordinates use exact rationals. The shader, rounding, contact detection and
the choice of when to release a plant are outside this model. -/
namespace Traction

inductive Part where
  | upper | lower | paw

def bone (j : Nat) : Part → Nat
  | .upper => j
  | .lower => j + 6
  | .paw => j + 10

def decode (b : Nat) : Nat × Part :=
  if b ≥ 13 then (b - 10, .paw)
  else if b ≥ 9 then (b - 6, .lower)
  else (b, .upper)

/-- The limb ranges exclude body slots 0, 1, 2, 7 and 8. -/
theorem limb_range (j : Nat) (part : Part) (hj : 3 ≤ j ∧ j ≤ 6) :
    let b := bone j part
    (3 ≤ b ∧ b ≤ 6) ∨ (9 ≤ b ∧ b < 17) := by
  cases part <;> simp only [bone] <;> omega

theorem round_trip (j : Nat) (part : Part) (hj : 3 ≤ j ∧ j ≤ 6) :
    decode (bone j part) = (j, part) := by
  cases part <;> simp only [bone, decode] <;> grind

/-- Every non-body slot decodes to a valid limb and re-encodes unchanged. -/
theorem coverage (b : Nat) (hb : b < 17) (free : b ≠ 0 ∧ b ≠ 1 ∧ b ≠ 2 ∧ b ≠ 7 ∧ b ≠ 8) :
    let (j, part) := decode b
    3 ≤ j ∧ j ≤ 6 ∧ bone j part = b := by
  grind [decode, bone]

/-- An active lane recovers its actor, limb and segment. -/
theorem lane (n i j : Nat) (part : Part) (hi : i < n) (hj : 3 ≤ j ∧ j ≤ 6) :
    let id := Resident.slot i (bone j part)
    id < Resident.lanes n ∧ id / 17 = i ∧ decode (id % 17) = (j, part) := by
  have h := limb_range j part hj
  obtain ⟨within, actor, index⟩ := Resident.coverage n i (bone j part) hi (by omega)
  exact ⟨within, actor, by rw [index, round_trip j part hj]⟩

/-- Distinct limb/segment pairs cannot write the same matrix. -/
theorem unique (j k : Nat) (p q : Part) (hj : 3 ≤ j ∧ j ≤ 6) (hk : 3 ≤ k ∧ k ≤ 6)
    (same : bone j p = bone k q) : j = k ∧ p = q := by
  have h := congrArg decode same
  rwa [round_trip j p hj, round_trip k q hk, Prod.mk.injEq] at h

open VBD (V add mv)

def sub (a b : V) : V := ⟨a.x - b.x, a.y - b.y, a.z - b.z⟩

/-- a, b, c are the columns of the orientation saved on landing. -/
def paw (a b c anchor rest p : V) : V :=
  add (mv a b c p) (sub anchor (mv a b c rest))

theorem at_anchor (a b c anchor rest : V) : paw a b c anchor rest rest = anchor := by
  cases anchor
  simp only [paw, add, sub, V.mk.injEq]
  grind

/-- Computing the pose relative to a moving root and restoring the root
translation gives the same world transform for every point of the sole. -/
theorem root_cancels (a b c anchor rest p root : V) :
    add root (paw a b c (sub anchor root) rest p) = paw a b c anchor rest p := by
  simp only [paw, add, sub, V.mk.injEq]
  grind

theorem sole_fixed (a b c anchor rest p root₁ root₂ : V) :
    add root₁ (paw a b c (sub anchor root₁) rest p) =
    add root₂ (paw a b c (sub anchor root₂) rest p) := by
  rw [root_cancels, root_cancels]

/-- The clamp scales the requested change in horizontal velocity by a
fraction in [0,1]. Its length is at most μ g dt, even below the epsilon. -/
theorem steering_clamp (μ dt len : Rat) (hμ : 0 ≤ μ) (ht : 0 ≤ dt) (hl : 0 ≤ len) :
    let limit := μ * (981 / 100) * dt
    let k := min 1 (limit / max len (1 / 100000))
    0 ≤ k ∧ k ≤ 1 ∧ len * k ≤ limit := by
  intro limit k
  let d := max len (1 / 100000)
  have hd : 0 < d := by unfold d; grind
  have hb : 0 ≤ limit := Rat.mul_nonneg (Rat.mul_nonneg hμ (by grind)) ht
  have cancel : limit / d * d = limit := Rat.div_mul_cancel (by grind)
  have hq : 0 ≤ limit / d := by
    apply Rat.le_of_mul_le_mul_right _ hd
    rw [Rat.zero_mul, cancel]
    exact hb
  have hk : 0 ≤ k := by unfold k; grind
  have upper : k ≤ limit / d := by unfold k; grind
  refine ⟨hk, by unfold k; grind, ?_⟩
  have := Rat.mul_le_mul_of_nonneg_right (show len ≤ d by unfold d; grind) hk
  have := Rat.mul_le_mul_of_nonneg_right upper (show 0 ≤ d by grind)
  grind

/-- If len is the norm of wanted − v = (x,z), the actual two-component
velocity increment obeys the same budget, expressed in squared units. -/
theorem steering_step (μ dt len x z : Rat) (hμ : 0 ≤ μ) (ht : 0 ≤ dt)
    (hl : 0 ≤ len) (norm : len * len = x * x + z * z) :
    let limit := μ * (981 / 100) * dt
    let k := min 1 (limit / max len (1 / 100000))
    (x * k) * (x * k) + (z * k) * (z * k) ≤ limit * limit := by
  intro limit k
  obtain ⟨hk, _, bound⟩ := steering_clamp μ dt len hμ ht hl
  have hn : 0 ≤ len * k := Rat.mul_nonneg hl hk
  calc
    _ = (x * x + z * z) * (k * k) := by grind
    _ = (len * k) * (len * k) := by rw [← norm]; grind
    _ ≤ limit * (len * k) := Rat.mul_le_mul_of_nonneg_right bound hn
    _ ≤ limit * limit := Rat.mul_le_mul_of_nonneg_left bound (Rat.le_trans hn bound)

end Traction
