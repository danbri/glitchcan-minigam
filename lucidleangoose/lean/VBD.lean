import Std

/-! Exact local identities for the WebGPU tetrahedral solver.
The columns of the deformation gradient are a,b,c. One vertex moves by
d and g is its rest shape gradient. Arithmetic is rational, and no
bounds on rounding, time integration or contact are assumed here. -/
namespace VBD

structure V where
  x : Rat
  y : Rat
  z : Rat

def add (a b : V) : V := ⟨a.x+b.x, a.y+b.y, a.z+b.z⟩
def scale (u : Rat) (a : V) : V := ⟨u*a.x,u*a.y,u*a.z⟩
def dot (a b : V) : Rat := a.x*b.x+a.y*b.y+a.z*b.z
def cross (a b : V) : V :=
  ⟨a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x⟩
def det (a b c : V) : Rat := dot a (cross b c)
def mv (a b c g : V) := add (add (scale g.x a) (scale g.y b)) (scale g.z c)
def cof (a b c g : V) := mv (cross b c) (cross c a) (cross a b) g

-- The determinant is affine for this block even at a singular F.
theorem determinant_update (a b c g d : V) :
    det (add a (scale g.x d)) (add b (scale g.y d)) (add c (scale g.z d)) =
    det a b c + dot (cof a b c g) d := by
  simp only [cof, det, mv, dot, add, scale, cross]
  grind

-- The change in F:F, without building a 9 by 9 matrix.
theorem square_update (a b c g d : V) :
    let norm := fun v => dot v v
    norm (add a (scale g.x d)) + norm (add b (scale g.y d)) + norm (add c (scale g.z d)) =
    norm a + norm b + norm c + 2 * dot (mv a b c g) d + dot g g * dot d d := by
  simp only [mv, dot, add, scale]
  grind

-- Twice stable Neo-Hookean energy, up to a constant. m and l already
-- contain rest volume. No division by det F, and no log at inversion.
def energy (m l : Rat) (a b c : V) :=
  m * (dot a a + dot b b + dot c c) + l * (det a b c - 1)^2 - 2*m*det a b c

theorem block_energy (a b c g d : V) (m l : Rat) :
    energy m l (add a (scale g.x d)) (add b (scale g.y d)) (add c (scale g.z d)) =
    energy m l a b c +
      2 * (m * dot (mv a b c g) d + (l*(det a b c - 1)-m) * dot (cof a b c g) d) +
      m * dot g g * dot d d + l * (dot (cof a b c g) d)^2 := by
  unfold energy
  rw [determinant_update, square_update a b c g d]
  grind

-- The analytic three-column solve used by relax, before division.
-- For nonzero determinant dividing both sides yields H dx = f.
theorem solve_numerator (a b c f : V) :
    mv a b c ⟨dot (cross b c) f,dot (cross c a) f,dot (cross a b) f⟩ =
    scale (det a b c) f := by
  simp only [mv, det, dot, add, scale, cross, V.mk.injEq]
  grind

/-! Augmented VBD. Pressure p and stiffness k include rest volume.
    During one colour sweep, bias is fixed at the previous time step's
    signed violation times α. The multiplier also stays fixed. -/
def augmented (m k p bias : Rat) (a b c : V) :=
  let residual := det a b c - 1 - bias
  m * (dot a a + dot b b + dot c c) - 2*m*det a b c +
    2*p*residual + k*residual^2

theorem augmented_block (a b c g d : V) (m k p bias : Rat) :
    augmented m k p bias (add a (scale g.x d)) (add b (scale g.y d)) (add c (scale g.z d)) =
    augmented m k p bias a b c +
      2 * (m * dot (mv a b c g) d +
        (p + k*(det a b c - 1 - bias) - m) * dot (cof a b c g) d) +
      m * dot g g * dot d d + k * (dot (cof a b c g) d)^2 := by
  unfold augmented
  rw [determinant_update, square_update a b c g d]
  grind

-- With zero multiplier and bias the finite branch reduces exactly
-- to the baseline at the target stiffness.
theorem finite_limit (a b c : V) (m k : Rat) :
    augmented m k 0 0 a b c = energy m k a b c := by
  unfold augmented energy
  grind

-- The active pressure update commutes with scaling the constraint
-- parameters from stress to energy, including warm start and ramp.
theorem pressure_units (v p k c alpha gamma beta error : Rat) :
    alpha*gamma*(v*p) + (v*k)*c = v*(alpha*gamma*p + k*c) ∧
    v*k + (v*beta)*error = v*(k + beta*error) := by
  grind

-- Eq. 14. At a separating contact, the adjusted stiffness gives zero
-- compressive load and stays between zero and the original stiffness.
theorem separation (p k c : Rat) (hp : 0 ≤ p) (hk : 0 < k) (h : p + k*c < 0) :
    c < 0 ∧ p + (-p/c)*c = 0 ∧ 0 ≤ -p/c ∧ -p/c ≤ k := by
  have hc := (Rat.mul_neg_iff_of_pos_left hk).mp (show k*c < 0 by grind)
  have he : -p/c*c = -p := by
    apply Rat.div_mul_cancel
    grind
  have hn : 0 < -c := by grind
  refine ⟨hc, by grind, Rat.le_of_mul_le_mul_right ?_ hn,
    Rat.le_of_mul_le_mul_right ?_ hn⟩
  · rw [Rat.mul_neg, Rat.mul_neg, he]
    grind
  · rw [Rat.mul_neg, Rat.mul_neg, he]
    grind

-- Hinge virtual work. u is the local radial direction in the XY plane.
-- An infinitesimal rotation moves the insertion along this tangent.
def tangent (r : V) : V := ⟨-r.y,r.x,0⟩

theorem hinge_torque (r force : V) :
    dot (tangent r) force = (cross r force).z := by
  simp only [dot, tangent, cross]
  grind

-- The central force at the pivot has no rotational effect, regardless
-- of the magnitude of the tension in the elastic strand.
theorem pivot_force (u force : V) : dot (tangent (scale 0 u)) force = 0 := by
  simp only [dot, tangent, scale]
  grind

