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

end VBD
