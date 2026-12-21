import Std

/-! Local identities for the planar running experiment in avbd-run.js.
Exact rational arithmetic only. The discrete solver has finite residuals
and the contact impulses and shoulder push are external. -/
namespace AVBDoll.Run

-- A common preload cannot create a net joint moment. The motor caps
-- the tensions separately, so this applies while both fit within bounds.
theorem shared_preload (a b preload radius : Rat) :
    ((a + preload) - (b + preload)) * radius = (a - b) * radius := by
  grind

-- The two joint gradients have opposite signs. With clockwise pitch the
-- pair's combined work uses relative rotation even with a moving parent.
theorem motor_work (pull returnPull radius child parent : Rat) :
    (pull - returnPull) * radius * child + (returnPull - pull) * radius * parent =
    (pull - returnPull) * radius * (child - parent) := by
  grind

-- Body::muscle in scripts/runner/rollout.cpp, ankles only. b = hz*d.
-- The implicit balance holds when the clamp leaves the trial torque
-- unchanged. Slack and saturation can leave a nonzero residual.
theorem calf_balance (kt kc b s goal rel stored cap : Rat)
    (ht : 0 < kt) (hc : 0 ≤ kc) (hb : 0 ≤ b) (hs : 0 < s) :
    let x := (kc*(goal-rel) + b*(stored-rel)) / (kt+kc+b)
    let pull := min cap (max 0 (kt*s*x))
    let next := rel + pull/(kt*s)
    0 ≤ kt*s*x → kt*s*x ≤ cap →
      pull = s*(kc*(goal-next) - b*(next-stored)) := by
  intro x pull next lo hi
  have hx : x*(kt+kc+b) = kc*(goal-rel) + b*(stored-rel) :=
    Rat.div_mul_cancel (by grind)
  have hp : pull = kt*s*x := by unfold pull; grind
  have hn : next = rel+x := by
    unfold next
    rw [hp, Rat.mul_comm (kt*s), Rat.mul_div_cancel (Rat.ne_of_gt (Rat.mul_pos ht hs))]
  rw [hp, hn]
  have scaled := congrArg (fun z => s*z) hx
  grind

-- k = kt*s is constant across the step. Use the actual final pull,
-- including zero or the cap. Twice the work at the internal coordinate
-- pays for joint work, the change in tendon energy and a numerical loss.
theorem tendon_work (k pull stored oldRel rel : Rat) (hk : 0 < k) :
    let next := rel + pull/k
    let x := next-rel
    let old := stored-oldRel
    2*pull*(next-stored) =
      2*pull*(rel-oldRel) + k*(x^2-old^2) + k*(x-old)^2 ∧
    0 ≤ k*(x-old)^2 := by
  intro next x old
  have hp : pull/k*k = pull := Rat.div_mul_cancel (Rat.ne_of_gt hk)
  have hx : k*x = pull := by unfold x next; grind
  constructor
  · have work := congrArg (fun z => z*(x-old)) hx
    unfold x old at *
    grind
  · apply Rat.mul_nonneg (Rat.le_of_lt hk)
    rcases Rat.le_total (a := 0) (b := x-old) with h | h
    · have sq := Rat.mul_nonneg h h
      grind
    · have hn : 0 ≤ old-x := by grind
      have sq := Rat.mul_nonneg hn hn
      grind

-- Internal forces at a pin have zero combined moment at coincidence.
-- For a finite positional residual the right side gives the exact defect.
theorem pin_moment (ax ay bx bY fx fy : Rat) :
    (ay*fx - ax*fy) + (bY*(-fx) - bx*(-fy)) =
    (ay-bY)*fx - (ax-bx)*fy := by
  grind

-- Recentring changes neither velocity from a displacement nor the
-- reconstructed track coordinate. No horizontal work is injected here.
theorem rebase (x y offset path hz : Rat) :
    ((y-offset)-(x-offset))*hz = (y-x)*hz ∧
    (path+offset)+(y-offset) = path+y := by
  constructor <;> grind

end AVBDoll.Run