-- Exact change in squared strand length under a finite planar rotation.
-- d is the tissue endpoint relative to the old insertion. The linear
-- coefficient in sin(theta) gives the same moment as the block solve.
theorem hinge_distance (r d : V) (c s : Rat) (hz : r.z = 0)
    (unit : c*c + s*s = 1) :
    let delta := add (scale (1-c) r) (scale (-s) (tangent r))
    dot (add d delta) (add d delta) =
      dot d d - 2*s*(cross r d).z + 2*(1-c)*dot r (add r d) := by
  have fact : (c*c+s*s)*(r.x*r.x+r.y*r.y) = r.x*r.x+r.y*r.y := by
    rw [unit]
    grind
  simp only [add, scale, dot, tangent, cross]
  grind

-- For a taut cable at both ends of a step the straight span is held
-- fixed during the angular block. x denotes the initial extension.
-- The linear term is minus the extensor torque and the curvature k*r².
theorem cam_energy (k x r dq : Rat) :
    k*(x+r*dq)*(x+r*dq) - k*x*x =
    -2*(-r*(k*x))*dq + (k*r*r)*dq*dq := by
  grind

-- A point on the shaft moves by ds along its axis and rotates by dq.
-- Sliding of the closest point has no first order contribution to work
-- when the contact force is perpendicular to the shaft.
theorem capsule_work (u force : V) (s ds dq : Rat) (normal : dot u force = 0) :
    dot (add (scale ds u) (scale (s*dq) (tangent u))) force =
    dq * (cross (scale s u) force).z := by
  have h : ds * dot u force = 0 := by rw [normal]; grind
  simp only [dot, add, scale, tangent, cross] at h ⊢
  grind

-- Instantaneous frictionless sphere/link impact. a, b are inverse mass
-- and inverse hinge inertia. u is the incident ball velocity along n.
-- j acts along n on the ball and -r*j is its angular reaction.
theorem impact_velocity (a b u w r e j : Rat)
    (solve : (a+b*r*r)*j = -(1+e)*(u-r*w)) :
    (u+a*j) - r*(w-b*r*j) = -e*(u-r*w) := by
  grind

-- Twice the kinetic energy change has the sign of (1-e)*j*vn.
-- In particular an elastic impulse with e=1 preserves kinetic energy.
theorem impact_energy (a b u w r e j : Rat)
    (solve : (a+b*r*r)*j = -(1+e)*(u-r*w)) :
    (2*u*j+a*j*j) + (-2*w*r*j+b*r*j*r*j) =
      (1-e)*j*(u-r*w) := by
  have h := congrArg (fun x => j*x) solve
  grind

-- Undo the time weighting of the event's angular velocity change after
-- reconstructing the average step velocity. d is the impact fraction.
theorem event_split (w change d : Rat) :
    (w+(1-d)*change) + d*change = w+change := by
  grind

-- The reduced normal stiffness exactly eliminates the ball's implicit
-- displacement in the overlap branch. h2 denotes the squared timestep.
theorem reduced_contact (m k h2 gap f : Rat)
    (solve : (m+k*h2)*f = k*m*gap) :
    m*f = k*(m*gap-h2*f) := by
  grind

-- The upper arm rotates clockwise in the street frame. Transforming
-- the world force into its local axes must preserve the signed moment.
-- This uses the transpose, so it also holds for approximate c and s.
theorem support_moment (r force : V) (c s : Rat) :
    let world : V := ⟨c*r.x+s*r.y, c*r.y-s*r.x, r.z⟩
    let localForce : V := ⟨c*force.x-s*force.y, s*force.x+c*force.y, force.z⟩
    (cross world force).z = dot (tangent r) localForce := by
  simp only [cross, dot, tangent]
  grind

-- The constant change of zero in the elbow angle cancels in a step.
-- Reversing both the angular convention and the torque preserves work.
theorem elbow_work (q₀ q₁ quarter torque : Rat) :
    (-torque) * ((-quarter-q₁) - (-quarter-q₀)) = torque*(q₁-q₀) := by
  grind

-- A clockwise displacement at lever (x,y) is (y,-x) dq.
-- Translation and rotation of one AVBD block must give the same work.
theorem planar_work (x y dx dy dq fx fy : Rat) :
    fx*(dx + y*dq) + fy*(dy - x*dq) =
    fx*dx + fy*dy + (y*fx - x*fy)*dq := by
  grind

-- The planar Hessian has no xy term. Eliminate both translations,
-- solve the Schur complement for the turn and back substitute. These
-- hypotheses are the three scalar solves with denominators cleared.
theorem planar_schur (a b c u v gx gy gz x y t : Rat)
    (hx : a*x = gx-u*t) (hy : b*y = gy-v*t)
    (ht : (a*b*c-b*u*u-a*v*v)*t = a*b*gz-b*u*gx-a*v*gy) :
    a*b*(u*x+v*y+c*t-gz) = 0 := by
  have h1 := congrArg (fun z => b*u*z) hx
  have h2 := congrArg (fun z => a*v*z) hy
  grind

-- Slot i uses [i*stride, i*stride + size). This quantifies over
-- byte offsets, so it covers padded command and two-sided pose records.
theorem batch_disjoint (i j stride size x y : Nat)
    (before : i < j) (fits : size ≤ stride) (left : x < size) :
    i * stride + x < j * stride + y := by
  have h := Nat.mul_le_mul_right stride before
  rw [Nat.succ_mul] at h
  omega

-- A horizontal kick K at the rotated shoulder gives the same change
-- of angular momentum about any origin as translation plus a COM kick.
theorem shoulder_impulse (height x y c s k : Rat) :
    (height + (c*y-s*x))*k = height*k + (c*y-s*x)*k := by
  grind

-- Moving the local height origin by a common offset does not
-- affect the unilateral constraint residual, even at first contact.
def supportGap (h y z retention : Rat) :=
  z - (h + retention * min 0 (y-h))

theorem support_translation (h y z retention d : Rat) :
    supportGap (h+d) (y+d) (z+d) retention = supportGap h y z retention := by
  unfold supportGap
  have e : y+d-(h+d) = y-h := by grind
  rw [e]
  grind

-- The extra hip, knee and ankle reference rotations cancel across
-- the chain. Neither the actual sole orientation nor contact is prescribed.
theorem support_bend (hip knee ankle bend : Rat) :
    (hip - 49/100*bend) + (knee + bend) + (ankle - 51/100*bend) =
      hip + knee + ankle := by
  grind

