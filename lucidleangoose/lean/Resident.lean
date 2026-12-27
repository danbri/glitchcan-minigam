import VBD

/-! Palette and box arithmetic in src/estuary/motion.js.
Natural indices and rational coordinates model the layout and axis change.
These lemmas do not check GPU execution or floating-point rounding. -/
namespace Resident

def slot (actor bone : Nat) := actor * 17 + bone
def lanes (actors : Nat) := ((actors * 17 + 31) / 32) * 32

/-- Different actors own disjoint half-open intervals of 17 matrices. -/
theorem disjoint (a b j k : Nat) (different : a ≠ b) (hj : j < 17) (hk : k < 17) :
    slot a j ≠ slot b k := by
  unfold slot
  omega

/-- The 16-actor limit needs at most nine workgroups, with at most 31 spare lanes. -/
theorem dispatch (n : Nat) (cap : n ≤ 16) :
    n * 17 ≤ lanes n ∧ lanes n < n * 17 + 32 ∧ lanes n ≤ 288 := by
  unfold lanes
  omega

/-- Every bone has a dispatched lane which decodes to its original pair. -/
theorem coverage (n i j : Nat) (hi : i < n) (hj : j < 17) :
    slot i j < lanes n ∧ slot i j / 17 = i ∧ slot i j % 17 = j := by
  unfold slot lanes
  omega

/-- The guard in dress rejects exactly the padding. Each active lane writes
its own index, so the last valid write is inside the allocated palette. -/
theorem guard (n id : Nat) :
    (id / 17 < n ↔ id < n * 17) ∧ id % 17 < 17 ∧ slot (id / 17) (id % 17) = id := by
  unfold slot
  omega

open VBD (V)

def solver (p : V) : V := ⟨p.z, p.y, -p.x⟩
def world (p : V) : V := ⟨-p.z, p.y, p.x⟩
def swapXZ (p : V) : V := ⟨p.z, p.y, p.x⟩
def boxAxes (p c half : V) : V :=
  ⟨(p.x - c.x).abs - half.x, (p.y - c.y).abs - half.y, (p.z - c.z).abs - half.z⟩

theorem round_trip (p : V) : world (solver p) = p := by
  simp [world, solver]

/-- Rotate points and centres, but only permute half-extents. The signed
axis distances entering the box SDF are the same up to that permutation. -/
theorem box_axes (p c half : V) :
    boxAxes (solver p) (solver c) (swapXZ half) = swapXZ (boxAxes p c half) := by
  simp only [boxAxes, solver, swapXZ, V.mk.injEq]
  unfold Rat.abs
  grind

end Resident
