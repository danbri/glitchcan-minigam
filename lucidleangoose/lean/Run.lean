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