-- Pitch about -Z first, then roll about X. For a point with sagittal
-- position (x,y) and rolled position (x,h,z), the two columns of its
-- Jacobian and the two generalized moments must preserve virtual work.
theorem pitch_roll_work (x y h z c s dx dy dz dp dr fx fy fz : Rat) :
    fx*(dx+y*dp)+fy*(dy-x*c*dp-z*dr)+fz*(dz-x*s*dp+h*dr) =
      fx*dx+fy*dy+fz*dz+(y*fx-x*c*fy-x*s*fz)*dp+(h*fz-z*fy)*dr := by
  grind

-- The two residuals of the reduced rotational solve, scaled by its
-- determinant. A positive determinant is needed to divide in WGSL.
theorem pitch_roll_schur (a b c x y p r : Rat)
    (hp : (a*c-b*b)*p = c*x-b*y)
    (hr : (a*c-b*b)*r = a*y-b*x) :
    (a*c-b*b)*(a*p+b*r-x) = 0 ∧ (a*c-b*b)*(b*p+c*r-y) = 0 := by
  have h1 := congrArg (fun v => a*v) hp
  have h2 := congrArg (fun v => b*v) hr
  have h3 := congrArg (fun v => b*v) hp
  have h4 := congrArg (fun v => c*v) hr
  constructor <;> grind

-- The reduced lateral balance controller uses a constant projection
-- horizon. Reflecting about any line swaps stance and reverses the
-- landing target. The signed distance to the outer edge is unchanged.
def projectedGap (z v foot side horizon width : Rat) :=
  side * (z + horizon*v - foot) - width

theorem projected_mirror (z v foot side horizon width d : Rat) :
    projectedGap (d-z) (-v) (d-foot) (-side) horizon width =
    projectedGap z v foot side horizon width := by
  unfold projectedGap
  grind

theorem projected_landing (z v side horizon lead width : Rat)
    (unit : side*side = 1) :
    projectedGap z v (z + horizon*v + side*lead) side horizon width =
      -lead-width := by
  unfold projectedGap
  have h := congrArg (fun x => x*lead) unit
  grind

-- Project the impulse after subtracting measured ground shear.
-- This is a COM identity, independent of the internal joint moments.
theorem lateral_impulse (mass dt shear impulse v w horizon : Rat)
    (h : mass*(w-v) = impulse + dt*shear) :
    mass*(horizon*w-horizon*v) - horizon*dt*shear = horizon*impulse := by
  have eq := congrArg (fun x => horizon*x) h
  grind

-- The knee pair pulls on the two links with opposite moments.
-- Only the active contribution is metered. In a discrete step the
-- positive parts report absorbed and returned work separately.
theorem knee_pair_work (r f g dt child parent : Rat) :
    let m := r*(f-g)
    let e := m*(dt*(child-parent))
    (-m)*dt*child + m*dt*parent + max 0 e = max 0 (-e) := by
  dsimp
  simp only [Rat.max_def]
  split <;> split <;> grind

-- The reduction factor applies to both stiffness and damping.
-- The maximum easing (70%) preserves at least 30% of the old gain.
theorem impact_gain_bounds (a gain : Rat)
    (ha : 0 ≤ a) (hb : a ≤ 1) (hg : 0 ≤ gain) (hh : gain ≤ 1) :
    3/10 ≤ 1 - gain*(7/10*a) ∧ 1 - gain*(7/10*a) ≤ 1 := by
  have lo := Rat.mul_nonneg hg ha
  have hi := Rat.mul_nonneg (show 0 ≤ 1 - gain by grind) ha
  constructor <;> grind

-- Rigid rotation between a bank's contact frame and world YZ.
-- n=(c,-s), t=(s,c). The forward X component is unchanged.
theorem bank_response (c s normal shear : Rat) (unit : c*c+s*s=1) :
    let y := c*normal+s*shear
    let z := -s*normal+c*shear
    c*y-s*z = normal ∧ s*y+c*z = shear := by
  have hn := congrArg (fun a => a*normal) unit
  have ht := congrArg (fun a => a*shear) unit
  dsimp
  constructor <;> grind

-- The gap used for normal compression is signed distance to the
-- local inclined plane. Raising both the surface and the corner
-- preserves it. Tangential motion along an incline does no normal work.
theorem bank_distance (m dz y h c s lift : Rat) (slope : s=c*m) :
    c*((y + m*dz + lift) - (h + lift))-s*dz = c*(y-h) := by
  rw [slope]
  grind

-- Linearise the squared hip-to-ankle span in the squared knee angle.
-- For thigh a and shin b, d² ≈ (a+b)² - a*b*θ². Raising the foot by h
-- corresponds to subtracting 2*(a+b)*h in this approximation.
theorem bank_shortening (a b q r h : Rat)
    (bend : a*b*(r*r-q*q) = 2*(a+b)*h) :
    (a+b)*(a+b)-a*b*r*r =
      (a+b)*(a+b)-a*b*q*q-2*(a+b)*h := by
  grind

-- Opposite changes in knee demand before the height correction.
-- The 1.15 gain times the clipped 0.14 rad forecast limits either
-- change to 0.161 rad, including the fade at the end of absorption.
theorem roll_knee_pair (lead trail tilt fade : Rat)
    (ht : 0 ≤ tilt) (hc : tilt ≤ 14/100)
    (hf : 0 ≤ fade) (hu : fade ≤ 1) :
    let b := 115/100 * tilt * fade
    (lead-b) + (trail+b) = lead+trail ∧
    lead-161/1000 ≤ lead-b ∧ lead-b ≤ lead ∧ trail ≤ trail+b := by
  have lo := Rat.mul_nonneg ht hf
  have hi := Rat.mul_nonneg ht (show 0 ≤ 1-fade by grind)
  dsimp
  refine ⟨?_, ?_, ?_, ?_⟩ <;> grind

-- Height change at one shoe, with net loads a and b and vertical
-- first moments y and z. Clear the common denominator a*b.
-- The two measurements can have very different loads at takeoff
-- and landing. Shifting their vertical origin by c cancels exactly.
theorem launch_height_translation (a b y z c : Rat) :
    b*(y+a*c)-a*(z+b*c) = b*y-a*z := by
  grind

