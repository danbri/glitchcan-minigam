import Std

/-!
Exact work checks for characters/muscle-body/{paths,energy}.js.

All numbers here are rational. A Path contains one tension for every axis
it crosses. No controller or requested joint torque occurs in activeWork.
The step uses a mass matrix frozen at the start. Its change, changes of
configuration, and contact work must be measured separately. Nothing here
asserts that a floating-point integrator is passive.
-/
namespace AnaWork

structure Crossing where
  arm : Rat
  speed : Rat

def lengthRate : List Crossing → Rat
  | [] => 0
  | a :: rest => -a.arm * a.speed + lengthRate rest

def jointPower (force : Rat) : List Crossing → Rat
  | [] => 0
  | a :: rest => (a.arm * force) * a.speed + jointPower force rest

/-- Virtual work for an arbitrary number of crossed axes, including a
    negative moment arm and multiple sections crossing one axis. -/
theorem path_power (force : Rat) (xs : List Crossing) :
    jointPower force xs = -force * lengthRate xs := by
  induction xs with
  | nil => simp [jointPower, lengthRate]
  | cons x xs ih => rw [jointPower, lengthRate, ih]; grind

structure Path where
  tension : Rat
  tension_nonnegative : 0 ≤ tension
  axes : List Crossing

def activeWork (dt : Rat) : List Path → Rat
  | [] => 0
  | p :: rest => dt * jointPower p.tension p.axes + activeWork dt rest

theorem disabled (dt : Rat) (paths : List Path)
    (off : ∀ p ∈ paths, p.tension = 0) :
    activeWork dt paths = 0 := by
  induction paths with
  | nil => rfl
  | cons p ps ih =>
    have hp := off p (by simp)
    have hs : ∀ q ∈ ps, q.tension = 0 := fun q h => off q (by simp [h])
    rw [activeWork, path_power, hp, ih hs]
    grind

/-- Off-diagonal pair of a symmetric mass matrix. The two generalized
    impulses do exactly the change of the cross term in kinetic energy.
    Setting x = y gives twice the corresponding diagonal identity. -/
theorem frozen_mass (m x₀ x₁ y₀ y₁ : Rat) :
    (m*(y₁-y₀))*((x₀+x₁)/2) + (m*(x₁-x₀))*((y₀+y₁)/2) =
      m*(x₁*y₁-x₀*y₀) := by
  grind

/-- Signed impulse audit for a single axis. Equality of work alone cannot
    detect a bypass whose midpoint speed is zero. -/
theorem axis_audit (measured muscle passive contact push bias extra : Rat)
    (momentum : measured = muscle + passive + contact + push - bias + extra)
    (checked : measured + bias - muscle - (passive + contact + push) = 0) :
    extra = 0 := by
  grind

structure Step where
  dt : Rat
  paths : List Path
  startK : Rat
  frozenK : Rat
  endK : Rat
  gravity : Rat
  passive : Rat
  contact : Rat
  push : Rat
  bias : Rat
  defect : Rat

/-- The premise is the sum of the audited impulse equations times midpoint
    velocity, with the frozen-mass identity applied. Bias has the sign of
    work delivered to the body. -/
def balanced (s : Step) : Prop :=
  s.frozenK - s.startK = activeWork s.dt s.paths + s.passive + s.contact + s.push + s.bias ∧
  s.defect = s.endK - s.frozenK + s.bias - s.gravity

theorem account (s : Step) (h : balanced s) :
    s.endK - s.startK = activeWork s.dt s.paths + s.gravity +
      s.passive + s.contact + s.push + s.defect := by
  obtain ⟨momentum, geometry⟩ := h
  grind

/-- The budget is explicit. A falling, pushed or spring-loaded body may
    gain kinetic energy with all tensions zero. The solver cannot hide a
    positive integration defect under muscle work. -/
theorem no_free_gain (s : Step) (h : balanced s)
    (off : ∀ p ∈ s.paths, p.tension = 0)
    (environment : s.gravity + s.passive + s.contact + s.push ≤ 0)
    (integrator : s.defect ≤ 0) : s.endK ≤ s.startK := by
  have a := account s h
  rw [disabled s.dt s.paths off] at a
  grind

/-- A trace only joins consecutive steps when the kinetic energies match.
    Track physical transfers and numerical error in separate columns.
    The runtime also compares every position and generalized velocity. -/
