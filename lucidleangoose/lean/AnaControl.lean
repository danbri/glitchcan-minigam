import Std

/-!
An observable test of Ana's policy boundary. A controller that only
emits muscle commands must leave the *upstream* joint request unchanged
when the physical state, sensors, recurrent state, reflex and other
readouts are fixed. Downstream joint moments caused by muscles are
expected to change. They are outside this test.

The browser audit supplies observations as finite f32 bit patterns,
canonicalizing signed zeros. This file proves a counterexample from
those observations. It does not implement WGSL semantics or certify
the sampler, browser, hardware or an unobserved execution.
-/
namespace AnaControl

structure Observation where
  input : List Nat
  bootstrap : List Nat
  otherRows : List Nat
  reflex : Nat
  readout : Nat
  request : Nat
  excitations : List Nat

def matched (a b : Observation) : Prop :=
  a.input = b.input ∧ a.bootstrap = b.bootstrap ∧
  a.otherRows = b.otherRows ∧ a.reflex = b.reflex

-- Necessary for the user's interface. Checking only the excitation
-- vector at the input to mechanics cannot establish this property.
def noJointChannel (a b : Observation) : Prop :=
  matched a b → a.request = b.request

theorem reject (a b : Observation) (same : matched a b)
    (intervention : a.readout ≠ b.readout)
    (changed : a.request ≠ b.request) :
    a.readout ≠ b.readout ∧ ¬ noJointChannel a b :=
  ⟨intervention, fun h => changed (h same)⟩

-- Independent algebraic check for the ordinary (non-rising) right
-- hip row of recurrentControl. The input here is the signed readout
-- after its nonlinearity. Units are reference Nm. Exact rationals
-- describe the equations, separate from the observed f32 check.
def hip (reflex readout : Rat) : Rat :=
  reflex * (1 + readout / 200) + readout

theorem hip_difference (r a b : Rat) :
    hip r a - hip r b = (a - b) * (1 + r / 200) := by
  unfold hip
  grind

theorem zero_reflex_still_commands (a b : Rat) (h : a ≠ b) :
    hip 0 a ≠ hip 0 b := by
  unfold hip
  grind

end AnaControl