-- Signed distance from the projected centre of mass to the outer
-- edge of a planted shoe. Select the farther of heel and toe after
-- orienting the lateral coordinate towards the supporting side.
def outerMargin (side heel toe z speed : Rat) : Rat :=
  (if side*heel ≤ side*toe then side*toe else side*heel) - side*(z + 32/100*speed)

theorem outer_margin_frame (d heel toe z speed c : Rat) :
    outerMargin (-d) (c-heel) (c-toe) (c-z) (-speed) =
    outerMargin d heel toe z speed := by
  unfold outerMargin
  have a : -d*(c-heel) = d*heel-d*c := by grind
  have b : -d*(c-toe) = d*toe-d*c := by grind
  rw [a, b]
  split <;> split <;> grind

-- Sum the translation gradients for one coordinate, one record per
-- joint. The child sees +p and the parent sees -p. This cancellation
-- does not assume an exact solve or small joint gaps.
def internalGradients : List Rat → Rat
  | [] => 0
  | p :: ps => p + internalGradients ps - p

theorem pins_cancel (ps : List Rat) : internalGradients ps = 0 := by
  induction ps with
  | nil => rfl
  | cons p ps ih => rw [internalGradients, ih]; grind

-- Combine the residuals of arbitrary subtrees. Change in momentum,
-- gravitational acceleration, summed ground gradients, and applied
-- external impulses are signed components along the same world axis.
def impulseError (dp m g dt ground push : Rat) : Rat :=
  dp - m*g*dt + dt*ground - push

theorem aggregate_impulse (a b m n g dt f h u v : Rat) (pins : List Rat) :
    impulseError a m g dt f u + impulseError b n g dt h v +
      dt * internalGradients pins =
    impulseError (a+b) (m+n) g dt (f+h) (u+v) := by
  rw [pins_cancel]
  unfold impulseError
  grind

-- A vector test implies the lateral bound. This applies to an early
-- exit, never to a workgroup forced to stop at its iteration cap.
theorem lateral_residual_bound (e : V) (budget : Rat)
    (accepted : dot e e ≤ budget*budget) :
    e.z*e.z ≤ budget*budget := by
  unfold dot at accepted
  have sq (x : Rat) : 0 ≤ x*x := by
    by_cases h : 0 ≤ x
    · exact Rat.mul_nonneg h h
    · have hn : 0 ≤ -x := by grind
      have hsq := Rat.mul_nonneg hn hn
      grind
  have x := sq e.x
  have y := sq e.y
  grind

-- Signed reach for the free sole in the X forward, Z right frame.
-- The side s is +1 on the right, -1 on the left. Compare the
-- projected centre with the loaded shoe before limiting the spread.
def stepSpread (s width z speed support : Rat) : Rat :=
  width + s * (z + 32/100 * speed - support)

theorem step_spread_reflect (s width z speed support c : Rat) :
    stepSpread (-s) width (c-z) (-speed) (c-support) =
    stepSpread s width z speed support := by
  unfold stepSpread
  grind

-- In the unsaturated region the planned position depends only
-- on the capture estimate and the signed margin, not on the stance
-- frame. This says nothing about the resulting contact point.
theorem step_aim (s width z speed support : Rat) (h : s*s = 1) :
    support + s * stepSpread s width z speed support =
    z + 32/100 * speed + s * width := by
  unfold stepSpread
  rw [Rat.mul_add, ← Rat.mul_assoc, h]
  grind

-- During loaded push-off the knee bends by another 5/4 of the
-- requested plantarflexion. Check the change in the absolute pitch
-- demand with hip stabilization and balance reflex held fixed.
def soleDemand (a k u : Rat) : Rat :=
  (a - 49/100*k) + k + (-a - 51/100*k + u)

theorem heel_lift_request (a k u : Rat) :
    soleDemand a (k + 5/4*u) u - soleDemand a k 0 = u := by
  unfold soleDemand
  grind

-- The active work read back from the two normalized tensions must
-- agree with minus tendon force times change of path length. The
-- increments here are rotations of the foot and shank in world space.
theorem ankle_path_work (r peak plantar dorsal foot shin : Rat) :
    let shortening := r*(foot-shin)
    r*peak*(plantar-dorsal)*(foot-shin) =
      -(peak*plantar*(-shortening) + peak*dorsal*shortening) := by
  dsimp
  grind

-- A carry and an opposing lift change the requested sole pitch. Extra
-- knee flexion must change clearance without adding its own pitch.
theorem swing_sole_demand (a k bend carry lift : Rat) :
    soleDemand a (k + bend) (carry - lift) = carry - lift := by
  unfold soleDemand
  grind

-- Right-leg display. Active moment equals the negative work gradient
-- of the pair. A change in the shank alone also changes both paths.
theorem ankle_excursion (r foot₀ foot₁ shin₀ shin₁ : Rat) :
    r * (foot₁ - shin₁) - r * (foot₀ - shin₀) =
    r * ((foot₁ - foot₀) - (shin₁ - shin₀)) := by
  grind

-- In row r of the n² fitted splat cells, offset k-r² runs from 0
-- through 2r. After clearing the common denominator 3n, all three
-- barycentric coordinates are positive, including inverted cells.
theorem sample_interior (n r offset : Nat) (hr : r < n) (ho : offset ≤ 2*r) :
    let col := offset/2
    let odd := offset%2
    let u := 3*col+1+odd
    let v := 3*(r-col-odd)+1+odd
    col+odd ≤ r ∧ 0 < u ∧ 0 < v ∧ u+v < 3*n := by
  dsimp
  omega