inductive Trace : Rat → Rat → Rat → Rat → Rat → Prop
  | empty (k : Rat) : Trace k k 0 0 0
  | prepend (s : Step) (last work transfer error : Rat) (h : balanced s)
      (tail : Trace s.endK last work transfer error) :
      Trace s.startK last (activeWork s.dt s.paths + work)
        (s.gravity + s.passive + s.contact + s.push + transfer) (s.defect + error)

theorem trace_account {initial last work transfer error : Rat}
    (t : Trace initial last work transfer error) :
    last - initial = work + transfer + error := by
  induction t with
  | empty => grind
  | prepend s last work transfer error h tail ih =>
    have a := account s h
    grind

theorem trace_bound {initial last work transfer error : Rat}
    (t : Trace initial last work transfer error)
    (passive : transfer ≤ 0) (noCreation : error ≤ 0) :
    last - initial ≤ work := by
  have h := trace_account t
  grind

/-- Coupled port of the maxillary sinuses. The work accepted at pressure p
    goes to acoustic mass, cavity compression and resistance. -/
theorem sinus_midpoint_work (M R C dt p u u₀ u₁ p₀ p₁ : Rat)
    (mid : 2*u = u₁ + u₀)
    (balance : 2*M*(u₁-u₀) + 2*R*dt*u + dt*(p₁+p₀) = 2*dt*p)
    (storage : C*(p₁-p₀) = dt*u) :
    M*(u₁^2-u₀^2) + C*(p₁^2-p₀^2) + 2*R*dt*u^2 = 2*dt*p*u := by
  have work := congrArg (fun x : Rat => x*u) balance
  have kinetic := congrArg (fun x : Rat => M*(u₁-u₀)*x) mid
  have elastic := congrArg (fun x : Rat => x*(p₁+p₀)) storage
  grind

/-- Each contact row sees a prescribed support velocity (zero for self
    contact). Count positive relative work before cancellation. -/
structure Port where
  impulse : Rat
  midpoint : Rat
  support : Rat

def Port.input (p : Port) := p.impulse * p.support
def Port.relative (p : Port) := p.impulse * (p.midpoint - p.support)

theorem port_bound (ps : List Port) :
    (ps.map (fun p => p.impulse * p.midpoint)).sum ≤
    (ps.map Port.input).sum + (ps.map (fun p => max 0 p.relative)).sum := by
  induction ps with
  | nil => simp only [List.map_nil, List.sum_nil]; grind
  | cons p ps ih =>
    simp only [List.map_cons, List.sum_cons]
    have split : p.impulse * p.midpoint = p.input + p.relative := by
      unfold Port.input Port.relative
      grind
    grind

/-- Runtime bound. The passive allowance uses one port per axis at zero
    support speed. Keep transfers from other dynamic bodies signed. -/
theorem step_bound (s : Step) (h : balanced s)
    (support contactGain passiveGain other : Rat)
    (contacts : s.contact ≤ support + contactGain + other)
    (limits : s.passive ≤ passiveGain) :
    s.endK - s.startK ≤ activeWork s.dt s.paths + s.gravity + s.push +
      support + contactGain + passiveGain + other + max 0 s.defect := by
  have a := account s h
  grind

private theorem square_nonneg (x : Rat) : 0 ≤ x*x := by
  rcases Rat.nonneg_total x with h|h
  · exact Rat.mul_nonneg h h
  · have h' := Rat.mul_nonneg h h
    grind

/-- The progressive resistance of every coordinate in passive.rs and
    passiveJoint uses u = squared excursion / squared recruitment radius.
    Its extra tangent divided by band is u*(u+3)/(1+u)^2. Clearing the
    positive denominator gives the 9/8 bound used for implicit damping. -/
theorem recruitment_bound (u : Rat) :
    8*u*(u+3) ≤ 9*(1+u)*(1+u) := by
  have h := square_nonneg (u-3)
  grind

/-- The restoring moment opposes displacement relative to the joint's
    anatomical rest, independent of the sign convention of either side.
    The same identity gives dissipated power with damping and velocity. -/
theorem restoring_sign (x k : Rat) (hk : 0 ≤ k) : (-x*k)*x ≤ 0 := by
  have h := Rat.mul_nonneg hk (square_nonneg x)
  grind

end AnaWork