-- One coordinate of a material point. An error interval shared by
-- its three fitted corners also contains the sample's displacement
-- error. The arithmetic is exact and the weights are held fixed.
theorem sample_error (a b c da db dc u v lo hi : Rat)
    (hu : 0 ≤ u) (hv : 0 ≤ v) (hw : u+v ≤ 1)
    (ha : lo ≤ da ∧ da ≤ hi) (hb : lo ≤ db ∧ db ≤ hi)
    (hc : lo ≤ dc ∧ dc ≤ hi) :
    let fit := fun x y z => x + u*(y-x) + v*(z-x)
    let e := fit (a+da) (b+db) (c+dc) - fit a b c
    lo ≤ e ∧ e ≤ hi := by
  dsimp
  have w : 0 ≤ 1-u-v := by grind
  have bounds (x t : Rat) (hx : lo ≤ x ∧ x ≤ hi) (ht : 0 ≤ t) :
      0 ≤ t*(x-lo) ∧ 0 ≤ t*(hi-x) :=
    ⟨Rat.mul_nonneg ht (by grind), Rat.mul_nonneg ht (by grind)⟩
  have p := bounds da _ ha w
  have q := bounds db _ hb hu
  have s := bounds dc _ hc hv
  grind

-- For any scalar projection of a triangle, the squared extent of its
-- circumellipse is 2/3 of the sum of squared centred projections.
-- Multiply by nine to avoid introducing a square root in the v axis.
theorem triangle_ellipse (a b c : Rat) :
    let m := (a+b+c)/3
    (2*a-b-c)^2 + 3*(b-c)^2 =
      6*((a-m)^2 + (b-m)^2 + (c-m)^2) := by
  dsimp
  grind

theorem ellipse_rotation (u v c s : Rat) (h : c*c+s*s=1) :
    (c*u+s*v)^2 + (c*v-s*u)^2 = u^2 + v^2 := by
  have e := congrArg (fun x => x*(u^2+v^2)) h
  grind

-- Eliminate the two coupled rotations from the toe row. Reuse the
-- two solutions A v = b and A w = c to recover both rotations.
theorem toe_schur (a₁₁ a₁₂ a₂₂ b₁ b₂ c₁ c₂ d h v₁ v₂ w₁ w₂ : Rat)
    (hv₁ : a₁₁*v₁ + a₁₂*v₂ = b₁) (hv₂ : a₁₂*v₁ + a₂₂*v₂ = b₂)
    (hw₁ : a₁₁*w₁ + a₁₂*w₂ = c₁) (hw₂ : a₁₂*w₁ + a₂₂*w₂ = c₂)
    (pivot : d - (c₁*w₁ + c₂*w₂) ≠ 0) :
    let t := (h - (c₁*v₁ + c₂*v₂)) / (d - (c₁*w₁ + c₂*w₂))
    let x₁ := v₁ - w₁*t
    let x₂ := v₂ - w₂*t
    a₁₁*x₁ + a₁₂*x₂ + c₁*t = b₁ ∧
      a₁₂*x₁ + a₂₂*x₂ + c₂*t = b₂ ∧
      c₁*x₁ + c₂*x₂ + d*t = h := by
  let t := (h - (c₁*v₁ + c₂*v₂)) / (d - (c₁*w₁ + c₂*w₂))
  have ht : t * (d - (c₁*w₁ + c₂*w₂)) = h - (c₁*v₁ + c₂*v₂) :=
    Rat.div_mul_cancel pivot
  change a₁₁*(v₁-w₁*t) + a₁₂*(v₂-w₂*t) + c₁*t = b₁ ∧
    a₁₂*(v₁-w₁*t) + a₂₂*(v₂-w₂*t) + c₂*t = b₂ ∧
    c₁*(v₁-w₁*t) + c₂*(v₂-w₂*t) + d*t = h
  have hw₁t := congrArg (fun z => z*t) hw₁
  have hw₂t := congrArg (fun z => z*t) hw₂
  refine ⟨?_, ?_, ?_⟩ <;> grind

-- Work against the backward Euler torque equals stored spring energy
-- change plus the implicit spring loss and the damping loss.
theorem toe_elastic_work (k damping dt angle old : Rat) (timeStep : dt ≠ 0) :
    2*dt * (k*angle + damping*((angle-old)/dt)) * (angle-old) =
      dt*k*(angle^2 - old^2) + (dt*k + 2*damping)*(angle-old)^2 := by
  have hdt : (angle-old)/dt*dt = angle-old := Rat.div_mul_cancel timeStep
  calc
    _ = dt*k*(angle^2 - old^2 + (angle-old)^2) +
        2*damping*((angle-old)/dt*dt)*(angle-old) := by grind
    _ = _ := by rw [hdt]; grind

-- In the flat walking trial each heel, ball and tip pair has a common
-- forward coordinate after pitch and roll. The solo readout aggregates
-- pairs, while the street marker weighs six points. Their moments must
-- agree about any ankle, including after translating the whole lane.
theorem sole_centre_moment (h b t h₁ h₂ b₁ b₂ t₁ t₂ ankle shift : Rat)
    (loaded : (h₁+h₂)+(b₁+b₂)+(t₁+t₂) ≠ 0) :
    let force := (h₁+h₂)+(b₁+b₂)+(t₁+t₂)
    let centre := ((h₁+h₂)*h+(b₁+b₂)*b+(t₁+t₂)*t)/force
    (centre-ankle)*force =
      h₁*((h+shift)-(ankle+shift)) + h₂*((h+shift)-(ankle+shift)) +
      b₁*((b+shift)-(ankle+shift)) + b₂*((b+shift)-(ankle+shift)) +
      t₁*((t+shift)-(ankle+shift)) + t₂*((t+shift)-(ankle+shift)) := by
  dsimp
  have normalize :
      ((h₁+h₂)*h+(b₁+b₂)*b+(t₁+t₂)*t)/((h₁+h₂)+(b₁+b₂)+(t₁+t₂)) *
        ((h₁+h₂)+(b₁+b₂)+(t₁+t₂)) = (h₁+h₂)*h+(b₁+b₂)*b+(t₁+t₂)*t :=
    Rat.div_mul_cancel loaded
  grind

-- Successive pressure shares in the clamped range. The difference
-- factors into the change times a sum of nonnegative terms. This says
-- nothing about monotonicity of the actual contact reaction.
def loadRamp (u : Rat) := u*u*(3-2*u)

theorem load_ramp_order (x y : Rat) (hx : 0 ≤ x) (hxy : x ≤ y) (hy : y ≤ 1) :
    loadRamp x ≤ loadRamp y := by
  have factor : loadRamp y - loadRamp x =
      (y-x)*(2*x*(1-x)+2*y*(1-y)+x*(1-y)+y*(1-x)) := by
    unfold loadRamp
    grind
  have ly : 0 ≤ y := by grind
  have rx : 0 ≤ 1-x := by grind
  have ry : 0 ≤ 1-y := by grind
  have h₁ := Rat.mul_nonneg hx rx
  have h₂ := Rat.mul_nonneg ly ry
  have h₃ := Rat.mul_nonneg hx ry
  have h₄ := Rat.mul_nonneg ly rx
  have hs : 0 ≤ 2*x*(1-x)+2*y*(1-y)+x*(1-y)+y*(1-x) := by grind
  have prod := Rat.mul_nonneg (show 0 ≤ y-x by grind) hs
  rw [← factor] at prod
  grind

-- Split the change in forward COM kinetic energy into the two ground
-- impulses and the remaining error of the finite iteration. This uses
-- midpoint COM velocity even when the discrete contact changes sides.
theorem step_work (mass initial finalVel lead trail residual : Rat)
    (balance : mass*(finalVel-initial) = lead+trail+residual) :
    let mid := (initial+finalVel)/2
    mass*(finalVel^2-initial^2)/2 = lead*mid+trail*mid+residual*mid := by
  dsimp
  calc
    _ = mass*(finalVel-initial)*((initial+finalVel)/2) := by grind
    _ = _ := by rw [balance]; grind

-- As the free shoe rises, its normalized clearance x contributes
-- smoothstep(x) to the lateral support target. This bounds the size of
-- one change of target, given the change in the normalized input. It
-- doesn't assume the real shoe has constant or even positive velocity.
theorem support_ramp_change (x y : Rat) (hx : 0 ≤ x) (hxy : x ≤ y) (hy : y ≤ 1) :
    0 ≤ loadRamp y - loadRamp x ∧
    2*(loadRamp y - loadRamp x) ≤ 3*(y-x) := by
  have order := load_ramp_order x y hx hxy hy
  have sq (a : Rat) : 0 ≤ a*a := by
    by_cases h : 0 ≤ a
    · exact Rat.mul_nonneg h h
    · have hn : 0 ≤ -a := by grind
      have hsq := Rat.mul_nonneg hn hn
      grind
  have u := sq (x+y-1)
  have v := sq (y-x)
  have slack : 0 ≤ (y-x)*(3*((x+y-1)*(x+y-1))+(y-x)*(y-x)) :=
    Rat.mul_nonneg (by grind) (by grind)
  have factor : 3*(y-x)-2*(loadRamp y - loadRamp x) =
      (y-x)*(3*((x+y-1)*(x+y-1))+(y-x)*(y-x)) := by
    unfold loadRamp
    grind
  grind

-- Heel pressure from both corners contributes a moment about the ankle.
-- The pitch rate is in rad/s, with a positive rate lowering the toes.
-- This is a control bound, independent of subsequent actuator saturation.
def heelFeedback (moment rate : Rat) : Rat :=
  min (max 0 moment / 960) (3/50) * min (max 0 rate) 1

theorem heel_feedback_bound (moment rate : Rat) :
    0 ≤ heelFeedback moment rate ∧ heelFeedback moment rate ≤ 3/50 ∧
    960 * heelFeedback moment rate ≤ max 0 moment := by
  let angle := min (max 0 moment / 960) (3/50)
  let gain := min (max 0 rate) 1
  have a : 0 ≤ angle := by unfold angle; grind
  have b : 0 ≤ gain := by unfold gain; grind
  have c : 0 ≤ 1 - gain := by unfold gain; grind
  have lo := Rat.mul_nonneg a b
  have hi := Rat.mul_nonneg a c
  have limit : angle ≤ 3/50 ∧ 960*angle ≤ max 0 moment := by unfold angle; grind
  change 0 ≤ angle*gain ∧ angle*gain ≤ 3/50 ∧ 960*(angle*gain) ≤ max 0 moment
  grind

theorem heel_feedback_release (moment rate : Rat) (h : moment ≤ 0 ∨ rate ≤ 0) :
    heelFeedback moment rate = 0 := by
  unfold heelFeedback
  grind

-- At a frozen trial pose, calf and shin have independent signed length
-- derivatives. A shoe and its shank receive opposite moments. This is
-- virtual work, not the integrated work across a change of wrapping.
theorem routed_ankle_work (a b calf shin dFoot dShank : Rat) :
    let pull := -(a*calf + b*shin)
    pull*dFoot - pull*dShank =
      -(calf*(a*(dFoot-dShank)) + shin*(b*(dFoot-dShank))) := by
  dsimp
  grind

/-! Canine gastrocnemius. A single tension acts at the stifle and tarsus.
The signed moment arms a and b are minus the two length derivatives.
These instantaneous identities assume a fixed route and supplied endpoint
partials. They do not establish anatomical fit or finite-step work. -/

-- This identity holds for any T, including a slack tendon with T = 0.
theorem gastrocnemius_power (T a b u v : Rat) :
    let lengthRate := -a*u - b*v
    (T*a)*u + (T*b)*v = -T*lengthRate := by
  dsimp
  grind

-- Negative torques flex the stifle and extend the tarsus in this frame.
theorem gastrocnemius_torque (T a b : Rat) (pull : 0 < T) (flex : a < 0) (extend : b < 0) :
    T*a < 0 ∧ T*b < 0 := by
  simpa using And.intro (Rat.mul_lt_mul_of_pos_left flex pull)
    (Rat.mul_lt_mul_of_pos_left extend pull)

-- For a straight path of positive length L, y₁ and z₁ are the endpoint
-- separation partials at the stifle and y₂ and z₂ those at the tarsus.
-- The linear term in squared length under a tangent displacement h is
-- twice L times the length rate used in gastrocnemius_power.
theorem gastrocnemius_path (dy dz y₁ z₁ y₂ z₂ L u v h : Rat)
    (positive : 0 < L) (norm : L^2 = dy^2 + dz^2) :
    let a := -(dy*y₁ + dz*z₁)/L
    let b := -(dy*y₂ + dz*z₂)/L
    let vy := y₁*u + y₂*v
    let vz := z₁*u + z₂*v
    let lengthRate := -a*u - b*v
    L*lengthRate = dy*vy + dz*vz ∧
    (dy+h*vy)^2 + (dz+h*vz)^2 = L^2 + 2*h*(L*lengthRate) + h^2*(vy^2+vz^2) := by
  intro a b vy vz lengthRate
  have ha : a*L = -(dy*y₁ + dz*z₁) := Rat.div_mul_cancel (Rat.ne_of_gt positive)
  have hb : b*L = -(dy*y₂ + dz*z₂) := Rat.div_mul_cancel (Rat.ne_of_gt positive)
  have rate : L*lengthRate = dy*vy + dz*vz := by
    unfold lengthRate vy vz
    grind
  refine ⟨rate, ?_⟩
  rw [rate, norm]
  grind

-- A single paw in Claudio's planar model. The cone bounds either
-- horizontal component. With no normal reaction the paw cannot push.
theorem paw_friction (n mu fx fz : Rat) (load : 0 ≤ n) (grip : 0 ≤ mu)
    (cone : fx*fx + fz*fz ≤ (mu*n)*(mu*n)) : -(mu*n) ≤ fx ∧ fx ≤ mu*n := by
  have radius := Rat.mul_nonneg grip load
  have side : 0 ≤ fz*fz := by
    have eq : fz.abs*fz.abs = fz*fz := by
      unfold Rat.abs
      grind
    rw [← eq]
    exact Rat.mul_nonneg Rat.abs_nonneg Rat.abs_nonneg
  have upper (x : Rat) (sq : x*x = fx*fx) : x ≤ mu*n := by
    apply Classical.byContradiction
    intro bad
    have diff := Rat.mul_pos (show 0 < x - mu*n by grind) (show 0 < x + mu*n by grind)
    grind
  have neg := upper (-fx) (by grind)
  exact ⟨by grind, upper fx rfl⟩

theorem paw_unloaded (n mu fx fz : Rat) (load : 0 ≤ n) (grip : 0 ≤ mu)
    (cone : fx*fx + fz*fz ≤ (mu*n)*(mu*n)) (off : n = 0) :
    fx = 0 ∧ fz = 0 := by
  have x := paw_friction n mu fx fz load grip cone
  have z := paw_friction n mu fz fx load grip (by grind)
  rw [off, Rat.mul_zero] at x z
  grind

-- This velocity change is only the contribution of this contact.
theorem paw_velocity (n mu fx fz m h v v' : Rat) (load : 0 ≤ n) (grip : 0 ≤ mu)
    (cone : fx*fx + fz*fz ≤ (mu*n)*(mu*n)) (mass : 0 < m) (dt : 0 ≤ h)
    (step : m*(v'-v) = h*fx) : (v'-v).abs ≤ h*(mu*n)/m := by
  have bounds := paw_friction n mu fx fz load grip cone
  have lo := Rat.mul_le_mul_of_nonneg_left bounds.1 dt
  have hi := Rat.mul_le_mul_of_nonneg_left bounds.2 dt
  apply Rat.le_of_mul_le_mul_right _ mass
  rw [Rat.div_mul_cancel (Rat.ne_of_gt mass)]
  unfold Rat.abs
  split <;> grind

-- The two Gauss-Newton terms contribute a positive semidefinite
-- pitch block even if a tendon loses all leverage. The omitted path
-- curvature and tension clipping are outside this algebraic result.
theorem routed_ankle_block (a b u v x y : Rat) (hu : 0 ≤ u) (hv : 0 ≤ v) :
    let h := u*a*a + v*b*b
    0 ≤ x*(h*x - h*y) + y*(h*y - h*x) := by
  have sq (c : Rat) : 0 ≤ c*c := by
    by_cases h : 0 ≤ c
    · exact Rat.mul_nonneg h h
    · have hn : 0 ≤ -c := by grind
      have hsq := Rat.mul_nonneg hn hn
      grind
  have first := Rat.mul_nonneg hu (sq (a*(x-y)))
  have second := Rat.mul_nonneg hv (sq (b*(x-y)))
  dsimp
  grind

-- A bounded tension law is monotone and non-expansive. For a frozen
-- route and drive, the unclipped linear law bounds every secant slope,
-- including trials which cross slack or saturation.
def cappedPull (limit demand : Rat) : Rat := min limit (max 0 demand)

theorem capped_pull_secant (limit a b : Rat) (h : 0 ≤ limit) (order : a ≤ b) :
    0 ≤ cappedPull limit a ∧ cappedPull limit b ≤ limit ∧
    0 ≤ cappedPull limit b - cappedPull limit a ∧
    cappedPull limit b - cappedPull limit a ≤ b - a := by
  unfold cappedPull
  grind

-- With the atlas sign convention, plantarflexion is bounded by calf
-- capacity and dorsiflexion by shin capacity. Passive stops excluded.
theorem ankle_envelope (a b calf shin c s : Rat)
    (ca : a ≤ 0) (sa : 0 ≤ b) (hc : 0 ≤ c) (hs : 0 ≤ s) :
    let torque := -(a * cappedPull c calf + b * cappedPull s shin)
    (-(b*s) ≤ torque ∧ torque ≤ -(a*c)) := by
  have pc := capped_pull_secant c calf calf hc (by grind)
  have ps := capped_pull_secant s shin shin hs (by grind)
  have ac : 0 ≤ -a := by grind
  have lo1 := Rat.mul_nonneg ac pc.1
  have lo2 := Rat.mul_nonneg sa (show 0 ≤ s - cappedPull s shin by grind)
  have hi1 := Rat.mul_nonneg sa ps.1
  have hi2 := Rat.mul_nonneg ac (show 0 ≤ c - cappedPull c calf by grind)
  dsimp
  grind

-- One active-set deletion in solveSupport. A includes the positive
-- inertial term and all remaining springs. At the old minimiser y,
-- the shallow spring k no longer bears weight. Removing it moves the
-- minimiser upwards or leaves it unchanged.
theorem support_release (A b k d y : Rat) (pos : 0 < A)
    (spring : 0 ≤ k) (free : d ≤ y)
    (balance : (A+k)*y = b+k*d) : y ≤ b/A := by
  have nz : A ≠ 0 := by grind
  have eq : b/A*A = b := Rat.div_mul_cancel nz
  have lift := Rat.mul_nonneg spring (show 0 ≤ y-d by grind)
  apply Classical.byContradiction
  intro h
  have bad := Rat.mul_pos pos (show 0 < y-b/A by grind)
  grind

-- Angular correction for frozen vertical lift and active patches.
-- J is rotational inertia / dt², K is the sum of k * arm², T the
-- current moment. The new contact moment is T - K * correction.
theorem support_roll (J K T r : Rat) (nz : J + K ≠ 0) :
    let change := (T - J*r)/(J+K)
    J*(r+change) = T - K*change := by
  dsimp
  have balance : (T-J*r)/(J+K)*(J+K) = T-J*r := Rat.div_mul_cancel nz
  grind

-- Matched push and no-push observations at the same initial state.
-- The ground impulse differs even on the first tick. Residuals e and
-- e₀ include unfinished solver iterations and observation error.
theorem paired_push (m v v₀ start J support control e e₀ : Rat)
    (loaded : m*(v-start) = J+support+e)
    (free : m*(v₀-start) = control+e₀) :
    m*(v-v₀) - (support-control) = J + (e-e₀) := by
  grind

-- Backward Euler recruitment with activation or release time T.
-- Each side stays between its previous demand and its new goal.
theorem shoulder_filter (dt T a b : Rat) (h : 0 < dt) (t : 0 < T) :
    let c := a + (b-a)*dt/(T+dt)
    min a b ≤ c ∧ c ≤ max a b := by
  dsimp
  have pos : 0 < T + dt := by grind
  have eq : (b-a)*dt/(T+dt)*(T+dt) = (b-a)*dt :=
    Rat.div_mul_cancel (by grind)
  have barrier (x y : Rat) (p : x < y) :
      0 < (y-x)*(T+dt) := Rat.mul_pos (by grind) pos
  let c := a + (b-a)*dt/(T+dt)
  have lo : min a b ≤ c := by
    apply Classical.byContradiction
    intro bad
    have u := barrier c (min a b) (by grind)
    have v := Rat.mul_nonneg (show 0 ≤ a-min a b by grind) (show 0 ≤ T by grind)
    have w := Rat.mul_nonneg (show 0 ≤ b-min a b by grind) (show 0 ≤ dt by grind)
    grind
  have hi : c ≤ max a b := by
    apply Classical.byContradiction
    intro bad
    have u := barrier (max a b) c (by grind)
    have v := Rat.mul_nonneg (show 0 ≤ max a b-a by grind) (show 0 ≤ T by grind)
    have w := Rat.mul_nonneg (show 0 ≤ max a b-b by grind) (show 0 ≤ dt by grind)
    grind
  exact ⟨lo,hi⟩

-- One implicit cervical pitch update in steadySeat. This isolates
-- the secondary degree of freedom at a fixed demand t for one tick.
theorem neck_balance (i d k h q v t : Rat) (nz : i+h*(d+h*k) ≠ 0) :
    let w := (i*v+h*k*(t-q))/(i+h*(d+h*k))
    i*(w-v) = h*(k*(t-(q+h*w))-d*w) := by
  dsimp
  have eq : (i*v+h*k*(t-q))/(i+h*(d+h*k))*(i+h*(d+h*k)) =
      i*v+h*k*(t-q) := Rat.div_mul_cancel nz
  grind

-- Twice the energy change plus the dissipated terms vanishes.
-- For positive coefficients and step length each loss is nonnegative.
theorem neck_energy (i d k h q v w t : Rat)
    (balance : i*(w-v) = h*(k*(t-(q+h*w))-d*w)) :
    i*(w^2-v^2)+k*((q+h*w-t)^2-(q-t)^2)+i*(w-v)^2+
      k*(h*w)^2+2*h*d*w^2 = 0 := by
  have eq := congrArg (fun z : Rat => 2*w*z) balance
  grind

-- Signed six-volume of three edges from the same apex.
private def sixVol (a b c d e f g h i : Rat) :=
  a*(e*i-f*h) + b*(f*g-d*i) + c*(d*h-e*g)

-- Cyclic coordinate change followed by swapping the first two edges.
theorem frame_winding (a b c d e f g h i : Rat) :
    sixVol f d e c a b i g h = -sixVol a b c d e f g h i := by
  unfold sixVol
  grind

-- Per coordinate for a sphere offset or the vertical floor gap.
theorem local_gap (surface vertex origin : Rat) :
    (surface-origin)-(vertex-origin) = surface-vertex := by grind

-- Moment about the hinge for a tendon force or ball impulse. Only the
-- application point and the pivot change with the coordinate origin.
theorem local_moment (x y px py ox oy fx fy : Rat) :
    ((x-ox)-(px-ox))*fy - ((y-oy)-(py-oy))*fx =
    (x-px)*fy - (y-py)*fx := by
  rw [local_gap, local_gap]

-- Islands share topology with local indices below n. Each island
-- stores its own state in a contiguous block of n entries.
theorem island_index_bounds (n b i : Nat) (hi : i < n) :
    b*n ≤ b*n+i ∧ b*n+i < (b+1)*n := by
  rw [Nat.succ_mul]
  omega

theorem island_index_lt (n b c i j : Nat) (hi : i < n) (before : b < c) :
    b*n+i < c*n+j :=
  batch_disjoint b c n n i j before (Nat.le_refl n) hi

theorem island_index_ne (n b c i j : Nat) (hi : i < n) (hj : j < n)
    (distinct : (b,i) ≠ (c,j)) : b*n+i ≠ c*n+j := by
  rcases Nat.lt_trichotomy b c with h | h | h
  · exact Nat.ne_of_lt (island_index_lt n b c i j hi h)
  · subst c
    intro eq
    exact distinct (congrArg (fun k => (b,k)) (Nat.add_left_cancel eq))
  · exact Nat.ne_of_gt (island_index_lt n c b j i hj h)

-- One implicit drag step with fixed wind velocity u. The signs of m
-- and d make both loss terms nonnegative in the wind frame.
theorem wind_drag_energy (m d u v w : Rat) (_mass : 0 < m) (_drag : 0 ≤ d)
    (balance : m*(w-v) = d*(u-w)) :
    m*((w-u)^2-(v-u)^2+(w-v)^2) + 2*d*(w-u)^2 = 0 := by
  have eq := congrArg (fun z : Rat => 2*(w-u)*z) balance
  grind

end VBD
